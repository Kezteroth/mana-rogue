# Mana Rogue v0.2.80 — Lote de Auditoría C12: Thorin (primeras 25 cartas)

**Versión:** `0.2.80` (`android:versionCode="81"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-080` (sobre `origin/main` `943c147`, `v0.2.79`)

## Auditoría individual de cartas — Primeras 25 cartas de C12: Thorin
Se auditaron las **25 primeras cartas** pendientes del sobre **C12 (Thorin)** (`assets/content/revision-cartas-080.js`, `assets/js/engine-lote-080.js`, lista blanca `own_artifact_creature` en `assets/js/cards.js` y `tests/test_revision_cartas_080.cjs`), quedando **19 pendientes** en `C12` (`C1`–`C11`: 0 pendientes).

- **Clasificación empírica frente a `v0.2.79` (`origin/main` `943c147`, `MR_AUDIT_LOADER`):** **16 corregidas** y **9 comprobadas**.
- **Fichas verificadas:** `mox41_tok_dwarf22` (*Dwarf* `2/2` rojo, `THOB/6`), `ct_treasure` (*Tesoro*) y `bt_food` (*Comida*) ya cuentan con estadísticas exactas y arte oficial local; sin nuevas fichas pendientes.
- **Corregidas (16):**
  - `mox41_open_the_armory` (*Open the Armory*): migrada a `l80OpenArmory` con búsqueda opcional de Aura o Equipo en biblioteca (IA elige mejor valor), revelación, soporte JSON (`l80_open_armory`) y barajado siempre aunque se decline.
  - `c35_reyav` (*Reyav, Master Smith*): `legendary: true` y `l80Reyav`; al atacar cualquier criatura propia encantada o equipada gana *dañar dos veces* hasta fin de turno, respetando `blanked`.
  - `b1_soc_255` (*Storm-Kiln Artist*): *Magecraft* migrado a `fireStormKilnCopy80`; crea Tesoro al lanzar o copiar instantáneos/conjuros, apila con *Bifur* y respeta `blanked`.
  - `c35_bruenor` (*Bruenor Battlehammer*): `legendary: true` y `l80Bruenor`; `+2/+0` por Equipo anexado a cada criatura propia, primer equipar de cada turno por `{0}` (`l80BruenorEquipTurn` JSON-safe) y respeto a `blanked`.
  - `mox41_c12_gimli_s_fury` (*Gimli's Fury*): corrige `tg: 'c'` para hacer objetivo a cualquier criatura (+3/+2 y *arrollar* únicamente si es legendaria).
  - `mox41_c12_gimli_counter_of_kills` (*Gimli, Counter of Kills*): `legendary: true`, *arrollar* y disparo `l80GimliPing` (con LKI al morir) que inflige 1 punto de daño al controlador de cada criatura rival que muere, respetando `blanked`.
  - `mox41_giott_king_of_the_dwarves` (*Giott, King of the Dwarves*): migrada a `l80Giott`; dispara al entrar Giott u otro Enano o Equipo propio con modal propio (*Giott*, sin título erróneo *Hazoret*), `this.discard(..., true)` real y respeto a `blanked`.
  - `mox41_mechanical_glider` (*Mechanical Glider*): ETB migrado a `l80GliderEtb` respetando *velo* y `blanked`.
  - `mox41_bifur_melodic_rider` (*Bifur, Melodic Rider*): coste híbrido `'4[FS][FS]'`, *Storied* (`enduringStory` con 3+ artefactos/legendarias/Sagas), contador `+1/+1` al entrar/atacar y duplicación de disparos de otros Enanos propios (`blanked`-safe).
  - `b1_hob_95` (*Dwarven Mauler*): su reducción `{2}` al equiparle ahora se suprime en `P.abilityCost` al quedar `blanked`.
  - `mox41_iron_hills` (*Iron Hills*): entra girada, agrega `{R}` o `{W}` y su sacrificio `{2}{R}{W}, {T}` exige Enano propio objetivo (sin *velo*), añade 2 contadores `+1/+1` y respeta `blanked`.
  - `mox41_c12_bombur_gentle_dreamer` (*Bombur, Gentle Dreamer*): `legendary: true` `5/3` Enano Bardo con *Storied* y `l80Bombur` en `P.noUntap` (no se endereza sin historia perdurable, respetando `blanked`).
  - `mox41_c12_bofur_reliable_guardian` (*Bofur, Reliable Guardian // Concerted Care*): `legendary: true` `1/1` Enano Explorador `{W}` con *vínculo vital* y Aventura `Concerted Care` (`{1}{W}` instantáneo: *antimaleficio* e *indestructible* hasta fin de turno a artefacto o criatura propia vía `own_artifact_creature`).
  - `mox41_sword_of_the_animist` (*Sword of the Animist*): equipar `{2}` y disparo al atacar migrado a `l80SwordAnimist` (búsqueda opcional JSON-safe de básica girada, barajado siempre y respeto a `blanked`).
  - `c35_sram_edificer` (*Sram, Senior Edificer*): migrada a `l80Sram` disparando solo al lanzar Aura, Equipo o Vehículo en cola compatible con *Bifur* y respetando `blanked`.
  - `mox41_masterwork_of_ingenuity` (*Masterwork of Ingenuity*): migrada a `l80Masterwork`; al entrar permite copiar opcionalmente cualquier Equipo en el campo (con su ETB) y sobrevive guardado JSON.
- **Comprobadas (9):** `mox41_colossus_hammer`, `b1_fdn_189`, `mox41_boots_of_speed`, `b1_ltr_122`, `mox41_dwarven_shortsword`, `col_hob_28`, `mox41_ragged_short_spear`, `mox41_unbreakable_formation`, `mox41_darksteel_plate`.

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 734 revisados (**478 corregidos**, **256 comprobados**), **316 pendientes** (`C1`–`C11`: 0 pendientes; `C12`: 19 pendientes).

## Verificación
- `node tests/test_revision_cartas_080.cjs`: 25/25 PASS (frente a base `v0.2.79` `MR_AUDIT_LOADER`: 9 PASS / 16 FAIL).
- `node tests/test_revision_cartas_073.cjs`: 8/8 PASS.
- `node tests/test_legado_b1.cjs`: 13/13 PASS (`failed: 0`).
- `node tests/test_legado_coleccion.cjs`: 11/11 PASS (`failed: 0`).
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`, `fx070DomTests`: 11/11).
