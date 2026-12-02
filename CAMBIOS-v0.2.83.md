# Cambios v0.2.83 — Auditoría individual cierre C14 (Vivi Ornitier, 25 cartas)

- **Base**: `antigravity/lote-082` (`5a3fa33`) -> rama `antigravity/lote-083`.
- **Versión**: `0.2.83` · `android:versionCode="84"` · `com.david.manarogue`.
- **Cobertura**: 25 cartas restantes del sobre **C14 (Vivi Ornitier)** — **cierre de `C14` al 100 % (0 pendientes)**.
- **Clasificación empírica (`MR_AUDIT_LOADER` vs base `5a3fa33`)**: **24 Corregida**, **1 Comprobada**.
- **Acumulado global**: **809 / 1.050 IDs revisados (77,0 %)** — `542 Corregida` + `267 Comprobada`, **241 pendientes**.

## Archivos nuevos y actualizados
- `assets/content/fichas-050.js`, `assets/content/fichas-scryfall-cache.js` y `assets/art/cards/scryfall-tokens/222b8394-20e7-4808-8eec-cb048f548055.jpg`: nueva ficha oficial `token_elemental_11_ur` (`tsoc/21`, Elemental `1/1` azul y rojo).
- `assets/content/revision-cartas-083.js` y `assets/js/engine-lote-083.js`: definiciones y reglas de motor del lote `083` (costes Escalonado/Sobrecarga, conservación de `{F}` entre fases y turnos, *Habilidad de mago*, Veyran, Galvanic Iteration, Mizzix's Mastery, Gale, Ashling, Rionya, Vivi girada/con mareo, Electro LTB y Thor sin combate/tope).
- `assets/index.html`, `tools/validar.cjs`, `tests/test_revision_cartas_083.cjs`: integración del lote y suite automatizada `25/25`.
- `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`: sincronización a `0.2.83` (`versionCode="84"`).
- `docs/revision-cartas-MR.csv` y `docs/guia-de-cartas-MR.md`: registro de auditoría y acumulados actualizados.
