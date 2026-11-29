# Sobre B1 — 160 cartas

El sobre anterior fue sustituido por B1 en 0.2.9. Desde 0.2.10, las 160 cartas de `LISTA-B1.txt` están incorporadas con sus imágenes completas, impresiones y reglas. La lista anterior de 96 permanece como referencia histórica en `LISTA-SOBRE-COLECCION.txt`; sus cartas continúan en el catálogo, sin entrar a B1 si no están en la nueva lista.

## Rarezas y apertura

55 comunes, 54 poco comunes, 39 raras y 12 míticas. Apertura: 5 comunes + 2 poco comunes + 1 rara/mítica, ocho cartas distintas, con dos criaturas baratas garantizadas. Se mantiene `mythicWeight: 0.5`: cada mítica tiene la mitad del peso de cada rara, no un 50 % de probabilidad. Inicialmente la mítica ocupa 6/(39+6) = 13,33 % del hueco premium; el ajuste por copias ya poseídas modifica la probabilidad durante una partida.

Míticas: Greymond, Avacyn’s Stalwart; Ocelot Pride; Mechanized Production; Namor the Sub-Mariner; Grave Titan; Rise of the Dark Realms; Timothar, Baron of Bats; Thorin, Company’s Leader; Warren Instigator; Doubling Season; Selvala, Heart of the Wilds; Chronicle of Victory. La marca `mythic` es independiente de `r:3`, que se conserva para las tablas de economía existentes.

Las demás rarezas se obtienen de la impresión solicitada. `printing` conserva los datos y `b1Member` identifica las 160 cartas. `b1Printings` fija exactamente qué impresión entra en B1, evitando que otra carta con igual nombre sustituya su imagen. Los otros sobres mantienen sus tamaños y reglas.

## Contenido y alcance

`assets/content/b1.js` reutiliza reglas existentes de 61 nombres y añade los 99 pendientes; también registra las variantes de impresión necesarias. `b1-tokens.js` añade 13 fichas oficiales. No se usa una imagen inventada como sustitución de una impresión oficial.

`engine-b1.js` extiende las operaciones y decisiones, las fuentes de maná, los costes, las zonas y las habilidades necesarias para el catálogo. Las pruebas específicas están en `tests/test_b1.cjs`. Los permisos de biblioteca/exilio, equipo, ciclo, tipo/color y costes adicionales son accesibles desde la interfaz y se guardan como JSON.

El motor sigue siendo una adaptación de Magic con ventanas de juego del prototipo y resolución automática de disparos. No ofrece prioridad universal ni orden APNAP configurable. B1 está listo para probar su progresión y balance en partidas reales; la validación automatizada no sustituye esa prueba ni una prueba en Android físico.
