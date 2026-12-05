/* v0.2.94 — Fase 2 del plan Rush: economía (+ Smaug, Fase 4.1).
 *
 * 1. Sin reventa: la tienda principal no compra cartas; los sobres se abren al comprarse.
 * 2. El Buhonero compra pocas cartas (12 por visita), a precio bajo según rareza (1/2/5/10 🪙, tierras 1 🪙) y
 *    con presupuesto por acto. Chatarra valiosa: +50 % (hacia abajo) por carta, fuera del presupuesto del Buhonero.
 * 3. Invariante: ningún sobre de la tienda revende (valor esperado en 300 aperturas) por más del 60 % de su precio,
 *    con y sin Chatarra valiosa.
 * 4. Las victorias rinden más por acto (×1,25 / ×1,6 / ×2,0), para compensar la reventa eliminada.
 * 5. Rey de los juegos III a 200 🪙; reliquias de nivel 2 fuera de la tienda del Acto I.
 * 6. La Forja sortea sus tierras con la semilla de la expedición.
 * 7. Smaug (jefe del Acto I) juega con su mazo de nivel 2.
 * Las tiendas del Buhonero sobreviven a JSON; las guardadas antes de la v0.2.94 siguen vendiendo a 1 🪙.
 */
'use strict';
const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Run, CARDS, RELICS, PACKS, BOSSES } = MR;
const ECON = MR.ECONOMY || {};

const results = [];
function run(name, fn) {
  try { fn(); results.push([name, true]); }
  catch (e) { results.push([name, false]); console.error('✗ ' + name + '\n  ' + (e && e.stack || e)); }
}

function makeRun(seed = 9401, act = 0) {
  const r = Run.create('doom', seed);
  r.map.act = act;
  r.gold = 1000;
  return r;
}
/* Añade cartas sobrantes (fuera del mazo) de cada rareza. */
function addSpares(r) {
  const pick = pred => Object.values(CARDS).find(d => d && !d.basic && !d.token && d.type !== 'land' && MR.collectible(d) && pred(d)).id;
  const ids = { 1: pick(d => (d.r || 1) === 1 && !d.mythic), 2: pick(d => d.r === 2 && !d.mythic), 3: pick(d => d.r === 3 && !d.mythic), 4: pick(d => d.mythic) };
  for (const id of Object.values(ids)) for (let k = 0; k < 6; k++) Run.addCard(r, id);
  return ids;
}
const spareKey = (r, id) => Run.sellableChallas(r).find(e => e.id === id).k;
function enterMerchant(r) {
  r.state = 'shop';
  r.shop = Run.genMerchant(r);
  return r.shop;
}

/* ── 1. Sin reventa en la tienda ─────────────────────────────────────────────────────── */
run('1 La tienda principal no compra cartas sobrantes', () => {
  const r = makeRun();
  const ids = addSpares(r);
  const k = spareKey(r, ids[3]);
  const before = r.gold, n = r.col.length;
  const res = Run.sellSpareCard(r, k);
  assert.equal(res.ok, false, 'La venta en la tienda se rechaza');
  assert.equal(r.gold, before);
  assert.equal(r.col.length, n, 'La carta sigue en la colección');
  assert.equal(ECON.shopBuysSpares, false);
  for (const lvl of Object.values(ECON.shopLevels || {})) {
    assert.ok(!(lvl.services || []).some(s => /sobrantes/i.test(s)), 'Los niveles de tienda ya no anuncian la venta de sobrantes');
  }
});
run('1 Los sobres se abren al comprarse (no quedan sobres sin abrir que revender)', () => {
  const r = makeRun();
  r.state = 'shop';
  r.shop = Run.genShop(r);
  const i = r.shop.packs.findIndex(p => !p.sold);
  const n = r.col.length;
  assert.ok(Run.buy(r, 'packs', i), 'Se compra el sobre');
  assert.ok(r.col.length > n, 'Sus cartas entran en la colección al momento');
  assert.ok(!Object.keys(r).some(k => /unopened|packStash|pendingPacks/i.test(k)), 'No hay inventario de sobres cerrados');
});

/* ── 2. Buhonero ──────────────────────────────────────────────────────────────────────── */
run('2 El Buhonero paga 1/2/5/10 🪙 según rareza y descuenta de su presupuesto', () => {
  const r = makeRun();
  const ids = addSpares(r);
  const sh = enterMerchant(r);
  assert.equal(sh.buyBudget, 40, 'Presupuesto del Acto I');
  const expected = { 1: 1, 2: 2, 3: 5, 4: 10 };
  let budget = sh.buyBudget;
  for (const t of [1, 2, 3, 4]) {
    const before = r.gold;
    const res = Run.sellChalla(r, spareKey(r, ids[t]));
    assert.equal(res.ok, true, 'Vende rareza ' + t);
    assert.equal(r.gold - before, expected[t], 'Precio de rareza ' + t);
    budget -= expected[t];
    assert.equal(sh.buyBudget, budget);
  }
});
run('2 El Buhonero compra como mucho 12 cartas por visita y no por encima de su presupuesto', () => {
  const r = makeRun(9402, 2);
  const ids = addSpares(r);
  for (let k = 0; k < 10; k++) Run.addCard(r, ids[1]);
  const sh = enterMerchant(r);
  assert.equal(sh.buyBudget, 90, 'Presupuesto del Acto III');
  let sold = 0;
  while (Run.sellableChallas(r).some(e => e.id === ids[1]) && sold < 20) {
    const res = Run.sellChalla(r, spareKey(r, ids[1]));
    if (!res.ok) break;
    sold++;
  }
  assert.equal(sold, 12, 'Compra 12 y se planta');
  assert.equal(Run.merchantCanBuy(r), 0);
  // Presupuesto: un Buhonero con 8 🪙 no compra una mítica (10 🪙).
  const r2 = makeRun(9403);
  const ids2 = addSpares(r2);
  const sh2 = enterMerchant(r2);
  sh2.buyBudget = 8;
  assert.equal(Run.sellChalla(r2, spareKey(r2, ids2[4])).ok, false);
  assert.equal(Run.sellChalla(r2, spareKey(r2, ids2[3])).ok, true, 'Una rara (5 🪙) sí cabe');
});
run('2 Presupuesto por acto: 40 / 60 / 90 🪙', () => {
  assert.deepEqual([0, 1, 2].map(a => enterMerchant(makeRun(9404 + a, a)).buyBudget), [40, 60, 90]);
});
run('2 Chatarra valiosa: +50 % por carta vendida, sin gastar el presupuesto del Buhonero', () => {
  const r = makeRun();
  const ids = addSpares(r);
  r.relics.push('rel_chatarra_valiosa');
  const sh = enterMerchant(r);
  const before = r.gold;
  const res = Run.sellChalla(r, spareKey(r, ids[4]));
  assert.equal(res.ok, true);
  assert.equal(r.gold - before, 10 + 5, 'Mítica: 10 + 5 (50 %)');
  assert.equal(sh.buyBudget, 40 - 10, 'Solo el precio base sale del presupuesto');
  const land = Object.values(CARDS).find(d => d && d.type === 'land' && !d.basic && !d.token && (d.r || 1) >= 3);
  if (land) assert.equal(Run.merchantBuyPrice(r, land.id).total, 1, 'Las tierras se pagan como comunes (y la Chatarra no suma en 1 🪙)');
  assert.match(RELICS.rel_chatarra_valiosa.tx, /Buhonero/);
});
run('2 Tienda del Buhonero serializable; las guardadas antes de la v0.2.94 venden a 1 🪙', () => {
  const r = makeRun();
  const ids = addSpares(r);
  enterMerchant(r);
  const r2 = JSON.parse(JSON.stringify(r));
  assert.equal(Run.sellChalla(r2, spareKey(r2, ids[3])).ok, true);
  assert.equal(r2.shop.boughtCount, 1);
  const old = JSON.parse(JSON.stringify(r));
  delete old.shop.economy094; delete old.shop.buyMax; old.shop.buyBudget = 15; old.shop.buyBudgetMax = 15;
  const before = old.gold;
  assert.equal(Run.sellChalla(old, spareKey(old, ids[3])).ok, true);
  assert.equal(old.gold - before, 1, 'Precio antiguo');
});

/* ── 3. Invariante de reventa ─────────────────────────────────────────────────────────── */
run('3 Ningún sobre revende por más del 60 % de su precio (300 aperturas, con y sin Chatarra)', () => {
  const resale = (r, id) => {
    if (ECON.shopBuysSpares === false) return Run.merchantBuyPrice(r, id).total;     // solo el Buhonero compra
    return Run.sellSpareCardPrice(r, id);                                            // v0.2.93: la tienda compraba
  };
  const families = new Map();
  for (const p of Object.values(PACKS)) if (p && p.price && p.family && !families.has(p.family)) families.set(p.family, p.id);
  assert.ok(families.size >= 5, 'Hay sobres de varias familias');
  const bad = [];
  const max = ECON.shopBuysSpares === false ? ECON.merchantBuy.maxCards : Infinity;
  for (const [fam, pid] of families) {
    const plain = makeRun(9410), scrap = makeRun(9410);
    scrap.relics.push('rel_chatarra_valiosa');
    const totals = [0, 0];
    for (let k = 0; k < 300; k++) {
      const cards = Run.openPack(plain, pid).filter(id => CARDS[id] && !CARDS[id].basic).slice(0, max);
      totals[0] += cards.reduce((s, id) => s + resale(plain, id), 0);
      totals[1] += cards.reduce((s, id) => s + resale(scrap, id), 0);
    }
    totals.forEach((t, i) => {
      const ratio = t / 300 / PACKS[pid].price;
      if (ratio > 0.6) bad.push(`${fam}${i ? '+Chatarra' : ''}: ${(ratio * 100).toFixed(0)} %`);
    });
  }
  assert.deepEqual(bad, [], 'Sobres que revenden por encima del 60 %');
});

/* ── 4. Recompensas por acto ──────────────────────────────────────────────────────────── */
run('4 Las victorias rinden ×1,25 / ×1,6 / ×2,0 según el acto (antes de las reliquias)', () => {
  assert.deepEqual(ECON.actMultipliers, [1.25, 1.6, 2.0]);
  const r = makeRun(9420);
  r.relics = [];
  const totals = [0, 1, 2].map(act => {
    r.map.act = act;
    return Run.quoteReward(r, { type: 'duel' }, true, 14, {}, 15, { first: 0 });
  });
  const extra = q => (q.lines.find(l => /Bono del Acto/.test(l[0])) || [0, 0])[1];
  const plain = totals[0].total - extra(totals[0]);               // recompensa sin bono de acto
  ECON.actMultipliers.forEach((m, act) => {
    assert.equal(extra(totals[act]), Math.round(plain * (m - 1)), 'Bono del acto ' + (act + 1));
    assert.equal(totals[act].total, plain + extra(totals[act]));
  });
  // La derrota (consuelo) no cambia.
  const lose = act => { r.map.act = act; return Run.quoteReward(r, { type: 'duel' }, false, 14, { spell: 8 }, 0, {}).total; };
  assert.equal(lose(0), lose(2));
});

/* ── 5. Reliquias ─────────────────────────────────────────────────────────────────────── */
run('5 Rey de los juegos III cuesta 200 🪙', () => {
  assert.equal(RELICS.rel_rey_juegos_3.price, 200);
});
run('5 Las reliquias de nivel 2 no salen en la tienda del Acto I y sí en el Acto II', () => {
  const tierOf = id => (RELICS[id].tier || 1);
  const seen = [0, 1].map(act => {
    const out = new Set();
    const r = makeRun(9430 + act, act);              // una expedición por acto: cada sorteo avanza su semilla
    r.shopLevel = 4;
    for (let s = 0; s < 40; s++) {
      r.gold = 5000;
      r.state = 'shop';
      r.shop = Run.genShop(r);
      for (const it of r.shop.relics || []) out.add(tierOf(it.id));
      Run.reroll(r);
      for (const it of r.shop.relics || []) out.add(tierOf(it.id));
    }
    return out;
  });
  assert.ok(!seen[0].has(2), 'Acto I: ninguna reliquia de nivel 2');
  assert.ok(seen[1].has(2), 'Acto II: aparecen reliquias de nivel 2');
  assert.ok(Object.values(RELICS).every(r => r.retired !== true || !['rel_rey_juegos_3', 'rel_convergencia'].includes(r.id)), 'El sorteo no deja reliquias retiradas');
});

/* ── 6. Forja ─────────────────────────────────────────────────────────────────────────── */
run('6 La Forja ofrece tierras distintas según la semilla', () => {
  const offers = new Set();
  const runs = [makeRun(9440), makeRun(9441)];
  for (let s = 0; s < 6; s++) {
    const r = runs[s % 2];
    const ev = Run.genEvent(r, { id: 'f', type: 'forge' });
    assert.equal(ev.kind, 'forge');
    assert.equal(ev.landOffer.length, 3);
    offers.add(ev.landOffer.join(','));
  }
  assert.ok(offers.size >= 3, 'Al menos 3 ofertas distintas en 6 semillas');
});

/* ── 7. Smaug ─────────────────────────────────────────────────────────────────────────── */
run('7 Smaug, jefe del Acto I, juega con su mazo de nivel 2; los demás jefes con el de nivel 3', () => {
  const r = makeRun(9450, 0);
  const boss = r.map.nodes.find(n => n.type === 'boss');
  const f = Run.foeInfo(r, boss);
  assert.equal(f.id, 'smaug');
  assert.equal(f.tier, 1);
  assert.match(f.title, /Nivel 2/);
  assert.deepEqual(f.deck, MR.expand(BOSSES[0].tiers[1]));
  assert.ok(f.rushLandDeck && f.rushLandDeck.length > 0, 'Con su mazo de tierras de nivel 2');
  r.map.act = 1;
  const g = Run.foeInfo(r, boss);
  assert.equal(g.tier, 2);
  assert.match(g.title, /Nivel 3/);
});

const ok = results.filter(r => r[1]).length;
console.log('test_economia_094: ' + ok + '/' + results.length + ' OK');
if (ok !== results.length) { process.exitCode = 1; if (require.main !== module) throw new Error('test_economia_094 falló'); }
