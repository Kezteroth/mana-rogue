/* v0.2.40: Personaje jugable y rival Disa the Restless + Sobre C21 · Disa (50 cartas · Jund NFV). */
(function(MR){'use strict';

const IMG_TOK = id => `art/cards/c21/${id}.webp`;
const IMG = id => `art/cards/c21/${id}.webp`;

const TOKENS_C21 = {
  c21t_tarmogoyf: {
    id: 'c21t_tarmogoyf', name: 'Tarmogoyf', type: 'creature',
    cardTypes: ['creature'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '1V', el: 'V', r: 0, p: 0, t: 1, g: '🦴', token: true,
    tx: 'La fuerza de Tarmogoyf es igual al número de tipos de carta entre las cartas en todos los cementerios y su resistencia es igual a ese número más 1.',
    faceImage: IMG_TOK('c21t_tarmogoyf'), img: IMG_TOK('c21t_tarmogoyf'),
    mech: { goyfTypes: true }
  },
  c21t_mutavault: {
    id: 'c21t_mutavault', name: 'Mutavault', type: 'land',
    cardTypes: ['land'], types: [], sub: '',
    cost: '', el: '', r: 0, g: '⛰️', token: true,
    tx: '{T}: Agrega {C}. {1}: Mutavault se convierte en una criatura 2/2 con todos los tipos de criatura hasta el final del turno. Sigue siendo una tierra.',
    faceImage: IMG_TOK('c21t_mutavault'), img: IMG_TOK('c21t_mutavault'),
    mech: { mutavault: true, mana: 'C' }
  },
  c21t_shapeshifter: {
    id: 'c21t_shapeshifter', name: 'Cambiaformas', type: 'creature',
    cardTypes: ['creature'], types: ['Cambiaformas', 'Lhurgoyf'], sub: 'Cambiaformas',
    cost: '', el: 'M', r: 0, p: 2, t: 2, g: '🌀', token: true, changeling: true,
    tx: 'Cambiaformas (esta criatura tiene todos los tipos de criatura).',
    faceImage: IMG_TOK('c21t_shapeshifter'), img: IMG_TOK('c21t_shapeshifter')
  },
  c21t_insect: {
    id: 'c21t_insect', name: 'Insecto', type: 'creature',
    cardTypes: ['creature'], types: ['Insecto'], sub: 'Insecto',
    cost: '', el: 'V', r: 0, p: 1, t: 1, g: '🪲', token: true,
    tx: 'Ficha de criatura Insecto verde 1/1.',
    faceImage: IMG_TOK('c21t_insect'), img: IMG_TOK('c21t_insect')
  },
  c21t_zombie: {
    id: 'c21t_zombie', name: 'Zombi', type: 'creature',
    cardTypes: ['creature'], types: ['Zombi'], sub: 'Zombi',
    cost: '', el: 'N', r: 0, p: 2, t: 2, g: '🧟', token: true,
    tx: 'Ficha de criatura Zombi negra 2/2.',
    faceImage: IMG_TOK('c21t_zombie'), img: IMG_TOK('c21t_zombie')
  },
  c21t_copy: {
    id: 'c21t_copy', name: 'Copia', type: 'creature',
    cardTypes: ['creature'], types: ['Copia'], sub: 'Copia',
    cost: '', el: '', r: 0, p: 0, t: 0, g: '🪞', token: true,
    tx: 'Ficha de copia.',
    faceImage: IMG_TOK('c21t_copy'), img: IMG_TOK('c21t_copy')
  },
  c21t_fanatic_rhonas: {
    id: 'c21t_fanatic_rhonas', name: 'Fanatic of Rhonas', type: 'creature',
    cardTypes: ['creature'], types: ['Zombi', 'Serpiente', 'Druida'], sub: 'Zombi Serpiente Druida',
    cost: '', el: 'N', r: 0, p: 4, t: 4, g: '🐍', token: true,
    tx: '{T}: Agrega {V}. Si controlas una criatura con fuerza 4+, agrega {V}{V}{V}{V}.',
    faceImage: IMG_TOK('c21t_fanatic_rhonas'), img: IMG_TOK('c21t_fanatic_rhonas'),
    mech: { mana: 'V', fanaticRhonas35: true }
  }
};

const NEW_C21 = {
  // ── MÍTICAS (4) ──────────────────────────────────────────────────────────────
  c21_disa: {
    id: 'c21_disa', name: 'Disa the Restless', type: 'creature',
    cardTypes: ['creature'], types: ['Humano', 'Explorador'], sub: 'Humano Explorador',
    cost: '2NFV', el: 'NFV', r: 3, mythic: true, legendary: true, p: 5, t: 6, g: '🦴',
    tx: 'Siempre que una carta de permanente Lhurgoyf vaya a tu cementerio desde cualquier parte que no sea el campo de batalla, ponla en el campo bajo tu control. Siempre que una o más criaturas que controlas hagan daño de combate a un jugador, crea una ficha Tarmogoyf.',
    faceImage: IMG('c21_disa'), img: IMG('c21_disa'),
    mech: { disaRestless: true }
  },
  c21_coram: {
    id: 'c21_coram', name: 'Coram, the Undertaker', type: 'creature',
    cardTypes: ['creature'], types: ['Humano', 'Guerrero'], sub: 'Humano Guerrero',
    cost: '1NFV', el: 'NFV', r: 3, mythic: true, legendary: true, p: 0, t: 5, g: '⚰️',
    tx: 'Mientras sea tu turno, Coram obtiene +X/+0, donde X es la mayor fuerza entre las cartas de criatura en todos los cementerios. Cuando Coram ataca, cada jugador muele una carta. Durante tu turno, puedes jugar una tierra y lanzar un hechizo entre las cartas que fueron a cementerios este turno.',
    faceImage: IMG('c21_coram'), img: IMG('c21_coram'),
    mech: { coramUndertaker: true }
  },
  c21_pyrogoyf: {
    id: 'c21_pyrogoyf', name: 'Pyrogoyf', type: 'creature',
    cardTypes: ['creature'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '3F', el: 'F', r: 3, mythic: true, p: 0, t: 1, g: '🔥',
    tx: 'La fuerza de Pyrogoyf es igual al número de tipos de carta en todos los cementerios y su resistencia es ese número más 1. Siempre que Pyrogoyf u otro Lhurgoyf entre bajo tu control, esa criatura hace daño igual a su fuerza a cualquier objetivo.',
    faceImage: IMG('c21_pyrogoyf'), img: IMG('c21_pyrogoyf'),
    mech: { goyfTypes: true, pyrogoyf: true }
  },
  c21_soul_stone: {
    id: 'c21_soul_stone', name: 'The Soul Stone', type: 'artifact',
    cardTypes: ['artifact'], types: ['Gema del Infinito'], sub: 'Gema del Infinito',
    cost: '1N', el: 'N', r: 3, mythic: true, legendary: true, kw: ['indestructible'], g: '💎',
    tx: 'Indestructible. {T}: Agrega {B}. {6}{B}, {T}, exiliar una criatura que controlas: Canaliza La Gema del Alma. ∞ — Al comienzo de tu mantenimiento, si está canalizada, devuelve la carta de criatura objetivo de tu cementerio al campo de batalla.',
    faceImage: IMG('c21_soul_stone'), img: IMG('c21_soul_stone'),
    mech: { soulStone: true, manaColor: 'N' }
  },

  // ── RARAS (10: 2 reutilizadas + 8 nuevas) ────────────────────────────────────
  c21_barrowgoyf: {
    id: 'c21_barrowgoyf', name: 'Barrowgoyf', type: 'creature',
    cardTypes: ['creature'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '2N', el: 'N', r: 3, p: 0, t: 1, kw: ['deathtouch', 'lifelink'], g: '💀',
    tx: 'Toque mortal, vínculo vital. Su fuerza es igual al número de tipos de carta en todos los cementerios y su resistencia es ese número más 1. Cuando hace daño de combate a un jugador, puedes moler esa misma cantidad de cartas y poner una criatura de entre ellas en tu mano.',
    faceImage: IMG('c21_barrowgoyf'), img: IMG('c21_barrowgoyf'),
    mech: { goyfTypes: true, barrowgoyf: true }
  },
  c21_polygoyf: {
    id: 'c21_polygoyf', name: 'Polygoyf', type: 'creature',
    cardTypes: ['creature'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '2V', el: 'V', r: 3, p: 0, t: 1, kw: ['trample'], g: '🌿',
    tx: 'Arrollar, miríada. La fuerza de Polygoyf es igual al número de tipos de carta en todos los cementerios y su resistencia es ese número más 1.',
    faceImage: IMG('c21_polygoyf'), img: IMG('c21_polygoyf'),
    mech: { goyfTypes: true }
  },
  c21_deflecting_swat: {
    id: 'c21_deflecting_swat', name: 'Deflecting Swat', type: 'instant',
    cardTypes: ['instant'], cost: '2F', el: 'F', r: 3, g: '⚡',
    tx: 'Si controlas una criatura legendaria, puedes lanzar este hechizo sin pagar su coste de maná. Da antimaleficio a tus criaturas hasta el final del turno y puedes contrarrestar un hechizo rival en la pila o protegerte del próximo daño.',
    faceImage: IMG('c21_deflecting_swat'), img: IMG('c21_deflecting_swat'),
    fx: [{ k: 'mech', a: 'disa_deflectingSwat' }],
    mech: { freeWithLegendary: true }
  },
  c21_maskwood_nexus: {
    id: 'c21_maskwood_nexus', name: 'Maskwood Nexus', type: 'artifact',
    cardTypes: ['artifact'], cost: '4', el: '', r: 3, g: '🌀',
    tx: 'Las criaturas que controlas, tus hechizos de criatura y las cartas de criatura que posees fuera del campo tienen todos los tipos de criatura (incluyendo Lhurgoyf). {3}, {T}: Crea una ficha de criatura Cambiaformas azul 2/2 con cambiaformas.',
    faceImage: IMG('c21_maskwood_nexus'), img: IMG('c21_maskwood_nexus'),
    mech: { maskwoodNexus: true }
  },
  c21_springheart_nantuko: {
    id: 'c21_springheart_nantuko', name: 'Springheart Nantuko', type: 'creature',
    cardTypes: ['enchantment', 'creature'], types: ['Insecto', 'Monje'], sub: 'Insecto',
    cost: '1V', el: 'V', r: 3, p: 1, t: 1, g: '🪲',
    tx: 'Aterrizaje — Siempre que una tierra entre bajo tu control, crea una ficha de criatura Insecto verde 1/1. Con {1}{G} al activar su habilidad de copia, puedes crear una copia ficha de otra criatura objetivo que controlas.',
    faceImage: IMG('c21_springheart_nantuko'), img: IMG('c21_springheart_nantuko'),
    mech: { springheartNantuko: true }
  },
  c21_multani: {
    id: 'c21_multani', name: "Multani, Yavimaya's Avatar", type: 'creature',
    cardTypes: ['creature'], types: ['Elemental', 'Avatar'], sub: 'Elemental Avatar',
    cost: '4VV', el: 'V', r: 3, legendary: true, p: 0, t: 0, kw: ['reach', 'trample'], g: '🌳',
    tx: 'Alcance, arrollar. Obtiene +1/+1 por cada tierra que controlas y cada carta de tierra en tu cementerio. Desde tu cementerio, paga {1}{G} y devuelve dos tierras que controlas a tu mano: devuelve a Multani a tu mano.',
    faceImage: IMG('c21_multani'), img: IMG('c21_multani'),
    mech: { multaniLands: true }
  },
  c21_worldly_tutor: {
    id: 'c21_worldly_tutor', name: 'Worldly Tutor', type: 'instant',
    cardTypes: ['instant'], cost: 'V', el: 'V', r: 3, g: '🌿',
    tx: 'Busca una carta de criatura en tu biblioteca, revélala, luego baraja y pon esa carta en la parte superior de tu biblioteca.',
    faceImage: IMG('c21_worldly_tutor'), img: IMG('c21_worldly_tutor'),
    fx: [{ k: 'mech', a: 'disa_worldlyTutor' }]
  },
  c21_chandras_ignition: {
    id: 'c21_chandras_ignition', name: "Chandra's Ignition", type: 'sorcery',
    cardTypes: ['sorcery'], cost: '3FF', el: 'F', r: 3, g: '💥',
    tx: 'La criatura objetivo que controlas hace daño igual a su fuerza a cada otra criatura y a cada oponente.',
    faceImage: IMG('c21_chandras_ignition'), img: IMG('c21_chandras_ignition'),
    tg: 'own', fx: [{ k: 'mech', a: 'disa_chandrasIgnition' }]
  },

  // ── POCO COMUNES (20: 2 reutilizadas + 18 nuevas) ────────────────────────────
  c21_altar_goyf: {
    id: 'c21_altar_goyf', name: 'Altar of the Goyf', type: 'artifact',
    cardTypes: ['kindred', 'artifact'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '5', el: '', r: 2, g: '🗿',
    tx: 'Artefacto afín — Lhurgoyf. Siempre que una criatura que controlas ataque sola, obtiene +X/+X hasta el final del turno, donde X es el número de tipos de carta en todos los cementerios. Las criaturas Lhurgoyf que controlas tienen arrollar.',
    faceImage: IMG('c21_altar_goyf'), img: IMG('c21_altar_goyf'),
    mech: { altarGoyf: true }
  },
  c21_anger: {
    id: 'c21_anger', name: 'Anger', type: 'creature',
    cardTypes: ['creature'], types: ['Encarnación'], sub: 'Encarnación',
    cost: '3F', el: 'F', r: 2, p: 2, t: 2, kw: ['haste'], g: '😡',
    tx: 'Prisa. Mientras Anger esté en tu cementerio y controles una Montaña, las criaturas que controlas tienen prisa.',
    faceImage: IMG('c21_anger'), img: IMG('c21_anger'),
    mech: { graveGrant: { kw: 'haste', landEl: 'F' } }
  },
  c21_brawn: {
    id: 'c21_brawn', name: 'Brawn', type: 'creature',
    cardTypes: ['creature'], types: ['Encarnación'], sub: 'Encarnación',
    cost: '3V', el: 'V', r: 2, p: 3, t: 3, kw: ['trample'], g: '💪',
    tx: 'Arrollar. Mientras Brawn esté en tu cementerio y controles un Bosque, las criaturas que controlas tienen arrollar.',
    faceImage: IMG('c21_brawn'), img: IMG('c21_brawn'),
    mech: { graveGrant: { kw: 'trample', landEl: 'V' } }
  },
  c21_bloodbraid: {
    id: 'c21_bloodbraid', name: 'Bloodbraid Challenger', type: 'creature',
    cardTypes: ['creature'], types: ['Elfo', 'Berserker'], sub: 'Elfo Berserker',
    cost: '3FV', el: 'FV', r: 2, p: 4, t: 3, kw: ['haste'], g: '⚔️',
    tx: 'Prisa, cascada (al lanzarlo, exilia cartas del tope hasta una no tierra de coste menor y lánzala gratis). Escapar — {3}{R}{G}, exiliar otras tres cartas de tu cementerio.',
    faceImage: IMG('c21_bloodbraid'), img: IMG('c21_bloodbraid'),
    mech: { cascade: 5, escape: { cost: '3FV', exile: 3 } }
  },
  c21_buried_alive: {
    id: 'c21_buried_alive', name: 'Buried Alive', type: 'sorcery',
    cardTypes: ['sorcery'], cost: '2N', el: 'N', r: 2, g: '🪦',
    tx: 'Busca hasta tres cartas de criatura en tu biblioteca, ponlas en tu cementerio y luego baraja.',
    faceImage: IMG('c21_buried_alive'), img: IMG('c21_buried_alive'),
    fx: [{ k: 'mech', a: 'disa_buriedAlive' }]
  },
  c21_dread_summons: {
    id: 'c21_dread_summons', name: 'Dread Summons', type: 'sorcery',
    cardTypes: ['sorcery'], cost: 'NN', el: 'N', r: 2, x: true, g: '🧟',
    tx: 'Cada jugador muele X cartas (donde X es el maná adicional pagado). Por cada carta de criatura puesta en un cementerio de esta manera, crea una ficha de Zombi negra 2/2 girada.',
    faceImage: IMG('c21_dread_summons'), img: IMG('c21_dread_summons'),
    fx: [{ k: 'mech', a: 'disa_dreadSummons' }]
  },
  c21_eternal_witness: {
    id: 'c21_eternal_witness', name: 'Eternal Witness', type: 'creature',
    cardTypes: ['creature'], types: ['Humano', 'Chamán'], sub: 'Humano Chamán',
    cost: '1VV', el: 'V', r: 2, p: 2, t: 1, g: '🌿',
    tx: 'Cuando Eternal Witness entre al campo de batalla, puedes devolver la carta objetivo de tu cementerio a tu mano.',
    faceImage: IMG('c21_eternal_witness'), img: IMG('c21_eternal_witness'),
    etb: [{ k: 'mech', a: 'disa_regrow', filter: 'any' }]
  },
  c21_fabled_passage: {
    id: 'c21_fabled_passage', name: 'Fabled Passage', type: 'land',
    cardTypes: ['land'], cost: '', el: '', r: 2, g: '🗺️',
    tx: '{T}, sacrificar Fabled Passage: Busca una tierra básica en tu biblioteca, ponla en el campo girada y baraja. Luego, si controlas cuatro o más tierras, enderézala.',
    faceImage: IMG('c21_fabled_passage'), img: IMG('c21_fabled_passage'),
    mech: { fetchBasic: { untapAt4: true }, mana: 'C' }
  },
  c21_ignoble_hierarch: {
    id: 'c21_ignoble_hierarch', name: 'Ignoble Hierarch', type: 'creature',
    cardTypes: ['creature'], types: ['Trasgo', 'Chamán'], sub: 'Trasgo Chamán',
    cost: 'V', el: 'V', r: 2, p: 0, t: 1, g: '🔥',
    tx: 'Exaltado (cuando una criatura que controlas ataca sola, obtiene +1/+1 hasta el final del turno). {T}: Agrega {B}, {R} o {G}.',
    faceImage: IMG('c21_ignoble_hierarch'), img: IMG('c21_ignoble_hierarch'),
    mech: { exalted: 1, manaColors: ['N', 'F', 'V'] }
  },
  c21_lhurgoyf: {
    id: 'c21_lhurgoyf', name: 'Lhurgoyf', type: 'creature',
    cardTypes: ['creature'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '2VV', el: 'V', r: 2, p: 0, t: 1, g: '🦴',
    tx: 'La fuerza de Lhurgoyf es igual al número de cartas de criatura en todos los cementerios y su resistencia es igual a ese número más 1.',
    faceImage: IMG('c21_lhurgoyf'), img: IMG('c21_lhurgoyf'),
    mech: { goyfCreatures: 'p1' }
  },
  c21_mortivore: {
    id: 'c21_mortivore', name: 'Mortivore', type: 'creature',
    cardTypes: ['creature'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '2NN', el: 'N', r: 2, p: 0, t: 0, g: '💀',
    tx: 'La fuerza y la resistencia de Mortivore son cada una iguales al número de cartas de criatura en todos los cementerios. {B}: Regenera a Mortivore (gana un escudo protector este turno).',
    faceImage: IMG('c21_mortivore'), img: IMG('c21_mortivore'),
    mech: { goyfCreatures: 'eq', regenerateCost: 'N' }
  },
  c21_mutable_explorer: {
    id: 'c21_mutable_explorer', name: 'Mutable Explorer', type: 'creature',
    cardTypes: ['creature'], types: ['Cambiaformas', 'Lhurgoyf'], sub: 'Cambiaformas',
    cost: '2V', el: 'V', r: 2, p: 1, t: 1, changeling: true, g: '🌀',
    tx: 'Cambiaformas (esta carta tiene todos los tipos de criatura). Cuando entra al campo de batalla, crea una ficha de tierra Mutavault girada.',
    faceImage: IMG('c21_mutable_explorer'), img: IMG('c21_mutable_explorer'),
    etb: [{ k: 'mech', a: 'disa_mutavaultToken' }]
  },
  c21_necrogoyf: {
    id: 'c21_necrogoyf', name: 'Necrogoyf', type: 'creature',
    cardTypes: ['creature'], types: ['Lhurgoyf'], sub: 'Lhurgoyf',
    cost: '3NN', el: 'N', r: 2, p: 0, t: 4, g: '☠️',
    tx: 'La fuerza de Necrogoyf es igual al número de cartas de criatura en todos los cementerios. Al comienzo del mantenimiento de cada jugador, ese jugador descarta una carta. Demencia {1}{B}{B}.',
    faceImage: IMG('c21_necrogoyf'), img: IMG('c21_necrogoyf'),
    mech: { goyfCreatures: 'p4', necrogoyfUpkeep: true, madness: '1NN' }
  },
  c21_no_one_left_behind: {
    id: 'c21_no_one_left_behind', name: 'No One Left Behind', type: 'sorcery',
    cardTypes: ['sorcery'], cost: '4N', el: 'N', r: 2, g: '⚰️',
    tx: 'Devuelve la carta de criatura objetivo de tu cementerio al campo de batalla. Si su valor de maná es 3 o menos, roba una carta.',
    faceImage: IMG('c21_no_one_left_behind'), img: IMG('c21_no_one_left_behind'),
    fx: [{ k: 'mech', a: 'disa_noOneLeftBehind' }]
  },
  c21_rhythm_wild: {
    id: 'c21_rhythm_wild', name: 'Rhythm of the Wild', type: 'enchantment',
    cardTypes: ['enchantment'], cost: '1FV', el: 'FV', r: 2, g: '🥁',
    tx: 'Los hechizos de criatura que controlas no pueden ser contrarrestados. Las criaturas que no sean fichas que controlas tienen disturbio (entran con un contador +1/+1 o con prisa).',
    faceImage: IMG('c21_rhythm_wild'), img: IMG('c21_rhythm_wild'),
    mech: { rhythmWild: true }
  },
  c21_sizzling_changeling: {
    id: 'c21_sizzling_changeling', name: 'Sizzling Changeling', type: 'creature',
    cardTypes: ['creature'], types: ['Cambiaformas', 'Lhurgoyf'], sub: 'Cambiaformas',
    cost: '2F', el: 'F', r: 2, p: 3, t: 2, changeling: true, g: '🔥',
    tx: 'Cambiaformas (esta carta tiene todos los tipos de criatura). Cuando esta criatura muera, exilia la carta superior de tu biblioteca; podrás jugarla hasta el final de tu próximo turno.',
    faceImage: IMG('c21_sizzling_changeling'), img: IMG('c21_sizzling_changeling'),
    dies: [{ k: 'mech', a: 'disa_impulseExile', n: 1 }]
  },
  c21_syr_konrad: {
    id: 'c21_syr_konrad', name: 'Syr Konrad, the Grim', type: 'creature',
    cardTypes: ['creature'], types: ['Humano', 'Caballero'], sub: 'Humano Caballero',
    cost: '3NN', el: 'N', r: 2, legendary: true, p: 5, t: 4, g: '⚔️',
    tx: 'Siempre que otra criatura muera, una carta de criatura vaya a un cementerio desde cualquier parte que no sea el campo, o una carta de criatura salga de tu cementerio, Syr Konrad hace 1 daño a cada oponente. {1}{B}: Cada jugador muele una carta.',
    faceImage: IMG('c21_syr_konrad'), img: IMG('c21_syr_konrad'),
    mech: { syrKonrad: true }
  },
  c21_tarmogoyf_nest: {
    id: 'c21_tarmogoyf_nest', name: 'Tarmogoyf Nest', type: 'enchantment',
    cardTypes: ['enchantment'], types: ['Aura'], sub: 'Aura',
    cost: '2V', el: 'V', r: 2, g: '🥚',
    tx: 'Encanta una tierra que controlas. {1}{G}, girar la tierra encantada: Crea una ficha de criatura Tarmogoyf verde */1+*.',
    faceImage: IMG('c21_tarmogoyf_nest'), img: IMG('c21_tarmogoyf_nest'),
    mech: { tarmogoyfNest: true }
  },

  // ── COMUNES (16: 3 reutilizadas + 13 nuevas) ─────────────────────────────────
  c21_cultivate: {
    id: 'c21_cultivate', name: 'Cultivate', type: 'sorcery',
    cardTypes: ['sorcery'], cost: '2V', el: 'V', r: 1, g: '🌱',
    tx: 'Busca hasta dos cartas de tierra básica en tu biblioteca, revélalas, pon una en el campo de batalla girada y la otra en tu mano, luego baraja.',
    faceImage: IMG('c21_cultivate'), img: IMG('c21_cultivate'),
    fx: [{ k: 'mech', a: 'disa_cultivate' }]
  },
  c21_evolving_wilds: {
    id: 'c21_evolving_wilds', name: 'Evolving Wilds', type: 'land',
    cardTypes: ['land'], cost: '', el: '', r: 1, g: '🏔️',
    tx: '{T}, sacrificar Evolving Wilds: Busca una carta de tierra básica en tu biblioteca, ponla en el campo de batalla girada y luego baraja.',
    faceImage: IMG('c21_evolving_wilds'), img: IMG('c21_evolving_wilds'),
    mech: { fetchBasic: { untapAt4: false }, mana: 'C' }
  },
  c21_grapple_past: {
    id: 'c21_grapple_past', name: 'Grapple with the Past', type: 'instant',
    cardTypes: ['instant'], cost: '1V', el: 'V', r: 1, g: '🌿',
    tx: 'Muele tres cartas, luego puedes devolver una carta de criatura o tierra de tu cementerio a tu mano.',
    faceImage: IMG('c21_grapple_past'), img: IMG('c21_grapple_past'),
    fx: [{ k: 'mech', a: 'disa_millAndRegrow', mill: 3, filter: 'creaOrLand' }]
  },
  c21_graveshifter: {
    id: 'c21_graveshifter', name: 'Graveshifter', type: 'creature',
    cardTypes: ['creature'], types: ['Cambiaformas', 'Lhurgoyf'], sub: 'Cambiaformas',
    cost: '3N', el: 'N', r: 1, p: 2, t: 2, changeling: true, g: '💀',
    tx: 'Cambiaformas (esta carta tiene todos los tipos de criatura). Cuando Graveshifter entre al campo, puedes devolver la carta de criatura objetivo de tu cementerio a tu mano.',
    faceImage: IMG('c21_graveshifter'), img: IMG('c21_graveshifter'),
    etb: [{ k: 'mech', a: 'disa_regrow', filter: 'creature' }]
  },
  c21_grisly_salvage: {
    id: 'c21_grisly_salvage', name: 'Grisly Salvage', type: 'instant',
    cardTypes: ['instant'], cost: 'NV', el: 'NV', r: 1, g: '🕸️',
    tx: 'Revela las cinco primeras cartas de tu biblioteca. Puedes poner una carta de criatura o tierra de entre ellas en tu mano. Pon el resto en tu cementerio.',
    faceImage: IMG('c21_grisly_salvage'), img: IMG('c21_grisly_salvage'),
    fx: [{ k: 'mech', a: 'disa_digToGrave', n: 5, filter: 'creaOrLand' }]
  },
  c21_myriad_landscape: {
    id: 'c21_myriad_landscape', name: 'Myriad Landscape', type: 'land',
    cardTypes: ['land'], cost: '', el: '', r: 1, tapped: true, g: '🏞️',
    tx: 'Entra girada. {T}: Agrega {C}. {2}, {T}, sacrificar Myriad Landscape: Busca hasta dos tierras básicas del mismo tipo en tu biblioteca, ponlas en el campo giradas y baraja.',
    faceImage: IMG('c21_myriad_landscape'), img: IMG('c21_myriad_landscape'),
    mech: { myriadLandscape: true, mana: 'C' }
  },
  c21_natures_lore: {
    id: 'c21_natures_lore', name: "Nature's Lore", type: 'sorcery',
    cardTypes: ['sorcery'], cost: '1V', el: 'V', r: 1, g: '🌲',
    tx: 'Busca una carta de Bosque en tu biblioteca, ponla en el campo de batalla enderezada y luego baraja.',
    faceImage: IMG('c21_natures_lore'), img: IMG('c21_natures_lore'),
    fx: [{ k: 'mech', a: 'disa_naturesLore' }]
  },
  c21_pothole_mole: {
    id: 'c21_pothole_mole', name: 'Pothole Mole', type: 'creature',
    cardTypes: ['creature'], types: ['Topo'], sub: 'Topo',
    cost: '2V', el: 'V', r: 1, p: 2, t: 3, g: '🐾',
    tx: 'Cuando esta criatura entre al campo de batalla, muele tres cartas, luego puedes devolver una carta de tierra de tu cementerio a tu mano.',
    faceImage: IMG('c21_pothole_mole'), img: IMG('c21_pothole_mole'),
    etb: [{ k: 'mech', a: 'disa_millAndRegrow', mill: 3, filter: 'land' }]
  },
  c21_putrefy: {
    id: 'c21_putrefy', name: 'Putrefy', type: 'instant',
    cardTypes: ['instant'], cost: '1NV', el: 'NV', r: 1, g: '☠️',
    tx: 'Destruye el artefacto o la criatura objetivo. No puede regenerarse.',
    faceImage: IMG('c21_putrefy'), img: IMG('c21_putrefy'),
    tg: 'c', fx: [{ k: 'mech', a: 'disa_putrefy' }], mech: { putrefyTarget: true }
  },
  c21_riveteers_overlook: {
    id: 'c21_riveteers_overlook', name: 'Riveteers Overlook', type: 'land',
    cardTypes: ['land'], cost: '', el: 'NFV', r: 1, g: '🌋',
    tx: 'Cuando Riveteers Overlook entre al campo, sacrifícala. Cuando lo hagas, busca un Pantano, Montaña o Bosque básico en tu biblioteca, ponlo girado, baraja y gana 1 vida.',
    faceImage: IMG('c21_riveteers_overlook'), img: IMG('c21_riveteers_overlook'),
    etb: [{ k: 'mech', a: 'disa_riveteersOverlook' }]
  },
  c21_sakura_tribe_elder: {
    id: 'c21_sakura_tribe_elder', name: 'Sakura-Tribe Elder', type: 'creature',
    cardTypes: ['creature'], types: ['Serpiente', 'Chamán'], sub: 'Serpiente Chamán',
    cost: '1V', el: 'V', r: 1, p: 1, t: 1, g: '🐍',
    tx: 'Sacrificar Sakura-Tribe Elder: Busca una tierra básica en tu biblioteca, ponla en el campo de batalla girada y luego baraja.',
    faceImage: IMG('c21_sakura_tribe_elder'), img: IMG('c21_sakura_tribe_elder'),
    mech: { sakuraElder: true }
  },
  c21_satyr_wayfinder: {
    id: 'c21_satyr_wayfinder', name: 'Satyr Wayfinder', type: 'creature',
    cardTypes: ['creature'], types: ['Sátiro'], sub: 'Sátiro',
    cost: '1V', el: 'V', r: 1, p: 1, t: 1, g: '🐐',
    tx: 'Cuando Satyr Wayfinder entre al campo, revela las cuatro primeras cartas de tu biblioteca. Puedes poner una tierra de entre ellas en tu mano. Pon el resto en tu cementerio.',
    faceImage: IMG('c21_satyr_wayfinder'), img: IMG('c21_satyr_wayfinder'),
    etb: [{ k: 'mech', a: 'disa_digToGrave', n: 4, filter: 'land' }]
  },
  c21_spore_frog: {
    id: 'c21_spore_frog', name: 'Spore Frog', type: 'creature',
    cardTypes: ['creature'], types: ['Rana'], sub: 'Rana',
    cost: 'V', el: 'V', r: 1, p: 1, t: 1, g: '🐸',
    tx: 'Sacrificar Spore Frog: Prevén todo el daño de combate que fuera a hacerse este turno.',
    faceImage: IMG('c21_spore_frog'), img: IMG('c21_spore_frog'),
    mech: { sporeFrog: true }
  },
  c21_terramorphic_expanse: {
    id: 'c21_terramorphic_expanse', name: 'Terramorphic Expanse', type: 'land',
    cardTypes: ['land'], cost: '', el: '', r: 1, g: '🌄',
    tx: '{T}, sacrificar Terramorphic Expanse: Busca una carta de tierra básica en tu biblioteca, ponla en el campo de batalla girada y luego baraja.',
    faceImage: IMG('c21_terramorphic_expanse'), img: IMG('c21_terramorphic_expanse'),
    mech: { fetchBasic: { untapAt4: false }, mana: 'C' }
  }
};

Object.assign(MR.CARDS, TOKENS_C21, NEW_C21);
MR.CARD_FACES = MR.CARD_FACES || {};
for (const [id, c] of Object.entries(TOKENS_C21)) MR.CARD_FACES[id] = c.faceImage;
for (const [id, c] of Object.entries(NEW_C21)) MR.CARD_FACES[id] = c.faceImage;


// 6 impresiones exclusivas de C21 (conservan intacto el arte original en otros sobres)
const CLONE_C21 = [
  ['c21_aftermath_analyst', 'b3_verde_01', 3, false],
  ['c21_faithless_looting', 'c35_faithless_looting', 1, false],
  ['c21_fanatic_rhonas', 'c35_fanatic_rhonas', 2, false],
  ['c21_garruks_uprising', 'c35_garruks_uprising', 2, false],
  ['c21_selvala', 'b1_ecc_116', 3, false],
  ['c21_stitchers_supplier', 'b1_tdc_196', 1, false]
];
for (const [newId, origId, r, mythic] of CLONE_C21) {
  const base = MR.CARDS[origId];
  if (!base) continue;
  const art = IMG(newId);
  MR.CARDS[newId] = Object.assign({}, base, {
    id: newId, r, mythic, faceImage: art, img: art, faceKind: 'official'
  });
  MR.CARD_FACES[newId] = art;
}

// ── SOBRE C21 · DISA (50 cartas exactas: 13 C · 13 U · 19 R · 5 M) ───────────
const DISA_C = [
  'c21_cultivate',            // Cultivate
  'c21_evolving_wilds',       // Evolving Wilds
  'c21_grapple_past',         // Grapple with the Past
  'c21_graveshifter',         // Graveshifter
  'c21_lhurgoyf',             // Lhurgoyf
  'c21_myriad_landscape',     // Myriad Landscape
  'c21_pothole_mole',         // Pothole Mole
  'c21_riveteers_overlook',   // Riveteers Overlook
  'c21_sakura_tribe_elder',   // Sakura-Tribe Elder
  'c21_satyr_wayfinder',      // Satyr Wayfinder
  'c21_sizzling_changeling',  // Sizzling Changeling
  'c21_spore_frog',           // Spore Frog
  'c21_terramorphic_expanse'  // Terramorphic Expanse
];
const DISA_U = [
  'c21_aftermath_analyst',    // Aftermath Analyst
  'c21_altar_goyf',           // Altar of the Goyf
  'c21_brawn',                // Brawn
  'c21_deflecting_swat',      // Deflecting Swat
  'c21_fabled_passage',       // Fabled Passage
  'c21_faithless_looting',    // Faithless Looting
  'c21_grisly_salvage',       // Grisly Salvage
  'c21_mortivore',            // Mortivore
  'c21_multani',              // Multani, Yavimaya's Avatar
  'c21_mutable_explorer',     // Mutable Explorer
  'c21_natures_lore',         // Nature's Lore
  'c21_no_one_left_behind',   // No One Left Behind
  'c21_putrefy'               // Putrefy
];
const DISA_R = [
  'c21_anger',                // Anger
  'c21_bloodbraid',           // Bloodbraid Challenger
  'c21_buried_alive',         // Buried Alive
  'c21_coram',                // Coram, the Undertaker
  'c21_dread_summons',        // Dread Summons
  'c21_eternal_witness',      // Eternal Witness
  'c21_fanatic_rhonas',       // Fanatic of Rhonas
  'c21_garruks_uprising',     // Garruk's Uprising
  'c21_ignoble_hierarch',     // Ignoble Hierarch
  'c21_maskwood_nexus',       // Maskwood Nexus
  'c21_necrogoyf',            // Necrogoyf
  'c21_polygoyf',             // Polygoyf
  'c21_rhythm_wild',          // Rhythm of the Wild
  'c21_selvala',              // Selvala, Heart of the Wilds
  'c21_springheart_nantuko',  // Springheart Nantuko
  'c21_stitchers_supplier',   // Stitcher's Supplier
  'c21_tarmogoyf_nest',       // Tarmogoyf Nest
  'c21_chandras_ignition',    // Chandra's Ignition
  'c21_worldly_tutor'         // Worldly Tutor
];
const DISA_M = [
  'c21_barrowgoyf',           // Barrowgoyf
  'c21_soul_stone',           // The Soul Stone
  'c21_disa',                 // Disa the Restless
  'c21_pyrogoyf',             // Pyrogoyf
  'c21_syr_konrad'            // Syr Konrad, the Grim
];

const all50 = DISA_C.concat(DISA_U, DISA_R, DISA_M);
const rarities = {};
for (const x of DISA_C) { rarities[x] = 'C'; if (MR.CARDS[x]) { MR.CARDS[x].r = 1; delete MR.CARDS[x].mythic; } }
for (const x of DISA_U) { rarities[x] = 'U'; if (MR.CARDS[x]) { MR.CARDS[x].r = 2; delete MR.CARDS[x].mythic; } }
for (const x of DISA_R) { rarities[x] = 'R'; if (MR.CARDS[x]) { MR.CARDS[x].r = 3; MR.CARDS[x].mythic = false; } }
for (const x of DISA_M) { rarities[x] = 'M'; if (MR.CARDS[x]) { MR.CARDS[x].r = 3; MR.CARDS[x].mythic = true; } }

MR.PACKS.c21 = {
  id: 'c21',
  code: 'C21',
  name: 'C21 · Disa',
  g: '🦴',
  el: 'NFV',
  img: 'art/packs/c21.webp',
  coverImage: 'art/packs/c21.webp',
  size: 8,
  price: (MR.ECONOMY && MR.ECONOMY.packPrice) || 28,
  personal: true,
  type: 'character',
  exclusive: true,
  sub: 'Sobre de personaje · 50 cartas',
  characterCardId: 'c21_disa',
  b1Printings: all50,
  common: DISA_C.concat(DISA_U),
  rare: DISA_R.concat(DISA_M),
  rarities,
  names: all50.map(x => (MR.CARDS[x] && MR.CARDS[x].name) || x),
  slots: [['common', 5], ['uncommon', 2], ['premium', 1]],
  mythicWeight: 0.5
};

// ── MAZOS DE 3 NIVELES (20 / 25 / 30 cartas) ─────────────────────────────────
const DISA_TIERS = [
  // Nivel 1: 12 hechizos (2 R, 0 M) + 8 tierras = 20 cartas
  [
    ['c21_stitchers_supplier', 2], ['c21_satyr_wayfinder', 1], ['c21_sakura_tribe_elder', 1],
    ['c21_faithless_looting', 1], ['c21_grisly_salvage', 1], ['c21_putrefy', 1],
    ['c21_graveshifter', 1], ['c21_lhurgoyf', 1], ['c21_tarmogoyf_nest', 1],
    ['c21_barrowgoyf', 1], ['c21_aftermath_analyst', 1],
    ['mtg_forest', 3], ['mtg_swamp', 2], ['mtg_mountain', 2], ['c21_riveteers_overlook', 1]
  ],
  // Nivel 2: 15 hechizos (incluye 2 M distintas) + 10 tierras = 25 cartas
  [
    ['c21_stitchers_supplier', 1], ['c21_ignoble_hierarch', 1], ['c21_fanatic_rhonas', 1],
    ['c21_sakura_tribe_elder', 1], ['c21_natures_lore', 1], ['c21_faithless_looting', 1],
    ['c21_putrefy', 1], ['c21_buried_alive', 1], ['c21_anger', 1],
    ['c21_barrowgoyf', 1], ['c21_polygoyf', 1], ['c21_garruks_uprising', 1],
    ['c21_syr_konrad', 1], ['c21_disa', 1], ['c21_coram', 1],
    ['mtg_forest', 3], ['mtg_swamp', 3], ['mtg_mountain', 2], ['c21_evolving_wilds', 1], ['c21_fabled_passage', 1]
  ],
  // Nivel 3: 18 hechizos (todos R o M) + 12 tierras = 30 cartas
  [
    ['c21_disa', 2], ['c21_coram', 2], ['c21_pyrogoyf', 2], ['c21_soul_stone', 1],
    ['c21_barrowgoyf', 2], ['c21_polygoyf', 1], ['c21_maskwood_nexus', 1],
    ['c21_selvala', 1], ['c21_springheart_nantuko', 1], ['c21_aftermath_analyst', 1],
    ['c21_multani', 1], ['c21_deflecting_swat', 1], ['c21_worldly_tutor', 1], ['c21_chandras_ignition', 1],
    ['mtg_forest', 3], ['mtg_swamp', 3], ['mtg_mountain', 3],
    ['c21_fabled_passage', 1], ['c21_riveteers_overlook', 1], ['c21_myriad_landscape', 1]
  ]
];

const disaChar = {
  id: 'disa',
  name: 'Disa',
  title: 'La Inquieta',
  sub: 'Sobre C21 · Jund',
  path: 'Lhurgoyfs y Cementerio',
  pitch: 'Llena el cementerio para invocar Lhurgoyfs gigantes, fichas Tarmogoyf y reanimación imparable en Jund.',
  el: 'NFV',
  g: '🦴',
  img: 'art/portraits/disa.webp',
  portrait: 'art/portraits/disa.webp',
  pack: 'c21',
  startPacks: ['c21', 'c21'],
  featured: 'c21_disa',
  characterCardId: 'c21_disa',
  deck: DISA_TIERS[0],
  tiers: DISA_TIERS,
  tierLife: [10, 20, 20],
  t: DISA_TIERS,
  independentTiers: true,
  playable: true
};

if (MR.CHARACTERS) MR.CHARACTERS.disa = disaChar;
if (MR.STARTERS) MR.STARTERS.disa = Object.assign({}, disaChar);
if (MR.FOES) MR.FOES.disa = {
  id: 'disa', name: 'Disa', title: 'La Inquieta', el: 'NFV', g: '🦴',
  img: 'art/portraits/disa.webp', pack: 'c21', tiers: DISA_TIERS, t: DISA_TIERS, tierLife: [10, 20, 20]
};
if (Array.isArray(MR.ACTS)) {
  for (const act of MR.ACTS) {
    if (act && Array.isArray(act.foes) && !act.foes.includes('disa')) act.foes.push('disa');
    if (act && Array.isArray(act.elites) && !act.elites.includes('disa')) act.elites.push('disa');
  }
}

})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
