# Mana Rogue v0.2.79 — Lote de Auditoría Cierre C11: Smaug (25 cartas)

**Versión:** `0.2.79` (`android:versionCode="80"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-079` (sobre `antigravity/lote-078` `af6c726`, `v0.2.78`)

## Auditoría individual de cartas — Cierre completo de C11: Smaug (25 cartas)
Se auditaron las **25 cartas** restantes del sobre **C11 (Smaug)** (`assets/content/revision-cartas-079.js`, `assets/js/engine-lote-079.js`, `tests/test_revision_cartas_079.cjs`), cerrando `C11` con **0 pendientes** (sobres `C1`–`C11` completados al 100 %).

- **Clasificación empírica frente a `v0.2.78` (`MR_AUDIT_LOADER`):** **17 corregidas** y **8 comprobadas**.
- **Fichas verificadas:** `b2t_dragon` (*Dragon* `5/5` rojo volador, `TFRA/7`) y `ct_treasure` (*Tesoro*) ya cuentan con estadísticas exactas y arte oficial local; sin nuevas fichas pendientes.
- **Corregidas (17):**
  - `mox41_c11_drakuseth_maw_of_flames` (*Drakuseth, Maw of Flames*): `legendary: true`; al atacar elige 1 objetivo (4 daños) y hasta otros 2 objetivos distintos (3 daños cada uno), respetando *Antimaleficio*, *Rebatir*, `blanked` y JSON (`l79_drak_t1`/`l79_drak_t2`).
  - `c35_ruby_medallion` (*Ruby Medallion*): migrada a `l79RubyMedallion` evaluando color rojo, apilando copias y respetando `blanked`.
  - `mox41_hellkite_tyrant` (*Hellkite Tyrant*): robo de artefactos preserva `owner`, aplica mareo a criaturas artefacto y `leaveCombat`; victoria de 20+ artefactos en mantenimiento vía `finish()` respetando `blanked`.
  - `mox41_mirrorwing_dragon` (*Mirrorwing Dragon*): implementa `l79Mirrorwing` copiando instantáneos/conjuros que hagan objetivo solo a este Dragón para cada otra criatura del lanzador elegible (sin bucle infinito, copias resuelven antes del original).
  - `mox41_siege_dragon` (*Siege Dragon*): ETB destruye Muros rivales respetando *Indestructible*; ataque sin Muros hace 2 daños a no-voladoras rivales respetando `blanked`.
  - `mox41_scourge_of_the_throne` (*Scourge of the Throne*): *Destronar* (`+1/+1`) y primer ataque del turno contra líder/empatado en vidas endereza solo atacantes y añade combate adicional respetando `blanked`.
  - `mox41_c11_scourge_of_valkas` (*Scourge of Valkas*): dispara consigo y con otro Dragón eligiendo cualquier objetivo con fuente = Dragón entrante (*Vínculo vital*/*Toque mortal*/*Rebatir*) + `{R}: +1/+0`.
  - `mox41_flameshadow_conjuring` (*Flameshadow Conjuring*): apila múltiples copias, respeta `blanked`, da prisa a la ficha y la exilia al paso final con `exileFromPlay`.
  - `mox41_c11_dragon_tempest` (*Dragon Tempest*): voladoras ganan prisa y el Dragón entrante es la fuente real del daño `X` a cualquier objetivo respetando *Rebatir*.
  - `mox41_c11_spit_flame` (*Spit Flame*): dispara por cada copia en el cementerio al entrar un Dragón propio, sobreviviendo JSON.
  - `mox41_rain_of_riches` (*Rain of Riches*): implementa *Cascada* (`l79Cascade`) en el primer hechizo de cada turno pagado con maná de Tesoro.
  - `mox41_c11_nogi_draco_zealot` (*Nogi, Draco-Zealot*): `legendary: true`; descuento `{1}` a Dragones (`blanked`-safe) y con 3+ Dragones pasa a ser Dragón base `5/5` con volar hasta fin de turno.
  - `c35_cavern_hoard_dragon` (*Cavern-Hoard Dragon*): disparo de Tesoros al dañar en combate respeta `blanked`.
  - `mox41_c11_dragonhawk_fate_s_tempest` (*Dragonhawk, Fate's Tempest*): `legendary: true`; exilia `X` (`p >= 4`) al entrar o atacar, jugables hasta tu próximo paso final (`canExternal`/`castExternal`), y al paso final hace 2 daños por cada carta aún exiliada (`l79DragonhawkDelayed`, incluso tras morir o guardar/cargar).
  - `mox41_ran_and_shaw` (*Ran and Shaw*): *Firebending 2* persiste hasta fin de combate (`l79CombatMana`) y el ETB crea copia ficha `notLegendary: true` únicamente al ser lanzada con 3+ Dragones/Lecciones en cementerio (eliminando el bucle infinito y regla de leyendas).
  - `b2_rojo_30` (*Smaug the Magnificent*): ataque recalcula Tesoros en resolución, usa a Smaug como fuente con *Rebatir*/vínculo vital y respeta `blanked`.
  - `mox41_desert_were_worm` (*Desert Were-Worm*): `+2/+0` solo por Montañas reales (excluyendo tierras sin subtipo Montaña como *Dragonskull Summit*), ataque con fuerza total `>= 12` endereza solo atacantes 1/turno y respeta `blanked`.
- **Comprobadas (8):** `b2_rojo_22`, `mox41_c11_blasphemous_act`, `mox41_magmaquake`, `mox41_thunder_dragon`, `upd022_clb_207`, `col_fdn_97`, `upd022_eoe_148`, `upd022_hob_93`.

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 709 revisados (**462 corregidos**, **247 comprobados**), **341 pendientes** (`C1`–`C11`: 0 pendientes; siguiente bloque en `C12`).

## Verificación
- `node tests/test_revision_cartas_079.cjs`: 25/25 PASS (frente a `v0.2.78` base: 8 PASS / 17 FAIL).
- `node tests/test_legado_022_cartas.cjs`: 35/35 PASS.
- `node tests/test_pulido_063_dom.cjs`: OK.
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`).
