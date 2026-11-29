#!/usr/bin/env python3
"""Convierte los 26 efectos visuales (VFX) de ManaRogue con fondo negro opaco
a WebP RGBA con transparencia real, preservando el brillo y eliminando bordes cuadrados.
Idempotente: omite archivos que ya tengan canal alfa transparente.
"""
import math
import os
import shutil
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    print("ERROR: Falta Pillow. Instala con: pip install pillow")
    sys.exit(1)

try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False

ROOT = Path(__file__).resolve().parent.parent
FX_DIR = ROOT / "assets" / "art" / "fx"
BACKUP_DIR = ROOT / "_backups_drive" / "fx_originales"

VFX_FILES = [
    "burn_edge.webp",
    "cast_seal_c.webp",
    "cast_seal_f.webp",
    "cast_seal_m.webp",
    "cast_seal_n.webp",
    "cast_seal_s.webp",
    "cast_seal_v.webp",
    "clash.webp",
    "counterspell.webp",
    "explosion_embers.webp",
    "explosion_fireball.webp",
    "explosion_ring.webp",
    "face_hit.webp",
    "halo_mythic.webp",
    "halo_rare.webp",
    "heal.webp",
    "legend_crown.webp",
    "mythic_rays.webp",
    "prize_flash.webp",
    "shatter_cracks.webp",
    "slash.webp",
    "summon_circle.webp",
    "summon_pillar.webp",
    "token_puff.webp",
    "void_core.webp",
    "void_disk.webp",
]


def remove_black_bg_numpy(im: Image.Image, edge_fade: bool = True) -> Image.Image:
    arr = np.array(im.convert("RGB"), dtype=np.float32) / 255.0
    h, w, _ = arr.shape
    border = np.concatenate([
        arr[:6, :, :].reshape(-1, 3),
        arr[-6:, :, :].reshape(-1, 3),
        arr[:, :6, :].reshape(-1, 3),
        arr[:, -6:, :].reshape(-1, 3),
    ], axis=0)
    bg_max = float(np.percentile(border.max(axis=1), 90))
    floor = float(np.clip(bg_max + 0.025, 0.045, 0.16))

    mx = arr.max(axis=2)
    alpha = np.clip((mx - floor) / max(1e-5, 1.0 - floor), 0.0, 1.0)
    alpha = np.power(alpha, 0.85)

    if edge_fade:
        yy = np.linspace(-1.0, 1.0, h)[:, None]
        xx = np.linspace(-1.0, 1.0, w)[None, :]
        fx = np.clip((1.0 - np.abs(xx)) / 0.08, 0.0, 1.0)
        fy = np.clip((1.0 - np.abs(yy)) / 0.08, 0.0, 1.0)
        feather = fx * fy
        feather = feather * feather * (3.0 - 2.0 * feather)
        alpha = alpha * feather

    rgb_sub = np.clip((arr - floor * 0.5) / max(1e-5, 1.0 - floor * 0.5), 0.0, 1.0)
    denom = np.maximum(alpha[:, :, None], 0.06)
    rgb_unpremul = np.clip(rgb_sub / denom, 0.0, 1.0)
    rgb_unpremul[alpha < 0.004] = 0.0

    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[:, :, :3] = (rgb_unpremul * 255.0 + 0.5).astype(np.uint8)
    out[:, :, 3] = (alpha * 255.0 + 0.5).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def remove_black_bg_pil(im: Image.Image, edge_fade: bool = True) -> Image.Image:
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()

    border_vals = []
    for x in range(w):
        for y in list(range(min(6, h))) + list(range(max(0, h - 6), h)):
            r, g, b = px[x, y]
            border_vals.append(max(r, g, b) / 255.0)
    for y in range(h):
        for x in list(range(min(6, w))) + list(range(max(0, w - 6), w)):
            r, g, b = px[x, y]
            border_vals.append(max(r, g, b) / 255.0)
    border_vals.sort()
    bg_max = border_vals[int(0.90 * (len(border_vals) - 1))] if border_vals else 0.02
    floor = max(0.045, min(0.16, bg_max + 0.025))
    inv_span = 1.0 / max(1e-5, 1.0 - floor)
    half_floor = floor * 0.5
    inv_half = 1.0 / max(1e-5, 1.0 - half_floor)

    out = Image.new("RGBA", (w, h))
    opx = out.load()

    fx_lut = [1.0] * w
    fy_lut = [1.0] * h
    if edge_fade:
        for x in range(w):
            nx = abs((2.0 * x / max(1, w - 1)) - 1.0)
            t = max(0.0, min(1.0, (1.0 - nx) / 0.08))
            fx_lut[x] = t * t * (3.0 - 2.0 * t)
        for y in range(h):
            ny = abs((2.0 * y / max(1, h - 1)) - 1.0)
            t = max(0.0, min(1.0, (1.0 - ny) / 0.08))
            fy_lut[y] = t * t * (3.0 - 2.0 * t)

    for y in range(h):
        fy = fy_lut[y]
        for x in range(w):
            r, g, b = px[x, y]
            rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
            mx = max(rf, gf, bf)
            a = max(0.0, min(1.0, (mx - floor) * inv_span))
            if a > 0.0:
                a = (a ** 0.85) * fx_lut[x] * fy
            if a < 0.004:
                opx[x, y] = (0, 0, 0, 0)
            else:
                denom = max(a, 0.06)
                ro = max(0.0, min(1.0, max(0.0, (rf - half_floor) * inv_half) / denom))
                go = max(0.0, min(1.0, max(0.0, (gf - half_floor) * inv_half) / denom))
                bo = max(0.0, min(1.0, max(0.0, (bf - half_floor) * inv_half) / denom))
                opx[x, y] = (
                    int(ro * 255.0 + 0.5),
                    int(go * 255.0 + 0.5),
                    int(bo * 255.0 + 0.5),
                    int(a * 255.0 + 0.5),
                )
    return out


def main() -> int:
    if not FX_DIR.is_dir():
        print(f"ERROR: No se encontro la carpeta {FX_DIR}")
        return 1

    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    converter = remove_black_bg_numpy if HAS_NUMPY else remove_black_bg_pil
    print(f"Motor de procesamiento: {'NumPy + Pillow' if HAS_NUMPY else 'Pillow puro'}")

    converted = 0
    skipped = 0
    missing = 0

    for name in VFX_FILES:
        path = FX_DIR / name
        if not path.is_file():
            print(f"[FALTA] {name}")
            missing += 1
            continue

        with Image.open(path) as im:
            if im.mode == "RGBA" and im.getextrema()[3][0] == 0:
                print(f"[OK YA TRANSPARENTE] {name}")
                skipped += 1
                continue
            im_copy = im.copy()

        backup_path = BACKUP_DIR / name
        if not backup_path.exists():
            shutil.copy2(path, backup_path)

        rgba = converter(im_copy, edge_fade=(name != "burn_edge.webp"))
        rgba.save(path, format="WEBP", quality=90, alpha_quality=100, method=6)
        converted += 1
        print(f"[CONVERTIDO A RGBA] {name} ({path.stat().st_size} bytes)")

    print("-" * 50)
    print(f"Listo: {converted} convertidos, {skipped} ya transparentes, {missing} faltantes.")
    print(f"Respaldos guardados en: {BACKUP_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
