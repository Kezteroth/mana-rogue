#!/usr/bin/env python3
"""
Validador y sincronizador oficial con Scryfall para ManaRogue (C8–C19).

Consulta la API oficial de Scryfall (/cards/collection en lotes de 75 cartas)
para todas las cartas de assets/content/c8-c19-packs.js (tarda ~2 segundos) y corrige
automáticamente cualquier diferencia en coste de maná, fuerza/resistencia (p/t) y
palabras clave oficiales (incluyendo {X}, híbridos y sin requerir Pillow).
"""
import io, json, re, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PACKS_JS = ROOT / "assets" / "content" / "c8-c19-packs.js"
OUT_JSON = ROOT / "tools" / "scryfall_c8_c19_oficial.json"
ART_DIR = ROOT / "assets" / "art" / "cards" / "c8_c19"
ART_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "ManaRogueScryfallSync/0.2.39 (personal offline build)",
    "Content-Type": "application/json",
}

COLOR_MAP = {"W": "S", "U": "M", "B": "N", "R": "F", "G": "V"}
KW_MAP = {
    "flying": "flying", "first strike": "first", "double strike": "double",
    "deathtouch": "deathtouch", "haste": "haste", "hexproof": "hexproof",
    "indestructible": "indestructible", "lifelink": "lifelink", "menace": "menace",
    "reach": "reach", "trample": "trample", "vigilance": "vigilance",
    "flash": "flash", "defender": "defender",
}


def mtg_cost_to_mr(mana_cost):
    if not mana_cost:
        return ""
    tokens = re.findall(r"\{([^}]+)\}", mana_cost)
    xs = []
    gen = 0
    cols = []
    hyb = []
    for tok in tokens:
        t = tok.upper()
        if t == "X":
            xs.append("X")
        elif t.isdigit():
            gen += int(t)
        elif t in COLOR_MAP:
            cols.append(COLOR_MAP[t])
        elif "/" in t:
            parts = [COLOR_MAP[x] for x in t.split("/") if x in COLOR_MAP]
            if len(parts) == 2:
                hyb.append(f"[{parts[0]}{parts[1]}]")
            elif len(parts) == 1:
                cols.append(parts[0])
    return "".join(xs) + (str(gen) if gen > 0 else "") + "".join(cols) + "".join(hyb)


def els_from_cost(cost):
    return "".join(ch for ch in ("S", "M", "N", "F", "V") if ch in (cost or ""))


def fetch_batch(identifiers):
    payload = json.dumps({"identifiers": identifiers}).encode("utf-8")
    req = urllib.request.Request(
        "https://api.scryfall.com/cards/collection",
        data=payload,
        headers=HEADERS,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    dl_art = "--descargar-arte" in sys.argv or "--art" in sys.argv
    txt = PACKS_JS.read_text(encoding="utf-8")
    m = re.search(r"const NEW_CARDS\s*=\s*(\{.*?\});\s*\n", txt, re.S)
    if not m:
        print("Error: no se encontro NEW_CARDS en c8-c19-packs.js")
        sys.exit(1)
    cards = json.loads(m.group(1))
    ids = list(cards.keys())
    print(f"Consultando {len(ids)} cartas en Scryfall (/cards/collection)...")

    found_by_name = {}
    not_found = []
    for i in range(0, len(ids), 75):
        chunk = ids[i:i + 75]
        idents = [{"name": cards[cid]["name"].split(" // ")[0]} for cid in chunk]
        res = fetch_batch(idents)
        for sc in res.get("data", []):
            found_by_name[sc["name"].lower()] = sc
            if " // " in sc["name"]:
                found_by_name[sc["name"].split(" // ")[0].lower()] = sc
        for nf in res.get("not_found", []):
            not_found.append(nf.get("name"))
        time.sleep(0.12)

    OUT_JSON.write_text(json.dumps(list(found_by_name.values()), ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Respaldo oficial guardado en {OUT_JSON.relative_to(ROOT)} ({len(found_by_name)} entradas).")
    if not_found:
        print(f"ATENCION - No encontradas en Scryfall ({len(not_found)}): {', '.join(not_found)}")

    cost_diffs = 0
    pt_diffs = 0
    kw_diffs = 0
    art_ok = 0
    for cid, d in cards.items():
        key_full = d["name"].lower()
        key_front = d["name"].split(" // ")[0].lower()
        sc = found_by_name.get(key_full) or found_by_name.get(key_front)
        if not sc:
            continue
        face = (sc.get("card_faces") or [sc])[0]
        new_cost = mtg_cost_to_mr(face.get("mana_cost") or sc.get("mana_cost") or "")
        if d["type"] != "land" and new_cost != d.get("cost", ""):
            print(f"  [COSTE] {d['name']}: {d.get('cost')} -> {new_cost}")
            d["cost"] = new_cost
            new_el = els_from_cost(new_cost)
            if new_el or d["type"] == "artifact":
                d["el"] = new_el
            cost_diffs += 1
        if d["type"] == "creature":
            for fld, sck in [("p", "power"), ("t", "toughness")]:
                val = face.get(sck) if face.get(sck) is not None else sc.get(sck)
                if val is not None and str(val).isdigit() and int(val) != d.get(fld):
                    print(f"  [{fld.upper()}] {d['name']}: {d.get(fld)} -> {int(val)}")
                    d[fld] = int(val)
                    pt_diffs += 1
        kws = sorted(set(KW_MAP[k.lower()] for k in sc.get("keywords", []) if k.lower() in KW_MAP))
        if kws and kws != sorted(d.get("kw", [])):
            print(f"  [KW] {d['name']}: {d.get('kw', [])} -> {kws}")
            d["kw"] = kws
            kw_diffs += 1
        d["oracle"] = face.get("oracle_text") or sc.get("oracle_text") or d.get("tx", "")
        if dl_art:
            from PIL import Image
            iu = face.get("image_uris") or sc.get("image_uris") or {}
            art_url = iu.get("art_crop")
            if art_url:
                try:
                    req = urllib.request.Request(art_url, headers={"User-Agent": HEADERS["User-Agent"]})
                    with urllib.request.urlopen(req, timeout=20) as resp:
                        img = Image.open(io.BytesIO(resp.read())).convert("RGB")
                        img.thumbnail((640, 640), Image.Resampling.LANCZOS)
                        img.save(ART_DIR / f"{cid}.webp", "WEBP", quality=84, method=4)
                        art_ok += 1
                    time.sleep(0.08)
                except Exception as exc:
                    print(f"  [ARTE ERROR] {d['name']}: {exc}")

    new_txt = txt[:m.start()] + "const NEW_CARDS = " + json.dumps(cards, ensure_ascii=False, separators=(",", ":")) + ";\n" + txt[m.end():]
    PACKS_JS.write_text(new_txt, encoding="utf-8")
    print(f"\nListo! Corregidos: {cost_diffs} costes, {pt_diffs} fuerza/resistencia, {kw_diffs} palabras clave.")
    print("Ahora ejecuta compilar_apk.bat para generar el APK actualizado.")


if __name__ == "__main__":
    main()
