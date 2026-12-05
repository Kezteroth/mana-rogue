# Plan ruta — correcciones y mejoras del modo Rush (v0.2.92 → v0.2.96)

*Fecha: 2026-12-04 · Base: `origin/main` 207d7bf (v0.2.91, sin ramas paralelas) · Fuente: [analisis-rush-v0.2.91.md](analisis-rush-v0.2.91.md)*

**Alcance:** corregir todos los errores del informe y ajustar el equilibrio de lo que ya existe (economía, reliquias actuales y curva de dificultad).

**Fuera de alcance, por decisión de David:** reliquias nuevas y nuevas formas de gastar oro (secciones §5 y §6 del informe).

Cada lote sigue `AGENTS.md`:
- `git fetch` y revisar `git branch -r` antes de fijar el número.
- Rama dedicada y `git worktree` de `origin/main` para la comparación `MR_AUDIT_LOADER`: cada prueba nueva debe **fallar en la base y pasar en el lote**.
- Versión sincronizada en `package.json`, `ns.js` y `AndroidManifest.xml`, y archivo `CAMBIOS-v0.2.NNN.md`.
- `node tools/validar.cjs --fichas-estrictas` con código 0.
- Push sin fusionar a `main` hasta que David lo apruebe.

---

## Fase 0 · v0.2.92 — Pruebas Rush rápidas y reproducibles (infraestructura)

> **Estado: hecha en v0.2.92** (rama `antigravity/lote-092`, ver `CAMBIOS-v0.2.92.md`). Rush 86 → 44 ms/turno con estado idéntico; `Math.random` fuera del duelo; simulador con hilos, JSONL y `--comparar`. Apareció y se corrigió un fallo latente de Delina, Wild Mage (d20 de 1–14).

Es la base del resto: cada fase posterior se valida re-simulando expediciones Rush.

### 0.1 Caché de consulta en el motor (Rush 2–3× más rápido) ✅ verificado como prototipo
**Causa medida:**
- `engine-consultas.js` ya cachea `stats()`/`kw()` durante las decisiones de la IA, pero carga en la posición 140 de `index.html`. Desde entonces ~20 módulos (`engine-lote-057` … `089`, `engine-reliquias-091`) envolvieron `P.stats` por encima, así que esa caché quedó enterrada.
- Cada `stats()` externo dispara ~10 `sources()` y **~225 `blanked()`** en Rush (150 en clásico). Cada uno recorre todo el campo, así que el coste crece con el cuadrado de los permanentes.
- En Rush hay más permanentes porque juegas una tierra cada turno: **89 ms por turno, frente a 44 en clásico**.

**Solución** (implementada en `assets/js/engine-rendimiento-092.js`):
- Nuevo módulo `assets/js/engine-rendimiento-092.js`, registrado **justo antes de `run.js`**, después de `engine-fx-070.js`. Así queda como la capa más externa.
- Mientras dura una llamada externa a `stats()`, `kw()` o `blanked()` (consultas de solo lectura), memoriza `blanked(c)` por objeto y `sources(i)` por jugador, y lo descarta al salir.
- No guarda nada en `this.s`: el guardado no cambia.

**Medición del prototipo** (40 duelos Rush, misma semilla):

| | Original | Con caché |
|---|---|---|
| Rush | 69 s | **21,5 s** (×3,2) |
| Clásico | 27,5 s | 19 s |

En 99 de 100 duelos el estado final es **idéntico** (hash del `s` completo). El único que difiere también cambia entre dos ejecuciones del original (ver 0.2).

**Pruebas:**
- `tests/test_rendimiento_092.cjs`: 30 duelos Rush con semilla fija. Compara el hash del estado final con la caché activada y desactivada (bandera `MR.QUERY_CACHE = false`).
- Comprueba que `engine-rendimiento-092.js` es la última envoltura de `stats`. Prueba de orden: ningún script cargado después redefine `P.stats`.

**Regla nueva para `AGENTS.md` y `docs/GUIA-DESARROLLO.md`:** los `engine-lote-NNN.js` siguen yendo antes de `engine-fx-070.js`, y `engine-rendimiento-092.js` siempre queda inmediatamente antes de `run.js`.

**Beneficio extra:** la IA también «piensa» más rápido en el APK.

### 0.2 Duelos reproducibles: quitar `Math.random()` del motor
Hay 5 usos que no pasan por el generador con semilla del duelo, así que el mismo duelo con la misma semilla puede terminar distinto:
- `engine-c8-c19-035.js:1915` y `:1943`
- `engine-lote-081.js:961` y `:1202`
- `engine-lote-089.js:54`

**Cambio:** usar el RNG del duelo (`this.rnd` o equivalente serializable).
**Prueba:** el mismo duelo dos veces debe dar el mismo hash de estado. Hoy falla al menos con la semilla 25 (Thorin contra Loki).

### 0.3 Simulador como herramienta oficial
Ya están en el repo `tools/simular-expedicion.cjs` y `tools/analizar-simulacion.cjs`. Mejoras:
- Salida incremental (JSONL, una línea por expedición), para ver resultados parciales.
- Paralelismo con `worker_threads` (`--hilos N`).
- **Pares de semillas:** el modo `--comparar <loaderBase>` juega las mismas semillas sobre la base y sobre el lote, y reporta las diferencias de los indicadores.
- Rush por defecto; el clásico solo con `--clasico`.
- Indicadores fijos del informe (ver §Indicadores) y un resumen legible en Markdown.

**Criterio de cierre de la Fase 0:** un lote de 88 expediciones Rush termina en el mismo tiempo que uno clásico de 66 en v0.2.91 (~9 min) o menos, y `validar.cjs` pasa.

---

## Fase 1 · v0.2.93 — Errores críticos

> **Estado: hecha en v0.2.93** (rama `antigravity/lote-093`, ver `CAMBIOS-v0.2.93.md`). Causas encontradas: 1.4 = pago con Fanatic of Rhonas (Feroz) en el pago interno de `P.pay`; 1.5 = daño de Electro sin jugador durante el combate y operación suelta de Glóin tras Rebatir. Pruebas en `tests/test_fase1_093.cjs` (0/14 en v0.2.92, 14/14 ahora) en lugar de `test_pago_reliquias_093.cjs`. **Cierre cumplido:** 0 excepciones en 2 094 duelos Rush (43 en la base) y «Pago == pantalla» 100 % en 398 duelos del simulador. Victoria relámpago se cumple en el 16 % de las victorias.

| # | Error | Archivos | Cambio | Prueba (falla en v0.2.92, pasa en v0.2.93) |
|---|---|---|---|---|
| 1.1 | **Las reliquias acumuladoras, Convergencia y Gana consistencia no pagan.** La pantalla muestra el oro y no se cobra | `assets/js/run.js` (`duelEnded`), `run-expediciones-20.js` | Pasar `duelRecords` a `Run.payout` en la cadena de `duelEnded` | `tests/test_pago_reliquias_093.cjs`: con Abono=80 y Convergencia, el oro cobrado y los sobres son iguales a `quoteReward(...)`. Además, un invariante general: **pago real == pantalla** en 20 duelos simulados con todas las reliquias |
| 1.2 | **Vinebred Brawler traba el duelo** (única carta con «debe ser bloqueada si es posible» en el pool) | `ai.js` (`chooseBlocks`), `ui-duel.js` (`recoverAI`) | `chooseBlocks` cumple primero los bloqueos obligatorios. `recoverAI` construye un bloqueo legal mínimo si `{}` es rechazado | Duelo de laboratorio: atacante Brawler contra un defensor IA con 1 criatura. `declareBlockers` acepta el bloqueo y el duelo avanza. Repetir con `recoverAI` |
| 1.3 | **Contador de turnos:** Victoria relámpago (≤3) y el bono base «≤5 turnos» son imposibles, porque `s.turn` suma ambos jugadores | `run-tienda-070.js`, `run-expediciones-20.js` | Ayuda `Run.ownTurns(turn, first)`. Reliquia: «tu 5.º turno o antes». Bono base: «tu 6.º turno o antes». Ajustar los textos | Unitarias con `turns`/`first` límite. El simulador debe mostrar >0 % de cumplimiento |
| 1.4 | IA: «Acción ilegal … play … targets []» (~0,5 % de los duelos) | `ai.js` / `ai-artifices-024.js` | Reproducir con las semillas del simulador e identificar las cartas. Que `bestPlay` descarte jugadas que el motor rechaza | Las semillas reproducidas terminan sin excepción |
| 1.5 | Error esporádico `Cannot read properties of undefined (reading 'field')` | por localizar | Reproducir con semilla y traza completa | Semilla reproducida sin error |

**Criterio de cierre:** 200 duelos Rush del simulador sin excepciones ni bloqueos y el invariante pago == pantalla al 100 %.

---

## Fase 2 · v0.2.94 — Economía: cerrar el bucle de venta

> **Estado: hecha en v0.2.94** (rama `antigravity/lote-094`, ver `CAMBIOS-v0.2.94.md`). Decisiones de David: la tienda ya no compra cartas (los sobres se abren al comprarse) y solo el Buhonero compra, como mucho 12 cartas por visita, a 1/2/5/10 🪙 con 40/60/90 🪙 de presupuesto por acto; sin frenar la progresión, por lo que las victorias rinden ×1,25 / ×1,6 / ×2,0 por acto. Ventas/ingresos 65,9 % → 4,1 %, expediciones ganadas 32 % → 33 %. Interés compuesto (2.4) y Pura cremita (2.8) sin cambios.

Objetivo: el oro vuelve a ser escaso y las decisiones de tienda importan.

| # | Tema | Cambio propuesto | Decisión pendiente de David |
|---|---|---|---|
| 2.1 | **Revender sobres da ganancia** (Tierras 40 → 83; Premium raras 110 → 142) | Precio de venta de sobrantes 1/3/8/15 🪙 por rareza, más un invariante: **ningún sobre revende por más del 60 % de su precio** | ¿Precio fijo bajo, o un % del precio de compra? |
| 2.2 | **Chatarra valiosa** (+15 fijos → ×8 en ventas) | +50 % sobre el precio de venta y +15 al rechazar una carta de recompensa | — |
| 2.3 | **Buhonero (1 🪙) frente a tienda (5–35 🪙)** | Opción A: solo el Buhonero compra cartas, con presupuesto. Opción B: igualar precios y quitar la venta del Buhonero | A o B |
| 2.4 | **Interés compuesto** paga en casi cada nodo y premia acumular | Una vez por acto, o 15 % del oro **gastado** en la tienda anterior | ¿Cuál de las dos? |
| 2.5 | **Rey de los juegos III** a 135 🪙 en tienda | 200+ 🪙, o solo como recompensa de jefe | — |
| 2.6 | El filtro por acto de reliquias no filtra (`tier <= act + 2`) | `tier <= act + 1`: los niveles 2 desde el Acto I y los míticos desde el Acto II | — |
| 2.7 | La Forja siempre ofrece las mismas 3 tierras | Sortear con la semilla de la expedición entre las tierras afines | — |
| 2.8 | Pura cremita (6 raras/míticas por 30 🪙) | Volver a revisar con los nuevos precios de venta. Probablemente basta con 2.1 | — |

**Pruebas:**
- `tests/test_economia_094.cjs`: valor esperado de reventa de cada sobre (300 aperturas con semilla) por debajo del 60 % de su precio, con y sin Chatarra.
- Interés: una vez por acto (o según la opción elegida).
- Forja: dos semillas dan ofertas distintas.

**Validación con el simulador (Rush, 88 expediciones, política «normal»):**
- Ventas ≤ 25 % de los ingresos.
- Oro al terminar: mediana ≤ 300.
- La línea base sin ventas no cambia más de un ±10 %.

---

## Fase 3 · v0.2.95 — Balance de las reliquias existentes

Solo con la Fase 1 cerrada: hasta entonces las acumuladoras no pagan y no se pueden medir en expedición. Objetivo: **cada reliquia de estilo rinde ~20–35 🪙 por victoria** cuando se juega para ella. Las de condición rinden según su riesgo.

| Reliquia | Hoy (Rush, 🪙 por victoria) | Cambio |
|---|---|---|
| Abono pa mi huerto | 68, en el 100 % de las victorias | 15 🪙 solo por tierras **adicionales** (rampa, efectos), no la tierra de cada turno de Rush |
| Garras de Goreclaw | 35 | Mantener (vigilar) |
| Diezmo sagrado | 32 | Mantener |
| Beca académica | 19 | Mantener |
| Impuesto fúnebre | 17 | 20 por sacrificio |
| Bendición de la luz | 16 | 15 por ganancia |
| Chispas | 9 | 15 por instancia |
| Vuelven los muertos | 3 | 25 por carta |
| Corazón de herrero | 3 | 30 por Equipo |
| Mejor ni lo intentes | 0,1 | 40 por contrarrestar |
| Tope por duelo | 200 (nunca se alcanza) | 120 |
| Intocable | ~49 de valor esperado (la más rentable) | 80–100 🪙, o «sin recibir daño de combate» |
| Victoria relámpago | 0 | Tras 1.3, 200 🪙 en tu 5.º turno o antes |
| Mente Azul / Pureza / Pacto / Furia / Raíz | Pools de 43 a 209 cartas | «80 % de tus no-tierras del color», con recompensa escalada al tamaño del pool (azul > blanco/negro > rojo/verde) |
| Fuerza incolora | Imposible (35 cartas) | «Al menos 8 incoloras en el mazo» y ganar lanzando 3 |
| Peso pesado | 1 victoria en 88 expediciones | «Al menos 12 no-tierras de coste 5+» |
| Pequeños gigantes | Fácil (446 cartas) | Mantener o bajar a 75 🪙 |

**Mejora de interfaz necesaria:** mostrar en el HUD del duelo el oro acumulado por cada reliquia. Sin eso el jugador no puede «jugar para la reliquia». Cumplir `AGENTS.md` §6 (a11y/LCP si se toca `ui-*.js`) y la regla de memoria sobre los enganches de `ui-duel.js`.

**Pruebas:**
- Por reliquia: el disparo correcto y el valor con tope.
- El simulador con la medición de reliquias en duelos Rush (288 duelos) debe dejar cada acumuladora dentro de 15–40 🪙 por victoria.

---

## Fase 4 · v0.2.96 — Curva de dificultad de la expedición Rush

> **4.1 adelantado a la v0.2.94** (decisión de David): Smaug juega como jefe con su mazo de nivel 2. Victoria contra él 34 % → 48 %; muertes en el Acto I 41 % → 34 %.

| # | Problema medido | Opciones | Decisión pendiente |
|---|---|---|---|
| 4.1 | **Smaug (jefe del Acto I, Nv. 3) gana el 68 %**, frente al 14–17 % de Grimgrin y Doom. El 41 % de las expediciones muere en el Acto I | A) Reordenar los jefes. B) El jefe usa nivel = acto (Smaug Nv. 1 en el Acto I). C) Elegir el jefe de cada acto de un grupo calibrado | A, B o C |
| 4.2 | Los duelos normales del Acto II (63 %) son más difíciles que los del III (77 %) | Revisar los mazos Nv. 2 de los rivales y el crecimiento del mazo del jugador | — |
| 4.3 | Las élites no se sienten como un riesgo (84 % / 71 % / 64 % de victorias) | Élite = nivel del acto + 1, o +3 vidas | — |
| 4.4 | Mazos restringidos casi imposibles a 30 no-tierras en Rush | Se resuelve con los requisitos por porcentaje de la Fase 3 | — |

**Validación (Rush, 88 expediciones):**
- Ningún jefe por debajo del 45 % ni por encima del 85 % con la IA como jugador.
- La caída en el Acto I por debajo del 25 % de las expediciones.

---

## Fase 5 · Cierre — re-simulación completa e informe comparativo

- Re-ejecutar los lotes del informe original (normal, prudente, vendedor y medición de reliquias) sobre v0.2.96 con las mismas semillas.
- Publicar `docs/analisis-rush-v0.2.96.md` con la comparación de indicadores antes y después.
- Prueba de humo de la interfaz en el navegador:
  - pantalla de victoria == oro cobrado;
  - contador de reliquias en el HUD;
  - tienda con los nuevos precios de venta;
  - jefe del Acto I.
- APK y dispositivo según `AGENTS.md` §6, o indicarlo como verificación móvil pendiente.

---

## Indicadores (se reportan en cada fase)

| Indicador | v0.2.91 (medido) | Objetivo |
|---|---|---|
| Duelo Rush simulado (40 duelos, secuencial) | 69 s | ≤ 25 s |
| Duelos reproducibles con la misma semilla | 98–99 % | 100 % |
| Pago real == pantalla | ❌ (330 mostrado / 50 cobrado) | 100 % |
| Bloqueos o excepciones por cada 1.000 duelos | ~35 | 0 |
| Ventas / ingresos (Rush «normal») | 68 % | ≤ 25 % |
| Oro al terminar (Rush «normal», media) | 755 | ≤ 300 |
| Victoria contra el jefe del Acto I | 32 % | 45–85 % |
| Expediciones que mueren en el Acto I | 41 % | ≤ 25 % |
| Rango de 🪙 por victoria de las acumuladoras | 0–68 | 15–40 |

## Decisiones que necesito de David antes de cada fase

1. **Fase 2:** precio fijo bajo o porcentaje del precio de compra (2.1); papel del Buhonero (2.3); variante de Interés compuesto (2.4).
2. **Fase 4:** opción para Smaug y los jefes (4.1).
3. **General:** si el modo clásico se retira, cuándo hacerlo. El plan no lo toca, pero la Fase 0 ya deja el clásico como opción secundaria del simulador.
