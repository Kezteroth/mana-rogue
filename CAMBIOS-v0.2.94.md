# Mana Rogue v0.2.94 — Fase 2 del plan Rush: economía (+ Smaug como jefe de nivel 2)

Base: `origin/main` 6dff079 (v0.2.93). Plan: `docs/plan-ruta-rush-v0.2.92.md` (Fase 2 y punto 4.1 de la Fase 4).

Decisiones de David:
- Fuera la reventa de sobres: los sobres se abren al comprarse y la tienda ya no compra cartas.
- Solo el **Buhonero** de la ruta compra cartas: pocas (10–15), baratas y con un presupuesto acotado.
- Smaug, jefe del Acto I, con un mazo fuerte pero de **nivel 2**, no de nivel 3.
- Sin frenar la progresión: los recursos deben crecer a medida que avanza la expedición.

## 1. Cambios

| # | Antes (v0.2.93) | Ahora (v0.2.94) | Archivo |
|---|---|---|---|
| 2.1 | La tienda compraba cualquier carta sobrante a 5 / 10 / 20 / 35 🪙. Comprar un sobre y revender sus cartas daba más de lo que costaba (Tierras: 40 → ~80 🪙) | **La tienda no compra cartas.** Los sobres ya se abrían al comprarse (`Run.grantPack`): no hay sobres cerrados que revender | `run-economia-094.js`, `ui-run.js` |
| 2.3 | El Buhonero compraba a 1 🪙 con 15 🪙 de presupuesto, y la tienda pagaba hasta 35 veces más | **El Buhonero compra como mucho 12 cartas por visita**, a **1 / 2 / 5 / 10 🪙** (común / poco común / rara / mítica; las tierras, 1 🪙), con **40 / 60 / 90 🪙** de presupuesto en los actos I / II / III | `run-economia-094.js`, `ui-run.js` |
| 2.2 | Chatarra valiosa: +15 🪙 fijos por carta vendida | **+50 %** (redondeado hacia abajo) en cada venta al Buhonero, sin gastar su presupuesto; +15 al rechazar la carta de recompensa o pulverizar, como antes | `run-economia-094.js` |
| — | Recompensa de victoria igual en los tres actos (los multiplicadores 1,0 / 1,2 / 1,4 de `economia.js` no se usaban) | **Bono del acto: ×1,25 / ×1,6 / ×2,0** en los actos I / II / III, sobre la recompensa de la victoria (antes de los multiplicadores de reliquias). La derrota no cambia. Calibrado con el simulador para compensar la reventa eliminada: con ×1,0 / ×1,2 / ×1,4 las expediciones ganadas bajaban del 32 % al 23 % | `run-expediciones-20.js`, `run-economia-094.js` |
| 2.5 | Rey de los juegos III: 135 🪙 | **200 🪙** | `run-economia-094.js` |
| 2.6 | El filtro `tier <= acto + 2` no excluía nada (solo hay niveles 1 y 2) | Las reliquias de **nivel 2** no salen en la **tienda del Acto I**. Siguen pudiendo salir en tesoros, élites y jefes | `run-economia-094.js` |
| 2.7 | La Forja ofrecía siempre las 3 primeras tierras del catálogo | Sorteo con la semilla de la expedición | `run-expediciones-20.js` |
| 4.1 | Smaug, jefe del Acto I, con su mazo de nivel 3 | **Mazo de nivel 2** (`bossTier: 1`). Grimgrin y Doom siguen en el nivel 3 | `run.js` (`foeInfo`), `run-economia-094.js` |

- **2.4 Interés compuesto:** sin cambios. Sin la reventa hay mucho menos oro acumulado, y la simulación ya lo refleja.
- **2.8 Pura cremita:** sin cambios. Sus cartas ya no se pueden revender en la tienda.
- **Partidas guardadas:** si se guardó en mitad de una visita al Buhonero, esa visita conserva el presupuesto antiguo (15 🪙 a 1 🪙 por carta). No cambia ningún ID.

## 2. Simulación (Rush, 88 expediciones por copia, política normal, `--comparar`)

Mismas semillas (88 expediciones Rush, semilla 1000, 8 hilos, política «normal»):

| Indicador | v0.2.93 | v0.2.94 con ×1,0 / ×1,2 / ×1,4 | **v0.2.94 (final, ×1,25 / ×1,6 / ×2,0)** | Objetivo del plan |
|---|---:|---:|---:|---|
| Expediciones ganadas | 28 (32 %) | 20 (23 %) | **29 (33 %)** | no empeorar |
| Mueren en el Acto I | 36 (41 %) | 30 | **30 (34 %)** | ≤ 25 % (sigue en la Fase 4) |
| Victoria contra Smaug (jefe Acto I) | 34 % | 48 % | **48 %** | 45–85 % ✅ |
| Ingresos por expedición | 5 339 🪙 | 1 846 🪙 | **2 337 🪙** | — |
| Ventas / ingresos | 65,9 % | 4,1 % | **4,1 %** | ≤ 25 % ✅ |
| Oro al terminar (mediana) | 103 | 101 | **109** | ≤ 300 ✅ |
| Duelos ganados Acto I / II / III | 75 / 68 / 81 % | 69 / 60 / 73 % | **70 / 66 / 75 %** | — |
| Errores | 0 | 0 | **0** | 0 ✅ |

Gasto medio por expedición (v0.2.93 → v0.2.94 final):
- sobres: 794 + 861 → 162 + 270 🪙;
- reliquias: 1 001 → 859 🪙;
- niveles de tienda: 550 → 528 🪙;
- cartas sueltas: 468 → 240 🪙.

El oro de la reventa se gastaba sobre todo en sobres. Ahora se gasta en reliquias y en subir la tienda, y la colección crece algo menos (207 → 186 cartas al terminar) sin que la expedición sea más difícil de ganar.

## 3. Pruebas

- `tests/test_economia_094.cjs` (nuevo, en `tools/validar.cjs` tras `test_fase1_093.cjs`), 13 escenarios:
  - la tienda no compra cartas y los sobres se abren al comprarse;
  - precios, tope de 12 cartas y presupuesto por acto del Buhonero;
  - Chatarra valiosa;
  - tienda serializable y partidas antiguas a 1 🪙;
  - **invariante de reventa** (300 aperturas por familia de sobre, con y sin Chatarra: ninguno pasa del 60 % de su precio);
  - bono de acto ×1,25 / ×1,6 / ×2,0;
  - Rey de los juegos III a 200 🪙;
  - reliquias de nivel 2 fuera de la tienda del Acto I y presentes en el Acto II;
  - Forja con semilla;
  - Smaug de nivel 2.

  **En la base v0.2.93: 2/13.** Los dos que ya pasaban describen comportamiento que ya era correcto: los sobres se abrían al comprarse y las tiendas guardadas venden a 1 🪙 (**Comprobada**). **Ahora: 13/13.** El resto queda **Corregida**.
- `tools/simular-expedicion.cjs`:
  - las políticas «normal» y «vendedor» venden al Buhonero (primero las cartas más caras);
  - nuevos indicadores «Ventas / ingresos», «Ingresos totales» y «Oro final (mediana)».

- `tests/test_rework_091.cjs` y `tests/test_rework_091_dom.cjs` comprobaban la venta de sobrantes en la tienda (regla anterior). Ahora comprueban que la tienda la rechaza y avisa del Buhonero, y la Chatarra +50 % en la venta al Buhonero. 7/7 y 5/5.

**Puerta de salida:** `node tools/validar.cjs --fichas-estrictas` → código 0 (`test_fase1_093` 14/14, `test_economia_094` 13/13, enganches de interfaz OK).
Fuera de `validar`: `test_art_dom` OK, `test_fx_071_dom` 9/9.

**Navegador (vista previa local, sin tocar la partida guardada):**
- Buhonero: precios con Chatarra 1 / 3 / 7 / 15 🪙; la venta de una mítica deja «40 → 30 🪙 · 11 cartas»;
- pestaña Servicios de la tienda: sin venta de cartas y con el aviso del Buhonero;
- Acto I: la tienda solo ofrece reliquias de nivel 1;
- 0 errores de consola.

## 4. Versión

0.2.94 (`versionCode` 95) en `package.json`, `assets/js/ns.js` y `android/AndroidManifest.xml`.
