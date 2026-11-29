# Prompt para el agente: mejoras de gameplay, animación, fluidez, mecánicas, sonido y música (Mana Rogue v0.2.63)

> **⚠ SUSTITUIDO.** No ejecutes este prompt: una parte ya está hecha y el resto pasó a `docs/PLAN-MEJORAS-UI-5-ENTREGAS.md`. De este documento solo se sigue usando el **anexo de prompts musicales** (entrega 4 del plan).

> Copia **todo** el bloque de abajo y pégalo en el agente. Está pensado para un agente con acceso a la carpeta del proyecto, terminal y navegador. Si el agente puede generar audio con IA, también le sirven los prompts musicales del final.

---

```text
Eres el director técnico y de game feel de MANA ROGUE (com.david.manarogue), un roguelike de cartas inspirado en reglas de Magic, 100 % offline, que se juega en Android (WebView) y en navegador. Versión actual: 0.2.62. Tu objetivo es entregar la v0.2.63 con mejoras SUSTANCIALES y medibles en: (1) gameplay y pulido de mecánicas, (2) animaciones, (3) fluidez/rendimiento, (4) efectos de sonido y (5) banda sonora. Trabajas en español con David, el autor.

══════════════════════════════════════════════════
0. ANTES DE TOCAR NADA
══════════════════════════════════════════════════
1. Lee AGENTS.md (reglas permanentes, obligatorias) y docs/PROMPTS-HUD-v0.2.62.md.
2. Node v26 está en C:\Program Files\nodejs pero puede no estar en el PATH de tu shell. En PowerShell:
   $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
3. Toma una LÍNEA BASE antes de cambiar nada y guárdala (no la commitees):
   - node tools/validar.cjs --fichas-estrictas  → debe salir con código 0.
   - Ejecuta cada tests/*.cjs relevante y anota cuáles fallan y con qué mensaje. IMPORTANTE: varios tests antiguos YA FALLAN en la 0.2.62 por contenido desactualizado (test_ui_024, test_pending_018_dom, test_relic_menu_021_dom, test_shop_020_dom, test_roster_017_dom, test_art_dom, test_art_integration, test_mana_ui, test_dinosaurios_026 y su _dom, test_characters_024, test_expedicion_029, test_decks_022 y la parte DOM de test_animaciones_023). Tu criterio es: ningún test puede empeorar respecto a la línea base; si arreglas alguno, mejor.
4. Servidor local para probar: python -m http.server 8765 --directory assets (hay config "manarogue" en .claude/launch.json). El navegador cachea JS: tras editar, recarga con una query nueva (?v=N).
5. Otras sesiones/agentes trabajan en lotes de auditoría de cartas (engine-lote-NNN.js, revision-cartas-NNN.js) en paralelo. NUNCA sobrescribas un archivo entero con una copia antigua: edita sobre la versión actual del disco y vuelve a leer el archivo justo antes de cada edición. En la 0.2.62 un lote reescribió ui-duel.js e index.html y borró el HUD; comprueba al empezar y al terminar que:
   - assets/js/ui-duel.js contiene 7 llamadas "UI.hud" (grep -c "UI.hud").
   - assets/index.html carga css/hud.css y js/ui-hud.js.

══════════════════════════════════════════════════
1. REGLAS INNEGOCIABLES
══════════════════════════════════════════════════
- 100 % offline. Nada de CDN, analítica, fuentes remotas ni llamadas de red. Firebase solo si David lo pide.
- No rompas partidas guardadas ni IDs: todo estado nuevo debe ser serializable en JSON y sobrevivir a Duel.restore(JSON.parse(JSON.stringify(g.s))). Las preferencias nuevas van en localStorage con prefijo "mana-rogue-" y valor por defecto seguro.
- Separa REGLAS de PRESENTACIÓN: las animaciones y el audio solo leen el estado y los eventos del motor (g.takeFx()); nunca cambian el resultado de una regla. Si tocas reglas del motor, sigue el estándar de auditoría de AGENTS.md (Oracle/Scryfall + Comprehensive Rules, prueba que falla antes y pasa después).
- Todo el contenido nuevo (sonido, música, imágenes) debe ser ORIGINAL o con licencia libre verificable (CC0) y documentada. Nada de imitar bandas sonoras, sonidos o marcas de juegos o artistas concretos.
- Accesibilidad: respeta prefers-reduced-motion (el juego ya fuerza el perfil «Ligero»), no dependas solo del color, y cualquier destello debe estar por debajo de 3 flashes/segundo.
- Rendimiento objetivo: Android de gama media en WebView. Animaciones solo con transform/opacity (WAAPI o CSS), nada de animar layout; respeta los perfiles de efectos (Ligero/Normal/Completo) y la velocidad global UI.speed / UI.tf().
- Cierre obligatorio: node tools/validar.cjs --fichas-estrictas con código 0, versión sincronizada en package.json, assets/js/ns.js (MR.VERSION) y android/AndroidManifest.xml (versionName 0.2.63 y versionCode +1, package="com.david.manarogue"), y un CAMBIOS-v0.2.63.md en la raíz.

══════════════════════════════════════════════════
2. MAPA DEL CÓDIGO (lo esencial)
══════════════════════════════════════════════════
- assets/index.html: orden de carga de TODOS los scripts (tests/load.cjs lo lee, omitiendo ui-*.js y main.js). Todo archivo nuevo se registra aquí.
- Motor: assets/js/engine.js + engine-*.js (parches encadenados de P.play, P.enter, etc.). Clase Duel; estado en g.s (players[], phase, step, active, attackers, blocks, pending, rush, winner…). Cada acción emite eventos con this.emit({t:…}) que la UI recoge con g.takeFx(). Tipos frecuentes: tap, reveal, exile, draw, pump, phase, strikes, cast (land/rushLand/free), transform, graveMove, mana, discard, untap, trig, tobottom, life, turn, pts, mill, foretell, enter, dmg, die (cause: creature|damage|destroy), ctr, combatEnd, bounce, blocks, attack, counter.
- IA: assets/js/ai.js (AI.next, AI.apply, AI.chooseAttack, AI.chooseBlocks, AI.trick, AI.simulate).
- Expedición: assets/js/run.js (Run.create, Run.duelConfig, Run.foeInfo, rushEnemyDecks, landsFor/practiceLands/classicFoeDeck) y ui-run.js (pantallas, mapa, tienda, Duelo libre).
- Duelo (UI): assets/js/ui-duel.js
   · act(fn) ejecuta una acción del motor → animate(fx) → pump().
   · pump() avanza solo todo lo que no necesita al jugador (IA, pasos automáticos) con temporizadores later(ms).
   · renderBoard()/sync() redibuja por reconciliación con claves data-k="c<uid>" (por eso las cartas pueden «volar» de una zona a otra: captureMotion + flyFrom).
   · Efectos: showcase (carta jugada en grande en el centro, v0.2.62), lunges (combate), leave → shatter/explode/dissolve/blackhole según la causa de muerte, impactFx, floater (números), banner (cinta de turno), summonBoss.
   · Perfiles FX_PROFILES (Ligero/Normal/Completo), UI.fxProfile(), menú de pausa con sonido/velocidad/efectos y panel «Rendimiento» (MR.perf en ui-perf.js mide frames, render, input→paint, IA).
- HUD: assets/js/ui-hud.js + assets/css/hud.css (contador de vida que rueda, previsión de daño y aviso LETAL, pista contextual, viñeta de vida baja, destellos, rebote de zonas, barra de maná, «rival pensando», abanico de la mano, confeti/derrota). Arte en assets/art/hud/ activado por HUD_ART_READY (tools/hud_arte.py). David RECHAZÓ la barra de vida: no la reintroduzcas.
- Base de UI: assets/js/ui-core.js (UI.modal, UI.toast, gestos: toque = acción data-a="fn:arg", pulsación larga = detalle de carta, UI.sfx sintetizado con WebAudio, UI.buzz vibración).
- Arte: assets/js/arte.js (MR.ART claves → rutas, UI.preloadArt). Las cartas son imágenes completas (faceImage).
- Estilos: assets/css/style.css (2500 líneas con capas de rediseños; hay muchos !important) y assets/css/hud.css.
- Android: android/ + build_apk.py / compilar_apk.bat (revisa el script antes de ejecutarlo y conserva el certificado).

══════════════════════════════════════════════════
3. DIAGNÓSTICO PREVIO (obligatorio, entregable 1)
══════════════════════════════════════════════════
Juega y mide antes de proponer. Entrega a David un informe breve (docs/AUDITORIA-GAMEFEEL-v0.2.63.md) con:
- 3 duelos libres completos (móvil 375×812) y 1 tramo de expedición clásica y otro Rush: anota cada momento confuso, lento, feo o injusto, con captura y paso para reproducirlo.
- Métricas con MR.perf (menú de pausa → Rendimiento): p95 de frames, render, input→paint y decisión de la IA, en perfil Normal y Completo.
- Duración media de un turno del rival y cuánto de ese tiempo es espera artificial (later/UI.wait) frente a animación útil.
- Lista priorizada (impacto/esfuerzo) de 15–25 mejoras concretas. Espera el visto bueno de David si alguna cambia reglas o equilibrio.

Hallazgos ya conocidos que debes confirmar y atender:
- Los duelos Rush/Duelo libre usan 20 hechizos + mazo de tierras aparte: muchos acaban por biblioteca agotada hacia el turno 14–16. Evalúa con David si el Duelo libre debe usar un mazo principal mayor o avisar antes (el HUD ya marca la biblioteca ≤3).
- Los Duelos libres guardados ANTES de la 0.2.62 no tienen tierras (las listas de la 0.2.41 son solo hechizos). Propón una migración segura al reanudar o un aviso para empezar de nuevo, sin romper el guardado.
- Run.useClassicDeck (solo pruebas) arma mazos de 20 hechizos sin tierras.
- La pista contextual estaba oculta por CSS hasta la 0.2.62; revisa que cada estado del duelo tenga una instrucción clara.

══════════════════════════════════════════════════
4. LÍNEAS DE TRABAJO (elige, prioriza y ejecuta)
══════════════════════════════════════════════════
A) GAMEPLAY Y PULIDO DE MECÁNICAS
- Claridad de la pila y de las respuestas: muestra qué hay en la pila, quién tiene prioridad y qué se resolverá (incluidos disparos y habilidades activadas), con un indicador temporal visible cuando la IA puede responder.
- Combate legible: flechas atacante→bloqueador (hoy son líneas SVG simples), orden de daño, primer golpe/doble golpe, arrollar y daño letal previsto (ui-hud ya calcula una estimación: mejórala con arrollar y bloqueos múltiples).
- Selección de objetivos: flecha que sale de la carta hacia el objetivo bajo el dedo, objetivos válidos resaltados y no válidos atenuados; cancelar con gesto claro.
- Confirmaciones solo donde evitan errores caros (p. ej. pasar sin atacar con letal disponible, terminar turno con maná y jugadas posibles), con opción «no volver a preguntar».
- Ritmo: revisa los tiempos de pump() (later 180–700 ms) y UI.wait de showcase/banner; propone un «modo rápido» real que acorte esperas sin saltarse información. La carta jugada en grande (showcase) le gusta a David: consérvala, pero permite tocar para saltarla.
- IA: que sus decisiones sean legibles (breve pausa antes de jugadas importantes, mostrar objetivo) y que nunca bloquee el juego (hay watchdog y recoverAI; añade pruebas).
- Mano: arrastrar para jugar (además de tocar), vista previa al mantener pulsado, ordenar por coste/tipo.
- Expedición: transiciones de mapa, recompensas y tienda más claras y satisfactorias.

B) ANIMACIONES
- Robo de carta con giro y estela; descarte con caída; contrahechizo con ruptura; contadores +1/+1 que «suben» a la carta; tokens que se materializan; transformación con giro 3D; disparos de habilidad con pulso desde la fuente.
- Ataque: anticipación (retroceso), impacto con hit-stop de 60–90 ms, sacudida proporcional al daño; bloqueo con choque de escudos.
- Turno: la cinta actual dura ~0,3 s; diseña una entrada de turno con el retrato y un sonido, sin alargar el turno más de 0,5 s.
- Pantallas fuera del duelo (menú, mapa, sobres, tienda): transiciones coherentes.
- Todo con WAAPI/CSS sobre transform/opacity, escalado con UI.tf(), desactivable por perfil y con prefers-reduced-motion. Reutiliza anim(), particles(), impactFx() y la capa #fx; limpia siempre los nodos (fxLater + comprobación de sesión inDuel()).

C) FLUIDEZ Y RENDIMIENTO
- Objetivos en perfil Normal (gama media): p95 de frames ≤ 20 ms en duelo, input→paint ≤ 100 ms, render del tablero ≤ 8 ms, sin fugas de nodos en #fx tras 20 duelos.
- Evita lecturas de layout dentro de bucles (getBoundingClientRect masivo en captureMotion): agrupa lecturas y escrituras.
- Precarga de arte por fase (ya existe UI.preloadArt) y decodificación anticipada de las caras de la mano.
- Mide antes y después con MR.perf y deja los números en el CAMBIOS.

D) EFECTOS DE SONIDO
Hoy NO hay archivos de audio: UI.sfx sintetiza tonos y ruido con WebAudio (ui-core.js, casos tap, draw, land, summon, spell, attack, hit, face, die, shatter, boom, ash, void, buff, heal, turn, win, lose, coin, nope).
- Crea un mezclador: volúmenes Master / Música / Efectos / Interfaz en el menú de pausa y en el menú principal, guardados en localStorage, con «silenciar al perder el foco» (visibilitychange / pausa de Android).
- Elige y justifica UNA vía (o una mezcla):
  a) Mejorar la síntesis (capas, envolventes ADSR, reverb por convolución con impulso generado, variación aleatoria de tono ±3 % para que no canse), cero archivos.
  b) Banco de efectos originales/CC0 en assets/audio/sfx/ como un solo «audio sprite» .ogg (y .m4a de respaldo si hiciera falta), presupuesto ≤ 1,5 MB, cargado con decodeAudioData una vez.
- Tabla evento del motor → sonido (por color de maná en hechizos y tierras, por causa en muertes, por rareza en invocaciones míticas/legendarias), con límite de voces simultáneas y ducking de la música en impactos grandes.
- Háptica: unifica UI.buzz con intensidades por evento y respeta el interruptor de sonido/vibración.

E) BANDA SONORA
- Música ORIGINAL, en bucle sin cortes, adaptativa:
  · Menú principal (tema), mapa del Acto 1, 2 y 3, duelo normal, duelo élite, jefe, tienda/descanso, y fanfarrias cortas de victoria, derrota, expedición ganada y expedición perdida.
  · Duelo por capas (stems): base + capa de tensión (combate o vida ≤ 5) + capa de clímax (letal/jefe), con fundidos de 1–2 s sincronizados al compás.
- Formato: .ogg (Vorbis u Opus, 96–128 kbps) en assets/audio/music/, presupuesto total ≤ 12 MB; carga perezosa por pantalla y descarga de lo que no suena.
- Reproductor con WebAudio (AudioBufferSourceNode con loopStart/loopEnd) o <audio> si el tamaño lo exige; nunca suena antes del primer toque del usuario (política de autoplay).
- Documenta en docs/AUDIO-v0.2.63.md cada pista: origen, licencia, herramienta, prompt usado, BPM, tonalidad y puntos de bucle.

══════════════════════════════════════════════════
5. PRUEBAS Y VERIFICACIÓN
══════════════════════════════════════════════════
- Añade tests/test_pulido_063_dom.cjs (linkedom ya está instalado con npm install) que cubra: que los nuevos efectos se limpian de #fx, que el mezclador guarda y restaura volúmenes, que ninguna animación cambia el estado del motor (compara g.s antes/después de animate), y que un duelo IA contra IA completo por act()/pump() termina sin errores. Regístralo en el script "test:ui" de package.json.
- Simula ≥ 20 duelos completos por la interfaz real en el navegador (todos los personajes de MR.STARTERS) en perfil Normal: 0 errores de consola JS, 0 bloqueos, 0 nodos huérfanos en #fx.
- Smoke test de AGENTS.md §6 (Chrome DevTools MCP si está disponible; si no, indícalo como pendiente).
- Si hay dispositivo Android o AVD: instala el APK firmado y prueba sonido, vibración y fluidez; si no, déjalo como verificación móvil pendiente.
- Compara todos los tests con tu línea base: ninguno puede empeorar.

══════════════════════════════════════════════════
6. FORMA DE TRABAJO Y ENTREGA
══════════════════════════════════════════════════
- Fase 1: diagnóstico (§3) y lista priorizada → espera el visto bueno de David.
- Fase 2: implementa por bloques pequeños; tras cada bloque, validar.cjs + tests + prueba en navegador.
- Archivos nuevos preferibles a reescribir módulos grandes: p. ej. assets/js/ui-audio.js, assets/js/ui-anim-063.js, assets/css/pulido-063.css, enganchados con llamadas opcionales (UI.audio?.play(...)) para que el juego funcione igual si faltan.
- Entrega final en el chat de David:
  1. Resumen de cambios por línea de trabajo, con antes/después medido.
  2. Lista de archivos tocados y por qué.
  3. Resultado de validar.cjs y comparación de tests con la línea base.
  4. Licencias y origen de todo el audio.
  5. Lo que quedó pendiente o necesita su decisión (equilibrio, reglas, tamaño del APK).
```

---

## Anexo: prompts para generar la música con IA (Suno, Udio, Stable Audio u otra)

Úsalos si el agente no puede generar audio. Pide siempre **instrumental**, sin voces, y guarda la licencia de uso que dé la herramienta. Exporta en WAV y convierte después a OGG.

**Estilo común (anteponer):**
`Original instrumental soundtrack for a dark-fantasy card roguelike. Chamber orchestra with dulcimer, nyckelharpa, low strings, frame drums, soft choir pads and subtle celesta; grimoire-like, mysterious, warm candlelight mood. Seamless loop, clean ending that returns to the start, no vocals, no lyrics, mixed for phone speakers.`

| Pista | Archivo | Duración | Indicación |
|---|---|---|---|
| Menú principal | `menu_theme.ogg` | 1:30 bucle | Main theme, 84 BPM, D minor, a memorable 8-bar melody on dulcimer over warm strings, hopeful but mysterious. |
| Mapa Acto 1 | `map_act1.ogg` | 2:00 bucle | Exploration, 90 BPM, A dorian, light percussion, wandering flute and plucked strings, sense of a journey beginning. |
| Mapa Acto 2 | `map_act2.ogg` | 2:00 bucle | Exploration, 88 BPM, E phrygian, darker and colder, distant horns, tension rising. |
| Mapa Acto 3 | `map_act3.ogg` | 2:00 bucle | Exploration, 80 BPM, C minor, ominous choir pads, slow war drums, final approach. |
| Duelo (base) | `duel_base.ogg` | 1:36 bucle | Card duel, 100 BPM, G minor, steady pulse, focused and strategic, leaves space for sound effects. |
| Duelo (tensión) | `duel_tension.ogg` | 1:36 bucle | Same tempo, key and length as duel_base so it can be layered on top: driving low strings ostinato and taiko hits. |
| Jefe | `duel_boss.ogg` | 2:00 bucle | Boss battle, 120 BPM, D minor, epic choir and brass, relentless percussion. |
| Tienda / descanso | `rest_shop.ogg` | 1:30 bucle | Calm tavern-like interlude, 72 BPM, F major, lute and soft harp, safe and cozy. |
| Victoria | `sting_victory.ogg` | 4–6 s | Short triumphant fanfare, brass and choir, ends on a bright major chord. |
| Derrota | `sting_defeat.ogg` | 4–6 s | Short somber cadence, low strings and a fading bell. |
| Expedición ganada | `sting_run_won.ogg` | 10–12 s | Grand finale fanfare with full orchestra and choir. |
| Expedición perdida | `sting_run_lost.ogg` | 8–10 s | Melancholic solo nyckelharpa motif of the main theme, fading out. |

**Negativo (si la herramienta lo admite):** `vocals, lyrics, rap, EDM drop, dubstep, modern pop, electric guitar solo, lo-fi hiss, abrupt ending, fade-out ending on loops`.
