# Cambios — ManaRogue 0.2.17

## Plantel y avatares

Se retiran los personajes ficticios y sus cartas del registro y de los recursos de producción. Quedan 14 personajes: Doom, Pantlaza, Grimgrin, Arahbo, Namor, Smaug, Thorin, Timothar, Vivi Ornitier, Beorn, Ashling, Thranduil, Bard y Krenko. Solo Doom, Pantlaza y Grimgrin son seleccionables; los 14 pueden ser rivales de aventura. Los encuentros normales/élites excluyen al personaje del jugador.

Se incorporan los 12 avatares aprobados restantes y se conservan los de Doom y Grimgrin. Namor usa el último elfo acuático de piel clara; Smaug, el último dragón rojo de cuernos curvos, manteniendo transparencia. Los 14 retratos son WebP locales de 640 × 640.

Los jefes de los tres actos son Smaug, Grimgrin y Doom, con sus listas de nivel 3 y 20 vidas. Se reutilizan perfiles reales como copias independientes, sin convertir a los personajes jugables en jefes mediante mutación.

## Mazos y progreso

Se incorporan las 42 listas previamente planificadas, sin agregar cartas al catálogo. Cada rival tiene tres mazos completos de 20, 25 y 30 cartas, con 10, 20 y 20 vidas respectivamente. El nivel 1 tiene dos raras y ninguna mítica entre las cartas que no son tierras; el nivel 2 incluye al menos dos míticas distintas; el nivel 3 solo contiene raras/míticas, con tierras exentas.

Los niveles se reemplazan: nunca se concatenan los tres mazos. La secuencia global de victorias normales/élites es 1, 2, 2, 3, 3 y después continúa en 3. Las derrotas no la adelantan ni reinician; los jefes no cuentan. El nivel concreto se guarda en el nodo al entrar, para que los premios y la ruleta correspondan al mazo vencido aunque el siguiente combate ya tenga otro nivel.

El duelo libre conserva tres personajes seleccionables con sus mazos básicos de nivel 1. El primer rival tiene 10 vidas. Un avatar no instala una criatura gratis en el campo; su carta solo se juega cuando forma parte de un mazo. No se asignan reliquias iniciales automáticas.

## Depuración del catálogo

Se eliminan las 104 definiciones de demostración, sus imágenes y la dependencia de sus tierras básicas. Quedan 742 definiciones reales, con imágenes completas locales. Headless Rider y el módulo de Zombis usan la ficha oficial `bt_zombie` en lugar de la ficha retirada `t_zombi`. Se renuevan los catálogos auxiliares del importador y se retiran los sobres vacíos o ficticios. Permanecen 11 sobres: B1, B2, B3, C1, Pantlaza, Grimgrin y cinco monocolor.

Las subcartas de Aventura creadas durante la partida heredan la imagen completa de su carta real, evitando un recurso de imagen ausente. Los sobres monocolor usan las esferas de maná del atlas.

## Guardado y compatibilidad

Por autorización del usuario, las partidas de versiones anteriores se borran al abrir esta actualización. Las partidas nuevas usan `mana-rogue-v3` y una versión explícita del catálogo. La APK mantiene paquete y certificado anteriores: `com.david.manarogue`, versión 0.2.17, código 19, mínimo Android 8/API 26 y destino API 35.

Se conservan las correcciones de Mayhem, los botones de habilidades y los precios de la entrega anterior.

## Verificación y límites

Consulta `VALIDACION-v0.2.17.txt` y `tests/resultado-v0.2.17.log`. La suite vigente separa las comprobaciones de producción de las piezas sintéticas usadas solo en pruebas aisladas de reglas; estas piezas nunca se incluyen en la APK. La prueba histórica de campaña del prototipo se conserva en `tests/legacy/` como referencia y fue sustituida por pruebas de los 14 personajes, sus 42 mazos y las vistas actuales.

Las simulaciones verifican terminación y serialización, no equilibrio estadístico. Las reglas conservan las simplificaciones documentadas en B2/B3/C1-ESTADO. No hubo prueba visual de navegador ni prueba en un Android físico.
