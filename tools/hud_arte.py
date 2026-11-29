#!/usr/bin/env python3
"""Mana Rogue — prepara el arte opcional del HUD (v0.2.62).

Uso:  python tools/hud_arte.py

1. Busca en assets/art/hud/ las imágenes generadas (PNG, JPG o WEBP) con los nombres esperados.
2. Las redimensiona al tamaño del catálogo, conserva la transparencia y las guarda como .webp.
3. Mueve los maestros PNG a arte-fuente/hud/ (fuera del APK).
4. Activa en assets/js/ui-hud.js (lista HUD_ART_READY) solo las claves cuyo .webp existe.

No toca ningún otro archivo. Si una imagen falta, el juego sigue usando el dibujo en CSS.
"""
from pathlib import Path
import re
import sys

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit('Falta Pillow: pip install pillow')

ROOT = Path(__file__).resolve().parents[1]
HUD = ROOT / 'assets' / 'art' / 'hud'
JS = ROOT / 'assets' / 'js' / 'ui-hud.js'
# Los maestros PNG no viajan en el APK: tras convertirlos se guardan aquí, fuera de assets/.
MASTERS = ROOT / 'arte-fuente' / 'hud'

# clave: (ancho, alto). Coincide con HUD_ART en ui-hud.js y con docs/PROMPTS-HUD-v0.2.62.md.
SIZES = {
    'mana_bar': (384, 48),
    'hint_plate': (768, 96),
    'lethal_icon': (128, 128),
    'incoming_icon': (128, 128),
    'thinking_bubble': (128, 96),
    'vignette_low': (720, 1280),
    'phase_flash': (256, 256),
}


def prepare(key, size):
    target = HUD / f'{key}.webp'
    sources = [p for ext in ('png', 'jpg', 'jpeg', 'webp') for p in HUD.glob(f'{key}.{ext}') if p != target]
    sources += [p for ext in ('png', 'jpg', 'jpeg') for p in MASTERS.glob(f'{key}.{ext}')] if not sources and not target.exists() else []
    src = sources[0] if sources else (target if target.exists() else None)
    if not src:
        return False
    im = Image.open(src).convert('RGBA')
    if src == target and im.size == size:
        return True   # ya convertida: no se vuelve a comprimir
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    im.save(target, 'WEBP', quality=88, method=6)
    if src != target and src.parent == HUD:
        MASTERS.mkdir(parents=True, exist_ok=True)
        src.replace(MASTERS / src.name)
    print(f'  OK {key}: {src.name} -> {target.name} {size[0]}x{size[1]}')
    return True


def main():
    HUD.mkdir(parents=True, exist_ok=True)
    ready = [key for key, size in SIZES.items() if prepare(key, size)]
    missing = [k for k in SIZES if k not in ready]
    js = JS.read_text(encoding='utf-8')
    line = 'const HUD_ART_READY = [' + ', '.join(f"'{k}'" for k in ready) + '];'
    new, n = re.subn(r'const HUD_ART_READY = \[[^\]]*\];', line, js, count=1)
    if n != 1:
        sys.exit('No se encontró HUD_ART_READY en ui-hud.js')
    if new != js:
        JS.write_text(new, encoding='utf-8', newline='')
    print(f'Activadas: {len(ready)} - pendientes: {", ".join(missing) or "ninguna"}')


if __name__ == '__main__':
    main()
