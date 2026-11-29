# Estado del sobre de personaje C1 (Dr Doom)

100/100 cartas programadas (21 comunes, 34 poco comunes, 38 raras, 7 míticas) con los IDs de la especificación (`c1_001`…`c1_100`). Imágenes provisionales neutras, también para las 5 fichas y la cara B de `c1_070`. Sobre `c1` de tipo personaje, carta de personaje `c1_024`.

## Integración

- **Exclusividad**: las cartas C1 solo salen en el sobre `c1` o como recompensa al vencer al Dr Doom (ruleta con su mazo y elección de tres cartas de su sobre). No salen en sobres monocolor, B1/B2/B3, sobres genéricos de victoria, cartas sueltas de la tienda ni tiendas bonus. El sobre `c1` solo aparece en la tienda como sobre personal del Dr Doom.
- **Dr Doom**: personaje jugable (U/B/R) con la reliquia «Ejército de villanos» (empieza cada duelo con un Villano 2/1 con amenaza). Su carta de comandante es `c1_024`: «tu comandante» (`c1_029`) se refiere a ella cuando entra o ataca de verdad.
- **Inicio de partida (todos los personajes)**: una mítica al azar del sobre del personaje (rara si el sobre no tiene míticas), dos sobres del personaje y un sobre de expansión al azar. Después se abre el creador de mazos con solo esa carta seleccionada; las tierras básicas son ilimitadas.
- **Rivales**: todos los personajes jugables pueden aparecer como rivales en la expedición, salvo el que juegas. Usan su lista clásica (o, el Dr Doom, un mazo de C1) y crecen 20 → 25 → 30 cartas por nivel.

## Mecánicas nuevas (genéricas, en `engine-avanzado.js`)

Confabular, lanzar desde el cementerio tras descartar, jugar una tierra desde el cementerio, «tu segunda carta», Sagas, Planes (umbral de contadores), contadores de finalidad, fichas vinculadas a su fuente, ninjutsu, carta modal de dos caras, milagro, suspender, robo de control hasta fin de turno, copias que entran atacando, maná con daño, maná con varias opciones, «cuando descartas», «cuando muere una criatura» con su última fuerza, «cuando lanzas desde el cementerio», «cuando una habilidad tuya hace objetivo», mano máxima, criaturas rivales con −1/−1 y palabras clave condicionales.

## Aproximaciones

- 014: «controlar el próximo turno del rival» se modela como que el rival pierde su próximo turno (no lanza hechizos ni ataca).
- 027 y 033: los hechizos gratis se eligen uno a uno al resolver el Plan.
- 010: la copia al entrar usa el sistema de copias de B1 y toma también el nombre de la criatura copiada.
- 086: se copia una criatura del campo (no una carta del cementerio): toma fuerza, resistencia, palabras clave y habilidades activadas hasta tu próximo turno.
- 047: «cuando sacrificas esta criatura» no se dispara para ella misma (al sacrificarse ya no está en el campo); sí para las demás criaturas.
- 048: no puede sacrificarse a sí misma como coste.
- 053: cuenta las habilidades activadas con objetivo, no las disparadas.
- 078: copia la siguiente habilidad activada de un artefacto con habilidades del vocabulario común; no las de Tesoros ni de la colección clásica.
- 080 y 095: no se elige tipo de criatura; el maná de color sirve para cualquier hechizo de criatura.
- 091: el trabajo en equipo gira automáticamente las criaturas de mayor fuerza.
- 092: se exilia al final del turno o si fuera a morir; volver a la mano no está cubierto.
- 024: los descartes de tierra de un mismo efecto cuentan como un solo evento mientras el disparo no se ha resuelto.
- 046 y 057: el rival sacrifica automáticamente su artefacto de menor valor o su criatura no ficha más débil.
- 081: «juegas una tierra desde otra zona» cubre las tierras jugadas desde el cementerio (071).
- 015 nivel 3: la búsqueda muestra hasta 40 cartas distintas de la biblioteca.
- La carta boca abajo y las elecciones «puedes» de la IA se resuelven con su criterio de puntuación.
