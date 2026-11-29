# Cambios 0.2.23 — animaciones de salida y menú principal

Base: código 0.2.22 entregado por David. Paquete `com.david.manarogue`, versión 0.2.23, código 25, mismo certificado. No cambian catálogo, reglas, mazos, economía ni el formato de guardado (`mana-rogue-v3`, `CONTENT_VERSION` 0.2.17): las partidas en curso se conservan.

## Cada carta sale del campo según su causa

| Causa | Animación |
|---|---|
| La mata una criatura: combate o lucha | **Se quiebra**: un destello de grietas desde el punto de impacto y la carta estalla en esquirlas de cristal que caen con brillos. |
| La mata daño que no es de combate (hechizo, habilidad, «pings») | **Explota**: la carta se pone al rojo, bola de fuego, onda expansiva, brasas, humo y una pequeña sacudida de la mesa. |
| Se exilia | **La absorbe un agujero negro**: se abre un remolino con núcleo negro, la carta gira en espiral hasta desaparecer y el agujero se cierra con un destello. Si se exilia desde la mano, el cementerio o la biblioteca, aparece un agujero pequeño sobre su pila. |
| Destrucción sin daño, sacrificio o resistencia 0 | **Se desintegra**: pierde el color y arde de arriba abajo con un borde de brasas mientras sube la ceniza. |

Cada efecto tiene su propio sonido sintetizado (cristal, explosión, ceniza, vacío) y vibración breve en la explosión. Con «reducir movimiento» del sistema se usa el desvanecimiento sencillo anterior.

**Cómo se decide la causa** — `assets/js/engine-causas.js`, la última capa del motor. No cambia ninguna regla: anota en cada carta quién le hizo daño por última vez en el turno (criatura o no) y añade `cause` al evento `die` (`creature`, `damage` o `destroy`). Los golpes de criatura se reconocen por el evento `strikes` que ya emiten el combate y las luchas. Un daño no letal seguido de una destrucción cuenta como destrucción, y un golpe de un turno anterior no se hereda.

## Menú principal e interfaz

- **Inicio animado**: cielo estrellado en movimiento, aurora suave, los retratos de los personajes flotando al fondo, chispas que suben, título con reflejo dorado y orbes de maná que respiran por turnos.
- Los cuatro botones «Sobre B1/B2/B3/C1 · ver contenido» pasan a ser **una fila de sobres ilustrados** con un brillo que los recorre; tocarlos abre el mismo visor.
- Los botones principales llevan icono, entran escalonados y el principal tiene un reflejo periódico.
- **Respuesta táctil** en todos los botones, sendas y reliquias: una onda de luz donde tocas, hundimiento suave y una vibración breve en los botones principales.
- **Transición** suave al cambiar de pantalla y entrada escalonada de las sendas.
- La versión del pie de página sale de `MR.VERSION` (en `ns.js`), que debe coincidir con `package.json`.

## Archivos

- Nuevo: `assets/js/engine-causas.js` (registrado en `index.html` tras `engine-cartas-022.js`), `tests/test_animaciones_023.cjs`.
- `assets/js/ui-duel.js`: efectos `shatter`, `explode`, `dissolve`, `blackhole`, elección por causa y `UI.duelAct` (ejecuta una acción con sus animaciones; útil para pruebas).
- `assets/js/ui-core.js`: sonidos nuevos (ruido filtrado) y onda/vibración al tocar.
- `assets/js/ui-run.js`: nuevo inicio y transición de pantallas. `assets/css/style.css`: estilos de todo lo anterior.
- `assets/js/ns.js`, `package.json`, `android/AndroidManifest.xml`: versión 0.2.23 / código 25.

## Comprobación

- `tests/test_animaciones_023.cjs` (9): causas en combate, lucha, daño directo, destrucción, daño no letal + destrucción, turno posterior, exilio y guardado; en DOM, los cuatro efectos montan y retiran sus capas, y el menú conserva sus acciones, la versión y los sobres ilustrados. Integrada en `npm test`.
- Suite completa `npm test` y recorrido `tests/e2e.cjs` en Chromium sin errores.
- Capturas de los efectos fotograma a fotograma en Chromium (390×844). No hubo instalación en Android físico.
