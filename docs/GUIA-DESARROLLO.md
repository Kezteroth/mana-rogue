# Mana Rogue — Guía de desarrollo para personas y agentes

**Verificada contra el código el 30-11-2026.**
- **Base:** `main`, v0.2.73 (`versionCode 74`).

Las secciones 1 a 13 describen cómo funciona hoy el proyecto. La sección 14 reúne las decisiones ya tomadas y las mejoras propuestas, que todavía no están hechas.

## 0. Cómo usar esta guía

1. **Las reglas obligatorias están en `AGENTS.md`.** Si esta guía y `AGENTS.md` se contradicen, manda `AGENTS.md` y hay que avisar al responsable para corregir una de las dos.
2. **Lectura por tarea:** lee `AGENTS.md`, la sección de esta guía que toca tu tarea y las pruebas existentes del módulo. No hace falta leerla entera ni pegarla como un único prompt gigante.
3. **Cuando no esté claro:** si falta una regla del juego, una carta tiene un texto dudoso o una tarea choca con otra, regístralo y consulta antes de inventar.
4. **No declares nada que no hayas comprobado.** Una prueba que no se ejecutó se informa como «no ejecutada», nunca como «pasa».

## 1. Qué es el proyecto (datos actuales)

| Dato | Valor |
|---|---|
| Paquete | `com.david.manarogue` (no cambiarlo nunca: Android lo trataría como otra app) |
| Android | `minSdkVersion 26` (Android 8), `targetSdkVersion 35` |
| Ejecución | WebView que carga `file:///android_asset/index.html`. 100 % offline, JavaScript clásico sin bundler |
| Catálogo | 1.308 definiciones en `MR.CARDS` (incluye fichas, caras y auxiliares). `docs/revision-cartas-MR.csv` audita 1.050 IDs |
| Personajes | 22 en `MR.CHARACTERS` |
| Tamaño | unos 188 MB de arte en `assets/art/` (110 MB son cartas) |
| Herramientas | Node 18 o superior (probado con 22), `npm ci` (instala `linkedom` para las pruebas DOM), Python 3 y, para compilar, un JDK con el SDK de Android 35 |

## 2. Documentos del repositorio y cuál manda

| Documento | Uso |
|---|---|
| `AGENTS.md` | Reglas permanentes. Manda sobre todo lo demás. |
| `docs/GUIA-DESARROLLO.md` (esta guía) | Cómo funciona el código y cómo trabajar en él. |
| `README.md` | Arranque rápido: abrir, validar y compilar. Su parte inferior es historia hasta la 0.2.33. |
| `CAMBIOS-v0.2.NN.md` | Qué cambió en cada versión. |
| `docs/guia-de-cartas-MR.md` y `docs/revision-cartas-MR.csv` | Registro de auditoría de cartas: UTF-8 con BOM, separador `;`, 1.050 IDs. |
| `docs/DIAGNOSTICO-TESTS-ANTIGUOS-E5.md` | Estado de las pruebas antiguas que fallan (ver la sección 9). |
| `GUIA-INCORPORACION.md`, `INCORPORAR-CARTAS.md`, `docs/GUIA-PROTOTIPO-HISTORICA.md` | Históricos (0.2.5 a 0.2.17). Solo sirven de contexto: si contradicen esta guía, manda esta. |

**Fuente de verdad del orden de carga:** `assets/index.html`. No crees otra lista paralela.

## 3. Arquitectura y orden de carga

**Principios:**
- **Capas separadas:** datos (`assets/content/`), motor (`engine*.js`, `ai*.js`), expedición (`run*.js`) e interfaz (`ui-*.js`).
- **Espacio de nombres único:** todo cuelga de `window.MR`.
- **La interfaz no escribe en el estado del motor:** nunca modifica `g.s`. Llama a métodos de `Duel` o `Run`, consume los eventos (`g.takeFx()`) y pinta el resultado.

### Orden en `assets/index.html`

1. **CSS:**
   `style.css` → `hud.css` → `pulido-063.css` → `pulido-e1.css` … `pulido-e4.css` → `fx-070.css` → `fx-071.css` → `banners-093.css` → `web-095.css` → `habilidades-096.css` → `themes-070.css`.
   > Los temas (`themes-070.css`) van **siempre al final**, para poder pisar marcos y botones. Un CSS nuevo se inserta antes que ellos.
   > `banners-093.css` (placas ilustradas por tema, v0.2.93) va justo antes de `themes-070.css`; sus selectores de botón llevan especificidad extra para ganar a las placas genéricas de los temas.
   > `web-095.css` (v0.2.95) solo tiene reglas del navegador: mesa ancha en escritorio (`.mr-desk`), vista ampliada al pasar el ratón (`.mr-peek`) y la copia de seguridad.
2. **Núcleo:** `js/ns.js` → `js/cards.js`.
3. **Contenido:** `content/*.js` (personajes, reliquias, sobres, mazos, fichas `fichas-050.js`, revisiones `revision-cartas-047.js` … `069.js`, `072.js` y `073.js`, rarezas).
4. **Motor:** `engine.js` → expansiones → `ai.js` → `engine-lote-057.js` … `069.js` → `engine-lote-073.js` … `engine-reliquias-091.js` → `engine-lote-093.js` → `engine-lote-096.js` → (lotes nuevos aquí) → `engine-fx-070.js` → `engine-rendimiento-092.js`.
   > `engine-rendimiento-092.js` (caché de consultas, v0.2.92) es la **última** envoltura de `stats`/`kw`/`blanked`/`sources` y va justo antes de `run.js`. Un lote nuevo nunca se registra después de él. Con `MR.QUERY_CACHE = false` se desactiva para comparar.
5. **Expedición:** `run.js` → `run-expediciones-20.js` → `run-tienda-070.js` → `run-economia-094.js`.
   > `run-economia-094.js` (v0.2.94) envuelve lo que definen los dos anteriores: la tienda no compra cartas, el Buhonero compra pocas a precio bajo con presupuesto por acto, Smaug juega como jefe con su mazo de nivel 2. Un módulo de expedición nuevo va después de él.
6. **Interfaz y arranque:**
   `ui-core.js` → `ui-perf.js` → `arte.js` → `ui-duel.js` → `ui-hud.js` → `ui-audio.js` → `ui-anim-063.js` → `ui-present.js` → `ui-dev.js` → `ui-stack.js` → `ui-combat-preview.js` → `ui-drag.js` → `ui-fx-bus.js` → `ui-fx-070.js` → `ui-themes-070.js` → `ui-banners-093.js` → `ui-expedition-fx.js` → `ui-deck.js` → `ui-packs.js` → `ui-run.js` → `ui-fx-071.js` → `ui-web-095.js` → `ui-habilidades-096.js` → `main.js`.
   > `ui-web-095.js` (v0.2.95) envuelve `UI.home` y define `UI.duelLimits`, que `layout()` de `ui-duel.js` consulta para los topes de tamaño de las cartas. Detecta la app Android (WebView: `; wv)` en el agente de usuario o `file:`) y allí solo deja la copia de seguridad por texto. El botón Atrás del navegador y la tecla Esc llaman a `window.MRBack` (`main.js`), igual que `MainActivity.java`.
   > `ui-habilidades-096.js` (v0.2.96) envuelve `UI.fx070.playPreSync` para anunciar en primer plano, antes de sincronizar el tablero, cada habilidad disparada (`trig`) o activada (`ability`, la emite `engine-lote-096.js` en `useAbility`) y cada tirada de dado (`roll`) con el resultado resumido. Un efecto nuevo con azar visible para el jugador debe emitir su `{ t: 'roll', sides, n, outcome }` antes de aplicar el efecto, sacando el número de `g.random()` (ver `preRoll`/`withPresetRandom` en `engine-lote-096.js`).

**Carga en Node:** `tests/load.cjs` lee los `<script>` de `index.html` en orden y **omite `ui-*.js` y `main.js`**. Consecuencias:
- Todo archivo nuevo de contenido o motor se registra en `index.html`, y las pruebas lo cargan solas.
- Un archivo nuevo **de interfaz** no lo carga ninguna prueba DOM existente. Cada prueba DOM tiene su propia lista fija de `ui-*.js`: añade el archivo a mano en las pruebas que lo necesiten.

### Patrón de módulo

```js
(function (MR) {
  'use strict';
  // extiende Duel.prototype, MR.Run o MR.UI
})(typeof window !== 'undefined' ? (window.MR = window.MR || {}) : require('./ns.js'));
```

**Cambios de comportamiento:** se hacen envolviendo el método existente y conservando el original (`const orig = Duel.prototype.enter;`). Cuando un mismo método tiene varias capas (por ejemplo, `P.enter` tiene al menos 10 y `Run.migrate` está definido en 3 archivos), el orden de `index.html` decide el resultado.
- **Al envolver:** llama siempre al original y no dupliques efectos.
- **Archivos históricos:** no los reescribas en bloque.

## 4. Motor de duelos

### Colores y rarezas

| Concepto | Código interno | Impreso |
|---|---|---|
| Blanco / Azul / Negro / Rojo / Verde / Incoloro | `S` / `M` / `N` / `F` / `V` / `C` | `W` / `U` / `B` / `R` / `G` / `C` |
| Común / Poco común / Rara | `r: 1` / `r: 2` / `r: 3` | — |
| Mítica | `r: 3, mythic: true` | **Solo así.** `validar.cjs` rechaza toda mítica con `r` distinto de 3 |
| Tierra básica | `r: 0` | — |

**Dos rarezas distintas:** los sobres pueden tener rareza propia por carta (`p.rarities[id]` = `C`/`U`/`R`/`M`). Esa rareza no es la impresa: no las confundas.

### Reglas críticas

- **`uid`:** cada carta en juego tiene un `uid` único (`g.s.n++`). Las referencias diferidas (`g.s.pending`, disparadores) usan objetos planos: `{ uid, id, pl, instance }`.
- **Daño:** la firma base es `hurt(c, n, deathtouch)`, con el deathtouch en el **tercer** parámetro. Algunas extensiones pasan además `fromPl` y `src`.
- **Daño de combate:** se reconoce con `this._b2Combat`, que pone `combatDamage`.
- **Ataque:** `declareAttackers(pl, uids)` se llama desde `phase === 'main1'`.
- **Descarte por efecto:** `discard(pl, uid, true)`, con `inner = true`.
- **«Destruye» siempre con `destroyPermanents(perms, noRegen)`,** nunca con `die()` directamente: `die()` es «morir» y se salta indestructible y regeneración. El lote 073 corrigió cuatro cartas que lo hacían (Stroke of Midnight, Get Lost, Erode y Saw in Half). Sacrificar sí ignora la indestructibilidad: ahí `sacrifice()` o `die()` son correctos.
- **Lanzar una carta ya fuera de su zona, o una copia:** `launch(pl, cast)` con `zone: null`, y el coste se controla con `P.spellCost`.
- **IDs:** nunca borres IDs, alias ni campos que lean las partidas guardadas. Que una carta deje de ofrecerse no significa que se pueda borrar su ID.
- **Serialización:** todo estado nuevo en `g.s` debe sobrevivir a `Duel.restore(JSON.parse(JSON.stringify(g.s)))`. Nada de funciones, nodos DOM ni referencias circulares.

### Eventos del motor (`this.emit({ t: … })`)

| `e.t` | Para qué |
|---|---|
| `cast`, `enter`, `die` (`cause`: `damage`, `destroy`, `sacrifice`…), `exile` | Lanzar, entrar al campo, morir, exiliar |
| `attack`, `blocks`, `strikes`, `dmg`, `life` | Combate y vidas |
| `draw`, `discard`, `mill`, `bounce`, `tobottom` | Movimiento entre zonas |
| `ctr`, `pump`, `tap`, `untap`, `transform`, `counter`, `trig` | Contadores, bonos, giro, transformación, contrahechizos, disparadores |
| `storm`, `copy`, `landfall`, `proliferate`, `reanimate` | Solo informativos (`engine-fx-070.js`): sirven para animar y no cambian reglas |

## 5. Guardado y compatibilidad (lo que más daño puede hacer)

Las partidas viven en el `localStorage` del WebView, con estas claves:
- `mana-rogue-expediciones-v2:slot:0`, `slot:1` y `slot:2`;
- `…:practice`, `…:meta` y `…:journal`;
- las antiguas `mana-rogue-expediciones-v1` y `mana-rogue-v3`.

La app guarda al pausar: Android llama a `window.MRSave()` en `onPause`.

| Prohibido sin una migración aprobada | Por qué |
|---|---|
| Cambiar `MR.CONTENT_VERSION` (hoy `'0.2.17'`, en `assets/content/personajes.js`) | `ui-run.js` solo acepta guardados cuyo `contentVersion` sea idéntico. Cambiarla **invalida todas las partidas** y el juego empieza de cero. |
| Cambiar el origen de la WebView (`file:///android_asset/`), por ejemplo a `WebViewAssetLoader` | El `localStorage` va ligado al origen: se perderían todas las partidas. |
| Cambiar `package` o la firma del APK | El APK no se instala como actualización. Desinstalar para instalarlo borra las partidas (sección 11). |
| Renombrar claves de guardado o campos de `run` y `g.s` | Las partidas antiguas dejan de cargar. |

**Para añadir un campo** al estado de la expedición:
- normalízalo en `Run.migrate`, envolviendo la versión existente;
- pruébalo con un guardado antiguo que no tenga ese campo;
- pruébalo con un duelo que tenga una decisión pendiente.

Nunca resetees una partida en silencio: si no es compatible, se avisa.

## 6. Expedición y tienda por niveles

- **Estructura:** `MR.Run` gestiona 3 actos, el mapa, las vidas, el oro, las reliquias, el mazo y la tienda.
- **Nivel de tienda (`run-tienda-070.js`):**
  - `run.shopLevel` va de 1 a 7; los guardados antiguos se normalizan a 1;
  - mejorarla cuesta 100 (`MR.ECONOMY.shopLevelUpCost`) y regenera las ofertas gratis;
  - las probabilidades por nivel están en `SHOP_LEVEL_ODDS`.
- **Refresco:** al refrescar no quedan sobres vendidos y las reliquias bloqueadas se conservan.
- **Sobre personal:** sin `relic25_024` sale en torno al 50 % de las tiendas nuevas y no está garantizado al refrescar. Con esa reliquia sale siempre, a precio normal.
- **Interfaz (0.2.71):** el banner muestra el emblema `ui.shop_level_N` a 84 px (68 px en pantallas de 360 px o menos), «Nivel N» y 7 puntos de progreso. Al mejorar, `UI.fx071.shopLevelUp(from, to)` transforma el emblema en el centro y lo hace volar al banner.
- **Cambios de economía** (precios, probabilidades, recompensas): necesitan una tabla antes/después y la aprobación del responsable.

## 7. Interfaz y animaciones

### Acciones

Los botones usan `data-a="accion:arg1:arg2"`, que `ui-core.js` dirige a `UI.actions.accion(...)`. No se usa `onclick` en línea. Una pulsación larga (430 ms) o un clic derecho sobre `[data-card]` abre `UI.detail(...)`.

### Ciclo de una jugada (`act(fn)` en `ui-duel.js`)

1. **Captura previa** (`captureMotion`): incluye siempre `#hand [data-k]` cuando hay movimiento. Así no aparecen robos falsos al atacar el rival.
2. **Antes de sincronizar:**
   - `showcase()`, que presenta en grande la carta jugada;
   - embestidas de combate;
   - `UI.fx070.playPreSync()` (`storm`, `copy`);
   - la cinta de turno, `banner()`.
3. **Sincronización** (`sync`): la mesa, la mano y el HUD pasan al estado final de `g.s`.
4. **Movimientos y salidas:** `flyFrom()`, `flipIn()` (solo si hay un `draw` del jugador) y `leave()` (destruir, exiliar, sacrificar).
5. **Después de sincronizar:** `UI.fx070.playPostSync()`, envuelto por `ui-fx-071.js`, con contadores, landfall, reanimar, transformar, proliferar, etc. Al final, `fieldZoom()`.
6. **Decisión pendiente:** si la jugada deja una elección para el jugador (Herald's Horn…), el selector se abre desde `pump()` → `showPick()` **cuando ya terminó la presentación**. No vuelvas a saltarte la presentación por haber una decisión pendiente; ese era el fallo de la 0.2.70.

### Presentación en grande (0.2.71, `ui-fx-071.js`)

- **Permanentes que no son tierra:** los efectos de invocación se pintan sobre la carta grande del escaparate. Las cartas épicas (`isBossCard`) llevan además `summonBoss`.
  - La carta queda anotada en `D.presented`.
  - Al aterrizar, la copia pequeña solo hace un destello, sin repetir la invocación.
- **Las tierras** van directas al campo.
- **Efectos sobre una sola carta:** los contadores de una sola carta (agrupados por `uid`) y la transformación de una sola carta se muestran con `UI.fx071.spotlight`.
  - La capa `.fx71-spot` bloquea los toques mientras dura: el juego «se detiene».
  - Si los contadores van a varias cartas, se usa la animación de grupo de la 0.2.70.
- **En modo rápido o con movimiento reducido** no hay presentación grande.

### Reglas para animaciones

- **Duraciones:** se escalan con `UI.tf()`. Respeta `UI.fast`, que las pruebas usan para no esperar.
- **Capas temporales:** van en `#fx` y se eliminan solas.
- **Al salir del duelo:** se limpian **las dos** capas, `UI.fx070.clear()` y `UI.fx071.clear()`. Hoy lo hacen `startDuel`, `duelDone` y `duelExit`; una salida nueva del duelo debe llamar a ambas.
- **Rendimiento:** anima `transform` y `opacity`, y usa pocos nodos (por ejemplo, `shatter()` usa 6 fragmentos).
- **Giros CSS:** no combines la propiedad `rotate` con un centrado `transform: translate(-50%,-50%)`, porque el elemento gira descentrado. Pon el giro dentro de los fotogramas de `transform`.
- **Clases de los sobres:** la carta girada del sobre lleva la clase `.on` (`ui-packs.js`), no `.open`.
- **Halos de rareza:** la carta solo lleva una sombra negra. No vuelvas a ponerle `box-shadow` de color: tapa el halo.

### Recursos gráficos

- **Registro:** cada imagen va en `assets/art/fx/` (o `fx/themes/<tema>/`), con su clave en `MR.ART` (`arte.js`). Si se usa en duelo, también en `DUEL_PRELOAD` (`ui-duel.js`).
- **Transparencia:** los efectos llevan alfa real. Haber exportado con canal alfa no garantiza un fondo limpio: revísalo a ojo.
- **Tamaño:** como máximo 768 px para efectos y 1024 px para interfaz.
- **Arte de cartas:** conserva siempre la impresión correcta. Nunca la sustituyas por arte generado.
- **Todo `assets/` acaba en el APK** (`aapt2 link -A assets`). No dejes ahí comprimidos, originales de trabajo ni documentos. Hoy `assets/art/portraits.rar` (7 MB) se empaqueta sin necesidad.

### Temas

El atributo `data-ui-theme` (guardado en `mana-rogue-ui-theme`) elige uno de 6 temas:
- `bronze` (por defecto) y `classic`;
- `obsidian`, `grimoire`, `crystal` y `runic`. Estos cuatro tienen 4 placas WebP cada uno (`frame_modal`, `button_primary`, `button_secondary`, `phase_ribbon`), registradas como `theme.<id>.<placa>`.

## 8. Cómo añadir cosas

### Cartas (lote `NNN`)

1. **Datos:** `assets/content/revision-cartas-NNN.js`.
2. **Reglas nuevas:** `assets/js/engine-lote-NNN.js`. Un tipo de objetivo `tg` nuevo se añade a la lista blanca de `cards.js`.
3. **Registro:** los dos archivos van en `index.html`.
4. **Ficha impresa nueva:** en `fichas-050.js`, y después `python tools/descargar_fichas_scryfall.py`.
5. **Prueba:** `tests/test_revision_cartas_NNN.cjs`, con el escenario completo y la serialización. Se registra al final de los lotes en `tools/validar.cjs`.
6. **Registro de auditoría:** `docs/revision-cartas-MR.csv` y el resumen en `docs/guia-de-cartas-MR.md`. Las clasificaciones «Corregida» y «Comprobada» siguen `AGENTS.md`, contrastando con la versión anterior mediante `MR_AUDIT_LOADER`.

### Animación o módulo de interfaz

1. Recurso, clave en `MR.ART` y precarga (sección 7).
2. Código en un archivo dedicado de la entrega (`ui-fx-NNN.js`, `fx-NNN.css`), registrado en `index.html`.
3. Prueba DOM `tests/test_fx_NNN_dom.cjs` que compruebe:
   - que el archivo existe y su clave está en `MR.ART`;
   - que no quedan nodos huérfanos en `#fx`;
   - que `clear()` limpia;
   - que `g.s` no cambia.

   **Ejecútala en un proceso propio** (sección 9).
4. Si la prueba DOM de otro módulo necesita tu archivo, añádelo a su lista de `ui-*.js`.

## 9. Pruebas y validación

### La puerta obligatoria

```bash
npm ci
node tools/validar.cjs --fichas-estrictas      # debe terminar con código 0
```

**Qué incluye:**
- la integridad del catálogo, las imágenes y las fichas (con hash SHA-256);
- los lotes `test_revision_cartas_046` … `069`, `072` y `073`;
- `test_reglas_tribales`, `test_fichas_050` y `test_enganches_ui`;
- `test_tienda_niveles_070`, `test_fx_070_dom` y `test_fx_071_dom`;
- las sucesoras de las pruebas antiguas (`test_legado_*.cjs`, retiradas en la 0.2.72 y la 0.2.73) que tardan menos de 5 s, cada una en su propio proceso;
- la comprobación de que toda imagen declarada por sobres, reliquias y personajes existe (0.2.73).

**No comprueba** que las tres versiones coincidan. Eso es manual: ver la sección 10.

### Una sola expedición (v0.2.98)

Por decisión de David, en el juego solo existe una expedición: la antigua «Expedición Rush», con mazo de tierras aparte, que ahora se llama solo **«Expedición»**.
- `UI.actions.newRun` (y su alias `newRunRush`) siempre la crea con `Run.create(k, seed, { rush: true, … })`. En la interfaz no hay forma de empezar una clásica.
- Al cargar o importar un guardado, la interfaz retira únicamente las expediciones sin `run.rush === true`. Se conservan el modo actual, Duelo libre y el salón de la fama. El motor clásico queda como herramienta interna para simulaciones y pruebas de reglas, no como modalidad seleccionable o reanudable.
- En los textos visibles no se escribe «Rush». En el código, `rush` sigue siendo el nombre interno del modo (`run.rush`, `s.rush`, `landLib`, `playRushLand`…).

### Simular expediciones (Rush por defecto, v0.2.92)

- `node tools/simular-expedicion.cjs 40 normal --hilos 8 --salida sim.jsonl --resumen sim.md` juega 40 expediciones Rush con la IA y escribe una línea JSON por expedición (`--clasico` para el modo clásico).
- `--comparar ../ManaRogue-base` juega las mismas semillas con otra copia del juego (p. ej. un `git worktree` de `origin/main`) y pone las dos columnas en el resumen. La misma semilla da siempre la misma expedición, con cualquier número de hilos.
- `node tools/analizar-simulacion.cjs sim.jsonl` da el detalle (oro por fuente, reliquias, eventos, errores).
- Dentro del duelo, el azar usa siempre `g.random()` (semilla en `s.seed`); `Math.random()` rompe la reproducibilidad.

### Trampas conocidas

- **`process.exit` en `validar.cjs`:** `test_fx_070_dom.cjs` termina con `process.exit()` dentro de `validar.cjs`, y corta en silencio cualquier prueba asíncrona registrada después. Las pruebas nuevas que sean asíncronas o terminen con `process.exit` se lanzan en un proceso propio con el ayudante `enProceso('archivo.cjs')` de `validar.cjs`.
- **`test_enganches_ui` exige exactamente 7 líneas con `UI.hud`** en `ui-duel.js`, además de al menos 5 llamadas `UI.anim063?.` y 25 enganches. Si un cambio legítimo altera ese número, actualiza la prueba a propósito y explícalo en la entrega. No esquives la comprobación.
- **Pruebas DOM:** usan `linkedom`, que no tiene diseño real. Validan estructura y limpieza, no si algo se ve bien. Lo visual se comprueba con capturas (Playwright o Chrome) o en un dispositivo.

### `npm test` está en verde (desde la 0.2.73)

`npm test` y `npm run test:ui` terminan con código 0 (unos 4 min 20 s). Encadenan las pruebas con `&&`, así que la primera que falle detiene el resto. Las 28 pruebas antiguas que fallaban se revisaron caso por caso en la 0.2.72 y la 0.2.73 (`CAMBIOS-v0.2.72.md` y `CAMBIOS-v0.2.73.md`).

**Reparto:**
- **`validar.cjs`** sigue siendo la puerta obligatoria.
- **`npm test`** añade las sucesoras lentas, con estreses de duelos con IA: C1, B3, mecánicas, reliquias y `test_rivales_sin_espejo`.

**Cómo se retira una prueba antigua** (método de la 0.2.72 y la 0.2.73):
1. Ejecuta cada caso y clasifícalo:
   - **obsoleto:** comprueba datos cambiados a propósito (conteos, listas, cartas retiradas del catálogo, rutas de archivos de entonces);
   - **vigente:** comprueba algo que el juego sigue haciendo.
2. **Los casos vigentes van a una sucesora** (`test_legado_*.cjs`), adaptando solo IDs o datos y no lo que comprueban. Una carta con otro ID de impresión sigue siendo la misma carta.
3. **Si un caso vigente falla con el ID actual, es un fallo real:** se corrige en un lote de cartas con su prueba. Así apareció Dragon Egg (lote 072).
4. **Para separar cartas eliminadas de fallos reales,** ejecuta la prueba con un precargador que haga fallar `Duel.prototype.mk` (y la búsqueda por nombre de la prueba) con un error reconocible (`CARTA_RETIRADA <id>`) cuando la carta no exista: `node -r precargador.cjs tests/x.cjs`. Lo que falle por otra causa se investiga uno a uno. Así aparecieron Stroke of Midnight, Dwarven Mattock y la tienda que perdía reliquias bloqueadas.
5. Antes de dar un dato por cambiado «a propósito», busca la fuente: `rarezas-personalizadas.js` (simulador de rarezas), las purgas `reestructura-035.js` y `sincro-mazos-poda-041.js`, o los `CAMBIOS-v*.md`.

Además hay pruebas que **no ejecuta ningún comando**. Resultado en la 0.2.70 y en la 0.2.71 (idéntico en ambas):

| Pasan (candidatas a entrar en `validar.cjs`) | Fallan ya en la 0.2.70 |
|---|---|
| `test_animacion_e3_dom`, `test_expedicion_e4_dom`, `test_fluidez_integrada`, `test_lectura_e2`, `test_lectura_e2_dom` | `test_all_c35_cards`, `test_art_dom`, `test_c22_hulk_043`, `test_pasada_final_e5`, `test_politica_y_reglas_042`, `test_ritmo_e1_dom`, `test_v035_overhaul` |

Sin clasificar: `test_art_browser.cjs` necesita un navegador. `fixtures-reliquias.cjs` y `load-rules-fixtures.cjs` son auxiliares, no pruebas.

### Cómo demostrar que no rompiste nada

Como hay pruebas que ya fallaban, «falla» no basta para saber quién lo rompió. Compara contra la base:

```bash
git worktree add ../base <commit-base>
ln -s "$PWD/node_modules" ../base/node_modules
# ejecuta la misma prueba en las dos carpetas y compara código de salida y líneas PASS/FAIL
```

- **Si una prueba pasaba en la base y falla con tu cambio,** es una regresión tuya.
- **No vale:** bajar aserciones, borrar pruebas ni marcarlas como saltadas para conseguir verde.
- **Cada corrección** debería traer un caso que falle antes y pase después.

## 10. Versiones

**Regla vigente** (`AGENTS.md`): al cerrar una versión, actualiza a la vez:
- `package.json` (`version`);
- `assets/js/ns.js` (`MR.VERSION`);
- `android/AndroidManifest.xml` (`android:versionName` y `android:versionCode` +1).

Conserva `package="com.david.manarogue"` y añade `CAMBIOS-v0.2.NN.md`.

- **Cuándo:** en **cada entrega** (decisión D1).
- **Con varios agentes en paralelo:** todas las ramas tocan los mismos tres archivos y el mismo `versionCode`. **Solo la rama que se integra sube la versión**; la siguiente se actualiza sobre `main` y toma el número siguiente al fusionar.
- **`MR.CONTENT_VERSION` no es la versión de la app.** No se toca (sección 5).

## 11. Compilación Android y firma

**Compilación:**
- En Linux: `ANDROID_SDK_ROOT=/ruta/sdk python3 build_apk.py`.
- En Windows: `compilar_apk.bat`.
- El flujo es `aapt2 compile/link` → `javac` (Java 8) → `d8` (min-api 26) → `zipalign` → `apksigner sign` y `verify`.

> **Trampa de la firma:** si no existe `android/development.keystore`, `build_apk.py` **crea una clave nueva** (contraseña `android`). El APK resultante no se instala encima de tu versión, y desinstalar para instalarlo borra las partidas.
> - Para compilar una actualización, coloca antes la clave original en `android/development.keystore`.
> - Un agente o un CI sin esa clave solo puede producir APK de prueba para instalaciones limpias, y debe decirlo en su informe.
> - La clave nunca se sube al repositorio (`.gitignore` ya excluye `*.keystore`, `*.jks`, `*.apk`…).

**Antes de entregar un APK:**
1. `apksigner verify --print-certs`: comprueba que el certificado es el de siempre.
2. Instala encima de la versión anterior con una partida guardada y comprueba que la partida sigue ahí.
3. El APK final se distribuye fuera del historial de Git (una release o una carpeta). No se hace commit del `.apk`.

**Versión web (itch.io y otros, v0.2.95):** `python tools/empaquetar_web.py`.
- Copia `assets/` a `build/web/` sin `desktop.ini` ni archivos comprimidos, agrupa `art/cards/**` en paquetes `art/cards-web/NN.dat` de ~6 MB y genera `js/web-arte-paquetes.js`, que los carga cuando hace falta. Motivo: itch.io admite como mucho 1.000 archivos por ZIP (y 500 MB, 200 MB por archivo, rutas de 240 caracteres); el script lo comprueba.
- Deja `../ManaRogue-Web-v<versión>.zip` con `index.html` en la raíz. Añade en el menú principal el aviso de contenido de fans de Wizards.
- No modifica `assets/`: el APK y las pruebas no cambian. Para probarlo en local: configuración `manarogue-web` de `.claude/launch.json` (puerto 8766; su almacenamiento es distinto del de `manarogue`).
- En itch.io: tipo HTML, «This file will be played in the browser», «Mobile friendly» en vertical y botón de pantalla completa.

## 12. Git y trabajo con varios agentes

- **Ramas:** `main` es la línea estable. Cada tarea va en su propia rama, creada desde `origin/main` o desde la rama de la que dependa (dilo en la entrega). Nunca se hace force push a `main`.
- **Agentes en paralelo:** cada uno en su clon o *worktree*, y nunca dos sobre los mismos archivos sin coordinarse.
- **Puntos calientes,** que generan conflictos y debe integrarlos una sola persona, en orden y revalidando el conjunto tras cada fusión:
  - `assets/index.html` (orden de carga);
  - `tools/validar.cjs` (registro de pruebas);
  - `engine.js`, `ui-duel.js` y `ui-fx-070.js`;
  - los tres archivos de versión.
- **Paralelo frente a secuencial:**
  - en paralelo, solo tareas independientes (auditar cartas, inventariar arte);
  - en secuencia, todo lo que comparte el motor o el ciclo de animación.
- **Commits:** añade solo los archivos revisados (`git add <rutas>`, no `git add -A` a ciegas). No descartes cambios locales que no sean tuyos.
- **Clon superficial (`--depth`):** si la rama no aparece como seguida tras el push, añade la regla de seguimiento:
  ```bash
  git config --add remote.origin.fetch '+refs/heads/*:refs/remotes/origin/*'
  ```

### Entrega de cada agente (obligatoria)

```markdown
## Tarea y base
Qué se pidió · rama · commit base → commit final
## Cambios
Archivos tocados y por qué · contratos afectados (guardado, IDs, eventos, orden de carga)
## Pruebas
Comando | resultado real (código de salida y resumen) | comparación con la base si había fallos previos
## Evidencia visual
Capturas o vídeo si cambia algo que se ve; «no hay» si no aplica
## Riesgos y pendientes
Lo no ejecutado y por qué · decisiones que debe tomar el responsable · fallos encontrados fuera de alcance
```

**Una tarea está terminada cuando:**
- cumple lo pedido;
- `validar.cjs --fichas-estrictas` da 0;
- no hay regresiones frente a la base;
- la documentación está al día;
- y, si cambia algo visible, hay capturas.

Nada se fusiona a `main` ni se publica sin la aprobación del responsable.

## 13. Derechos y privacidad

- **Repositorio privado:** debe seguir así. Contiene arte de cartas descargado de Scryfall y personajes de terceros (Marvel y otros). Que una imagen se pueda descargar no da permiso para redistribuirla.
- **Versión web pública (decisión de David, v0.2.95):** se publica abierta, gratis y sin anuncios, con el aviso de la Fan Content Policy de Wizards. Esa política no cubre los juegos que usan su propiedad intelectual (regla 4) y Wizards puede pedir la retirada en cualquier momento (regla 5); si lo pide, se retira.
- **Lo que nunca va a Git:** claves de firma, contraseñas, tokens, `local.properties` y `.env`.
- **Extensiones con red:** no se añaden dependencias que necesiten red para funcionar. Firebase y similares solo si el responsable lo pide (ver `AGENTS.md`).

## 14. Decisiones y mejoras propuestas

**Decisiones tomadas (v0.2.72):**

| # | Decisión |
|---|---|
| D1 | La versión se sube en **cada entrega** (sección 10). |
| D2 | Se retiraron las 28 pruebas antiguas que fallaban (6 en la 0.2.72 y 22 en la 0.2.73), conservando sus casos vigentes en sucesoras. `npm test` ya está en verde. |
| D3 | La v0.2.71 está fusionada en `main`. |
| D4 | `fx-071.css` va antes de `themes-070.css`. Los estilos calculados del banner y del botón de mejora no cambian en ninguno de los 6 temas. |

**Mejoras técnicas propuestas,** cada una en su propia rama:

1. **`tools/validar.cjs`:**
   - comprobar que las tres versiones coinciden y que `versionCode` es un entero;
   - añadir las 5 pruebas verdes de la sección 9, cada una en proceso propio si es asíncrona.
2. **`test_fx_070_dom.cjs`:** cambiar `process.exit` por `process.exitCode`, para que no corte las pruebas que vienen detrás.
3. **`CLAUDE.md`:** crearlo con una sola línea, `@AGENTS.md`. Claude Code lee `CLAUDE.md`, no `AGENTS.md`. Otros asistentes, igual: un adaptador mínimo que remita a `AGENTS.md`, sin copiar las reglas.
4. **`.gitattributes`:** con las reglas de abajo. Los `.bat` están guardados con saltos de línea de Linux, y en Windows eso puede romperlos.
   ```
   * text=auto
   *.bat text eol=crlf
   *.png binary
   *.webp binary
   *.jpg binary
   *.ogg binary
   *.mp3 binary
   ```
5. **Node:** fijarlo con `"engines": { "node": ">=18" }` en `package.json` y un `.nvmrc` con `22`.
6. **`AGENTS.md`:**
   - fusionar las reglas de las secciones 5, 9, 10 y 11 de esta guía (guardado, trampas de pruebas, versiones, firma);
   - mover la parte específica de Antigravity (herramientas de Google, Android CLI) a una sección opcional;
   - conservar intactas las reglas de auditoría de cartas.
7. **`README.md`:** actualizarlo a la versión vigente y enlazar esta guía. Pasar la historia hasta la 0.2.33 a `docs/`.
8. **Raíz del repositorio:** mover los `CAMBIOS-*.md`, listas y especificaciones B y C a `docs/cambios/` y `docs/historico/`. Antes, `grep` para comprobar que ningún script o prueba los lee por ruta.
9. **CI:** cuando estén hechos D2 y los puntos 1 y 2. Un flujo de GitHub Actions con `npm ci` y `node tools/validar.cjs --fichas-estrictas` en Node 22, con las acciones fijadas a un SHA revisado. Nada de secretos ni firma en CI.
10. **`assets/art/portraits.rar`:** sacarlo de `assets/` (o borrarlo) tras confirmar que los retratos ya están extraídos. El APK baja 7 MB.
11. **Reliquias:** 17 imágenes `assets/art/relics/relic25_*.webp` no las usa ninguna reliquia actual y se empaquetan sin necesidad; 16 de las 25 reliquias muestran todavía su emoji.
12. **Hulk:** es jugable pero nunca aparece como rival, porque no tiene mazos de rival (`tiers`). Decidir si debe tenerlos.
13. **Reliquias `rel_*`:** las 17 nuevas no tienen pruebas.
14. **Prueba de humo de los sobres C:** lanzar cada carta de cada sobre C y pasar un fin de turno, como hacía la retirada `test_sobres` con B2 y B3.
15. **Rendimiento:** `Run.create` tarda unos 0,5 s y `Run.genMap` unos 0,25 s por acto en Node. Conviene medirlo en el móvil.
16. **Inventario de efectos:** una tabla `docs/fx-cobertura.csv` con evento → quién lo emite → quién lo consume → clave de arte → prueba. Sirve para detectar arte registrado que nunca se usa.

Git LFS **no hace falta** por ahora: ningún archivo se acerca al límite de 100 MB de GitHub. Si el repositorio sigue creciendo, mide antes de migrar, y no reescribas el historial sin autorización.
