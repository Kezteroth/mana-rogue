# Mana Rogue v0.2.76 — Lote de Auditoría C8: Ghalta (25 cartas)

**Versión:** `0.2.76` (`android:versionCode="77"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-076` (sobre `antigravity/lote-075` `35ae7f7`, `v0.2.75`)

## Auditoría individual de cartas — Sobre C8 (25 cartas)
Se auditaron 25 cartas pendientes del sobre **C8 (Ghalta)** (`assets/content/revision-cartas-076.js`, `assets/js/engine-lote-076.js`, `tests/test_revision_cartas_076.cjs`), quedando solo **2 cartas pendientes** en `C8` (`mox41_c8_lumbering_worldwagon`, `mox41_radagast_of_rhosgobel`).

- **Clasificación empírica frente a `v0.2.75` (`MR_AUDIT_LOADER`):** **17 corregidas** y **8 comprobadas**.
- **Corregidas (17):**
  - `mox41_c8_staggering_size` (*Staggering Size*): `tg: 'c'` para permitir cualquier criatura objetivo.
  - `mox41_glorious_decay` (*Glorious Decay*): modo 3 con objetivo `grave_card_any` en `cards.js` y exilio de la carta elegida antes de robar 1 (`l76GloriousExileDraw`).
  - `col_msh_185` (*Savage Land Dinosaur*): *Ciclo de tierra básica {2}* compatible con `landLib` en modo Rush.
  - `mox41_c8_return_of_the_wildspeaker` (*Return of the Wildspeaker*): ambos modos oficiales (robar sin tope o `+3/+3` a no Humanos).
  - `mox41_c8_the_great_henge` (*The Great Henge*): legendaria, reducción `{X}`, `{T}: {V}{V}` + 2 vidas y ETB solo en criaturas no ficha respetando `blanked`.
  - `mox41_c8_heroic_intervention` (*Heroic Intervention*): protege todos los permanentes propios y `P.legal` filtra `hexproof`/`shroud` en objetivos no criatura.
  - `mox41_rampaging_brontodon` (*Rampaging Brontodon*): respeta `blanked` al atacar.
  - `mox41_c8_overwhelming_stampede` (*Overwhelming Stampede*): `kw: ['trample']` como arreglo en `c35Stampede`.
  - `mox41_mosswort_bridge` (*Mosswort Bridge*): entra girada, *Escondite 4* en JSON y lanzamiento gratis si fuerza total >= 10 sin auto-girarse para pagar `{G}`.
  - `mox41_c8_carnage_tyrant` (*Carnage Tyrant*): incontrarrestable (`mech.static.uncounterable`), arrolla y antimaleficio.
  - `mox41_c8_surrak_and_goreclaw` (*Surrak and Goreclaw*): legendaria, arrollar grupal respetando `blanked` y `+1/+1` + prisa solo en otras criaturas no ficha.
  - `mox41_c8_delighted_halfling` (*Delighted Halfling*): `{T}: {C}` general vs maná de cualquier color exclusivo para legendarios incontrarrestables.
  - `mox41_c8_ghalta_stampede_tyrant` (*Ghalta, Stampede Tyrant*): legendaria y selección en JSON de qué criaturas de la mano entran al campo.
  - `mox41_c8_pugnacious_hammerskull` (*Pugnacious Hammerskull*): contador `stun` al atacar sin otro Dinosaurio y corrección CR 122.1d (quitar de 1 en 1 en el enderezar).
  - `mox41_c8_vaultborn_tyrant` (*Vaultborn Tyrant*): ETB fuerza 4+ (`+3` vidas, roba 1, respeta `blanked`) y al morir no ficha crea ficha copia artefacto.
  - `mox41_c8_agonasaur_rex` (*Agonasaur Rex*): *Ciclo {2}{G}* con disparo sobre hasta una criatura o Vehículo (`+2/+2`, arrolla e indestructible hasta fin de turno, respetando Rebatir).
  - `mox41_c8_regal_imperiosaur` (*Regal Imperiosaur*): migrado a `st.anthem` para respetar `blanked`.
- **Comprobadas (8):** `col_fdn_110`, `mox41_terrian_world_tyrant`, `col_spm_116`, `col_fra_260`, `mox41_gigantosaurus`, `mox41_c8_beast_whisperer`, `mox41_c8_unnatural_growth`, `mox41_c8_hulking_raptor`.

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 634 revisados (**411 corregidos**, **223 comprobados**), **416 pendientes** (`C1`–`C7`: 0 pendientes; `C8`: 2 pendientes).

## Verificación
- `node tests/test_revision_cartas_076.cjs`: 25/25 PASS (frente a `v0.2.75` base: 8 PASS / 17 FAIL).
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`).
