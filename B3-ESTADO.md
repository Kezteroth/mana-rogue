# Estado del sobre B3

160/160 cartas programadas (55 comunes, 54 poco comunes, 39 raras, 12 míticas), sin pendientes. IDs exactos de la especificación. Imágenes provisionales neutras, también para las 22 fichas y las caras B.

## Archivos

- `B3-ESPECIFICACION.txt` y `B3-FICHAS.txt`: lista fuente y fichas.
- `python3 tools/generar_sobre.py B3`: genera `assets/content/b3.js`, las imágenes y el sobre `pk_b3`.
- `assets/content/b3-rules.js`: reglas por `rulesKey`, solo con el vocabulario común.
- `assets/js/engine-avanzado.js`: mecánicas nuevas, genéricas para cualquier sobre (ver su cabecera y la §25 de la guía).
- `tests/test_b3.cjs`: 30 pruebas. `tests/test_sobres.cjs` lanza además cada una de las 160 cartas.

## Mecánicas nuevas (disponibles para todos los sobres)

Maná híbrido (`2[MN]`), tierras que entran giradas, cartas de dos caras que se transforman (`back`), aventura de tipo conjuro, boca abajo (disfraz), Clases con niveles y estáticas por nivel, devoción y estadísticas dinámicas, proliferar, Pista/Sangre/Tesoro/Comida comunes, duplicar fichas y robos, velocidad, emblema de tentación, combates adicionales, maná que no se vacía, victoria alternativa, predecir, dragar, disparadores al ganar vidas, al sacrificar, al entrar permanentes, en cada mantenimiento, al girarse, al hacer daño de combate y al hacer objetivo a un rival, reanimar de cualquier cementerio, exiliar en lugar de morir, devolver a la mano en el paso final y duplicar disparadores de muerte.

## Aproximaciones

- A/V 01: la copia toma las habilidades activadas y el maná del permanente copiado hasta tu próximo turno; no copia sus estáticas ni disparadores.
- B/A 01: «Paga 1 y gira: agrega WU» se modela como «Girar: agrega W o U» (la misma ganancia neta de maná).
- B/R 05: el modo de indestructible afecta a tus criaturas, no a otros permanentes.
- A/R 06: el modo de contrarrestar no está implementado; están los modos de daño y de robar y descartar.
- N/R 06: el modo «el hechizo gana toque mortal y vínculo vital» no está implementado (el daño de hechizos no registra su fuente); crea el Diablillo.
- B/V 03: «elige dos» se ofrece como las seis combinaciones. «Prevenir el daño de un instantáneo o conjuro objetivo» previene todo el daño de instantáneos y conjuros a ti y a tus criaturas este turno. El sacrificio de encantamiento lo hace el oponente con su encantamiento de menor valor.
- N/V 10: dragar es una habilidad desde el cementerio (muele 3, vuelve a la mano y pierdes tu próximo robo), no un reemplazo en el momento de robar.
- V 08: predecir se hace desde la mano durante tu turno; se puede lanzar por 1G desde el exilio a partir del turno siguiente.
- Las copias de hechizos (velocidad 4 de B/A 06) y las copias de A/V 04 cuentan como fichas creadas para los duplicadores.
- Proliferar elige automáticamente: +1 a tus contadores +1/+1 y especiales y −1 a los −1/−1 rivales.
- B/N 06 y N/V 09 («cada otra criatura que muere») disparan una vez por grupo de muertes simultáneas.
- B 09 (cara B): «sale del campo» se dispara con las muertes.
- «Un jugador objetivo» que muele o revela (A/N 02, A 10, A/N 11, N/R 12) es siempre el oponente.
- N/R 12: las cartas exiliadas se pueden jugar hasta el final de tu próximo turno y con su coste normal (no con maná de cualquier tipo).
- Los disparadores «cuando sacrificas» cuentan los sacrificios de habilidades, costes adicionales, Tesoros, Pistas y Comida.
- A/N 05: se convierte en copia de la criatura exiliada hasta fin de turno conservando sus contadores.
- A/N 10: X se elige solo (cartas del cementerio hasta la resistencia del objetivo).
- A 04: cuenta los hechizos y habilidades activadas con objetivo, no los disparadores.
- R/V 05: el maná adicional de las fichas artefacto queda flotando, del primer color de la ficha.
- B/R 07: la carta boca abajo es visible para quien la controla y para la interfaz.
- Combates adicionales: el nuevo combate empieza justo después del anterior; R 08 resuelto en la segunda fase principal vuelve a una fase principal antes del combate.
- A/V 09: «ganas la partida o encuentro» gana el duelo.
- A/N 08: el oponente (IA) separa los montones dejando la mejor carta sola.
- A 01: el resto de cartas va al fondo en orden aleatorio.
