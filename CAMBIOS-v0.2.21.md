# ManaRogue 0.2.21 — inventario de reliquias compacto

Problema: el HUD del duelo insertaba una fila flexible de iconos dentro del espacio estrecho del nombre. Al quedarse sin ancho, los iconos se apilaban y aumentaban la altura del HUD, comprimiendo los campos de ambos jugadores. Las capturas del usuario muestran esa columna de bordes dorados.

Se elimina la lista de reliquias de ambos HUD. Un solo botón lateral «Reliquias» muestra el número total de reliquias de la partida. Está posicionado fuera del flujo del HUD y tiene una franja reservada de 62 px junto a las tierras del jugador. El HUD queda fijado a 56 px de alto, o 48 px en ventanas de poca altura; el número de reliquias no puede hacerlo crecer.

El botón abre un menú con dos grupos: tus reliquias y las del rival. Cada entrada muestra icono, nombre y rareza; tocarla abre su descripción completa y la carta concedida si la tiene. Se puede volver a la lista o cerrar. El juego pausa el avance de la IA mientras se consulta el menú y continúa al cerrar, sin modificar su estado. Las animaciones de activación de reliquias señalan ahora el botón compacto.

La barra de expedición también sustituye la colección de iconos por un único botón. Las cartas permanentes concedidas por reliquias continúan en el campo, donde conservan sus reglas habituales; se retira únicamente el inventario pasivo del HUD.

No cambian catálogo, reglas, mazos, economía ni stock de tiendas. Se mantienen las correcciones anteriores. APK 0.2.21/código 23, mismo paquete, misma firma y mismo formato de guardado compatible; no se borran partidas.

Siete pruebas DOM nuevas verifican estructura constante del HUD con 0/1/8/25 reliquias, inventarios de ambos lados, las 25 descripciones, pausa/reanudación, ausencia de cambios en el estado del duelo, guardados con muchas reliquias, botón de expedición y límites de altura/espacio. La suite completa anterior se ejecuta además. No hubo instalación en Android físico; Chromium no pudo iniciarse por las restricciones del entorno.
