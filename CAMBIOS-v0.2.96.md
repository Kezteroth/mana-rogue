# Mana Rogue v0.2.96 — equipar visible, IA que equipa, Fury of the Horde, dados y habilidades en primer plano

Base: `origin/main` 4b2611f (v0.2.95).

Lo que pidió David:
- la opción de equipar no se ve durante la partida;
- la IA equipa poco a sus criaturas;
- Fury of the Horde no da el combate adicional;
- no hay animación al tirar dados;
- **toda acción de una habilidad debe mostrarse en primer plano, con su resultado**, para que el jugador sepa qué ha pasado.

## 1. Cambios

| # | Antes (v0.2.95) | Ahora (v0.2.96) | Archivo |
|---|---|---|---|
| 1 | El botón bajo un equipo ponía «Activar ①»; no se entendía que era equipar | El botón dice **«Equipar ①»** (y la etiqueta accesible, «Equipar <carta>») | `ui-duel.js` (`updateAbilityButton`) |
| 2 | Al pulsarlo se preguntaba «Elige una habilidad» con una única opción, «Equipar · {1}» (y el coste salía dos veces) | Si equipar es la única habilidad, **va directo a elegir la criatura** (Cancelar sigue ahí). La habilidad se llama «Equipar» y el coste se pinta aparte | `ui-duel.js` (`UI.actions.ability`), `engine-lote-096.js` |
| 3 | La IA lanzaba primero sus hechizos y a menudo se quedaba sin maná para equipar; al elegir criatura podía escoger una que no podía atacar ese turno | En la fase principal 1, si tiene un equipo sin poner y una criatura que puede atacar este turno (o que podría con la prisa del equipo), **equipa antes de lanzar hechizos** (la tierra del turno va primero). Al elegir criatura **prefiere la que puede atacar** (+ vuela, − defensor) | `engine-lote-096.js` |
| 4 | **Fury of the Horde** solo sumaba un combate que se consumía al *terminar* otro combate: lanzada tras atacar (en la principal 2, lo normal) el combate extra no llegaba nunca | Lanzada en la principal 2: endereza a los que atacaron, la fase vuelve a principal 1 → **combate adicional** → fase principal adicional. Lanzada en la principal 1: combate → principal adicional → combate adicional → principal 2 (CR 500.8, 505.1a) | `engine-lote-096.js` |
| 5 | **Full Throttle** en la principal 2 tenía el mismo problema | Da sus combates adicionales. *Limitación:* al final queda una principal 2 que la carta no da | `engine-lote-096.js` |
| 6 | Las tiradas de dado (Earth-Cult Elemental, Delina, Wild Mage) solo salían en el registro | **Dado d20 en primer plano**: gira, cae en el número y explica qué significa (con los tramos de la carta). El número es el mismo que usa el efecto: sale del azar con semilla del duelo y se reutiliza, así que la partida no cambia | `engine-lote-096.js`, `ui-habilidades-096.js` |
| 7 | Una habilidad disparada solo hacía temblar la carta (o un texto pequeño junto al avatar si era una reliquia); las activadas no avisaban de nada | **Cada habilidad** (disparada, activada, de reliquia o equipar) **se anuncia en el centro** antes de que cambie el tablero: la carta (o reliquia) en grande, quién la usa y el resultado en frases («3 de daño a…», «Smaug: −2 vidas», «Robas 1 carta», «Crea la ficha…», «… muere», «… se equipa a…», contadores, +X/+X…). Si deja una decisión a medias lo dice («Elige 1 permanente…»). Se salta tocando; en el modo rápido no aparece. Con muchas seguidas: tres paneles y una lista con el resto | `ui-habilidades-096.js`, `habilidades-096.css` (nuevos) |

- **Partidas guardadas:** el único estado nuevo es `s.l96CombatMain` (un número que vale 0 al empezar el turno). Las partidas antiguas siguen funcionando.
- **Azar:** sin cambios en la secuencia. El dado anunciado y el del efecto son la misma llamada a `g.random()`.
- **Prueba antigua ajustada:** `test_revision_cartas_089.cjs` exigía `avExtraCombats === 1` tras Fury, que era justo el estado que causaba el fallo. Ahora comprueba que queda un combate adicional y que empieza.

## 2. Pruebas

- **`tests/test_lote_096.cjs`** (nuevo), 8 escenarios:
  - Fury en la principal 2 y en la principal 1, con guardado y restauración JSON entre combates;
  - Full Throttle;
  - el dado de Earth-Cult coincide con el registro en 4 semillas;
  - etiqueta y eventos al equipar, con la criatura que puede atacar;
  - el Gavel conserva su etiqueta;
  - la IA equipa primero, y no se adelanta si nadie puede atacar.

  **En la base: 2/8** (solo pasan los dos de control). **Ahora: 8/8.**
- **`tests/test_habilidades_096_dom.cjs`** (nuevo, linkedom), 9 escenarios:
  - agrupación de eventos;
  - resumen en frases;
  - panel con carta, dado y resultado;
  - el dado termina en el número real;
  - tres paneles más una lista;
  - aviso de decisión pendiente;
  - modo rápido;
  - registro en `index.html`;
  - botón «Equipar».

  En la base no existe el módulo. **Ahora: 9/9.** Va en proceso propio dentro de `validar` porque es asíncrona.
- **Puerta de salida:** `node tools/validar.cjs --fichas-estrictas` → código 0.
- **IA con equipos** (40 duelos IA contra IA con mazos de equipos, misma semilla):
  - equipo puesto: **54 % → 66 %** de los turnos;
  - equipos activados: 164 → 205;
  - turnos con criatura pero sin maná para equipar: 289 → 172.
- **Fuera de `validar`:** `test_art_dom` OK. En la consola del navegador, 0 errores.

**Navegador** (servidor local, duelo de práctica sin guardar, 375 × 812):
- botón «Equipar ①» bajo la espátula, que va directo a elegir criatura;
- un solo panel «Equipar · Tú — +2 vidas, se equipa a Guerrero Elfo»;
- dado de Earth-Cult girando y cayendo en su número con el resultado;
- Fury en la principal 2 vuelve a «Main 1» con el combate disponible.
