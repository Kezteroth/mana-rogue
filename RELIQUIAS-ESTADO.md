# Reliquias relic25 — estado de implementación (0.2.14)

Fuente: «ManaRogue · Catálogo de 25 reliquias» (v1, 16-11-2026). Guía técnica: `GUIA-INCORPORACION.md` §5 y §27.

En 0.2.16 los precios se reducen a 20–45 monedas; ver `CAMBIOS-v0.2.16.md`. Desde 0.2.15 se usan imágenes oficiales y arte aprobado, sustituyendo las imágenes provisionales mencionadas en el registro histórico siguiente.

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `assets/content/reliquias.js` | Reescrito: 25 reliquias, 15 cartas auxiliares no coleccionables y la ficha Ángel 4/4 |
| `assets/content/personajes.js`, `personajes-c.js`, `rutas.js` | Sin reliquias iniciales, de jefe ni de élite |
| `assets/js/engine-avanzado.js` | Concesión por combate, mejoras de reliquia, duplicar F/R, cargas, biblioteca vacía, exiliar con vida, Aura reanimadora, Ángeles, vigilancia de cementerios, objetivo `graveAny`; «mirar atrás» en `creatureDies` |
| `assets/js/engine-efectos.js` | Atacar desde main1 abre el combate (disparos de comienzo de combate); fuentes de maná con varias opciones fusionadas |
| `assets/js/engine.js` | El duelo ignora reliquias desconocidas |
| `assets/js/run.js` | Ofertas por rareza/acto/peso, `needs`, migración, garantía de sobre de personaje, «Dos por uno», tolerancia a reliquias retiradas |
| `assets/js/cards.js` | Reliquia de personaje opcional; objetivos `graveAny`, `perm`, `ownPerm` |
| `assets/js/ui-core.js`, `ui-run.js`, `assets/css/style.css` | Rareza en tienda/recompensa, carta concedida en el detalle, aviso de la carta extra |
| `tools/generar_reliquias.cjs`, `assets/art/cards/relic25/` | Imágenes provisionales de las 16 cartas auxiliares/fichas |
| `tests/test_reliquias.cjs` (nuevo), `tests/fixtures-reliquias.cjs` (nuevo), resto de `tests/` | Pruebas nuevas; las antiguas dejan de depender de reliquias retiradas |

## Comprobaciones de entrega

| # | Comprobación | Resultado |
|---|---|---|
| 1 | Solo las 25 reliquias en catálogo, tiendas y recompensas; una partida antigua no recupera efectos retirados y conserva su progreso | ✅ 4 pruebas (registro exacto, rarezas y precios; personajes/jefes/élites; ofertas por acto sin duplicados; migración de inventario, tienda, recompensas, alientos y duelo guardado) |
| 2 | Una concesión por combate; recargar no duplica; el siguiente combate sí; con las 15: 10 permanentes + 5 cartas en mano | ✅ 3 pruebas (también: no se repone al destruirse, no entra al mazo ni a la colección, reglas normales de control y mareo) |
| 3 | Destruir un artefacto de reducción quita su descuento; dos descuentos se suman sin reducir símbolos de color; las de mano requieren lanzarse | ✅ 2 pruebas (sin costes negativos; las habilidades activadas no se reducen) |
| 4 | Valor de maná 3 frente a 4; multicolor acumula colores y valor; ficha normal y ficha copia | ✅ 1 prueba (incolora, rival y no criaturas no afectados) |
| 5 | Duplicación en un segundo combate del mismo turno; devoción; tres eventos de cementerio; Aura y criatura reanimada; Ángeles 4/4 | ✅ 4 pruebas (también combate del rival, atacar directamente, objetivo desaparecido, muertes simultáneas) |
| 6 | El artefacto de cargas roba 1 y luego 2; la criatura de biblioteca vacía solo gana al robar estando en el campo | ✅ 1 prueba (+ prueba de mano en la nº 3) |
| 7 | Todo reroll con Personaje garantizado ofrece un sobre de personaje con su precio | ✅ 1 prueba (120 rerolls, compra con la tienda abierta, no ofrecida sin sobres de personaje) |
| 8 | Dos por uno: una extra por carta pagada; nada por sobres, reliquias, compras fallidas, recursión ni recarga | ✅ 1 prueba (N compras → N extras) |
| — | Estabilidad | ✅ 80 duelos IA contra IA con combinaciones de reliquias en ambos lados, guardables |

`npm test` completo en verde (validador + 13 suites de Node + Python) y recorrido e2e en Chromium sin errores.

## Limitaciones reales

- Las cartas auxiliares usan nombres provisionales («Reliquia 001»…) e imágenes SVG generadas; el nombre y arte definitivos se vinculan por id sin tocar el comportamiento.
- El motor no tiene pila de prioridad completa: las cartas concedidas en el campo entran de una en una antes del primer turno y sus disparos se resuelven después en orden (por eso el Dios de la Forja sí ve entrar al Caballero 013).
- «Dos por uno» guarda la carta extra junto a la compra en la misma operación síncrona (`it.extra`); no hay transacciones con servidor porque el juego es sin conexión.
