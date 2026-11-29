# Mana Rogue · Prompts de arte para el HUD del duelo (v0.2.62)

El HUD nuevo (`assets/js/ui-hud.js` + `assets/css/hud.css`) ya funciona solo con CSS. Estas 7 imágenes son **opcionales**: sustituyen el dibujo en CSS por arte pintado a juego con la insignia de vida (`art/fx/life_badge.webp`) y las píldoras de fase (`art/fx/phase_pill_on.webp`).

| Clave | Archivo | Tamaño final | Dónde se ve |
|---|---|---|---|
| `mana_bar` | `assets/art/hud/mana_bar.webp` | 384 × 48 | Tubo de cristal de la barra de maná libre |
| `hint_plate` | `assets/art/hud/hint_plate.webp` | 768 × 96 | Placa de la pista contextual bajo la barra de fases |
| `lethal_icon` | `assets/art/hud/lethal_icon.webp` | 128 × 128 | Calavera de la etiqueta «LETAL» |
| `incoming_icon` | `assets/art/hud/incoming_icon.webp` | 128 × 128 | Espada de la previsión de daño (−N / ⚔N) |
| `thinking_bubble` | `assets/art/hud/thinking_bubble.webp` | 128 × 96 | Bocadillo «el rival está pensando» |
| `vignette_low` | `assets/art/hud/vignette_low.webp` | 720 × 1280 | Viñeta roja de vida baja (≤ 5) |
| `phase_flash` | `assets/art/hud/phase_flash.webp` | 256 × 256 | Destello al entrar en una fase |

## 1. Prompt para el agente de IA (copiar entero)

> **Estado (v0.2.62):** las 7 imágenes ya están instaladas desde `Mana-Rogue-Arte-HUD-v0.2.62.zip`. La barra de vida y su marco (`hp_frame`) se retiraron del juego a petición de David.

> Pega este bloque en el agente que vaya a generar las imágenes (con acceso a un generador de imágenes y a esta carpeta del proyecto).

```text
Eres el artista técnico de Mana Rogue, un roguelike de cartas offline para Android (WebView) con interfaz oscura (#0b1116) y dorada (#f0cb7a).
Tu tarea: generar 8 elementos de HUD, guardarlos en assets/art/hud/ y activarlos.

REGLAS
- Estilo idéntico a assets/art/fx/life_badge.webp y assets/art/fx/phase_pill_on.webp: ábrelas y úsalas como referencia de estilo (style reference / image prompt).
- PNG con transparencia real (canal alfa). Si el generador no da alfa, usa fondo #808080 liso y recórtalo después; para vignette_low el centro debe ser 100 % transparente.
- Sin texto, letras, números, logotipos ni marcas de agua. Un solo elemento por imagen, centrado, sin recortar.
- Genera a 2× o más del tamaño final y en la proporción indicada; el script redimensiona.
- Nombra cada archivo exactamente con su clave: assets/art/hud/<clave>.png
- Cuando estén las 8 (o las que salgan bien), ejecuta:  python tools/hud_arte.py
  Ese script convierte a .webp, ajusta el tamaño y activa las claves en assets/js/ui-hud.js (HUD_ART_READY). No edites nada más.
- Comprueba: abre assets/index.html (servidor local: python -m http.server 8765 --directory assets), inicia un «Duelo libre» y verifica que no hay errores en la consola y que cada pieza se ve nítida a tamaño móvil (375 px de ancho).
- Si una imagen no queda bien, borra su .png/.webp y vuelve a ejecutar el script: el juego vuelve al dibujo en CSS.

BLOQUE DE ESTILO (anteponer a cada prompt):
Hand-painted dark-fantasy game UI element, hammered antique bronze and worn brass with fine engraved filigree, subtle gold leaf highlights on the raised edges, painterly texture with visible brush work, warm rim light from the upper left, deep shadows, matte metal (not chrome), consistent with a gothic grimoire card game interface. Orthographic front view, perfectly centered, symmetric where it makes sense, isolated on a fully transparent background.

NEGATIVO (añadir como negative prompt o "Avoid:"):
text, letters, numbers, runes that look like letters, logo, watermark, signature, photorealistic photo, 3D render look, plastic, glossy chrome, neon, lens flare, cartoon, chibi, flat vector, mobile casino UI, busy background, scene, characters, cropped element, perspective tilt, drop shadow baked outside the object

LAS 8 IMÁGENES
2) mana_bar — 1536×192 (8:1). Subject: an empty horizontal glass vial frame for a mana gauge: thin bronze cradle holding a clear crystal tube, faint cyan reflections on the glass, the inside of the tube transparent and empty, small engraved droplet motif on each end cap.
3) hint_plate — 3072×384 (8:1). Subject: a long, low-profile dark slate plaque with a thin hammered-bronze border and tiny corner rivets, the inner field a smooth dark blue-black stone (#0d151c) with very low detail so white text can be read on top, slightly translucent edges, no ornaments in the center area.
4) lethal_icon — 512×512 (1:1). Subject: a small menacing skull with a crack across the brow, painted in bone white and vermilion red, wreathed by a thin ring of red embers, bold silhouette that reads at 14 pixels, no background.
5) incoming_icon — 512×512 (1:1). Subject: a single short sword pointing diagonally down-right, bronze hilt, steel blade with a red glint at the tip, simple bold silhouette that reads at 12 pixels, no background.
6) thinking_bubble — 512×384 (4:3). Subject: an empty rounded speech bubble made of dark smoky glass with a thin bronze rim and a small tail on the lower left, the inside empty and dark (three dots are drawn by the game on top), faint warm red inner glow.
7) vignette_low — 1440×2560 (9:16). Subject: a full-screen danger vignette overlay: deep crimson and blood-red smoky edges with faint cracked-glass veins and drifting embers creeping in from all four borders, fading smoothly to 100% transparent in the central 60% of the image, no objects, no frame, darkest in the corners.
8) phase_flash — 1024×1024 (1:1). Subject: a radial burst of warm golden light: thin sharp rays and a soft circular glow ring with tiny sparks, bright center fading to transparent edges, designed to be blended with "screen" mode on a dark UI.

ENTREGA
Lista qué claves quedaron activadas (salida de tools/hud_arte.py) y una captura del duelo en 375×812 mostrando el HUD.
```

## 2. Prompts sueltos (para generar a mano, uno por imagen)

Cada prompt = **bloque de estilo** + la línea *Subject* de su imagen + el **negativo**. Están en inglés porque los generadores responden mejor.

**Bloque de estilo**

```text
Hand-painted dark-fantasy game UI element, hammered antique bronze and worn brass with fine engraved filigree, subtle gold leaf highlights on the raised edges, painterly texture with visible brush work, warm rim light from the upper left, deep shadows, matte metal (not chrome), consistent with a gothic grimoire card game interface. Orthographic front view, perfectly centered, symmetric where it makes sense, isolated on a fully transparent background.
```

**Negativo**

```text
text, letters, numbers, runes that look like letters, logo, watermark, signature, photorealistic photo, 3D render look, plastic, glossy chrome, neon, lens flare, cartoon, chibi, flat vector, mobile casino UI, busy background, scene, characters, cropped element, perspective tilt, drop shadow baked outside the object
```

| Clave | Proporción | Subject |
|---|---|---|
| `mana_bar` | 8:1 | an empty horizontal glass vial frame for a mana gauge: thin bronze cradle holding a clear crystal tube, faint cyan reflections, the inside transparent and empty, small engraved droplet motif on each end cap |
| `hint_plate` | 8:1 | a long, low-profile dark slate plaque with a thin hammered-bronze border and tiny corner rivets, inner field smooth dark blue-black stone with very low detail so text can sit on top |
| `lethal_icon` | 1:1 | a small menacing skull with a crack across the brow, bone white and vermilion, wreathed by a thin ring of red embers, bold silhouette that reads at 14 px |
| `incoming_icon` | 1:1 | a single short sword pointing diagonally down-right, bronze hilt, steel blade with a red glint at the tip, bold silhouette that reads at 12 px |
| `thinking_bubble` | 4:3 | an empty rounded speech bubble of dark smoky glass with a thin bronze rim and a small tail on the lower left, inside empty and dark, faint warm red inner glow |
| `vignette_low` | 9:16 | full-screen danger vignette: crimson smoky edges with faint cracked-glass veins and embers creeping in from all borders, fading to 100% transparent in the central 60% |
| `phase_flash` | 1:1 | radial burst of warm golden light: thin sharp rays, soft glow ring, tiny sparks, bright center fading to transparent edges, for screen blending |

## 3. Instalar las imágenes

1. Guarda cada PNG como `assets/art/hud/<clave>.png`.
2. Ejecuta:

   ```powershell
   python tools/hud_arte.py
   ```

   Convierte a `.webp` con el tamaño final y escribe las claves listas en `HUD_ART_READY` (`assets/js/ui-hud.js`).
3. Abre un duelo y revisa. Para desactivar una pieza, borra su `.png` y su `.webp` y vuelve a ejecutar el script.
4. Antes de compilar el APK, pasa la puerta de salida habitual: `node tools/validar.cjs --fichas-estrictas`.
