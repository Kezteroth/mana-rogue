/* Suite de auditoría individual v0.2.73 — «Destruye» respeta indestructible (y regeneración salvo Rapid Hybridization)
 * y Dwarven Mattock da su protección {1}.
 * Siete hechizos llamaban a die() directamente y destruían permanentes indestructibles (p. ej. Darksteel Plate). */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, CARDS: C } = MR;

function duel() {
  const g = new Duel({ seed: 73, first: 0, players: [{ name: 'A', deck: Array(40).fill('mtg_plains') }, { name: 'B', deck: Array(40).fill('mtg_island') }] });
  g.keep(); g.P(0).ai = false; g.P(1).ai = false;
  g.s.pending = null; g.s.phase = 'main1'; g.s.active = 0; g.s.winner = null; g.q.length = 0;
  for (const p of g.s.players) p.hand = [];
  for (const b of ['mtg_plains', 'mtg_island', 'mtg_swamp', 'mtg_mountain', 'mtg_forest']) for (let k = 0; k < 4; k++) g.enter(0, g.mk(b), {});
  g.flush();
  return g;
}
function drain(g) { for (let i = 0; i < 60 && g.s.pending; i++) { const q = g.s.pending; if (q.type === 'pick') { g.choose(q.ok.findIndex(Boolean)); } else { const k = q.choices.findIndex(c => !c.disabled); g.choose(k < 0 ? 0 : k); } g.flush(); } if (g.runStack) g.runStack(); g.flush(); }
function put(g, pl, id, indestructible) { const c = g.enter(pl, g.mk(id), {}); c.sick = false; if (indestructible) c.tkw = ['indestructible']; g.flush(); return c; }
function cast(g, id, t) { const c = g.mk(id); g.P(0).hand.push(c); assert(g.play(0, c.uid, [t.uid]), 'se puede lanzar ' + id + ' sobre ' + t.id); drain(g); }
const tokens = (g, pl, id) => g.P(pl).field.filter(x => x.id === id).length;

const CASES = [
  { id: 'mox41_c9_stroke_of_midnight', name: 'Stroke of Midnight', tgt: 'mox41_darksteel_plate', tok: ['b2t_human', 1], printed: true },
  { id: 'mox41_generous_gift', name: 'Generous Gift', tgt: 'mox41_darksteel_plate', tok: ['mox41_tok_elephant', 1], printed: true },
  { id: 'mox41_c9_get_lost', name: 'Get Lost', tgt: 'b2_verde_06', tok: ['mox41_tok_map', 2] },
  { id: 'mox41_rapid_hybridization', name: 'Rapid Hybridization', tgt: 'b2_verde_06', tok: ['mox41_tok_frog_lizard', 1] },
  { id: 'mox41_c10_feed_the_swarm', name: 'Feed the Swarm', tgt: 'b2_verde_06', life: true },
  { id: 'mox41b_erode', name: 'Erode', tgt: 'b2_verde_06' },
  { id: 'mox41b_saw_in_half', name: 'Saw in Half', tgt: 'b2_verde_06', copies: true }
];
const byName = n => Object.values(C).find(c => c.name === n && c.fx && JSON.stringify(c.fx).includes('mox41'));

const MATTOCK = {
  id: 'mox41_dwarven_mattock',
  name: 'Dwarven Mattock: al entrar se equipa a un Enano propio, da +2/+2 y protección {1} (ward)',
  fn() {
    const g = duel();
    const d = put(g, 0, 'b1_hob_95');
    const m = g.enter(0, g.mk('mox41_dwarven_mattock'), {}); g.flush(); drain(g);
    assert(m.attached && m.attached.uid === d.uid, 'se equipa al Enano al entrar');
    assert.deepStrictEqual(g.stats(d), { p: 4, t: 3 }, '+2/+2 sobre Dwarven Mauler 2/1');
    assert.deepStrictEqual(g.wardFor(1, d.uid), { mana: 1 }, 'protección {1} frente al rival');
    assert.strictEqual(g.wardFor(0, d.uid), null, 'sin protección frente a su controlador');
    assert(Duel.restore(JSON.parse(JSON.stringify(g.s))));
  }
};
const TESTS = [MATTOCK].concat(CASES.map(k => ({
  id: k.id,
  name: k.name + ': no destruye un objetivo indestructible y destruye uno normal; el resto del efecto se aplica igual',
  fn() {
    const card = C[k.id] || byName(k.name); assert(card, 'existe ' + k.name);
    // 1) objetivo indestructible (impreso en Darksteel Plate o concedido)
    let g = duel(); const life0 = g.P(0).life;
    const hard = put(g, 1, k.tgt, !k.printed);
    cast(g, card.id, hard);
    assert(g.find(hard.uid), k.name + ' no debe destruir un permanente indestructible');
    if (k.tok) assert.strictEqual(tokens(g, 1, k.tok[0]), k.tok[1], 'la ficha se crea aunque el objetivo sobreviva');
    if (k.life) assert(g.P(0).life < life0, 'la pérdida de vida ocurre igual');
    if (k.copies) assert.strictEqual(tokens(g, 1, hard.id), 1, 'Saw in Half no crea copias si no muere');
    // 2) objetivo normal
    g = duel();
    const soft = put(g, 1, k.tgt, false);
    if (k.printed) soft.tkw = []; // Darksteel Plate es indestructible impreso: para el caso normal se usa otra criatura
    const normal = k.printed ? put(g, 1, 'b2_verde_06', false) : soft;
    cast(g, card.id, normal);
    assert(!g.find(normal.uid), k.name + ' destruye un objetivo normal');
    if (k.copies) assert.strictEqual(tokens(g, 1, normal.id), 2, 'Saw in Half crea dos copias si muere');
    // el estado sigue siendo serializable
    assert(Duel.restore(JSON.parse(JSON.stringify(g.s))));
  }
})));

if (require.main === module && process.env.MR_AUDIT_FILTER_ID) {
  const item = TESTS.find(t => t.id === process.env.MR_AUDIT_FILTER_ID);
  if (!item) process.exit(2);
  try { item.fn(); console.log('PASS_ID:' + item.id); process.exit(0); }
  catch (e) { console.error('FAIL_ID:' + item.id + ' -> ' + (e && e.message || e)); process.exit(1); }
} else {
  let passed = 0;
  for (const t of TESTS) { t.fn(); passed++; console.log('PASS 073 [' + passed + '/' + TESTS.length + ']:', t.id, '-', t.name); }
  console.log('✓ Lote 073 completado:', passed, 'pruebas');
}

module.exports = TESTS;
