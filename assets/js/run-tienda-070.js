/* Mana Rogue v0.2.70 — Tienda por niveles (1–7) y corrección de reroll.
 * Capa dedicada cargada después de run-expediciones-20.js.
 * Estado 100 % serializable: run.shopLevel (1..7) y ledger idempotente en run.ledger.
 */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, PACKS, STARTERS, collectible, Run } = MR;
  if (!Run) return;

  const ECON = MR.ECONOMY || MR.BALANCE_CONFIG || (MR.ECONOMY = {});

  /* ── Constantes ajustables de niveles de tienda (sección B.1 y B.2) ── */
  ECON.shopLevelUp = 100;
  ECON.shopMaxLevel = 7;
  ECON.shopPersonalFirstChance = 0.50;
  ECON.shopUpgradeRegenerates = true;
  ECON.shopLevels = {
    1: {
      level: 1,
      packs: 1,
      relics: 0,
      relicHighWeight: 1,
      singles: { mode: 'fixed', common: 4, uncommon: 1, uncommonGlow: true },
      summary: '1 sobre · 4 comunes + 1 poco común destacada · Sin reliquias'
    },
    2: {
      level: 2,
      packs: 2,
      relics: 0,
      relicHighWeight: 1,
      singles: { mode: 'tiered', guaranteedPremium: 0, extraPremiumChances: [0.20], mythicChance: 0, uncommonGlow: true },
      summary: '2 sobres · 20 % de 1 carta rara · Sin reliquias'
    },
    3: {
      level: 3,
      packs: 2,
      relics: 2,
      relicHighWeight: 1,
      singles: { mode: 'tiered', guaranteedPremium: 0, extraPremiumChances: [0.50], mythicChance: 0, uncommonGlow: false },
      summary: '2 sobres · 50 % de 1 carta rara · Desbloquea reliquias (2)'
    },
    4: {
      level: 4,
      packs: 3,
      relics: 2,
      relicHighWeight: 1,
      singles: { mode: 'tiered', guaranteedPremium: 0, extraPremiumChances: [0.50], mythicChance: 0.20, uncommonGlow: false },
      summary: '3 sobres · 50 % de carta premium (20 % mítica) · 2 reliquias'
    },
    5: {
      level: 5,
      packs: 3,
      relics: 2,
      relicHighWeight: 1,
      singles: { mode: 'tiered', guaranteedPremium: 2, extraPremiumChances: [], mythicChance: 0.50, uncommonGlow: false },
      summary: '3 sobres · 2 cartas premium garantizadas (50 % mítica) · 2 reliquias'
    },
    6: {
      level: 6,
      packs: 4,
      relics: 2,
      relicHighWeight: 2,
      singles: { mode: 'tiered', guaranteedPremium: 2, extraPremiumChances: [0.50], mythicChance: 0.50, uncommonGlow: false },
      summary: '4 sobres · Hasta 3 cartas premium (50 % mítica) · Reliquias raras y míticas ×2'
    },
    7: {
      level: 7,
      packs: 5,
      relics: 2,
      relicHighWeight: 2,
      singles: { mode: 'tiered', guaranteedPremium: 2, extraPremiumChances: [0.50, 0.50], mythicChance: 0.50, uncommonGlow: false },
      summary: '5 sobres · Hasta 4 cartas premium (50 % mítica) · Reliquias raras y míticas ×2'
    }
  };

  const identity = d => ((d && (d.name || d.id)) || '').split(/\s*\/\/\s*/)[0].trim().toLowerCase();

  Run.shopLevel = function (run) {
    const maxL = ECON.shopMaxLevel || 7;
    const raw = run && run.shopLevel != null ? Math.trunc(Number(run.shopLevel)) : 1;
    return Math.max(1, Math.min(maxL, raw || 1));
  };

  Run.shopLevelSpec = function (level) {
    const maxL = ECON.shopMaxLevel || 7;
    const lvl = Math.max(1, Math.min(maxL, Math.trunc(Number(level)) || 1));
    return (ECON.shopLevels && ECON.shopLevels[lvl]) || ECON.shopLevels[1];
  };

  Run.shopLevelUpPrice = function () {
    return ECON.shopLevelUp != null ? ECON.shopLevelUp : 100;
  };

  Run.canUpgradeShop = function (run) {
    if (!run || !run.shop || run.shop.minor || run.state !== 'shop') return false;
    const maxL = ECON.shopMaxLevel || 7;
    return Run.shopLevel(run) < maxL && (run.gold || 0) >= Run.shopLevelUpPrice(run);
  };

  /* ── Helpers de selección de sobres (sin garantía fija de personaje en reroll) ── */
  function pickPackByFamily70(run, family, usedIds) {
    const used = new Set(usedIds || []);
    const deckEls = new Set(((STARTERS[run.starter] && STARTERS[run.starter].el) || '').split(''));
    for (const e of Object.keys(Run.deckColors(run))) deckEls.add(e);

    if (family === 'lands') return !used.has('pk_tierras') && PACKS.pk_tierras ? 'pk_tierras' : null;
    if (family === 'staples') return !used.has('pk_staples') && PACKS.pk_staples ? 'pk_staples' : null;
    if (family === 'random') return !used.has('pk_aleatorio') && PACKS.pk_aleatorio ? 'pk_aleatorio' : null;
    if (family === 'mono') {
      const monos = Object.values(PACKS).filter(p => p && p.mono && !used.has(p.id));
      if (!monos.length) return null;
      const aff = monos.filter(p => deckEls.has((p.el || '')[0]));
      return Run.pickOne(run, aff.length ? aff : monos).id;
    }
    // character / basicB: todos los sobres de personaje (incluido el propio, por azar)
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

  function pickShopPacks70(run, count, isReroll, avoidIds) {
    const act = Math.max(0, Math.min(2, (run.map && run.map.act) || 0));
    const weights = ((ECON.shopPackWeights || [])[act]) || { character: 40, basicB: 15, lands: 20, mono: 15, staples: 5, random: 5 };
    const packs = [];
    const usedFamilies = new Set();
    const mine = Run.personalPack(run);
    const hasCharRelic = Run.hasShopRelic(run, 'characterPack');

    // Reliquia 024: garantiza 1 sobre de tu personaje tanto en tienda nueva como en reroll.
    // Sin reliquia 024: en tienda nueva tiene 50 % de probabilidad en el primer hueco; en reroll es 100 % aleatorio.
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
        // Intentar cualquier familia con sobres disponibles sin duplicar
        for (const [f2] of entries) {
          pid = pickPackByFamily70(run, f2, packs);
          if (pid) break;
        }
      }
      if (!pid) break;
      packs.push(pid);
      usedFamilies.add(fam);
    }

    // En reroll sin reliquia 024, si salió exactamente el mismo conjunto y hay alternativa rápida, no pasa nada;
    // avoidIds queda disponible como preferencia suave solo cuando se necesite en el futuro.
    void avoidIds;
    return packs.filter(id => PACKS[id]).map(id => ({ id, price: PACKS[id].price, sold: false }));
  }

  /* ── Generación de 5 cartas sueltas según nivel de tienda ── */
  function genSinglesByLevel(run, level, excludeIds) {
    const spec = Run.shopLevelSpec(level);
    const sCfg = spec.singles || {};
    const maxCopies = Run.maxCopies ? Run.maxCopies(run) : Run.COPIES;
    const ownedMap = Object.create(null);
    for (const id of (run && run.col) || []) ownedMap[id] = (ownedMap[id] || 0) + 1;
    const allEligible = [];
    for (const d of Object.values(CARDS)) {
      if (d && !d.exclusive && d.type !== 'land' && collectible(d) && (ownedMap[d.id] || 0) < maxCopies) {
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
        price: Run.cardPrice(picked.id),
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

    if (sCfg.mode === 'fixed') {
      const nCommon = sCfg.common != null ? sCfg.common : 4;
      const nUncommon = sCfg.uncommon != null ? sCfg.uncommon : 1;
      for (let i = 0; i < nCommon; i++) pickFrom(commons, '') || pickFrom(lowers, '');
      for (let i = 0; i < nUncommon; i++) pickFrom(uncommons, sCfg.uncommonGlow ? 'uncommon-glow' : '') || pickFrom(lowers, '');
    } else {
      let premiumSlots = sCfg.guaranteedPremium || 0;
      for (const ch of (sCfg.extraPremiumChances || [])) {
        if (Run.rnd(run) < ch) premiumSlots++;
      }
      premiumSlots = Math.min(5, premiumSlots);
      for (let i = 0; i < premiumSlots; i++) {
        const wantMythic = (sCfg.mythicChance || 0) > 0 && Run.rnd(run) < sCfg.mythicChance;
        if (wantMythic) {
          pickFrom(mythics, '') || pickFrom(rares, '') || pickFrom(lowers, '');
        } else {
          pickFrom(rares, '') || pickFrom(mythics, '') || pickFrom(lowers, '');
        }
      }
      while (chosen.length < 5) {
        if (!pickFrom(lowers, '')) {
          if (!pickFrom(allEligible, '')) break;
        }
      }
    }
    return chosen;
  }

  /* ── Generación de reliquias según nivel de tienda ── */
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
      r => r && !r.starter && !run.relics.includes(r.id) && !keptIds.has(r.id)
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

  /* ── Reliquias de tienda encima del nivel (Scalper, Boostermania, Pura cremita, etc.) ── */
  const isCatCard = d => {
    if (!d || d.type === 'land') return false;
    const subs = [d.sub || ''].concat(d.types || []).join(' ').toLowerCase();
    const tx = ((d.tx || '') + ' ' + (d.oracle || '') + ' ' + (d.name || '')).toLowerCase();
    return /\b(gato|gatos|cat|cats|felino)\b/.test(subs) || /\b(cat|cats|gato|gatos)\b/.test(tx);
  };
  const isEquipCard = d => {
    if (!d || d.type === 'land') return false;
    const subs = [d.sub || ''].concat(d.types || []).join(' ').toLowerCase();
    const tx = ((d.tx || '') + ' ' + (d.oracle || '')).toLowerCase();
    return /\b(equipo|equipment)\b/.test(subs) || /\bequip\b|\bequipar\b/.test(tx);
  };

  function applyShopRelics70(run, sh) {
    if (!sh || sh.minor) return sh;
    const existingIds = new Set((sh.cards || []).map(it => it.id));
    const allCand = Object.values(CARDS).filter(d => d && collectible(d) && !d.exclusive && d.type !== 'land' && !existingIds.has(d.id));

    if (Run.hasShopRelic(run, 'extraCats')) {
      const cats = allCand.filter(isCatCard);
      if (cats.length) {
        const c = Run.pickOne(run, cats);
        sh.cards.push({ id: c.id, price: Run.cardPrice(c.id), sold: false, tag: 'bonus' });
        existingIds.add(c.id);
      }
    }
    if (Run.hasShopRelic(run, 'extraEquipment')) {
      const equips = allCand.filter(d => !existingIds.has(d.id) && isEquipCard(d));
      if (equips.length) {
        const c = Run.pickOne(run, equips);
        sh.cards.push({ id: c.id, price: Run.cardPrice(c.id), sold: false, tag: 'bonus' });
        existingIds.add(c.id);
      }
    }
    if (Run.hasShopRelic(run, 'guaranteedRare')) {
      const hasRare = sh.cards.some(it => CARDS[it.id] && ((CARDS[it.id].r || 1) >= 3 || CARDS[it.id].mythic));
      if (!hasRare) {
        const rares = allCand.filter(d => !existingIds.has(d.id) && ((d.r || 1) >= 3 || d.mythic));
        if (rares.length) {
          const c = Run.pickOne(run, rares);
          sh.cards.push({ id: c.id, price: Run.cardPrice(c.id), sold: false, tag: 'bonus' });
          existingIds.add(c.id);
        }
      }
    }
    if (Run.hasShopRelic(run, 'boostermania') && Run.rnd(run) < 0.25) {
      const curIds = (sh.packs || []).map(p => p.id);
      const pid = pickPackByFamily70(run, 'character', curIds);
      if (pid && PACKS[pid]) {
        sh.packs.push({ id: pid, price: PACKS[pid].price, sold: false, boosterBonus: true });
      }
    }
    return sh;
  }

  /* ── Creación y migración con run.shopLevel ── */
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
    if (out.shop && !out.shop.minor && out.shop.shopLevel == null) {
      out.shop.shopLevel = out.shopLevel;
    }
    return out;
  };

  /* ── syncShopPacks: NO reinyecta sobre personal salvo con la reliquia 024 ── */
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
    const replacement = { id: mine, price: PACKS[mine].price, sold: false };
    const isChar = it => PACKS[it.id] && (PACKS[it.id].personal || PACKS[it.id].type === 'character');
    const slot = shop.packs.findIndex(it => !it.sold && isChar(it));
    if (slot >= 0) shop.packs[slot] = replacement;
    else {
      const lastOpen = shop.packs.map(it => !it.sold).lastIndexOf(true);
      if (lastOpen >= 0) shop.packs[lastOpen] = replacement;
      else shop.packs.push(replacement);
    }
  };

  /* ── genShop envuelto por niveles de tienda ── */
  const prevGenShop70 = Run.genShop;
  Run.genShop = function (run, focus, options) {
    options = options || {};
    const level = Run.shopLevel(run);
    const spec = Run.shopLevelSpec(level);
    const isReroll = !!options.randomSingles;
    const targetPacks = spec.packs + (Run.hasShopRelic(run, 'extraPackSlot') ? 1 : 0);

    let sh;
    if (focus) {
      sh = prevGenShop70.call(Run, run, focus, options);
      if (!sh || sh.minor) return sh;
    } else {
      const cfg = (MR.ECONOMY && MR.ECONOMY.expedition) || {};
      sh = {
        cards: [],
        packs: [],
        relics: [],
        focus: null,
        randomSingles: isReroll,
        rerolls: 0,
        maxRerolls: cfg.maxRerollsPerVisit || 2,
        packAct: (run.map && run.map.act) || 0,
        shopLevel: level
      };
    }

    if (!focus || isReroll) {
      sh.cards = genSinglesByLevel(run, level, options.excludeCards);
    }
    sh.packs = pickShopPacks70(run, targetPacks, isReroll);
    sh.relics = genRelicsByLevel(run, level, [], []);
    sh.shopLevel = level;
    sh.personalOffer = Run.hasShopRelic(run, 'characterPack') ? Run.personalPack(run) : null;
    applyShopRelics70(run, sh);
    return sh;
  };

  /* ── reroll: renueva TODOS los sobres (incluso comprados), sin personal garantizado salvo reliquia 024 ── */
  const prevReroll70 = Run.reroll;
  Run.reroll = function (run) {
    const sh = run && run.shop;
    if (!sh || sh.minor) return prevReroll70.call(Run, run);
    if (!Run.canReroll(run)) return false;

    const price = Run.rerollPrice(run);
    const tx = Run.commitLedger(
      run,
      `reroll:${run.node || 'map'}:${sh.rerolls || 0}:${Date.now()}`,
      -price,
      { kind: 'reroll' }
    );
    if (!tx.ok) return false;

    const level = Run.shopLevel(run);
    const spec = Run.shopLevelSpec(level);
    const oldCardIds = (sh.cards || []).map(it => it.id);
    const oldPackIds = (sh.packs || []).map(p => p.id);
    const oldRelicIds = (sh.relics || []).map(r => r.id);

    // 1. Cartas sueltas: siempre 5 nuevas según el nivel actual
    sh.cards = genSinglesByLevel(run, level, oldCardIds);

    // 2. Sobres: se renuevan TODOS los huecos (también los comprados/agotados)
    const targetPacks = spec.packs + (Run.hasShopRelic(run, 'extraPackSlot') ? 1 : 0);
    sh.packs = pickShopPacks70(run, targetPacks, true, oldPackIds);

    // 3. Reliquias: conserva las bloqueadas con candado (y vendidas); niveles 1–2 no tienen reliquias
    if (spec.relics <= 0) {
      // v0.2.73: sin huecos de reliquia solo sobreviven las bloqueadas (tiendas guardadas antes de 0.2.70 quedan en nivel 1)
      sh.relics = (sh.relics || []).filter(r => r.locked && !r.sold);
    } else {
      const kept = (sh.relics || []).filter(r => r.sold || r.locked);
      const nextRelics = genRelicsByLevel(run, level, kept, oldRelicIds);
      // Preservar posiciones de bloqueadas/vendidas si había huecos previos
      const replacements = nextRelics.slice(kept.length);
      let ri = 0;
      if ((sh.relics || []).length === spec.relics) {
        sh.relics = sh.relics.map(r => (r.sold || r.locked) ? r : (replacements[ri++] || r));
      } else {
        sh.relics = nextRelics;
      }
    }

    sh.focus = null;
    sh.randomSingles = true;
    sh.rerolls = (sh.rerolls || 0) + 1;
    sh.shopLevel = level;
    sh.personalOffer = Run.hasShopRelic(run, 'characterPack') ? Run.personalPack(run) : null;
    applyShopRelics70(run, sh);
    return true;
  };

  /* ── Mejorar tienda (100 monedas, idempotente vía commitLedger, regenera gratis) ── */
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

    run.shopLevel = next;
    const sh = run.shop;
    sh.shopLevel = next;

    if (ECON.shopUpgradeRegenerates !== false) {
      const spec = Run.shopLevelSpec(next);
      const oldCardIds = (sh.cards || []).map(it => it.id);
      const oldRelicIds = (sh.relics || []).map(r => r.id);
      const targetPacks = spec.packs + (Run.hasShopRelic(run, 'extraPackSlot') ? 1 : 0);

      sh.cards = genSinglesByLevel(run, next, oldCardIds);
      sh.packs = pickShopPacks70(run, targetPacks, false);
      const keptRelics = (sh.relics || []).filter(r => r.sold || r.locked);
      sh.relics = genRelicsByLevel(run, next, keptRelics, oldRelicIds);
      sh.personalOffer = Run.hasShopRelic(run, 'characterPack') ? Run.personalPack(run) : null;
      applyShopRelics70(run, sh);
    }

    return { ok: true, level: next, cost };
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
