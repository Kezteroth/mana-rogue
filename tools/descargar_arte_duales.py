#!/usr/bin/env python3
"""Restaura las caras oficiales de las 50 tierras dobles de ManaRogue desde Scryfall."""
import argparse
import io
import json
import os
import re
import shutil
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor, as_completed

from PIL import Image

API = "https://api.scryfall.com/cards/collection"
HEADERS = {
    "User-Agent": "ManaRogueArtDownloader/1.1 (offline personal card game)",
    "Accept": "application/json;q=0.9,*/*;q=0.8",
    "Content-Type": "application/json",
}
# Ediciones/impresiones ya registradas anteriormente en el proyecto.
PREFERRED = {
    "Clifftop Retreat": ("lcc", "324"),
    "Drowned Catacomb": ("ltc", "305"),
    "Underground River": ("ltc", "342"),
    "Bloodfell Caves": ("tdm", "250"),
    "Blossoming Sands": ("tdm", "251"),
    "Dismal Backwater": ("tdm", "254"),
    "Jungle Hollow": ("tdm", "258"),
    "Rugged Highlands": ("tdm", "265"),
    "Scoured Barrens": ("tdm", "267"),
    "Swiftwater Cliffs": ("tdm", "268"),
    "Thornwood Falls": ("tdm", "269"),
    "Tranquil Cove": ("tdm", "270"),
    "Wind-Scarred Crag": ("tdm", "271"),
    "Dragonskull Summit": ("msc", "238"),
    "Sulfur Falls": ("msc", "269"),
}
# Impresiones ordinarias conocidas de las cartas cuyo resultado por nombre
# puede ser una edición alternativa que el juego no utiliza.
PREFERRED_SETS = {
    "Glacial Fortress": "xln", "Sunpetal Grove": "xln",
    "Isolated Chapel": "dom", "Hinterland Harbor": "dom",
    "Battlefield Forge": "bro",
    "Hallowed Fountain": "rna", "Watery Grave": "grn",
    "Blood Crypt": "rna", "Stomping Ground": "rna",
    "Temple Garden": "grn", "Godless Shrine": "rna",
    "Steam Vents": "grn", "Overgrown Tomb": "grn",
    "Sacred Foundry": "grn", "Breeding Pool": "rna",
}
DUALS_RE = re.compile(r"(const DUALS\s*=\s*)(\[.*?\])(?=\s*;)", re.S)


def load_source(root):
    source = root / "assets" / "content" / "tierras-duales-20.js"
    text = source.read_text(encoding="utf-8")
    match = DUALS_RE.search(text)
    if not match:
        raise ValueError("No se encontró el registro DUALS; no se modificó nada.")
    cards = json.loads(match.group(2))
    if (len(cards) != 50 or len({c["id"] for c in cards}) != 50
            or len({c["name"] for c in cards}) != 50
            or not all(c["type"] == "land" and re.fullmatch(r"dl_(?:c|u|chk|pain|shk)_[smnfv]{2}", c["id"]) for c in cards)):
        raise ValueError("El catálogo no coincide con las 50 tierras dobles esperadas.")
    return source, text, match, cards


def get_collection(identifiers):
    if not identifiers:
        return []
    payload = json.dumps({"identifiers": identifiers}).encode("utf-8")
    req = Request(API, data=payload, headers=HEADERS, method="POST")
    with urlopen(req, timeout=35) as response:
        data = json.load(response)
    if data.get("object") != "list":
        raise ValueError("Respuesta inesperada de Scryfall.")
    return data.get("data", [])


def valid_card(card, name):
    return (
        card.get("name", "").casefold() == name.casefold()
        and "Land" in card.get("type_line", "")
        and "paper" in card.get("games", [])
        and card.get("lang") == "en"
        and card.get("image_status") not in {"missing", "placeholder"}
        and bool(card.get("image_uris", {}).get("normal"))
        and card.get("set") not in {"sld", "slp", "trk", "trc"}
    )


def identifier_for(name):
    if name in PREFERRED:
        code, number = PREFERRED[name]
        return {"set": code, "collector_number": number}
    if name in PREFERRED_SETS:
        return {"name": name, "set": PREFERRED_SETS[name]}
    return {"name": name}


def search_printing(name):
    """Busca todas las impresiones normales cuando /collection elige una no apta."""
    query = f'!"{name}" game:paper lang:en -set:sld -set:slp -set:trk -set:trc'
    url = "https://api.scryfall.com/cards/search?" + urlencode({
        "q": query, "unique": "prints", "order": "released", "dir": "desc",
    })
    available = []
    while url:
        # Scryfall pide mantener las consultas API debajo de diez por segundo.
        time.sleep(0.16)
        req = Request(url, headers=HEADERS)
        try:
            with urlopen(req, timeout=35) as response:
                data = json.load(response)
        except HTTPError as exc:
            if exc.code == 404:
                break
            raise
        if data.get("object") != "list":
            raise ValueError("Respuesta de búsqueda inesperada para " + name)
        available.extend(c for c in data.get("data", []) if valid_card(c, name))
        if available:
            # Scryfall entrega las más recientes primero; preferir las regulares.
            return next((c for c in available if not c.get("promo") and not c.get("full_art")), available[0])
        next_page = data.get("next_page") if data.get("has_more") else None
        url = next_page if next_page and next_page.startswith("https://api.scryfall.com/") else None
    return None


def metadata_for(cards):
    names = {c["name"].casefold(): c["name"] for c in cards}
    identifiers = [identifier_for(c["name"]) for c in cards]
    chosen = {}
    for c in get_collection(identifiers):
        name = names.get(c.get("name", "").casefold())
        if name and valid_card(c, name):
            chosen[name] = c
    missing = [c["name"] for c in cards if c["name"] not in chosen]
    for name in missing:
        print(f"  Buscando otra impresión oficial: {name}...", flush=True)
        alternative = search_printing(name)
        if alternative:
            chosen[name] = alternative
            print(f"    Encontrada: {alternative['set'].upper()} #{alternative['collector_number']}", flush=True)
    missing = [c["name"] for c in cards if c["name"] not in chosen]
    if missing:
        raise ValueError("Scryfall no devolvió una reproducción válida de: " + ", ".join(missing))
    return chosen


def download_one(card, official, scratch):
    folder = scratch / "images"
    out = folder / (card["id"] + ".webp")
    url = official["image_uris"]["normal"]
    if not url.startswith("https://cards.scryfall.io/"):
        raise ValueError("URL inesperada: " + card["name"])
    req = Request(url, headers={"User-Agent": HEADERS["User-Agent"], "Accept": "image/*"})
    with urlopen(req, timeout=40) as response:
        raw = response.read(8 * 1024 * 1024 + 1)
    if len(raw) > 8 * 1024 * 1024:
        raise ValueError("Imagen demasiado grande: " + card["name"])
    with Image.open(io.BytesIO(raw)) as source:
        source.load()
        width, height = source.size
        if width < 400 or height < 550 or not 1.25 <= height / width <= 1.55:
            raise ValueError("Imagen de carta incompleta: " + card["name"])
        source.convert("RGB").save(out, "WEBP", quality=90, method=6)
    with Image.open(out) as check:
        check.verify()
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument("--dry-run", action="store_true", help="Solo audita las rutas; no descarga ni escribe.")
    args = parser.parse_args()
    root = args.root.resolve()
    source, text, match, cards = load_source(root)
    current = [c for c in cards if not str(c.get("faceImage", "")).endswith(".webp")
               or not (root / "assets" / str(c.get("faceImage", ""))).is_file()]
    print(f"Catálogo: {len(cards)} tierras dobles; pendientes de arte completo: {len(current)}.")
    for c in current:
        print(f"  {c['id']}: {c['name']}")
    if args.dry_run or not current:
        return 0
    # Una petición por colección (50 nombres/ediciones), no una consulta por carta.
    print("\nConsultando las impresiones oficiales en Scryfall...", flush=True)
    chosen = metadata_for(cards)
    print(f"{len(chosen)}/50 impresiones verificadas. Descargando imágenes completas...", flush=True)
    with tempfile.TemporaryDirectory(prefix="manarogue_duales_") as temp:
        scratch = Path(temp)
        (scratch / "images").mkdir()
        completed = {}
        with ThreadPoolExecutor(max_workers=4) as pool:
            tasks = {pool.submit(download_one, c, chosen[c["name"]], scratch): c for c in cards}
            for future in as_completed(tasks):
                c = tasks[future]
                completed[c["id"]] = future.result()
                p = chosen[c["name"]]
                print(f"  OK {len(completed):02}/50: {c['name']} ({p['set'].upper()} #{p['collector_number']})", flush=True)
        if len(completed) != 50:
            raise ValueError("Descarga incompleta; se conservan las referencias originales.")
        for c in cards:
            official = chosen[c["name"]]
            art = "art/cards/duals/" + c["id"] + ".webp"
            c.update(faceImage=art, img=art, art=art, faceKind="official",
                     scryfallId=official["id"],
                     printing={"set": official["set"].upper(), "number": official["collector_number"], "foil": False})
        new_text = text[:match.start(2)] + json.dumps(cards, ensure_ascii=False, separators=(",", ":")) + text[match.end(2):]
        # Los 50 archivos se instalan antes de cambiar las rutas; los SVG se conservan.
        dest = root / "assets" / "art" / "cards" / "duals"
        dest.mkdir(parents=True, exist_ok=True)
        for c in cards:
            target = dest / (c["id"] + ".webp")
            stage = target.with_suffix(".webp.tmp")
            shutil.copyfile(completed[c["id"]], stage)
            os.replace(stage, target)
        backup = source.with_name(source.name + ".backup-" + datetime.now().strftime("%Y%m%d-%H%M%S"))
        shutil.copy2(source, backup)
        staged_source = source.with_suffix(".js.tmp")
        staged_source.write_text(new_text, encoding="utf-8")
        os.replace(staged_source, source)
    print("\nCOMPLETADO: 50/50 tierras con caras oficiales de Scryfall. Conservadas IDs, rarezas, reglas y SVG originales.")
    print("Puedes verificar el resultado con: node tools/validar.cjs")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (HTTPError, URLError, OSError, ValueError, KeyError) as error:
        print(f"\nERROR: {error}. No se sustituyó el catálogo antes de verificar las 50 descargas.", file=sys.stderr)
        raise SystemExit(1)

