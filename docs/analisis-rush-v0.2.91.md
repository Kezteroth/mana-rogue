# Mana Rogue v0.2.91 — Análisis de equilibrio del modo Rush: reliquias, oro y recursos

*Fecha: 2026-12-04 · Base: `origin/main` 207d7bf (v0.2.91) · Enfoque: Expedición Rush*

## 0. Cómo se jugó

No se puede «sentar» a un humano a jugar cientos de expediciones, así que construí un simulador sin interfaz que usa el mismo código del juego (`tests/load.cjs`: motor, contenido, `run.js`, `run-expediciones-20.js`, `run-tienda-070.js`, `engine-reliquias-091.js`). Cada expedición se juega completa:

- Armado de mazo automático: elige los 2 colores más fuertes de la colección y persigue las reliquias de mazo (pureza, Pequeños gigantes…) cuando es posible.
- Mapa, rutas, tienda (compra reliquias, sube de nivel, compra sueltas y sobres, vende sobrantes según la política), eventos (todos), descansos, mercader, recompensas y reliquias especiales (Ticket, Rey de los juegos).
- Duelos IA contra IA con `MR.AI` en ambos lados y formato Rush (mazo de tierras aparte).

| Lote | Expediciones | Qué mide |
|---|---|---|
| Rush «normal» | 88 | Jugador razonable: vende solo sobrantes fuera de color o repetidos |
| Rush «prudente» | 44 | No vende cartas y evita élites: línea base sin ventas |
| Rush «turista vendedor» | 44 | Alientos ilimitados y vende todo lo que no está en el mazo |
| Medición de reliquias en duelo | 288 duelos Rush | Todas las acumuladoras a la vez (no interfieren entre sí), 22 personajes × 3 niveles |
| Clásico (comparación) | 66 + 288 duelos | Solo para contrastar |

En total, 242 expediciones y ~3.400 duelos. Las herramientas quedaron en `tools/simular-expedicion.cjs` y `tools/analizar-simulacion.cjs`.

**Limitación importante:** el jugador es la misma IA que el rival, así que juega peor que una persona. Las tasas de victoria absolutas son pesimistas. Lo que sí es fiable son las **comparaciones**: entre jefes, entre actos, entre reliquias y entre fuentes de oro.

---

## 1. Errores encontrados (por gravedad)

### 1.1 🔴 Las reliquias acumuladoras no pagan nunca (pago ≠ pantalla)
`Run.duelEnded` (en `assets/js/run.js`, línea ~567) calcula el pago con `Run.payout(run, n, won, turns, tally, life)` **sin pasar `duelRecords`**. Por eso `Run.quoteReward` recibe registros vacíos y:

- las **10 reliquias acumuladoras** (Abono, Chispas, Vuelven los muertos, Mejor ni lo intentes, Corazón de herrero, Bendición de la luz, Diezmo sagrado, Beca académica, Impuesto fúnebre y Garras de Goreclaw) pagan 0;
- **Convergencia** no paga ni el oro ni el sobre;
- **Gana consistencia** no entrega copias.

Lo grave es que la pantalla de fin de duelo (`ui-duel.js`) sí llama a `quoteReward` con `s.runRecords`, así que **muestra el oro, pero el oro no llega**. Prueba reproducible: con Abono (80) y Convergencia en un duelo ganado, la pantalla muestra 330 🪙 y se cobran 50.

**Corrección:** que `run.js` pase el 7.º argumento (`Run.payout(run, n, won, turns, tally, life, duelRecords)`) o que el `duelEnded` de `run-expediciones-20.js` lo fuerce. Es una línea, y conviene añadir una prueba que compare `quoteReward(...).total` con el oro realmente cobrado.

> Nota: casi todo el oro de reliquias que aparece en las simulaciones de expedición de este informe sale de reliquias que **no** dependen de los registros del duelo: las de mazo, Intocable, Apuesta con fuego y Victoria relámpago. El valor real de las acumuladoras está medido aparte (§3.1).

### 1.2 🔴 Bucle de oro: comprar sobres y revender las cartas da ganancia
Valor medio de reventa de las 8 cartas de un sobre (sobrantes a 5/10/20/35 🪙 por rareza), en 300 aperturas por sobre:

| Sobre | Precio | Reventa | Reventa con Chatarra valiosa |
|---|---|---|---|
| Tierras | 40 | **83** | 203 |
| Aleatorio | 50 | 67 | 187 |
| Monocolor | 55 | 67 | 187 |
| Personaje (C1–C22) | 65 | 66–80 | 186–200 |
| Staples | 75 | 71 | 191 |
| Premium raras | 110 | **142** | 232 |
| Premium removal / equipos | 100 | 115 | 205 |

Casi todos los sobres valen más vendidos que lo que cuestan (solo Staples queda algo por debajo). Como cada reroll repone los sobres, el oro no tiene techo.

- Rush «normal» (vende solo lo que no usa): las ventas dejan **2.031 🪙 por expedición, frente a 968 de los duelos**.
- Rush «turista vendedor»: **16.102 🪙 en ventas** por expedición y termina con ~9.800 🪙 sin gastar.
- Con Chatarra valiosa las ventas pasan de ~480 a ~3.980 🪙 por expedición (×8).

**Corrección sugerida:**
- Bajar la venta de sobrantes a 1/3/8/15 🪙 por rareza, o que no supere el 30 % del valor de compra.
- Chatarra valiosa: +50 % sobre el precio de venta en vez de +15 fijos, o +15 solo al rechazar la carta de recompensa.
- Regla de diseño: **ningún sobre debería revenderse por más del 60 % de su precio**.

### 1.3 🔴 Vinebred Brawler puede trabar el duelo
La carta tiene «debe ser bloqueada si es posible». `AI.chooseBlocks` no conoce esa obligación y `declareBlockers` rechaza su bloqueo. El rescate de la interfaz (`recoverAI` en `ui-duel.js`) intenta `declareBlockers(1, {})`, que **también es ilegal**, así que el duelo queda en bucle. Pasa cuando atacas con la Brawler (Thranduil o cualquiera que la tenga) y el rival tiene una criatura que puede bloquearla. Ocurrió en el ~3 % de los duelos simulados, todos con esa carta.

**Corrección:** que `chooseBlocks` asigne primero los bloqueos obligatorios, y que `recoverAI` use un bloqueo legal mínimo cuando `{}` sea rechazado.

### 1.4 🟠 Victoria relámpago (≤3 turnos) y el bono base «≤5 turnos» son imposibles
`g.s.turn` cuenta **los turnos de ambos jugadores**. «Turno 3 o antes» equivale a ganar en tu 2.º turno. En 576 duelos medidos el mínimo fue el turno 6 y la media 12,7. Victoria relámpago (rara, 135 🪙) es una reliquia muerta, y el bono «⚡ Victoria relámpago (≤5 turnos)» de la recompensa base nunca se cumplió.

**Corrección:** medir en turnos propios (`ceil(turn/2)`) y fijar «tu 5.º turno o antes» para la reliquia y «tu 6.º turno» para el bono base.

### 1.5 🟠 El Buhonero compra cartas a 1 🪙 y la tienda a 5–35 🪙
`sellChalla` paga 1 🪙 (con tope de 15 compras), mientras que `sellSpareCard` paga por rareza en cualquier tienda. El Buhonero no tiene ningún sentido como comprador. Si se arregla el §1.2, conviene que el Buhonero sea **el único** que compra cartas, con su presupuesto limitado.

### 1.6 🟡 Errores menores
- **La Forja siempre ofrece las mismas 3 tierras** (`run-expediciones-20.js`, `genEvent` → `.slice(0, 3)` sin sortear).
- **Rey de los juegos III cuesta 135 🪙 en tienda**, lo mismo que cualquier rara, y te da una copia gratis de *cualquier* carta en cada Main 1. Su peso es bajo (0,10), pero cuando aparece decide la expedición.
- **El filtro por acto de reliquias no hace nada:** `tier <= act + 2` deja pasar todas las reliquias desde el Acto I.
- **El motor usa `Math.random()` en 5 sitios** (`engine-lote-081.js`, `engine-lote-089.js`, `engine-c8-c19-035.js`) en vez del RNG con semilla del duelo: el mismo duelo con la misma semilla puede terminar distinto.
- **La IA a veces juega una carta que el motor rechaza** («Acción ilegal … play … targets []», ~0,5 % de los duelos), y hay un `Cannot read properties of undefined (reading 'field')` esporádico. El watchdog probablemente lo destraba, pero conviene revisarlo.

---

## 2. Equilibrio de la expedición Rush

### 2.1 La curva de dificultad está invertida: Smaug es el muro
Los jefes son fijos (I Smaug, II Grimgrin, III Doom) y siempre usan su mazo de Nivel 3.

| Jefe | Intentos | Victorias del jugador |
|---|---|---|
| Acto I · Smaug | 162 | **32 %** |
| Acto II · Grimgrin | 37 | 86 % |
| Acto III · Doom | 29 | 83 % |

En el lote Rush «normal», el **41 % de las expediciones muere en el Acto I**, y 28 de esas 36 caídas son ante Smaug. Con alientos ilimitados, al jefe del Acto I se le gana solo el 24 % de los intentos.

**Propuesta:**
- Opción A: reordenar los jefes, con Smaug al final.
- Opción B: que el jefe use nivel = acto (Smaug Nv.1 en el Acto I, Nv.2 si lo encuentras en el II).
- Opción C: un «aviso de jefe» con su mazo visible gratis, y la recomendación de usar los consumibles del §5.

### 2.2 Duelos normales por acto
74,5 % (Acto I) · 62,9 % (Acto II) · 77,1 % (Acto III). El Acto II es el más difícil de los normales, porque los rivales suben a Nivel 2 antes de que tu mazo crezca. Las élites rinden igual o mejor que los duelos normales (84 % / 71 % / 64 %) y además dan reliquia. Hoy no se sienten como un riesgo.

### 2.3 Tamaño de mazo
En Rush, a 30 cartas el mazo necesita **30 no-tierras** más 15 tierras aparte. A partir del Acto II, construir mazos restringidos (mono-azul, Peso pesado, incoloro) se vuelve muy difícil.

---

## 3. Evaluación de las reliquias actuales

### 3.1 Acumuladoras en duelo (valor real, si el error §1.1 se corrige)
Oro medio por **duelo ganado** en Rush, con los mazos de los 22 personajes contra rivales de Nv. 1–3:

| Reliquia | 🪙 por victoria | % de victorias que pagan | Diagnóstico |
|---|---|---|---|
| Abono pa mi huerto | **68** | **100 %** | Demasiado fuerte y sin riesgo. En Rush cada turno juegas una tierra, así que es una renta fija igual al premio de ganar |
| Garras de Goreclaw | 35 | 72 % | Buena, algo alta para criaturas grandes |
| Diezmo sagrado | 32 | 61 % | Bien. Fichas = estilo claro |
| Beca académica | 19 | 55 % | Correcta |
| Impuesto fúnebre | 17 | 40 % | Correcta y de nicho |
| Bendición de la luz | 16 | 35 % | Algo baja |
| Chispas | 9 | 36 % | Débil para ser común |
| Vuelven los muertos | 3 | 12 % | Muy de nicho |
| Corazón de herrero | 3 | 9 % | Muy de nicho (~28 equipos en el pool) |
| Mejor ni lo intentes | 0,1 | 1 % | Casi muerta: pocas cartas de contrarrestar y la IA casi no las usa |

**El tope de 200 por duelo nunca se alcanza** (como mucho, 3 % de los duelos con Diezmo). No protege de nada.

**Propuestas:**
- **Abono:** pagar solo por tierras **adicionales** al juego normal (rampa, fetch, efectos), por ejemplo 15 🪙 cada una. Así premia un estilo en vez de ser una renta fija.
- Igualar todas en torno a **20–35 🪙 por victoria** para el estilo que piden: Chispas 15, Vuelven 25, Corazón 30, Bendición 15, Mejor ni lo intentes 40 por contrarrestar.
- Bajar el tope a 120 y mostrar el contador de oro acumulado en el HUD durante el duelo: es lo que hace que el jugador «juegue para la reliquia».

### 3.2 Condiciones de victoria
| Reliquia | Se cumple en | Valor esperado por victoria | Diagnóstico |
|---|---|---|---|
| Intocable (150) | 32 % de las victorias Rush | **~49** | La más rentable en la práctica, y se solapa con el bono base «Victoria intacta». Bajar a 80–100 o exigir «sin recibir daño de combate» |
| Apuesta con fuego (200 con ≤3 vidas) | 9 % | ~17 | Bien como apuesta. Un humano puede forzarla más; está bien |
| Victoria relámpago (200 en ≤3 turnos) | **0 %** | 0 | Rota por el contador de turnos (§1.4) |
| Convergencia (200 y sobre, 5 colores) | 4 % | ~7 | Aceptable como apuesta; además hoy no paga (§1.1) |

### 3.3 Reliquias de mazo
| Reliquia | Cartas que la cumplen | Resultado en simulación |
|---|---|---|
| Furia Roja | 173 no-tierras solo rojas | 72 victorias cobradas, la más rentable |
| Raíz Verde | 209 | 57 victorias, muy fácil |
| Pureza Blanca | 93 | 18 |
| Pacto Negro | 105 | 12 |
| Mente Azul | **43** | 14, muy difícil de sostener a 25–30 cartas |
| Fuerza incolora | **35** | 0: imposible en Rush (necesitas 20–30 no-tierras incoloras) |
| Pequeños gigantes (100, mv ≤3) | 446 | 30 victorias, fácil |
| Peso pesado (200, mv ≥4) | 277 | 1 victoria: inviable en Rush (curva imposible) |

**Propuestas:**
- **Escalar la recompensa según la dificultad del pool:** Mente Azul y Fuerza incolora deberían pagar más, o tener un requisito más blando.
- **Requisito por porcentaje:** «el 80 % de tus no-tierras», o «todas salvo hasta 3». Así son alcanzables en Rush a 30 cartas.
- **Peso pesado:** «al menos 12 no-tierras de coste 5+».
- **Fuerza incolora:** «al menos 8 incoloras en el mazo» y ganar lanzando 3 de ellas.

### 3.4 Reliquias de tienda y colección
| Reliquia | Diagnóstico |
|---|---|
| Chatarra valiosa | 🔴 Imprime oro (§1.2) |
| Interés compuesto | Media de 306 🪙 por expedición con ella. La tienda se regenera tras cada victoria, así que paga en casi cada nodo y premia **acumular**, justo lo contrario de lo que buscas. Pasar a 1 vez por acto, o pagar interés solo sobre el oro **gastado** en la tienda anterior (premia gastar) |
| Boostermania | Un sobre por victoria (~70 de reventa, ~190 con Chatarra). Fuerte por el bucle de §1.2 |
| Salieron gemelas, 2x1 | Bien en sí mismas, pero alimentan el bucle de venta |
| Scalper, La primera va por la casa, Pura cremita, Personaje garantizado, Los Michis | Correctas y de nicho. Pura cremita roza el bucle (6 raras/míticas por 30 🪙) |
| Rompe los límites | Correcta |
| Orbe del Oráculo | Débil: revelar rivales cuesta 5–8 🪙 sin la reliquia |
| Ticket de ensueño | Correcta. Como se consume, puede volver a salir (ok) |
| Rey de los juegos I/II/III | Divertidas. El III debería costar más (200+) o salir solo como recompensa de jefe |
| Ella es mi amiga Ghalta | Muy de nicho (solo Dinosaurios) |

---

## 4. Economía del oro en Rush

Expedición Rush «normal» (88 expediciones, media por expedición):

| Ingresos | 🪙 | Gastos | 🪙 |
|---|---|---|---|
| Venta de sobrantes | 2.031 | Reliquias | 830 |
| Duelos ganados | 968 | Nivel de tienda | 469 |
| Consuelo por derrotas | 53 | Sobres premium | 443 |
| Interés compuesto (si la tienes) | ~306 | Sobres | 390 |
| | | Cartas sueltas | 313 |
| **Oro al terminar** | **755** | **Reliquias por expedición** | **9,5** |

**Línea base sin vender cartas** (Rush «prudente», 44 expediciones):

| | Sin vender | Vendiendo lo que sobra | Vendiendo todo (alientos ilimitados) |
|---|---|---|---|
| Oro ganado por expedición | ~980 | ~3.050 | ~17.900 |
| Reliquias por expedición | 7 | 9,5 | 19,8 |
| Nivel de tienda medio | 2,4 | 3,6 | 5,5 (84 % llega a 6) |
| Oro al terminar | 143 | 755 | 9.785 |
| Expediciones ganadas | 29,5 % | 27,3 % | — |

**Dato clave:** gastar 3 veces más oro y tener un 35 % más de reliquias **no mejora la tasa de victoria**. Hoy el oro y casi todas las reliquias son económicos: te hacen más rico, pero no más fuerte en el siguiente duelo. Falta que el oro se pueda convertir en poder (consumibles, sellos y mejoras, §5).

Conclusiones:
1. **Sin el bucle de venta, la economía es razonable:** ~95 🪙 por victoria (50 base + ~45 de puntos y bonos). Comprar una reliquia por acto y subir 1–2 niveles de tienda cuesta lo que da la mitad de un acto. Eso está bien.
2. **Con el bucle, el oro deja de importar.** Llegar a nivel 6 y comprar todas las reliquias deja de ser una decisión.
3. **El oro sobra al final** (755 de media, ~9.800 con el bucle). No hay nada en qué gastarlo que cambie el resultado del siguiente duelo. Ahí está el hueco de diseño que mencionas.
4. Las reliquias acumuladoras, cuando paguen (§1.1), sumarán **~20–70 🪙 por victoria cada una**. Con 3–4 acumuladoras el ingreso por duelo se duplica, así que **hacen falta más sumideros**.

---
## 5. Nuevas formas de gastar oro

La idea central: hoy el oro compra **cosas** (cartas, sobres, reliquias, niveles). Falta que compre **decisiones, ventajas temporales y riesgo**. Ordenadas de más a menos recomendables:

### 5.1 Consumibles de duelo («Pociones» / Pergaminos) — sumidero principal
Una mochila de 3 huecos. Se compran en tienda (Nv. 1+) y en el Buhonero, y se gastan *antes o durante* un duelo.

| Consumible | Efecto | Precio orientativo |
|---|---|---|
| Elixir de vitalidad | +5 vidas iniciales en el próximo duelo | 25 |
| Pergamino de preparación | Mulligan gratuito sin perder carta | 20 |
| Mapa del explorador | Tu primera tierra entra en juego antes de robar la mano | 30 |
| Espejo adivino | Ves la mano inicial del rival | 15 |
| Frasco de maná | Una vez por duelo: añade un maná de cualquier color | 35 |
| Pólvora | 3 de daño a cualquier objetivo, una vez | 30 |
| Contrato de mercenario | Empiezas con una criatura 2/2 de tu color principal | 40 |

Por qué funciona: sumidero repetible y barato, siempre útil, que convierte el oro en **victorias** (y las victorias en más oro). Permite al jugador «comprar seguridad» antes de un jefe, que es el momento con más derrotas.

### 5.2 Apuestas de duelo (Mesa del corredor)
Antes de cada duelo puedes apostar oro a una condición. Si la cumples cobras el múltiplo; si no, lo pierdes (aunque ganes el duelo).

- Ganar el duelo: ×1,5
- Ganar sin bajar de 10 vidas: ×2,5
- Ganar antes de tu 7.º turno: ×3
- Ganar con un mazo restringido por reliquia: ×2 (combina con Pureza, Peso pesado…)

Tope de apuesta = 25 % de tu oro o 150. Es exactamente la filosofía «arriesga para ganar más», pero con oro en vez de alientos, y hace que tener oro guardado sea útil (**puedes apostar más**).

### 5.3 Mejorar reliquias (Taller del joyero)
Cada reliquia acumuladora tiene 3 niveles. Mejorar cuesta 60 / 120 🪙:
- Nv. 2: +50 % por disparo y tope ×1,5.
- Nv. 3: además paga la mitad aunque pierdas el duelo.

Convierte el oro en más oro a largo plazo (interés compuesto «ganado»), da profundidad a cada reliquia y te deja especializarte. Sumidero de mitad de expedición.

### 5.4 Sellos de carta (encantar copias concretas)
En la tienda (Nv. 2+) pagas por estampar un sello en **una copia** de tu colección:
- Sello de inicio (40): esa carta empieza siempre en tu mano inicial.
- Sello de eco (60): la primera vez que va al cementerio, vuelve a tu mano.
- Sello dorado (30): +10 🪙 cada vez que la lanzas en un duelo ganado (tope 40).
- Sello de ahorro (50): cuesta {1} genérico menos.

Le da al jugador un motivo para invertir en *su* mazo en vez de en más cartas, y hace que el mazo de cada expedición se sienta propio.

### 5.5 Comprar el camino
- Desvío (40): conecta tu nodo con un nodo adyacente que no estaba enlazado.
- Reclutar rival (20): vuelve a sortear los 5 rivales de un nodo de duelo.
- Soborno al jefe (escala: 150/250/350): el jefe empieza con −5 vidas.
- Hoguera pagada (60): en un mercader, recupera 1 aliento (además del descanso gratuito).

### 5.6 Préstamo del usurero (riesgo puro)
En el mercader: recibe 150 🪙 ahora; si no devuelves 200 antes de vencer al jefe del acto, pierdes 1 aliento máximo. Es un «modo agresivo» opcional que encaja con la idea de arriesgar.

### 5.7 Oro sobrante al final → progreso fuera de la expedición
Al terminar (gane o pierda), el oro que quede se convierte en «Fama» para el Salón de la Fama o en desbloqueos cosméticos (marcos, dorsos). Así nunca se siente desperdiciado, pero no tiene sentido acumular durante la partida si puedes convertirlo en victorias.

---

## 6. Reliquias nuevas que trabajan con estos sumideros

Pensadas para Rush y para la filosofía «arriesga para ganar recursos que luego usas en la expedición». Cada una genera o pide oro y empuja a gastarlo.

### Riesgo y apuesta
| Reliquia | Rareza | Texto propuesto |
|---|---|---|
| **Racha ardiente** | Poco común | Cada victoria consecutiva sin perder un aliento suma +15 🪙 a la siguiente (máx. +75). Una derrota la reinicia. |
| **Doble o nada** | Rara | Tras ganar un duelo puedes apostar su premio: si ganas el siguiente, cobras el doble de ambos; si pierdes, pierdes la apuesta. |
| **Pacto de sangre** | Poco común | Antes de cada duelo puedes empezar con −5 vidas. Si ganas así, +50 🪙. |
| **Corredor de apuestas** | Poco común | Las apuestas de duelo (§5.2) pagan +0,5 de multiplicador y tu primera apuesta fallida por acto se devuelve. |
| **Dieta de maná** (exclusiva Rush) | Rara | Por cada turno en que *no* juegues la tierra de tu mazo de tierras, acumulas 20 🪙 (se cobran al ganar). Premia mazos de curva baja y arriesgarse a quedarse corto. |

### Oro que se convierte en poder (tensión acumular ↔ gastar)
| Reliquia | Rareza | Texto propuesto |
|---|---|---|
| **Tesoro del dragón** | Rara | Tus criaturas obtienen +1/+0 por cada 250 🪙 que tengas al empezar el duelo (máx. +2). Guardar oro te hace más fuerte, pero no puedes gastarlo. |
| **Avaricia** | Poco común | Empiezas cada duelo con +1 vida por cada 100 🪙 que tengas (máx. +5). |
| **Mecenas** | Poco común | Cada vez que gastas 100 🪙 en la tienda, tu siguiente duelo empieza con una ficha 1/1 adicional. Premia gastar. |
| **Inversor** | Poco común | Cuando compras un sobre, recuperas el 30 % de su precio al ganar tu siguiente duelo. |
| **Tarjeta de socio** | Común | Cada 4.ª compra en la tienda es gratis (máx. 65 🪙). |

### Que conectan con los nuevos sumideros
| Reliquia | Rareza | Texto propuesto |
|---|---|---|
| **Cinturón del alquimista** | Poco común | +1 hueco de consumible y los consumibles cuestan un 20 % menos. |
| **Herramientas del joyero** | Rara | Mejorar reliquias (§5.3) cuesta un 40 % menos. |
| **Sello del gremio** | Poco común | Al obtenerla, pon un sello gratis en una carta. Los sellos cuestan 10 🪙 menos. |
| **Seguro de vida** | Rara | La primera derrota de cada acto no te quita un aliento; en su lugar pagas 100 🪙 (si no los tienes, pierdes el aliento). |
| **Soborno real** | Poco común | El jefe de cada acto empieza con −3 vidas por cada 100 🪙 que gastes justo antes de enfrentarlo (máx. −9). |

### Correcciones de reliquias existentes (resumen)
| Reliquia | Cambio |
|---|---|
| Abono pa mi huerto | 15 🪙 solo por tierras adicionales (no la de cada turno) |
| Chispas / Bendición / Vuelven / Corazón | Subir el oro por disparo para llegar a ~20–30 🪙 por victoria |
| Mejor ni lo intentes | 40 🪙 por contrarrestar; además paga si el rival pierde un hechizo por coste o tasa |
| Intocable | 80–100 🪙, o «sin recibir daño de combate» |
| Victoria relámpago | Contar turnos propios; «tu 5.º turno o antes» |
| Mente Azul, Fuerza incolora, Peso pesado | Requisito por porcentaje o por cantidad; recompensa escalada a la dificultad |
| Interés compuesto | Una vez por acto o sobre el oro gastado |
| Chatarra valiosa | +50 % del valor de venta en vez de +15 fijos |
| Rey de los juegos III | 200+ 🪙, o solo como recompensa de jefe |

---

## 7. Prioridad sugerida

1. **Arreglar el pago de reliquias (§1.1).** Una línea, y es el núcleo del rework.
2. **Cerrar el bucle de venta (§1.2)** y redefinir Chatarra valiosa. Sin esto, ningún sumidero tiene sentido.
3. **Vinebred Brawler / bloqueo obligatorio (§1.3).**
4. **Victoria relámpago y el bono «≤5 turnos» (§1.4).**
5. **Smaug en el Acto I (§2.1).**
6. Rebalance de reliquias (§3) con números objetivo de 20–35 🪙 por victoria.
7. Sumideros nuevos: primero **consumibles** (§5.1) y **mejorar reliquias** (§5.3); después apuestas (§5.2) y sellos (§5.4).
8. Reliquias nuevas (§6) por oleadas, acompañando a cada sumidero.

Después de los puntos 1 y 2 conviene repetir esta simulación (`node tools/simular-expedicion.cjs 88 normal 1 > r.json && node tools/analizar-simulacion.cjs r.json`) para fijar los precios de los sumideros con números reales.
