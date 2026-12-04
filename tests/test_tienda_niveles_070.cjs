'use strict';
/* Mana Rogue v0.2.70 — Pruebas de tienda por niveles y reroll (Secciones A y B). */
const assert = require('node:assert/strict');
const M = require('./load.cjs');
const { Run, CARDS: C, ECONOMY } = M;

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('PASS 070-tienda:', name);
  } catch (e) {
    failed++;
    console.error('FAIL 070-tienda:', name, '\n', e.stack);
  }
}

function makeRun(hero = 'doom', seed = 101, level = 1) {
  const r = Run.create(hero, seed);
  Run.useClassicDeck(r);
  r.state = 'shop';
  r.gold = 2000000;
  r.node = r.map.nodes[0].id;
  r.shopLevel = level;
  r.shop = Run.genShop(r);
  return r;
}

/* ── Sección A: Reroll de sobres ── */
test('A.1 100 rerolls con sobres comprados: 0 sobres quedan vendidos', () => {
  const r = makeRun('doom', 17, 5);
  r.shop.maxRerolls = 999;
  for (let i = 0; i < 100; i++) {
    assert(r.shop.packs.length >= 3, 'Nivel 5 debe ofrecer al menos 3 sobres');
    for (const p of r.shop.packs) p.sold = true;
    assert.equal(Run.reroll(r), true, `El reroll #${i + 1} debe completarse`);
    assert.equal(r.shop.packs.filter(p => p.sold).length, 0, 'Ningún sobre puede quedar sold tras reroll');
    assert.equal(r.shop.packs.length, ECONOMY.shopLevels[5].packs, 'Cantidad de sobres tras reroll debe coincidir con el nivel');
  }
});

test('A.2 Sin reliquia 024, el sobre del personaje no está garantizado en reroll', () => {
  const r = makeRun('doom', 23, 4);
  r.shop.maxRerolls = 999;
  const mine = M.STARTERS.doom.pack;
  r.relics = [];
  let hits = 0;
  const N = 150;
  for (let i = 0; i < N; i++) {
    assert.equal(Run.reroll(r), true);
    if (r.shop.packs.some(p => p.id === mine)) hits++;
  }
  assert(hits < N, `El sobre personal salió en ${hits}/${N} rerolls sin reliquia 024 (no debe ser 100%)`);
});

test('A.3 Con reliquia relic25_024, el sobre personal aparece al 100% en tienda nueva y rerolls a precio normal', () => {
  const r = makeRun('pantlaza', 31, 3);
  const mine = M.STARTERS.pantlaza.pack;
  const normalPrice = M.PACKS[mine].price;
  Run.gainRelic(r, 'relic25_024');
  for (let i = 0; i < 40; i++) {
    const fresh = Run.genShop(r);
    const pFresh = fresh.packs.find(p => p.id === mine);
    assert(pFresh && !pFresh.sold, 'Tienda nueva con relic25_024 debe incluir sobre personal');
    assert.equal(pFresh.price, normalPrice, 'Sobre personal debe mantener su precio normal');
    r.shop = fresh;
    r.shop.packs[0].sold = true;
    assert.equal(Run.reroll(r), true);
    const pReroll = r.shop.packs.find(p => p.id === mine);
    assert(pReroll && !pReroll.sold, 'Reroll con relic25_024 debe incluir sobre personal disponible');
    assert.equal(pReroll.price, normalPrice, 'Precio del sobre personal en reroll debe ser normal');
  }
});

test('A.4 Reliquias bloqueadas se conservan al hacer reroll y syncShopPacks no reinyecta sobre personal sin reliquia', () => {
  const r = makeRun('doom', 41, 4);
  r.relics = [];
  assert(r.shop.relics.length >= 1, 'Nivel 4 debe ofrecer reliquias');
  r.shop.relics[0].locked = true;
  const locked = JSON.parse(JSON.stringify(r.shop.relics[0]));
  assert.equal(Run.reroll(r), true);
  assert(r.shop.relics.some(x => x.id === locked.id && x.locked && x.price === locked.price), 'La reliquia bloqueada debe conservarse');

  const mine = M.STARTERS.doom.pack;
  const others = Object.keys(M.PACKS).filter(id => id !== mine && M.PACKS[id].price > 0).slice(0, 3);
  r.shop.packs = others.map(id => ({ id, price: M.PACKS[id].price, sold: false }));
  Run.syncShopPacks(r);
  assert(!r.shop.packs.some(p => p.id === mine), 'syncShopPacks no debe inyectar sobre personal sin relic25_024');
});

/* ── Sección B: Niveles de tienda (1–6) ── */
test('B.1 Constantes de economía y tabla de niveles 1..6', () => {
  assert.equal(ECONOMY.shopMaxLevel, 6);
  assert.deepEqual(ECONOMY.shopLevelUpCosts, { 2: 100, 3: 150, 4: 200, 5: 275, 6: 350 });
  assert.equal(ECONOMY.shopUpgradeRegenerates, true);
  for (let lv = 1; lv <= 6; lv++) {
    assert(ECONOMY.shopLevels[lv], `Debe existir configuración para nivel ${lv}`);
  }
});

test('B.2 Estadísticas de 500 ofertas por nivel (niveles 1 a 6) dentro de ±5 puntos porcentuales', () => {
  const N = 500;
  const r = makeRun('doom', 1001, 1);
  r.relics = [];
  for (let lv = 1; lv <= 6; lv++) {
    r.shopLevel = lv;
    const cfg = ECONOMY.shopLevels[lv];
    let withRare = 0;
    let withPrem = 0;
    let totalPremCards = 0;
    let totalMythicCards = 0;
    let withSecondPrem = 0;
    let withThirdPrem = 0;

    for (let i = 0; i < N; i++) {
      const s = Run.genShop(r);
      assert.equal(s.packs.length, cfg.packs, `Nivel ${lv}: sobres esperados ${cfg.packs}`);
      assert.equal(s.relics.length, cfg.relics, `Nivel ${lv}: reliquias esperadas ${cfg.relics}`);
      assert.equal(s.cards.length, cfg.singlesCount, `Nivel ${lv}: ${cfg.singlesCount} cartas sueltas`);
      assert.equal((s.premiumPacks || []).length, cfg.premiumPacks || 0, `Nivel ${lv}: sobres premium esperados`);
      assert.equal((s.specialLands || []).length, cfg.specialLands || 0, `Nivel ${lv}: tierras especiales esperadas`);

      const rarities = s.cards.map(it => {
        const d = C[it.id];
        assert(d, `Carta inexistente ${it.id}`);
        if (d.mythic || d.r >= 4) return 'm';
        if (d.r === 3) return 'r';
        if (d.r === 2) return 'u';
        return 'c';
      });
      const nC = rarities.filter(x => x === 'c').length;
      const nU = rarities.filter(x => x === 'u').length;
      const nR = rarities.filter(x => x === 'r').length;
      const nM = rarities.filter(x => x === 'm').length;
      const nP = nR + nM;

      if (lv === 1) {
        assert.equal(nC, 4, 'Nivel 1: exactamente 4 comunes');
        assert.equal(nU, 1, 'Nivel 1: exactamente 1 poco común');
        assert.equal(nP, 0, 'Nivel 1: 0 raras/míticas');
        const uItem = s.cards.find(it => C[it.id].r === 2);
        assert.equal(uItem.tag, 'uncommon-glow', 'Nivel 1: la poco común lleva tag uncommon-glow');
      } else if (lv === 2) {
        assert.equal(nM, 0, 'Nivel 2: 0 míticas');
        assert(nR <= 1, 'Nivel 2: a lo sumo 1 rara');
        if (nR === 1) withRare++;
      } else if (lv === 3) {
        assert(nP <= 1, 'Nivel 3: a lo sumo 1 premium');
        if (nP === 1) { withPrem++; totalPremCards += nP; totalMythicCards += nM; }
      } else if (lv === 4) {
        assert(nP >= 1 && nP <= 2, `Nivel 4: 1 o 2 premium (obtenido ${nP})`);
        if (nP >= 2) withSecondPrem++;
        totalPremCards += nP;
        totalMythicCards += nM;
      } else if (lv === 5) {
        assert.equal(nP, 2, 'Nivel 5: exactamente 2 premium garantizadas');
        totalPremCards += nP;
        totalMythicCards += nM;
      } else if (lv === 6) {
        assert(nP >= 2 && nP <= 3, `Nivel 6: 2 o 3 premium (obtenido ${nP})`);
        if (nP >= 3) withThirdPrem++;
        totalPremCards += nP;
        totalMythicCards += nM;
      }
    }

    if (lv === 2) {
      const pct = (withRare / N) * 100;
      assert(Math.abs(pct - 25) <= 5, `Nivel 2: tasa de rara ${pct.toFixed(1)}% fuera de 25% ±5`);
    } else if (lv === 3) {
      const pct = (withPrem / N) * 100;
      const mPct = (totalMythicCards / Math.max(1, totalPremCards)) * 100;
      assert(Math.abs(pct - 50) <= 5, `Nivel 3: tasa de premium ${pct.toFixed(1)}% fuera de 50% ±5`);
      assert(Math.abs(mPct - 15) <= 5, `Nivel 3: tasa de mítica ${mPct.toFixed(1)}% fuera de 15% ±5`);
    } else if (lv === 4) {
      const pct2 = (withSecondPrem / N) * 100;
      const mPct = (totalMythicCards / Math.max(1, totalPremCards)) * 100;
      assert(Math.abs(pct2 - 50) <= 5, `Nivel 4: tasa de 2ª premium ${pct2.toFixed(1)}% fuera de 50% ±5`);
      assert(Math.abs(mPct - 25) <= 5, `Nivel 4: tasa de mítica ${mPct.toFixed(1)}% fuera de 25% ±5`);
    } else if (lv === 5) {
      const mPct = (totalMythicCards / Math.max(1, totalPremCards)) * 100;
      assert(Math.abs(mPct - 50) <= 5, `Nivel 5: tasa de mítica ${mPct.toFixed(1)}% fuera de 50% ±5`);
    } else if (lv === 6) {
      const pct3 = (withThirdPrem / N) * 100;
      const mPct = (totalMythicCards / Math.max(1, totalPremCards)) * 100;
      assert(Math.abs(pct3 - 50) <= 5, `Nivel 6: tasa de 3ª premium ${pct3.toFixed(1)}% fuera de 50% ±5`);
      assert(Math.abs(mPct - 50) <= 5, `Nivel 6: tasa de mítica ${mPct.toFixed(1)}% fuera de 50% ±5`);
    }
  }
});

test('B.3 Tienda nueva (sin reliquia 024) ofrece sobre personal ~50% de las veces en todos los niveles', () => {
  const N = 500;
  const mine = M.STARTERS.doom.pack;
  const r = makeRun('doom', 9001, 1);
  r.relics = [];
  let firstIsPersonal = 0;
  for (let i = 0; i < N; i++) {
    r.shopLevel = (i % 6) + 1;
    const s = Run.genShop(r);
    if (s.packs[0] && s.packs[0].id === mine) firstIsPersonal++;
  }
  const pct = (firstIsPersonal / N) * 100;
  assert(Math.abs(pct - 50) <= 5, `Sobre personal en tienda nueva: ${pct.toFixed(1)}% fuera de 50% ±5`);
});

test('B.4 Mejorar tienda usa costes progresivos (100..350), regenera gratis, es idempotente y respeta tope 6', () => {
  const r = makeRun('doom', 55, 1);
  r.gold = 99;
  assert.equal(Run.upgradeShop(r).ok, false, 'Con 99 monedas no puede mejorar');
  assert.equal(Run.shopLevel(r), 1);

  r.gold = 2000;
  for (let target = 2; target <= 6; target++) {
    const beforeGold = r.gold;
    const expectedCost = ECONOMY.shopLevelUpCosts[target];
    const res = Run.upgradeShop(r);
    assert.equal(res.ok, true, `Debe subir a nivel ${target}`);
    assert.equal(Run.shopLevel(r), target);
    assert.equal(r.gold, beforeGold - expectedCost);
    assert.equal(r.shop.shopLevel, target);
    assert.equal(r.shop.packs.length, ECONOMY.shopLevels[target].packs);
    assert.equal(r.shop.relics.length, ECONOMY.shopLevels[target].relics);
    // Simular intento duplicado de la misma transición en ledger
    const goldAfter = r.gold;
    r.shopLevel = target - 1;
    const dup = Run.upgradeShop(r);
    assert.equal(dup.ok, false, 'La misma transición en commitLedger no debe cobrar dos veces');
    assert.equal(dup.duplicate, true);
    assert.equal(r.gold, goldAfter);
    r.shopLevel = target;
  }
  assert.equal(Run.upgradeShop(r).ok, false, 'No se puede superar el nivel 6');
  assert.equal(Run.shopLevel(r), 6);
});

test('B.5 Persistencia en guardado JSON y compatibilidad con guardados antiguos sin shopLevel o con nivel 7', () => {
  const r = makeRun('doom', 77, 4);
  const raw = JSON.parse(JSON.stringify(r));
  const restored = Run.migrate(raw);
  assert.equal(restored.shopLevel, 4, 'shopLevel debe persistir al restaurar');

  const legacy = JSON.parse(JSON.stringify(r));
  delete legacy.shopLevel;
  const migrated = Run.migrate(legacy);
  assert.equal(migrated.shopLevel, 1, 'Guardado antiguo sin shopLevel debe arrancar en nivel 1');

  const legacy7 = JSON.parse(JSON.stringify(r));
  legacy7.shopLevel = 7;
  const migrated7 = Run.migrate(legacy7);
  assert.equal(Run.shopLevel(migrated7), 6, 'Guardado con shopLevel 7 debe acotarse al tope 6');
});

console.log(JSON.stringify({ tiendaNiveles070Tests: passed + failed, passed, failed }));
if (failed) process.exit(1);
