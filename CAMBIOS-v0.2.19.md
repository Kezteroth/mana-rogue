# ManaRogue 0.2.19 — paso final de Scorpion

Problema reproducido con la versión 0.2.18: tras morir una criatura, Scorpion abre un selector al terminar el turno; después de elegir objetivo y descartar por confabular, el duelo permanece en Main 2. Volver a terminar el turno repite el disparo. El marcador `b2EndPending` se guardaba sin una continuación que lo consumiera; algunas decisiones avanzadas solo vaciaban la cola de efectos.

La corrección conserva un paso final explícito con etapas identificadas. Los efectos avanzados, genéricos y clásicos se encolan una sola vez; una decisión puede suspenderlos y reanudarlos sin volver a generar los anteriores. El paso final continúa hasta el descarte por exceso de mano, la limpieza y el siguiente turno. Las decisiones avanzadas que solo vaciaban la cola ahora también reanudan un paso final suspendido. El máximo de mano se consulta directamente, incluido no tener máximo y el máximo ocho de Doctor Octopus.

Se recuperan los guardados antiguos con la elección final de Scorpion pendiente, tanto en selección de objetivo como en descarte. No se borra la expedición. El catálogo, los mazos, los avatares, la economía y CONTENT_VERSION=0.2.17 se conservan; la versión Android cambia a 0.2.19/código 21, con el mismo paquete y certificado.

Pruebas nuevas: trece casos de motor y dos recorridos DOM. Comprueban Scorpion con y sin muerte, dueño del disparo, otros disparos simultáneos, cadena Scorpion/Ultron, guardado/restauración, dos estados reales de 0.2.18, decisiones de IA, exceso de mano, límites de mano y disparos clásicos. La prueba DOM pulsa Fin, elige objetivo y descarta; verifica que se completa la ronda sin repetir confabular.

Se vuelve a ejecutar la suite completa de regresión. El resultado y las limitaciones de validación se indican en VALIDACION-v0.2.19.txt. No se realizó instalación en Android físico.
