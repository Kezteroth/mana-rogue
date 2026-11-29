/* v0.2.37: Nuevo sobre C1 · Dr Doom (50 cartas), nuevo personaje Loki y sobre C20 · Loki (50 cartas). */
(function(MR){'use strict';

// 1. Ficha y 4 cartas nuevas verificadas en Scryfall (1 para Doom C1, 3 para Loki C20)
const NEW_037 = {
  c37t_fire_soldier: {
    id: 'c37t_fire_soldier', name: 'Soldado Maestro del Fuego', type: 'creature',
    cardTypes: ['creature'], types: ['Soldado'], sub: 'Soldado', cost: 'F', el: 'F',
    r: 0, p: 2, t: 2, g: '🔥', token: true,
    tx: 'Controlar el fuego 1 (al atacar, agrega {F}).',
    faceImage: 'art/cards/c8_c19/c37t_fire_soldier.webp', img: 'art/cards/c8_c19/c37t_fire_soldier.webp',
    atk: [{ k: 'mech', a: 'c35AddMana', colors: 'F' }]
  },
  c37_lethal_scheme: {
    id: 'c37_lethal_scheme', name: 'Lethal Scheme', type: 'instant',
    cardTypes: ['instant'], cost: '2NN', el: 'N', r: 3, g: '💀',
    tx: 'Convocar. Destruye la criatura objetivo rival. Robas 1 carta y pones un contador +1/+1 sobre una criatura que controlas.',
    faceImage: 'art/cards/c8_c19/c37_lethal_scheme.webp', img: 'art/cards/c8_c19/c37_lethal_scheme.webp',
    tg: 'opp', fx: [{ k: 'destroy', w: 't' }, { k: 'draw', n: 1 }, { k: 'mech', a: 'c35BuffTwo' }]
  },
  c37_firebender_ascension: {
    id: 'c37_firebender_ascension', name: 'Firebender Ascension', type: 'enchantment',
    cardTypes: ['enchantment'], cost: '1F', el: 'F', r: 3, g: '🔥',
    tx: 'Al entrar, crea una ficha de Soldado rojo 2/2 con controlar el fuego 1. Cuando tus criaturas ataquen, acumula contadores de búsqueda y potencia tus ataques.',
    faceImage: 'art/cards/c8_c19/c37_firebender_ascension.webp', img: 'art/cards/c8_c19/c37_firebender_ascension.webp',
    etb: [{ k: 'b2', a: 'token', id: 'c37t_fire_soldier', n: 1 }],
    mech: { firebenderAsc37: true }
  },
  c37_gogo_mime: {
    id: 'c37_gogo_mime', name: 'Gogo, Mysterious Mime', type: 'creature',
    cardTypes: ['creature'], types: ['Hechicero'], sub: 'Hechicero', cost: '3F', el: 'F',
    r: 3, p: 2, t: 2, g: '🎭', legendary: true,
    tx: 'Al comienzo del combate en tu turno, Gogo copia la fuerza de otra criatura que controlas y ambas obtienen +2/+0 y prisa hasta el final del turno.',
    faceImage: 'art/cards/c8_c19/c37_gogo_mime.webp', img: 'art/cards/c8_c19/c37_gogo_mime.webp',
    mech: { gogoMime37: true }
  },
  c37_teferis_veil: {
    id: 'c37_teferis_veil', name: "Teferi's Veil", type: 'enchantment',
    cardTypes: ['enchantment'], cost: '1M', el: 'M', r: 2, g: '💧',
    tx: 'Siempre que una criatura que controlas ataque, se desvanece tras el combate (gana antimaleficio e indestructible hasta el final del turno).',
    faceImage: 'art/cards/c8_c19/c37_teferis_veil.webp', img: 'art/cards/c8_c19/c37_teferis_veil.webp',
    mech: { teferiVeil37: true }
  }
};
Object.assign(MR.CARDS, NEW_037);
MR.CARD_FACES = MR.CARD_FACES || {};
for (const id of Object.keys(NEW_037)) MR.CARD_FACES[id] = NEW_037[id].faceImage;

// 2. Nuevo sobre C1 · Dr Doom (exactamente las 50 cartas solicitadas)
const DOOM_C = [
  'c1_022', 'c1_026', 'c1_039', 'c1_042', 'c1_049', 'c1_060', 'c1_064',
  'c1_076', 'c1_077', 'c1_080', 'c1_084', 'c1_085', 'c1_097'
];
const DOOM_U = [
  'c1_008', 'c1_015', 'c1_020', 'c1_030', 'c1_035', 'c1_037', 'c1_051',
  'c1_071', 'c1_072', 'c1_073', 'c1_079', 'c1_091', 'c1_095'
];
const DOOM_R = [
  'c1_005', 'c1_006', 'c1_007', 'c1_010', 'c1_025', 'c1_033', 'c1_036',
  'c1_043', 'c1_050', 'c37_lethal_scheme', 'c1_056', 'c1_057', 'c1_070',
  'c1_081', 'c1_082', 'c1_089', 'c1_093', 'c1_098', 'c1_099'
];
const DOOM_M = [
  'c1_024', 'c1_045', 'c1_053', 'c1_065', 'c1_094'
];

// 3. Nuevo sobre C20 · Loki (exactamente las 50 cartas solicitadas)
const LOKI_C = [
  'c1_002', 'c1_013', 'c1_018', 'c1_031', 'c1_040', 'c1_041', 'c1_048',
  'c1_061', 'c1_062', 'c1_068', 'c1_069', 'c1_083', 'c1_011'
];
const LOKI_U = [
  'c1_003', 'c1_016', 'c1_028', 'c1_032', 'c1_037', 'c1_046', 'c1_052',
  'c1_055', 'c1_063', 'c1_067', 'c1_090', 'c37_teferis_veil', 'c35_goblin_bombardment'
];
const LOKI_R = [
  'c1_001', 'c1_004', 'c1_009', 'c35_chaos_warp', 'c1_017', 'upd022_ecc_93',
  'c1_027', 'c1_043', 'c37_firebender_ascension', 'c37_gogo_mime', 'c1_038',
  'c1_047', 'c1_058', 'c1_066', 'c1_075', 'c1_086', 'c1_087', 'c1_088', 'c1_096'
];
const LOKI_M = [
  'c1_054', 'c1_023', 'c1_044', 'c1_092', 'upd022_dmr_139'
];

function buildPack(id, code, name, g, el, img, charCardId, C, U, R, M) {
  const all = C.concat(U, R, M);
  const rarities = {};
  for (const x of C) rarities[x] = 'C';
  for (const x of U) rarities[x] = 'U';
  for (const x of R) rarities[x] = 'R';
  for (const x of M) rarities[x] = 'M';
  // Asegurar rarezas numéricas coherentes en MR.CARDS para las slots del sobre
  for (const x of C) if (MR.CARDS[x]) { MR.CARDS[x].r = 1; MR.CARDS[x].mythic = false; }
  for (const x of U) if (MR.CARDS[x]) { MR.CARDS[x].r = 2; MR.CARDS[x].mythic = false; }
  for (const x of R) if (MR.CARDS[x]) { MR.CARDS[x].r = 3; MR.CARDS[x].mythic = false; }
  for (const x of M) if (MR.CARDS[x]) { MR.CARDS[x].r = 3; MR.CARDS[x].mythic = true; }
  return {
    id, code, name, g, el, img, coverImage: img,
    size: 8, price: (MR.ECONOMY && MR.ECONOMY.packPrice) || 28, personal: true, type: 'character', exclusive: true,
    sub: 'Sobre de personaje · 50 cartas',
    characterCardId: charCardId,
    b1Printings: all,
    common: C.concat(U),
    rare: R.concat(M),
    rarities,
    names: all.map(x => (MR.CARDS[x] && MR.CARDS[x].name) || x),
    slots: [['common', 5], ['uncommon', 2], ['premium', 1]],
    mythicWeight: 0.5
  };
}

MR.PACKS.c1 = buildPack('c1', 'C1', 'C1 · Dr Doom', '🎭', 'MNF', 'art/packs/c1.webp', 'c1_024', DOOM_C, DOOM_U, DOOM_R, DOOM_M);
MR.PACKS.c20 = buildPack('c20', 'C20', 'C20 · Loki', '🐍', 'MNF', 'art/packs/c20.webp', 'c1_054', LOKI_C, LOKI_U, LOKI_R, LOKI_M);

// 4. Mazos de 3 niveles (20 / 25 / 30 cartas) para Doom (nuevo C1) y Loki (nuevo C20)
const DOOM_TIERS = [
  [
    ['c1_024',1],['c1_022',2],['c1_026',2],['c1_039',1],['c1_042',1],['c1_060',1],
    ['c1_076',1],['c1_077',1],['c1_084',1],['c1_097',1],
    ['mtg_island',2],['mtg_swamp',4],['mtg_mountain',2]
  ],
  [
    ['c1_024',1],['c1_022',2],['c1_026',2],['c1_039',1],['c1_042',1],['c1_060',1],
    ['c1_076',1],['c1_077',1],['c1_084',1],['c1_085',1],['c1_097',1],['c1_020',1],['c37_lethal_scheme',1],
    ['mtg_island',3],['mtg_swamp',4],['mtg_mountain',3]
  ],
  [
    ['c1_024',1],['c1_045',1],['c1_022',2],['c1_026',2],['c1_039',1],['c1_042',1],
    ['c1_060',1],['c1_076',1],['c1_077',1],['c1_084',1],['c1_085',1],['c1_097',1],
    ['c1_020',1],['c1_030',1],['c37_lethal_scheme',1],['c1_070',1],
    ['mtg_island',4],['mtg_swamp',5],['mtg_mountain',3]
  ]
];

const LOKI_TIERS = [
  [
    ['c1_054',1],['c1_002',2],['c1_013',2],['c1_018',1],['c1_031',1],['c1_040',1],
    ['c1_041',1],['c1_068',1],['c1_069',1],['c37_teferis_veil',1],
    ['mtg_island',2],['mtg_swamp',4],['mtg_mountain',2]
  ],
  [
    ['c1_054',1],['c1_002',2],['c1_013',2],['c1_018',1],['c1_031',1],['c1_040',1],
    ['c1_041',1],['c1_068',1],['c1_069',1],['c37_teferis_veil',1],['c1_055',1],
    ['c37_firebender_ascension',1],['c37_gogo_mime',1],
    ['mtg_island',3],['mtg_swamp',4],['mtg_mountain',3]
  ],
  [
    ['c1_054',1],['c1_023',1],['c1_002',2],['c1_013',2],['c1_018',1],['c1_031',1],
    ['c1_040',1],['c1_041',1],['c1_068',1],['c1_069',1],['c37_teferis_veil',1],
    ['c1_055',1],['c1_052',1],['c37_firebender_ascension',1],['c37_gogo_mime',1],['c35_chaos_warp',1],
    ['mtg_island',4],['mtg_swamp',5],['mtg_mountain',3]
  ]
];

// Actualizar Doom (STARTERS, CHARACTERS, FOES)
for (const obj of [MR.CHARACTERS && MR.CHARACTERS.doom, MR.STARTERS && MR.STARTERS.doom]) {
  if (!obj) continue;
  obj.pack = 'c1';
  obj.featured = 'c1_024';
  obj.characterCardId = 'c1_024';
  obj.deck = DOOM_TIERS[0];
  obj.tiers = DOOM_TIERS;
}
if (MR.FOES && MR.FOES.doom) MR.FOES.doom.t = DOOM_TIERS;

// Registrar al nuevo personaje Loki (jugable + enemigo en los 3 actos)
const lokiChar = {
  id: 'loki',
  name: 'Loki',
  title: 'Dios del Engaño',
  sub: 'Sobre C20 · Grixis',
  path: 'Ilusiones y Villanos',
  pitch: 'Engaña al rival con copias, ilusiones, HYDRA y ataques sorpresa de Grixis.',
  el: 'MNF',
  g: '🐍',
  img: 'art/portraits/loki.webp',
  portrait: 'art/portraits/loki.webp',
  pack: 'c20',
  startPacks: ['c20', 'c20'],
  featured: 'c1_054',
  characterCardId: 'c1_054',
  deck: LOKI_TIERS[0],
  tiers: LOKI_TIERS,
  tierLife: [10, 20, 20],
  t: LOKI_TIERS,
  independentTiers: true,
  playable: true
};
if (MR.CHARACTERS) MR.CHARACTERS.loki = lokiChar;
if (MR.STARTERS) MR.STARTERS.loki = Object.assign({}, lokiChar);
if (MR.FOES) MR.FOES.loki = {
  id: 'loki', name: 'Loki', title: 'Dios del Engaño', el: 'MNF', g: '🐍',
  img: 'art/portraits/loki.webp', pack: 'c20', tiers: LOKI_TIERS, t: LOKI_TIERS, tierLife: [10, 20, 20]
};
if (Array.isArray(MR.ACTS)) {
  for (const act of MR.ACTS) {
    if (act && Array.isArray(act.foes) && !act.foes.includes('loki')) act.foes.push('loki');
  }
}

if (MR.ECONOMY && MR.ECONOMY.packPrice) { for (const pk of Object.values(MR.PACKS)) pk.price = MR.ECONOMY.packPrice; }
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
