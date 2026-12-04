/* Sobres del rework (v0.2.91):
 *   · pk_incoloro       (55 oro): cartas no tierra incoloras (premio de Fuerza incolora)
 *   · pk_multicolor     (65 oro): cartas no tierra multicolores (premio de Convergencia)
 *   · pk_prem_rares     (110 oro): Sobre Premium · Solo Raras y Míticas (Tienda Nv. 4+)
 *   · pk_prem_removal   (100 oro): Sobre Premium · Removal e Interacción (Tienda Nv. 4+)
 *   · pk_prem_equipos   (100 oro): Sobre Premium · Equipos y Artefactos (Tienda Nv. 4+)
 */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};
  const E = MR.ECONOMY || MR.BALANCE_CONFIG || {};
  const P = E.packPrices || {};

  const nonlandCollectible = () => Object.values(C).filter(d =>
    d && MR.collectible(d) && !d.retired && !d.exclusive && !d.token && !d.backOf && !d.adventureOf && d.type !== 'land'
  );

  const uniqByName = list => {
    const seen = new Set(), out = [];
    for (const d of list) {
      if (!d) continue;
      const key = (d.name || d.id).split(/\s*\/\/\s*/)[0].trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(d);
    }
    return out;
  };

  MR.cardColorsOf = function (d) {
    if (!d || d.type === 'land') return [];
    const cols = new Set();
    for (const ch of String(d.el || '')) if ('SMNFV'.includes(ch)) cols.add(ch);
    if (MR.parseCost && d.cost) {
      for (const ch of (MR.parseCost(d.cost).c || [])) if ('SMNFV'.includes(ch)) cols.add(ch);
    }
    return [...cols];
  };

  MR.isEquipmentCard = function (d) {
    if (!d || d.type === 'land') return false;
    const subs = [d.sub || ''].concat(d.types || []).join(' ').toLowerCase();
    const tx = ((d.tx || '') + ' ' + (d.oracle || '')).toLowerCase();
    return /\b(equipo|equipment)\b/.test(subs) || /\bequip\b|\bequipar\b/.test(tx);
  };

  const splitBuckets = list => {
    const dedup = uniqByName(list);
    return {
      common: dedup.filter(d => (d.r || 1) <= 2).map(d => d.id),
      rare: dedup.filter(d => (d.r || 1) >= 3 || d.mythic).map(d => d.id)
    };
  };

  const poolAll = nonlandCollectible();

  // 1. Sobre Incoloro
  const colorlessCards = poolAll.filter(d => MR.cardColorsOf(d).length === 0);
  const cBuckets = splitBuckets(colorlessCards);
  MR.add.pack('pk_incoloro', {
    name: 'Sobre Incoloro',
    sub: 'Artefactos y hechizos sin color · 8 cartas',
    g: '🩶',
    el: '',
    size: 8,
    price: P.colorless || 55,
    family: 'colorless',
    common: cBuckets.common,
    rare: cBuckets.rare.length ? cBuckets.rare : cBuckets.common.slice(0, 1)
  });

  // 2. Sobre Multicolor
  const multiCards = poolAll.filter(d => MR.cardColorsOf(d).length >= 2);
  const mBuckets = splitBuckets(multiCards);
  MR.add.pack('pk_multicolor', {
    name: 'Sobre Multicolor',
    sub: 'Hechizos y permanentes de 2 o más colores · 8 cartas',
    g: '🌈',
    el: 'SMNFV',
    size: 8,
    price: P.multicolor || 65,
    family: 'multicolor',
    common: mBuckets.common,
    rare: mBuckets.rare.length ? mBuckets.rare : mBuckets.common.slice(0, 1)
  });

  // 3. Sobre Premium · Solo Raras y Míticas
  const premRares = uniqByName(poolAll.filter(d => (d.r || 1) >= 3 || d.mythic));
  MR.add.pack('pk_prem_rares', {
    name: 'Premium · Raras y Míticas',
    sub: 'Sobre Premium · 6 cartas exclusivamente raras y míticas',
    g: '👑',
    el: 'SMNFV',
    size: 6,
    price: P.premiumRares || 110,
    family: 'premium',
    premiumKind: 'rares',
    common: [],
    rare: premRares.map(d => d.id)
  });

  // 4. Sobre Premium · Removal e Interacción
  const premRemoval = poolAll.filter(d => {
    const tx = ((d.tx || '') + ' ' + (d.oracle || '')).toLowerCase();
    return (MR.isRemoval && MR.isRemoval(d)) || /destroy all|destruye todas|exile all|exilia todas|counter target|contrarresta/.test(tx);
  });
  const remBuckets = splitBuckets(premRemoval);
  MR.add.pack('pk_prem_removal', {
    name: 'Premium · Removal',
    sub: 'Sobre Premium · 6 respuestas, destrucción, exilio y contrahechizos',
    g: '🎯',
    el: 'SMNFV',
    size: 6,
    price: P.premium || 100,
    family: 'premium',
    premiumKind: 'removal',
    common: remBuckets.common,
    rare: remBuckets.rare.length ? remBuckets.rare : remBuckets.common.slice(0, 1)
  });

  // 5. Sobre Premium · Equipos y Artefactos
  const premEquip = poolAll.filter(d => MR.isEquipmentCard(d) || d.type === 'artifact' || (MR.hasCardType && MR.hasCardType(d, 'artifact')));
  const eqBuckets = splitBuckets(premEquip);
  MR.add.pack('pk_prem_equipos', {
    name: 'Premium · Equipos y Artefactos',
    sub: 'Sobre Premium · 6 artefactos y equipos destacados',
    g: '⚒️',
    el: '',
    size: 6,
    price: P.premium || 100,
    family: 'premium',
    premiumKind: 'equipment',
    common: eqBuckets.common,
    rare: eqBuckets.rare.length ? eqBuckets.rare : eqBuckets.common.slice(0, 1)
  });

  if (MR.syncEconomyPrices) MR.syncEconomyPrices();
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
