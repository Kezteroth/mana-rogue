# Mana Rogue v0.2.93 — Fase 1 del plan Rush (errores críticos) + arte nuevo de reliquias, sobres y banners por tema

Base: `origin/main` d3a4e6b (v0.2.92). Plan: `docs/plan-ruta-rush-v0.2.92.md` (Fase 1).
Arte: `mana_rogue_pack_completo_definitivo.zip` (65 imágenes).

## 1. Fase 1 — errores críticos

| # | Error | Causa | Arreglo | Clasificación |
|---|---|---|---|---|
| 1.1 | Las reliquias acumuladoras (Abono, Chispas…), Convergencia y Gana consistencia se mostraban en pantalla pero **no se cobraban** | `Run.duelEnded` llamaba a `Run.payout` sin `duelRecords` | `run.js`: `payout(run, n, won, turns, tally, life, duelRecords)` | **Corregida** |
| 1.2 | **Vinebred Brawler trababa el duelo** («debe ser bloqueada si es posible») | `AI.chooseBlocks` no conocía la obligación; `declareBlockers` (engine-lote-086) rechazaba su bloqueo y el rescate `recoverAI` (`declareBlockers(1, {})`) también era ilegal | `engine-lote-093.js`: `AI.legalBlocks(g, i, map)` completa cualquier mapa con los bloqueos obligatorios (prefiere un bloqueador libre que sobreviva; si no, lo retira de un atacante normal; respeta Amenaza). `AI.chooseBlocks` lo usa y `recoverAI` (`ui-duel.js`) lo usa si `{}` es rechazado | **Corregida** |
| 1.3 | Victoria relámpago (≤3 turnos) y el bono base (≤5) eran casi imposibles: `s.turn` suma los turnos de ambos jugadores | Contador global | `Run.ownTurns(turn, first)` (`run-expediciones-20.js`); `observeRunBoard` guarda `s.runRecords.first`. Victoria relámpago: **«tu 5.º turno o antes»** (200 🪙). Bono base: **«tu 6.º turno o antes»** (10 🪙) | **Corregida** |
| 1.4 | IA: «Acción ilegal … play … targets []» | **Fanatic of Rhonas** con Feroz reparte su maná en entradas `cpMana:<uid>:k`. `P.pay` (engine-artifices-024) paga esas entradas aparte y el resto con `_cpSkipMana24`, pero el desglose del Fanatic (engine-lote-062) seguía en ese pago interno: pedía otra vez su maná y el pago fallaba. `playable` decía «sí» y `play` decía «no» (visto con Altar of the Goyf) | Con `_cpSkipMana24` no se ofrece ninguna entrada `cp*`. Red de seguridad: si el motor rechaza una jugada de la IA, `AI.apply` la marca para el resto del turno (`s.aiSkipPlay093`, JSON) y aplica la siguiente mejor acción | **Corregida** |
| 1.5 | `Cannot read properties of undefined (reading 'field')` | a) **Electro, Assaulting Battery** muere en combate y su habilidad de «deja el campo» hace daño mientras sigue activo `_b2Combat`: la fuente `{uid,id,instance}` no tiene jugador y `avCombatHit` llamaba a `sources(undefined)`. b) **Glóin** (engine-lote-081) encolaba tras pagar Rebatir una operación suelta `{k,a,targetUid,goadPl}` en lugar de una habilidad: `flush` la ofrecía como respuesta del jugador `1 - undefined` (y la incitación nunca se aplicaba) | a) `avCombatHit` ignora fuentes sin jugador (no es daño de combate de una criatura aliada). b) `offerWard` envuelve las operaciones sueltas de `queuedOps` en `{ pl, src, ops }`; `offerAbilityResponse55` ignora habilidades sin jugador | **Corregida** |

Todo el estado nuevo (`s.runRecords.first`, `s.aiSkipPlay093`) es JSON y sobrevive a `Duel.restore`. No se tocan módulos históricos del motor: todo va en `assets/js/engine-lote-093.js` (registrado tras `engine-reliquias-091.js`, antes de `engine-fx-070.js`).

### Barrido de duelos IA Rush (semillas 1–1800, 1 duelo por semilla)

| Semillas | v0.2.92 | v0.2.93 |
|---|---:|---:|
| 1–1800 (base completa; v0.2.93: 1 794 duelos) | **43 excepciones**: 38 «Bloqueo ilegal» (Vinebred Brawler), 3 `reading 'field'`, 2 «Acción ilegal … play» (Altar of the Goyf) | **0** |
| 1801–2100 (300 duelos con el código final) | — | **0** |

Simulador de expediciones Rush (40 expediciones, semilla 1000, política normal, 398 duelos): **0 errores, 0 duelos sin terminar,
«Pago == pantalla» 100 %** (antes de los dos arreglos de abajo: 1 error y 99,5 %).

Dos casos más que destapó el invariante del simulador:
- **Desafío de única oportunidad perdido:** la pantalla ofrecía «Consuelo por tus puntos del duelo» (16–25 🪙) que
  `Run.duelEnded` no paga (el desafío perdido no da recompensa ni quita aliento). `Run.quoteReward` ya no lo promete. **Corregida**.
- **La IA terminaba el duelo con su propia acción** (un disparo al atacar dejaba al rival en 0): el motor devolvía `false`
  porque la partida ya había acabado y `AI.simulate` lo trataba como «Acción ilegal … en over». `AI.apply` lo acepta. **Corregida**.

Cumplimiento de las victorias rápidas en ese lote (259 victorias): **Victoria relámpago (tu 5.º turno o antes) 16 %**
(antes, ≤3 turnos globales: 0 %); **bono base (tu 6.º turno o antes) 46 %** (antes, ≤5 globales: 0,4 %). El bono base
añade de media ~4,6 🪙 por victoria: es un efecto deliberado del plan, a vigilar en la Fase 2 (economía).

## 2. Arte nuevo

- **16 reliquias sin imagen** ahora con arte (`img: 'art/relics/<id>.webp'` en `assets/content/reliquias.js`): Rey de los juegos I–III, Ticket de ensueño, Scalper, 2x1, La primera va por la casa, Pura cremita, Boostermania, Los Michis, Ella es mi amiga Ghalta, Rompe los límites, Orbe del Oráculo, Gana consistencia, Apuesta con fuego y Corazón de herrero. Las 40 reliquias activas tienen imagen.
- **Imágenes sustituidas (25)**: 16 reliquias existentes, sobres C2, C3 y C22, retrato de Storm, panel de tienda y 4 eventos (Una sola oportunidad, Pulverizador, Reliquia en el suelo, Guardián). Mismas rutas: no cambia ningún ID ni partida guardada. Los eventos pasan de 1600×640 a 1024×1024 y se muestran recortados con `object-fit: cover` como antes.
- **24 banners por tema** (`art/fx/themes/<obsidian|grimoire|crystal|runic>/banner_<tipo>.webp`), claves `theme.<tema>.banner_<tipo>` en `assets/js/arte.js`:

| Tipo | Dónde | Cómo |
|---|---|---|
| `your_turn` / `foe_turn` | Cinta de cambio de turno | `<img>` de placa con el texto en la zona limpia; si falla, vuelve a la cinta anterior (`ribbon_your_turn`…) |
| `combat` | Anuncio «Combate · Atacas con N» / «<Rival> ataca con N» al declarar atacantes | Cinta no bloqueante (~0,9 s); si la imagen falla, queda el texto |
| `mulligan` | Título «Tu mano inicial» | Fondo CSS de `.mull-plate` |
| `surrender` | Botones Rendirse (menú y confirmación) | Fondo CSS, `padding-left: 24 %` para el emblema; se oculta el icono |
| `exit` | Salir del duelo y **Guardar y salir** de la expedición (`btn-exit` nuevo en `ui-run.js`) | Igual que Rendirse |

  Módulo `assets/js/ui-banners-093.js` (tras `ui-themes-070.js`) y hoja `assets/css/banners-093.css` (antes de `themes-070.css`).
  **Fallback seguro:** las clases `html.tb-ok-<tipo>` y las variables `--theme-banner-<tipo>` solo se ponen cuando la imagen del tema activo cargó; las cintas `<img>` vuelven a la cinta anterior o al texto si fallan. Bronce y Clásico no tienen placas y quedan igual. Se actualiza al cambiar de tema.

## 3. Pruebas

- `tests/test_fase1_093.cjs` (nuevo, en `tools/validar.cjs` tras `test_rendimiento_092.cjs`): 14 escenarios — cobro == pantalla con Abono + Convergencia y con el Desafío de única oportunidad perdido; Vinebred Brawler con `chooseBlocks` y con el rescate `legalBlocks(g, 1, {})` tras `Duel.restore`; `Run.ownTurns` en los límites; Victoria relámpago en el 5.º turno propio sí y en el 6.º no; `first` serializable; Fanatic of Rhonas + Bosque + Pantano pagan Altar of the Goyf; daño de Electro sin jugador en combate; operación de Glóin envuelta y aplicada; semillas Rush 70, 448, 487 y 1586 completas sin excepción y con estado serializable.
  **En la base v0.2.92: 0/14. Ahora: 14/14.**
- `tests/test_enganches_ui.cjs`: +5 enganches (cinta de turno con placa, `guard`, anuncio de combate, placa del Mulligan, `AI.legalBlocks(g, 1, {})` en `recoverAI`) y orden de `banners-093.css` / `ui-banners-093.js` / botón `btn-exit` de la expedición. Falla en la base y pasa ahora.
- `tests/test_art_dom.cjs`: usaba los sobres retirados `pk_coleccion`/`pk_b2`/`pk_b3` y fallaba ya en la base; ahora comprueba `c1`, `c2`, `c3` y `c22` (los de arte nuevo). Pasa.
- `tests/test_rework_091.cjs`: el escenario «sin Victoria relámpago» usaba el turno global 4 (2.º turno propio, que ahora sí cumple); pasa al turno global 12 (6.º propio). 7/7.
- `tools/simular-expedicion.cjs`: nuevo indicador **«Pago == pantalla»** (compara `Run.quoteReward` con lo cobrado en cada duelo; las diferencias se guardan en `payDiff` del JSONL).

**Puerta de salida:** `node tools/validar.cjs --fichas-estrictas` → código 0 (incluye `test_fase1_093` 14/14 y
`test_enganches_ui` 30 enganches). Fuera de `validar`: `test_art_dom` OK, `test_rework_091` 7/7, `test_rework_091_dom` 5/5,
`test_fx_071_dom` 9/9.
**Navegador (vista previa local):** `MR.VERSION` 0.2.93, 0 errores de consola y 0 recursos 404 en la carga; las 6 placas de
cada tema cargan; fallbacks probados (placa de turno rota → cinta anterior; placa de combate rota → solo texto; Bronce sin cambios).

## 4. Versión

0.2.93 (`versionCode` 94) en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml`.
