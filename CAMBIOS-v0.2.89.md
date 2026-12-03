# Mana Rogue v0.2.89 — Redistribución C2 (Storm), C3 (Iron Man), C4 (Da Vinci) y retirada de Ultron

**Versión:** `0.2.89` (`android:versionCode="90"`, paquete `com.david.manarogue`)

## Resumen de cambios
- **Sobre C2 → Storm (Tormenta, X-Men):**
  - Nueva portada `assets/art/packs/c2.webp` y retrato `assets/art/portraits/storm.webp`.
  - 50 cartas exactas desde Moxfield (`0Storm`, `edIW8HF7r0ONDoGKMoiKIg`): 10 reutilizadas del catálogo + **40 cartas nuevas** con arte oficial de Scryfall en `assets/art/cards/c2-storm-089/`.
  - **Storm** registrada **solo como personaje jugable** (`MR.CHARACTERS.storm`, `MR.STARTERS.storm`, `noRival: true`, tierras temáticas `msh`). No se incluye en `MR.FOES` ni en `MR.ACTS`.
- **Sobre C3 → Iron Man:**
  - Conserva la imagen base del sobre `assets/art/packs/c3.webp`.
  - 50 cartas exactas desde Moxfield (`00iron`, `FaF8KPboukeI0i8a7E3MoA`): 37 reutilizadas + **13 cartas nuevas** (incluyendo ambas caras de *Tony Stark // The Invincible Iron Man*).
  - Personaje `ironman` reasignado a `pack: 'c3'`, `startPacks: ['c3', 'c3']`, identidad `MNF`.
- **Sobre C4 → Da Vinci:**
  - Conserva `assets/art/packs/c4.webp`.
  - 50 cartas exactas desde Moxfield (`00Da Vinci`, `YiWiAf1qZXu-gPBBKQFUlA`): 45 reutilizadas + **5 cartas nuevas** (*Brudiclad*, *Idol of Oblivion*, *Kuldotha Rebirth*, *Gleeful Demolition*, *Molten Gatekeeper*).
- **Retirada de Ultron:**
  - Eliminado de `MR.CHARACTERS`, `MR.STARTERS`, `MR.FOES`, `MR.ACTS` y `MR.BOSSES`. Su carta histórica (`c24_074`) se conserva en `MR.CARDS` para no romper partidas guardadas ni pruebas de legado.

## Auditoría individual del sobre C2 · Storm (50/50 cartas)
- **Clasificación empírica (`MR_AUDIT_LOADER` vs base `v0.2.89`):**
  - **40 nuevas `c89_*` de C2 · Storm → Corregidas (40)**: costes `{X}` (`Traumatic Critique`, `Storm King's Thunder`, `Crackle with Power`), *Estímulo* (`Rite of Replication`), *Retrospectiva* (`Cackling Counterpart`, `Isengard Unleashed` con triple daño y elusión de prevención/`Fog`), *Coste alternativo* (`Fury of the Horde`), descuento de cementerio (`Furygale Flocking`, `The Dawning Archaic`), copias y Tormenta en pila + Magecraft (`Storm, Force of Nature`, `Prismari, the Inspiration` con Rebatir 5 vidas, `Thousand-Year Storm`, `Double Vision`, `Repeated Reverberation`, `Reverberate`, `Cosmic Crucible`), maná especial (`Goldspan Dragon`, `Galazeth Prismari`, `Resonating Lute`), lanzamientos gratuitos (`Torrential Gearhulk`, `Renegade Bull`, `The Dawning Archaic`, `Zaffai and the Tempests`, `Vision, Spectral Synthezoid`, `Trumpeting Carnosaur`), combates/transformaciones (`Delina, Wild Mage`, `Gogo, Mysterious Mime`, `Full Throttle`, `Rootha`, `Face Yourself`, `Surge to Victory`, `Wakanda Forever!`, `Genesis Ultimatum`, `Through the Forest Gate`, `Aurora Awakener`, `Craterclaw Colossus`, `Brass's Bounty`, `Rapturous Moment`, `Pink Horror`) y `Goldlust Triad` (Miríada CR 702.116a documentada en 1v1).
  - **10 reutilizadas en C2 · Storm → verificadas (10)**: `mox41_rain_of_riches`, `mox41_rionya_fire_dancer`, `c7_040`, `mox41_flashback`, `b1_soc_255` (disparo Magecraft también en copias C2), `c35_cavern_hoard_dragon`, `c24_010`, `c24_001`, `c24_009`, `c24_022`.
- **Fichas oficiales de Scryfall añadidas (`31/31` locales verificadas):** `token_blue_horror` (`t40k/20`), `token_elemental_xx_ur_fly_haste` (`tsoc/19`) y `token_elemental_33_ur_fly` (`tsos/3`).
- **Correcciones en motor base del parche (`engine-storm-089.js`):** reparación de `P.die(list)` (`c89Marionette`), firmas estándar `AV.*(o, ctx, pl, src, t)` con `this`, y reparación de `tests/test_c2_c3_c4_storm_089.cjs`.
- **Acumulado en `docs/revision-cartas-MR.csv`:** **1.090 / 1.108** cartas auditadas (`719` corregidas, `371` comprobadas, `98,4 %`); quedan **18 pendientes** correspondientes a **C3 · Iron Man (13)** y **C4 · Da Vinci (5)**.

## Validación y archivos del lote
- Reglas y datos de auditoría: `assets/content/revision-cartas-089.js`, `assets/js/engine-lote-089.js`, `assets/js/engine-storm-089.js`, `assets/content/fichas-050.js`.
- Pruebas del lote: `tests/test_c2_c3_c4_storm_089.cjs` y `tests/test_revision_cartas_089.cjs` (50/50 escenarios pasando), validadas junto a toda la suite mediante `node tools/validar.cjs --fichas-estrictas`.
