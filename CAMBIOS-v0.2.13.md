# Cambios 0.2.13

- **Sobre de personaje C1 y Dr Doom**: 100 cartas exclusivas (`c1_001`…`c1_100`) con sus efectos, sobre `c1` (5+2+1, mítica 0,5) y el personaje jugable Dr Doom (U/B/R, carta de personaje `c1_024`, reliquia «Ejército de villanos»). Las cartas C1 solo salen en su sobre o al vencer al Dr Doom (ruleta y elección); nunca en monocolor, otros sobres, tienda ni tiendas bonus.
- **Nuevo inicio de partida para todos los personajes**: una mítica al azar del sobre del personaje (rara si no tiene míticas), dos sobres del personaje y un sobre de expansión al azar (B1, B2, B3…). Al terminar de abrirlos se abre el creador de mazos con solo esa carta seleccionada; las tierras básicas son ilimitadas. Las listas clásicas de los personajes siguen existiendo como su mazo de rival y para el duelo libre.
- **Personajes jugables como rivales**: pueden aparecer en la expedición (salvo el que juegas), con mazos de 20 → 25 → 30 cartas por nivel.
- **Mecánicas nuevas genéricas**: confabular, lanzar desde el cementerio tras descartar, Sagas, Planes, finalidad, fichas vinculadas, ninjutsu, cartas modales de dos caras, milagro, suspender, robo de control temporal, copias atacando, maná con daño o con varias opciones y muchos disparadores nuevos. Detalle en `C1-ESTADO.md` y en la §26 de la guía.
- El generador admite sobres de personaje: `python3 tools/generar_sobre.py C1 --personaje=c1_024`.
- Corrección: exiliar un permanente por finalidad, fichas vinculadas o copias temporales ya no depende del exilio vinculado de otras cartas.
- Pruebas: `tests/test_c1.cjs` (23, con 60 duelos IA), `tests/test_sobres.cjs` lanza las 100 cartas de C1 y las pruebas de expedición usan `Run.useClassicDeck` cuando necesitan un mazo armado.
- Android 0.2.13, versionCode 15, mismo paquete y firma. Sin prueba en Android físico.
