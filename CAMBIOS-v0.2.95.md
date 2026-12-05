# Mana Rogue v0.2.95 — jugar en el navegador (móvil y escritorio) y versión web para itch.io

Base: `origin/main` a51ab05 (v0.2.94).

Decisión de David: publicar el juego en la web (itch.io), **abierto, gratis y sin anuncios**, para que se pueda probar sin descargar nada, y adaptarlo para jugar en el navegador del ordenador y del teléfono.

## 1. Cambios

| # | Antes (v0.2.94) | Ahora (v0.2.95) | Archivo |
|---|---|---|---|
| 1 | Solo había APK de Android | **Versión web empaquetada para itch.io**: `python tools/empaquetar_web.py` genera `../ManaRogue-Web-v0.2.95.zip` (722 archivos, 201 MB). Las 1.344 imágenes de cartas van en 30 paquetes de ~6 MB que se descargan cuando hacen falta (itch.io admite 1.000 archivos como mucho). Incluye el aviso de contenido de fans de Wizards en el menú principal | `tools/empaquetar_web.py` (nuevo) |
| 2 | En escritorio, la mesa del duelo medía 940 px como máximo y las cartas, como en el móvil | Con ratón y una ventana de al menos 1000 × 640: **mesa de hasta 1480 px** y **cartas más grandes** (mano hasta 168 px, campo hasta 150 px, combate hasta 210 px, según el alto de la ventana). En el móvil no cambia nada | `ui-web-095.js`, `web-095.css`, `ui-duel.js` (`layout()` consulta `UI.duelLimits`) |
| 3 | Para leer una carta había que hacer clic derecho o mantenerla pulsada | En escritorio, **al dejar el ratón sobre una carta del duelo se ve ampliada**: encima de la mano o al lado de la carta del campo. El clic derecho sigue abriendo el detalle | `ui-web-095.js`, `web-095.css` |
| 4 | Sin teclado | **Atajos**: Esc = atrás o menú del duelo, 1–5 = fases del turno (Inicio, Principal 1, Combate, Principal 2, Fin), F = pantalla completa. No se activan mientras se escribe ni con una ventana abierta | `ui-web-095.js` |
| 5 | En el navegador del móvil, la barra de direcciones quitaba espacio | Botón **«Pantalla completa»** en el menú principal (y en el teléfono intenta fijar la vertical). Solo aparece si el navegador lo permite | `ui-web-095.js` |
| 6 | El botón Atrás del navegador salía de la página en mitad de un duelo | **Atrás hace lo mismo que en la app Android** (`MRBack`): cierra la ventana abierta, abre el menú del duelo o de la expedición. En el menú principal deja salir | `ui-web-095.js` |
| 7 | Las partidas solo vivían en el almacenamiento del navegador | **Copia de seguridad** en el menú principal: descargar e importar un archivo, o copiar y pegar como texto. Importar pide confirmación, reemplaza todas las claves `mana-rogue*` y reinicia | `ui-web-095.js`, `web-095.css` |

- **App Android:** no cambia nada salvo el botón «Copia de seguridad» (solo por texto). El Atrás lo sigue gestionando `MainActivity.java`.
- **Descartado:** pasar las cartas JPG a WebP en la versión web. El 76 % ya es WebP y las 318 JPG restantes ahorrarían unos 12 MB de 200; además, los paquetes ya evitan descargarlo todo de golpe.
- **Partidas guardadas:** ningún formato cambia. La copia de seguridad guarda las mismas claves tal cual.

## 2. Pruebas

- `tests/test_web_095_dom.cjs` (nuevo, en `tools/validar.cjs` tras `test_economia_094.cjs`), 9 escenarios:
  - copia de seguridad (qué recoge, validación, importación que borra lo anterior y bloquea `App.save`);
  - topes del duelo en móvil, ventana estrecha y escritorio;
  - registro en `index.html` y uso en `ui-duel.js`;
  - botones del menú sin duplicados;
  - app Android sin modo navegador;
  - botón Atrás;
  - atajos de teclado.

  En la base no existe `ui-web-095.js` (funcionalidad nueva). **Ahora: 9/9.**
- **Puerta de salida:** `node tools/validar.cjs --fichas-estrictas` → código 0.
- Fuera de `validar`: `test_art_dom` OK, `test_fx_071_dom` 9/9.

**Navegador** (versión web empaquetada, servidor local en el puerto 8766, sin tocar la partida real):
- **Escritorio 1280 × 800:**
  - mesa a todo el ancho y mano de 159 px por carta (antes 118);
  - vista ampliada legible encima de la mano;
  - Esc abre y cierra el menú del duelo, y el Atrás del navegador también.
- **Móvil 375 × 812:**
  - diseño sin cambios y topes normales;
  - la copia de seguridad exporta e importa las mismas 6 claves y la partida sigue al reiniciar.
- **Cartas:** se cargan desde los paquetes; 0 errores de consola salvo `favicon.ico` y la música del menú, que no está en el repositorio.

## 3. Versión

0.2.95 (`versionCode` 96) en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml`.
