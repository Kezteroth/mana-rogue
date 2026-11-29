#!/usr/bin/env python3
"""Descarga cartas de Doom/Loki y 40 tierras básicas normales desde Scryfall."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode

from descargar_arte_v039 import download_card, download_image, fetch_json, scryfall_index

ART = Path(__file__).resolve().parents[1] / "assets" / "art"

NEW_CARDS = [
    ("msc", "157", "Lethal Scheme", "c37_lethal_scheme"),
    ("tla", "137", "Firebender Ascension", "c37_firebender_ascension"),
    ("fic", "56", "Gogo, Mysterious Mime", "c37_gogo_mime"),
    ("wth", "53", "Teferi's Veil", "c37_teferis_veil"),
]
LAND_SETS = {
    "msh": ("msh", "spm", "fdn"),
    "hob": ("hob", "ltr", "ltc"),
    "fdn": ("fdn",),
    "acr": ("acr", "fdn"),
    "lci": ("lci",),
    "inr": ("inr", "vow", "mid"),
    "fin": ("fin", "fic", "neo"),
    "ecl": ("ecl", "lrw", "fdn"),
}
LAND_NAMES = {"S":"Plains", "M":"Island", "N":"Swamp", "F":"Mountain", "V":"Forest"}


def is_normal_basic(card, name):
    return (
        card.get("name") == name
        and card.get("full_art") is False
        and "Basic Land" in card.get("type_line", "")
        and card.get("image_status") not in {"missing", "placeholder"}
    )


def land_printing(name, candidates, indexed_lands):
    for set_code in candidates:
        if indexed_lands:
            results = indexed_lands.get((set_code, name), [])
        else:
            query = urlencode({"q": f'!"{name}" t:basic game:paper lang:en set:{set_code} -is:fullart', "unique":"prints"})
            try:
                results = fetch_json("https://api.scryfall.com/cards/search?" + query).get("data", [])
            except OSError as exc:
                if getattr(exc, "code", None) != 404:
                    raise
                results = []
        checked = [card for card in results if is_normal_basic(card, name)]
        if checked:
            return min(checked, key=lambda card: (card.get("promo", False), len(card["collector_number"]), card["collector_number"]))
    raise ValueError(f"No hay tierra normal para {name} en {', '.join(candidates)}")


def download_land(group, color, name, indexed_lands):
    card = land_printing(name, LAND_SETS[group], indexed_lands)
    out = ART / "lands" / group / (color + ".webp")
    out.parent.mkdir(parents=True, exist_ok=True)
    download_image(card, str(out), max_height=560)
    print(f"  OK: {group}/{color} ({name} · {card['set'].upper()} #{card['collector_number']})", flush=True)


def main():
    sets = {code for candidates in LAND_SETS.values() for code in candidates}
    card_keys = {(s, n) for s, n, _, _ in NEW_CARDS}
    cards, lands = {}, {}
    for card in scryfall_index():
        key = (card["set"], card["collector_number"])
        if key in card_keys:
            cards[key] = card
        name = card["name"]
        if card["set"] in sets and name in LAND_NAMES.values() and is_normal_basic(card, name):
            lands.setdefault((card["set"], name), []).append(card)

    print("=== Cartas de Doom y Loki ===", flush=True)
    card_ok = 0
    with ThreadPoolExecutor(max_workers=8 if lands else 1) as pool:
        card_jobs = [
            (name, pool.submit(download_card, s, n, name, f"art/cards/c8_c19/{cid}.webp", cards.get((s,n))))
            for s, n, name, cid in NEW_CARDS
        ]
        for name, job in card_jobs:
            try:
                card_ok += bool(job.result())
            except (OSError, ValueError) as exc:
                print(f"  ERROR {name}: {exc}", flush=True)

        print(f"Cartas de Doom y Loki: {card_ok}/{len(NEW_CARDS)}")
        print("=== Tierras básicas normales por expansión ===", flush=True)
        land_jobs = [
            (group, color, pool.submit(download_land, group, color, name, lands))
            for group in LAND_SETS
            for color, name in LAND_NAMES.items()
        ]
        failures = 0
        for group, color, job in land_jobs:
            try:
                job.result()
            except (OSError, ValueError) as exc:
                failures += 1
                print(f"  ERROR {group}/{color}: {exc}", flush=True)
    total = len(land_jobs)
    print(f"\nCompletado: {total-failures}/{total} tierras normales descargadas. Fallidas: {failures}")
    return int(failures > 0 or card_ok != len(NEW_CARDS))


if __name__ == "__main__":
    raise SystemExit(main())
