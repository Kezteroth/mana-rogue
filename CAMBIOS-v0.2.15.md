# ManaRogue 0.2.15 — nombres y arte integrado

Base: ZIP 0.2.14 entregado por David. `versionCode` 17; `versionName` 0.2.15.

## Contenido integrado

- B2: 160 cartas con nombres reales e imágenes completas de sus impresiones aprobadas.
- B3: 160 cartas, siguiendo en orden la última lista facilitada por David y los IDs de B3-ESPECIFICACION.txt.
- C1: 100 cartas de Villanos, incluidas las dos caras de Norman Osborn / Green Goblin.
- Las 15 cartas que conceden las reliquias usan nombres e imágenes oficiales.
- Tres caras posteriores y 40 fichas con imágenes completas. Las aventuras conservan la imagen de la carta completa con sus dos recuadros.
- 25 iconos de reliquia; cuatro sobres ilustrados (B1, B2 con Ashling corregida, B3, C1); tres avatares aprobados (Pantlaza corregido, primer plano de Grimgrin y el personaje de máscara de acero para la senda de Doom).

Son 478 caras nuevas oficiales y 32 recursos gráficos aprobados. El catálogo completo contiene 846 definiciones: 742 imágenes oficiales y 104 imágenes del prototipo heredado. Ninguna definición utiliza ya una imagen provisional gris.

## Integración sin cambiar las reglas

`assets/content/presentacion-oficial.js` aplica únicamente presentación sobre los IDs existentes. Los costes, estadísticas, subtipos, rarezas, efectos, filtros y claves de reglas se conservan. Las reglas avanzadas y sus simplificaciones son las de 0.2.14; consultar B2-ESTADO.md, B3-ESTADO.md, C1-ESTADO.md y RELIQUIAS-ESTADO.md.

`assets/data/official-art-manifest.json` registra nombres, imágenes, impresión y fuentes. No se consulta Internet durante el juego. Los recursos de las cartas están en `assets/art/cards/official-expansions/`; las ilustraciones aprobadas están en `assets/art/relics/`, `packs/` y `portraits/`.

Las imágenes de cartas son una única imagen completa, sin reconstruir su marco. Los sobres nuevos conservan su ilustración completa durante la animación. Las reliquias muestran su icono en inventario, tienda, recompensas y detalle; el detalle también muestra la carta concedida. Se conservó la transparencia de los 32 recursos ilustrados.

La reanudación de un duelo actualiza los retratos conocidos sin cambiar cartas, monedas ni progreso. Se corrigió el texto de selección de senda para reflejar el inicio actual con sobres y carta destacada, sin anunciar una reliquia inicial que ya no existe.

## Compilar y comprobar

```sh
npm test
ANDROID_SDK_ROOT=/ruta/al/android-sdk python3 build_apk.py
```

El script toma la versión de package.json. Requiere JDK, SDK Android 35 y build-tools. Conserva el paquete `com.david.manarogue` y la clave de desarrollo del ZIP base, para permitir actualizar la instalación compatible.

Pruebas adicionales: `tests/test_art_integration.cjs` compara los datos de juego con la base 0.2.14 y verifica todos los enlaces nuevos; `tests/test_art_dom.cjs` comprueba los renderizadores y la reanudación usando linkedom. Este último admite `MANAROGUE_DOM_MODULE` para indicar una instalación de linkedom.

Los ensayos de navegador reales no se pudieron completar en esta sesión: Chromium no pudo abrir su socket y el visor bloqueó URLs file://. No se realizó una prueba en Android físico. La validación efectiva queda registrada en VALIDACION-v0.2.15.txt.
