# Cambios v0.2.85 (`android:versionCode="86"`)

Segundo lote de auditoría individual de **50 cartas**: cierra las **37 cartas restantes del sobre `C16 · Ashling`** (0 pendientes en `C1`–`C16`) e inicia **`C17 · Thranduil`** con sus primeras **13 cartas** pendientes (deja `26` pendientes en `C17`).

## Clasificación empírica (`MR_AUDIT_LOADER` vs base `v0.2.84` `df3a3ad`)
- **Lote revisado**: **50 cartas** — **36 Corregidas**, **14 Comprobadas**.
- **Acumulado global**: **909 / 1.050 IDs** revisados (**607 corregidos**, **302 comprobados**, **86,6 %**); quedan **141 pendientes**.

## Archivos modificados o creados
- `assets/content/fichas-050.js`, `assets/content/fichas-scryfall-cache.js`, `assets/art/cards/scryfall-tokens/1ab6cab4-a3a5-4b48-832a-1d486e8094a5.jpg`: alta y descarga oficial de `token_elemental_55_rg` (`tecc/9`, Elemental verde/rojo `5/5` para *Omnath, Locus of Rage*).
- `assets/content/revision-cartas-085.js`: ajustes de definición, costes, palabras clave, rarezas y marcadores de reglas `l85*` de las cartas corregidas de `C16` y `C17`.
- `assets/js/engine-lote-085.js`: reglas y elecciones 100 % serializables (`l85*`) para *Hivespine Wolverine*, *Shinestriker*, *Eclipsed Realms*, *Kulrath Zealot*, *Twinflame Travelers*, *Animar*, *Herald's Horn*, *Cavalier of Flame/Thorns*, *Omnath, Locus of the Roil* y *Omnath, Locus of Rage*, *Yarok*, *Kindred Summons*, *Bane of Progress*, *Greater Good*, *Greenwarden of Murasa*, *Maelstrom Wanderer*, *Semblance Anvil*, *Horde of Notions*, *Descendants' Path*, *Tyrant of Discord*, *Heartless Summoning*, *Titan of Industry*, *Eirdu // Isilu*, *Ashling, Rekindled // Rimebound*, *Mass of Mysteries*, *Jubilation*, *Subterfuge*, *Sunderflock*, *Wood Elves*, *Celeborn the Wise*, *Lothlórien Lookout*, *Elvish Regrower*, *Dionus, Elvish Archdruid* y *Ride the Shoopuf*.
- `assets/index.html`: registro de `revision-cartas-085.js` y `engine-lote-085.js`.
- `tests/test_revision_cartas_085.cjs` y `tools/validar.cjs`: 50 escenarios por carta con `Duel.restore(JSON.parse(JSON.stringify(g.s)))` y soporte de `MR_AUDIT_LOADER`.
- `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`: sincronización a `0.2.85` (`versionCode="86"`).
- `docs/revision-cartas-MR.csv` y `docs/guia-de-cartas-MR.md`: actualización del estado oficial y acumulado.

## Verificación
- `node tests/test_revision_cartas_085.cjs` (50/50) y `node tools/validar.cjs --fichas-estrictas` (`✓ Sin errores`, salida `0`).
- Smoke test web en navegador local (`0.2.85`, 0 errores JS y carga de artes/ficha) y compilación/firma de APK local (`ManaRogue-Android-v0.2.85.apk`) verificadas con `aapt2` y `apksigner`.
