/* Sobres 2.0 — Familias data-driven sobre el catálogo real (sin cartas ficticias):
 *   · pk_tierras   (40 oro): 3 básicas + 3 fixing C/U + 1 utilidad U + 1 especial (65% R / 5% M / 30% U)
 *   · pk_staples   (75 oro): 4 C + 3 U + 1 R/M (95/5), curado por funciones (ramp, fixing, removal, draw, interacción)
 *   · pk_aleatorio (50 oro): 5 C + 2 U + 1 R/M con afinidad ponderada (60% compatible / 30% libre / 10% incoloro)
 * Todos los sobres abren 8 cartas exactas, deduplican por nombre base (salvo básicas) y registran fallbacks.
 */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};
  const E = MR.ECONOMY || MR.BALANCE_CONFIG || {};
  const P = E.packPrices || { lands: 40, random: 50, mono: 55, basicB: 60, character: 65, staples: 75 };

  const allCollectible = () => Object.values(C).filter(d => d && MR.collectible(d) && !d.token && !d.backOf && !d.adventureOf);

  /* Etiquetas funcionales para Staples (poder 1–3; excluye combos infinitos / negación masiva de tierras). */
  function stapleTags(d) {
    if (!d || d.type === 'land' || d.basic) return [];
    const tx = ((d.tx || '') + ' ' + (d.oracle || '')).toLowerCase();
    const tags = [];
    if (MR.isRemoval && MR.isRemoval(d)) tags.push('removal');
    if (/draw|roba|scry|adivina|surveil|vigila|impulse|exile the top/.test(tx)) tags.push('draw');
    if (/add \{|agrega |treasure|tesoro|search your library for a.*land|busca una tierra/.test(tx)) tags.push('ramp');
    if (/counter target|contrarresta/.test(tx)) tags.push('interaction');
    if (/hexproof|indestructible|antimaleficio|ward|rebatir|protection|protección/.test(tx)) tags.push('protection');
    if (/destroy all|destruye todas|exile all|exilia todas|damage to each|daño a cada/.test(tx)) tags.push('boardwipe');
    return tags;
  }
  MR.stapleTags = stapleTags;

  /* Pools curados sobre cartas existentes (se calculan al cargar el catálogo completo). */
  const nonBasicLands = Object.values(C).filter(d => d && d.type === 'land' && !d.basic && !d.token && !d.backOf).map(d => d.id);
  const rampFixing = allCollectible().filter(d => !d.exclusive && stapleTags(d).includes('ramp') && (d.r || 1) <= 2).map(d => d.id);
  const staples = allCollectible().filter(d => stapleTags(d).length > 0 && !d.exclusive);
  const allGeneral = allCollectible().filter(d => !d.basic && !d.exclusive);

  const uniqByName = ids => {
    const seen = new Set(), out = [];
    for (const id of ids) {
      const d = C[id]; if (!d) continue;
      const key = (d.name || d.id).split(/\s*\/\/\s*/)[0].trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key); out.push(id);
    }
    return out;
  };

  /* 1. Sobre de Tierras (40 oro) — SOLO tierras dobles (C/U giradas, R check/pain, M shocklands; 0 básicas) */
  const dualIds = (MR.DUAL_LANDS_20 || Object.values(C).filter(d => d && d.dualPack20).map(d => d.id));
  const landsCommon = dualIds.filter(id => C[id] && (C[id].r || 1) <= 2);
  const landsRare = dualIds.filter(id => C[id] && (C[id].r || 1) >= 3);
  MR.add.pack('pk_tierras', {
    name: 'Sobre de Tierras',
    sub: 'Solo tierras dobles · C/U giradas, R check/pain, M shocklands · 8 cartas',
    g: '⛰️',
    el: 'SMNFV',
    size: 8,
    price: P.lands || 40,
    family: 'lands',
    alwaysInShop: true,
    common: landsCommon,
    rare: landsRare.length ? landsRare : landsCommon,
    landRecipe: [['common_dual', 4], ['uncommon_dual', 2], ['rare_dual', 1], ['special_dual', 1]],
    specialOdds: { rare: 0.80, mythic: 0.20 }
  });

  /* 2. Sobre de Staples (75 oro) */
  const stC = uniqByName(staples.filter(d => (d.r || 1) === 1).map(d => d.id));
  const stU = uniqByName(staples.filter(d => (d.r || 1) === 2).map(d => d.id));
  const stR = uniqByName(staples.filter(d => (d.r || 1) >= 3).map(d => d.id));
  MR.add.pack('pk_staples', {
    name: 'Sobre de Staples',
    sub: 'Removal, robo, ramp y respuestas curadas · 8 cartas',
    g: '⚡',
    el: 'SMNFV',
    size: 8,
    price: P.staples || 75,
    family: 'staples',
    alwaysInShop: true,
    common: stC.concat(stU),
    rare: stR,
    slots: [['common', 4], ['uncommon', 3], ['premium', 1]],
    mythicChance: 0.05
  });

  /* 3. Sobre Aleatorio (50 oro) */
  const alC = uniqByName(allGeneral.filter(d => (d.r || 1) <= 2).map(d => d.id));
  const alR = uniqByName(allGeneral.filter(d => (d.r || 1) >= 3).map(d => d.id));
  MR.add.pack('pk_aleatorio', {
    name: 'Sobre Aleatorio',
    sub: 'Mezcla ponderada con afinidad y sorpresa · 8 cartas',
    g: '🎲',
    el: 'SMNFV',
    size: 8,
    price: P.random || 50,
    family: 'random',
    alwaysInShop: true,
    common: alC,
    rare: alR,
    slots: [['common', 5], ['uncommon', 2], ['premium', 1]],
    mythicChance: 0.125
  });

  for (const [rid, r] of Object.entries(MR.RELICS || {})) if (r && r.retired) delete MR.RELICS[rid];
  if (MR.syncEconomyPrices) MR.syncEconomyPrices();
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
