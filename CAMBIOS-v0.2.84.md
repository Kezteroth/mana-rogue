# Cambios v0.2.84 (`android:versionCode="85"`)

Primer lote de auditoría individual ampliado a **50 cartas**: cierra las **37 cartas restantes del sobre `C15 · Beorn`** (0 pendientes en `C1`–`C15`) e inicia **`C16 · Ashling`** con sus primeras **13 cartas** (`37` pendientes en `C16`).

## Clasificación empírica (`MR_AUDIT_LOADER` vs base `v0.2.83` `fbe1343`)
- **Lote revisado**: **50 cartas** — **29 Corregidas**, **21 Comprobadas**.
- **Acumulado global**: **859 / 1.050 IDs** revisados (**571 corregidos**, **288 comprobados**, **81,8 %**); quedan **191 pendientes**.

## Archivos modificados o creados
- `assets/content/revision-cartas-084.js`: ajustes de definición de las cartas corregidas y `changeling: true` en `mox41_tok_shapeshifter`.
- `assets/js/engine-lote-084.js`: reglas y decisiones 100 % serializables (`l84_*`) para Saga (*Welcome to Sweettooth*), Comidas maná/sacrificio real (*Night of the Sweets' Revenge*, *The Cabbage Merchant*, *Ninja Pizza*), *Quina*, *Honored Dreyleader*, *Unlucky Cabbage Merchant*, *Owlbear Cub*, *Michelangelo*, *The Earth King*, *Bind to Life*, *Heroic Feast*, *Ashnod's Altar*, *Shriekmaw*, *Leafkin Avenger/Druid*, *Risen Reef*, *Spitebellows*, *Catalyst Elemental* y *Earth-Cult Elemental*.
- `assets/index.html`: registro de `revision-cartas-084.js` y `engine-lote-084.js`.
- `tests/test_revision_cartas_084.cjs` y `tools/validar.cjs`: 50 pruebas individuales con `Duel.restore(JSON.parse(JSON.stringify(g.s)))` y soporte de `MR_AUDIT_LOADER`.
- `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`: sincronización a `0.2.84` (`versionCode="85"`).
- `docs/revision-cartas-MR.csv` y `docs/guia-de-cartas-MR.md`: actualización del estado oficial y acumulado.

## Verificación
- `node tests/test_revision_cartas_084.cjs` (50/50) y `node tools/validar.cjs --fichas-estrictas` (`✓ Sin errores`, salida `0`).
- Compilación y firma de APK local (`ManaRogue-Android-v0.2.84.apk`) verificadas con `aapt2` y `apksigner`.
