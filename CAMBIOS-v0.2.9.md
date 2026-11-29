# Cambios 0.2.9

- **Descendants' Path, carta que no comparte tipo:** ya no va al fondo de golpe. La carta revelada se muestra en grande con el motivo, el turno espera y aparece el botón «Enviar al fondo». Al pulsarlo, la carta se muestra al centro, se voltea y vuela hasta tu biblioteca. Si la carta sí comparte tipo y eliges no lanzarla, tiene la misma animación.
- **Lanzamientos desde efectos (Descendants' Path, Descubrir):** se anuncian en pantalla con un cartel «Lanzas sin pagar su coste · ⚡ Carta · por Descendants' Path · en la pila» y la carta brillando en el centro. El hechizo pasa por la pila, así que el rival puede responder con contrahechizos, y tú también cuando lo lanza el rival. El registro indica «gratis por …».
- Cuando el rival revela una carta que no comparte tipo, un aviso lo indica y se ve la misma animación hacia su biblioteca.
- 3 pruebas nuevas o actualizadas. Android: 0.2.9, código 11. Sin prueba en Android físico.

## Sobre B1

- El «Sobre de la colección» pasa a llamarse **B1**. El id interno `pk_coleccion` se conserva para no romper partidas guardadas.
- Su contenido es la lista B1 de David, limitada a las **61 cartas que ya existen en el juego** (31 en el hueco premium y 30 comunes). Cada carta aparece una sola vez.
- Las **99 cartas restantes** de la lista no existen todavía en el juego y están en `B1-PENDIENTES.txt`. Cuando se incorporen, basta con añadir sus ids al sobre.
- Las 41 cartas del sobre anterior que no están en B1 siguen en el juego (recompensas, tienda y otros sobres); solo salen de este sobre.

## Rarezas por casillas

- **B1 trae 8 cartas por apertura: 5 comunes, 2 poco comunes y 1 rara o mítica**, que se revela la última, con un destello naranja si es mítica. Siguen garantizadas dos criaturas de coste 3 o menos y no se repiten cartas.
- Las míticas salen por **peso relativo**, como las Ultra Raras del roguelike de referencia: con `mythicWeight: 0.5`, cada mítica sale la mitad de veces que cada rara.
- Se añade la marca `mythic: true`, que el validador comprueba y el importador rellena a partir de ahora. Las cartas actuales no la tienen porque el importador juntaba raras y míticas, así que hoy el hueco premium de B1 siempre es una rara.
- Los demás sobres (personales y por elemento) mantienen el formato de 5 cartas. Cualquiera puede pasar a casillas añadiendo `slots`.
- El visor del sobre muestra las cartas agrupadas por rareza. La apertura de 8 cartas se coloca en dos filas de cuatro.

## B1 definido por la lista completa

- B1 guarda ahora la lista completa de **160 nombres** (`names`). Cada carta de la lista que exista en el juego entra sola en el sobre, con su rareza. Las que aún no existen quedan pendientes y se muestran en el visor del sobre y en `npm run validar`.
- Hoy: **61 de 160 disponibles, 99 pendientes**. Al incorporar una carta pendiente, se suma a B1 sin editar el sobre.
