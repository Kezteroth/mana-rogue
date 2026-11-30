/* Suite de auditoría individual v0.2.72 — Dragon Egg crea el Dragón 2/2 de su texto Oracle */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel } = MR;

function duel() {
  const g = new Duel({ seed: 72, first: 0, players: [{ name: 'A', deck: Array(40).fill('mtg_mountain') }, { name: 'B', deck: Array(40).fill('mtg_forest') }] });
  g.keep();
  g.P(0).ai = false; g.P(1).ai = false;
  g.s.pending = null; g.s.phase = 'main1'; g.s.active = 0; g.s.winner = null; g.q.length = 0;
  return g;
}
function drain(g) { for (let i = 0; i < 50 && g.s.pending; i++) { g.choose(0); g.flush(); } g.flush(); }

const TESTS = [
  {
    id: 'mox41_dragon_egg',
    name: 'Dragon Egg: al morir crea un Dragón rojo 2/2 con vuelo y {R}: +1/+0, y sobrevive guardar/cargar',
    fn() {
      let g = duel();
      const egg = g.enter(0, g.mk('mox41_dragon_egg'), {}); g.flush();
      g.die([egg]); drain(g);
      g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
      const toks = g.creatures(0).filter(c => MR.CARDS[c.id].token);
      assert.strictEqual(toks.length, 1, 'Crea exactamente una ficha');
      const t = toks[0], d = MR.CARDS[t.id];
      assert.strictEqual(d.name, 'Dragon', 'La ficha es un Dragón, no ' + d.name);
      assert.strictEqual(d.el, 'F', 'Roja');
      assert.deepStrictEqual(g.stats(t), { p: 2, t: 2 }, '2/2');
      assert(g.kw(t, 'flying'), 'Con vuelo');
      assert(!g.kw(t, 'haste'), 'Sin prisa');
      t.sick = false; g.P(0).manaPool = { F: 1 };
      assert(g.useAbility(0, t, 0), '{R}: +1/+0 se puede activar');
      drain(g);
      assert.strictEqual(g.stats(t).p, 3, 'Aliento: +1/+0');
    }
  }
];

if (require.main === module && process.env.MR_AUDIT_FILTER_ID) {
  const item = TESTS.find(t => t.id === process.env.MR_AUDIT_FILTER_ID);
  if (!item) process.exit(2);
  try { item.fn(); console.log('PASS_ID:' + item.id); process.exit(0); }
  catch (e) { console.error('FAIL_ID:' + item.id + ' -> ' + (e && e.message || e)); process.exit(1); }
} else {
  let passed = 0;
  for (const t of TESTS) { t.fn(); passed++; console.log('PASS 072 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name); }
  console.log('✓ Lote 072 completado:', passed, 'pruebas');
}

module.exports = TESTS;
