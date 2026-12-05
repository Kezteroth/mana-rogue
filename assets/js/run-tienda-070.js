/* Mana Rogue v0.2.91 — Economía de Tienda Niveles 1–6, Rerolls escalables,
 * Servicios de tienda, Reliquias de Economía/Mazo y Bonificadores en partida.
 * Cargado después de run-expediciones-20.js. Todo estado es 100 % serializable en JSON.
 */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, PACKS, STARTERS, ELS, parseCost, collectible, Run } = MR;
  if (!Run) return;
  let _txSeq = 0;

  const ECON = MR.ECONOMY || MR.BALANCE_CONFIG || (MR.ECONOMY = {});

  /* ── 1. Configuración de Niveles 1–6 y Rerolls escalables ── */
  ECON.shopMaxLevel = 6;
  ECON.shopLevelUp = 100;
  ECON.shopLevelUpCosts = { 2: 100, 3: 150, 4: 200, 5: 275, 6: 350 };
  ECON.shopPersonalFirstChance = 0.50;
  ECON.shopUpgradeRegenerates = true;
  ECON.rerolls = [30, 60, 100, 150];
  ECON.maxRerollsPerVisit = 99;
  ECON.spareSellPrices = { 1: 5, 2: 10, 3: 20, 4: 35 };
  ECON.relicSellRate = 0.45;
  ECON.transmutePrice = 35;
  ECON.clonePrices = { 1: 30, 2: 50, 3: 85, 4: 130 };

  ECON.shopLevels = {
    1: {
      level: 1,
      title: 'Puesto ambulante',
      packs: 2,
      premiumPacks: 0,
      relics: 1,
      specialLands: 0,
      relicHighWeight: 1,
      singlesCount: 5,
      singles: { mode: 'fixed', common: 4, uncommon: 1, uncommonGlow: true },
      discounts: { reroll: 0, singles: 0, standardPack: 0, premiumPack: 0 },
      services: ['Venta de reliquias (45 % de su valor)', 'Venta de cartas sobrantes'],
      unlocks: [
        'Venta de reliquias por 45 % de su valor en oro',
        'Venta de cartas sobrantes según rareza (activa Chatarra valiosa)',
        '5 cartas sueltas · 2 sobres · 1 reliquia'
      ],
      summary: 'Tienda base · Venta de reliquias y sobrantes · 5 cartas · 2 sobres · 1 reliquia'
    },
    2: {
      level: 2,
      title: 'Carreta mercante',
      packs: 2,
      premiumPacks: 0,
      relics: 1,
      specialLands: 0,
      relicHighWeight: 1,
      singlesCount: 6,
      singles: { mode: 'tiered', guaranteedPremium: 0, extraPremiumChances: [0.25], mythicChance: 0, uncommonGlow: true },
      discounts: { reroll: 0.10, singles: 0, standardPack: 0, premiumPack: 0 },
      services: ['Venta de reliquias', 'Venta de cartas sobrantes'],
      unlocks: [
        '+1 plaza de carta suelta (6 en total)',
        '-10 % de descuento en rerolls',
        '25 % de probabilidad de carta rara en sueltas'
      ],
      summary: '+1 plaza de carta suelta (6) · -10 % en rerolls · 2 sobres · 1 reliquia'
    },
    3: {
      level: 3,
      title: 'Bazar arcano',
      packs: 3,
      premiumPacks: 0,
      relics: 2,
      specialLands: 0,
      relicHighWeight: 1,
      singlesCount: 6,
      singles: { mode: 'tiered', guaranteedPremium: 0, extraPremiumChances: [0.50], mythicChance: 0.15, uncommonGlow: false },
      discounts: { reroll: 0.10, singles: 0.10, standardPack: 0, premiumPack: 0 },
      services: ['Venta de reliquias', 'Venta de cartas sobrantes', 'Transmutador (35 🪙)'],
      unlocks: [
        'Desbloquea Transmutador (cambia 1 carta por otra aleatoria de igual rareza y cualquier color)',
        '-10 % de descuento en cartas sueltas',
        '+1 sobre estándar (3) y +1 reliquia (2)'
      ],
      summary: 'Transmutador · -10 % en cartas sueltas · 3 sobres · 2 reliquias'
    },
    4: {
      level: 4,
      title: 'Casa de curiosidades',
      packs: 3,
      premiumPacks: 2,
      relics: 2,
      specialLands: 0,
      relicHighWeight: 1,
      singlesCount: 6,
      singles: { mode: 'tiered', guaranteedPremium: 1, extraPremiumChances: [0.50], mythicChance: 0.25, uncommonGlow: false },
      discounts: { reroll: 0.15, singles: 0.10, standardPack: 0.10, premiumPack: 0 },
      services: ['Venta de reliquias', 'Venta de cartas sobrantes', 'Transmutador', 'Sobres Premium'],
      unlocks: [
        'Desbloquea Sobres Premium (Solo Raras/Míticas, Removal, Equipos/Artefactos)',
        '-10 % en sobres estándar',
        '-15 % en rerolls (acumulativo) · 1 carta rara/mítica garantizada'
      ],
      summary: 'Sobres Premium · -10 % sobres estándar · -15 % rerolls'
    },
    5: {
      level: 5,
      title: 'Emporio del plano',
      packs: 4,
      premiumPacks: 2,
      relics: 2,
      specialLands: 3,
      relicHighWeight: 1,
      singlesCount: 6,
      singles: { mode: 'tiered', guaranteedPremium: 2, extraPremiumChances: [], mythicChance: 0.50, uncommonGlow: false },
      discounts: { reroll: 0.15, singles: 0.10, standardPack: 0.10, premiumPack: 0.15 },
      services: ['Venta de reliquias', 'Venta de sobrantes', 'Transmutador', 'Sobres Premium', 'Mercado de tierras especiales'],
      unlocks: [
        'Desbloquea Mercado de tierras especiales (duales, checklands, painlands, shocklands)',
        '-15 % de descuento en Sobres Premium',
        '+1 sobre estándar (4) · 2 cartas premium garantizadas (50 % mítica)'
      ],
      summary: 'Mercado de tierras especiales · -15 % en Sobres Premium · 4 sobres · 2 premium'
    },
    6: {
      level: 6,
      title: 'Forja Suprema del Bazar',
      packs: 4,
      premiumPacks: 3,
      relics: 2,
      specialLands: 4,
      relicHighWeight: 2,
      singlesCount: 6,
      singles: { mode: 'tiered', guaranteedPremium: 2, extraPremiumChances: [0.50], mythicChance: 0.50, uncommonGlow: false },
      discounts: { reroll: 0.20, singles: 0.10, standardPack: 0.15, premiumPack: 0.15 },
      services: ['Venta de reliquias', 'Venta de sobrantes', 'Transmutador', 'Sobres Premium', 'Mercado de tierras', 'Clonador de cartas (Forja)'],
      unlocks: [
        'Desbloquea Clonador de cartas (Forja): duplica una carta que ya posees pagando oro según su rareza',
        '-20 % de descuento en rerolls',
        '-15 % de descuento en todos los sobres (estándar y premium)'
      ],
      summary: 'Clonador (Forja) · -20 % en rerolls · -15 % en todos los sobres'
    }
  };

  const identity = d => ((d && (d.name || d.id)) || '').split(/\s*\/\/\s*/)[0].trim().toLowerCase();
  const cardTier = d => !d ? 1 : d.mythic ? 4 : Math.max(1, Math.min(3, d.r || 1));
  const discPrice = (base, rate) => Math.max(1, Math.round((Number(base) || 0) * (1 - (rate || 0))));

  const isCatCard = d => {
    if (!d || d.type === 'land') return false;
    const subs = [d.sub || ''].concat(d.types || []).join(' ').toLowerCase();
    const tx = ((d.tx || '') + ' ' + (d.oracle || '') + ' ' + (d.name || '')).toLowerCase();
    return /\b(gato|gatos|cat|cats|felino)\b/.test(subs) || /\b(cat|cats|gato|gatos)\b/.test(tx);
  };

  Run.shopLevel = function (run) {
    const maxL = ECON.shopMaxLevel || 6;
    const raw = run && run.shopLevel != null ? Math.trunc(Number(run.shopLevel)) : 1;
    return Math.max(1, Math.min(maxL, raw || 1));
  };

  Run.shopLevelSpec = function (level) {
    const maxL = ECON.shopMaxLevel || 6;
    const lvl = Math.max(1, Math.min(maxL, Math.trunc(Number(level)) || 1));
    return (ECON.shopLevels && ECON.shopLevels[lvl]) || ECON.shopLevels[1];
  };

  Run.shopDiscounts = function (run) {
    const spec = Run.shopLevelSpec(Run.shopLevel(run));
    return Object.assign({ reroll: 0, singles: 0, standardPack: 0, premiumPack: 0 }, spec.discounts || {});
  };

  Run.shopLevelUpPrice = function (run) {
    const cur = Run.shopLevel(run);
    const maxL = ECON.shopMaxLevel || 6;
    if (cur >= maxL) return 0;
    const base = (ECON.shopLevelUpCosts && ECON.shopLevelUpCosts[cur + 1]) || ECON.shopLevelUp || 100;
    const pct = Math.max(0, Math.min(0.9, Number(run && run.nextShopUpgradeDiscount) || 0));
    return Math.max(1, Math.round(base * (1 - pct)));
  };

  Run.canUpgradeShop = function (run) {
    if (!run || !run.shop || run.shop.minor || run.state !== 'shop') return false;
    const maxL = ECON.shopMaxLevel || 6;
    return Run.shopLevel(run) < maxL && (run.gold || 0) >= Run.shopLevelUpPrice(run);
  };

  Run.shopCumulativeBonuses = function (level) {
    const lvl = Math.max(1, Math.min(ECON.shopMaxLevel || 6, Math.trunc(Number(level)) || 1));
    const sp = Run.shopLevelSpec(lvl);
    const disc = sp.discounts || {};
    const list = [
      `Plazas: ${sp.singlesCount || 5} cartas sueltas · ${sp.packs || 2} sobres estándar · ${sp.relics || 1} reliquia${sp.relics > 1 ? 's' : ''}`,
      'Venta de reliquias (45 % de su valor) y venta de cartas sobrantes'
    ];
    if (lvl >= 3) list.push('Servicio de Transmutador desbloqueado (cambia 1 carta por otra aleatoria de igual rareza y cualquier color)');
    if (lvl >= 4) list.push(`Sobres Premium desbloqueados (${sp.premiumPacks || 2} por visita: Raras/Míticas, Removal, Equipos/Artefactos)`);
    if (lvl >= 5) list.push(`Mercado de tierras especiales desbloqueado (${sp.specialLands || 3} plazas por visita)`);
    if (lvl >= 6) list.push('Clonador de cartas (Forja) desbloqueado: duplica cualquier carta de tu colección');
    if (disc.reroll > 0) list.push(`Descuento pasivo en rerolls: -${Math.round(disc.reroll * 100)} %`);
    if (disc.singles > 0) list.push(`Descuento pasivo en cartas sueltas: -${Math.round(disc.singles * 100)} %`);
    if (disc.standardPack > 0) list.push(`Descuento pasivo en sobres estándar: -${Math.round(disc.standardPack * 100)} %`);
    if (disc.premiumPack > 0) list.push(`Descuento pasivo en Sobres Premium: -${Math.round(disc.premiumPack * 100)} %`);
    return list;
  };

  /* ── 2. Rerolls escalables y reseteo al ganar un duelo ── */
  Run.rerollBasePrice = function (count) {
    const n = Math.max(0, Math.trunc(Number(count) || 0));
    const list = ECON.rerolls || [30, 60, 100, 150];
    if (n < list.length) return list[n];
    return list[list.length - 1] + 50 * (n - list.length + 1);
  };

  Run.rerollPrice = function (run) {
    const sh = run && run.shop;
    if (sh && !sh.minor && (sh.rerolls || 0) === 0 && Run.hasShopRelic(run, 'freeReroll')) return 0;
    const n = (sh && sh.rerolls) || 0;
    const base = Run.rerollBasePrice(n);
    if (sh && sh.minor) return base;
    const disc = Run.shopDiscounts(run).reroll || 0;
    return discPrice(base, disc);
  };

  Run.canReroll = function (run) {
    const sh = run && run.shop;
    if (!sh || run.state !== 'shop') return false;
    return (run.gold || 0) >= Run.rerollPrice(run);
  };

  /* ── 3. Generación de ofertas según Nivel ── */
  function pickPackByFamily70(run, family, usedIds) {
    const used = new Set(usedIds || []);
    const deckEls = new Set(((STARTERS[run.starter] && STARTERS[run.starter].el) || '').split(''));
    for (const e of Object.keys(Run.deckColors(run))) deckEls.add(e);

    if (family === 'lands') return !used.has('pk_tierras') && PACKS.pk_tierras ? 'pk_tierras' : null;
    if (family === 'staples') return !used.has('pk_staples') && PACKS.pk_staples ? 'pk_staples' : null;
    if (family === 'random') return !used.has('pk_aleatorio') && PACKS.pk_aleatorio ? 'pk_aleatorio' : null;
    if (family === 'colorless') return !used.has('pk_incoloro') && PACKS.pk_incoloro ? 'pk_incoloro' : null;
    if (family === 'multicolor') return !used.has('pk_multicolor') && PACKS.pk_multicolor ? 'pk_multicolor' : null;
    if (family === 'mono') {
      const monos = Object.values(PACKS).filter(p => p && p.mono && !used.has(p.id));
      if (!monos.length) return null;
      const aff = monos.filter(p => deckEls.has((p.el || '')[0]));
      return Run.pickOne(run, aff.length ? aff : monos).id;
    }
    const chars = Object.values(PACKS).filter(p => p && (p.personal || p.type === 'character') && !used.has(p.id));
    if (!chars.length) return null;
    const w = p => {
      const els = (p.el || '').split('');
      const hits = els.filter(e => deckEls.has(e)).length;
      if (els.length && hits === els.length) return 60;
      if (hits > 0) return 30;
      return 10;
    };
    return Run.weighted(run, chars, w).id;
  }

  function pickShopPacks70(run, count, isReroll, discRate) {
    const act = Math.max(0, Math.min(2, (run.map && run.map.act) || 0));
    const weights = ((ECON.shopPackWeights || [])[act]) || { character: 40, basicB: 15, lands: 20, mono: 15, staples: 5, random: 5 };
    const packs = [];
    const usedFamilies = new Set();
    const mine = Run.personalPack(run);
    const hasCharRelic = Run.hasShopRelic(run, 'characterPack');

    if (mine && PACKS[mine] && count > 0) {
      if (hasCharRelic) {
        packs.push(mine);
        usedFamilies.add('character');
      } else if (!isReroll && Run.rnd(run) < (ECON.shopPersonalFirstChance ?? 0.50)) {
        packs.push(mine);
        usedFamilies.add('character');
      }
    }

    const entries = Object.entries(weights);
    let guard = 0;
    while (packs.length < count && guard < 40) {
      guard++;
      const avail = entries.filter(([f]) => !usedFamilies.has(f));
      const pool = avail.length ? avail : entries;
      const fam = Run.weighted(run, pool, x => x[1])[0];
      let pid = pickPackByFamily70(run, fam, packs);
      if (!pid) {
        for (const [f2] of entries) {
          pid = pickPackByFamily70(run, f2, packs);
          if (pid) break;
        }
      }
      if (!pid) break;
      packs.push(pid);
      usedFamilies.add(fam);
    }
    return packs.filter(id => PACKS[id]).map(id => ({ id, price: discPrice(PACKS[id].price, discRate), sold: false }));
  }

  function genPremiumPacks(run, count, discRate) {
    if (!count || count <= 0) return [];
    const ids = ['pk_prem_rares', 'pk_prem_removal', 'pk_prem_equipos'].filter(id => PACKS[id]);
    if (!ids.length) return [];
    const chosen = Run.shuffle(run, ids.slice()).slice(0, Math.min(count, ids.length));
    return chosen.map(id => ({ id, price: discPrice(PACKS[id].price, discRate), sold: false, premium: true }));
  }

  function genSpecialLands(run, count) {
    if (!count || count <= 0) return [];
    const maxCopies = Run.maxCopies ? Run.maxCopies(run) : Run.COPIES;
    const ownedMap = Object.create(null);
    for (const id of (run && run.col) || []) ownedMap[id] = (ownedMap[id] || 0) + 1;
    const lands = Object.values(CARDS).filter(d =>
      d && d.type === 'land' && !d.basic && !d.token && !d.backOf && !d.retired &&
      collectible(d) && (ownedMap[d.id] || 0) < maxCopies
    );
    if (!lands.length) return [];
    const deckEls = new Set(Object.keys(Run.deckColors(run)));
    const w = d => {
      const hits = [...String(d.el || '')].filter(e => deckEls.has(e)).length;
      const base = d.dualKind === 'shock' || d.mythic ? 2.5 : d.dualKind === 'check' || d.dualKind === 'pain' ? 2 : 1.5;
      return base * (hits > 0 ? (1 + hits) : 0.7);
    };
    const picked = [];
    const seen = new Set();
    while (picked.length < count) {
      const cand = lands.filter(d => !seen.has(identity(d)));
      if (!cand.length) break;
      const l = Run.weighted(run, cand, w);
      if (!l) break;
      seen.add(identity(l));
      const base = l.mythic ? 55 : l.r >= 3 ? 40 : l.r === 2 ? 25 : 15;
      picked.push({ id: l.id, price: base, sold: false, landKind: l.dualKind || 'utility' });
    }
    return picked;
  }

  function genSinglesByLevel(run, level, excludeIds, opts) {
    opts = opts || {};
    const spec = Run.shopLevelSpec(level);
    const sCfg = spec.singles || {};
    const targetCount = spec.singlesCount || 5;
    const singlesDisc = (spec.discounts && spec.discounts.singles) || 0;
    const maxCopies = Run.maxCopies ? Run.maxCopies(run) : Run.COPIES;
    const ownedMap = Object.create(null);
    for (const id of (run && run.col) || []) ownedMap[id] = (ownedMap[id] || 0) + 1;
    const allEligible = [];
    for (const d of Object.values(CARDS)) {
      if (d && !d.exclusive && !d.retired && d.type !== 'land' && collectible(d) && (ownedMap[d.id] || 0) < maxCopies) {
        allEligible.push(d);
      }
    }
    const prevNames = new Set((excludeIds || []).map(id => CARDS[id]).filter(Boolean).map(identity));
    const affByEl = Object.create(null);
    const affOf = d => {
      const k = d.el || '';
      if (affByEl[k] === undefined) affByEl[k] = Math.max(0.5, Run.affinity(run, d) || 1);
      return affByEl[k];
    };
    const chosen = [];
    const usedNames = new Set();

    const pickFrom = (list, tag) => {
      const avail = list.filter(d => !usedNames.has(identity(d)));
      if (!avail.length) return false;
      const fresh = avail.filter(d => !prevNames.has(identity(d)));
      const pool = fresh.length ? fresh : avail;
      const picked = Run.weighted(run, pool, affOf);
      if (!picked) return false;
      usedNames.add(identity(picked));
      chosen.push({
        id: picked.id,
        price: discPrice(Run.cardPrice(picked.id), singlesDisc),
        sold: false,
        tag: tag || (sCfg.uncommonGlow && (picked.r || 1) === 2 ? 'uncommon-glow' : '')
      });
      return true;
    };

    const commons = allEligible.filter(d => (d.r || 1) === 1);
    const uncommons = allEligible.filter(d => (d.r || 1) === 2);
    const lowers = allEligible.filter(d => (d.r || 1) <= 2);
    const rares = allEligible.filter(d => (d.r || 1) >= 3 && !d.mythic);
    const mythics = allEligible.filter(d => !!d.mythic);
    const premiums = rares.concat(mythics);

    if (opts.forceRareMythic && premiums.length) {
      for (let i = 0; i < targetCount; i++) {
        if (!pickFrom(premiums, '')) break;
      }
      return chosen;
    }

    if (sCfg.mode === 'fixed') {
      const nCommon = sCfg.common != null ? sCfg.common : 4;
      const nUncommon = sCfg.uncommon != null ? sCfg.uncommon : 1;
      for (let i = 0; i < nCommon; i++) pickFrom(commons, '') || pickFrom(lowers, '');
      for (let i = 0; i < nUncommon; i++) pickFrom(uncommons, sCfg.uncommonGlow ? 'uncommon-glow' : '') || pickFrom(lowers, '');
      while (chosen.length < targetCount) {
        if (!pickFrom(lowers, '') && !pickFrom(allEligible, '')) break;
      }
    } else {
      let premiumSlots = sCfg.guaranteedPremium || 0;
      for (const ch of (sCfg.extraPremiumChances || [])) {
        if (Run.rnd(run) < ch) premiumSlots++;
      }
      premiumSlots = Math.min(targetCount, premiumSlots);
      for (let i = 0; i < premiumSlots; i++) {
        const wantMythic = (sCfg.mythicChance || 0) > 0 && Run.rnd(run) < sCfg.mythicChance;
        if (wantMythic) pickFrom(mythics, '') || pickFrom(rares, '') || pickFrom(lowers, '');
        else pickFrom(rares, '') || pickFrom(mythics, '') || pickFrom(lowers, '');
      }
      while (chosen.length < targetCount) {
        if (!pickFrom(lowers, '') && !pickFrom(allEligible, '')) break;
      }
    }
    return chosen;
  }

  function genRelicsByLevel(run, level, keptRelics, oldRelicIds) {
    const spec = Run.shopLevelSpec(level);
    const target = spec.relics || 0;
    if (target <= 0) return [];
    const act = (run.map && run.map.act) || 0;
    const highWeight = spec.relicHighWeight || 1;
    const hasChar = Object.values(PACKS).some(p => p && p.type === 'character');
    const kept = (keptRelics || []).slice();
    const keptIds = new Set(kept.map(r => r.id));
    const oldSet = new Set(oldRelicIds || []);
    const need = Math.max(0, target - kept.length);

    const eligible = Object.values(RELICS).filter(
      r => r && !r.starter && !r.retired && !run.relics.includes(r.id) && !keptIds.has(r.id)
        && (r.tier || 1) <= act + 2 && (r.needs !== 'characterPack' || hasChar)
    );
    const weightOf = r => {
      const base = r.weight == null ? 1 : r.weight;
      const isHigh = r.rarity === 'rara' || r.rarity === 'mítica' || (r.tier || 1) >= 2;
      return base * (isHigh ? highWeight : 1);
    };

    const picked = [];
    for (let k = 0; k < need; k++) {
      const avail = eligible.filter(r => !picked.includes(r.id));
      if (!avail.length) break;
      const fresh = avail.filter(r => !oldSet.has(r.id));
      const pool = fresh.length ? fresh : avail;
      const r = Run.weighted(run, pool, weightOf);
      if (r) picked.push(r.id);
    }

    const added = picked.map(id => ({
      id,
      price: RELICS[id].price || (ECON.relics && ECON.relics.normal) || 95,
      sold: false,
      locked: false
    }));
    return kept.concat(added);
  }

  function applyShopRelics70(run, sh) {
    if (!sh || sh.minor) return sh;
    const disc = Run.shopDiscounts(run).singles || 0;
    const existingIds = new Set((sh.cards || []).map(it => it.id));
    if (Run.hasShopRelic(run, 'extraCats')) {
      const cats = Object.values(CARDS).filter(d =>
        d && collectible(d) && !d.retired && !d.exclusive && d.type !== 'land' && !existingIds.has(d.id) && isCatCard(d)
      );
      if (cats.length) {
        const c = Run.pickOne(run, cats);
        sh.cards.push({ id: c.id, price: discPrice(Run.cardPrice(c.id), disc), sold: false, tag: 'bonus' });
      }
    }
    return sh;
  }

  /* ── 4. Interés compuesto (al entrar a una tienda) ── */
  Run.applyCompoundInterest = function (run) {
    const sh = run && run.shop;
    if (!run || !sh || sh.interestPaid || !Run.hasShopRelic(run, 'compoundInterestRate')) return 0;
    sh.interestPaid = true;
    const bonus = Math.min(100, Math.floor((run.gold || 0) * 0.15));
    if (bonus > 0) {
      const txId = `interest:${run.expeditionId || run.seed}:${run.node || 'map'}:${sh.visitId || Date.now()}`;
      Run.commitLedger(run, txId, bonus, { kind: 'compound_interest' });
      sh.interestEarned = bonus;
    } else {
      sh.interestEarned = 0;
    }
    return sh.interestEarned;
  };

  /* ── 5. Servicios de Tienda (Niveles 1–6) ── */
  Run.sellRelicPrice = function (relicId) {
    const r = RELICS[relicId];
    if (!r) return 0;
    const rate = ECON.relicSellRate != null ? ECON.relicSellRate : 0.45;
    return Math.max(10, Math.round((r.price || 95) * rate));
  };

  Run.sellRelic = function (run, relicId) {
    if (!run || !Array.isArray(run.relics)) return { ok: false, reason: 'Expedición no válida.' };
    if (!run.relics.includes(relicId) || !RELICS[relicId]) return { ok: false, reason: 'No posees esa reliquia.' };
    const price = Run.sellRelicPrice(relicId);
    run.relics = run.relics.filter(r => r !== relicId);
    if (run.kingImprints && run.kingImprints[relicId]) delete run.kingImprints[relicId];
    Run.commitLedger(run, `sellRelic:${relicId}:${Date.now()}:${++_txSeq}`, price, { kind: 'sell_relic', relicId });
    return { ok: true, relicId, gold: price };
  };

  Run.sellableSpareCards = function (run) {
    if (!run || !Array.isArray(run.col)) return [];
    const inDeck = new Set(run.deck || []);
    return run.col.filter(e => !inDeck.has(e.k) && CARDS[e.id] && !CARDS[e.id].basic);
  };

  Run.sellSpareCardPrice = function (run, cardId) {
    const d = CARDS[cardId];
    const t = cardTier(d);
    const map = ECON.spareSellPrices || { 1: 5, 2: 10, 3: 20, 4: 35 };
    const base = map[t] || 5;
    const scrap = Run.hasRunRelic(run, 'scrapBonus') ? 15 : 0;
    return base + scrap;
  };

  Run.sellSpareCard = function (run, colKey) {
    if (!run || !Array.isArray(run.col)) return { ok: false, reason: 'Colección no válida.' };
    if ((run.deck || []).includes(+colKey)) return { ok: false, reason: 'Saca primero la carta de tu mazo activo.' };
    const idx = run.col.findIndex(e => e.k === +colKey);
    if (idx < 0) return { ok: false, reason: 'Carta no encontrada.' };
    const [removed] = run.col.splice(idx, 1);
    const gold = Run.sellSpareCardPrice(run, removed.id);
    Run.commitLedger(run, `sellCard:${colKey}:${Date.now()}:${++_txSeq}`, gold, { kind: 'sell_spare', cardId: removed.id });
    return { ok: true, cardId: removed.id, gold };
  };

  Run.transmutePrice = function (run) {
    if (run && run.freeTransmute > 0) return 0;
    return (ECON.services && ECON.services.transmuteCard) || ECON.transmutePrice || 35;
  };

  /* Nivel 3+: cambia 1 carta de tu colección por otra aleatoria de la MISMA rareza, de CUALQUIER color */
  Run.transmuteCard = function (run, colKey) {
    if (Run.shopLevel(run) < 3) return { ok: false, reason: 'Requiere Tienda Nivel 3.' };
    const entry = (run.col || []).find(e => e.k === +colKey);
    if (!entry || !CARDS[entry.id]) return { ok: false, reason: 'Carta no encontrada.' };
    const oldCard = CARDS[entry.id];
    const isMyth = !!oldCard.mythic;
    const targetR = oldCard.r || 1;

    const pool = Object.values(CARDS).filter(d =>
      d && d.id !== oldCard.id && !d.retired && !d.exclusive && d.type !== 'land' && collectible(d) &&
      !!d.mythic === isMyth && (isMyth || (d.r || 1) === targetR)
    );
    const fallback = pool.length ? pool : Object.values(CARDS).filter(d =>
      d && d.id !== oldCard.id && !d.retired && d.type !== 'land' && collectible(d) && !!d.mythic === isMyth && (isMyth || (d.r || 1) === targetR)
    );
    if (!fallback.length) return { ok: false, reason: 'No hay cartas de esa misma rareza disponibles.' };

    const free = (run.freeTransmute || 0) > 0;
    const cost = free ? 0 : Run.transmutePrice(run);
    if (cost > 0) {
      const tx = Run.commitLedger(run, `transmute:${colKey}:${Date.now()}:${++_txSeq}`, -cost, { kind: 'transmute', from: oldCard.id });
      if (!tx.ok) return { ok: false, reason: 'Oro insuficiente.' };
    } else if (free) {
      run.freeTransmute--;
    }

    const picked = Run.pickOne(run, fallback);
    entry.id = picked.id;
    return { ok: true, fromId: oldCard.id, toId: picked.id, cost };
  };

  Run.cloneCardPrice = function (run, cardId) {
    if (run && run.freeClone > 0) return 0;
    const d = CARDS[cardId];
    const t = cardTier(d);
    const map = ECON.clonePrices || { 1: 30, 2: 50, 3: 85, 4: 130 };
    return map[t] || 50;
  };

  /* Nivel 6: Clonador de cartas (Forja) */
  Run.cloneCard = function (run, colKey) {
    if (Run.shopLevel(run) < 6) return { ok: false, reason: 'Requiere Tienda Nivel 6.' };
    const entry = (run.col || []).find(e => e.k === +colKey);
    if (!entry || !CARDS[entry.id]) return { ok: false, reason: 'Carta no encontrada.' };
    const d = CARDS[entry.id];
    const free = (run.freeClone || 0) > 0;
    const cost = free ? 0 : Run.cloneCardPrice(run, d.id);
    if (cost > 0) {
      const tx = Run.commitLedger(run, `clone:${colKey}:${Date.now()}:${++_txSeq}`, -cost, { kind: 'clone', card: d.id });
      if (!tx.ok) return { ok: false, reason: 'Oro insuficiente.' };
    } else if (free) {
      run.freeClone--;
    }
    const added = Run.gainCard(run, d.id);
    return { ok: true, cardId: d.id, key: added.k, cost };
  };

  /* ── 6. Hooks de Creación, Migración, Tienda y Compras ── */
  const prevCreate70 = Run.create;
  Run.create = function (charId, seed, opts) {
    const run = prevCreate70.call(Run, charId, seed, opts);
    run.shopLevel = 1;
    return run;
  };

  const prevMigrate70 = Run.migrate;
  Run.migrate = function (run) {
    const out = prevMigrate70.call(Run, run);
    if (!out) return null;
    out.shopLevel = out.shopLevel == null ? 1 : Run.shopLevel(out);
    if (out.shop && !out.shop.minor) out.shop.shopLevel = Run.shopLevel(out);
    return out;
  };

  Run.syncShopPacks = function (run) {
    const shop = run && run.shop;
    if (!shop || shop.minor) return;
    shop.packs = shop.packs || [];
    const mine = Run.personalPack(run);
    if (!Run.hasShopRelic(run, 'characterPack')) {
      shop.personalOffer = null;
      return;
    }
    shop.personalOffer = mine;
    if (!mine || !PACKS[mine] || shop.packs.some(it => it.id === mine && !it.sold)) return;
    const disc = Run.shopDiscounts(run).standardPack || 0;
    const replacement = { id: mine, price: discPrice(PACKS[mine].price, disc), sold: false };
    const isChar = it => PACKS[it.id] && (PACKS[it.id].personal || PACKS[it.id].type === 'character');
    const slot = shop.packs.findIndex(it => !it.sold && isChar(it));
    if (slot >= 0) shop.packs[slot] = replacement;
    else {
      const lastOpen = shop.packs.map(it => !it.sold).lastIndexOf(true);
      if (lastOpen >= 0) shop.packs[lastOpen] = replacement;
      else shop.packs.push(replacement);
    }
  };

  const prevGenShop70 = Run.genShop;
  Run.genShop = function (run, focus, options) {
    options = options || {};
    const level = Run.shopLevel(run);
    const spec = Run.shopLevelSpec(level);
    const disc = Run.shopDiscounts(run);
    const isReroll = !!options.randomSingles;
    const targetPacks = spec.packs + (Run.hasShopRelic(run, 'extraPackSlot') ? 1 : 0);

    let sh;
    if (focus) {
      sh = prevGenShop70.call(Run, run, focus, options);
      if (!sh || sh.minor) return sh;
      for (const it of sh.cards || []) {
        if (CARDS[it.id]) it.price = discPrice(Run.cardPrice(it.id), disc.singles);
      }
    } else {
      sh = {
        cards: [],
        packs: [],
        premiumPacks: [],
        specialLands: [],
        relics: [],
        focus: null,
        randomSingles: isReroll,
        rerolls: 0,
        maxRerolls: ECON.maxRerollsPerVisit || 99,
        packAct: (run.map && run.map.act) || 0,
        shopLevel: level,
        visitId: Date.now()
      };
    }

    if (!focus || isReroll) {
      sh.cards = genSinglesByLevel(run, level, options.excludeCards, options);
    }
    sh.packs = pickShopPacks70(run, targetPacks, isReroll, disc.standardPack);
    sh.premiumPacks = genPremiumPacks(run, spec.premiumPacks || 0, disc.premiumPack);
    sh.specialLands = genSpecialLands(run, spec.specialLands || 0);
    sh.relics = genRelicsByLevel(run, level, [], []);
    sh.shopLevel = level;
    sh.maxRerolls = ECON.maxRerollsPerVisit || 99;
    sh.visitId = sh.visitId || Date.now();
    sh.personalOffer = Run.hasShopRelic(run, 'characterPack') ? Run.personalPack(run) : null;
    applyShopRelics70(run, sh);
    return sh;
  };

  const prevOpenShop70 = Run.openShop;
  Run.openShop = function (run) {
    const ok = prevOpenShop70.call(Run, run);
    if (ok) Run.applyCompoundInterest(run);
    return ok;
  };

  const prevEnter70 = Run.enter;
  Run.enter = function (run, id) {
    const ok = prevEnter70.call(Run, run, id);
    if (ok && run.state === 'shop' && run.shop) Run.applyCompoundInterest(run);
    return ok;
  };

  const prevReroll70 = Run.reroll;
  Run.reroll = function (run) {
    const sh = run && run.shop;
    if (!sh || sh.minor) return prevReroll70.call(Run, run);
    if (!Run.canReroll(run)) return false;

    const price = Run.rerollPrice(run);
    if (price > 0) {
      const tx = Run.commitLedger(run, `reroll:${run.node || 'map'}:${sh.rerolls || 0}:${Date.now()}:${++_txSeq}`, -price, { kind: 'reroll' });
      if (!tx.ok) return false;
    }

    const level = Run.shopLevel(run);
    const spec = Run.shopLevelSpec(level);
    const disc = Run.shopDiscounts(run);
    const firstRerollPremium = (sh.rerolls || 0) === 0 && Run.hasShopRelic(run, 'firstRerollPremiumOnly');

    const oldCardIds = (sh.cards || []).map(it => it.id);
    const oldRelicIds = (sh.relics || []).map(r => r.id);
    const targetPacks = spec.packs + (Run.hasShopRelic(run, 'extraPackSlot') ? 1 : 0);

    sh.cards = genSinglesByLevel(run, level, oldCardIds, { forceRareMythic: firstRerollPremium });
    sh.packs = pickShopPacks70(run, targetPacks, true, disc.standardPack);
    sh.premiumPacks = genPremiumPacks(run, spec.premiumPacks || 0, disc.premiumPack);
    sh.specialLands = genSpecialLands(run, spec.specialLands || 0);

    const kept = (sh.relics || []).filter(r => r.sold || r.locked);
    const nextRelics = genRelicsByLevel(run, level, kept, oldRelicIds);
    const replacements = nextRelics.slice(kept.length);
    let ri = 0;
    if ((sh.relics || []).length === spec.relics) {
      sh.relics = sh.relics.map(r => (r.sold || r.locked) ? r : (replacements[ri++] || r));
    } else {
      sh.relics = nextRelics;
    }

    sh.focus = null;
    sh.randomSingles = true;
    sh.rerolls = (sh.rerolls || 0) + 1;
    sh.shopLevel = level;
    sh.personalOffer = Run.hasShopRelic(run, 'characterPack') ? Run.personalPack(run) : null;
    applyShopRelics70(run, sh);
    return true;
  };

  Run.upgradeShop = function (run) {
    if (!Run.canUpgradeShop(run)) return { ok: false, reason: 'No puedes mejorar la tienda ahora.' };
    const cur = Run.shopLevel(run);
    const next = cur + 1;
    const cost = Run.shopLevelUpPrice(run);
    const txId = `shopLevelUp:${run.expeditionId || run.createdAt || run.hero || 'run'}:${cur}->${next}`;
    const tx = Run.commitLedger(run, txId, -cost, { kind: 'shopLevelUp', from: cur, to: next });
    if (!tx.ok) {
      return { ok: false, duplicate: !!tx.duplicate, insufficient: !!tx.insufficient, reason: tx.duplicate ? 'Mejora ya aplicada.' : 'Oro insuficiente.' };
    }

    run.nextShopUpgradeDiscount = 0;
    run.shopLevel = next;
    const sh = run.shop;
    sh.shopLevel = next;

    if (ECON.shopUpgradeRegenerates !== false) {
      const spec = Run.shopLevelSpec(next);
      const disc = Run.shopDiscounts(run);
      const oldCardIds = (sh.cards || []).map(it => it.id);
      const oldRelicIds = (sh.relics || []).map(r => r.id);
      const targetPacks = spec.packs + (Run.hasShopRelic(run, 'extraPackSlot') ? 1 : 0);

      sh.cards = genSinglesByLevel(run, next, oldCardIds);
      sh.packs = pickShopPacks70(run, targetPacks, false, disc.standardPack);
      sh.premiumPacks = genPremiumPacks(run, spec.premiumPacks || 0, disc.premiumPack);
      sh.specialLands = genSpecialLands(run, spec.specialLands || 0);
      const keptRelics = (sh.relics || []).filter(r => r.sold || r.locked);
      sh.relics = genRelicsByLevel(run, next, keptRelics, oldRelicIds);
      sh.personalOffer = Run.hasShopRelic(run, 'characterPack') ? Run.personalPack(run) : null;
      applyShopRelics70(run, sh);
    }

    return { ok: true, level: next, cost };
  };

  const prevBuy70 = Run.buy;
  Run.buy = function (run, kind, idx) {
    if (kind === 'premiumPacks' || kind === 'specialLands') {
      const it = run.shop && run.shop[kind] && run.shop[kind][idx];
      if (!it || it.sold || (run.gold || 0) < it.price) return false;
      const tx = Run.commitLedger(run, `buy:${kind}:${idx}:${it.id}:${Date.now()}:${++_txSeq}`, -it.price, { kind, id: it.id });
      if (!tx.ok) return false;
      it.sold = true;
      if (kind === 'premiumPacks') Run.grantPack(run, it.id);
      else Run.gainCard(run, it.id);
      return true;
    }
    return prevBuy70.call(Run, run, kind, idx);
  };

  /* ── 7. Reglas de cubierta, Acumuladores en duelo y Pago exclusivo al ganar ── */
  Run.checkDeckRestrictions = function (run) {
    const ids = Run.deckIds(run);
    const nonLands = ids.map(id => CARDS[id]).filter(d => d && d.type !== 'land');
    const colsOf = d => MR.cardColorsOf ? MR.cardColorsOf(d) : [...new Set(String(d.el || '').split('').filter(ch => 'SMNFV'.includes(ch)))];
    const hasNonLands = nonLands.length > 0;
    return {
      nonLandCount: nonLands.length,
      allColorless: hasNonLands && nonLands.every(d => colsOf(d).length === 0),
      allMvMax3: hasNonLands && nonLands.every(d => parseCost(d.cost || '').mv <= 3),
      allMvMin4: hasNonLands && nonLands.every(d => parseCost(d.cost || '').mv >= 4),
      onlyColor: color => hasNonLands && nonLands.every(d => {
        const cols = colsOf(d);
        return cols.length === 1 && cols[0] === color;
      })
    };
  };

  const prevQuoteReward70 = Run.quoteReward;
  Run.quoteReward = function (run, n, won, turns, tally, life, duelRecords) {
    const q = prevQuoteReward70.call(Run, run, n, won, turns, tally, life, duelRecords);
    const rec = duelRecords || {};
    q.bonusPacks = [];
    q.consistencyCopies = [];

    // Al perder el duelo: se descarta TODO lo acumulado por reliquias
    if (!won) return q;

    const addLine = (label, gold, epic) => {
      if (gold > 0) {
        q.lines.push(epic ? [label, gold, 0, true] : [label, gold]);
        q.total += gold;
        q.bonusK = (q.bonusK || 0) + gold;
      }
    };

    // A) Acumuladores de reliquia dentro del duelo (con tope por duelo)
    const rg = rec.relicGold || {};
    for (const rid of run.relics || []) {
      const def = RELICS[rid];
      if (!def || !def.duelGold) continue;
      const amt = Math.min(def.duelGold.cap || 200, Math.max(0, Math.trunc(Number(rg[rid]) || 0)));
      if (amt > 0) addLine(`🏺 ${def.name}`, amt, amt >= 40);
    }

    // B) Restricciones de construcción de mazo (excluye tierras)
    const rest = Run.checkDeckRestrictions(run);
    for (const rid of run.relics || []) {
      const def = RELICS[rid];
      const dr = def && def.run && def.run.deckReward;
      if (!dr) continue;
      let ok = false;
      if (dr.kind === 'colorless') ok = rest.allColorless;
      else if (dr.kind === 'mvMax') ok = rest.allMvMax3;
      else if (dr.kind === 'mvMin') ok = rest.allMvMin4;
      else if (dr.kind === 'mono') ok = rest.onlyColor(dr.color);
      if (ok) {
        if (dr.gold) addLine(`🏺 ${def.name}`, dr.gold, true);
        if (dr.pack && PACKS[dr.pack]) q.bonusPacks.push(dr.pack);
      }
    }

    // C) Convergencia (5 colores jugados), Apuesta con fuego (<=3 vida), Victoria relámpago (tu 5.º turno o antes), Intocable (vida inicial+)
    if (Run.hasRelic(run, 'rel_convergencia')) {
      const cols = new Set(rec.playedColors || []);
      if ('SMNFV'.split('').every(e => cols.has(e))) {
        addLine('🌈 Convergencia (5 colores)', 200, true);
        if (PACKS.pk_multicolor) q.bonusPacks.push('pk_multicolor');
      }
    }
    if (Run.hasRelic(run, 'rel_apuesta_fuego') && life != null && life <= 3) {
      addLine('🔥 Apuesta con fuego (≤3 vidas)', 200, true);
    }
    // v0.2.93: en turnos PROPIOS (Run.ownTurns); antes comparaba el contador global y era imposible de cumplir.
    const fastWin = RELICS.rel_victoria_relampago && RELICS.rel_victoria_relampago.run && RELICS.rel_victoria_relampago.run.fastWinGold;
    const fastMax = (fastWin && fastWin.maxTurn) || 5;
    if (Run.hasRelic(run, 'rel_victoria_relampago') && turns != null && Run.ownTurns(turns, rec.first) <= fastMax) {
      addLine(`⚡ Victoria relámpago (tu ${fastMax}.º turno o antes)`, (fastWin && fastWin.gold) || 200, true);
    }
    if (Run.hasRelic(run, 'rel_intocable') && life != null && life >= (rec.startLife0 || 20)) {
      addLine('🛡️ Intocable (vida inicial completa)', 150, true);
    }

    // D) Boostermania (1 sobre de personaje aleatorio por victoria)
    if (Run.hasRelic(run, 'rel_boostermania')) {
      const chars = Object.values(PACKS).filter(p => p && (p.personal || p.type === 'character'));
      if (chars.length) q.bonusPacks.push(Run.pickOne(run, chars).id);
    }

    // E) Gana consistencia (carta no-tierra jugada >=2 veces en el duelo: máx 1 copia extra por carta distinta)
    if (Run.hasRelic(run, 'rel_consistencia') && rec.nonlandCastCounts) {
      for (const [cardId, count] of Object.entries(rec.nonlandCastCounts)) {
        const d = CARDS[cardId];
        if (count >= 2 && d && d.type !== 'land' && collectible(d)) {
          q.consistencyCopies.push(cardId);
        }
      }
    }

    // F) Bono de Estación de Pulverización
    if (run.pulverizeBuff) {
      if (run.pulverizeBuff.gold) addLine('⚙️ Estación de Pulverización', run.pulverizeBuff.gold, true);
      if (run.pulverizeBuff.pack && PACKS[run.pulverizeBuff.pack]) q.bonusPacks.push(run.pulverizeBuff.pack);
    }

    return q;
  };

  const prevDuelEnded70 = Run.duelEnded;
  Run.duelEnded = function (run, won, turns, tally, life, duelRecords) {
    const res = prevDuelEnded70.call(Run, run, won, turns, tally, life, duelRecords);
    if (won) {
      const pay = run.lastPay || {};
      for (const pkId of (pay.bonusPacks || [])) {
        if (PACKS[pkId]) Run.grantPack(run, pkId);
      }
      for (const cid of (pay.consistencyCopies || [])) {
        if (CARDS[cid]) Run.gainCard(run, cid);
      }
      run.pulverizeBuff = null;
      // Al ganar una partida, la siguiente tienda reinicia su contador de reroll al precio base
      run.shop = null;
    }
    return res;
  };

  // Chatarra valiosa (+15 monedas al rechazar la carta de recompensa)
  const prevFinishReward70 = Run.finishReward;
  Run.finishReward = function (run) {
    const o = run && run.offer;
    const rejectedCard = o && !o.study && !o.tookCard && Array.isArray(o.cards) && o.cards.length > 0;
    if (rejectedCard && Run.hasRunRelic(run, 'scrapBonus')) {
      Run.commitLedger(run, `scrap:reject:${run.node || Date.now()}`, 15, { kind: 'scrap_reject' });
      run.lastScrapRejectGold = 15;
    } else if (run) {
      run.lastScrapRejectGold = 0;
    }
    const res = prevFinishReward70.call(Run, run);
    if (run && run.state === 'shop' && run.shop) Run.applyCompoundInterest(run);
    return res;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
