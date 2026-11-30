/* Sucesora de test_reliquias (v0.2.73). De las 25 reliquias relic25_* quedan 8 (007, 009, 012, 014, 021-024); las otras
 * 17 se sustituyeron por las reliquias rel_*. Retirado: el registro exacto de las 25, sus rarezas y los casos de reliquias
 * retiradas. Adaptado: Chispas (009) y los bonos por valor de maná (021-023) sin las reliquias retiradas. Personaje
 * garantizado (024) lo cubre test_tienda_niveles_070. Las 17 reliquias rel_* no tienen pruebas todavía. */
/* Pruebas del catálogo de 25 reliquias (relic25_001 … relic25_025) y de las 8 comprobaciones de entrega del documento
 * «ManaRogue · Catálogo de 25 reliquias».  node tests/test_reliquias.cjs */
const assert = require('assert');
const MR = require('./load-rules-fixtures.cjs'), { CARDS: C, RELICS, PACKS, STARTERS, FOES, BOSSES, ACTS, Duel, Run, parseCost } = MR;
let n = 0, failed = 0;
function test(name, fn) { n++; try { fn(); console.log('PASS L-REL ' + name); } catch (e) { failed++; console.log('FAIL L-REL ' + name + '\n     ' + (e.stack || e).toString().split('\n').slice(0, 4).join('\n     ')); } }
const ID = k => 'relic25_' + String(k).padStart(3, '0'), CARD = k => 'relic25_card_' + String(k).padStart(3, '0');
function lab(r0, o) {
  o = o || {};
  const g = new Duel({ seed: o.seed || 31, first: 0, players: [{ name: 'A', deck: o.d0 || Array(30).fill('mtg_island'), relics: r0 || [] }, { name: 'B', deck: o.d1 || Array(30).fill('mtg_mountain'), relics: o.r1 || [] }] });
  if (!o.noKeep) { g.keep(); g.takeFx(); }
  return g;
}
const put = (g, pl, id, o) => { const c = g.enter(pl, g.mk(id), o || {}); c.sick = false; c.tapped = false; g.flush(); return c; };
const give = (g, pl, id) => { const c = g.mk(id); g.P(pl).hand.push(c); return c; };
const lands = (g, pl, id, k) => { for (let j = 0; j < k; j++) put(g, pl, id); };
const granted = (g, pl) => g.P(pl).field.filter(c => c.relicGrant);
const grantedHand = (g, pl) => g.P(pl).hand.filter(c => c.relicGrant);
function pick(g, k) { const q = g.s.pending; assert(q, 'no hay decisión pendiente'); assert(g.choose(k == null ? q.choices.findIndex(c => !c.disabled) : k)); }
const RETIRED = ['r_sol', 'r_putrefaccion', 'r_saltar', 'r_costurero', 'r_escamas', 'r_vigor', 'r_claridad', 'r_semilla', 'r_brasero', 'r_bastion', 'r_mapa', 'r_caliz', 'r_bolsa', 'r_corazon', 'r_doom'];

/* ── 1 · catálogo, ofertas y migración ── */
test('1 · Ningún personaje, rival, jefe ni ruta conserva una reliquia antigua; no hay reliquias asignadas automáticamente', () => {
  for (const [k, s] of Object.entries(STARTERS)) assert(!s.relic, k + ' sin reliquia inicial');
  for (const b of Object.values(BOSSES)) for (const r of b.relics || []) assert(RELICS[r], 'jefe con reliquia válida');
  for (const a of ACTS) for (const r of a.eliteRelics || []) assert(RELICS[r]);
  for (const k of Object.keys(STARTERS)) { const run = Run.create(k, 11); assert.deepEqual(run.relics, [], k); }
});
test('2 · Chispas (vigente): la carta concedida en la mano no se duplica al recargar ni al pasar turnos y un combate nuevo concede otra; nunca entra al mazo ni a la colección', () => {
  const g = lab([ID(9)]); assert.equal(grantedHand(g, 0).length, 1);
  const h = Duel.restore(JSON.parse(JSON.stringify(g.s))); assert.equal(grantedHand(h, 0).length, 1);
  h.endTurn(0); h.endTurn(1); assert.equal(grantedHand(h, 0).length, 1, 'no se repone al pasar turnos');
  const g2 = lab([ID(9)], { seed: 99 }); assert.equal(grantedHand(g2, 0).length, 1, 'nuevo combate: nueva concesión');
  const run = Run.create('pantlaza', 3); Run.useClassicDeck(run); run.relics = [ID(9)]; const deck = Run.deckIds(run).length, col = run.col.length;
  const cfg = Run.duelConfig(run, run.map.nodes[0]); assert(!cfg.players[0].deck.some(id => C[id].relicCard)); assert.equal(Run.deckIds(run).length, deck); assert.equal(run.col.length, col);
  assert(!Run.pool(run).some(x => x.d.relicCard), 'las cartas auxiliares no son coleccionables'); for (const p of Object.values(PACKS)) { const l = MR.packLists(p); assert(!l.common.concat(l.rare).some(id => C[id].relicCard), p.id); }
});
test('4 · Pequeños gigantes, Peso pesado y Fuerza incolora (vigentes): valor de maná 3 frente a 4, fichas, copias y sin efecto al rival', () => {
  const g = lab([ID(22), ID(23)]); const v3 = put(g, 0, 's_capitana'), v4 = put(g, 0, 's_grifo');
  assert.deepEqual(g.stats(v3), { p: 4, t: 4 }, 'MV 3: +2/+2'); assert.deepEqual(g.stats(v4), { p: 6, t: 6 }, 'MV 4: +3/+3');
  const tok = g.enter(0, g.mk('t_soldado'), { token: true }); g.flush(); assert.deepEqual(g.stats(tok), { p: 3, t: 3 }, 'ficha normal: valor 0 → +2/+2');
  const [cp] = g.copyTokens(0, { id: 's_grifo' }, 1); g.flush(); assert(cp.token); assert.deepEqual(g.stats(cp), { p: 6, t: 6 }, 'ficha copia: copia el coste (MV 4) → +3/+3');
  const foe = put(g, 1, 's_capitana'); assert.deepEqual(g.stats(foe), { p: 2, t: 2 }, 'no afecta al rival');
  const w = lab([ID(21)]); const cl = put(w, 0, 'c24_007'); assert.deepEqual(w.stats(cl), { p: C.c24_007.p + 1, t: C.c24_007.t + 1 }, 'incolora +1/+1'); const col = put(w, 0, 's_capitana'); assert.deepEqual(w.stats(col), { p: 2, t: 2 }, 'una criatura de color no recibe el bono incoloro');
});
test('5 · Aura que reanima: vuelve bajo tu control con −1/−0; si el Aura deja el campo se sacrifica; sin objetivo va al cementerio', () => {
  const g = lab([ID(12)]); const grif = g.mk('s_grifo'); g.P(1).grave.push(grif); lands(g, 0, 'mtg_swamp', 2);
  const aura = grantedHand(g, 0)[0]; assert(g.legal(0, C[aura.id], 0, []).includes(grif.uid), 'objetivo: carta de criatura en cualquier cementerio');
  assert(g.play(0, aura.uid, [grif.uid])); g.flush(); const cr = g.P(0).field.find(c => c.uid === grif.uid); assert(cr, 'bajo tu control');
  assert.deepEqual(g.stats(cr), { p: 2, t: 3 }); const au = g.P(0).field.find(c => c.id === CARD(12)); assert.equal(au.attached.uid, cr.uid);
  g.die([au]); g.flush(); assert(!g.find(cr.uid), 'el Aura deja el campo: se sacrifica la criatura'); assert(g.P(1).grave.some(c => c.uid === grif.uid), 'vuelve al cementerio de su propietario');
  const h = lab([]); const lost = h.enter(0, h.mk(CARD(12)), { targets: [123456] }); h.flush(); assert(!h.find(lost.uid), 'objetivo que ya no está: el Aura va al cementerio');
  const k = lab([]); const z = k.mk('s_capitana'); k.P(0).grave.push(z); const a2 = k.enter(0, k.mk(CARD(12)), { targets: [z.uid] }); k.flush(); const zz = k.find(z.uid); k.die([zz]); k.flush(); assert(!k.find(a2.uid), 'si muere la criatura, el Aura se va');
});
test('5 · Ángeles fuimos: las fichas de criatura se crean como Ángeles 4/4 con volar y vigilancia; no cambia las ya existentes ni las del rival', () => {
  const g = lab([]); const pre = g.enter(0, g.mk('t_soldado'), { token: true }); g.flush();
  put(g, 0, CARD(15)); g.resolve({ pl: 0, src: null, ops: [{ k: 'token', id: 't_soldado', n: 2 }], targets: [] }); g.flush();
  const angels = g.creatures(0).filter(c => c.id === 'relic25_angel'); assert.equal(angels.length, 2, 'la misma cantidad');
  for (const a of angels) { assert(a.token); assert.deepEqual(g.stats(a), { p: 4, t: 4 }); assert(g.kw(a, 'flying') && g.kw(a, 'vigilance')); assert.equal(C[a.id].el, 'S'); }
  assert.equal(g.find(pre.uid).id, 't_soldado', 'las fichas existentes no cambian');
  g.resolve({ pl: 1, src: null, ops: [{ k: 'token', id: 't_soldado', n: 1 }], targets: [] }); g.flush(); assert(g.creatures(1).some(c => c.id === 't_soldado'), 'solo tus fichas');
});

/* ── 6 · cargas y biblioteca vacía ── */
test('80 duelos IA contra IA con combinaciones de reliquias en ambos lados terminan sin bloqueo y se pueden guardar', () => {
  const ids = Object.keys(RELICS), st = Object.keys(STARTERS), fk = Object.keys(FOES); let unf = 0;
  for (let i = 0; i < 80; i++) {
    const pickR = k => [...new Set(Array.from({ length: k }, (_, j) => ids[(i * 7 + j * 11 + k) % ids.length]))];
    const s = STARTERS[st[i % st.length]], f = FOES[fk[(i * 3) % fk.length]], d0 = s.deck ? MR.expand(s.deck) : MR.expand(f.tiers[0]);
    const g = new Duel({ seed: 5000 + i * 31, first: i % 2, players: [{ name: 'A', deck: d0, relics: pickR(3 + i % 6), ai: true }, { name: 'B', deck: MR.expand(f.tiers[i % 3]), relics: pickR(i % 4), ai: true }] });
    if (MR.AI.simulate(g, 70) === null) unf++; Duel.restore(JSON.parse(JSON.stringify(g.s)));
  }
  assert(unf <= 2, unf + ' sin terminar');
});

/* ── opción futura: reliquias de personaje ── */
test('Reliquias de personaje: hoy ninguna; la opción sigue disponible (starter: true + relic en el personaje) y nunca sale en la tienda', () => {
  for (const s of Object.values(STARTERS)) assert(!s.relic);
  MR.add.relic('t_personaje_prueba', 'Prueba de personaje', '⭐', 'Solo pruebas.', { starter: true, anthem: { f: {}, p: 1, t: 0 } });
  const ch = STARTERS.pantlaza;
  try {
    ch.relic = 't_personaje_prueba'; assert.deepEqual(MR.validate(), [], 'el validador acepta la reliquia configurada: '+JSON.stringify(MR.validate()));
    const run = Run.create('pantlaza', 4); assert.deepEqual(run.relics, ['t_personaje_prueba'], 'el personaje empieza con ella');
    run.state = 'shop'; run.node = run.map.nodes[0].id; run.map.act = 2; run.relics = [];
    for (let i = 0; i < 200; i++) assert(!Run.genShop(run).relics.some(it => it.id === 't_personaje_prueba'), 'una reliquia de personaje no se vende');
    const g = lab(['t_personaje_prueba']); const c = put(g, 0, 's_capitana'); assert.deepEqual(g.stats(c), { p: 3, t: 2 }, 'funciona en el duelo');
  } finally { delete ch.relic; delete RELICS.t_personaje_prueba; }
  assert.equal(Object.keys(RELICS).length, 25);
});

console.log(JSON.stringify({ relicTests: n, failed }));
if (failed) process.exitCode = 1;
