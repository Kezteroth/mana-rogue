# Mana Rogue v0.2.81 — Cierre C12: Thorin (19) + C13: Timothar (6)

**Versión:** `0.2.81` (`android:versionCode="82"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-081` (sobre `antigravity/lote-080` `0d71965`, `v0.2.80`)

## Auditoría individual de cartas — Cierre C12 + inicio C13 (25 cartas)
Se auditaron las **25 próximas cartas** pendientes (`assets/content/revision-cartas-081.js`, `assets/js/engine-lote-081.js`, `tests/test_revision_cartas_081.cjs`): **19** que cierran **C12 (Thorin)** con **0 pendientes** (`C1`–`C12` completados al 100 %) y las **6 primeras** de **C13 (Timothar)**, quedando **14 pendientes** en `C13`.

- **Clasificación empírica frente a `v0.2.80` (`antigravity/lote-080` `0d71965`, `MR_AUDIT_LOADER`):** **21 corregidas** y **4 comprobadas**.
- **Fichas verificadas:** `mox41_tok_germ` (*Germen Pirexiano* `0/0` negro, `TFDC/4`), `bt_dragon` (*Escorpión Dragón* `4/4` rojo volador con prisa), `mox41_tok_dwarf22` (*Enano* `2/2` rojo, `THOB/6`) y `ct_treasure` (*Tesoro*) ya cuentan con estadísticas exactas y arte oficial local; sin nuevas fichas pendientes.
- **Corregidas (21):**
  - `mox41_c12_akroma_s_will` (*Akroma's Will*): migrada a `l81AkromaWill` con elección modal oficial (*volar/vigilancia/dañar dos veces* o *vínculo vital/indestructible/protección contra cada color* impidiendo objetivos, bloqueadores, daño y auras coloreadas hasta fin de turno, JSON-safe).
  - `mox41_c12_magda_brazen_outlaw` (*Magda, Brazen Outlaw*): `legendary: true`, `+1/+0` a otros Enanos (`st.anthem`), Tesoro al girarse cualquier Enano propio (ataque, activación o convocar), `{Sacrificar 5 Tesoros}` con búsqueda opcional de artefacto o Dragón (`l81_magda_tutor`) y respeto a `blanked`.
  - `mox41_nettlecyst` (*Nettlecyst*): *Arma viviente* migrada a `l81LivingWeapon` (`mox41_tok_germ` `0/0`) y bono `l81Nettlecyst` (`+1/+1` por artefacto/encantamiento propio) respetando `blanked`.
  - `mox41_lizard_blades` (*Lizard Blades*): implementa *Reconfigurar {2}* (`l81Reconfigure`): deja de ser criatura al anexarse, otorga solo *dañar dos veces* (sin `+1/+1` extra) y permite desanexar por `{2}` como conjuro.
  - `mox41_c12_forge_anew` (*Forge Anew*): ETB devuelve un Equipo del cementerio (`l81ForgeAnewEtb`), habilita equipar como instantáneo en tu turno y reduce a `{0}` el primer equipar del turno (`hasFreeFirstEquip81`).
  - `mox41_c12_gl_in_dwarf_emissary` (*Glóin, Dwarf Emissary*): `legendary: true` Enano Consejero `3/3`; Tesoro 1/turno al lanzar hechizo histórico y `{T}, sacrificar Tesoro: Incitar criatura objetivo`.
  - `mox41_unfinished_business` (*Unfinished Business*): exige criatura en cementerio, devuelve criatura + hasta 2 Auras/Equipos y deja en el cementerio las Auras que no puedan encantarla.
  - `b1_otj_133` (*Magda, the Hoardmaster*): amplía `P.crime` a cartas en cementerio rival, corrige el sacrificio de 3 Tesoros para usar `this.sacrifice` y respeta `blanked`.
  - `mox41_an_unexpected_party` (*An Unexpected Party // At the Door*): al entrar elige tipo de criatura (`l81_unexpected_type`, `+2/+2`, `blanked`-safe) y *At the Door* (`{X}{2}{W}`, `l81_at_the_door_x`) crea `X` Enanos `2/2`.
  - `mox41_the_lonely_mountain` (*The Lonely Mountain*): entra girada salvo controlar Equipo, agrega `{R}`, activa `{4}{R}` (`-1` por Equipo) por ficha Enano `2/2` y respeta `blanked`.
  - `mox41_c12_ori_plate_stacker` (*Ori, Plate Stacker*): coste `{5}{W}{W}`, `legendary: true` `3/3`, `l81OriEtb` destruye artefactos/encantamientos rivales vía `destroyPermanents` y gana 1 vida solo por cada destruido real.
  - `mox41_d_in_s_company` (*Dáin's Company*): `l81DainCompanyEtb` mira 4 con revelación opcional a la mano y fondo en orden aleatorio, más *vínculo vital* condicional con otro Enano (`blanked`-safe).
  - `c35_fili_kili` (*Dáin of the Ancient Halls*): `legendary: true` `4/5` vigilancia y prisa con disparo de ataque `l81DainBurn` (`blanked`-safe).
  - `c35_dwalin_axe` (*Dwalin, Weaponmaster*): `legendary: true` `2/1` daña primero; al entrar o atacar pone contador de afilado (`honeCounters`, `+1/+0`) en cada Equipo propio.
  - `mox41_c12_balin_loremaster` (*Balin, Loremaster*): `legendary: true` `4/4` con *Storied*, wheel opcional al entrar Balin u otro Enano y daño `X` con historia perdurable.
  - `mox41_f_li_the_pathfinder` (*Fíli the Pathfinder*): migrada a `l80Storied`/`l81FiliAnthem` con historia perdurable persistente y ficha Enano `2/2` por Enano no ficha.
  - `mox41_k_li_the_resourceful` (*Kíli the Resourceful*): migrada a `l80Storied`/`l81Kili` con primer equipar `{0}` tras historia perdurable y robo 1/turno (`blanked`-safe).
  - `mox41_bloodline_necromancer` (*Bloodline Necromancer*): permite declinar (`No devolver`) incluso con 1 solo candidato en cementerio y respeta `blanked`.
  - `mox41_c13_markov_baron` (*Markov Baron*): *Convocar* genérico por color (`l81_convoke`), *Demencia {2}{B}* (`madness57: '2N'`), *Vínculo vital* y `+1/+1` a otros Vampiros mediante `st.anthem`.
  - `mox41_arnyn_deathbloom_botanist` (*Arnyn, Deathbloom Botanist*): migrada a `l81Arnyn` con LKI de fuerza/resistencia ≤ 1 al morir, crimen al oponente y respeto a `blanked`.
  - `c35_jet_medallion` (*Jet Medallion*): migrada a `l81JetMedallion` reduciendo hechizos negros, apilable y `blanked`-safe.
- **Comprobadas (4):** `b1_ltc_32` (*Gimli of the Glittering Caves*), `b1_hoc_100` (*Thorin, Company's Leader*), `b1_inr_100` (*Captivating Vampire*), `b1_lcc_189` (*Cordial Vampire*).

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 759 revisados (**499 corregidos**, **260 comprobados**), **291 pendientes** (`C1`–`C12`: 0 pendientes; siguiente cola en `C13`: 14 pendientes).

## Verificación
- `node tests/test_revision_cartas_081.cjs`: 25/25 PASS (frente a `v0.2.80` base `MR_AUDIT_LOADER`: 4 PASS / 21 FAIL).
- `node tests/test_revision_cartas_080.cjs`: 25/25 PASS.
- `node tests/test_revision_cartas_073.cjs`: 8/8 PASS.
- `node tests/test_legado_b1.cjs`: 13/13 PASS (`failed: 0`).
- `node tests/test_legado_coleccion.cjs`: 11/11 PASS (`failed: 0`).
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`, `fx070DomTests`: 11/11).
