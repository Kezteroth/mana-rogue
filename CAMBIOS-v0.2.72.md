# Mana Rogue v0.2.72 — Pruebas antiguas retiradas, Dragon Egg corregido y orden de CSS

**Versión:** `0.2.72` (`android:versionCode="73"`, paquete `com.david.manarogue`)

**Incluye:**
- la v0.2.71 (halos, emblema de tienda y presentación en grande);
- la guía `docs/GUIA-DESARROLLO.md`.

## 1. Las 6 pruebas obsoletas, revisadas caso por caso y retiradas

Se retiraron las 6 pruebas que proponía `docs/DIAGNOSTICO-TESTS-ANTIGUOS-E5.md`. Antes de borrarlas se ejecutó cada caso:
- **Caso obsoleto:** comprobaba datos o pantallas de una versión antigua que se cambiaron a propósito. Se retiró.
- **Caso vigente:** se conservó en una prueba sucesora y, si hacía falta, se adaptó a los IDs o datos actuales sin cambiar lo que comprueba.

Las 6 sucesoras están en `tools/validar.cjs`, cada una en su propio proceso, y tardan unos 9 s en total.

| Retirada | Sucesora | Casos vigentes conservados | Retirado por obsoleto |
|---|---|---|---|
| `test_decks_022` | `test_legado_022_cartas` | 35 | Las 39 listas de 0.2.22 (reescritas en las purgas 0.2.35/0.2.41), las imágenes de las 15 cartas de entonces y Fury of the Horde (ya no está en el catálogo) |
| `test_characters_024` | `test_legado_024_artifices` (61) y `test_rivales_sin_espejo` | 62 | Conteos de 0.2.24 (18 personajes, 54 listas), rarezas fijas de C2-C4 (cambiadas después), rebajas y sobres de 0.2.24, Brudiclad (fuera del catálogo) y Gavel (revisado en 0.2.64; lo cubre `test_revision_cartas_064`) |
| `test_ui_024` | `test_legado_024_ui` | 6 | La lista de 8 sobres y 9 rutas del menú, y los recuentos fijos de rareza |
| `test_mana_ui` | `test_legado_mana_ui` | 6 | Tainted Isle (fuera del catálogo) |
| `test_roster_017_dom` | `test_legado_017_dom` | Toda la prueba, generalizada | El borrado de las claves de guardado de 0.2.1 (`mana-rogue-v1/v2`), que el juego ya no usa |
| `test_dinosaurios_026_dom` | `test_legado_026_dom` | 5 | Portada `.png` de C5 (ahora `.webp`) y Xenagos como rara (es mítica por `rarezas-personalizadas.js`) |

**Detalles de las adaptaciones:**
- **IDs actuales:** varias cartas siguen en el juego con otro ID de impresión desde la unificación del catálogo. Las sucesoras usan el ID actual:
  - Bear Cub → `b2_verde_06`;
  - Dragon Egg → `mox41_dragon_egg`;
  - Subterranean Tremors → `mox41_subterranean_tremors`, con su Lagarto `mox41_tok_lizard88`;
  - Dragonskull Summit → `dl_chk_nf`;
  - Sulfur Falls → `dl_chk_mf`.
- **Thirst for Knowledge:** ahora pregunta primero el modo, como dice su texto. La sucesora elige «Descartar un artefacto» y comprueba que se descarta.
- **Rivales:** el barrido «nunca te toca tu propio personaje» tardaba más de 5 minutos con 22 personajes. Pasó a `test_rivales_sin_espejo.cjs`, con 2 semillas y unos 80 s, y se ejecuta en `npm test` en lugar de en `validar.cjs`.
- **Guardados antiguos:** la migración desde la clave `mana-rogue-v3` (Pantlaza antiguo → Ghalta, conservando oro y mano) **funciona**. El caso original fallaba porque creaba la clave después de arrancar la interfaz, y `ui-run.js` lee el libro de partidas una sola vez. La sucesora la crea antes, como pasa en el móvil, y comprueba además que al volver a guardar la partida pasa a una ranura nueva.
- **`test_legado_017_dom`:**
  - recorre los 30 sobres, las 25 reliquias, los 21 rivales y los 22 jugables actuales;
  - exige portada solo a los sobres que la tienen (tierras, staples y aleatorio usan emblema), e ilustración solo a las reliquias que la declaran;
  - fija el nivel del rival en el nodo y marca la ruta como explorada, porque el cálculo del nivel por encuentros y la exploración de pago llegaron después.

## 2. Fallo real encontrado: Dragon Egg (lote 072)

- **El fallo:** `mox41_dragon_egg` (sobre C11) creaba al morir la ficha `bt_dragon`, «Escorpión Dragón» 4/4 con vuelo y prisa. Su texto Oracle pide un Dragón rojo 2/2 con vuelo y «{R}: +1/+0».
- **Corrección:** `assets/content/revision-cartas-072.js` usa la ficha `upd022_dragon`, que ya existía.
- **Prueba:** `tests/test_revision_cartas_072.cjs` falla en la v0.2.70 (`MR_AUDIT_LOADER`) y pasa ahora.
- **Registro:** «Corregida» en `docs/revision-cartas-MR.csv` y en `docs/guia-de-cartas-MR.md`. Acumulado: 352 corregidas, 202 comprobadas y 496 pendientes.

## 3. Orden de CSS (decisión D4)

`fx-071.css` se carga ahora antes de `themes-070.css`, así que los temas vuelven a ser lo último. Antes de moverlo se compararon los estilos calculados del banner de nivel y del botón «Mejorar tienda» en los 6 temas con los dos órdenes: **0 diferencias**.

En obsidian, grimoire, crystal y runic el emblema se ve sobre un recuadro del tema. Ese recuadro sale de reglas de `themes-070.css` para `.shop-lvl-emblem` y no depende del orden.

## 4. Otros cambios

- **Versión:** cambia en cada entrega (decisión D1, la regla vigente de `AGENTS.md`).
- **`npm test` y `npm run test:ui`:** usan las sucesoras. De las 35 entradas pasan 13 (antes 6 de 34). Las 22 que fallan son pruebas antiguas no incluidas en la retirada (ver `docs/DIAGNOSTICO-TESTS-ANTIGUOS-E5.md`).

## 5. Hallazgos que quedan para otra entrega

1. **Imágenes de reliquias sin usar:** 17 imágenes `assets/art/relics/relic25_*.webp` no las usa ninguna reliquia actual, pero se empaquetan en el APK. Además, 16 de las 25 reliquias todavía muestran su emoji en lugar de una ilustración.
2. **Rutas `.png` de sobres:** `c2`, `c3` y `c4` declaran `img`/`coverImage` como `art/packs/cN.png`, que no existe. La interfaz no falla porque `UI.packCover` fuerza `.webp`. La ruta viene de `assets/data/official-art-manifest.json`.
3. **Expedición lenta:** `Run.create` tarda unos 0,5 s y `Run.genMap` unos 0,25 s por acto en Node. Conviene medirlo en el móvil.

## 6. Pruebas

- `node tools/validar.cjs --fichas-estrictas`: exit 0, con las 6 sucesoras, `test_revision_cartas_072` y `test_fx_071_dom`.
- `test_rivales_sin_espejo`: pasa (22 personajes, 2 semillas, 3 actos).
