# Mana Rogue v0.2.77 — Lote de Auditoría Cierre C8 + Inicio C9 (25 cartas)

**Versión:** `0.2.77` (`android:versionCode="78"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-077` (sobre `origin/main` `50e15f9`, `v0.2.76`)

## Auditoría individual de cartas — Cierre C8 (2) + Inicio C9 (23)
Se auditaron 25 cartas pendientes (`assets/content/revision-cartas-077.js`, `assets/content/fichas-050.js`, `assets/js/engine-lote-077.js`, `tests/test_revision_cartas_077.cjs`), cerrando el sobre **C8 (Ghalta)** con **0 pendientes** y avanzando el sobre **C9 (Arahbo)** (**10 pendientes** restantes).

- **Clasificación empírica frente a `v0.2.76` (`MR_AUDIT_LOADER`):** **15 corregidas** y **10 comprobadas**.
- **Ficha oficial añadida y descargada de Scryfall:** `token_cat_soldier_vigilance` (*Cat Soldier* `1/1` blanco con vigilancia, impresión `TBNG/2`).
- **Corregidas (15):**
  - `mox41_c8_lumbering_worldwagon` (*Lumbering Worldwagon*): Vehículo `*/4`, *Tripular 4*, búsqueda básica girada opcional al entrar o atacar.
  - `mox41_radagast_of_rhosgobel` (*Radagast of Rhosgobel*): primer hechizo de criatura cada turno cuesta `{2}` menos y tiene *Destello*, respetando `blanked`.
  - `mox41_c9_intangible_virtue` (*Intangible Virtue*) y `mox41_c9_king_of_the_pride` (*King of the Pride*): migrados a `st.anthem` respetando `blanked`.
  - `mox41_ironpaw_aspirant` (*Ironpaw Aspirant*): selector `l77_ctr_any` respetando *Antimaleficio*, *Velo*, *Rebatir* y `blanked`.
  - `mox41_c9_hinterland_sanctifier` (*Hinterland Sanctifier*): migrada a `allyEtb` respetando `blanked`.
  - `col_j25_32` (*Qala, Ajani's Pridemate*): `q_from_attack` suma todo tipo de contadores y respeta `blanked`.
  - `mox41_spiritcall_enthusiast` (*Spiritcall Enthusiast // Scrollboost*): preparado respetando `blanked` y *Scrollboost* con objetivos legales (`hexproof`/`shroud`/`ward`).
  - `mox41_dusk` (*Dusk // Dawn*): *Dusk* usa `destroyPermanents` respetando *Indestructible*.
  - `mox41_hour_of_reckoning` (*Hour of Reckoning*): *Convocar* real girando criaturas (`l77_convoke`) y destrucción de no-fichas respetando *Indestructible*.
  - `mox41_c9_authority_of_the_consuls` (*Authority of the Consuls*) y `mox41_c9_felidar_retreat` (*Felidar Retreat*): migradas a `authority77` y `felidarRetreat77` respetando `blanked`.
  - `mox41_c9_brimaz_king_of_oreskos` (*Brimaz, King of Oreskos*): `legendary: true`, crea ficha `token_cat_soldier_vigilance` atacando y bloqueando.
  - `mox41_c9_jazal_goldmane` (*Jazal Goldmane*): `legendary: true`.
  - `c35_adeline_cathar` (*Adeline, Resplendent Cathar*): `*/4` (`0/4` si `blanked`) y crea ficha Humano `1/1` girada y atacando.
- **Comprobadas (10):** `b1_plst_fdn_135`, `col_fdn_146`, `mox41_inspiring_roar`, `b1_fdn_573`, `mox41_c9_leonin_skyhunter`, `col_fdn_499`, `mox41_c9_claws_out`, `mox41_coeurl`, `mox41_ajani_s_response`, `mox41_honorbound_page`.

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 659 revisados (**426 corregidos**, **233 comprobados**), **391 pendientes** (`C1`–`C8`: 0 pendientes; `C9`: 10 pendientes).

## Verificación
- `node tests/test_revision_cartas_077.cjs`: 25/25 PASS (frente a `v0.2.76` base: 10 PASS / 15 FAIL).
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`).
