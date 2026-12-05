/* Mana Rogue v0.2.94 — Fase 2 del plan Rush: economía.
 *
 * Decisiones de David (v0.2.94):
 *   - Se elimina la reventa: la tienda principal ya no compra cartas sobrantes (comprar sobres y revender sus
 *     cartas daba más oro del que costaban). Los sobres se abren al comprarse, como hasta ahora (Run.grantPack).
 *   - Solo el Buhonero (nodo fijo de la fila 7 de cada acto) compra cartas: pocas (como mucho 12 por visita),
 *     a precio bajo según rareza (1 / 2 / 5 / 10 🪙; las tierras como comunes) y con un presupuesto que crece con
 *     el acto (40 / 60 / 90 🪙). Ningún sobre revende por más del 60 % de su precio (tests/test_economia_094.cjs).
 *   - Sin frenar demasiado la progresión: las recompensas de duelo crecen por acto (×1,0 / ×1,2 / ×1,4,
 *     MR.ECONOMY.actMultipliers; se aplica en Run.quoteReward de run-expediciones-20.js).
 * Ajustes propios del plan:
 *   - Chatarra valiosa: +50 % (redondeado hacia abajo) en cada venta al Buhonero (antes +15 fijos por carta) y +15 al rechazar la carta
 *     de recompensa (igual que antes).
 *   - Rey de los juegos III cuesta 200 🪙 en la tienda (antes 135).
 *   - Las reliquias de nivel 2 (raras y míticas potentes) no aparecen en la tienda del Acto I; siguen pudiendo
 *     salir en tesoros, élites y jefes.
 * Además (Fase 4.1, decisión de David): Smaug, jefe del Acto I, juega con su mazo de nivel 2 (Run.foeInfo, run.js).
 * Todo el estado nuevo (sh.buyBudget, sh.buyMax, sh.boughtCount) es JSON. Las partidas guardadas en mitad de una
 * visita al Buhonero siguen con su presupuesto antiguo.
 */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, Run } = MR;
  if (!Run) return;
  const ECON = MR.ECONOMY || MR.BALANCE_CONFIG || (MR.ECONOMY = {});

  ECON.shopBuysSpares = false;
  ECON.merchantBuy = {
    prices: { 1: 1, 2: 2, 3: 5, 4: 10 },   // común / poco común / rara / mítica (las tierras, siempre como comunes)
    maxCards: 12,                          // cartas que compra por visita
    budget: [40, 60, 90]                   // oro del Buhonero por acto
  };
  ECON.actMultipliers = [1.25, 1.6, 2.0];   // recompensa de victoria por acto (compensa la reventa eliminada)
  ECON.scrapSaleRate = 0.5;

  const cardTier = d => !d ? 1 : d.mythic ? 4 : Math.max(1, Math.min(3, d.r || 1));
  const actOf = run => Math.max(0, Math.min(2, (run && run.map && run.map.act) || 0));

  /* ── 1. La tienda principal no compra cartas ─────────────────────────────────────────── */
  Run.sellSpareCard = function () {
    return { ok: false, reason: 'La tienda ya no compra cartas. Véndeselas al Buhonero de la ruta.' };
  };
  for (const lvl of Object.values(ECON.shopLevels || {})) {
    if (!lvl) continue;
    if (Array.isArray(lvl.services)) lvl.services = lvl.services.filter(s => !/sobrantes/i.test(s));
    if (Array.isArray(lvl.unlocks)) lvl.unlocks = lvl.unlocks.filter(s => !/cartas sobrantes según rareza/i.test(s))
      .map(s => s.replace(/ y venta de cartas sobrantes/i, ''));
    if (typeof lvl.summary === 'string') lvl.summary = lvl.summary.replace('Venta de reliquias y sobrantes', 'Venta de reliquias');
  }

  /* ── 2. El Buhonero compra pocas cartas, baratas y con presupuesto por acto ───────────── */
  Run.merchantBuyPrice = function (run, cardId) {
    const p = ECON.merchantBuy.prices;
    const d = CARDS[cardId];
    const base = (d && d.type === 'land' ? p[1] : p[cardTier(d)]) || p[1];
    const scrap = Run.hasRunRelic && Run.hasRunRelic(run, 'scrapBonus') ? Math.floor(base * ECON.scrapSaleRate) : 0;
    return { base, scrap, total: base + scrap };
  };
  Run.merchantCanBuy = function (run) {
    const sh = run && run.shop;
    if (!sh || !sh.minor) return 0;
    const max = sh.buyMax != null ? sh.buyMax : ECON.merchantBuy.maxCards;
    return Math.max(0, max - (sh.boughtCount || 0));
  };

  const prevGenMerchant = Run.genMerchant;
  Run.genMerchant = function (run) {
    const sh = prevGenMerchant.apply(this, arguments);
    if (sh && sh.minor) {
      const budget = ECON.merchantBuy.budget[actOf(run)] || ECON.merchantBuy.budget[0];
      sh.buyBudget = budget;
      sh.buyBudgetMax = budget;
      sh.buyMax = ECON.merchantBuy.maxCards;
      sh.boughtCount = 0;
      sh.economy094 = true;
    }
    return sh;
  };

  Run.sellChalla = function (run, colKey) {
    const sh = run && run.shop;
    colKey = +colKey;
    if (!sh || !sh.minor) return { ok: false, reason: 'Solo el Buhonero compra cartas.' };
    if (Run.merchantCanBuy(run) <= 0) return { ok: false, reason: 'El Buhonero ya no quiere más cartas en esta visita.' };
    if ((run.deck || []).includes(colKey)) return { ok: false, reason: 'No puedes vender una carta que está en tu mazo activo.' };
    const idx = run.col.findIndex(e => e.k === colKey);
    if (idx < 0) return { ok: false, reason: 'Carta no encontrada en tu colección.' };
    const entry = run.col[idx];
    if (!CARDS[entry.id] || CARDS[entry.id].basic) return { ok: false, reason: 'El Buhonero no compra tierras básicas.' };
    const price = sh.economy094 ? Run.merchantBuyPrice(run, entry.id) : { base: 1, scrap: 0, total: 1 };
    if ((sh.buyBudget || 0) < price.base) return { ok: false, reason: 'Al Buhonero no le queda oro para esa carta.' };
    run.col.splice(idx, 1);
    sh.buyBudget -= price.base;               // la bonificación de Chatarra valiosa no sale del bolsillo del Buhonero
    sh.boughtCount = (sh.boughtCount || 0) + 1;
    Run.commitLedger(run, `challa:${run.node || 'm'}:${colKey}:${sh.boughtCount}`, price.total,
      { kind: 'challa', card: entry.id, bonus: price.scrap });
    return { ok: true, cardId: entry.id, gold: price.total, bonus: price.scrap, budgetLeft: sh.buyBudget };
  };

  /* Chatarra valiosa: texto acorde a la nueva venta. */
  if (RELICS.rel_chatarra_valiosa) {
    RELICS.rel_chatarra_valiosa.tx = 'El Buhonero te paga un 50 % más (redondeado hacia abajo) por cada carta que le vendes. Además, recibes 15 monedas cada vez que rechazas la carta de recompensa de un duelo o pulverizas una carta sobrante.';
  }

  /* ── 3. Rey de los juegos III más caro ─────────────────────────────────────────────────── */
  if (RELICS.rel_rey_juegos_3) RELICS.rel_rey_juegos_3.price = 200;

  /* ── 4. Reliquias de nivel 2 fuera de la tienda del Acto I ─────────────────────────────── */
  /* genShop, reroll y upgradeShop sortean reliquias con genRelicsByLevel (run-tienda-070), que descarta las
   * retiradas: durante el sorteo del Acto I se marcan como retiradas las de nivel 2 y se restauran al acabar. */
  function withoutTier2InActOne(fn) {
    return function (run) {
      if (actOf(run) > 0 || !run || !Array.isArray(run.relics)) return fn.apply(this, arguments);
      const hidden = [];
      for (const r of Object.values(RELICS)) if (r && (r.tier || 1) >= 2 && !r.retired && !r.starter) { hidden.push(r); r.retired = true; }
      try { return fn.apply(this, arguments); }
      finally { for (const r of hidden) delete r.retired; }
    };
  }
  Run.genShop = withoutTier2InActOne(Run.genShop);
  Run.reroll = withoutTier2InActOne(Run.reroll);
  Run.upgradeShop = withoutTier2InActOne(Run.upgradeShop);

  /* ── 5. Jefe del Acto I: Smaug con su mazo de nivel 2 (Fase 4.1, decisión de David) ─────── */
  // Con el nivel 3 ganaba el 68 % de los duelos y el 41 % de las expediciones moría en el Acto I.
  for (const b of Object.values(MR.BOSSES || {})) if (b && b.id === 'smaug') b.bossTier = 1;

  MR.economia094 = { cardTier, actOf, withoutTier2InActOne };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
