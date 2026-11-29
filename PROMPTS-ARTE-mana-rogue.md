# Mana Rogue · Prompts de arte para iconos, banners y fondos

Para la versión 0.2.23. Lo genera una IA de imágenes, no el juego. Quedan fuera los avatares de personaje, los símbolos de maná y las cartas.

**Total: 132 imágenes.** Fase 1, el lavado de cara visible: **74**. Fase 2, el detalle: **58**.

## 1. Dirección artística: «Grimorio grabado»

Los iconos actuales (reliquias de la 0.2.15) tienen el aspecto típico de un juego de móvil gratuito: oro brillante, biseles, plástico y brillos. La propuesta va en la dirección contraria y encaja con la interfaz oscura y dorada del juego:

- **Técnica:** grabado a buril y tramado a pluma con tinta sepia, veladuras de gouache translúcidas y pan de oro solo en los bordes. Se ve el grano del pergamino y la línea es humana.
- **Referencia:** láminas de libros de emblemas, bestiarios y tratados de alquimia de los siglos XVI y XVII, como si cada objeto fuera un sello heráldico. Sin nombrar artistas vivos.
- **Paleta mineral, pocos colores:** lapislázuli, bermellón, malaquita, blanco hueso, negro humo, tierra de sombra y pan de oro. Los colores del juego: blanco = hueso y oro pálido, azul = lapislázuli, negro = humo con reflejo violeta, rojo = bermellón, verde = malaquita, incoloro = peltre y piedra.
- **Lectura:** un único objeto centrado, silueta clara, luz desde arriba a la izquierda, superficies mates, fondo transparente y sin marco (el marco lo pone el juego). Debe entenderse a 48 px.
- **Nunca:** texto ni números (la IA los escribe mal y el juego ya los pone), brillos de neón, renders 3D, insignias redondas ni estética de casino.

## 2. Cómo usarlo con la IA de imágenes

1. **Primero, una lámina de estilo.** Genera 3 o 4 reliquias (por ejemplo 006, 008, 015 y 022) y elige la mejor. Úsala como **imagen de referencia de estilo** en todas las demás (en Midjourney, `--sref` y una semilla fija; en otras IA, «style reference» o «image prompt»). Es lo que más ayuda a que las 132 imágenes parezcan de la misma mano.
2. Escribe los prompts **en inglés**: las IA de imágenes responden mejor. Abajo van en inglés con su nombre en español.
3. Cada prompt completo es el **bloque de estilo** de su tipo más la **línea del objeto**. El archivo `PROMPTS-ARTE-listos.txt` los trae ya unidos, uno por imagen, para copiar y pegar.
4. Pide **PNG con transparencia**. Si la IA no la permite, pide fondo gris liso uniforme (#808080) y se recorta después.
5. Las reliquias se reemplazan con el **mismo nombre de archivo**, sin tocar código. El resto (nodos, interfaz, banners…) son archivos nuevos: cuando los tengas, se conectan en el código. Hoy son emojis o texto.

## 3. Bloques de estilo (copiar tal cual)

**Iconos y sobres:**

```
Hand-crafted emblem in the style of an illuminated alchemical grimoire: fine copperplate engraving and etched cross-hatching in sepia-black iron-gall ink, layered with translucent gouache washes in a restrained mineral palette (lapis blue, vermilion, malachite green, bone white, soot black, raw umber) and sparing hand-applied gold leaf that only catches the light on edges and key details. Visible vellum grain, slight ink bleed, confident but imperfect human line weight. Flat, frontal, heraldic composition like a plate from a 16th-17th century emblem book or bestiary. Soft chiaroscuro lit from the upper left. Matte surfaces, no gloss. One single centered subject with a bold, instantly readable silhouette that still reads at 48 pixels, generous empty margin around it, isolated on a fully transparent background.
```

**Negativo para iconos** (si la IA admite prompt negativo; si no, añádelo como «Avoid: …»):

```
glossy, shiny, plastic, 3D render, CGI, bevel, embossed button, chrome, metallic gold gradient, neon, glow halo, lens flare, bloom, cartoon, chibi, kawaii, mobile game icon, free-to-play UI, casino, clip art, emoji, sticker, flat vector, drop-shadow badge, photorealistic, background scene, frame, border, circle badge, text, letters, numbers, logo, watermark, signature, cropped subject, several scattered objects
```

**Banners:**

```
Wide illustrated vignette in the same technique: fine copperplate engraving and cross-hatching with translucent mineral gouache washes (lapis, vermilion, malachite, bone, soot, umber) and sparing gold leaf, aged vellum grain, painterly atmospheric depth. Edges fall off into deep blue-black (#0b1116) so the image melts into a dark game interface. The central band stays calm and low in detail so a title can be placed over it. Cinematic but restrained, storybook-grimoire mood. No text, no letters, no frame, no border.
```

**Fondos:**

```
Full-bleed background in the same engraved-grimoire technique, very low contrast and mostly dark (values between #0b1116 and #1e2b35), muted mineral colors, soft vignette, no focal point competing with interface elements placed on top. No text, no letters, no frame.
```

**Negativo para banners y fondos:**

```
glossy, 3D render, CGI, neon, lens flare, oversaturated, cartoon, mobile game splash, casino, busy center, text, letters, numbers, logo, watermark, frame, border, photorealistic
```

## 4. Inventario y prompts por imagen

| Grupo | Fase | Cantidad | Formato |
|---|---|---:|---|
| Reliquias | 1 | 25 | 1024×1024 PNG con transparencia → .webp |
| Mapa de aventura: nodos y opciones de evento | 1 | 8 | 1024×1024 PNG con transparencia → .webp |
| Interfaz: economía, inventario y zonas del duelo | 1 | 14 | 512×512 PNG con transparencia (se mostrarán a 16–40 px: siluetas aún más simples) |
| Menú principal | 1 | 4 | 512×512 PNG con transparencia |
| Banners de escena | 1 | 15 | 1600×640 PNG (5:2), sin transparencia |
| Fondos | 1 | 5 | 1080×2340 PNG (vertical 9:19,5) |
| Marca | 1 | 3 | ver cada uno |
| Acciones del duelo y creador de mazos | 2 | 6 | 512×512 PNG con transparencia |
| Tiendas bonus (enfoques) | 2 | 24 | 512×512 PNG con transparencia |
| Habilidades (palabras clave) | 2 | 21 | 512×512 PNG con transparencia |
| Sobres sin ilustración | 2 | 7 | 1024×1434 PNG (5:7) con transparencia alrededor del sobre |
| **Total** | | **132** | |

### Reliquias · 25 · fase 1

Reemplazo directo: mismo nombre de archivo, no hace falta tocar código. Formato: 1024×1024 PNG con transparencia → .webp.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `relic25_001.webp` | 001 · Brilla en rojo (poco común) | a faceted vermilion red gem set in a plain hand-forged iron reliquary pendant, a small flame motif engraved on the setting, a single coin cut cleanly in half hanging beneath it (a discount) |
| `relic25_002.webp` | 002 · Brilla en verde (poco común) | a faceted malachite green gem set in a plain hand-forged iron reliquary pendant, an oak-leaf motif engraved on the setting, a single coin cut cleanly in half hanging beneath it |
| `relic25_003.webp` | 003 · Brilla en blanco (poco común) | a faceted bone-white opal set in a plain hand-forged iron reliquary pendant, a small radiant-sun motif engraved on the setting, a single coin cut cleanly in half hanging beneath it |
| `relic25_004.webp` | 004 · Brilla en negro (poco común) | a faceted onyx gem with a violet sheen set in a plain hand-forged iron reliquary pendant, a tiny skull motif engraved on the setting, a single coin cut cleanly in half hanging beneath it |
| `relic25_005.webp` | 005 · Brilla en azul (poco común) | a faceted lapis blue gem set in a plain hand-forged iron reliquary pendant, a wave motif engraved on the setting, a single coin cut cleanly in half hanging beneath it |
| `relic25_006.webp` | 006 · Bestialidad (mítica) | a primal totem of antler and boar tusk bound with green twine, a roaring boar head carved into the wood, a faint second engraved outline of the same totem offset behind it (doubled strength) |
| `relic25_007.webp` | 007 · Abono pa mi huerto (poco común) | a coarse burlap seed sack spilling dark rich soil, two young sprouts and one small smooth field stone tumbling out |
| `relic25_008.webp` | 008 · Dios de la Forja (mítica) | a monumental anvil with a hammer resting on it wreathed in vermilion flame, the rising flames shaping a horned divine silhouette above |
| `relic25_009.webp` | 009 · Chispas (común) | a flint and a curved fire-steel striker crossed, three bright vermilion sparks leaping from where they meet |
| `relic25_010.webp` | 010 · Loco de remate (rara) | a grinning cracked jester mask resting on an open book whose pages are completely blank |
| `relic25_011.webp` | 011 · Pareces político (rara) | an orator's brass speaking-horn wrapped in a ribbon heavy with red wax seals, a small fan of three cards spilling from its mouth |
| `relic25_012.webp` | 012 · Vuelven los muertos (poco común) | a cracked coffin lid sliding open, a skeletal hand reaching out holding a dark silk ribbon |
| `relic25_013.webp` | 013 · Si de muertos hablamos (mítica) | a black knight's great helm resting on a fresh grave mound, a thin stream of grave dust curling up from the visor slit |
| `relic25_014.webp` | 014 · Mejor ni lo intentes (poco común) | a raised white-gauntleted open palm in a halting gesture, a pale ring behind it swallowing a small shadow |
| `relic25_015.webp` | 015 · Ángeles fuimos (mítica) | a pair of folded white angel wings embracing a small plain halo, one loose feather drifting below |
| `relic25_016.webp` | 016 · Fuerza blanca (común) | a short war gonfalon on a staff, bone-white cloth with a pale-gold radiant sun embroidered on it, frayed swallowtail end |
| `relic25_017.webp` | 017 · Fuerza azul (común) | a short war gonfalon on a staff, lapis blue cloth with a curling wave embroidered on it, frayed swallowtail end |
| `relic25_018.webp` | 018 · Fuerza negra (común) | a short war gonfalon on a staff, soot-black cloth with a small bone skull embroidered on it, frayed swallowtail end |
| `relic25_019.webp` | 019 · Fuerza roja (común) | a short war gonfalon on a staff, vermilion cloth with a flame embroidered on it, frayed swallowtail end |
| `relic25_020.webp` | 020 · Fuerza verde (común) | a short war gonfalon on a staff, malachite green cloth with an oak tree embroidered on it, frayed swallowtail end |
| `relic25_021.webp` | 021 · Fuerza incolora (común) | a short war gonfalon on a weathered stone staff, pewter-grey cloth with an empty diamond outline embroidered on it, frayed swallowtail end |
| `relic25_022.webp` | 022 · Pequeños gigantes (poco común) | a tiny ant effortlessly lifting a boulder many times its size |
| `relic25_023.webp` | 023 · Peso pesado (poco común) | the armored head of a war elephant with a heavy iron counterweight hanging from a chain around its tusk |
| `relic25_024.webp` | 024 · Personaje garantizado (rara) | a sealed card pack wrapper stamped with a large red wax seal bearing a crowned profile portrait |
| `relic25_025.webp` | 025 · Dos por uno (rara) | two cards tied together with a ribbon bow, the front one face up with a blank illustrated frame, the back one face down |

### Mapa de aventura: nodos y opciones de evento · 8 · fase 1

Hoy son emojis (⚔️ 💀 👑 💰 ⛺ 💎 ❤️ 📜). Hay que conectarlos en el código. Formato: 1024×1024 PNG con transparencia → .webp.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `node_duel.webp` | Nodo · Duelo | two crossed short swords, plain worn steel with leather grips |
| `node_elite.webp` | Nodo · Élite | a horned skull-faced great helm with two crossed blades behind it |
| `node_boss.webp` | Nodo · Jefe | a heavy iron crown pierced by a long sword, a coiled dragon tail wrapped around the blade |
| `node_shop.webp` | Nodo · Mercader | a merchant's balance scale with a coin on one pan and a sealed card pack on the other |
| `node_rest.webp` | Nodo · Campamento | a small canvas tent beside a crackling campfire |
| `node_treasure.webp` | Nodo · Tesoro | an ironbound treasure chest with the lid ajar and a soft light spilling out |
| `event_rest_heal.webp` | Campamento · Descansar | a rolled bedroll beside embers that form the shape of a heart |
| `event_rest_study.webp` | Campamento · Estudiar | an open grimoire with a lit candle and a quill |

### Interfaz: economía, inventario y zonas del duelo · 14 · fase 1

Hoy son emojis o texto (🪙 ♥ 🛒 🎲 🔒 🔓 🎁 🎡 ✦ 📚 ⚰️ ↗). Hay que conectarlos. Formato: 512×512 PNG con transparencia (se mostrarán a 16–40 px: siluetas aún más simples).

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `coin.webp` | Moneda | a single thick hand-struck gold coin seen slightly from the side, a simple star stamped on its face |
| `heart.webp` | Aliento (vida de expedición) | a stylized anatomical-heraldic heart in vermilion with a small flame on top |
| `deck.webp` | Mazo | a neat stack of card backs bound with a leather strap |
| `shop.webp` | Tienda | a merchant's leather satchel with the flap open, a card pack peeking out |
| `reroll.webp` | Refrescar tienda | two carved bone dice mid-tumble |
| `lock_closed.webp` | Reliquia bloqueada | a closed heavy iron padlock |
| `lock_open.webp` | Reliquia sin bloquear | the same iron padlock with its shackle open |
| `gift.webp` | Regalo | a small parcel wrapped in parchment tied with red string |
| `wheel.webp` | Ruleta de premio | a small carved wooden wheel of fortune with spokes and a pointer |
| `points.webp` | Puntos del duelo | a four-pointed gold-leaf star spark |
| `relics.webp` | Inventario de reliquias | a small ornate reliquary box with its lid slightly open |
| `library.webp` | Biblioteca (mazo en juego) | a face-down stack of cards with a brass clasp |
| `graveyard.webp` | Cementerio | a small leaning tombstone with grass at its base |
| `exile.webp` | Exilio | a small swirling dark void with a violet rim, like a tiny black hole |

### Menú principal · 4 · fase 1

Iconos de los botones (hoy 🗺️ ✦ ⚔️ 📖). Formato: 512×512 PNG con transparencia.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `menu_continue.webp` | Continuar expedición | a folded travel map with a brass compass resting on it |
| `menu_new.webp` | Nueva expedición | a lit traveler's lantern hanging from a walking staff |
| `menu_practice.webp` | Duelo libre | two crossed wooden practice swords |
| `menu_howto.webp` | Cómo se juega | a closed grimoire with a ribbon bookmark |

### Banners de escena · 15 · fase 1

Cabeceras de pantalla. El juego escribe el título encima. Formato: 1600×640 PNG (5:2), sin transparencia.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `banner_act1.webp` | Acto I · Las Tierras Bajas | rolling lowland moors at dawn with a winding dirt road, leaning waystones and distant chimney smoke |
| `banner_act2.webp` | Acto II · El Paso Hundido | a sunken mountain pass drowned in mist, a broken rope bridge and crumbling stairs descending into a gorge |
| `banner_act3.webp` | Acto III · La Cumbre del Ocaso | a jagged summit at dusk crowned by a dark citadel, red-violet sky, a dragon silhouette circling far away |
| `banner_victory.webp` | Victoria | a war banner planted on a hilltop at sunrise, broken weapons scattered in the grass, warm golden light |
| `banner_defeat.webp` | Derrota | a fallen banner in the rain beside a cracked shield, the last embers of a fire dying |
| `banner_run_won.webp` | Expedición completada | a traveler's lantern set on a summit shrine at dawn, the whole winding road visible far below |
| `banner_run_lost.webp` | Expedición fallida | an extinguished lantern lying on a lonely road under an overcast sky, crows on a dead branch |
| `banner_rest.webp` | Campamento | a small campfire under a rocky overhang at night, a bedroll and an open book beside it |
| `banner_treasure.webp` | Tesoro | an opened ancient chest in a crypt alcove, soft light spilling over carved stone |
| `banner_shop.webp` | Mercader | a traveling merchant's cart-stall hung with lanterns, scales, wrapped card packs and curios |
| `banner_loot.webp` | Botín del duelo | a battle-worn table with coins, a sealed card pack and a few loose cards |
| `banner_wheel.webp` | Ruleta de premio | a large carved wheel of fortune with eight blank panels hanging in a candlelit tavern |
| `banner_challenges.webp` | Elegir desafío | a crossroads signpost with several blank weathered arrows, a different shadowy figure waiting on each road |
| `banner_elite.webp` | Encuentro de élite | a hulking armored silhouette standing in a torch-lit gateway |
| `banner_boss.webp` | Encuentro de jefe | a dusk throne room with an enormous shadow looming over an empty throne, a crown lying on the floor |

### Fondos · 5 · fase 1

Fondos de pantalla completa, muy oscuros. Formato: 1080×2340 PNG (vertical 9:19,5).

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `bg_map_act1.webp` | Mapa · Acto I | an aged dark vellum map of rolling lowlands seen from above, engraved cartographic hills, rivers and a compass rose |
| `bg_map_act2.webp` | Mapa · Acto II | an aged dark vellum map of a misty mountain pass seen from above, engraved ridges, a gorge and broken bridges |
| `bg_map_act3.webp` | Mapa · Acto III | an aged dark vellum map of a jagged summit range seen from above, engraved peaks and a citadel at the top |
| `bg_home.webp` | Menú principal | a night sky full of faint stars over a distant mountain road, delicate grimoire ornament fading at the edges |
| `bg_duel.webp` | Mesa de duelo | a dark oak tabletop seen from above with a faint engraved arcane circle in the center |

### Marca · 3 · fase 1

Icono de la app (hoy es un dibujo vectorial simple, android/res/drawable/ic_launcher.xml), emblema y pantalla de carga. Formato: ver cada uno.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `ic_launcher.png` | Icono de la app (1024×1024, motivo dentro del 66 % central) | an open engraved grimoire with a single four-pointed gold-leaf spark rising from its pages, on a deep blue-black ground (this one has a solid background, not transparent) |
| `emblem.webp` | Emblema del título (1600×800, transparente; el texto «Mana Rogue» lo pone el juego) | an ornamental heraldic crest frame of interlaced vines, a small grimoire and six tiny mana stones, with an empty horizontal ribbon in the middle for a title |
| `splash.webp` | Pantalla de carga (1080×2340) | a lone traveler with a lantern at the foot of a long road climbing toward a distant dusk summit, vast sky |

### Acciones del duelo y creador de mazos · 6 · fase 2

Hoy son texto/emojis (⚔ 🛡️ ✦ 🐾 ⛰️). Formato: 512×512 PNG con transparencia.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `act_attack.webp` | Atacar con todos | a single sword thrust forward with motion lines |
| `act_block.webp` | Bloquear | a round wooden shield with an iron boss |
| `act_activate.webp` | Activar habilidad | an open hand with a small spark hovering above the palm |
| `deck_creatures.webp` | Contador · Criaturas | a beast's clawed paw print |
| `deck_spells.webp` | Contador · Hechizos | a rolled spell scroll with a wax seal |
| `deck_lands.webp` | Contador · Tierras | a small mountain of layered stone with a tuft of grass |

### Tiendas bonus (enfoques) · 24 · fase 2

Hoy son emojis definidos en content/tiendas.js. Formato: 512×512 PNG con transparencia.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `focus_respuestas.webp` | Enfoque · Respuestas | an arrow striking the center of a target |
| `focus_aceleracion.webp` | Enfoque · Aceleración | a sprout bursting out of a cracked stone |
| `focus_robo.webp` | Enfoque · Robo de cartas | three cards being drawn from a stack by an elegant hand |
| `focus_instantaneos.webp` | Enfoque · Instantáneos | a forked lightning bolt |
| `focus_conjuros.webp` | Enfoque · Conjuros | a crystal orb on a carved stand |
| `focus_encantamientos.webp` | Enfoque · Encantamientos | a tall candle with a curling ribbon of smoke |
| `focus_contadores.webp` | Enfoque · Contadores | three stacked counters marked with a plus sign |
| `focus_fichas.webp` | Enfoque · Enjambre | a swarm of small paw prints in a spiral |
| `focus_cementerio.webp` | Enfoque · Cementerio | a coffin with an open lid |
| `focus_colosos.webp` | Enfoque · Colosos | a towering stone idol head |
| `focus_voladoras.webp` | Enfoque · Voladoras | an outspread feathered wing |
| `focus_tierras.webp` | Enfoque · Tierras | a split landscape stone, half forest, half mountain |
| `focus_dinosaurios.webp` | Enfoque · Dinosaurios | a dinosaur skull with a crest |
| `focus_zombis.webp` | Enfoque · Zombis | a rotting hand rising from the earth |
| `focus_soldados.webp` | Enfoque · Soldados | a kite shield with a simple cross |
| `focus_magos.webp` | Enfoque · Magos | a pointed wizard hat with a star |
| `focus_gatos.webp` | Enfoque · Gatos | a sitting cat silhouette with a curled tail |
| `focus_guerreros.webp` | Enfoque · Guerreros | a battle axe crossed with a sword |
| `focus_dragones.webp` | Enfoque · Dragones | a coiled dragon head in profile |
| `focus_trasgos.webp` | Enfoque · Trasgos | a grinning goblin mask with big ears |
| `focus_vampiros.webp` | Enfoque · Vampiros | a bat with folded wings and a drop of blood |
| `focus_elfos.webp` | Enfoque · Elfos | a longbow with a leaf-shaped arrowhead |
| `focus_heroes.webp` | Enfoque · Héroes | a laurel wreath around a sword |
| `focus_villanos.webp` | Enfoque · Villanos | a steel mask with a hooded cowl |

### Habilidades (palabras clave) · 21 · fase 2

Hoy son emojis en assets/js/cards.js (KW). Se ven en el detalle de cada carta. Formato: 512×512 PNG con transparencia.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `kw_flying.webp` | Habilidad · Vuela | a single feathered wing |
| `kw_reach.webp` | Habilidad · Alcance | a drawn longbow aimed upward |
| `kw_haste.webp` | Habilidad · Prisa | a winged boot |
| `kw_trample.webp` | Habilidad · Arrolla | a heavy hoof print cracking the ground |
| `kw_vigilance.webp` | Habilidad · Vigilancia | an open watchful eye inside a sun |
| `kw_lifelink.webp` | Habilidad · Vínculo vital | a heart linked to a chalice by a chain |
| `kw_deathtouch.webp` | Habilidad · Toque mortal | a single drop of green venom from a fang |
| `kw_first.webp` | Habilidad · Primer golpe | a dagger with a thin motion trail ahead of it |
| `kw_double.webp` | Habilidad · Daña dos veces | two parallel sword slashes |
| `kw_defender.webp` | Habilidad · Defensor | a stone tower wall |
| `kw_menace.webp` | Habilidad · Amenaza | a snarling demon mask |
| `kw_unblockable.webp` | Habilidad · Escurridiza | a translucent hooded ghost |
| `kw_indestructible.webp` | Habilidad · Indestructible | an iron shield with a diamond at its center |
| `kw_hexproof.webp` | Habilidad · Antimaleficio | a warding rune circle with a keyhole |
| `kw_flash.webp` | Habilidad · Destello | a burst of light with a four-pointed star |
| `kw_cantblock.webp` | Habilidad · No bloquea | a broken shield split in two |
| `kw_mustattack.webp` | Habilidad · Debe atacar | a sword pointing forward with an exclamation of flame |
| `kw_decay.webp` | Habilidad · Efímera | an hourglass running out |
| `kw_undying.webp` | Habilidad · Resiliencia | a skull with a small sprout growing from it |
| `kw_afflict.webp` | Habilidad · Afligir | a thorned crown dripping a black tear |
| `kw_evolve.webp` | Habilidad · Evolucionar | a spiral shell growing larger in three steps |

### Sobres sin ilustración · 7 · fase 2

Los cinco monocolor (hoy emoji) y los dos personales que usan el retrato. B1, B2, B3 y C1 ya tienen arte. Formato: 1024×1434 PNG (5:7) con transparencia alrededor del sobre.

| Archivo | Qué es | Línea del objeto (inglés) |
|---|---|---|
| `mono_s.webp` | Sobre monocolor · Blanco | a sealed trading-card booster pack wrapper seen from the front, crimped top and bottom edges, matte foil, the front illustrated with a radiant sun over a white marble cathedral, dominated by bone white and pale gold tones, a blank plate at the bottom for a label |
| `mono_m.webp` | Sobre monocolor · Azul | a sealed trading-card booster pack wrapper seen from the front, crimped top and bottom edges, matte foil, the front illustrated with a towering wave curling around a lighthouse, dominated by lapis blue tones, a blank plate at the bottom for a label |
| `mono_n.webp` | Sobre monocolor · Negro | a sealed trading-card booster pack wrapper seen from the front, crimped top and bottom edges, matte foil, the front illustrated with a crypt door under a black moon, dominated by soot black with a deep violet sheen tones, a blank plate at the bottom for a label |
| `mono_f.webp` | Sobre monocolor · Rojo | a sealed trading-card booster pack wrapper seen from the front, crimped top and bottom edges, matte foil, the front illustrated with an erupting volcano with dragons in the smoke, dominated by vermilion red tones, a blank plate at the bottom for a label |
| `mono_v.webp` | Sobre monocolor · Verde | a sealed trading-card booster pack wrapper seen from the front, crimped top and bottom edges, matte foil, the front illustrated with an ancient oak forest with a stag, dominated by malachite green tones, a blank plate at the bottom for a label |
| `pantlaza.webp` | Sobre de Pantlaza | a sealed trading-card booster pack wrapper seen from the front, crimped edges, matte foil, the front illustrated with a sun-crested feathered dinosaur in a jungle temple, vermilion, malachite and bone-white tones, a blank plate at the bottom for a label |
| `grimgrin.webp` | Sobre de Grimgrin | a sealed trading-card booster pack wrapper seen from the front, crimped edges, matte foil, the front illustrated with a hulking undead brute rising from a misty graveyard, lapis and soot-black tones, a blank plate at the bottom for a label |

## 5. Control de calidad antes de dárselos al juego

- Mira los iconos todos juntos a 48 px sobre fondo #0b1116: deben parecer de la misma familia y entenderse sin texto.
- Los cinco «Brilla en…» y los seis «Fuerza…» son series: mismo objeto y misma composición; solo cambian el color y el motivo.
- Ningún icono debe tener texto, número, marco ni sombra de insignia.
- En los banners, la franja central debe quedar tranquila para el título. En los fondos, contraste bajo para que se lean los nodos y las cartas.
- Entrega PNG a la medida indicada. Se pasan a WebP al integrarlos.
