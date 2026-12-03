# Cambios v0.2.86 (`android:versionCode="87"`)

Tercer lote de auditoría individual de **50 cartas**: cierra las **26 cartas restantes del sobre `C17 · Thranduil`** (`0` pendientes en `C1`–`C17`) e inicia **`C18 · Bard, King of Dale`** con sus primeras **24 cartas** pendientes (deja `12` pendientes en `C18`).

## Clasificación empírica (`MR_AUDIT_LOADER` vs base `v0.2.85` `92f7767`)
- **Lote revisado**: **50 cartas** — **30 Corregidas**, **20 Comprobadas**.
- **Acumulado global**: **959 / 1.050 IDs** revisados (**637 corregidos**, **322 comprobados**, **91,3 %**); quedan **91 pendientes**.

## Archivos modificados o creados
- `assets/content/fichas-050.js`, `assets/content/fichas-scryfall-cache.js`, `assets/art/cards/scryfall-tokens/761c7c31-c6c5-44e2-a845-f590542b6eda.jpg`: alta y descarga oficial de `token_elf_11_g` (`thob/8`, Elfo verde `1/1` para *Thranduil, Sindarin Liege*).
- `assets/content/revision-cartas-086.js`: corrección de `mox41_tok_mite11` (incoloro, *Tóxico 1*, no bloquea) y ajustes de definición/marcadores `l86*` de las cartas corregidas de `C17` y `C18`.
- `assets/js/engine-lote-086.js`: reglas, elecciones y disparadores diferidos 100 % serializables (`l86*`) para *Tóxico*/veneno (derrota con 10), *Virulent Emissary*, *Vinebred Brawler*, *Topiary Lecturer*, *Galion*, *Mirkwood Nurturer*, *Thranduil // Silvan Rally*, *Boughside Wanderers*, *Guardian of the Halls*, *Marwyn, the Preserver*, *Elvish Archdruid*, *Marwyn, the Nurturer*, *Realmwalker*, *Delighted Halfling*, *Legolas, Master Archer*, *Legolas Greenleaf*, *Maester Seymour*, *Champions of the Perfect*, *Emeritus of Abundance // Regrowth*, *Knights of Dol Amroth*, *Westfold Rider*, *Errand-Rider of Gondor*, *Patchwork Banner*, *Sokka, Lateral Strategist*, *Elite Interceptor // Rejoinder*, *Lake-town*, *Lake-town Lookout*, *Wrath of God*, *Hero of Bladehold*, *Keeper of the Accord*, *Tocasia's Welcome*, *White Sun's Twilight*, *Boromir, Warden of the Tower*, *Faramir, Prince of Ithilien*, *Andúril, Flame of the West* y *Dawn of a New Age*.
- `assets/index.html`: registro de `revision-cartas-086.js` y `engine-lote-086.js`.
- `tests/test_revision_cartas_086.cjs` y `tools/validar.cjs`: 50 escenarios por carta con `Duel.restore(JSON.parse(JSON.stringify(g.s)))` y soporte de `MR_AUDIT_LOADER`.
- `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`: sincronización a `0.2.86` (`versionCode="87"`).
- `docs/revision-cartas-MR.csv` y `docs/guia-de-cartas-MR.md`: actualización del estado oficial y acumulado.

## Verificación
- `node tests/test_revision_cartas_086.cjs` (50/50) y `node tools/validar.cjs --fichas-estrictas` (`✓ Sin errores`, salida `0`).
- Smoke test web en navegador local (`0.2.86`, 0 errores JS y carga de artes/fichas) y compilación/firma de APK local (`ManaRogue-Android-v0.2.86.apk`) verificadas con `aapt2` y `apksigner`.
