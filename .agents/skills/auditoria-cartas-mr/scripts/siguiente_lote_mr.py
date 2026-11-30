#!/usr/bin/env python3
"""Extrae el siguiente lote de IDs pendientes de docs/revision-cartas-MR.csv
y opcionalmente consulta su texto Oracle oficial en Scryfall."""

import argparse
import json
import os
import sys
import time
import urllib.parse
import urllib.request

CSV_REL = os.path.join("docs", "revision-cartas-MR.csv")
UA = "ManaRogue-Auditor/1.0 (Antigravity Skill)"


def load_csv(csv_path):
    with open(csv_path, "rb") as f:
        lines = f.read().decode("utf-8-sig").splitlines()
    rows = []
    for line in lines[1:]:
        if not line.strip():
            continue
        cols = line.split(";")
        while len(cols) < 9:
            cols.append("")
        rows.append({
            "id": cols[0],
            "carta": cols[1],
            "sobres": [s.strip() for s in cols[2].split(",") if s.strip()],
            "sobres_raw": cols[2],
            "arte": cols[3],
            "estado": cols[4],
            "version": cols[5],
        })
    return rows


def fetch_scryfall(name):
    url = "https://api.scryfall.com/cards/named?exact=" + urllib.parse.quote(name)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=10) as r:
        d = json.loads(r.read().decode("utf-8"))
    pt = f"{d.get('power')}/{d.get('toughness')}" if "power" in d else ""
    return {
        "name": d.get("name", name),
        "mana_cost": d.get("mana_cost", ""),
        "type_line": d.get("type_line", ""),
        "pt": pt,
        "url": d.get("scryfall_uri", "").split("?")[0],
        "oracle": (d.get("oracle_text") or "").replace("\n", " // "),
    }


def main():
    ap = argparse.ArgumentParser(description="Siguiente lote de auditoría Mana Rogue")
    ap.add_argument("--root", default=".", help="Raíz del proyecto ManaRogue")
    ap.add_argument("--sobre", default="", help="Priorizar un sobre específico (ej. C22)")
    ap.add_argument("--cantidad", type=int, default=25, help="Cantidad de IDs a listar")
    ap.add_argument("--scryfall", action="store_true", help="Consultar texto Oracle en Scryfall")
    args = ap.parse_args()

    csv_path = os.path.join(args.root, CSV_REL)
    if not os.path.isfile(csv_path):
        print(f"ERROR: No se encontró {csv_path}", file=sys.stderr)
        sys.exit(1)

    rows = load_csv(csv_path)
    tot_corr = sum(1 for r in rows if r["estado"] == "Corregida")
    tot_comp = sum(1 for r in rows if r["estado"] == "Comprobada")
    pending = [r for r in rows if r["estado"] == "Pendiente de revisión individual"]

    print(f"Resumen CSV: {len(rows)} IDs | {tot_corr + tot_comp} revisados ({tot_corr} corregidos, {tot_comp} comprobados) | {len(pending)} pendientes")

    if args.sobre:
        in_pack = [r for r in pending if args.sobre in r["sobres"]]
        others = [r for r in pending if args.sobre not in r["sobres"]]
        selected = (in_pack + others)[: args.cantidad]
        print(f"Sobre {args.sobre}: {len(in_pack)} pendientes -> seleccionando {len(selected)} IDs")
    else:
        selected = pending[: args.cantidad]

    print("\n| # | Sobre(s) | Carta | ID | Arte local |")
    print("| --- | --- | --- | --- | --- |")
    for i, r in enumerate(selected, 1):
        art_ok = "OK" if r["arte"] and os.path.isfile(os.path.join(args.root, "assets", r["arte"])) else "FALTA"
        print(f"| {i} | {r['sobres_raw']} | {r['carta']} | `{r['id']}` | `{r['arte']}` ({art_ok}) |")

    if args.scryfall:
        print("\n=== ORACLE SCRYFALL ===")
        for i, r in enumerate(selected, 1):
            try:
                info = fetch_scryfall(r["carta"])
                print(f"\n[{i}] {r['id']} | {info['name']} | {info['mana_cost']} | {info['type_line']} {info['pt']}")
                print(f"URL: {info['url']}")
                print(f"ORACLE: {info['oracle']}")
            except Exception as e:
                print(f"\n[{i}] {r['id']} ({r['carta']}) ERROR Scryfall: {e}")
            time.sleep(0.08)


if __name__ == "__main__":
    main()
