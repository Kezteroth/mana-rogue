# ManaRogue 0.2.24 — Iron Man, Ultron y Da Vinci

## Contenido

- Iron Man (C2), Ultron (C3) y Da Vinci (C4): seleccionables y rivales de aventura. Retratos vacíos a petición del usuario.
- 17 personajes en total, 6 seleccionables, 51 mazos independientes y los mismos tres jefes.
- Dos sobres propios y un B aleatorio por nueva partida; se conserva el bonus mítico y el editor inicial.
- Cada nuevo catálogo de personaje contiene 50 cartas exactas. Una apertura entrega ocho cartas, no las cincuenta.
- 16 comunes / 20 poco comunes / 10 raras / 4 míticas por catálogo. Apertura: 5 comunes, 2 poco comunes, 1 rara o mítica. Peso de cada mítica: 0,5 frente a 1 de cada rara (probabilidad nominal de mítica 1/6 en esa ranura).
- 150 inclusiones en los tres sobres, correspondientes a 104 cartas distintas: 93 nuevas y 11 reutilizadas. Se añaden también una cara posterior y 12 fichas. Total del catálogo: 867 definiciones.
- 117 imágenes nuevas de cartas completas, fichas y cara posterior, disponibles sin conexión.

## Rarezas y mazos

Las rarezas son internas al juego, independientes de las impresas. Brudiclad y Krang pasan a raras. Triplicate Titan, Castle Doom, Spire of Industry, Getaway Barrel, Mirage Mirror, ambos Donatello, Co-Option Adjutant y Lady Octopus pasan a poco comunes. Las cartas compartidas conservan una única rareza y una única implementación.

Los tres mazos de cada rival son listas independientes: nivel 1, 20 cartas y 10 vidas con dos raras y sin míticas; nivel 2, 25 cartas y 20 vidas con al menos dos míticas distintas; nivel 3, 30 cartas y 20 vidas con hechizos raros o míticos. Las tierras están exentas. La progresión sigue contando combates ganados, no turnos ni actos: 1/2/2/3/3. El personaje del jugador se excluye de los rivales normales y élites. Las 42 listas anteriores permanecen intactas.

## Reglas e interfaz

Se añaden reglas de copia de permanentes y hechizos; fichas modificadas; Vehículos y tripular; Naves y estacionar; contadores de carga, película, fuego e ingenio; fuentes de maná de varios puntos y maná restringido; afinidad, improvisar y reductores; permisos de cementerio y biblioteca; demostrar, paradigma, sneak y estímulo múltiple.

Las cartas mantienen su imagen completa. Los artefactos de apoyo muestran sus contadores y el botón para activar. Las habilidades y decisiones usan el mismo sistema guardable del motor. La IA completa tripular en lugar de cancelar repetidamente una acción gratuita. Los permisos de jugar desde la biblioteca se consultan con el botón Biblioteca.

Se mantienen las animaciones de causas de salida, el menú lateral de reliquias, los rerolls de singles, el coordinador del paso final, Mayhem y los guardados compatibles desde 0.2.17. La aplicación conserva el paquete y certificado de desarrollo.

## Archivos de referencia

- C2-C3-C4-Listas-Usuario.txt: listas recibidas con las impresiones.
- C2-C3-C4-Rarezas.md: distribución completa de las 150 inclusiones.
- Mazos-Artifices-9-listas.txt: nueve mazos legibles.
- assets/data/c-pools-024.json: datos de los tres catálogos y cartas nuevas.
- assets/data/enemy-decks.json: las 51 listas de rivales.
- assets/content/artifices-024.js y personajes-artifices.js: registros.
- assets/js/engine-artifices-024.js y ai-artifices-024.js: reglas y soporte de IA.
- VALIDACION-v0.2.24.txt: resultados y límites de la comprobación.
