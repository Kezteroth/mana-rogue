# Mana Rogue v0.2.90 — Cierre al 100 % del catálogo (auditoría individual C3 · Iron Man y C4 · Da Vinci)

**Versión:** `0.2.90` (`android:versionCode="91"`, paquete `com.david.manarogue`)

## Resumen de cambios
- **Auditoría individual de las 18 cartas restantes (`tests/test_revision_cartas_090.cjs`, 18/18 aprobadas):**
  - **C3 · Iron Man (13 nuevas `c89_*` + reverso `c89_tony_stark__b`)**:
    - **Corregidas (11)**: `c89_meteor_golem`, `c89_noxious_gearhulk`, `c89_chronomancer`, `c89_marionette_apprentice`, `c89_golbez_crystal_collector`, `c89_umbral_collar_zealot`, `c89_obsessive_pursuit`, `c89_phoenix_fleet_airship`, `c89_tony_stark` / `c89_tony_stark__b`, `c89_scientist_supreme_of_a_i_m`, `c89_szarekh_the_silent_king`.
    - **Comprobadas (2)**: `c89_baleful_strix`, `c89_thran_dynamo`.
  - **C4 · Da Vinci (5 nuevas `c89_*`)**:
    - **Corregidas (5)**: `c89_brudiclad_telchor_engineer`, `c89_idol_of_oblivion`, `c89_kuldotha_rebirth`, `c89_gleeful_demolition`, `c89_molten_gatekeeper`.
- **Fichas oficiales de Scryfall añadidas (`35/35` locales verificadas):**
  - `token_servo_11` (`tmh3/33`), `token_phyrexian_myr_21_u` (`tm3c/7`), `token_eldrazi_1010` (`ttdc/1`) y `token_phyrexian_goblin_11_r` (`tfdn/31`) en `assets/content/fichas-050.js`.
- **Acumulado en `docs/revision-cartas-MR.csv`:** **1.108 / 1.108 cartas auditadas (`100,0 %`, `0` pendientes)** — **735 corregidas** y **373 comprobadas**.
- **Fusión `v0.2.89`**: rama `antigravity/lote-089` (`dfab1ea`) fusionada por fast-forward en `main` y publicada en `origin/main` antes de abrir `antigravity/lote-090`.

## Archivos incorporados / actualizados
- Datos y motor del lote: `assets/content/revision-cartas-090.js`, `assets/js/engine-lote-090.js`, `assets/content/fichas-050.js`, `assets/content/fichas-scryfall-cache.js`, `assets/index.html`.
- Pruebas y documentación: `tests/test_revision_cartas_090.cjs`, `tools/validar.cjs`, `docs/revision-cartas-MR.csv`, `docs/guia-de-cartas-MR.md`, `CAMBIOS-v0.2.90.md`.
- Versiones sincronizadas: `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml` (`0.2.90`, `versionCode="91"`).
