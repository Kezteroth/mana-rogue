# Mana Rogue · Plan de mejoras de juego, animación y dinamismo (5 entregas)

**Sustituye** a `docs/PLAN-GAMEPLAY-DINAMISMO-v0.2.63-0.2.67.md` y a `docs/PROMPT-AGENTE-MEJORAS-v0.2.63.md`. No ejecutes esos dos: todo lo que quedaba pendiente de ellos está aquí, sin lo que ya está hecho.

- **Para David:** sección 1 (estado y hoja de ruta).
- **Para el agente:** desde **«PROMPT PARA EL AGENTE»** hasta el final. Si el agente tiene acceso al proyecto basta con decirle: *«Lee y ejecuta docs/PLAN-MEJORAS-UI-5-ENTREGAS.md desde la sección PROMPT PARA EL AGENTE, empezando por la entrega 1»*.

---

## 1. Estado y hoja de ruta

### 1.1 Ya hecho y verificado (sobre la v0.2.62) · no repetir

| Área | Qué hay | Dónde |
|---|---|---|
| HUD | Vida que rueda, previsión de daño y aviso LETAL (estimación), pista contextual `#hud-hint`, viñeta de vida baja y destellos, rebote de zonas, barra de maná libre, «rival pensando», mano en abanico, confeti y derrota, arte del HUD (7 imágenes). **Sin barra de vida (rechazada).** | `assets/js/ui-hud.js`, `assets/css/hud.css`, `assets/art/hud/` |
| Carta jugada en grande | Toda carta jugada (propia o rival, también tierras) aparece en el centro con fondo oscurecido; tocarla salta la pausa | `showcase()` en `ui-duel.js` + `makeSkippable` en `ui-anim-063.js` |
| Cinta de turno | Retrato del jugador y destello | `banner()` en `ui-duel.js` |
| Efectos de daño | Imágenes de rayo, mordida, fuego y sombra según la carta o el combate | `ui-anim-063.js` (`spawnDamageVfx`), `assets/art/vfx/` |
| Disparos y contrahechizos | Pulso en la carta fuente y anillo de ruptura, sumados a las reacciones de siempre | `playEventFx` |
| Pila | Indicador simple «Pila (N): carta» | `updateStackPill` (`#stack-pill-063`) |
| Audio | Mezclador General/Efectos/Interfaz (Música desactivada sin pistas) en el menú de pausa; todos los sonidos pasan por él y respetan «silenciado»; sonidos por tipo de impacto; silencio en segundo plano | `assets/js/ui-audio.js` (+ `sfxOut` en `ui-core.js`) |
| Tierras | Duelo libre con mazo de tierras aparte (formato Rush); rivales de la expedición clásica con tierras | `Run.practiceLands`, `Run.classicFoeDeck` |

### 1.2 Datos medidos (navegador, 375×812, perfil Ligero, decisiones instantáneas del jugador)

| Duelo | Duración | Tiempo bloqueado en esperas | Turno IA (media / máx.) | Turno propio sin pensar |
|---|---|---|---|---|
| Ghalta, 13 turnos | 48 s | 65 % | 4,0 s / 5,5 s | 3,6 s |
| Vivi, 16 turnos | 69 s | 70 % | 6,0 s / 8,5 s | 2,5 s |

En el perfil Normal las esperas son aproximadamente un 40 % más largas. Este es el problema número uno: **dos tercios del duelo se pasan esperando**, y fuera de la carta grande nada se puede saltar ni acelerar.

### 1.3 Hoja de ruta (ordenada por dependencias y riesgo)

| Entrega | Tema | Contenido | Depende de |
|---|---|---|---|
| **1** | Cimientos, ritmo y entrada | Test de enganches, simulador de duelos, motor de presentación (saltar/acelerar todo), tabla de ritmo e IA ágil, toques en cola, motivo en la carta, confirmaciones, ordenar y ampliar la mano, rendimiento de `captureMotion` | — |
| **2** | Leer la partida | Ventana de respuesta de la pila, maná abierto e intención del rival, previsión exacta de combate, flecha de objetivos, arrastrar para jugar, atacar y bloquear | 1 |
| **3** | Animaciones con peso | Bus de presentación (evento → animación + sonido + vibración), hit-stop y sacudida por daño, arrollar/toque mortal/vínculo vital, golpe final, orbes de maná, robo con giro, contadores y fichas que vuelan | 1 (y 2 para la flecha) |
| **4** | Expedición viva y música | Viaje por el mapa, pantalla VS, transiciones, recompensas con anticipación, barra de expedición animada, música por escena y capas de tensión en duelo | 1, 3 |
| **5** | Profundidad y cierre | Propuestas con visto bueno de David (ascensión, desafío diario, combos, logros, tutorial, IA por niveles, Duelo libre), saneamiento de tests antiguos, pasada final y Android | 1–4 |

**Versiones:** estas entregas **no cambian el número de versión** (decisión de David). Los números `v0.2.NNN` son de los lotes de auditoría de cartas. Cada entrega se registra en `CAMBIOS-mejoras-ui-sobre-v<versión actual>.md`, añadiendo una sección por entrega.

---

# PROMPT PARA EL AGENTE

Eres el **director técnico y de game feel** de **Mana Rogue** (`com.david.manarogue`), un roguelike de cartas con reglas inspiradas en Magic, **100 % offline**, para Android (WebView) y navegador. Ejecuta las **5 entregas** de este documento en orden. Cada una debe quedar cerrada, probada y validada antes de empezar la siguiente. Habla en español con David.

## A. Arranque (al empezar cada entrega)

1. Lee `AGENTS.md` y la sección 1 de este documento. **No repitas lo que aparece en 1.1.** Extiéndelo cuando haga falta.
2. **Node:** Node v26 está en `C:\Program Files\nodejs`, pero puede faltar en el PATH. En PowerShell:
   `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`.
   `linkedom` ya está instalado (`npm install`).
3. **Línea base** (guárdala fuera del repo):
   - `node tools/validar.cjs --fichas-estrictas` debe salir con código 0.
   - Ejecuta los tests de UI y motor y anota qué falla y con qué mensaje. **Ya fallan antes de empezar**, por contenido desactualizado: `test_ui_024`, `test_pending_018_dom`, `test_relic_menu_021_dom`, `test_shop_020_dom`, `test_roster_017_dom`, `test_art_dom`, `test_art_integration`, `test_mana_ui`, `test_dinosaurios_026` (+`_dom`), `test_characters_024`, `test_expedicion_029`, `test_decks_022` y la parte DOM de `test_animaciones_023`. **Ningún test puede empeorar respecto a tu línea base.**
4. **Servidor:** `python -m http.server 8765 --directory assets` (config `manarogue` en `.claude/launch.json`). Tras cada edición, recarga con una query nueva (`?v=N`) o fuerza `fetch(url, {cache:'reload'})`: el navegador cachea el JS y puedes acabar probando código viejo. El navegador integrado suele informar `prefers-reduced-motion` (perfil Ligero); para probar los perfiles Normal y Completo, sustituye temporalmente `matchMedia` o `UI.fxProfile` en la consola.
5. **Otras sesiones** editan a la vez los lotes de cartas (`engine-lote-NNN.js`, `revision-cartas-NNN.js`, `index.html`, `package.json`, `ns.js`, `AndroidManifest.xml` y a veces `ui-duel.js`). Vuelve a leer cada archivo justo antes de editarlo, haz cambios puntuales y nunca pegues una copia antigua entera. En la v0.2.62 un lote borró así la integración del HUD.

## B. Reglas innegociables

- **Offline total:** sin CDN, analítica ni red.
- **Guardados:** todo estado nuevo debe ser serializable y sobrevivir a `Duel.restore(JSON.parse(JSON.stringify(g.s)))`. No borres IDs ni alias. Las preferencias van en `localStorage` con prefijo `mana-rogue-` y un valor por defecto seguro.
- **Presentación ≠ reglas:** animación, sonido y previsiones solo leen el estado; las previsiones se calculan sobre un **clon**. Cambiar reglas, equilibrio o IA requiere el visto bueno de David y el estándar de auditoría de `AGENTS.md`.
- **No reintroduzcas la barra de vida. Conserva la carta grande**: se puede acortar y saltar, pero no se quita.
- **Módulos nuevos** enganchados con llamadas opcionales (`UI.x?.y()`). Si el módulo falta, el juego funciona como antes. Regístralos en `assets/index.html`: scripts después de `js/ui-anim-063.js` y CSS después de `css/pulido-063.css`.
- **Versión:** no la cambies (ver 1.3). Registra cada entrega en `CAMBIOS-mejoras-ui-sobre-v<versión actual>.md`.
- **Rendimiento:** anima solo `transform`/`opacity` (WAAPI o CSS) y agrupa lecturas y escrituras de layout. Respeta `FX_PROFILES`, `UI.tf()` y `prefers-reduced-motion`, con un máximo de 3 destellos por segundo.
- **Arte y audio nuevos:** originales o CC0, con el origen documentado en `docs/AUDIO.md` o `docs/ARTE-UI.md`.

## C. Errores que ya ocurrieron · no los repitas

1. **`UI.tf()` no recibe la duración: devuelve un factor** (1 normal, 1,5 pausada, 0,05 en pruebas `?fast=1`). La duración se escala con `ms * UI.tf()`. En los tests, simúlalo igual: `tf: () => factor`, nunca `(ms) => ms`.
2. **`#fx` tiene `pointer-events: none`.** Todo lo que deba recibir toques dentro de `#fx` necesita `pointer-events: auto` explícito solo mientras sea interactivo.
3. **No dupliques `case` en un `switch`:** solo se ejecuta el primero. Para sumar comportamiento, llama a tu función dentro del `case` existente.
4. **`UI.fxProfile()` devuelve un objeto** `{ name: 'Ligero'|'Normal'|'Completo', particles, departures, tokenPuffs, hold, rings, sparks, impactLimit }`.
5. **Audio:** usa siempre `UI.audio.output('sfx'|'ui')` o `UI.sfx.play()`. No crees otro `AudioContext`. Respeta `UI.sfx.on` y `UI.fast`.
6. **Elementos fuera de la pantalla actual:** crea los nodos dentro de `#duel` o del `main` de la pantalla, no en `document.body`, para que desaparezcan al cambiar de pantalla.
7. **Lo que no esté probado en el juego real no se da por hecho.** No escribas en los documentos funciones que no existen (ya pasó con el «fundido cruzado» de la música).

## D. Mapa del código

- **`assets/js/ui-duel.js`:**
  - `act(fn)` → `animate(fx, before, session)` → `pump()`.
  - Esperas de `pump()` con `later(ms)` (literales: 180, 220, 280, 320, 350, 380, 420, 500, 520, 550, 700).
  - `UI.wait()` en `banner` (310/240 × `hold`), `showcase` (480/640/240), `toBottom` (125/260, 175) y tras los hechizos (120).
  - Efectos: `showcase`, `toBottom`, `lunges` (combate, con `impactFx` → `spawnDamageVfx`), `leave` (shatter/explode/dissolve/blackhole), `floater`, `burst`, `shake`, `summonBoss`.
  - Render por reconciliación con claves `data-k="c<uid>"`; `captureMotion` mide todos los nodos `[data-k]` antes de cada jugada y `flyFrom` hace volar las cartas.
  - `controls()` calcula `D.hint` y el botón principal; `showPick()` abre las decisiones pendientes; `why(uid)` explica por qué no se puede jugar una carta.
- **Enganches actuales en `ui-duel.js`:**
  - 7 líneas con `UI.hud` (`mount`, `life`, `sync`, `fan`, `events`, `end`, `stop`);
  - 5 llamadas a `UI.anim063?.` (`spawnDamageVfx` en `impactFx`, `makeSkippable` en `showcase`, `observeBatch` en `animate`, `playEventFx` en los `case 'counter'` y `case 'trig'`);
  - `UI.audio?.renderMixerHTML` en `duelMenu`.
- **Motor:**
  - `g.s` (`players`, `phase`, `step`, `active`, `attackers`, `blocks`, `pending`, `stack`, `rush`, `winner`).
  - Eventos por `g.takeFx()`: `cast` (`land`/`rushLand`/`free`), `enter`, `die` (`cause`), `dmg`, `life`, `ctr`, `pump`, `trig`, `counter`, `transform`, `draw`, `discard`, `mill`, `exile`, `bounce`, `tap`, `untap`, `strikes`, `attack`, `blocks`, `turn`, `phase`, `pts`, `mana`, `reveal`, `tobottom`, `combatEnd`.
  - Funciones: `stats`, `kw`, `canAttack`, `canBlock`, `declareAttackers`, `declareBlockers`, `combatDamage`, `endCombat`, `manaInfo`, `canPlayRushLand`/`playRushLand`, `choose(k)`, `autoChoose()`.
- **Ventana de respuesta de la pila** (`engine-collection.js`, `runStack`): `this.ask(opp, 'Responder a X', …, { kind: 'col_counter_response', uid }, choices)`. Cada opción lleva `value: { kind: 'counter'|'spell'|'ability', uid, zone?, k? }`; la última es `{ label: 'Dejar resolver', value: null }`. Se elige con `g.choose(índice)`.
- **IA:** `assets/js/ai.js` (`next`, `apply`, `chooseAttack`, `chooseBlocks`, `trick`, `simulate`).
- **Expedición:**
  - `run.js`: `Run.create`, `duelConfig`, `foeInfo`, `enter`, `available`.
  - `ui-run.js`: `screen(html)`, `mapScreen`, `UI.actions.node`, `challengePicker`, `showFoe`, `rewardScreen`, `rouletteScreen`, `shopScreen`, `restScreen`, `eventScreen`, `runBar`.
- **Recursos de arte sin aprovechar:** `fx.halo_rare`, `fx.halo_mythic`, `fx.coins_burst`, `fx.prize_flash`, `fx.pack_shreds`, `map.path`, `ui.card_back`.

## E. Entregas

Cada punto lleva **Qué**, **Dónde** y **Aceptación**. Implementa en el orden indicado; dentro de una entrega, cada punto es un bloque pequeño que se prueba antes de pasar al siguiente.

---

### ENTREGA 1 · Cimientos, ritmo y entrada

**1.1 · Test de enganches** — `tests/test_enganches_ui.cjs`
- **Qué:** lee como texto `ui-duel.js` e `index.html` y comprueba:
  - las 7 líneas `UI.hud`, las 5 llamadas `UI.anim063?.` y `UI.audio?.renderMixerHTML`, más cada enganche que añadas en estas entregas (mantén la lista en el propio test);
  - que `index.html` carga `hud.css`, `pulido-063.css`, `ui-hud.js`, `ui-audio.js`, `ui-anim-063.js` y cada módulo nuevo después de `ui-duel.js`.
- **Dónde:** regístralo al final de `tools/validar.cjs` (con `require`), como los tests de lote.
- **Aceptación:** si se borra un enganche, `validar.cjs` falla con un mensaje que dice cuál falta.

**1.2 · Simulador de duelos** — `assets/js/ui-dev.js` (solo actúa con `?dev=1`)
- **Qué:** `MR.dev.drive(starterId, {profile, speed})` juega un Duelo libre completo por la interfaz real (`UI.duelAct` + `pump`), decidiendo el lado del jugador con `AI` (tierra Rush, `AI.next`/`apply`, `chooseAttack`, `chooseBlocks`, `autoChoose`, descarte).
  - Detecta atascos: la misma firma de estado durante 10 s.
  - Devuelve: ganador, turnos, duración, % de tiempo con `D.busy`, turno IA medio y máximo, nodos que quedan en `#fx`, y errores (`error`, `unhandledrejection`, `console.error`, `D.lastSyncErr`, `D.lastErr`).
  - `MR.dev.batch(ids)` ejecuta varios en serie y guarda el último informe en `MR.dev.report`.
- **Aceptación:** 22 personajes de `MR.STARTERS` sin errores ni atascos en el perfil Normal. La línea base queda escrita en el `CAMBIOS`.

**1.3 · Motor de presentación** — `assets/js/ui-present.js`
- **Qué:**
  - `UI.present.wait(ms)` sustituye a todos los `UI.wait` de `ui-duel.js` listados en D: es saltable, respeta `UI.tf()` y se resuelve antes si el jugador salta. `makeSkippable` de la carta grande se integra aquí (que no queden dos sistemas).
  - **Tocar** el tablero (fuera de botones y cartas jugables) durante `D.busy` salta la espera actual y lleva a su final las animaciones activas de `#fx` (`getAnimations()` → `finish()`).
  - **Mantener pulsado** más de 250 ms acelera ×3: aplica un multiplicador a `UI.tf()` y `playbackRate` a las animaciones activas, y lo quita al soltar.
  - Nuevo ajuste **«Ritmo del rival»** (Pausado / Normal / Ágil, por defecto Ágil) en el menú de pausa, guardado como `mana-rogue-pace`.
- **Aceptación:** con la misma semilla, el estado final `g.s` es idéntico saltando, acelerando o sin tocar nada (pruébalo con 3 semillas).

**1.4 · Tabla de ritmo e IA ágil** (`ui-duel.js` → `PACE`)
- **Qué:**
  - Sustituye los literales de `later()` en `pump()` por una tabla `PACE` con nombre por paso (begin, end, discard, aiAttack, aiBlocks, blockWindow, noBlockers, trick, damage, secondStrike, aiPlay, aiOther, aiEnd, autoPass, aiPending), escalada por el ajuste de 1.3.
  - En Ágil, las acciones triviales de la IA (tierra, maná, fin de turno sin nada en juego) esperan 120–180 ms.
  - La carta grande de la IA dura 380 ms en Ágil (tierras 200 ms) y la propia 300 ms.
  - Mantén el watchdog y `recoverAI`, y añade un test que provoque un fallo de la IA y compruebe que el duelo continúa.
- **Aceptación (simulador, perfil Normal, ≥ 10 duelos):** turno IA ≤ 2,5 s de media en Ágil; % de tiempo bloqueado ≤ 45 % (hoy 65–70 %).

**1.5 · Toques en cola y respuesta inmediata**
- **Qué:**
  - Si `D.busy`, guarda el primer toque sobre una carta de la mano, un permanente propio o el botón principal (máximo 1) y ejecútalo al terminar `animate` si sigue siendo legal. Si deja de serlo, descártalo con un aviso breve.
  - Clase `pressed` en `pointerdown` (≤ 16 ms) en todo lo tocable.
- **Aceptación:** p95 de input→paint ≤ 100 ms en `MR.perf`; ningún toque perdido en una prueba con toques durante las animaciones.

**1.6 · Motivo en la carta**
- **Qué:** tocar una carta no jugable ya no abre el detalle. Muestra una burbuja sobre la carta con `why(uid)`, la sacude (clase `nope`) y suena `nope`. La pulsación larga sigue abriendo el detalle.
- **Aceptación:** test DOM que lo comprueba.

**1.7 · Confirmaciones ante errores caros**
- **Qué:**
  - «Pasar sin atacar» cuando la previsión del HUD marca LETAL para el rival.
  - «Terminar el turno» con maná libre y jugadas posibles (`humanHasPlay`).
  - Cada aviso tiene «No volver a preguntar» (`mana-rogue-confirm-*`).
- **Aceptación:** no salta en los pases automáticos de `pump()`, solo en acciones del jugador.

**1.8 · Mano: ordenar y vista rápida**
- **Qué:**
  - Botón discreto para ordenar por coste o por tipo, solo visual (no toca `g.s`), guardado en `localStorage`.
  - Deslizar el dedo por la mano muestra la carta ampliada sobre la mano (sin modal) y la suelta al levantarlo.
- **Aceptación:** los umbrales no chocan con la pulsación larga del detalle (430 ms, 12 px en `ui-core.js`); documéntalos.

**1.9 · Rendimiento de `captureMotion`**
- **Qué:** mide solo los nodos que pueden moverse (los de las zonas afectadas por los eventos) y agrupa las lecturas antes de cualquier escritura.
- **Aceptación:** con `MR.perf`, render p95 ≤ 8 ms y geometría (nodos medidos) −40 % frente a la línea base.

**Pruebas de la entrega 1:**
- `tests/test_ritmo_e1_dom.cjs`: determinismo al saltar y acelerar, cola de toques, burbuja de motivo, confirmaciones y `PACE`.
- Más el test de enganches y 22 duelos con el simulador.

---

### ENTREGA 2 · Leer la partida

**2.1 · Ventana de respuesta de la pila** — `assets/js/ui-stack.js`
- **Qué:**
  - Sustituye `#stack-pill-063` por `#stack-rail` dentro de `#duel`: miniaturas de `s.stack` (borde dorado para lo tuyo, rojo para el rival), flechas a sus objetivos y toque para abrir `UI.detail`.
  - Cuando `s.pending.action.kind === 'col_counter_response'` y `pending.pl === 0`, `showPick()` **no abre el modal genérico**. En su lugar:
    - barra «Responder a *X*» con las cartas y habilidades válidas resaltadas en la mano y en el campo (según `pending.choices[i].value`);
    - botón «Dejar resolver».
  - Al tocar una opción, `act(() => g.choose(índice))`.
  - Al resolverse un objeto, su miniatura cae hacia el efecto, o se rompe si fue contrarrestado (evento `counter`).
- **Aceptación:** test DOM que elige el índice correcto para `counter`, `spell` y `ability`, y el de «Dejar resolver».

**2.2 · Información pública del rival**
- **Qué:**
  - Junto a su HUD: tierras sin girar (número y colores con `UI.pip`) y el aviso «puede responder» si tiene maná abierto y cartas en mano. Nunca se muestran cartas ocultas.
  - Intención breve antes de atacar («⚔ Prepara un ataque») integrada con el bocadillo «pensando» del HUD.
- **Aceptación:** sin filtraciones de información oculta (test).

**2.3 · Previsión exacta de combate** — `assets/js/ui-combat-preview.js`
- **Qué:** `preview(g, {attackers, blocks})`:
  - clona con `Duel.restore(JSON.parse(JSON.stringify(g.s)))` y aplica la declaración pendiente;
  - si atacas, muestra dos escenarios: «si no bloquea» y «bloqueo probable» (`AI.chooseBlocks` sobre el clon);
  - ejecuta `combatDamage()` hasta `endCombat()` y descarta los eventos del clon.
  - Pinta ☠ (muere), ✓ (sobrevive) o el daño sobre cada criatura.
  - **Sustituye la estimación** de `incoming()` en `ui-hud.js` por este resultado; mantén la estimación como respaldo si el clon falla o tarda más de 15 ms.
  - Recalcula con 80 ms de retardo. Comprueba que el clon no toca estado global (`MR.*`, generador aleatorio); si hay azar, la previsión dice «aprox.».
- **Aceptación:** coincide al 100 % con el combate real en ≥ 12 escenarios fijos: primer golpe, doble golpe, arrollar, toque mortal, indestructible, vínculo vital, bloqueo múltiple, criaturas con contadores y auras.

**2.4 · Flecha de objetivos y arrastrar** — `assets/js/ui-drag.js`
- **Qué** (Pointer Events, umbral de 10 px, el flujo por toques sigue igual):
  - mano → arrastrar hacia arriba = jugar (si pide objetivo, continúa con la flecha);
  - criatura propia → al avatar rival = atacante;
  - bloqueadora → sobre un atacante = bloqueo;
  - al elegir objetivo, flecha curva SVG desde la carta hasta el dedo, con los objetivos válidos resaltados y el resto atenuado; soltar fuera cancela.
- **Aceptación:** cada gesto genera exactamente las mismas llamadas al motor que su equivalente por toques (test).

**Pruebas de la entrega 2:** `tests/test_lectura_e2.cjs` (previsiones frente a combate real) y `tests/test_lectura_e2_dom.cjs` (pila, rival, arrastres). 22 duelos con el simulador.

---

### ENTREGA 3 · Animaciones con peso

**3.1 · Bus de presentación** — `assets/js/ui-fx-bus.js`
- **Qué:** una tabla `tipo de evento → { anim, sfx, vibración, duración, saltable }` como única fuente para `animate()`, `ui-anim-063.js` y `ui-audio.js`. Migra los sonidos sueltos de `animate()` a la tabla.
- **Aceptación:** todo efecto visual nuevo tiene sonido y vibración (o un «ninguno» explícito); la vibración se unifica en `UI.buzz` con intensidades por evento.

**3.2 · Impacto en combate** (`lunges`)
- **Qué:**
  - anticipación (retroceso del 8 %);
  - **hit-stop** de 60–90 ms en el contacto;
  - sacudida y tamaño del número proporcionales al daño;
  - polvo al arrancar;
  - arrollar: chispas del exceso hacia el jugador;
  - toque mortal: calavera breve;
  - vínculo vital: corazones al avatar propio.
- **Aceptación:** cada efecto se puede desactivar por perfil y se puede saltar con 1.3.

**3.3 · Golpe final**
- **Qué:** si los eventos producen ganador, el último impacto va a 0,35× con viñeta y zoom suave (≤ 900 ms, saltable) antes de la pantalla de fin.

**3.4 · Orbes de maná**
- **Qué:**
  - En `act()`, guarda los uid de las fuentes sin girar antes de `fn()`.
  - Si hay `cast`, por cada fuente recién girada un orbe del color pagado vuela hasta la carta grande (desde `#mana-float` si era maná flotante).
  - Máximo 8 orbes; en Ligero, solo un destello en la tierra.

**3.5 · Robo con giro**
- **Qué:** la carta sale de la biblioteca boca abajo (`UI.backHTML`) y gira a su cara a mitad del vuelo hacia su sitio en el abanico. Con varias, escalonadas 60 ms.

**3.6 · Contadores y fichas**
- **Qué:**
  - `ctr`: orbes +1/+1 o −1/−1 que vuelan desde la fuente, si se conoce, hasta la carta.
  - `enter` de fichas: se materializan desde la fuente que las creó.
  - `pump`: aura breve del color.

**Pruebas de la entrega 3:**
- `tests/test_animacion_e3_dom.cjs`: el bus cubre todos los tipos de evento, `#fx` queda vacío al terminar y el estado `g.s` no cambia.
- Simulador: p95 de frames ≤ 20 ms en combate (perfil Normal).

---

### ENTREGA 4 · Expedición viva y música

**4.1 · Viaje por el mapa**
- **Qué:** en `UI.actions.node`, antes de entrar, el marcador `map.player` recorre en 350–500 ms la curva SVG del mapa (`getPointAtLength`) hasta el nodo. El camino se ilumina y la niebla se disipa en los nodos que pasan a estar disponibles. Se salta con un toque.

**4.2 · Pantalla VS**
- **Qué:** retratos enfrentados, nombre, nivel, vidas, tamaño de mazo y reliquias del rival (de `Run.foeInfo`). Dura ≤ 900 ms y se salta. Se integra con `showFoe`.

**4.3 · Transiciones**
- **Qué:** `screen(html)` hace un fundido de ≤ 250 ms entre pantallas, con elemento compartido cuando tenga sentido (el nodo del mapa crece hasta la pantalla VS).

**4.4 · Recompensas con anticipación**
- **Qué:**
  - cartas boca abajo que se giran una a una, o todas con un toque, con halo por rareza (`fx.halo_rare`, `fx.halo_mythic`);
  - monedas (`fx.coins_burst`) que cuentan hasta el oro de la barra;
  - ruleta con desaceleración y destello del premio (`fx.prize_flash`).

**4.5 · Barra de expedición viva**
- **Qué:** oro, alientos, tamaño del mazo y reliquias animan sus cambios. Perder un aliento tiene su propia animación.

**4.6 · Música**
- **Qué:**
  - Llama a `UI.audio.setScene()` desde cada pantalla (menú, mapa por acto, duelo, élite, jefe, tienda/descanso).
  - Implementa un **fundido cruzado real** de 1–2 s y fanfarrias de victoria y derrota.
  - En duelo, capa de tensión con el mismo tempo que la base, que entra en combate o con vida ≤ 5.
  - Activa la fila «Música» del mezclador cuando haya pistas.
  - Nunca suena antes del primer toque del usuario.
- **Pistas:** usa los prompts del anexo de `docs/PROMPT-AGENTE-MEJORAS-v0.2.63.md` (12 pistas). Formato `.ogg` en `assets/audio/music/`, ≤ 12 MB en total. Documenta cada pista (origen, licencia, BPM, tonalidad, puntos de bucle) en `docs/AUDIO.md`.
- **Si no puedes generar audio:** deja el sistema listo y probado con una pista de prueba silenciosa y pide las pistas a David.

**Pruebas de la entrega 4:** `tests/test_expedicion_e4_dom.cjs`.
- Las transiciones no cambian `App.run`, todo se puede saltar, y guardar y reanudar en mitad de una transición funciona.
- `setScene` hace el fundido y respeta el mezclador y «silenciado».

---

### ENTREGA 5 · Profundidad y cierre

**5.1 · Propuestas para David** (una página por propuesta con el impacto en el equilibrio; **no implementes sin su visto bueno**):
- **Ascensión:** niveles 1–10 que se desbloquean al ganar, con modificadores acumulables, guardados con migración segura.
- **Desafío diario offline:** semilla derivada de la fecha, personaje y modificadores fijos, y registro en el Salón de la fama.
- **Combos de puntos:** medidor visible cuando se encadenan `pts` en un turno, sin tocar la economía.
- **Logros locales** (~20), con aviso y página propia.
- **Tutorial interactivo** del primer duelo, con `#hud-hint` y resaltados paso a paso; repetible desde «Cómo se juega».
- **IA por niveles** (Aprendiz / Normal / Maestro); Maestro evalúa ataques y bloqueos con el simulador de combate 2.3.
- **Duelo libre:** evitar los finales por biblioteca agotada hacia el turno 15 (20 hechizos en formato Rush).
- **Migración** de los Duelos libres guardados antes de que tuvieran mazo de tierras.
- **`Run.useClassicDeck`** (solo pruebas): hoy arma 20 hechizos sin tierras.

**5.2 · Sanear tests antiguos** (con visto bueno de David). Para cada test que ya fallaba en la línea base, decide con él si se actualiza al contenido actual o se retira, y deja la suite en verde.

**5.3 · Pasada final**
- Revisa todo en los perfiles Ligero, Normal y Completo, con movimiento reducido, en 375×812 y en escritorio.
- Consolida el CSS nuevo (sin `!important` salvo para vencer capas antiguas, y documentado).
- Simulador con 30 duelos: 0 errores, 0 atascos, 0 nodos huérfanos.

**5.4 · Android:** si hay dispositivo o AVD (`AGENTS.md` §6), instala el APK firmado y prueba ritmo, gestos, sonido y vibración. Si no, déjalo como verificación móvil pendiente.

## F. Cierre de cada entrega

1. `node tools/validar.cjs --fichas-estrictas` con código 0 (incluye el test de enganches).
2. Tests frente a tu línea base: ninguno empeora.
3. Simulador con los 22 personajes, más las métricas de la entrega.
4. Smoke test de `AGENTS.md` §6 (0 errores de consola JS); si no hay MCP, indícalo.
5. Sección de la entrega en `CAMBIOS-mejoras-ui-sobre-v<versión actual>.md`, con métricas antes/después, archivos nuevos y modificados, enganches añadidos y lo que quede pendiente.
6. Informe a David: qué cambió por punto, números, capturas en móvil, decisiones pendientes y lo que no pudiste verificar.
