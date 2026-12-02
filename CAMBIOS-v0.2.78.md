# Mana Rogue v0.2.78 — Lote de Auditoría Cierre C9 + Inicio C11 (25 cartas)

**Versión:** `0.2.78` (`android:versionCode="79"`, paquete `com.david.manarogue`)
**Rama:** `antigravity/lote-078` (sobre `origin/main` `dafb240`, `v0.2.77`)

## Auditoría individual de cartas — Cierre C9 (10) + Inicio C11 (15)
Se auditaron 25 cartas pendientes (`assets/content/revision-cartas-078.js`, `assets/content/fichas-050.js`, `assets/js/engine-lote-078.js`, `tests/test_revision_cartas_078.cjs`), cerrando el sobre **C9 (Arahbo)** con **0 pendientes** e iniciando el sobre **C11 (Smaug)** (**25 pendientes** restantes).

- **Clasificación empírica frente a `v0.2.77` (`MR_AUDIT_LOADER`):** **19 corregidas** y **6 comprobadas**.
- **Ficha oficial añadida y descargada de Scryfall:** `token_cat_22_white` (*Cat* `2/2` blanco, impresión `TONE/1`).
- **Corregidas (19):**
  - `mox41_c9_kemba_kha_enduring` (*Kemba, Kha Enduring*): `legendary: true`, `+1/+1` solo a equipadas propias, autoanexar Equipo al entrar Gato (`l78_kemba_attach`) y `{3}{W}{W}` crea `token_cat_22_white` (`TONE/1`).
  - `mox41_c9_ojer_taq_deepest_foundation` (*Ojer Taq // Temple of Civilization*): `legendary: true`, triplica fichas, al morir regresa girada transformada en `Temple of Civilization` (`__b`, `{T}: {W}`) y retransforma al activar `{2}{W}, {T}` tras atacar con 3+ criaturas ese turno.
  - `mox41_c9_kutzil_s_flanker` (*Kutzil's Flanker*): corrige lanzamiento con *Destello*, cuenta salidas no mortales (`bounce`/`exileFromPlay`), adivinar 2 interactivo (`b2_scry`) con 2 vidas y permite exiliar cementerio rival o propio.
  - `mox41_c9_caretaker_s_talent` (*Caretaker's Talent*): respeta `blanked` en Niveles 1 y 3 y exige ficha objetivo legal en Nivel 2.
  - `col_fdn_23` (*Skyknight Squire*): suprime el subtipo ganado *Caballero* cuando está `blanked`.
  - `c35_basri_champion` (*Basri, Tomorrow's Champion*): *Esforzar* en su habilidad `{W}, {T}` y `Ciclo {2}{W}` con *Antimaleficio* e *Indestructible* hasta fin de turno a tus Gatos.
  - `mox41_mirrormind_crown` (*Mirrormind Crown*): seguimiento global de la primera creación de fichas del turno por jugador (`l78_mirrormind`).
  - `mox41_sally_pride_lioness_leader` (*Sally Pride, Lioness Leader*): disparo de ataque (`+1/+1`) respeta `blanked`.
  - `mox41_c11_dragonlord_s_servant` y `mox41_c11_dragonspeaker_shaman`: descuentos `- {1}` / `- {2}` a hechizos Dragón respetando `blanked`.
  - `mox41_hazoret_s_monument` (*Hazoret's Monument*): descuento y saqueo respetan `blanked`, usando `this.discard(..., true)` real compatible con *Mayhem* en jugador e IA.
  - `b2_rojo_14` (*Swashbuckler Extraordinaire*): sacrifica cualquier cantidad de Tesoros al atacar (`l78_swash_sac`) y elige hasta esa cantidad de criaturas objetivo distintas (atacantes o no) con *Rebatir* (`l78_swash_target`).
  - `b2_rojo_02` (*Patron of the Arts*): disparo de muerte respeta `blanked`.
  - `b2_rojo_01` (*Reckless Barbarian*): utilizable para `{R}{R}` estando girado y conserva el `{R}` sobrante en la reserva.
  - `mox41_breaching_dragonstorm` (*Breaching Dragonstorm*): las tierras exiliadas permanecen en exilio, permite elegir lanzar gratis o llevar a mano (`l78_breaching`) y regresa a la mano en cola al entrar un Dragón.
  - `upd022_tdm_124` (*Stormshriek Feral // Flush Out*): *Flush Out* tipificado como conjuro (`sorcery: true`) y aliento `+1/+0` (`kind: 'b2'`) respeta `blanked`.
  - `mox41_molten_exhale` (*Molten Exhale*): objetivo `tg: 'c'` (criatura propia o rival) y *Destello* condicional contemplando o revelando un Dragón.
  - `upd022_tdc_214` (*Gadrak, the Crown-Scourge*): restricción de ataque respeta `blanked`.
  - `mox41_c11_terror_of_the_peaks` (*Terror of the Peaks*): coste adicional de 3 vidas para hechizos rivales que lo hagan objetivo (`P.legal`/`P.payAdditional`) y disparo ETB a cualquier objetivo respetando *Rebatir*.
- **Comprobadas (6):** `b1_mh3_38`, `col_fdn_2`, `upd022_afr_160`, `upd022_afr_139`, `b2_rojo_13`, `upd022_hob_109`.

**Acumulado global en `docs/revision-cartas-MR.csv` (1.050 IDs):** 684 revisados (**445 corregidos**, **239 comprobados**), **366 pendientes** (`C1`–`C10`: 0 pendientes; `C11`: 25 pendientes).

## Verificación
- `node tests/test_revision_cartas_078.cjs`: 25/25 PASS (frente a `v0.2.77` base: 6 PASS / 19 FAIL).
- `node tools/validar.cjs --fichas-estrictas`: exit 0 (`✓ Sin errores`).
