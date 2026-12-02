# Mana Rogue v0.2.82 — Cierre C13: Timothar (14) + C14: Vivi Ornitier (11)

**Versión:** `0.2.82` (`android:versionCode="83"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-082` (sobre `antigravity/lote-081` `1a01a70`, `v0.2.81`)

## Auditoría individual de cartas — Cierre C13 + inicio C14 (25 cartas)
Se auditaron las **25 próximas cartas** pendientes (`assets/content/revision-cartas-082.js`, `assets/js/engine-lote-082.js`, `tests/test_revision_cartas_082.cjs`): **14** que cierran **C13 (Timothar)** con **0 pendientes** (`C1`–`C13` completados al 100 %) y las **11 primeras** de **C14 (Vivi Ornitier)**, quedando **25 pendientes** en `C14`.

- **Clasificación empírica frente a `v0.2.81` (`antigravity/lote-081` `1a01a70`, `MR_AUDIT_LOADER`):** **19 corregidas** y **6 comprobadas**.
- **Fichas verificadas:** `bt_bat` (*Murciélago* `1/1` negro volador) y `b2t_elemental` (*Elemental* `1/1` rojo, `TOTC/14`) ya cuentan con estadísticas exactas y arte oficial local; sin nuevas fichas pendientes.
- **Corregidas (19):**
  - `mox41_c13_nullpriest_of_oblivion` (*Nullpriest of Oblivion*): *Estímulo {3}{B}* (`kicker`) y reanimación al entrar estimulado (`l82NullpriestEtb`, JSON-safe y `blanked`-safe).
  - `mox41_haunting_voyage` (*Haunting Voyage*): *Profetizar {5}{B}{B}* (`foretell52`), elección de tipo y regreso de hasta 2 criaturas o todas si fue profetizada.
  - `mox41_c13_olivia_s_wrath` (*Olivia's Wrath*): `l82OliviasWrath` aplica `-X/-X` a todas las criaturas no Vampiro (incluidas propias) según número de Vampiros propios.
  - `mox41_queen_s_bay_paladin` (*Queen's Bay Paladin*): `l82QueensBay` ofrece opcionalidad (`No devolver`) incluso con 1 candidato, contador de finalidad (`c35Finality`) y pérdida de vidas.
  - `mox41_dusk_legion_sergeant` (*Dusk Legion Sergeant*): sacrificio real (`this.sacrifice`), *persistir* hasta fin de turno a Vampiros no ficha y bloqueo al quedar `blanked`.
  - `mox41_vadmir_new_blood` (*Vadmir, New Blood*): `l82Vadmir` (+1/+1 1/turno al cometer crimen incl. cementerio rival, *amenaza* y *vínculo vital* con 4+ contadores, `blanked`-safe).
  - `mox41_c13_bloodthirsty_conqueror` (*Bloodthirsty Conqueror*): `l82Conqueror` gana vida al perder vidas el oponente (combate, daño directo o pérdida directa) respetando `blanked`.
  - `mox41_stensian_sanguinist` (*Stensian Sanguinist // Exsanguinate*): objetivo de ataque (+*toque mortal*, crimen/rebatir), preparación al dañar esa criatura al jugador (`blanked`-safe) y `Exsanguinate` pagando `{X}{B}{B}`.
  - `mox41_scheming_silvertongue` (*Scheming Silvertongue // Sign in Blood*): prepara en `main2` tras ganar 2+ vidas (`blanked`-safe) y `Sign in Blood` elige jugador objetivo (`l82_target_player`).
  - `mox41_bloodline_recollector` (*Bloodline Recollector // Ancestral Craving*): prepara en cada paso final si murieron 3+ criaturas (`blanked`-safe) y `Ancestral Craving` elige jugador objetivo.
  - `mox41_c13_salt_vampire` (*Salt Vampire*): coste `{1}{B}`, subtipo `Vampiro Cambiaformas`, ETB mira mano rival con exilio opcional de carta no-tierra y robo de reemplazo (`l82SaltVampireEtb`).
  - `mox41_c14_grapeshot` (*Grapeshot*): `tg: 'any'`, 1 daño y *Tormenta* interactiva (`l82GrapeshotCopies`, JSON-safe).
  - `mox41_c14_young_pyromancer` (*Young Pyromancer*): `l82YoungPyro` crea ficha Elemental `1/1` roja (`b2t_elemental`) al lanzar instantáneo/conjuro respetando `blanked`.
  - `mox41_desperate_ritual` (*Desperate Ritual*): implementa *Empalmar en Arcano {1}{R}* (`l82SpliceArcane`) revelando sin gastar la carta.
  - `mox41_c14_mana_geyser` (*Mana Geyser*): `l82ManaGeyser` agrega `{R}` por cada tierra girada que controlan tus oponentes.
  - `mox41_haze_of_rage` (*Haze of Rage*): *Recuperar {2}* (`l82Buyback`, vuelve a mano al resolver salvo contrarrestada) y *Tormenta*.
  - `c35_goblin_electromancer` (*Goblin Electromancer*): `l82Electromancer` reduce instantáneos y conjuros en `{1}` respetando `blanked`.
  - `c35_expressive_iter` (*Expressive Iteration*): `l82ExpressiveIteration` mira las 3 superiores (1 mano, 1 exilio jugable este turno y 1 fondo).
  - `c35_balmor` (*Balmor, Battlemage Captain*): `legendary: true` y `l82Balmor` (`+1/+0` y *arrollar* al lanzar instantáneo o conjuro, `blanked`-safe).
- **Comprobadas (6):** `b1_j25_417` (*Crossway Troublemakers*), `b1_lcc_210` (*Timothar, Baron of Bats*), `mox41_emeritus_of_woe` (*Emeritus of Woe // Demonic Tutor*), `b3_rojo_04` (*Guttersnipe*), `mox41_c14_pyretic_ritual` (*Pyretic Ritual*), `mox41_c14_seething_song` (*Seething Song*).

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 784 revisados (**518 corregidos**, **266 comprobados**), **266 pendientes** (`C1`–`C13`: 0 pendientes; siguiente cola en `C14`: 25 pendientes).

## Verificación
- `node tests/test_revision_cartas_082.cjs`: 25/25 PASS (frente a `v0.2.81` base `MR_AUDIT_LOADER`: 6 PASS / 19 FAIL).
- `node tests/test_revision_cartas_081.cjs`: 25/25 PASS.
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`, `fx070DomTests`: 11/11).
