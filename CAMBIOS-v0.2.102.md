# Mana Rogue v0.2.102 · Expedición renovada

Base: v0.2.101 (6bd64df), con los catorce encuentros ilustrados.

## Ruta y recursos
- Rush sigue siendo el único modo de Expedición. Las básicas tienen su propio mazo con el mismo cupo, de 10 a 15 según el tamaño objetivo del mazo principal. La Forja redistribuye colores según el mazo activo, sin cambiar cuántas básicas tienes.
- Santuario da un retorno por retirar cartas y permite escoger una transformación. Los intercambios y pérdidas de los eventos respetan la legalidad del mazo; no convierten las básicas en relleno del mazo principal.
- La última fogata antes de Smaug se ofrece una vez: aliento si falta, o una carta común/poco común compatible con el maná disponible. Es posible volver al mapa antes de elegir; el premio no se repite tras recargar. No cambia el jefe.
- Biblioteca, Mercader, Portal, Pacto y Expansión ofrecen elecciones distintas, no un aumento uniforme de oro. También se revisaron los textos, recompensas y retornos de otros encuentros.

## Revisar el botín
- En los lotes grandes hay un resumen opcional: agrupa duplicados y sugiere hasta tres cartas. Se puede volver al teatro y abrir el sobre con su animación. No se agregan cartas al mazo ni se vuelve a adjudicar el botín.
- El inventario de la ruta agrupa reliquias por efecto; no cambia el orden interno ni el visor del rival.

## Rendimiento
- Las animaciones de fuerza/resistencia se mantienen. La interfaz agrupa sus recálculos de diseño y reutiliza cálculos de habilidades y flechas durante el mismo render.
- No se acortan efectos, no se retiran cartas visibles y no se cambia el motor de turnos.
- Versión Android 0.2.102, código 103. Sin migración destructiva de partidas.
