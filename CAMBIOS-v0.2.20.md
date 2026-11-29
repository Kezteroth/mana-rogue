# ManaRogue 0.2.20 — reroll y tamaños

## Tienda

El reroll anterior llamaba a `genShop` con el enfoque bonus anterior. Con conjuntos tribales pequeños podía mostrar la misma oferta. Ahora solicita una oferta general independiente de cinco singles, sin prioridad por afinidad ni etiquetas bonus/respuesta. Conserva los pesos de rareza, las restricciones de cartas no exclusivas y el límite de copias. Se excluyen las cartas anteriores por nombre frontal, no solo por ID, evitando que otra impresión de la misma carta aparezca como si fuera una renovación. Tampoco hay dos impresiones de la misma carta dentro de una oferta renovada.

La oferta bonus de seis cartas del enfoque se genera tras terminar las recompensas de una victoria. Salir y volver a entrar conserva la oferta en curso: no concede otro bonus ni un reroll gratuito. Un refresco pagado elimina el enfoque y genera cinco singles nuevas; los siguientes refrescos siguen siendo generales. No se añaden cartas a la colección por refrescar. Se mantienen precios, bloqueo de reliquias y efectos de las reliquias de tienda.

## Presentación

Se amplían las cartas de mano y campo según el espacio disponible; el máximo pasa a 128 px en mano y 132 px en el campo. Las criaturas pueden desplazarse horizontalmente cuando la mesa contiene muchas cartas, manteniendo un tamaño legible en vez de encoger para hacer caber todas. Las miniaturas de tierras y soportes aumentan ligeramente. La tienda, las ofertas y el editor usan cartas mayores, normalmente dos columnas en móviles; el detalle admite hasta 340 px.

El sobre grande de apertura/premio tiene un límite específico de min(36vw, 156px, 21vh). Su imagen se limita al contenedor y mantiene la proporción. La animación de apertura crece hasta 1,3 en lugar de 1,7. Los sobres normales de tienda y catálogo conservan sus tamaños.

## Compatibilidad y comprobación

Paquete com.david.manarogue, versión 0.2.20, código 22, mismo certificado y guardados mana-rogue-v3 / CONTENT_VERSION=0.2.17. No se borra la partida ni se regeneran compras al actualizar; el siguiente reroll usa las reglas nuevas. Se conservan las correcciones de Mayhem, decisiones de IA y paso final de Scorpion.

Pruebas nuevas: seis de tienda y cinco comprobaciones DOM/tamaño, incluido el clic real en refrescar. Se ejecuta la suite completa y se vuelve a comprobar la interfaz tras el ajuste final de escala en espacios pequeños. Los resultados están en VALIDACION-v0.2.20.txt. No se realizó instalación ni revisión visual en Android físico.
