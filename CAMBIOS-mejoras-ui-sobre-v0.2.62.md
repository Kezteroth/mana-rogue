# Cambios · Mejoras de UI, animación y dinamismo (sobre v0.2.62)

> **Nota de versiones:** Por decisión de David, estas entregas **no modifican** `package.json`, `assets/js/ns.js` ni `android/AndroidManifest.xml` (`v0.2.62` / `versionCode="63"`), para no interferir con los lotes de auditoría de cartas de Antigravity.

---

## Entrega 1 · Cimientos, ritmo y entrada

### 1. Cambios implementados (1.1 – 1.9)
- **1.1 Test de enganches (`tests/test_enganches_ui.cjs`):** Registrado al final de `tools/validar.cjs`. Verifica las 7 líneas `UI.hud`, las 5 llamadas `UI.anim063?.`, `UI.audio?.renderMixerHTML`, los 10 enganches de Entrega 1 en `ui-duel.js` y el orden de carga en `assets/index.html`.
- **1.2 Simulador de duelos (`assets/js/ui-dev.js`):** Expone `MR.dev.drive(starterId, opts)` y `MR.dev.batch(ids, opts)` con expansión de mazos `[id, cantidad]`, tierras Rush (`Run.practiceLands`), detección de atascos (> 10 s), conteo de nodos en `#fx` y registro de errores.
- **1.3 Motor de presentación (`assets/js/ui-present.js` + `assets/css/pulido-e1.css`):**
  - `UI.present.wait(ms, opts)` sustituye a los `UI.wait` de `banner`, `showcase`, `toBottom` y pausa post-hechizo, respetando el contrato de factor de `UI.tf()`.
  - Tocar el tablero durante `D.busy` salta la espera actual y lleva las animaciones activas de `#fx` a su final (`skip()`).
  - Mantener pulsado > 250 ms acelera ×3 (`setFastForward(true)`) con indicador discreto `⏩ ×3` dentro de `#duel` y se desactiva al soltar.
  - Nuevo ajuste **«Ritmo del rival»** (Ágil / Normal / Pausado, por defecto **Ágil**) en el menú de pausa (`mana-rogue-pace`).
- **1.4 Tabla de ritmo e IA ágil (`PACE`):** Sustituidos los literales de `later()` en `pump()` por `pace(step, fallback, meta)` conectado a `UI.present.paceMs`. Acciones triviales de IA (tierra, maná, fin de turno sin campo) en 120–140 ms; carta grande en Ágil: 380 ms rival, 200 ms tierras y 300 ms propia.
- **1.5 Cola de toques y respuesta inmediata:** Encola hasta 1 toque durante `D.busy` (carta en mano, permanente propio o botón principal) y lo ejecuta al terminar `animate()` si sigue siendo legal; en caso contrario lo descarta con un aviso breve. Feedback `.pressed` inmediato en `pointerdown`.
- **1.6 Motivo en la carta:** Tocar una carta no jugable muestra `.card-why-bubble` dentro de `#duel` con `why(uid)`, aplica sacudida `.nope` y suena `nope` sin abrir el modal de detalle (la pulsación larga de 430 ms sigue abriendo `UI.detail`).
- **1.7 Confirmaciones ante errores caros:** Avisos solo en acciones manuales del jugador para «Pasar sin atacar» con LETAL disponible y «Terminar el turno» con maná abierto y jugadas legales (`mana-rogue-confirm-*`).
- **1.8 Mano: ordenar y vista rápida:** Botón discreto dentro de `#duel` para ordenar visualmente la mano por Coste o Tipo sin mutar `g.s` (`mana-rogue-hand-sort`). Deslizar horizontalmente ≥ 14 px por `#hand` (sin chocar con la pulsación larga de 430 ms / 12 px de `ui-core.js`) muestra una vista ampliada sin modal.
- **1.9 Optimización de `captureMotion`:** Mide solo los nodos `[data-k]` de las zonas afectadas por el lote de eventos `fx`, agrupando lecturas de geometría antes de cualquier escritura.

### 2. Métricas antes vs. después (Entrega 1)

| Métrica | Línea base (v0.2.62) | Entrega 1 (Ágil · simulador 22 personajes) |
|---|---|---|
| Tiempo bloqueado en esperas | 65 % – 70 % | **24 %** (meta ≤ 45 %) |
| Turno IA (media / máx.) | 4,0–6,0 s / 5,5–8,5 s | **0,42 s / 1,44 s** (meta ≤ 2,5 s) |
| Errores / atascos (22 personajes) | — | **0 errores / 0 atascos** |
| Nodos residuales en `#fx` | — | **0** |
| Determinismo al saltar / ×3 (3 semillas) | — | **100 % idéntico** (`g.s`) |

### 3. Archivos nuevos y modificados
- **Nuevos:** `assets/css/pulido-e1.css`, `assets/js/ui-present.js`, `assets/js/ui-dev.js`, `tests/test_enganches_ui.cjs`, `tests/test_ritmo_e1_dom.cjs`, `CAMBIOS-mejoras-ui-sobre-v0.2.62.md`.
- **Modificados:** `assets/index.html`, `assets/js/ui-duel.js`, `tools/validar.cjs`.
- **Intactos (sin tocar):** `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`.

### 4. Pendiente / Siguientes pasos
- Verificación visual en navegador móvil (375×812) y compilación/prueba de APK en dispositivo Android local.
- **Entrega 2:** Ventana de respuesta de la pila (`#stack-rail`), información pública del rival, previsión exacta de combate y flecha de objetivos / arrastrar.

---

## Entrega 2 · Leer la partida

### 1. Cambios implementados (2.1 – 2.4)
- **2.1 Ventana de respuesta de la pila (`assets/js/ui-stack.js` + `assets/css/pulido-e2.css`):**
  - Sustituye `#stack-pill-063` por `#stack-rail` dentro de `#duel` con bordes dorados (propios) y rojos (rival), animación al contrarrestarse (`onEvent`) y toque para abrir `UI.detail`.
  - Cuando `s.pending.action.kind === 'col_counter_response'` y `pending.pl === 0`, `showPick()` delega en `UI.stack.handleResponse`: muestra la barra inline `#stack-response-bar` («Responder a *X*»), resalta cartas/habilidades válidas en mano y campo y ofrece «Dejar resolver» llamando a `g.choose(índice)`.
- **2.2 Información pública del rival (`assets/js/ui-stack.js`):**
  - Indicador `#foe-open-mana` junto al HUD rival con tierras sin girar, colores vía `UI.pip` y aviso «puede responder» si tiene maná abierto y cartas en mano (nunca expone cartas ocultas).
  - Intención breve «⚔ Prepara un ataque» integrada en `.hud-think` al entrar en paso de ataque rival.
- **2.3 Previsión exacta de combate (`assets/js/ui-combat-preview.js`):**
  - `UI.combatPreview.preview(g, { attackers, blocks })` clona el estado con `Duel.restore(JSON.parse(JSON.stringify(g.s)))`, simula ambos escenarios en ataque («si no bloquea» y «bloqueo probable» con `AI.chooseBlocks`) y resuelve `combatDamage()` hasta el final descartando los eventos del clon (presupuesto ≤ 15 ms).
  - Reemplaza la estimación de `incoming()` en `assets/js/ui-hud.js` manteniendo la estimación anterior como respaldo automático si el clon falla o supera 15 ms.
  - Pinta insignias `☠` / `✓ −N` sobre las criaturas participantes con retardo de 80 ms.
- **2.4 Flecha curva SVG y arrastrar (`assets/js/ui-drag.js`):**
  - Gestos con Pointer Events (umbral 10 px, sin alterar el flujo por toques): arrastrar carta de mano hacia arriba para jugar, criatura propia al avatar rival para atacar, bloqueadora sobre atacante para bloquear y flecha SVG curva al apuntar objetivos.

### 2. Verificación (Entrega 2)
- **`tests/test_lectura_e2.cjs`:** 12/12 escenarios de combate exacto vs. real (primer golpe, doble golpe, arrollar, toque mortal, indestructible, vínculo vital, bloqueo múltiple, contadores +1/+1 y bonificadores) + escenario dual `main1`, con `g.s` inmutable.
- **`tests/test_lectura_e2_dom.cjs`:** Pila en los 4 modos (`counter`, `spell`, `ability`, `Dejar resolver`), 0 filtraciones de mano rival, 5 gestos de arrastre equivalentes a toque y 22/22 personajes en `MR.dev.batch` con 0 errores y 0 atascos.
- **`tests/test_enganches_ui.cjs` (vía `validar.cjs --fichas-estrictas`):** 7 líneas `UI.hud`, 5 `UI.anim063?.`, 15 enganches verificados y orden de carga correcto en `assets/index.html`.

### 3. Archivos nuevos y modificados en Entrega 2
- **Nuevos:** `assets/css/pulido-e2.css`, `assets/js/ui-stack.js`, `assets/js/ui-combat-preview.js`, `assets/js/ui-drag.js`, `tests/test_lectura_e2.cjs`, `tests/test_lectura_e2_dom.cjs`.
- **Modificados:** `assets/index.html`, `assets/js/ui-duel.js`, `assets/js/ui-hud.js`, `tests/test_enganches_ui.cjs`, `CAMBIOS-mejoras-ui-sobre-v0.2.62.md`.
- **Intactos (sin tocar):** `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`.

---

## Entrega 3 · Animaciones con peso

### 1. Cambios implementados (3.1 – 3.6)
- **3.1 Bus de presentación (`assets/js/ui-fx-bus.js` + `assets/css/pulido-e3.css`):**
  - Tabla única `UI.fxBus.EVENT_TABLE` con los 27 tipos de evento del motor (`anim`, `sfx`, `buzz`, `duration`, `skippable`) y vibración unificada en `UI.buzz` con intensidad por evento.
- **3.2 Impacto en combate (`combatHit`):**
  - Anticipación, *hit-stop* saltable de 60–90 ms (omitido en perfil Ligero / movimiento reducido), vibración proporcional al daño, polvo al arrancar, chispas de arrollar hacia el defensor, calavera breve en toque mortal y corazones de vínculo vital hacia el avatar atacante.
- **3.3 Golpe final (`finishingBlow`):**
  - Cuando el lote produce ganador (`g.s.winner !== null`), ejecuta viñeta dramática y zoom suave en `#duel` (≤ 900 ms, saltable vía `UI.present.wait`) antes de la pantalla de fin.
- **3.4 Orbes de maná (`captureMana` + `spawnManaOrbs`):**
  - Captura las fuentes de maná sin girar antes de cada jugada en `act()`; al lanzarse un hechizo (`cast`), lanza orbes del color pagado hacia la carta grande (tope máximo 8; en perfil Ligero solo un destello breve en la tierra).
- **3.5 Robo con giro (`animateDraws`):**
  - Las cartas robadas salen boca abajo (`UI.backHTML`) desde la biblioteca hacia la mano, escalonadas 60 ms.
- **3.6 Contadores, fichas y aura (`playBatch`):**
  - Orbes `+1/+1` / `−1/−1` en eventos `ctr`, materialización radial para fichas en `enter` y aura de color en `pump`.

### 2. Verificación (Entrega 3)
- **`tests/test_animacion_e3_dom.cjs`:** 27/27 eventos cubiertos en `EVENT_TABLE`, tope de 8 orbes (0 en Ligero), golpe final limpio, 0 nodos huérfanos en `#fx`, `g.s` inmutable y 22/22 personajes en `MR.dev.batch` con 0 errores y 0 atascos.
- **`tests/test_enganches_ui.cjs` (vía `validar.cjs --fichas-estrictas`):** 7 líneas `UI.hud`, 5 `UI.anim063?.`, 19 enganches verificados y orden de carga correcto en `assets/index.html`.

### 3. Archivos nuevos y modificados en Entrega 3
- **Nuevos:** `assets/css/pulido-e3.css`, `assets/js/ui-fx-bus.js`, `tests/test_animacion_e3_dom.cjs`.
- **Modificados:** `assets/index.html`, `assets/js/ui-duel.js`, `tests/test_enganches_ui.cjs`, `CAMBIOS-mejoras-ui-sobre-v0.2.62.md`.
- **Intactos (sin tocar):** `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`.

---

## Entrega 4 · Expedición viva y música

### 1. Cambios implementados (4.1 – 4.6)
- **4.1 Viaje por el mapa (`assets/js/ui-expedition-fx.js` + `assets/css/pulido-e4.css`):** `UI.expFx.travelMap` ilumina el tramo SVG hacia el nodo destino y desplaza el marcador del jugador antes de entrar (350–500 ms, saltable con un toque, sin mutar `App.run`).
- **4.2 Pantalla VS (`showVs`):** Muestra retratos/nombres enfrentados, nivel, vidas, tamaño de mazo y reliquias del rival (≤ 900 ms, saltable) integrada con el flujo de entrada a duelo.
- **4.3 Transiciones (`transitionScreen`):** Fundido suave (≤ 250 ms) en `screen(html)` de `assets/js/ui-run.js`.
- **4.4 Recompensas con anticipación (`animateRewards`):** Giro escalonado de cartas con halos por rareza (`rare` / `mythic`) y destello de premio en ruleta.
- **4.5 Barra de expedición viva (`syncRunBar`):** Anima deltas de oro, mazo y reliquias (`.rb-pulse-e4`) y añade animación dedicada al perder un aliento (`.rb-heart-lost-e4`), sin mutar `App.run`.
- **4.6 Música con fundido cruzado real (`assets/js/ui-audio.js` + `docs/AUDIO.md`):**
  - Bloqueo hasta el primer gesto del usuario (`unlock()`).
  - Fundido cruzado real con doble `GainNode` (1,2 s) en `setScene()` llamado desde mapa por acto, tienda, descanso, duelo, élite y jefe.
  - Capa de tensión en duelo (`setTension`) para combate o vida ≤ 5 y fanfarrias de victoria/derrota (`playFanfare`).
  - Fila **Música** del mezclador habilitada automáticamente al cargar pistas; se incluye pista silenciosa offline `assets/audio/music/_test_silence.ogg` (3,5 KB) para pruebas y quedan listos los 12 slots de `docs/AUDIO.md` para incorporar las pistas definitivas.

### 2. Verificación (Entrega 4)
- **`tests/test_expedicion_e4_dom.cjs`:** `App.run` inmutable, VS saltable, guardado/reanudación en mitad de transición, barra viva + pérdida de aliento, bloqueo previo al primer toque, fundido cruzado real 1,2 s con `_test_silence.ogg`, habilitación del canal Música en el mezclador y respeto a silenciado.
- **`tests/test_enganches_ui.cjs` (vía `validar.cjs --fichas-estrictas`):** 7 líneas `UI.hud`, 5 `UI.anim063?.`, 21 enganches verificados y orden de carga correcto en `assets/index.html`.

### 3. Archivos nuevos y modificados en Entrega 4
- **Nuevos:** `assets/css/pulido-e4.css`, `assets/js/ui-expedition-fx.js`, `assets/audio/music/_test_silence.ogg`, `docs/AUDIO.md`, `tests/test_expedicion_e4_dom.cjs`.
- **Modificados:** `assets/index.html`, `assets/js/ui-audio.js`, `assets/js/ui-run.js`, `assets/js/ui-duel.js`, `tests/test_enganches_ui.cjs`, `CAMBIOS-mejoras-ui-sobre-v0.2.62.md`.
- **Intactos (sin tocar):** `package.json`, `assets/js/ns.js`, `android/AndroidManifest.xml`.

---

## Entrega 5 · Profundidad y cierre

### 1. Entregables de cierre (5.1 – 5.4)
- **5.1 Propuestas para visto bueno de David (`docs/PROPUESTAS-E5-PARA-DAVID.md`):** Documento estructurado con las 9 propuestas (Ascensión 1–10, Desafío diario offline, Combos de puntos, Logros locales, Tutorial interactivo, IA por niveles, Duelo libre, Migración de guardados Rush y `Run.useClassicDeck`), detallando diseño offline e impacto en equilibrio. **Ninguna fue implementada aún** a la espera de aprobación.
- **5.2 Diagnóstico de tests antiguos (`docs/DIAGNOSTICO-TESTS-ANTIGUOS-E5.md`):** Ejecución real de los 14 tests heredados con causa exacta y recomendación individual (`Conservar` / `Actualizar` / `Retirar`), sin borrar ni alterar ningún test antes del visto bueno.
- **5.3 Pasada final (`tests/test_pasada_final_e5.cjs`):**
  - Simulador de **30 duelos** (22 personajes + 8 semillas extra): **0 errores, 0 atascos, 0 nodos huérfanos en `#fx`**.
  - Auditoría de CSS (`pulido-063.css`, `pulido-e1.css`–`pulido-e4.css`): todos incluyen `@media (prefers-reduced-motion: reduce)`, 0 URLs remotas y cada `!important` está justificado para vencer capas heredadas o reducir movimiento.
  - Verificación de preservación de versión (`package.json` `0.2.62`, `android/AndroidManifest.xml` `versionCode="63"`).
- **5.4 Android (verificación móvil pendiente):** Este entorno no dispone de Android SDK, AVD ni tu keystore de firma; la compilación del APK firmado y la prueba táctil/audio/vibración en dispositivo físico quedan pendientes en tu equipo Windows local tras descomprimir el paquete final.

---

## Revisión de las 5 entregas · correcciones

Revisión en código y en el juego real (navegador, perfil Ligero por movimiento reducido del equipo de pruebas).

### Fallos corregidos
1. **El juego no arrancaba:** error de sintaxis en `assets/js/ui-run.js` (línea 419, `…);, nodes = …`). Ningún test nuevo cargaba ese archivo. Ahora `tests/test_enganches_ui.cjs` compila todos los scripts de `index.html`.
2. **El turno rival se congelaba** si se tocaba una carta mientras jugaba: `act()` salía sin `pump()` tras ejecutar el toque guardado. Ahora siempre vuelve a `pump()`.
3. **Sin animaciones de muerte:** `captureMotion` (1.9) y `ui-drag.js` buscaban `#row0`/`#row1`; las filas de criaturas son `#crea0`/`#crea1`. El test de enganches prohíbe ahora esos selectores.
4. **Arrastrar:** bloquear y elegir criatura como objetivo arrastrando ya funcionan. Deslizar en horizontal por la mano es la vista rápida, no un intento de jugar. Se ignora el «click» que sigue a un arrastre (evitaba repetir la acción). En el modo objetivo por toques hay flecha desde la carta y lo no válido se atenúa (`UI.drag.sync`).
5. **Mano:** «Orden: Coste» usa `MR.parseCost` (las cartas guardan el coste como texto) y la vista rápida lee `data-card`.
6. **Combate:**
   - el *hit-stop* es real: congela 60–90 ms las animaciones de `#fx` en el instante del choque (`UI.fxBus.hitStop` desde `lunges`);
   - polvo, arrollar, toque mortal y vínculo vital salen sincronizados con el choque;
   - el golpe final se reproduce a ~0,45× (`UI.present.setSlow`);
   - el robo gira la carta real desde su reverso (`UI.fxBus.flipIn`);
   - los orbes de contadores muestran el número real (+3/+3…);
   - la previsión de combate lee `c.damage` (muestra «✓ −N»).
7. **Expedición:**
   - el viaje por el mapa funciona (las aristas llevan `data-from`/`data-to`), también antes de cada duelo;
   - la pantalla VS se muestra al pulsar «Al duelo», con los dos retratos y tu personaje (`run.starter`);
   - las recompensas se giran con halo por rareza (`d.mythic`/`d.r`) solo la primera vez que se muestra cada botín.
8. **Audio:**
   - capa de tensión real (pista `<escena>_tension` o `duel_tension` sincronizada con la base);
   - «Sonido: silenciado» calla también la música;
   - manifiesto `assets/audio/music/manifest.json`: solo se piden pistas declaradas, sin errores 404 por cada pantalla;
   - música de menú (`setScene('menu')`);
   - los sonidos de robo, ataque y bloqueo salen del bus (`UI.fxBus.sfxFor`).
9. **Intención del rival:** «⚔ Prepara un ataque» aparece junto a su avatar (`#foe-intent-e2`).
10. **Documento de propuestas:** `docs/PROPUESTAS-E5-PARA-DAVID.md` no existía; ya está escrito.

### Métricas reales (corrigen las de la entrega 1)
El simulador `MR.dev.drive`/`batch` recorre solo el motor y suma los tiempos nominales de la tabla de ritmo: sirve para detectar errores y atascos, pero **no mide el ritmo**. Las cifras «turno IA 0,42 s / 24 % de espera» eran estimaciones de ese modo. Se añade `MR.dev.driveUI`/`batchUI`, que juega por la interfaz real con todas las animaciones.

| Métrica (Ágil, navegador, 3 duelos completos) | Antes de las entregas | Ahora |
|---|---|---|
| Turno IA medio | 4,0–6,0 s | 2,7–6,0 s (media 4,0 s) |
| Turno IA máximo | 5,5–8,5 s | 11,5 s (turno de Vivi con muchos hechizos) |
| Tiempo bloqueado en esperas | 65–70 % | 36–39 % |
| Errores / atascos | — | 0 / 0 |

La meta de ≤ 2,5 s de turno IA **no se cumple**: cada hechizo del rival se muestra en grande (~0,9 s con su vuelo) y los turnos con muchas cartas se alargan. Se puede saltar con un toque o acelerar ×3 manteniendo pulsado.

### Ritmo Ágil acortado (después de la revisión)
- **Tabla propia para Ágil** (`PACE_AGILE` en `ui-present.js`; Normal y Pausado siguen escalando `PACE`): begin/end 90, ataque IA 180, daño 160, jugada IA 170 (trivial 90), fin de turno 100 ms…
- **Carta grande del rival en Ágil:** la primera de cada turno se ve 240 ms y las siguientes 160 ms; tierras 140 ms. El vuelo al centro pasa de 300 a 220 ms y la pausa tras un hechizo de 120 a 60 ms. Las cartas propias se mantienen en 300 ms.
- **Cinta de turno del rival:** 170 ms (antes 240).
- **Embestida de combate:** un 20 % más corta en Ágil (`UI.present.lungeScale`), con el contacto, el congelado del impacto y las partículas sincronizados.

| Métrica (Ágil, navegador, 6 duelos completos: Ghalta, Vivi, Krenko, Doom, Smaug, Grimgrin) | Antes del ajuste | Después |
|---|---|---|
| Turno IA medio | 4,0 s | **2,48 s** (por personaje: 1,9–3,1 s) |
| Turno IA máximo | 11,5 s | 5,4 s |
| Tiempo bloqueado en esperas | 36–39 % | 28–41 % (media 36 %) |
| Errores / atascos | 0 / 0 | 0 / 0 |

Meta de ≤ 2,5 s de media **cumplida** en esta muestra. Los duelos son aleatorios, así que la media varía de una tanda a otra (otra tanda de 3 duelos dio 2,1 s).


---

## Ritmo pausado y nueva presentación de las invocaciones (petición de David)

David prefiere un juego algo más lento que deje apreciar las jugadas, y que la carta grande no tape los efectos de invocación.

1. **Ritmo por defecto: Normal**, que recupera los tiempos originales del juego. Ejemplos: jugada de la IA 560 ms, ataque de la IA 520 ms, daño 420 ms, cinta de turno 420–480 ms y embestida de combate un 15 % más lenta. **Pausado** es un 35 % más lento todavía y **Ágil** queda como opción rápida. El ajuste se guarda en `mana-rogue-pace-v2` (clave nueva: un Ágil guardado antes no se mantiene). El orden del menú es Normal → Pausado → Ágil.
2. **Invocaciones:** las criaturas, artefactos, encantamientos y tierras ya **no aparecen en grande en el centro**. Vuelan en pequeño desde la mano (o desde la mano del rival) a su sitio en el campo, donde se ve el círculo de invocación, la aparición de jefes o el polvo de las tierras. Después **se amplían un momento sobre el propio campo**, centradas en la carta y sin salirse de la pantalla: ~0,85 s las tuyas, ~1,05 s las del rival y ~0,5 s las tierras en Normal. Se saltan con un toque (`fieldZoom` en `ui-duel.js`, `UI.present.fieldZoomMs`).
3. **Hechizos** (instantáneos y conjuros) y cartas lanzadas por un efecto (que van a la pila) siguen mostrándose en el centro, ahora más tiempo en Normal: 0,75 s los tuyos y 0,95 s los del rival.
4. **Orbes de maná:** vuelan hacia la carta jugada (la de tu mano o la mano del rival) en lugar de al centro, cuando es un permanente.
