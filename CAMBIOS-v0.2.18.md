# ManaRogue 0.2.18 — bloqueo «Elige una carta»

Problema reproducido: el rival activa Thermo-Alchemist mediante `AI.next`/`AI.apply`; `activate` crea una decisión de habilidad para el jugador 1. Esa decisión se abre fuera de `engine.flush()`. El bucle de interfaz `pump()` solo mostraba decisiones del jugador 0 y retornaba para las demás. El duelo quedaba detenido con «Elige una carta» y «…», sin selector ni continuación.

Corrección: `pump()` resuelve las decisiones cuyo dueño es la IA mediante `autoChoose`, pasando por la misma ejecución, animación y guardado que las demás acciones. Las decisiones humanas se siguen mostrando y nunca se responden automáticamente, incluso en turno rival. El botón central ahora permite reabrir una decisión humana pendiente mediante «Elegir carta». El renderizador de selecciones comprueba que siga existiendo una elección humana antes de mostrarla.

Compatibilidad: paquete `com.david.manarogue`, versión 0.2.18, código 20, mismo certificado. Se conserva la clave `mana-rogue-v3` y `CONTENT_VERSION=0.2.17`: no se borran partidas de la entrega anterior. Un duelo guardado con la decisión IA pendiente se recupera al pulsar Continuar. La APK se instala encima de 0.2.17.

Pruebas nuevas: siete casos DOM con el bucle y las acciones de interfaz reales, sin piezas sintéticas: habilidad pendiente del Thermo-Alchemist rival; turno IA completo; restauración del duelo atascado; reabrir y resolver el descarte de Ultron; decisión humana durante turno rival; selector de biblioteca de la IA; reanudación de expedición 0.2.17 conservando cartas, monedas, alientos y progreso.

Además se verifican los controles Plan/Mayhem y las vistas de los 14 rivales de la entrega anterior. No cambia el catálogo, la economía, los mazos ni las reglas de las cartas. Se realizó verificación automatizada, no una instalación en Android físico.
