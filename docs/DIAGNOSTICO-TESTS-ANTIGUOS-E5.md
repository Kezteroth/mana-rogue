# Diagnóstico de Tests Antiguos — Mana Rogue (Entrega 5.2)

> **Estado:** Solo diagnóstico; ningún test antiguo fue modificado ni borrado sin visto bueno de David.

> **Actualización v0.2.72:** con visto bueno se retiraron las 6 marcadas como «Retirar», tras revisar cada caso:
> - los casos que seguían vigentes pasan ahora en sucesoras dentro de `tools/validar.cjs` (`test_legado_*.cjs` y `test_rivales_sin_espejo.cjs`);
> - el detalle de qué se retiró y qué se conservó está en `CAMBIOS-v0.2.72.md`;
> - al hacerlo apareció un fallo real, Dragon Egg (lote 072).
>
> **Actualización v0.2.73:** también se revisaron las 22 restantes de `npm test`:
> - sus casos vigentes pasan en sucesoras `test_legado_*.cjs`, detalladas en `CAMBIOS-v0.2.73.md`;
> - aparecieron 3 fallos reales: «destruye» ignoraba la indestructibilidad, Dwarven Mattock no daba su protección y la tienda perdía reliquias bloqueadas;
> - `npm test` ya termina en verde.
>
> Esta tabla queda como registro histórico.

| Test | Resultado en línea base | Causa observada | Recomendación |
|---|---|---|---|
| `tests/test_animaciones_023.cjs` | **PASS** (motor: 7/7) | La parte de motor pasa intacta; la parte DOM depende de `linkedom` y selectores v0.2.23 | **Conservar** (motor) y actualizar solo selectores DOM si se mantiene |
| `tests/test_dinosaurios_026.cjs` | **FAIL** | Espera 18 personajes / 7 jugables (hoy hay 22 personajes / 22 jugables) | **Actualizar** los conteos al catálogo actual |
| `tests/test_decks_022.cjs` | **FAIL** | Espera 39 listas fijas de la v0.2.22 | **Retirar** (cubierto por `validar.cjs --fichas-estrictas`) |
| `tests/test_art_integration.cjs` | **FAIL** | Falla en `mtg_bronzebeak_foragers` tras cambios de arte/catálogo | **Actualizar** al índice de arte actual |
| `tests/test_mana_ui.cjs` | **FAIL** | Comprueba el formato antiguo de carta de maná previo al HUD v0.2.62 | **Retirar** (reemplazado por `test_enganches_ui.cjs` y `test_lectura_e2_dom.cjs`) |
| `tests/test_characters_024.cjs` | **TIMEOUT (>15 s)** | Simulación extensa sobre el roster antiguo de v0.2.24 | **Retirar** (reemplazado por `MR.dev.batch` de 22/30 duelos en `test_pasada_final_e5.cjs`) |
| `tests/test_ui_024.cjs` | **FAIL** | Requiere `linkedom` + DOM previo a v0.2.62 | **Retirar** o migrar a DOM ligero sin dependencias externas |
| `tests/test_pending_018_dom.cjs` | **FAIL** | Requiere `linkedom` + modal antiguo de `pending` | **Actualizar** o retirar (cubierto por `test_lectura_e2_dom.cjs`) |
| `tests/test_relic_menu_021_dom.cjs` | **FAIL** | Requiere `linkedom` + menú de reliquias v0.2.21 | **Actualizar** selectores en entorno con `npm install` |
| `tests/test_shop_020_dom.cjs` | **FAIL** | Requiere `linkedom` + tienda v0.2.20 | **Actualizar** selectores en entorno con `npm install` |
| `tests/test_roster_017_dom.cjs` | **FAIL** | Requiere `linkedom` + selector de personajes v0.2.17 | **Retirar** (obsoleto tras 22 personajes) |
| `tests/test_art_dom.cjs` | **FAIL** | Requiere `linkedom` + catálogo v0.2.25 | **Actualizar** al catálogo actual |
| `tests/test_dinosaurios_026_dom.cjs` | **FAIL** | Requiere `linkedom` + roster v0.2.26 | **Retirar** (reemplazado por tests E1–E5) |
| `tests/test_expedicion_029.cjs` | **FAIL** | Requiere `linkedom` + expedición v0.2.29 | **Actualizar** (complementado por `test_expedicion_e4_dom.cjs`) |

**Siguiente paso:** Indícame si apruebas **Retirar** los 6 tests obsoletos (`test_decks_022`, `test_mana_ui`, `test_characters_024`, `test_ui_024`, `test_roster_017_dom`, `test_dinosaurios_026_dom`) y **Actualizar** el resto para dejar `npm test` 100 % en verde.
