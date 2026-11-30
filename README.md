# Mana Rogue v0.2.70

> Guía de desarrollo (arquitectura, guardado, pruebas, firma y trabajo con agentes): [`docs/GUIA-DESARROLLO.md`](docs/GUIA-DESARROLLO.md). Las reglas obligatorias están en [`AGENTS.md`](AGENTS.md).

Proyecto Android de Mana Rogue con el motor, la interfaz y los recursos para jugar sin conexión. El paquete es `com.david.manarogue`, con código de versión 71 y Android 8 como mínimo.

- `assets/index.html` define el orden de carga. `assets/js/` contiene el motor y la interfaz, `assets/content/` contiene las cartas y `assets/art/` y `assets/audio/` contienen los recursos locales.
- `android/` contiene el manifiesto, la Activity Java y los recursos nativos. `tools/` y `tests/` contienen herramientas y pruebas del proyecto.
- `CAMBIOS-v0.2.70.md` describe la tienda por niveles, los temas y la integración de las animaciones de esta entrega.

### Abrir en el navegador

Desde esta carpeta, ejecuta `python3 -m http.server 8000 --directory assets` y abre `http://localhost:8000/`.

### Validar esta versión

```bash
npm ci
node tools/validar.cjs --fichas-estrictas
```

La comprobación estricta valida el catálogo y ejecuta las pruebas de tienda y efectos de v0.2.70. La suite histórica `npm test` conserva casos de expedición de versiones antiguas con expectativas desactualizadas. Consulta `docs/DIAGNOSTICO-TESTS-ANTIGUOS-E5.md`.

### Compilar para Android

Instala Python 3, un JDK y el SDK de Android con la plataforma 35 y Build-Tools 35.0.0. En Windows, ejecuta `compilar_apk.bat` desde la carpeta del proyecto. En Linux, ejecuta `ANDROID_SDK_ROOT=/ruta/android-sdk python3 build_apk.py`. El script genera `ManaRogue-Android-v0.2.70.apk` en la carpeta superior.

Para instalar tu compilación como actualización de una existente, coloca primero tu archivo de firma original en `android/development.keystore`. Si compilas sin ese archivo, el script crea una clave de desarrollo nueva para instalaciones limpias. La clave original se conserva por separado del código.

## Documentación histórica hasta la alfa 0.2.33

Roguelike de cartas sin conexión para Android 8 o superior. Hay 18 personajes, 7 seleccionables y 54 mazos de rivales independientes. El catálogo tiene 909 definiciones con imágenes completas locales (incluidas fichas, caras y auxiliares). B1, B2 y B3 tienen 160 cartas cada uno, C1 tiene 100, y C2/C3/C4/C5 tienen 50 cada uno. Los sobres comparten algunas cartas.

Doom, Ghalta, Pantlaza, Grimgrin, Iron Man, Ultron y Da Vinci son seleccionables. Los otros once son enemigos de aventura. Los rivales normales y élites excluyen al personaje que estás jugando. Los tres jefes siguen siendo Smaug, Grimgrin y Doom. Los 18 personajes cuentan con imagen local de perfil. Iron Man y Ultron usan las imágenes aportadas por el usuario; Da Vinci usa el avatar creado previamente.

## Activación y elección de objetivos — 0.2.33

Los botones de habilidad muestran su coste de maná y aparecen antes del texto en el detalle de la carta. Animate Dead abre directamente los cementerios que tienen objetivos válidos. Las cartas de los menús de objetivos se alinean en una cuadrícula.

## Tierras tribales — 0.2.32

Secluded Courtyard y Unclaimed Territory piden elegir un tipo de criatura del mazo al entrar. Ambas generan incoloro para cualquier coste y permiten maná de color al lanzar criaturas del tipo elegido. Secluded Courtyard también permite usar ese color al activar habilidades de fuentes criatura de ese tipo. El maná flotado conserva su restricción.

## Artefactos y navegación — 0.2.31

Iron Man, Titan of Innovation pide sacrificar un artefacto no criatura y permite buscar cualquier carta de artefacto del valor indicado. El importador conserva ambos tipos impresos de las criaturas artefacto.

La tienda tiene pestañas de Cartas, Sobres y Reliquias con sus acciones al pie. El botín encadena las categorías disponibles y ofrece el desglose de las ganancias por separado. Se puede volver al inicio desde el Salón de la fama y saltar directamente a la última carta de un sobre.

## Estadísticas de combate y sobres — 0.2.30

Los atacantes del rival conservan su espacio en el tablero y muestran su fuerza y resistencia durante el combate. El mercader reserva un sobre del personaje jugable en la primera tienda de cada acto. Con la reliquia «Personaje garantizado», ese sobre también aparece después de cada refresco, a precio normal. Reabrir la tienda conserva las compras hechas.

Las cartas de los sobres se revelan en una fila horizontal. Cada carta entra desde la derecha y queda centrada durante su revelación. Al terminar, puedes deslizar para revisar el contenido.

## Combate, maná y expediciones — 0.2.29

Al defender, puedes responder entre la declaración de atacantes y la elección de bloqueadores. Toca «Activar» en un Vehículo para tripularlo y luego «Elegir bloqueadores». Las decisiones previas al lanzamiento o al pago permiten cancelar.

Toca una tierra para girarla y dejar maná flotando. El autopago usa primero la reserva disponible y procura conservar los colores que pide tu mano. La reserva se vacía al cambiar de paso o fase, salvo el maná que un efecto conserve.

Las expediciones tienen tres ranuras locales. El guardado anterior compatible entra en la primera. Al terminar, se libera la ranura de esa expedición. El Salón de la fama conserva las victorias, el personaje, las reliquias, el mazo que entró al duelo final y sus récords. Los récords de una expedición iniciada en una versión anterior se empiezan a medir al actualizar.

El sobre C5 recupera la portada de Flaming Tyrannosaurus y Wakening Sun's Avatar. Zacama puede destruir criaturas artefacto con su habilidad.

## Ghalta y Pantlaza Naya — 0.2.26

Ghalta sustituye al personaje anterior y usa tres listas monoverdes con su nuevo avatar. Los mazos anteriores aún tenían cartas Naya; se adaptaron manteniendo la base verde y añadiendo sustituciones verdes o incoloras. Su sobre personal conserva el formato antiguo de cinco cartas y ahora se llama Sobre de Ghalta.

El nuevo Pantlaza mantiene el avatar aprobado y estrena C5: 50 cartas distintas, 16C/20U/10R/4M. Pantlaza, Gishath, Sauron y Zacama son las cuatro míticas. Las rarezas del sobre tienen una capa propia para no modificar los otros catálogos. C5 entrega ocho cartas por apertura (5C/2U/1R-M), con peso de mítica 0,5. Pantlaza empieza con dos C5, un B aleatorio y una mítica destacada. Ambos personajes son jugables y pueden aparecer como rivales, excluyendo al avatar del jugador.

Se añaden 38 cartas distintas y cuatro fichas oficiales; las doce cartas existentes se reutilizan. La lista original tenía dos impresiones de Kinjalli's Sunwing: se conserva la LCC y se añade Flaming Tyrannosaurus, que aparece con Wakening Sun's Avatar en la portada. Las seis listas nuevas/revisadas y las rarezas completas están en `C5-Mazos-y-Rarezas-v0.2.26.txt`.

Los tres niveles siguen siendo 20/25/30 cartas y 10/20/20 vidas. Las otras 48 listas se conservan. Las expediciones antiguas identifican al anterior Pantlaza como Ghalta al reanudarse, sin perder colección, mazo, oro ni progresión. Un duelo ya iniciado conserva sus cartas; los encuentros nuevos usan las listas nuevas. Un Pantlaza creado en 0.2.26 conserva su nueva identidad. El alias antiguo de su sobre no aparece como un segundo sobre en los menús.

Registros actuales: `content/c5.js` y `content/personajes-dinosaurios-026.js`, cargados después del contenido anterior y antes de construir las rutas. Reglas: `js/engine-dinosaurios-026.js`, antes de la capa de animaciones de causas. Presentación y compatibilidad de sobre: `content/arte-dinosaurios-026.js`. Metadatos: `data/c5-pool.json` y `data/enemy-decks.json`.

## Imágenes de personajes y sobres — 0.2.25

Se incorporan los perfiles de Iron Man, Ultron y Da Vinci y las portadas C2, C3 y C4. C2 combina Darksteel Angel e Improvisation Capstone; C3 combina Chrome Dome y Vibranium Mining Mech. C4 conserva el diseño de Da Vinci creado previamente. Los archivos aportados para los perfiles de Iron Man y Ultron se copian sin modificar; el encuadre de Ultron dentro del círculo se ajusta mediante CSS. Todas las imágenes están incluidas en la APK y funcionan sin conexión. Las partidas compatibles muestran el arte al reanudarse. No cambian cartas, rarezas, mazos, economía ni probabilidades.

## Artífices — 0.2.24

C2 corresponde a Iron Man, C3 a Ultron y C4 a Da Vinci. Cada catálogo tiene 16 comunes, 20 poco comunes, 10 raras y 4 míticas; cada apertura entrega 5 comunes, 2 poco comunes y 1 rara/mítica. La ranura superior conserva el peso de mítica 0,5 frente al peso 1 de rara. Las rarezas internas se ajustan al roguelike y pueden diferir de las impresas. Consulta `C2-C3-C4-Rarezas.md` para ver las 150 inclusiones y `C2-C3-C4-Listas-Usuario.txt` para las impresiones solicitadas.

Los tres personajes empiezan con dos sobres propios, un B aleatorio y el bonus mítico existente. Se incorporan 93 cartas distintas, una cara posterior y 12 fichas; otras 11 cartas se reutilizan. Los nuevos motores cubren artefactos, copias, Tópteros, Vehículos/tripular, Naves/estacionar, contadores especiales, fuentes de maná, permisos de cementerio/biblioteca, demostrar y paradigma. Las habilidades se usan desde el botón de la carta o su detalle. Los contadores también se ven en las miniaturas de artefactos.

Los nueve mazos nuevos usan la progresión 20/25/30 cartas y 10/20/20 vidas. Las listas están en `Mazos-Artifices-9-listas.txt` y `assets/data/enemy-decks.json`. Los 42 mazos previos se conservan. Los guardados compatibles y la firma de desarrollo se mantienen.

| Nivel enemigo | Cuándo aparece | Cartas | Vidas | Rarezas de cartas que no son tierras |
|---|---|---:|---:|---|
| 1 | Primer combate | 20 | 10 | Base original: mayoría comunes/poco comunes y dos raras; revisiones del usuario respetadas |
| 2 | Combates segundo y tercero | 25 | 20 | Base original: mezcla mejorada y dos míticas; revisiones del usuario respetadas |
| 3 | Desde el cuarto combate | 30 | 20 | Base original: raras y míticas; revisiones del usuario respetadas |

Son tres listas completas: el nivel 3 reemplaza al anterior. Las comunes/poco comunes incluidas expresamente por el usuario en la revisión 0.2.22 se conservan; no se heredan automáticamente de niveles previos. Las tierras están exentas del requisito de rareza. La progresión cuenta victorias normales/élites a lo largo de los tres actos; derrotas y jefes no la adelantan. Los jefes usan el nivel 3 y 20 vidas. El avatar no concede una criatura gratis: las cartas de personaje se juegan cuando forman parte del mazo.

La 0.2.18 conserva las partidas 0.2.17 y recupera las decisiones pendientes de la IA al reanudarlas. Solo se descartan los guardados más antiguos que ya eran incompatibles en 0.2.17. Las partidas se guardan y reanudan de forma automática. La firma de desarrollo y el paquete Android se conservan para instalar como actualización.

## Revisión de los mazos — 0.2.22

Se aplica literalmente `Mazos-14-personajes-42-listas-usuario.txt`: cambian Doom 2/3, Arahbo 1/2/3, Smaug 1/2/3 y Beorn 1. Las otras 33 listas conservan sus cartas y cantidades. Siguen siendo 20/25/30 cartas, 10/20/20 vidas y la progresión 1/2/2/3/3. Los jefes de Doom y Smaug usan sus nuevas listas de nivel 3.

Se añaden 15 cartas oficiales con imágenes completas descargadas de la impresión indicada en el archivo, dos fichas oficiales y dos caras auxiliares de hechizo. Las cartas que ya existían reutilizan sus reglas e imágenes actuales. Las impresiones anotadas de cartas existentes no crean duplicados ni cambian su rareza interna. B1/B2/B3 siguen teniendo 160 cartas y C1 100; las incorporaciones son cartas de mazo y pueden aparecer en la tienda general y recompensas que correspondan.

Las reglas incluyen Aventura, Augurio (barajar al resolver), Warp, costes alternativos, daño y Tesoros. Las habilidades activadas usan los botones existentes en el detalle; las cartas con permiso en el exilio se juegan desde su vista. Se corrige reanudar una Aventura cuando la elección de objetivo vuelve al motor. Los pasos finales siguen usando la continuación común que evita repetir disparos.

Los guardados 0.2.17–0.2.21 siguen siendo compatibles. Un duelo ya iniciado conserva el mazo con el que empezó; los nuevos encuentros usan las listas actualizadas. No se borran partidas. La APK mantiene el mismo paquete y certificado de desarrollo.

## Reliquias en un menú lateral — 0.2.21

El duelo muestra un solo botón «Reliquias» con contador, en el costado derecho junto a la fila de tierras. El inventario ya no se dibuja junto al nombre del jugador: los iconos no pueden apilarse ni aumentar la altura del panel. El HUD tiene altura fija y se reserva una franja de 62 px para el botón, fuera del área visible de las tierras.

El menú agrupa tus reliquias y las del rival. Cada entrada abre nombre, descripción, rareza y carta concedida cuando corresponde, con un botón para volver a la lista. El duelo se pausa mientras consultas ese menú y continúa al cerrarlo. El mapa, la tienda y las recompensas también usan un botón compacto para consultar las reliquias poseídas. Las reliquias ofrecidas para comprar o elegir siguen mostrándose como ofertas.

Se conservan todos los efectos, cartas concedidas y guardados. Las pruebas incluyen 0, 1, 8 y 25 reliquias y la consulta de las descripciones de las 25.

## Tienda y lectura de cartas en 0.2.20

Cada reroll ofrece cinco singles aleatorias del catálogo general permitido, con pesos de rareza y sin conservar el enfoque de la victoria. Excluye las cartas de la oferta anterior por nombre, para que otra impresión de la misma carta no parezca una renovación. El bonus de la ruta corresponde a la oferta inicial tras ganar. Salir y entrar conserva la oferta sin generar regalos ni refrescos gratuitos. Las reliquias bloqueadas y los efectos propios de reliquias siguen funcionando.

Las cartas crecen en mano, campo, tienda, recompensas, selección y editor; el detalle admite hasta 340 px. Las mesas muy pobladas permiten desplazamiento horizontal en lugar de reducir todas las criaturas a miniaturas. El sobre del teatro de premio queda limitado a 156 px, 36 % del ancho y 21 % del alto de la ventana, conservando la proporción; también se reduce su expansión al abrirse.

La partida actual se conserva. La comprobación de tamaños usa DOM y límites CSS; no sustituye una revisión visual en Android físico.

## Paso final corregido en 0.2.19

El paso final tiene una continuación guardable. Cada grupo de disparos se registra una sola vez; si Scorpion pide objetivo y después un descarte para confabular, resolver ambas decisiones continúa hacia la limpieza y el turno rival. No vuelve a Main 2 ni vuelve a disparar por pulsar Fin. También se cubren cadenas con Ultron, otros disparos finales y descarte por exceso de mano.

Se mantienen los guardados 0.2.17/0.2.18 y se recuperan las elecciones guardadas de Scorpion detectadas con el marcador antiguo del paso final. Las pruebas nuevas incluyen motor, clics de interfaz y dos instantáneas reales de un duelo 0.2.18.

## Corrección de decisiones 0.2.18

La interfaz resuelve automáticamente las decisiones de la IA, incluidas las habilidades activadas que abren un selector fuera de `engine.flush()`. Antes, una activación como la de Thermo-Alchemist podía dejar «Elige una carta» y un botón deshabilitado con puntos suspensivos. Ahora las decisiones humanas muestran un botón «Elegir carta» para recuperar el selector si se cerró o fue sustituido por otro modal. Se respeta el dueño de la decisión aunque no coincida con el jugador activo.

`npm run test:ui` reproduce el bloqueo anterior, comprueba el turno real de la IA y la reanudación de un guardado 0.2.17. El catálogo y su `CONTENT_VERSION` siguen siendo los mismos; solo cambia la versión de la aplicación.

## Contenido y controles

Los 14 personajes son Doom, Pantlaza, Grimgrin, Arahbo, Namor, Smaug, Thorin, Timothar, Vivi Ornitier, Beorn, Ashling, Thranduil, Bard y Krenko. Namor usa el elfo acuático de piel clara aprobado; Smaug usa el último dragón rojo de cuernos curvos. Se conservan los retratos previos de Doom y Grimgrin.

Se mantienen las correcciones 0.2.16: Mayhem permite jugar la carta descartada durante ese turno, las habilidades activadas tienen botones en el detalle y las tres filas del campo separan criaturas, artefactos/encantamientos y tierras. Los símbolos de maná usan el atlas de esferas; las cartas se muestran como imágenes completas. Las 25 reliquias y la economía continúan: sobres de 20 monedas, reliquias de 20 a 45 y refrescos desde 3 monedas.

No se asignan reliquias iniciales automáticas a los personajes. Las reliquias se obtienen durante la aventura.

## Editar contenido

`assets/content/personajes.js` contiene los perfiles y listas que usa el juego. `assets/data/enemy-decks.json` conserva el plan detallado con cantidades, rarezas y notas. `assets/art/portraits/` contiene los 14 avatares. Consulta `GUIA-INCORPORACION.md` e `INCORPORAR-CARTAS.md` para incorporar cartas con imagen completa y reglas soportadas.

`B2-ESTADO.md`, `B3-ESTADO.md`, `C1-ESTADO.md` y `RELIQUIAS-ESTADO.md` detallan las reglas y sus simplificaciones. Este motor no implementa todas las reglas e interacciones de Magic. Las simulaciones comprueban que las partidas terminan; no sustituyen pruebas de equilibrio con jugadores.

## Verificación y compilación de la alfa 0.2.33

```bash
npm install
npm test
ANDROID_SDK_ROOT=/ruta/android-sdk python3 build_apk.py
```

La suite vigente valida el catálogo depurado, rarezas y listas de los 42 mazos, progresión, rutas y recompensas, simulaciones de IA, reglas de cartas y reliquias, controles en DOM, borrado de guardados antiguos y guardado/reanudación de partidas nuevas. Las piezas sintéticas de laboratorio están aisladas en `tests/` y no se empaquetan en la APK. Las pruebas históricas del prototipo están identificadas en `tests/legacy/`.

Paquete `com.david.manarogue`, versión 0.2.33, código 35, mínimo API 26, destino API 35, Activity/WebView y SDK sin Gradle. No se probó en un Android físico ni se midieron FPS. Todas las imágenes necesarias están incluidas para jugar sin conexión.

Proyecto personal no oficial. Cartas, ilustraciones y marcas pertenecen a sus respectivos titulares.
