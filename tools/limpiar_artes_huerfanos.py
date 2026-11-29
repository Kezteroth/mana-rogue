#!/usr/bin/env python3
"""
ManaRogue — Limpiador seguro de artes huérfanos y archivos .bak en assets/.

Verifica qué archivos dentro de assets/art/ ya NO están referenciados en ninguna
carta, sobre, personaje, reliquia, tierra básica, interfaz ni CSS/HTML, y los
elimina de forma segura para aligerar el tamaño del APK.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
ART_DIR = ASSETS / "art"

# Archivos de soporte que nunca deben borrarse aunque no sean imágenes de cartas
KEEP_ALWAYS = {
    "art/mana/mana-atlas.png",
    "art/mana/atlas.json",
}


def collect_used_paths():
    used = set(KEEP_ALWAYS)

    # 1. Portadas dual-art C1–C12 (tienda frontal + apertura 3/4)
    for i in range(1, 13):
        used.add(f"art/packs/c{i}.webp")
        used.add(f"art/packs/open/c{i}.webp")

    # 2. Tierras básicas temáticas (8 expansiones x 5 colores)
    for sc in ("msh", "hob", "fdn", "acr", "lci", "inr", "fin", "ecl"):
        for el in ("S", "M", "N", "F", "V"):
            used.add(f"art/lands/{sc}/{el}.webp")

    # 3. artKeys de ui-core.js -> art/mtrogue/<key>.webp
    ui_core = ASSETS / "js" / "ui-core.js"
    if ui_core.exists():
        txt = ui_core.read_text(encoding="utf-8", errors="ignore")
        m = re.search(r"const artKeys = new Set\(`([\s\S]*?)`", txt)
        if m:
            for k in m.group(1).strip().split():
                used.add(f"art/mtrogue/{k}.webp")

    # 4. Todas las referencias literales art/... en assets/js, assets/content, assets/css, assets/index.html
    # (Excluimos assets/data/ porque contiene snapshots históricos que ya no usa el juego)
    scan_targets = [ASSETS / "index.html"]
    for sub in ("js", "content", "css"):
        d = ASSETS / sub
        if d.exists():
            for f in d.rglob("*"):
                if f.is_file() and f.suffix.lower() in (".js", ".css", ".html") and ".bak" not in f.name:
                    scan_targets.append(f)

    pat = re.compile(r"art/[A-Za-z0-9_.\-/]+\.(?:webp|png|jpg|jpeg|svg|gif|json)")
    for f in scan_targets:
        if not f.exists():
            continue
        txt = f.read_text(encoding="utf-8", errors="ignore")
        for m in pat.finditer(txt):
            used.add(m.group(0))

    # 5. Forzar exclusión de las portadas viejas PNG c1..c12.png si ya existe su c1..c12.webp
    for i in range(1, 13):
        if (ART_DIR / "packs" / f"c{i}.webp").exists():
            used.discard(f"art/packs/c{i}.png")

    return used


def main():
    used = collect_used_paths()
    removed_files = []
    freed_bytes = 0

    # A. Eliminar archivos .bak* dentro de assets/ (para que no entren al APK)
    for f in sorted(ASSETS.rglob("*.bak*")):
        if f.is_file():
            sz = f.stat().st_size
            f.unlink()
            removed_files.append((f.relative_to(ROOT).as_posix(), sz))
            freed_bytes += sz

    # B. Eliminar artes no referenciados en assets/art/
    for f in sorted(ART_DIR.rglob("*")):
        if not f.is_file():
            continue
        rel = f.relative_to(ASSETS).as_posix()
        if rel not in used:
            sz = f.stat().st_size
            f.unlink()
            removed_files.append(("assets/" + rel, sz))
            freed_bytes += sz

    print(f"Rutas de arte activas verificadas: {len(used)}")
    print(f"Archivos sin uso eliminados:       {len(removed_files)}")
    print(f"Espacio liberado:                  {freed_bytes / (1024 * 1024):.2f} MB")
    if removed_files:
        print("\nDetalle de archivos eliminados (mayores primero):")
        for rel, sz in sorted(removed_files, key=lambda x: -x[1])[:25]:
            print(f"  - {rel} ({sz / 1024:.0f} KB)")
        if len(removed_files) > 25:
            print(f"  ... y {len(removed_files) - 25} archivos menores mas.")
    else:
        print("No se encontraron archivos huérfanos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
