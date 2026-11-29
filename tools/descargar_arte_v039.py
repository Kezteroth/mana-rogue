#!/usr/bin/env python3
"""
ManaRogue v0.2.39 — Descargador oficial de arte desde Scryfall.
- Descarga los 14 destinos de cartas de reemplazo (0 Planeswalkers, 0 Pirexianos, 0 Smothering Tithe).
- Reemplaza los artes de Star Trek (TRC/TRK) y Secret Lair no temáticos (SLD) por ediciones modernas limpias (FIC, FDN, EOC, BRR, ODY).
- Mantiene intactas las 40 tierras básicas normales (-is:fullart) por personaje.
- Prohíbe globalmente -set:sld -set:slp -set:trk -set:trc en consultas de fallback.
"""
import gzip
import io
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

HEADERS = {
    "User-Agent": "ManaRogueArtDownloader/0.2.39 (offline-card-game)",
    "Accept": "application/json",
}

# Exact (set, collector_number, fallback_name, output_rel_path)
CARDS_V039 = [
    ("afr", "123", "Vampire Spawn", "art/cards/official-expansions/b2_negro_07.webp"),
    ("stx", "197", "Killian, Ink Duelist", "art/cards/official-expansions/b3_blanco_negro_05.webp"),
    # Reemplazos sin Planeswalkers, Pirexianos ni Smothering Tithe
    ("lci", "239", "Saheeli, the Sun's Brilliance", "art/cards/official-expansions/c24_005.webp"),
    ("lci", "212", "The Skullspore Nexus", "art/cards/c8-c19/c35_skullspore_nexus.webp"),
    ("bro", "18",  "Myrel, Shield of Argive", "art/cards/c8-c19/c35_myrel_argive.webp"),
    ("dft", "3",   "Basri, Tomorrow's Champion", "art/cards/c8-c19/c35_basri_champion.webp"),
    ("mid", "1",   "Adeline, Resplendent Cathar", "art/cards/c8-c19/c35_adeline_cathar.webp"),
    ("ltc", "31",  "Cavern-Hoard Dragon", "art/cards/c8-c19/c35_cavern_hoard_dragon.webp"),
    ("soc", "176", "Sram, Senior Edificer", "art/cards/c8-c19/c35_sram_edificer.webp"),
    ("inr", "98",  "Bloodline Keeper", "art/cards/c8-c19/c35_bloodline_keeper.webp"),
    ("blb", "90",  "Darkstar Augur", "art/cards/c8-c19/c35_darkstar_augur.webp"),
    ("blb", "90",  "Darkstar Augur", "art/cards/official-expansions/b2_negro_30.webp"),
    ("otc", "235", "Niv-Mizzet, Parun", "art/cards/c8-c19/c35_niv_mizzet_parun.webp"),
    ("tdm", "161", "Surrak, Elusive Hunter", "art/cards/c8-c19/c35_surrak_elusive.webp"),
    ("thb", "158", "Tectonic Giant", "art/cards/c8-c19/c35_tectonic_giant.webp"),

    # Reemplazos de artes Star Trek (TRC) y Secret Lair (SLD) por ediciones modernas limpias
    ("fic", "300", "Cultivate", "art/cards/official-expansions/b2_verde_19.webp"),
    ("fic", "300", "Cultivate", "art/cards/official-expansions/relic25_card_007.webp"),
    ("fic", "256", "Swords to Plowshares", "art/cards/official-expansions/relic25_card_014.webp"),
    ("fdn", "188", "Abrade", "art/cards/official-expansions/b2_rojo_20.webp"),
    ("fdn", "583", "Valorous Stance", "art/cards/official-expansions/b2_blanco_22.webp"),
    ("eoc", "131", "Astral Cornucopia", "art/cards/official-expansions/c24_051.webp"),
    ("brr", "124", "Unwinding Clock", "art/cards/official-expansions/c24_075.webp"),
    ("ody", "229", "Bearscape", "art/cards/c8-c19/c35_bearscape.webp"),
]


def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_bytes(url):
    req = urllib.request.Request(url, headers={"User-Agent": HEADERS["User-Agent"]})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read()


def image_urls(card):
    if not card.get("image_uris") and card.get("card_faces"):
        card = card["card_faces"][0]
    uris = card.get("image_uris", {})
    return [uris[key] for key in ("normal", "large", "png") if uris.get(key)]


def download_image(card, out_path, max_height=None):
    urls = image_urls(card)
    if not urls:
        raise ValueError("Sin escaneo de carta en Scryfall")
    for url in urls:
        try:
            with Image.open(io.BytesIO(fetch_bytes(url))) as source:
                if source.width < 480 or source.height < 650:
                    raise ValueError(f"Escaneo incompleto: {source.size}")
                im = source.convert("RGB")
            break
        except (OSError, ValueError) as exc:
            last_error = exc
    else:
        raise last_error
    if max_height:
        im.thumbnail((max_height, max_height), Image.Resampling.LANCZOS)
    staged_path = out_path + ".tmp"
    im.save(staged_path, "WEBP", quality=86, method=6)
    os.replace(staged_path, out_path)


def scryfall_index():
    path = os.environ.get("MANAROGUE_SCRYFALL_JSONL_GZ")
    if path:
        with gzip.open(path, "rt", encoding="utf-8") as records:
            for record in records:
                card = json.loads(record)
                if card.get("lang") == "en" and "paper" in card.get("games", []):
                    yield card


def matches_card(card, name):
    if not card or card.get("set") in {"sld", "slp", "trk", "trc"}:
        return False
    printed = card.get("name", "").split(" // ", 1)[0].casefold()
    return printed == name.casefold()


def download_card(set_code, number, name, rel_out, cached_card=None):
    out_path = os.path.join(ASSETS, rel_out)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    card = cached_card
    if not card:
        try:
            card = fetch_json(f"https://api.scryfall.com/cards/{set_code}/{number}")
        except urllib.error.HTTPError as exc:
            if exc.code != 404:
                raise
    if not matches_card(card, name):
        q = urllib.parse.quote(f'!"{name}" game:paper lang:en -set:sld -set:slp -set:trk -set:trc')
        data = fetch_json(f"https://api.scryfall.com/cards/search?q={q}&order=released")
        card = next((c for c in data.get("data", []) if matches_card(c, name)), None)
    if not card:
        print(f"[ERR] No encontrado en Scryfall: {name} ({set_code} #{number})")
        return False
    download_image(card, out_path)
    print(f"[OK] {name} ({card.get('set','').upper()} #{card.get('collector_number','')}) -> {rel_out}")
    return True


def main():
    keys = {(set_code, number) for set_code, number, _, _ in CARDS_V039}
    cached = {
        (card["set"], card["collector_number"]): card
        for card in scryfall_index()
        if (card["set"], card["collector_number"]) in keys
    }
    ok = 0
    with ThreadPoolExecutor(max_workers=6 if cached else 1) as pool:
        jobs = [
            (name, pool.submit(download_card, set_code, number, name, out, cached.get((set_code, number))))
            for set_code, number, name, out in CARDS_V039
        ]
        for name, job in jobs:
            try:
                ok += bool(job.result())
            except Exception as e:
                print(f"[ERR] {name}: {e}")
    print(f"\nCompletado: {ok}/{len(CARDS_V039)} cartas descargadas en WebP.")
    return 0 if ok == len(CARDS_V039) else 1


if __name__ == "__main__":
    sys.exit(main())
