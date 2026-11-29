/* v0.2.37: Sistema permanente de tierras básicas temáticas (arte normal no full-art) por personaje.
 * De ahora en adelante, cada personaje define su expansión de tierras en CHAR_LAND_SETS (y ch.landSet)
 * y todas sus expediciones, duelos libres y mazos de rival muestran automáticamente sus tierras temáticas.
 */
(function(MR){'use strict';

const LAND_INFO = {
  S: { name: 'Plains', g: '☀️' },
  M: { name: 'Island', g: '💧' },
  N: { name: 'Swamp', g: '💀' },
  F: { name: 'Mountain', g: '🔥' },
  V: { name: 'Forest', g: '🌳' }
};

// Expansiones de tierras básicas normales (no full-art) configuradas para los personajes
MR.LAND_SETS = {
  msh: { label: 'Marvel Super Heroes', scryfall: 'msh' },
  hob: { label: 'The Hobbit / LTR', scryfall: 'hob', fallback: 'ltr' },
  fdn: { label: 'Foundations', scryfall: 'fdn' },
  acr: { label: "Assassin's Creed", scryfall: 'acr', fallback: 'fdn' },
  lci: { label: 'The Lost Caverns of Ixalan', scryfall: 'lci' },
  inr: { label: 'Innistrad Remastered', scryfall: 'inr' },
  fin: { label: 'Final Fantasy', scryfall: 'fin' },
  ecl: { label: 'Lorwyn Eclipsed', scryfall: 'ecl' }
};

// Mapa permanente personaje -> expansión de tierras básicas
MR.CHAR_LAND_SETS = {
  // Marvel Super Heroes
  doom: 'msh',
  loki: 'msh',
  ironman: 'msh',
  ultron: 'msh',
  capitanamerica: 'msh',
  nickfury: 'msh',
  // El Señor de los Anillos y El Hobbit
  thranduil: 'hob',
  thorin: 'hob',
  smaug: 'hob',
  beorn: 'hob',
  bard: 'hob',
  // Foundations
  arahbo: 'fdn',
  krenko: 'fdn',
  davinci: 'acr', // Assassin's Creed
  // Ixalan (Dinosaurios)
  pantlaza: 'lci',
  ghalta: 'lci',
  // Innistrad (Zombis y Vampiros)
  grimgrin: 'inr',
  timothar: 'inr',
  // Final Fantasy
  vivi: 'fin',
  // Lorwyn Eclipsed
  ashling: 'ecl',
  // Jund / Primal (Disa)
  disa: 'lci'
};

// Registrar las tierras básicas temáticas en MR.CARDS (basic: true)
MR.CARD_FACES = MR.CARD_FACES || {};
for (const setCode of Object.keys(MR.LAND_SETS)) {
  for (const el of ['S', 'M', 'N', 'F', 'V']) {
    const id = 'land_' + setCode + '_' + el;
    const art = 'art/lands/' + setCode + '/' + el + '.webp';
    const info = LAND_INFO[el];
    MR.CARDS[id] = {
      id,
      name: info.name,
      type: 'land',
      cardTypes: ['land'],
      cost: '',
      el,
      r: 0,
      g: info.g,
      basic: true,
      landSet: setCode,
      tx: '{T}: Agrega maná ' + info.name + '.',
      faceImage: art,
      img: art
    };
    MR.CARD_FACES[id] = art;
  }
}

// Helper reutilizable para expediciones, migraciones y duelos libres
MR.basicIdsForChar = function(charId) {
  const ch = (MR.CHARACTERS && MR.CHARACTERS[charId]) || (MR.STARTERS && MR.STARTERS[charId]);
  const setCode = (ch && ch.landSet) || MR.CHAR_LAND_SETS[charId];
  if (!setCode || !MR.LAND_SETS[setCode]) return {};
  const out = {};
  for (const el of ['S', 'M', 'N', 'F', 'V']) {
    const id = 'land_' + setCode + '_' + el;
    if (MR.CARDS[id]) out[el] = id;
  }
  return out;
};

// Reemplazar tierras básicas genéricas en los mazos de todos los personajes y enemigos por las de su expansión
const GENERIC_EL = { mtg_plains: 'S', mtg_island: 'M', mtg_swamp: 'N', mtg_mountain: 'F', mtg_forest: 'V' };
function swapDeckLands(deck, basicIds) {
  if (!Array.isArray(deck) || !Object.keys(basicIds).length) return deck;
  return deck.map(entry => {
    if (!Array.isArray(entry)) return entry;
    const [cid, n] = entry;
    const el = GENERIC_EL[cid] || (MR.CARDS[cid] && MR.CARDS[cid].basic ? MR.CARDS[cid].el : null);
    if (el && basicIds[el]) return [basicIds[el], n];
    return entry;
  });
}

for (const charId of Object.keys(MR.CHARACTERS || {})) {
  const setCode = MR.CHAR_LAND_SETS[charId] || 'fdn';
  const basicIds = MR.basicIdsForChar(charId);
  for (const obj of [MR.CHARACTERS[charId], MR.STARTERS && MR.STARTERS[charId]]) {
    if (!obj) continue;
    obj.landSet = setCode;
    obj.basicIds = basicIds;
    if (Array.isArray(obj.deck)) obj.deck = swapDeckLands(obj.deck, basicIds);
    if (Array.isArray(obj.tiers)) obj.tiers = obj.tiers.map(t => swapDeckLands(t, basicIds));
  }
  if (MR.FOES && MR.FOES[charId]) {
    MR.FOES[charId].landSet = setCode;
    if (Array.isArray(MR.FOES[charId].t)) MR.FOES[charId].t = MR.FOES[charId].t.map(t => swapDeckLands(t, basicIds));
  }
}

})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
