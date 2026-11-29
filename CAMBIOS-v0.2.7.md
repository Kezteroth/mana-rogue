# Cambios 0.2.7

- **5 desafíos por ruta.** Cada duelo del mapa ofrece 5 rivales distintos (los élites, 3), y cada uno anuncia la tienda bonus que se abre si lo vences. El jefe también promete una.
- **Tiendas bonus** definidas como datos en `assets/content/tiendas.js`: respuestas, aceleración, robo, instantáneos, conjuros, encantamientos, contadores, fichas, cementerio, colosos, voladoras, tierras y tribus (Dinosaurios, Zombis, Conejos, Soldados, Magos, Gatos, Guerreros, Dragones, Trasgos, Vampiros, Elfos, Héroes, Villanos). Se activan solas cuando hay 3 o más cartas que encajan. Ofrecen 6 sueltas del enfoque.
- **Tienda siempre disponible** desde el botón 🛒 del mapa; se renueva al completar el siguiente nodo. Los nodos de mercader del mapa se sustituyeron por tesoro y duelo.
- **Tras cada victoria:** ruleta de premio animada con cartas del rival vencido, sobre genérico automático y, al continuar, la tienda bonus de la ruta.
- **Primera tienda de cada acto:** regala el sobre del personaje.
- **Recorrido automático en Chromium** actualizado al paso «Inicio de combate» de la 0.2.6, que lo dejaba atascado.
- 59 pruebas del motor (4 nuevas) y las demás baterías sin cambios. Android: 0.2.7, código 9. Sin prueba en Android físico.
