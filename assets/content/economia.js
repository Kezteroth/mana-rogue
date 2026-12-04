/* Economía 2.0 — balanceConfig versionado (Expediciones 2.0):
 * - Referencia: 100 pts por victoria normal; 2 pts = 1 oro (redondeo mitades hacia arriba).
 * - Multiplicadores por acto: 1.00 / 1.20 / 1.40; bono K acotado 0..20 (solo victorias 1v1).
 * - Precios fijos sin escalado inflacionario y ledger idempotente en run.js.
 */
(function (MR) {
  'use strict';

  const BALANCE = {
    version: 3,
    schema: 'expediciones-2.0',
    startGold: 35,
    actMultipliers: [1.0, 1.2, 1.4],
    basePoints: { duel: 100, elite: 155, boss: 180, arena: [240, 110, 55, 20] },
    bonusKMax: 20,
    bonusObjectives: [
      { id: 'fast', label: 'Victoria rápida (≤10 turnos)', pts: 10 },
      { id: 'healthy', label: 'Victoria sólida (≥12 vidas)', pts: 10 },
      { id: 'spells', label: 'Dominio arcano (≥3 hechizos no criatura)', pts: 10 },
      { id: 'army', label: 'Presencia en mesa (≥4 criaturas simultáneas)', pts: 10 }
    ],
    referenceReward: 50,
    packPrice: 65,
    packPrices: {
      lands: 40,
      random: 50,
      mono: 55,
      colorless: 55,
      basicB: 60,
      character: 65,
      multicolor: 65,
      staples: 75,
      premium: 100,
      premiumRares: 110
    },
    cards: { 1: 15, 2: 30, 3: 45, mythic: 65 },
    relics: { normal: 95, potent: 135 },
    relicSellRate: 0.45,
    spareSellPrices: { 1: 5, 2: 10, 3: 20, 4: 35 },
    transmutePrice: 35,
    clonePrices: { 1: 30, 2: 50, 3: 85, 4: 130 },
    shopMaxLevel: 6,
    shopLevelUpCosts: { 2: 100, 3: 150, 4: 200, 5: 275, 6: 350 },
    services: { removeCard: 30, transformCard: 40, transmuteCard: 35, upgradeLand: 25, wanderingMerchant: 30 },
    rerolls: [30, 60, 100, 150],
    maxRerollsPerVisit: 99,
    shopPackWeights: [
      { character: 40, basicB: 15, lands: 20, mono: 15, staples: 5, random: 5 },
      { character: 35, basicB: 15, lands: 15, mono: 15, staples: 10, random: 10 },
      { character: 30, basicB: 15, lands: 10, mono: 15, staples: 15, random: 15 }
    ],
    flags: {
      expeditionArena: false
    }
  };

  MR.BALANCE_CONFIG = BALANCE;
  MR.ECONOMY = BALANCE;
  MR.RELIC_BASE_PRICE = BALANCE.relics.normal;

  /* Sincronizar precios de sobres y reliquias existentes según familia. */
  MR.syncEconomyPrices = function () {
    for (const p of Object.values(MR.PACKS || {})) {
      if (!p) continue;
      if (p.family === 'premium' && p.premiumKind === 'rares') p.price = BALANCE.packPrices.premiumRares || 110;
      else if (p.family && BALANCE.packPrices[p.family] != null) p.price = BALANCE.packPrices[p.family];
      else if (p.mono) { p.family = 'mono'; p.price = BALANCE.packPrices.mono; }
      else if (p.personal || p.type === 'character') { p.family = 'character'; p.price = BALANCE.packPrices.character; }
      else { p.family = p.family || 'basicB'; p.price = BALANCE.packPrices[p.family] || BALANCE.packPrices.basicB; }
    }
    for (const r of Object.values(MR.RELICS || {})) {
      if (!r) continue;
      const potent = (r.tier || 1) >= 2 || r.rarity === 'rara' || r.rarity === 'mítica' || r.potent;
      r.price = potent ? BALANCE.relics.potent : BALANCE.relics.normal;
    }
  };
  MR.syncEconomyPrices();
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
