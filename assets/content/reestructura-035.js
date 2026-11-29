/* v0.2.35: Reestructuración integral — elimina Namor, sobres B1/B2/B3, reliquias de criaturas y cartas sobrantes. */
(function(MR){'use strict';

// 1. Eliminar sobres B1/B2/B3 y sobres heredados de 5 cartas
for (const oldPack of ['pk_coleccion', 'pk_b2', 'pk_b3', 'pk_grimgrin', 'pk_ghalta', 'pk_pantlaza']) {
  delete MR.PACKS[oldPack];
}

// 2. Eliminar reliquias que invocan/otorgan criaturas (Purphoros, Laboratory Maniac, Syr Konrad)
const REMOVED_RELICS = new Set(['relic25_008', 'relic25_010', 'relic25_013']);
if (Array.isArray(MR.RELICS)) {
  MR.RELICS = MR.RELICS.filter(r => r && !REMOVED_RELICS.has(r.id));
} else if (MR.RELICS && typeof MR.RELICS === 'object') {
  for (const rid of REMOVED_RELICS) delete MR.RELICS[rid];
}
for (const cid of ['relic25_card_008', 'relic25_card_010', 'relic25_card_013']) {
  delete MR.CARDS[cid];
}

// 3. Eliminar a Namor de personajes, enemigos, jefes y mazos iniciales
if (MR.CHARACTERS) delete MR.CHARACTERS.namor;
if (MR.STARTERS) delete MR.STARTERS.namor;
if (MR.FOES && typeof MR.FOES === 'object') delete MR.FOES.namor;

if (Array.isArray(MR.ACTS)) {
  for (const act of MR.ACTS) {
    if (!act) continue;
    for (const k of ['foes', 'elites', 'bosses', 'pool', 'enemies']) {
      if (Array.isArray(act[k])) act[k] = act[k].filter(x => x !== 'namor');
    }
    if (act.boss === 'namor') act.boss = 'grimgrin';
  }
}

if (Array.isArray(MR.BOSSES)) {
  for (let i = 0; i < MR.BOSSES.length; i++) {
    if (Array.isArray(MR.BOSSES[i])) MR.BOSSES[i] = MR.BOSSES[i].filter(x => x !== 'namor');
  }
}

// 4. Reasignar los 12 personajes a sus nuevos sobres C8–C19
const CHAR_PACK_MAP = {
  ghalta: 'c8',
  arahbo: 'c9',
  grimgrin: 'c10',
  smaug: 'c11',
  thorin: 'c12',
  timothar: 'c13',
  vivi: 'c14',
  beorn: 'c15',
  ashling: 'c16',
  thranduil: 'c17',
  bard: 'c18',
  krenko: 'c19',
};

const BASIC_BY_EL = { S: 'mtg_plains', M: 'mtg_island', N: 'mtg_swamp', F: 'mtg_mountain', V: 'mtg_forest' };

function buildPairDeckFromPack(pk, totalSize) {
  if (!pk || !pk.b1Printings) return null;
  const els = (pk.el || 'F').split('').filter(e => BASIC_BY_EL[e]);
  const landsCount = totalSize <= 20 ? 8 : totalSize <= 25 ? 10 : 12;
  const spellsCount = totalSize - landsCount;
  const counts = new Map();
  const add = (id, n) => counts.set(id, (counts.get(id) || 0) + n);

  let used = 0;
  if (pk.characterCardId && MR.CARDS[pk.characterCardId]) {
    add(pk.characterCardId, 1);
    used += 1;
  }
  const commons = (pk.b1Printings || []).filter(id => pk.rarities && (pk.rarities[id] === 'C' || pk.rarities[id] === 'U') && MR.CARDS[id]);
  const rares = (pk.b1Printings || []).filter(id => pk.rarities && (pk.rarities[id] === 'R' || pk.rarities[id] === 'M') && id !== pk.characterCardId && MR.CARDS[id]);
  const pool = commons.concat(rares);
  let idx = 0;
  while (used < spellsCount && pool.length) {
    const cid = pool[idx % pool.length];
    const maxCopy = (pk.rarities[cid] === 'C' || pk.rarities[cid] === 'U') ? 2 : 1;
    if ((counts.get(cid) || 0) < maxCopy) {
      add(cid, 1);
      used++;
    }
    idx++;
    if (idx > pool.length * 4) break;
  }
  for (let i = 0; i < landsCount; i++) {
    const el = els[i % els.length] || 'F';
    add(BASIC_BY_EL[el], 1);
  }
  return [...counts.entries()];
}

// Actualizar pack, featured, decks y tiers de los 12 personajes reasignados
for (const [charId, packId] of Object.entries(CHAR_PACK_MAP)) {
  const pk = MR.PACKS[packId];
  if (!pk) continue;
  const d20 = buildPairDeckFromPack(pk, 20);
  const d25 = buildPairDeckFromPack(pk, 25);
  const d30 = buildPairDeckFromPack(pk, 30);

  for (const obj of [MR.CHARACTERS && MR.CHARACTERS[charId], MR.STARTERS && MR.STARTERS[charId]]) {
    if (!obj) continue;
    obj.pack = packId;
    if (Array.isArray(obj.packs)) obj.packs = obj.packs.map(x => ['pk_grimgrin','pk_ghalta','pk_coleccion','pk_b2','pk_b3'].includes(x) ? packId : x);
    if (obj.startPack) obj.startPack = packId;
    if (Array.isArray(obj.startPacks)) obj.startPacks = obj.startPacks.map(x => ['pk_grimgrin','pk_ghalta','pk_coleccion','pk_b2','pk_b3'].includes(x) ? packId : x);
    if (pk.characterCardId) {
      obj.featured = pk.characterCardId;
      obj.characterCardId = pk.characterCardId;
    }
    if (d20) obj.deck = d20;
    if (d20 && d25 && d30) obj.tiers = [d20, d25, d30];
  }
  if (MR.FOES && MR.FOES[charId] && d20 && d25 && d30) {
    MR.FOES[charId].t = [d20, d25, d30];
  }
  // Habilitar a los 12 personajes con sobre C propio también como jugables en STARTERS
  const ch = MR.CHARACTERS && MR.CHARACTERS[charId];
  if (ch && MR.STARTERS && !MR.STARTERS[charId]) {
    MR.STARTERS[charId] = Object.assign({
      id: charId,
      name: ch.name,
      sub: ch.sub || ('Sobre ' + pk.code),
      path: ch.path || pk.name.split('·')[1].trim(),
      pitch: ch.pitch || ('Mazo temático con el sobre ' + pk.name + ' (50 cartas modernas).'),
      el: ch.el || pk.el,
      g: ch.g || pk.g,
      img: ch.img,
      relic: ch.relic,
      pack: packId,
      featured: pk.characterCardId,
      characterCardId: pk.characterCardId,
      deck: d20,
      tiers: [d20, d25, d30],
    }, ch);
  }
}

// 5. Construir conjunto KEEP de todas las cartas válidas
const KEEP = new Set();
// 5a. Todas las cartas de todos los sobres C supervivientes (C1–C19)
for (const [pid, pk] of Object.entries(MR.PACKS)) {
  if (!pk || !/^c\d+$/i.test(pid)) continue;
  for (const listKey of ['b1Printings', 'common', 'rare', 'pool']) {
    for (const cid of (pk[listKey] || [])) KEEP.add(cid);
  }
  if (pk.characterCardId) KEEP.add(pk.characterCardId);
}
// 5b. Tierras básicas, tokens y cartas de reliquias supervivientes
for (const [cid, c] of Object.entries(MR.CARDS)) {
  if (!c) continue;
  if (c.basic || c.token) KEEP.add(cid);
  if (cid.startsWith('relic25_')) KEEP.add(cid);
}
const relicList = Array.isArray(MR.RELICS) ? MR.RELICS : Object.values(MR.RELICS || {});
for (const r of relicList) {
  if (r && r.cardId) KEEP.add(r.cardId);
  if (r && r.grantCard) KEEP.add(r.grantCard);
}
// 5c. Asegurar que los mazos de todos los personajes/rivales supervivientes usen cartas en KEEP
function sanitizePairDeck(pairs, pk) {
  if (!Array.isArray(pairs)) return pairs;
  const fallbackPool = (pk && pk.b1Printings) ? pk.b1Printings.filter(id => MR.CARDS[id]) : [];
  let fIdx = 0;
  const merged = new Map();
  for (const entry of pairs) {
    const isPair = Array.isArray(entry);
    const cid = isPair ? entry[0] : entry;
    const n = isPair ? (entry[1] || 1) : 1;
    let chosen = cid;
    if (!KEEP.has(chosen)) {
      if (fallbackPool.length) chosen = fallbackPool[fIdx++ % fallbackPool.length];
      KEEP.add(chosen);
    }
    merged.set(chosen, (merged.get(chosen) || 0) + n);
  }
  return [...merged.entries()];
}
for (const [charId, ch] of Object.entries(MR.CHARACTERS || {})) {
  if (!ch) continue;
  const pk = MR.PACKS[ch.pack];
  if (ch.featured && MR.CARDS[ch.featured]) KEEP.add(ch.featured);
  if (Array.isArray(ch.deck)) ch.deck = sanitizePairDeck(ch.deck, pk);
  if (Array.isArray(ch.tiers)) ch.tiers = ch.tiers.map(t => Array.isArray(t) ? sanitizePairDeck(t, pk) : t);
  if (MR.STARTERS && MR.STARTERS[charId]) {
    if (Array.isArray(MR.STARTERS[charId].deck)) MR.STARTERS[charId].deck = sanitizePairDeck(MR.STARTERS[charId].deck, pk);
    if (Array.isArray(MR.STARTERS[charId].tiers)) MR.STARTERS[charId].tiers = MR.STARTERS[charId].tiers.map(t => Array.isArray(t) ? sanitizePairDeck(t, pk) : t);
  }
  if (MR.FOES && MR.FOES[charId] && Array.isArray(MR.FOES[charId].t)) {
    MR.FOES[charId].t = MR.FOES[charId].t.map(t => sanitizePairDeck(t, pk));
  }
}
for (const b of (MR.BOSSES || [])) {
  if (!b) continue;
  const ch = b.id && MR.CHARACTERS[b.id];
  const pk = MR.PACKS[b.pack || (ch && ch.pack)];
  if (ch && Array.isArray(ch.tiers)) {
    b.tiers = ch.tiers;
    b.deck = ch.tiers[2] || ch.tiers[ch.tiers.length - 1] || b.deck;
  } else {
    if (Array.isArray(b.tiers)) b.tiers = b.tiers.map(t => Array.isArray(t) ? sanitizePairDeck(t, pk) : t);
    if (Array.isArray(b.deck)) b.deck = sanitizePairDeck(b.deck, pk);
  }
}

// 5d. Caras traseras (DFC / transform) de todas las cartas en KEEP
for (const cid of Array.from(KEEP)) {
  const c = MR.CARDS[cid];
  if (!c) continue;
  for (const suffix of ['__b', '_back']) {
    if (MR.CARDS[cid + suffix]) KEEP.add(cid + suffix);
  }
  if (c.backId && MR.CARDS[c.backId]) KEEP.add(c.backId);
  if (c.flipId && MR.CARDS[c.flipId]) KEEP.add(c.flipId);
}

// 6. Podar todas las cartas sobrantes de B1/B2/B3/Merfolks fuera de KEEP
let pruned = 0;
for (const cid of Object.keys(MR.CARDS)) {
  if (!KEEP.has(cid)) {
    delete MR.CARDS[cid];
    if (MR.CARD_FACES) delete MR.CARD_FACES[cid];
    pruned++;
  }
}
MR.PRUNED_COUNT_035 = pruned;

})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
