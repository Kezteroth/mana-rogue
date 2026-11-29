> **Flujo vigente 0.2.5:** empieza por [INCORPORAR-CARTAS.md](INCORPORAR-CARTAS.md). Cada carta requiere una imagen completa `faceImage`; la UI no reconstruye marcos. La reliquia actual de Grimgrin concede **undying**.

# Mana Rogue — guía de incorporación de contenido

**Para quién es:** cualquier persona o agente de IA que deba añadir cartas, reliquias, personajes, sobres o rutas al juego sin conocer el código. Sigue esta guía al pie de la letra: todo el contenido es **datos**, y un validador te dice exactamente qué está mal antes de abrir el juego.

## 1. Regla de oro

1. Edita **solo** archivos de `assets/content/` (y pon imágenes en `assets/art/`).
2. Ejecuta `npm test`. Debe terminar con `✓ Sin errores` y `"failed":0`.
3. Si el validador da un error, corrígelo: el mensaje nombra la entrada y el campo.

No hace falta tocar el motor (`assets/js/engine.js`), la IA ni la interfaz para añadir contenido que use las piezas descritas aquí. Si una carta necesita una mecánica que no está en las tablas de la sección 9, eso es una **ampliación del motor** (sección 10), no contenido.

## 2. Mapa del proyecto

| Ruta | Qué es | ¿Se toca al añadir contenido? |
|---|---|---|
| `assets/content/cartas.js` | Tierras, criaturas, hechizos y fichas | **Sí** |
| `assets/content/reliquias.js` | Reliquias (pasivas de la expedición) | **Sí** |
| `assets/content/sobres.js` | Sobres personales y generales | **Sí** |
| `assets/content/personajes.js` | Avatares jugables, rivales y jefes | **Sí** |
| `assets/content/rutas.js` | Actos: filas del mapa, rivales, dificultad | **Sí** |
| `assets/art/` | Ilustraciones y retratos (opcional) | **Sí** |
| `assets/index.html` | Lista de `<script>`; única lista de archivos | Solo si creas un archivo nuevo |
| `assets/js/cards.js` | Registro `MR.add.*` y validador | No |
| `assets/js/engine.js`, `ai.js` | Reglas del duelo e IA | No |
| `assets/js/run.js` | Expedición: sobres, tienda, mapa, recompensas | No |
| `assets/js/ui-*.js`, `css/style.css` | Interfaz y animaciones | No |
| `tools/validar.cjs` | Validador por línea de comandos | No |
| `tests/` | Pruebas de reglas y recorrido automático | Solo para añadir pruebas |

**Archivo nuevo de contenido** (por ejemplo una expansión `assets/content/expansion-hielo.js`): copia la primera y la última línea de cualquier archivo de `content/` y añade su `<script src="content/expansion-hielo.js"></script>` en `assets/index.html`, **después** de los archivos de los que dependa (las cartas antes que los sobres y personajes que las usan). Las pruebas leen esa misma lista, así que no hay nada más que registrar.

## 3. Identificadores y elementos

- Los `id` son **estables para siempre**: las partidas guardadas los usan. No renombres ni reutilices un id. Solo letras, números y `_`.
- Convención: `s_` Sol, `m_` Marea, `n_` Noche, `f_` Fuego, `v_` Verdor, `x_` multielemento, `t_` fichas, `d_` tierras dobles, `r_` reliquias, `pk_` sobres.
- Elementos y su letra en los costes: **S** Sol · **M** Marea · **N** Noche · **F** Fuego · **V** Verdor.
- Coste: número genérico y luego letras. `'2VV'` = 2 de cualquier elemento + 2 de Verdor. `'F'`, `'1MN'`, `'4'` son válidos.
- Quitar contenido es seguro: al cargar una partida, las cartas y reliquias que ya no existen se retiran solas (`Run.migrate`).

## 4. Añadir una carta

En `assets/content/cartas.js`, una línea por carta:

```js
c('f_lobo', 'Lobo de ceniza', 'creature', '2F', { sub: 'Lobo', p: 3, t: 2, kw: ['haste'], r: 1, g: '🐺',
  tx: 'Al entrar, hace 1 daño al rival.', etb: [{ k: 'dmg', n: 1, w: 'opp' }] });
```

| Campo | Significado |
|---|---|
| 1.º `id`, 2.º nombre | Identificador estable y nombre visible |
| 3.º tipo | `'creature'`, `'sorcery'` (conjuro, solo en tu fase principal), `'instant'` (también tras declarar bloqueadores), `'enchantment'` |
| 4.º coste | Ver sección 3 |
| `p`, `t` | Fuerza y resistencia (criaturas, obligatorio) |
| `sub` | Subtipo/tribu (`'Dinosaurio'`, `'Zombi'`…). Lo usan filtros y sobres |
| `kw` | Palabras clave (tabla 9.1) |
| `r` | Rareza: 1 común, 2 poco común, 3 rara |
| `g` | Glifo (emoji) de la ilustración. Usa emojis anteriores a 2019 para Android 8-9 |
| `img` | Ilustración opcional: `'art/cartas/lobo.jpg'`. Si existe, sustituye al glifo |
| `tx` | Texto de reglas que ve el jugador. **Debe decir exactamente lo que hacen los campos de efecto.** `{2}` o `{F}` dibujan símbolos de maná |
| `tg` | Objetivos (tabla 9.3) |
| `fx` | Efecto de un hechizo (lista de operaciones, tabla 9.2) |
| `etb`, `dies`, `atk`, `hit`, `upkeep`, `end` | Disparos de un permanente (tabla 9.4) |
| `allyEtb`, `allyDies`, `onCast` | Disparos por otras cartas (tabla 9.4) |
| `st` | Habilidades estáticas (tabla 9.5) |
| `less` | `{ n: 2, f: { sub: 'Dinosaurio' } }`: cuesta `n` menos si el primer objetivo cumple el filtro |
| `tapped: true` | Entra girada |

Otros dos ayudantes:

```js
land('d_SM', 'Costa del alba', 'SM', '🏞️', { tapped: true, tx: 'Entra girada.' });   // tierra: el = maná que produce
tok('t_lobo', 'Lobo', 'V', 'Lobo', 2, 2, '🐺');                                        // ficha: id, nombre, elemento, subtipo, p, t, glifo, [kw]
```

**Tras añadirla**, la carta ya aparece sola en recompensas, tienda y en los sobres con `auto` que encajen con su elemento o subtipo. Para que salga en un sobre personal, añade su id a `common` o `rare` de ese sobre.

### Ejemplos por patrón

```js
// Hechizo con objetivo
c('f_lanza', 'Lanza ígnea', 'instant', '1F', { g: '☄️', tg: 'any', tx: 'Hace 3 daños a cualquier objetivo.', fx: [{ k: 'dmg', n: 3, w: 't' }] });
// Dos objetivos y coste reducido
c('v_pisoton', 'Pisotón salvaje', 'sorcery', '2V', { g: '🐾', tg: ['own', 'opp'], less: { n: 2, f: { sub: 'Dinosaurio' } },
  tx: 'Cuesta {2} menos si eliges un Dinosaurio. Pon un contador +1/+1 sobre tu criatura; luego lucha contra la criatura rival.',
  fx: [{ k: 'ctr', n: 1, w: 't' }, { k: 'fight' }] });
// Estandarte de tribu
c('n_senor', 'Señor de la horda', 'creature', '2NN', { sub: 'Zombi', p: 3, t: 3, r: 3, g: '👑', tx: 'Tus otros Zombis obtienen +1/+1.',
  st: { anthem: { f: { sub: 'Zombi', other: true }, p: 1, t: 1 } } });
// Encantamiento con disparo cada turno
c('f_fragua', 'Fragua eterna', 'enchantment', '2F', { r: 2, g: '🏭', tx: 'Al comienzo de tu turno, hace 1 daño al rival.', upkeep: [{ k: 'dmg', n: 1, w: 'opp' }] });
// Mirar y elegir (look siempre es la última operación)
c('v_rastro', 'Rastro de gigantes', 'sorcery', 'V', { g: '👣', tx: 'Mira tus cinco primeras cartas. Puedes poner un Dinosaurio o una tierra en tu mano. El resto va al fondo.',
  fx: [{ k: 'look', n: 5, f: { or: [{ type: 'land' }, { sub: 'Dinosaurio' }] } }] });
```

## 5. Añadir una reliquia

Desde 0.2.14 el catálogo es el de **25 reliquias** `relic25_001`…`relic25_025` (detalle en §27 y `RELIQUIAS-ESTADO.md`). Están en `assets/content/reliquias.js` y se declaran con el atajo `R(n, nombre, glifo, rareza, multiplicador, texto, opciones)`:

```js
// mejora continua (no son contadores): criaturas de valor de maná 4 o más +3/+3
R(23, 'Peso pesado', '🐘', 'poco común', 1.00, 'Tus criaturas de valor de maná 4 o más obtienen +3/+3.', { anthem: { f: { mvMin: 4 }, p: 3, t: 3 } });
// carta auxiliar concedida cada combate: en el campo (sin lanzarla) o en la mano (tras los mulligans)
R(9, 'Chispas', '✨', 'común', 0.60, 'Cada combate empiezas con Reliquia 009 en la mano…', grant(9, 'hand'));
```

| Campo | Efecto |
|---|---|
| `rarity` | `'común'`, `'poco común'`, `'rara'`, `'mítica'`. Fija `tier` (desde qué acto sale: 1, 1, 2, 3) |
| `price` | Multiplicador acotado entre 0,5 y 1,125 × P (`MR.RELIC_BASE_PRICE`, 40), redondeado a 5 |
| `weight` | Peso dentro de su rareza (1 por defecto) |
| `start` | Operaciones al empezar **cada combate**. `grant(n, 'field'|'hand')` concede la carta auxiliar `relic25_card_NNN` |
| `anthem` | `{ f, p, t }` con filtro `color`, `colorless`, `mvMax`, `mvMin`; se suma por cada reliquia que aplique |
| `shop` | `{ characterPack: true }` (sobre de personaje garantizado) · `{ extraCard: true }` (una carta extra por carta suelta) |
| `needs: 'characterPack'` | No se ofrece mientras no haya sobres de personaje |
| `run` | Efecto fuera del duelo: `{ gold: 1.5 }`, `{ hearts: 1 }` (ninguna reliquia actual lo usa) |

Las cartas auxiliares se definen arriba del mismo archivo con `aux(n, …)`: llevan `relicCard: true`, no son coleccionables, no entran al mazo ni a la colección y solo existen en el combate que las concede. Sus imágenes provisionales se generan con `node tools/generar_reliquias.cjs`. Ningún personaje recibe una reliquia automáticamente: el campo `relic` de un personaje es opcional.

## 6. Añadir un sobre

En `assets/content/sobres.js`:

```js
pack('pk_hielo', { name: 'Sobre de la Escarcha', sub: 'Control de Marea', g: '❄️', el: 'M', price: 55,
  common: ['m_gaviota', 'm_resaca', 'm_escarcha', 'm_tortuga', 'm_aprendiz', 'm_presagio', 'm_triton', 'm_mareas'],
  rare: ['m_genio', 'm_cangrejo', 'm_leviatan', 'm_maremoto'] });
```

| Campo | Significado |
|---|---|
| `name`, `sub`, `g`, `img`, `el` | Nombre, subtítulo, glifo o imagen, elementos (dan el color del sobre) |
| `size` | Cartas por sobre (por defecto 5) |
| `price` | Precio en la tienda (por defecto 50) |
| `common`, `rare` | Listas de ids. `rare` alimenta el hueco premium |
| `auto` | `{ el: 'F' }`, `{ sub: 'Dinosaurio' }` o `{ type: 'creature' }`: añade solas todas las cartas coleccionables que encajen (rareza 1 → `common`, 2-3 → `rare`). Se puede combinar con listas manuales |
| `personal: true` | Sobre de personaje: no sale como sobre general en la tienda |
| `weights` | `{ 'm_genio': 2 }` duplica la frecuencia de esa carta; `0.5` la reduce a la mitad |

**Cómo se abre un sobre** (`Run.openPack`): 1) se elige la carta premium de `rare` (las de rareza 3 pesan 0,45); 2) se garantizan hasta dos criaturas de coste 3 o menos; 3) el resto sale de `common`; nunca se repite una carta dentro del sobre; las cartas de las que ya tienes 4 copias casi no salen. El validador exige al menos `size + 3` cartas distintas por sobre.

**Dónde aparecen:** el personaje abre sus `startPacks` al empezar; los élites sueltan el `pack` del rival vencido y los jefes el sobre personal del jugador; la tienda vende el sobre personal y dos generales afines a los colores del mazo.

### Sobres con casillas de rareza (como B1)

Un sobre puede fijar cuántas cartas trae de cada rareza:

```js
pack('pk_b2', { name: 'B2', size: 8, slots: [['common', 5], ['uncommon', 2], ['premium', 1]], mythicWeight: 0.5, common: [...], rare: [...] });
```

- La rareza sale de cada carta: `r: 1` común, `r: 2` poco común, `r: 3` rara. Una mítica es `r: 3` con `mythic: true`. Da igual si la carta está en `common` o en `rare` del sobre.
- El hueco `premium` (rara o mítica) se sortea primero y se revela el último. Se garantizan dos criaturas de coste 3 o menos y nunca se repite una carta.
- **Las míticas van por peso relativo, no por porcentaje fijo** (igual que las Ultra Raras del roguelike de referencia, con peso 0,65). Con `mythicWeight: 0.5`, cada mítica sale la mitad de veces que cada rara, sea cual sea el tamaño del sobre. El visor del sobre muestra el porcentaje resultante.
- Si falta una rareza, la casilla toma una carta de la rareza más cercana. El validador avisa si el sobre no tiene suficientes cartas de cada rareza.
- El importador marca `mythic: true` en las cartas míticas. Las cartas importadas antes de este cambio aparecen como raras hasta que se reimporten con `--force`.

## 7. Añadir un personaje

Un personaje es un avatar con retrato. Puede ser **jugable**, **rival** y/o **jefe**; un mismo personaje puede ser varias cosas. En `assets/content/personajes.js`:

```js
// Jugable
character('hielo', {
  name: 'Sorin', path: 'El Invierno Largo', sub: 'Control · Marea', g: '🧊', img: 'art/personajes/sorin.jpg', el: 'M',
  playable: true, relic: 'r_escarcha', pack: 'pk_hielo', startPacks: ['pk_hielo', 'pk_hielo'], signature: ['m_genio', 'm_escarcha'],
  pitch: 'Congela el campo rival y gana por el aire.',
  deck: [['arrecife', 9], ['m_gaviota', 3], ['m_tortuga', 2], ['m_aprendiz', 2], ['m_resaca', 2], ['m_escarcha', 2]]
});
```

| Campo | Para | Significado |
|---|---|---|
| `name`, `g`, `img`, `el` | todos | Nombre, glifo, retrato (`assets/art/…`, cuadrado, 256 px o más) y elementos |
| `playable: true` | jugable | Aparece en «Elige tu senda» |
| `path`, `sub`, `pitch` | jugable | Nombre de la senda, subtítulo y descripción |
| `deck` | jugable y jefe | `[[id, copias], …]`. El mazo jugable debe sumar **exactamente 20** |
| `relic` | jugable | Reliquia inicial (márcala `starter: true`) |
| `pack` | jugable y rival | Sobre personal del jugador, o sobre de botín que suelta el rival como élite |
| `startPacks` | jugable | Sobres que abre al empezar (normalmente dos del personal) |
| `signature` | jugable | Cartas distintivas (informativo) |
| `tiers` | rival | Tres listas acumulativas: `tiers[0]` = 20 cartas (acto I), `+tiers[1]` = 25, `+tiers[2]` = 30 |
| `boss` | jefe | `{ act: 0, life: 24, relics: [], title: 'Jefa del Acto I' }`. `act` empieza en 0. Un jefe por acto |

```js
// Rival: tres niveles que suman 20, 25 y 30
character('glaciar', { name: 'Hijos del glaciar', g: '🐧', el: 'M', pack: 'pk_M', tiers: [
  [['arrecife', 8], ['m_gaviota', 3], ['m_tortuga', 2], ['m_aprendiz', 2], ['m_triton', 2], ['m_resaca', 2], ['m_serpiente', 1]],
  [['arrecife', 2], ['m_genio', 2], ['m_cangrejo', 1]],
  [['arrecife', 1], ['m_leviatan', 1], ['m_mareas', 2], ['m_hechicera', 1]]] });
// Jefe del acto IV (si añades un cuarto acto)
character('jefe4', { name: 'La Reina de Escarcha', g: '👸', el: 'M', boss: { act: 3, life: 34, relics: ['r_vigor'], title: 'Jefa final' },
  deck: [['arrecife', 13], ['m_genio', 4], ['m_leviatan', 2], ['m_gaviota', 4], ['m_resaca', 3], ['m_escarcha', 4]] });
```

Un rival **no aparece** hasta que lo nombras en un acto (sección 8). Máximo 4 copias por carta no básica en cualquier mazo.

## 8. Añadir o cambiar rutas

Cada acto es una entrada en `assets/content/rutas.js`. El orden de las llamadas es el orden de los actos.

```js
act({
  name: 'Acto IV · El Mar Helado', tier: 2, life: 24, eliteLife: 28,
  rows: [['duel', 'duel', 'duel'], ['duel', 'shop', 'treasure'], ['elite', 'duel', 'rest'], ['duel', 'elite', 'shop'], ['rest', 'duel', 'elite']],
  foes: ['glaciar', 'marea', 'vapor'], elites: ['glaciar', 'marea'], eliteRelics: ['r_vigor', 'r_bastion']
});
```

| Campo | Significado |
|---|---|
| `name` | Título del acto |
| `rows` | Filas del mapa de abajo arriba; cada fila tiene **3** nodos y sus tipos se barajan dentro de la fila. La primera fila debe ser de duelos. El jefe se añade solo al final |
| Tipos de nodo | `duel` · `elite` (rival con un nivel más y una reliquia) · `shop` · `rest` · `treasure` |
| `foes`, `elites` | ids de personajes rivales (con `tiers`) |
| `eliteRelics` | Reliquias que puede llevar un élite |
| `tier` | Nivel de mazo rival: 0 = 20 cartas, 1 = 25, 2 = 30 |
| `life`, `eliteLife` | Vidas de los rivales normales y élite |

Cada acto necesita un jefe con `boss.act` igual a su posición. Añadir más filas alarga el acto.

**Progresión fija** (en `assets/js/run.js`, constantes al principio): mazo de 20 a 30 (+1 por duelo ganado, +2 por jefe), máximo 4 copias, 3 alientos, precios base.

## 8 bis. Economía: puntos, monedas y tienda

Se ajusta con constantes; no hace falta tocar lógica.

| Qué | Dónde | Cómo |
|---|---|---|
| Puntos por acción del duelo | `MR.POINTS` al final de `assets/js/engine.js` | `clave: [puntos por unidad, tope por duelo, etiqueta]`. Claves actuales: `summon`, `spell`, `land`, `dmg`, `kill`, `heal`, `ctr`, `token` |
| Premios de victoria y bonos | `Run.payout` en `assets/js/run.js` | Victoria 10, élite 25, jefe 45, duelo rápido (13 turnos o menos) +8, sin perder vidas +6. En la derrota se conserva la mitad de los puntos |
| Reliquias que dan monedas | campo `run: { gold: 1.5 }` de la reliquia | Multiplica el total y aparece como línea propia en el desglose |
| Precios | `PRICE` y `RELIC_PRICE` al principio de `run.js`; `price` en cada sobre o reliquia | Sueltas 20/40/75 según rareza |
| Género de la tienda | `Run.genShop` | 3 sueltas afines al mazo, 1 general, 1 respuesta garantizada, 3 sobres, 2 reliquias |
| Refrescar la tienda | `Run.rerollPrice` / `Run.reroll` | Cuesta 3, 5, 8, 12, 18, 25 y luego +5 hasta 50; las reliquias bloqueadas con 🔒 se conservan |

**Añadir una categoría de puntos nueva** (por ejemplo, cartas robadas): añade la clave a `MR.POINTS` y una llamada `this.pts(jugador, 'clave', cantidad, uid)` en el punto del motor donde ocurre la acción. El contador del duelo, la animación y el desglose de la recompensa la recogen solos.

## 8 ter. Rutas, desafíos y tiendas bonus (0.2.7)

**Ciclo de cada etapa**, inspirado en el roguelike de referencia:

1. En el mapa, cada nodo de duelo ofrece **5 desafíos** (5 rivales distintos del acto; los élites, 3). Cada desafío anuncia la **tienda bonus** que abrirás si lo ganas. El jefe también promete una.
2. Al ganar: **ruleta de premio** con cartas del mazo del rival vencido (la ganadora ya está adjudicada), **sobre genérico** automático, el botín de siempre (oro con desglose, carta a elegir, reliquia y sobre en élites y jefes) y, al continuar, la **tienda bonus** de esa ruta.
3. La **tienda de la etapa está siempre disponible** desde el botón 🛒 del mapa. Es la misma hasta que completas el siguiente nodo; entonces se renueva.
4. La **primera tienda de cada acto garantiza el sobre del personaje** que usas a su precio normal (20). Refrescarlo no lo garantiza sin la reliquia Personaje garantizado.

**Añadir una tienda bonus**, en `assets/content/tiendas.js`:

```js
focus('piratas', { name: 'Piratas', g: '🏴‍☠️', tx: 'Criaturas Pirata.', f: { sub: 'Pirata' } });
focus('baratas', { name: 'Curva baja', g: '🪶', tx: 'Cartas de coste 2 o menos.', f: { maxMv: 2, type: ['creature', 'instant'] } });
```

| Campo de `f` | Significado |
|---|---|
| `type`, `sub`, `el`, `kw`, `r` | Un valor o una lista. `sub` busca la palabra dentro del subtipo (`'Trasgo'` encaja con «Trasgo Guerrero») |
| `op` | Operación (o lista) que la carta usa en cualquier efecto: `'draw'`, `'ramp'`, `'token'`, `'ctr'`… |
| `removal: true` | La carta es una respuesta (destruye, daña, devuelve o lucha contra criaturas rivales) |
| `minMv`, `maxMv` | Coste total mínimo o máximo |

Una tienda bonus **solo se ofrece cuando hay 3 o más cartas coleccionables que encajan**. Así se pueden dejar preparadas tribus que aún no tienen cartas: se activan solas al incorporarlas. `npm run validar` muestra cuáles están activas y cuáles preparadas. El validador exige al menos 5 activas.

**Constantes** (al principio de `assets/js/run.js`): `CHALLENGES = 5` desafíos por duelo, `ELITE_CHALLENGES = 3`, `SPIN_SLOTS = 9` cartas en la ruleta. Los pesos de la ruleta (común 5, poco común 3, rara 1,5) están en `Run.spin`.

## 9. Referencia de piezas

### 9.1 Palabras clave (`kw`)

`flying` Vuela · `reach` Alcance · `haste` Prisa · `trample` Arrolla · `vigilance` Vigilancia · `lifelink` Vínculo vital · `deathtouch` Toque mortal · `first` Primer golpe · `defender` Defensor · `menace` Amenaza · `unblockable` Escurridiza · `decay` Efímera (no bloquea; se sacrifica tras atacar).

### 9.2 Operaciones (`k`)

| `k` | Campos | Efecto |
|---|---|---|
| `dmg` | `n`, `w` | Daño a criaturas o jugadores |
| `gain` | `n` | Ganas vidas |
| `lose` | `n`, `w` (`'opp'` o nada = tú) | Pérdida de vidas |
| `drain` | `n` | El rival pierde `n` y tú ganas `n` |
| `draw` | `n` | Robas |
| `discard` | `n` | El rival descarta al azar |
| `mill` | `n`, `w` (`'opp'` o nada = tú) | De la biblioteca al cementerio |
| `destroy` | `w` | Destruye |
| `bounce` | `w` | Devuelve a la mano |
| `pump` | `p`, `t`, `w`, `kw` | Bono hasta el final del turno (admite negativos y palabras clave) |
| `ctr` | `n`, `w` | Contadores +1/+1 |
| `token` | `id`, `n` | Crea fichas |
| `summon` | `id` | Pone en juego una carta nueva |
| `conjure` | `id` | Añade una carta nueva a tu mano |
| `fight` | — | El primer objetivo lucha contra el segundo |
| `raise` | — | Objetivo `grave` → tu mano |
| `reanim` | — | Objetivo `grave` → al campo |
| `look` | `n`, `f` | Mira `n`, lleva una a la mano (con filtro opcional `f: { type, sub, or: [...] }`); siempre la última operación |
| `ramp` | `untapped` | Tierra básica de tu biblioteca al campo |
| `tap` | `w`, `stun: 1` | Gira; con `stun` no se endereza en su próximo turno |
| `edict` | — | El rival sacrifica su criatura más débil |

**A quién (`w`):** `t` primer objetivo · `t2` segundo · `self` esta carta · `it` la criatura que causó el disparo · `you` · `opp` · `own` tus criaturas · `ownOther` tus otras criaturas · `opps` criaturas rivales · `all` todas · `rndOpp` criatura rival al azar (o el rival si no hay).

### 9.3 Objetivos (`tg`)

`'c'` cualquier criatura · `'own'` criatura tuya · `'opp'` criatura rival · `'any'` criatura o jugador · `'grave'` criatura de tu cementerio · con filtro `{ s: 'opp', minP: 4 }` o `{ s: 'own', sub: 'Zombi' }` · dos objetivos `['own', 'opp']`. En criaturas y encantamientos, el objetivo de `etb` es opcional (se puede jugar sin él).

### 9.4 Disparos

| Campo | Cuándo |
|---|---|
| `etb` | Al entrar al campo |
| `dies` | Al morir |
| `atk` | Al ser declarada atacante |
| `hit` | Al hacer daño de combate al rival |
| `upkeep` / `end` | Al comienzo / al final de tu turno |
| `allyEtb: { f, ops }` | Cuando otra criatura tuya que cumpla `f` entra |
| `allyDies: { f, ops, self: true }` | Cuando muere una criatura tuya que cumpla `f` (`self` incluye a la propia carta) |
| `onCast: { ops }` | Cuando lanzas un hechizo que no sea de criatura |

Filtros `f`: `{ sub: 'Zombi', token: false, other: true, attacking: true }` (todos opcionales; `{}` = cualquier criatura tuya).

### 9.5 Estáticas (`st`)

- `anthem: { f, p, t, kw }` — tus criaturas que cumplan `f` obtienen `+p/+t` y las palabras clave.
- `counterBonus: 1` — cada vez que se pongan contadores +1/+1 sobre una criatura tuya, uno adicional.
- `etbCounter: { f, n }` — tus criaturas que cumplan `f` entran con `n` contadores.

## 10. Cuando una mecánica no existe

Si el contenido necesita algo que no está en la sección 9 (una operación, palabra clave, disparo o tipo de nodo nuevos), hay que ampliar el motor. Pasos, en este orden:

1. **Motor** (`assets/js/engine.js`): operaciones en `op()`, palabras clave donde afecten (`canBlock`, `strike`, `canAttack`…), disparos donde ocurre el evento (añade a `this.q`).
2. **Registro** (`assets/js/cards.js`): añade el nombre a `OPS`, `KW` o `WHO` para que el validador lo acepte.
3. **IA** (`assets/js/ai.js`, `opsValue`): dale un valor a la operación nueva; sin él, la IA no sabrá cuándo jugar la carta.
4. **Prueba** (`tests/test_engine.cjs`): un caso que ejercite la mecánica. Usa los ayudantes `lab()`, `put()`, `give()`, `fight()`.
5. **Esta guía**: añade la pieza a la sección 9.

Si aparece un evento nuevo que deba verse (no solo ocurrir), emítelo con `this.emit({ t: '…' })` y anímalo en `animate()` de `assets/js/ui-duel.js`.

## 11. Comprobar el trabajo

```bash
npm test            # validador + 88 pruebas de reglas (incluye 420 partidas simuladas)
npm run validar     # solo el validador, con el recuento de contenido
npm run test:e2e    # opcional: un jugador automático completa una expedición en Chromium (requiere Playwright)
```

Para verlo: abre `assets/index.html` en Chrome. Si el contenido tiene errores, la app los muestra en una ventana al arrancar. `index.html?fast=1` acelera las animaciones.

**Lista de control antes de entregar**

- [ ] `npm test` termina en `✓ Sin errores` y `"failed":0`.
- [ ] Cada carta nueva tiene `tx` que coincide con sus efectos, rareza `r` y glifo o imagen.
- [ ] Ningún id existente se renombró ni se reutilizó.
- [ ] Los mazos jugables suman 20; los niveles de rival 20/25/30; ningún mazo pasa de 4 copias.
- [ ] Los rivales nuevos figuran en `foes` o `elites` de algún acto; cada acto tiene jefe.
- [ ] Las imágenes están dentro de `assets/art/` y pesan poco (JPG o WebP, 300-600 px de ancho).
- [ ] Se jugó al menos un duelo con el contenido nuevo.

## 12. Compilar la APK

La app es una Activity con WebView que carga `assets/index.html`; todo lo que haya en `assets/` entra en la APK.

```bash
ANDROID_SDK_ROOT=/ruta/al/sdk python3 build_apk.py     # necesita platforms;android-35, build-tools 35 y JDK 17+
```

El archivo `.github/workflows/mana-rogue.yml` hace lo mismo en GitHub Actions en cada push y deja la APK como artefacto descargable. `android/development.keystore` es la clave de desarrollo: consérvala para poder instalar actualizaciones sobre la versión anterior.

## 13. Ampliación 0.2.2: cartas exactas de Pantlaza

`content/pantlaza.js` añade las cartas con sus nombres reales, `printing: {set,number,foil}`, imagen local, texto Oracle de referencia y texto jugable. La lista original está en `PANTLAZA-DEMO.txt`. `run.basicIds` permite conservar la impresión de las básicas; no uses una básica como no básica para eludir el editor.

`engine-mtg.js` amplía `Duel` tras cargar el motor. Las operaciones nuevas del validador son `basic_search`, `discover`, `pantlaza`, `ancestry`, `itzquinth`, `exile_link` y `evolve`. Añade `allyHit` como disparo por daño de combate al jugador y `opp_perm` como objetivo de un permanente rival que no sea tierra. `types` permite múltiples subtipos sin perder la pertenencia Dinosaurio. El motor no incorpora prioridad/pila universal de Magic; conserva las ventanas de respuesta del prototipo.

Los campos `dinosaurMana`, `minCombatLands`, `tappedUnlessBasics`, `tappedUnlessTypes`, `landTypes`, `forage` y `st.oppCreaturesTapped` tienen implementaciones específicas en esa ampliación. Sus pruebas están en `tests/test_pantlaza.cjs`. La palabra clave `evolve` está registrada como Evolucionar. Los pendientes `type: 'choice'` se muestran mediante `choices` y se resuelven con `Duel.choose`; no se deben tratar como los antiguos pendientes `pick`.

La cola `Duel.q` apunta a `s.queue`, que se guarda con las decisiones pendientes. Las zonas incluyen `players[].exile`; al comprobar conservación de cartas debes contar esa zona. Cada entrada al campo recibe `instance` para distinguir objetos que salen y regresan, aunque conserven el identificador visual de la carta.


## 14. Ampliación 0.2.3: Grimgrin y el mazo Zombi exacto

- `content/grimgrin.js`: 16 cartas distintas, 20 copias en total, impresiones y arte local. `GRIMGRIN-DEMO.txt` conserva la lista original.
- `engine-zombies.js`: resiliencia, selección de Archghoul, copias de Necroduality, contadores/prevención de Horde, afligir y segunda principal de Monarch, activaciones de Grimgrin y Reaper, y pago de las tierras Dimir.
- Nuevas propiedades: `noUntap`, `activated` (`grimgrin`/`reaper`), `activatedLabel`, `horde`, `monarch`, `afflict`, `tainted`, `painland`. `opt.counters` añade contadores como reemplazo de entrada antes de los disparos (resiliencia/Horde).
- Copias ficha: mismo `id` de carta, `token:true`; no copian contadores ni estados y no disparan otra copia de Necroduality. Las habilidades impresas sí se conservan. La regla de leyendas también se aplica a fichas.
- `hurt` devuelve daño realmente hecho; la prevención de Horde devuelve cero, de modo que no genera vínculo vital.
- `manaColors` limita Tainted Isle; las primeras fuentes de `payment` cubren los símbolos de color. Solo estas fuentes activan el daño de Underground River.
- Los disparos de Monarch se reconocen al entrar en main2 una sola vez por turno. `zombieCombatTurn` registra daño de combate a un jugador por cualquier Zombi este turno.
- La interfaz incluye botón Activar en detalle y abre la ventana tras bloqueos si hay una habilidad disponible, aunque no haya instantáneos en mano.
- `Run.migrate` convierte el identificador de avatar Wilhelt a Grimgrin sin reemplazar el mazo ni la colección anteriores. Se conserva `pk_wilhelt` solo para recompensas antiguas.
- `tests/test_grimgrin.cjs`: 40 pruebas adicionales y 60 duelos. Las pruebas generales y Pantlaza se mantienen. El equilibrio queda pendiente; la lista y decayed se implementan sin beneficios añadidos.

Las ventanas de activación siguen siendo las del prototipo: principales propias y tras bloquear. No hay pila de prioridad general ni orden APNAP configurable.


## 15. Ampliación 0.2.4: esferas originales de maná

`UI.pip` usa `art/mana/mana-atlas.png` (1774 × 887) y siete regiones registradas también en `atlas.json`: S/M/N/F/V/C y base genérica g. Un SVG viewBox encuadra el PNG y CSS recorta el contorno circular. No hay trazados SVG alternativos de los símbolos. `UI.pip('g', numero)` superpone un número; `UI.pip('C')` siempre muestra el rombo incoloro.

`UI.pip` también reconoce W/U/B/R/G oficiales. `UI.textHTML` admite números de varias cifras, X, C, letras oficiales/internas y T (girar, separado del maná), y conserva tokens desconocidos tras escapar el texto. Los costes del motor siguen usando S/M/N/F/V.

`UI.landMana(carta, duelo?, permanente?)` añade incoloro para Tainted Isle y Underground River. En el campo Tainted consulta `duelo.manaColors`; el reconciliador actualiza las opciones al entrar o salir un Pantano. Los listados de mazo y sobres muestran las opciones impresas de la carta.

`manaIcon` en un sobre indica que su emblema es una esfera de maná. Los cinco sobres generales ya lo usan. `UI.face` respeta esa propiedad antes del retrato/glifo.

`tests/test_mana_ui.cjs` añade siete comprobaciones del renderizador, costes genéricos/incoloros, aliases, símbolos en texto, todas las cartas, tierras condicionales y atlas. La validación DOM de inicio/ayuda/selector/editor/sobres/duelo/habilidades se realizó aparte, con recursos locales y sin navegador ni dispositivo Android físico. Las reglas y el balance de los mazos no se modifican en esta versión.


## 16. Incorporación directa y cartas completas (0.2.5)

- `faceImage` apunta a una imagen JPEG/PNG/WebP completa. `UI.cardHTML` genera solo el contenedor animable y un `<img>`: conserva `data-card`, `data-k`, `data-uid` y acciones. Las animaciones operan sobre el contenedor, no sobre piezas del marco.
- `faceKind: official/demo/local` identifica la procedencia. Las cartas ficticias anteriores usan imágenes estáticas DEMO. `img` conserva su uso opcional de ilustración/retrato.
- `tools/importar_cartas.py` trabaja con nombres, edición/número, listas o metadatos/imagen local. `assets/data/imported-cards.json` es editable y `assets/content/importadas.js` se regenera sin tocar la UI ni index.html. Las entradas `needs_rules` no se registran ni entran a sobres.
- `--reuse` reutiliza comportamiento con coste/tipo compatibles; los datos impresos de fuerza y resistencia siguen viniendo de la nueva carta. `--rules` declara operaciones existentes. El validador comprueba referencias y las imágenes locales antes de aceptar el registro; en caso de error revierte los archivos de registro.
- `artifact` es permanente: se lanza a campo, puede disparar etb, ser objetivo de Foragers y dejar el campo. No implica soporte automático de todas las habilidades de los artefactos de Magic.
- En cada lado del tablero las criaturas, soportes (encantamientos/artefactos) y tierras tienen filas distintas. Los soportes y las tierras muestran su imagen completa en miniatura.
- (Histórico, retirada en 0.2.14) La reliquia estable `r_putrefaccion` concedía `undying`. El motor captura la habilidad antes de las muertes simultáneas y vuelve a entrar con un contador. Horde añade sus contadores de entrada al contador de resiliencia. Los tokens no regresan.
- Descendants’ Path compara subtipos de criaturas del campo, no colores ni avatar. `ancestry_miss` informa por qué la carta va al fondo.
- Pruebas añadidas: `tests/test_full_cards.cjs` y `tests/test_importar_cartas.py`. La guía rápida contiene comandos y JSON listos para reutilizar.


## 17. Catálogo de 96 cartas y sobre de colección (0.2.6)

- `assets/content/coleccion.js` registra 96 impresiones, 14 fichas y una carta preparada auxiliar. `pk_coleccion` entrega cinco cartas y `alwaysInShop: true` garantiza una plaza de tienda. Lista fuente: `LISTA-SOBRE-COLECCION.txt`.
- `assets/js/engine-collection.js` se carga después de `engine-zombies.js`. `col` describe habilidades reutilizables; `cardTypes` admite artefactos criatura y `hybridCost` costes híbridos. La operación `col` despacha acciones especializadas; `onGain` y `onDraw` amplían disparos.
- El importador reconoce los campos nuevos y las impresiones en los manifiestos de colección. Reutiliza reglas o declara JSON conocido; una imagen por sí sola no crea una habilidad nueva.
- Las decisiones de contrahechizos, ward, X, modos, sacrificios, cementerio y habilidades se serializan. `s.stack` conserva cartas físicas pendientes: cuenta también esa zona al comprobar conservación. Las copias virtuales llevan `col.ephemeral` y no cuentan.
- `beginCombat(pl)` resuelve inicio de combate antes del paso `combat/attack`; después se seleccionan atacantes. Cementerio usa `canCastGrave/castGrave`; ciclo usa `cycle`, siempre con UID físico.
- Doubling Season modifica creación de fichas y contadores. Conserva `owner` al devolver al cementerio/mano. Los permisos de cementerio se consumen al abandonar la zona.
- `tests/test_collection.cjs`: 52 pruebas. Total: 203 pruebas y 580 duelos. Sigue sin existir prioridad universal. Consulta `SOBRE-COLECCION.md`.


## 21. B1 completo (0.2.10)

- `content/b1.js` se carga después de `coleccion.js`; añade o actualiza por ID sin duplicar registros. `b1Printings` fija las 160 impresiones del sobre; `names` conserva el listado consultable. El resolvedor da preferencia a esos IDs.
- Las cuatro rarezas se conservan como `r:1`, `r:2`, `r:3` y `r:3,mythic:true`. B1 tiene 55/54/39/12 cartas. Solo las 12 míticas solicitadas llevan esa marca dentro de B1; la rareza de origen permanece en el manifiesto de imágenes.
- `content/b1-tokens.js`: 13 fichas oficiales. `art/cards/b1/manifest.json` y `tokens/manifest.json`: impresiones, créditos y fuentes. `LISTA-B1.txt` es la lista fuente completa; no confundir con la histórica de 96 cartas.
- `engine-b1.js` se carga después de `engine-collection.js`. `b1` describe habilidades específicas; la operación `b1` las despacha. Se reutilizan equipos mediante `b1.equip`, habilidades activadas `col.abilities` con `kind:b1`, filtros de tribu, nuevas zonas y elecciones JSON. El importador admite estos campos cuando se declaran reglas soportadas.
- `chosenType`, `chosenColor`, `chosenAbilities`, `counterKw`, `originalCardId` y permisos de exilio viven en la instancia. Una copia física recupera su ID original al dejar el campo; conserva `owner` cuando cambia controlador. El Nexus aplica tipos de criatura también a cartas de otras zonas.
- `deferB1Entry` permite elegir la copia de Saboteur al resolver, antes de entrar. `castExternal/canExternal` respetan zona, permisos y tiempos. No muevas cartas a mano para simular el lanzamiento desde biblioteca o exilio.
- Las fuentes de Powerstone usan ranuras `burst` que permiten gastar sus dos manás y conservar sobrante. Hydraulic restringe el pago de hechizos; Selvala permite repartir los colores mediante elecciones.
- Las decisiones `b1_*` son serializables y se resuelven por `chooseExtra`. Las habilidades siguen las ventanas del prototipo, sin prioridad universal.
- `tests/test_b1.cjs`: 45 pruebas adicionales. `npm test`: 257 pruebas y 580 duelos. La revisión DOM no equivale a prueba de rendimiento o instalación en Android físico.

## 22. Sobre B2 y sobres futuros (0.2.11)

- **Presentación y reglas separadas.** Cada carta tiene `id` estable (`b2_color_NN`), `displayName`/`name`, `imageKey`/`faceImage` (presentación) y `rulesKey` (reglas). Cambiar el arte o el nombre no toca los efectos; las reglas están en `content/b2-rules.js` bajo `MR.B2_RULES[rulesKey]`.
- **Generador.** `python3 tools/generar_sobre.py B2` convierte `B2-ESPECIFICACION.txt` (y `B2-FICHAS.txt`) en `content/b2.js` e imágenes provisionales SVG. Es el mismo generador para todos los sobres (ver §24). Una carta sin reglas se marca `pending` y la prueba lo detecta.
- **Sobre.** `MR.add.pack('pk_b2', { slots:[['common',5],['uncommon',2],['premium',1]], mythicWeight:0.5, alwaysInShop:true, b2Pack:true, … })`. `b2Pack` impide que las cartas `b2Member` entren en los sobres automáticos de color.
- **Campo `b2`.** Lo interpretan `engine-mecanicas.js` y `engine-efectos.js` (antes `engine-b2.js`): caras de lanzamiento (`adv` aventura, `bestow`, `alt`, `evoke`), `kicker`, costes añadidos (`add`: sacrificar, descartar, exiliar), descuentos (`costOf`), maná (`mana`), habilidades activadas (`col.abilities` con `kind:'b2'`: coste, girar, sacrificar, contadores, nivel, una vez por turno), disparos (`allyEnter`, `anyEnter`, `cast`, `youAttack`, `attackWith`, `draw`, `gainLife`, `eachEnd`, `yourEnd`, `oppEnd`, `anyDies`…) y estáticas (`lifeBonus`, `flyerAnthem`, `hexproofUntapped`, `fear`, `onlyBlockFlyers`, `lifegainBonus`, `extraCounterOthers`…).
- **Operación `b2`.** `fx:[{k:'b2',a:'<acción>',…}]`, equivalente a `{k:'mech',…}`. Las acciones (objetivo, elegir, adivinar, vigilar, tesoro, comida, ficha, anexar, parpadeo, robar control, copiar, impulso, Clase, etc.) están documentadas en la cabecera de `engine-efectos.js`. Las que preguntan van al final y continúan con `then`.
- **Decisiones `b2_*`.** Todas son JSON (sin funciones), se resuelven con `chooseExtra` y sobreviven a guardar/cargar. La IA escoge por `score`.
- **Pruebas.** `tests/test_b2.cjs` comprueba datos, sobre (5/2/1 y proporción de míticas), cada mecánica, el lanzamiento de las 160 cartas y duelos de IA. Lista de aproximaciones en `B2-ESTADO.md`.

## 23. Intérprete genérico de mecánicas (`engine-mecanicas.js`)

Las mecánicas que se repiten entre sobres se programan **una sola vez** y todas las cartas las usan, sean de colección, B1, B2 o de un sobre futuro. Se carga entre `engine-b1.js` y `engine-efectos.js`.

- **Declarar en la carta (formato recomendado `d.mech`)**: `x`, `kicker`, `discount` (afinidad y similares), `reduce` (reducciones que da un permanente), `surcharge`, `add` (sacrificar/descartar/exiliar, con `orMana` opcional), caras `adventure`, `bestow`, `alt`, `evoke`, `hand`, `flashIf`, `equip`, `equipReduction` y `aura`. La cabecera del archivo describe cada campo.
- **Datos antiguos**: no hay que reescribirlos. `MR.mech.of(d)` traduce `col.x`, `col.kicker`, `col.extraSac`, `col.equip`, `col.aura`, `b1.affinity`, `b1.goblinDiscount`, `b1.equip`, `b1.auraStats`, `b2.kicker`, `b2.discount`, `b2.equip`, etc. al mismo formato.
- **Una regla, todos los sobres**: un descuento B1 y uno B2 se suman; la afinidad cuenta Tesoros, equipos B2 o artefactos de colección; los descuentos se aplican al total (también al X y al estímulo); un equipo de colección, uno B1 y uno B2 se suman en la misma criatura, y «pierde vuelo» gana a «da vuelo»; equipar es una sola habilidad, así que Dwarven Mauler abarata cualquier equipo; las auras de cualquier sobre caen igual; Tesoro y Comida son las mismas fichas (`MR.mech.tokens`) con `isTreasure`, `isFood` y `makeTokens`; los contadores con palabra clave (`addKwCounter`) son los mismos para B1 y B2; los +1/+1 y -1/-1 se anulan.
- **Orden de lanzamiento**: cara (aventura, otorgar, alternativo, evocar, mano) → X → estímulo → costes adicionales → modos y objetivos → pago → costes adicionales pagados (`payAdditional`). Cada pregunta es `{kind:'mech', m:'<mecánica>'}` y se guarda y carga sin problemas.
- **Añadir una mecánica nueva**: `MR.mech.define('nombre', { read(d), order, step, choose, cost, discount, reduce, extra, blocked, preEnter, enter, hostStats, hostKw, abilities, sba, face })`. La prueba «Una mecánica nueva…» de `tests/test_mecanicas.cjs` es un ejemplo mínimo.
- **Pruebas**: `tests/test_mecanicas.cjs` (14 pruebas): normalización, combinaciones entre sobres, guardar/cargar a mitad de lanzamiento, extensión y 40 duelos de IA con mazos mezclados.

## 24. Incorporar un sobre nuevo (B3, B4…) en cuatro pasos

1. **Lista.** Crea `B3-ESPECIFICACION.txt` con una línea por carta, en el mismo formato que B2:
   `Azul 05 B3 | 1U | Común | Criatura — Hada Mago 1/1. Vuela. Cuando entra, adivina 1.`
   Opcional: `B3-FICHAS.txt` con `id | nombre | línea de tipo | texto | F/R | color | palabras clave` (las dos últimas columnas hacen que la ficha se defina sola).
2. **Generar.** `python3 tools/generar_sobre.py B3`. Crea `content/b3.js` (cartas, IDs `b3_color_NN`, imágenes provisionales y el sobre `pk_b3` con aperturas 5+2+1, míticas a peso 0,5, en la tienda junto a B1 y B2), añade los `<script>` a `index.html` y, la primera vez, `content/b3-rules.js` con una entrada `{todo:'texto de la carta'}` por carta. Se puede volver a ejecutar cuando cambie la lista: no toca las reglas.
3. **Reglas.** En `content/b3-rules.js` sustituye cada `{todo:…}` por sus datos, usando solo el vocabulario común:
   - palabras clave: `kw:['flying','trample',…]`
   - mecánicas (§23): `mech:{x, kicker, discount, reduce, add, adventure, bestow, alt, evoke, hand, equip, aura, …}`
   - disparadores: `mech:{on:[{when:'enter'|'dies'|'attacks'|'allyEnter'|'cast'|'youAttack'|'eachEnd'|…, f:filtro, ops:[…]}]}` (o los campos clásicos `etb`, `dies`, `atk`, `upkeep`…)
   - estáticas, habilidades, maná y modos: `mech:{static:{…}, abilities:[…], mana:{…}, modes:[…]}`
   - efectos: operaciones del motor (`dmg`, `draw`, `gain`, `pump`, `ctr`, `token`, `destroy`, `bounce`…) y de la biblioteca `{k:'mech', a:'scry'|'target'|'treasure'|'food'|'flicker'|…}`; cantidades `n:'X'` o `{count:filtro}`; condiciones `if:'kicked'`…
   - ayudas: `const {T,tgt,tok,tr,choose,token}=MR.reglas;`
   La lista completa está en las cabeceras de `js/engine-mecanicas.js` y `js/engine-efectos.js`. Ejemplos:
   ```js
   b3_azul_05:{kw:['flying'], mech:{kicker:{cost:'1U'}}, etb:[{k:'draw',n:1,if:'kicked'}]},
   b3_negro_01:{mech:{on:[{when:'dies', ops:[tr(1)]}]}},
   b3_rojo_01:{tg:'any', fx:[{k:'dmg', n:'X', w:'t'}]},
   b3_verde_02:{mech:{equip:{cost:'2', p:2, t:2}}},
   ```
   Solo una mecánica realmente nueva necesita código: se añade una vez con `MR.mech.define` (§23) o como acción nueva en `engine-efectos.js`, y a partir de ahí la usan todas las cartas.
4. **Comprobar.** `node tools/validar.cjs` dice cuántas cartas quedan pendientes. `npm test` incluye `tests/test_sobres.cjs`, que prueba cualquier sobre sin escribir pruebas nuevas: IDs, imágenes, reglas completas, aperturas 5+2+1, que no se mezcle con otros sobres, guardar/cargar y que **cada carta** se lance (o use su cara), active sus habilidades y pase un turno sin errores.

## 25. Reglas avanzadas (`engine-avanzado.js`, desde B3)

Se carga después de `engine-efectos.js` y sirve a cualquier sobre. La lista completa está en su cabecera; lo esencial:

- **Costes**: maná híbrido `'2[MN]'` (en la especificación `2U/B`); el pago acepta cualquiera de los dos colores y la interfaz dibuja el símbolo partido. `mech.x.times` para XXX. Tierras: `{tapped:true, etb:[…]}`.
- **Caras**: `back:{…}` en las reglas para la cara B de una carta que se transforma (operación `transform`, o `enterTransformed` desde el cementerio); `mech.adventure.sorcery` para aventuras de conjuro; `mech.faceDown:{cost, up, upLabel, onUp}` para jugarla boca abajo.
- **Disparadores** `mech.on`: `gainLife`, `sacrifice`, `permEnter`, `eachUpkeep`, `yourUpkeep`, `firstMain`, `firstAttack`, `tapped`, `allyHitPlayer`, `targetOpp`, `gotCounters`, `castSelf`, `thirdDrawFromGrave`, con `once` (una vez por turno) y `level` (nivel de Clase).
- **Estáticas** `mech.static`: `pt` (fuerza/resistencia por fórmula), `anthems` (con filtro, palabras clave y nivel), `notCreatureUnless` (devoción), `drawDouble`, `skipDraw`, `exileOppDying`, `deathTriggersTwice`, `doubleWizardDamage`, `oppNoCastYourTurn`, `sorceriesAsInstants`, `creatureSpellsUncounterable`, `enterChoice`, `artifactsManaInstSorc`, `tokenManaBonus`, `speedStart`. `mech.enterCounters` para «entra con contadores».
- **Cantidades**: `{devotion:'S'}`, `{oppGrave:true}`, `{ownGraveCreatures:true}`, `{artifacts:true}`, `{xHalf:true}`, `{itPower:true}` (última fuerza de lo que murió), `{lifeGainedTurn:true}`, `{neg:…}`, `{double:…}`…
- **Operaciones** `{k:'mech', a:…}`: `tokens` (girada, atacando, con prisa, contadores, sacrificar al final), `proliferate`, `returnAtEnd`, `blink`, `extraCombat`, `untapAll`, `winGame`, `tempt`, `addMana`, `distribute`, `twoPiles`, `lookCreaturePut`, `graveToHand`, `reanimAny`, `exileGraveThen`, `millElse`, `payOptional`, `drawDiscard`, `copyTarget`, `foretell`, `dredge`…
- **Fichas**: en `B3-FICHAS.txt`, una línea con color y palabras clave se define sola; las fichas con habilidades se definen en el archivo de reglas.

## 26. Sobres de personaje (C1, C2…) e inicio de partida

1. **Lista**: `C2-ESPECIFICACION.txt` con el formato de C1 (`Personaje 001 C2 | ID: c2_001 | Rara | 7R | …`). Admite «Cara A/Cara B» (modal), «Forma A/Forma B» (aventura o transformación), «Tierra» como coste y maná híbrido.
2. **Generar**: `python3 tools/generar_sobre.py C2 --personaje=c2_0XX` (el id de la carta del personaje). Crea el sobre `c2` de tipo personaje (personal, exclusivo, fuera de la tienda general) y la plantilla de reglas.
3. **Reglas**: como en §24-25, más el vocabulario de §23 y la cabecera de `engine-avanzado.js` (sección C1: confabular, `discardCast`, Saga, Plan, finalidad…).
4. **Personaje**: en `content/personajes-c.js`, `MR.add.character(id, { name, el, playable: true, pack: 'c2', characterCardId: 'c2_0XX', rivalDeck: [[nivel 1: 20 cartas], [+5], [+5]] })` y su reliquia con `MR.add.relic`.
5. **Inicio**: todos los personajes empiezan igual (carta destacada del sobre + 2 sobres propios + 1 de expansión, y el creador de mazos). `Run.useClassicDeck(run)` arma la lista clásica cuando un personaje la tiene (pruebas o modos especiales).
6. **Exclusividad**: las cartas con `exclusive` no entran en `Run.pool`, `focusCards`, la tienda ni los monocolor; al vencer al personaje, `Run.packChoices` ofrece cartas de su sobre.
7. **Comprobar**: `node tools/validar.cjs` y `npm test` (`test_sobres.cjs` prueba cualquier sobre C automáticamente).

## 27. Reliquias (catálogo relic25, desde 0.2.14)

- **Registro**: exactamente `relic25_001`…`relic25_025` (7 comunes, 10 poco comunes, 4 raras, 4 míticas). Las reliquias anteriores se retiraron de tiendas, recompensas, personajes, jefes y élites; `Run.migrate` las quita de partidas guardadas (inventario, tienda, recompensas y mapa), recalcula los alientos máximos y conserva monedas, mazo, colección y progreso. Un duelo guardado con reliquias antiguas las ignora (`Duel` y `Run.duelOk` filtran ids desconocidos).
- **001–015** conceden su carta auxiliar al empezar cada combate (`AV.relicGrant`, en `keep()`): las de campo entran antes del primer turno sin lanzarse y después se resuelven sus disparos de entrada; las de mano se añaden tras los mulligans (no son robos). Se conceden una vez por combate; guardar y cargar no las repite. Llevan `relicGrant: true`.
- **016–023**: `anthem` de reliquia aplicado en `stats()` a tus criaturas según color real, incoloro o valor de maná (las fichas tienen valor 0; las fichas copia copian el coste).
- **024**: `Run.ensureCharacterPack` garantiza un sobre de personaje sin comprar en la tienda inicial, cada reroll y al obtener la reliquia con la tienda abierta (no toca compras hechas ni el sobre personal de la primera tienda). Precios y rarezas internas sin cambios.
- **025**: `Run.buy` de una carta suelta añade `Run.cardChoices(run, 1, 0, [id])` y la guarda en `it.extra` (y `shop.lastExtra`); la compra ya vendida no se repite tras recargar. Sobres y reliquias no la disparan.
- Motor añadido: `doublePT`, `chargeDraw`, `exileGainPower`, `winOnEmptyDraw`, `angelTokens`, `graveWatch`, Aura `animateDead`, objetivo `graveAny`. Declarar atacantes desde main1 abre el combate (dispara `eachCombat`/`yourCombat`).
- **Reliquias de personaje (desactivadas por ahora)**: ningún personaje tiene reliquia y la tienda solo vende las 25. Para darle una en el futuro: declárala en `reliquias.js` con `starter: true` (así nunca sale en tiendas ni recompensas) y añade `relic: 'id'` al personaje en `personajes.js` / `personajes-c.js`. `Run.create` se la entrega al empezar y entra en cada duelo; el validador comprueba que exista.
- Pruebas: `tests/test_reliquias.cjs` (las 8 comprobaciones del documento + 80 duelos IA). Las pruebas antiguas que usaban reliquias como atajo usan fichas de prueba en `tests/fixtures-reliquias.cjs`, que no existen en el juego.
