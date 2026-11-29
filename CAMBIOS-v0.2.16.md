# ManaRogue 0.2.16

Base: código completo 0.2.15. Paquete com.david.manarogue, versionCode 18. Conserva recursos, cartas, rarezas e identificadores.

## Mayhem y habilidades

La comprobación canCastGrave omitía la instancia de carta al calcular el coste: comprobaba el coste impreso, aunque el lanzamiento sí sabía aplicar el alternativo. Se pasa la instancia tanto en esa comprobación como en la evaluación de respuestas desde el cementerio. Swarm puede ofrecerse y lanzarse con B al descartarlo ese turno; se conservan los tiempos de conjuro/destello y el vencimiento del permiso.

El detalle de cualquier permanente propio muestra sus habilidades genéricas, cada una con su botón y estado habilitado/deshabilitado. Se conecta a useAbility y al sistema existente de elecciones y objetivos. Los artefactos, encantamientos y tierras muestran también un acceso ✦. Los contadores de plan son visibles en el detalle. Esto hace accesible Villainous Syndication sin limitarse a las habilidades antiguas marcadas forage/activated.

Un botón Cementerio indica las cartas jugables, y el botón de lanzamiento muestra Mayhem y su coste. Las ventanas de trucos de combate también detectan las cartas jugables del cementerio.

## Economía

24 duelos IA con mazos clásicos, semilla 230–253: recompensa de victoria normal media 37,33 monedas, rango 24–64. Es una muestra de referencia, no una estimación de todos los estilos de juego. Se conservan las recompensas y se usa una referencia de compra de 40 monedas.

| Compra | Precio |
|---|---:|
| Sobre | 20 |
| Reliquia | 20–45, según potencia previa |
| Común suelta | 6–8 |
| Poco común suelta | 11–13 |
| Rara suelta | 19–21 |
| Mítica suelta | 24–26 |
| Rerolls sucesivos por tienda | 3, 5, 8, 12, 18, 25; luego 30, 35… hasta 50 |

40 monedas permiten dos sobres o cuatro comunes y el primer reroll. Una reliquia fuerte consume 40–45. Se preservan rareza, aparición por acto, garantías de sobres y las reliquias bloqueadas al refrescar.

La migración de tiendas antiguas cambia los precios de ofertas pendientes una sola vez y conserva monedas, colección, mazo, estado de compra, bloqueos y contador de rerolls. No concede reembolsos ni modifica compras pasadas.

## Verificación

Pruebas nuevas: test_update_016.cjs (Mayhem, Plan por menú y economía/migración) y test_update_016_dom.cjs (clic real de DOM, selección del Villano, aviso del cementerio y habilidades de 72 cartas). La suite habitual queda integrada en npm test. Para DOM se usa linkedom, con MANAROGUE_DOM_MODULE si no está instalado localmente.

No se afirma una prueba visual en navegador ni una ejecución en Android físico. Resultados de compilación y pruebas en VALIDACION-v0.2.16.txt.
