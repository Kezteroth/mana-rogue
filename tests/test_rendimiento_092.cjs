/* v0.2.92 — Fase 0 del plan Rush: caché de consulta del motor y RNG con semilla.
 *
 * 1. Orden de carga: engine-rendimiento-092.js existe y va inmediatamente antes de run.js; ningún script posterior
 *    vuelve a envolver stats/kw/blanked/sources (si lo hiciera, la caché quedaría por debajo y perdería efecto).
 * 2. Equivalencia: duelos IA Rush con semillas fijas dan exactamente el mismo estado final con la caché
 *    activada (MR.QUERY_CACHE = true) y desactivada (false). La caché no deja rastro en this.s.
 * 3. RNG: Tyrant of Discord, Earth-Cult Elemental y Dáin's Company (IA y elección humana) usan el RNG del duelo
 *    (Duel.random, guardado en s.seed) y no Math.random: el mismo estado restaurado da el mismo resultado.
 *
 * En la base v0.2.91 fallan 1 (no existe el módulo) y 3 (Math.random); 2 pasa trivialmente sin el módulo.
 */
'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, Run, FOES, CARDS, AI, expand } = MR;

const results = [];
function run(name, fn) {
  try { fn(); results.push([name, true]); }
  catch (e) { results.push([name, false]); console.error('✗ ' + name + '\n  ' + (e && e.stack || e)); }
}

/* ── 1. Orden de carga ─────────────────────────────────────────────────────────────────── */
run('engine-rendimiento-092.js va justo antes de run.js y es la última envoltura de consultas', () => {
  const files = MR.loadedFiles || [];
  const i = files.indexOf('js/engine-rendimiento-092.js');
  assert.ok(i >= 0, 'engine-rendimiento-092.js debe estar registrado en assets/index.html');
  assert.equal(files[i + 1], 'js/run.js', 'Debe ir inmediatamente antes de run.js');
  assert.ok(i > files.indexOf('js/engine-fx-070.js'), 'Debe ir después de engine-fx-070.js');
  assert.ok(files.slice(0, i).every(f => !/engine-lote-\d+\.js$/.test(f) || files.indexOf(f) < files.indexOf('js/engine-fx-070.js')),
    'Los engine-lote-NNN.js siguen registrándose antes de engine-fx-070.js');
  assert.ok(MR.rendimiento092 && MR.rendimiento092.base, 'El módulo debe exponer MR.rendimiento092');
  const P = Duel.prototype;
  for (const k of ['stats', 'kw', 'blanked', 'sources']) {
    assert.notEqual(P[k], MR.rendimiento092.base[k], k + ' debe estar envuelto por la caché');
  }
  // Ningún script cargado después redefine las consultas (lo comprobamos en el código fuente).
  const fs = require('node:fs'), path = require('node:path');
  const assets = path.join(path.dirname(require.resolve(process.env.MR_AUDIT_LOADER || './load.cjs')), '../assets');
  const html = fs.readFileSync(path.join(assets, 'index.html'), 'utf8');
  const all = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const after = all.slice(all.indexOf('js/engine-rendimiento-092.js') + 1);
  for (const f of after) {
    const src = fs.readFileSync(path.join(assets, f), 'utf8');
    assert.ok(!/\b(P|prototype)\.(stats|kw|blanked|sources)\s*=(?!=)/.test(src), f + ' no debe redefinir stats/kw/blanked/sources');
  }
});

/* ── 2. Equivalencia de la caché en duelos Rush ────────────────────────────────────────── */
const foeIds = Object.keys(FOES || {});
function rushSide(id, tier) {
  const f = FOES[id];
  const r = Run.rushEnemyDecks({ seed: 7 }, {
    id, tier, el: f.el, pack: f.pack,
    deck: expand(f.tiers[tier]).filter(x => CARDS[x]),
    rushLandDeck: f.rushLandDecks && f.rushLandDecks[tier] ? expand(f.rushLandDecks[tier]) : null
  });
  return { deck: r.deck, landDeck: r.landDeck };
}
function stateHash(g, err) {
  const st = JSON.parse(JSON.stringify(g.s));
  return crypto.createHash('md5').update(JSON.stringify([g.s.winner, g.s.turn, err, st])).digest('hex');
}
function rushDuel(seed, maxTurns) {
  const a = foeIds[seed % foeIds.length], b = foeIds[(seed * 7 + 3) % foeIds.length], t = seed % 3;
  const g = new Duel({
    seed, first: seed % 2, rush: true,
    players: [Object.assign(rushSide(a, t), { name: a, ai: true }), Object.assign(rushSide(b, t), { name: b, ai: true })]
  });
  let err = null;
  try { AI.simulate(g, maxTurns); } catch (e) { err = String(e && e.message); }
  return { g, err };
}

run('Duelos IA Rush: mismo estado final con y sin caché de consulta', () => {
  assert.ok(foeIds.length > 3 && Run.rushEnemyDecks, 'Faltan rivales o Run.rushEnemyDecks');
  const prev = MR.QUERY_CACHE;
  const seeds = [3, 8, 13, 21, 34, 55];
  try {
    for (const seed of seeds) {
      MR.QUERY_CACHE = true;
      const on = rushDuel(seed, 24);
      assert.ok(!('_qc092' in on.g.s), 'La caché no debe escribirse en el estado guardable');
      assert.ok(!on.g._qc092, 'La caché debe cerrarse al terminar cada consulta');
      MR.QUERY_CACHE = false;
      const off = rushDuel(seed, 24);
      assert.equal(stateHash(on.g, on.err), stateHash(off.g, off.err), 'Semilla ' + seed + ': el estado difiere con la caché');
    }
  } finally { MR.QUERY_CACHE = prev; }
});

run('La caché sobrevive a guardar y restaurar a mitad de duelo', () => {
  const { g } = rushDuel(5, 6);
  const g2 = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  for (const c of g2.P(0).field.concat(g2.P(1).field)) {
    const a = g2.stats(c), k = g2.kw(c, 'flying');
    assert.deepEqual(g2.stats(c), a);
    assert.equal(g2.kw(c, 'flying'), k);
  }
  assert.ok(!g2._qc092);
});

/* ── 3. RNG del duelo en lugar de Math.random ──────────────────────────────────────────── */
let uid = 92000;
const mk = (id, owner) => ({ uid: uid++, id, owner });
function baseDuel(seed, p0Lib) {
  const g = new Duel({ seed, players: [{ name: 'A', deck: Array(40).fill('mtg_plains') }, { name: 'B', deck: Array(40).fill('mtg_swamp') }] });
  g.keep();
  g.P(0).ai = false; g.P(1).ai = false;
  if (p0Lib) g.P(0).lib = p0Lib.concat(Array(30).fill('mtg_plains')).map(id => mk(id, 0));
  Object.assign(g.s, { turn: 3, active: 0, prio: 0, phase: 'main1', pending: null, resume: null });
  g.q.length = 0;
  return g;
}
function fill(g, pl, ids) {
  for (const id of ids) { const c = g.enter(pl, mk(id, pl), { b2noTriggers: true }); c.sick = false; c.tapped = false; }
  g.q.length = 0;
}
function drain(g) {
  for (let i = 0; i < 40; i++) {
    g.flush();
    if (!g.s.pending) return;
    if (g.s.pending.type === 'pick') { g.choose(g.s.pending.ok.findIndex(Boolean)); continue; }
    const k = g.s.pending.choices.findIndex(c => !c.disabled);
    g.choose(k);
  }
}
/* Ejecuta fn sobre dos copias restauradas del mismo estado con Math.random bloqueado. */
function twice(g, fn) {
  const snap = JSON.stringify(g.s);
  const real = Math.random;
  let calls = 0;
  Math.random = () => { calls++; return real(); };
  const out = [];
  try {
    for (let i = 0; i < 2; i++) {
      const h = Duel.restore(JSON.parse(snap));
      h.P(0).ai = g.P(0).ai; h.P(1).ai = g.P(1).ai;
      fn(h);
      out.push(h);
    }
  } finally { Math.random = real; }
  return { a: out[0], b: out[1], calls };
}
const zones = g => JSON.stringify([0, 1].map(i => ['field', 'hand', 'grave', 'lib'].map(z => g.P(i)[z].map(c => c.id + '#' + c.uid))));

run('Tyrant of Discord sacrifica al azar con el RNG del duelo', () => {
  const g = baseDuel(41);
  fill(g, 1, ['b2_verde_06', 'b2_verde_06', 'mtg_swamp', 'b2_verde_06', 'mtg_swamp', 'b2_verde_06']);
  const r = twice(g, h => { h.op({ k: 'mech', a: 'mox41TyrantDiscord' }, { pl: 0 }); drain(h); });
  assert.equal(r.calls, 0, 'No debe usar Math.random');
  assert.equal(zones(r.a), zones(r.b), 'Mismo estado restaurado ⇒ mismos sacrificios');
  assert.ok(r.a.P(1).grave.length >= 1);
});

run('Earth-Cult Elemental tira el d20 con el RNG del duelo', () => {
  const g = baseDuel(43);
  fill(g, 0, ['b2_verde_06', 'mtg_plains']);
  fill(g, 1, ['b2_verde_06', 'b2_verde_06', 'mtg_swamp']);
  const r = twice(g, h => { h.op({ k: 'mech', a: 'mox41EarthCult' }, { pl: 0 }); drain(h); });
  assert.equal(r.calls, 0, 'No debe usar Math.random');
  assert.equal(zones(r.a), zones(r.b));
  const roll = s => (s.log.find(l => /d20 = \d+/.test(l)) || '').match(/d20 = (\d+)/);
  assert.ok(roll(r.a.s), 'Debe registrar la tirada');
  assert.equal(roll(r.a.s)[1], roll(r.b.s)[1], 'Misma tirada');
});

run("Dáin's Company (IA) baraja el resto al fondo con el RNG del duelo", () => {
  const g = baseDuel(47, ['mtg_mountain', 'b1_fdn_189', 'mtg_island', 'mtg_forest']);
  g.P(0).ai = true;
  const r = twice(g, h => { h.op({ k: 'mech', a: 'l81DainCompanyEtb' }, { pl: 0 }); drain(h); });
  assert.equal(r.calls, 0, 'No debe usar Math.random');
  assert.equal(zones(r.a), zones(r.b));
  assert.ok(r.a.P(0).hand.some(c => c.id === 'b1_fdn_189'), 'La IA se queda el Enano');
});

run("Dáin's Company (elección humana) baraja el resto al fondo con el RNG del duelo", () => {
  const g = baseDuel(53, ['mtg_mountain', 'b1_fdn_189', 'mtg_island', 'mtg_forest']);
  g.op({ k: 'mech', a: 'l81DainCompanyEtb' }, { pl: 0 });
  assert.ok(g.s.pending, 'Debe preguntar qué carta tomar');
  const r = twice(g, h => {
    const k = h.s.pending.choices.findIndex(c => /Dwarf|Enano|Brawl|b1_fdn_189/i.test(c.label + ' ' + (c.id || '')));
    h.choose(k >= 0 ? k : 0);
    drain(h);
  });
  assert.equal(r.calls, 0, 'No debe usar Math.random');
  assert.equal(zones(r.a), zones(r.b));
});

/* Al pasar Delina al RNG del duelo apareció un fallo latente: con d20 de 1–14 la elección devolvía false y no
 * continuaba el combate. Se fuerza la tirada (random y rng, para que la prueba corra también en la base). */
function delinaRoll(value) {
  const g = new Duel({ seed: 10, players: [{ name: 'A', deck: Array(40).fill('mtg_mountain') }, { name: 'B', deck: Array(40).fill('mtg_island') }] });
  g.keep();
  g.s.active = 0; g.s.phase = 'main1'; g.s.turn = 2; g.P(0).hand = []; g.P(1).hand = [];
  const delina = g.enter(0, g.mk('c89_delina_wild_mage'), {}); g.flush();
  const leg = g.enter(0, g.mk('c89_galazeth_prismari'), {}); g.flush();
  delina.sick = false;
  g.random = g.rng = () => value;
  assert.equal(g.declareAttackers(0, [delina.uid]), true);
  const ix = g.s.pending.choices.findIndex(c => c.value === leg.uid);
  return { g, ok: g.choose(ix), leg };
}
run('Delina, Wild Mage: con d20 de 1–14 la elección se resuelve y el combate continúa', () => {
  const { g, ok } = delinaRoll(0);            // d20 = 1
  assert.equal(ok, true, 'choose() debe aceptar la elección');
  assert.ok(!g.s.pending, 'Sin nueva pregunta con 1–14');
  assert.equal(g.creatures(0).filter(c => c.token && c.id === 'c89_galazeth_prismari').length, 1, 'Crea una copia');
  assert.ok(g.s.log.some(l => /d20: 1\./.test(l)));
});
run('Delina, Wild Mage: con d20 de 15–20 ofrece volver a tirar y "Detenerse" cierra la elección', () => {
  const { g, ok } = delinaRoll(0.99);         // d20 = 20
  assert.equal(ok, true);
  assert.equal(g.s.pending && g.s.pending.action && g.s.pending.action.kind, 'l89_delina_reroll');
  const stop = g.s.pending.choices.findIndex(c => c.value === false);
  assert.equal(g.choose(stop), true, '"Detenerse aquí" debe aceptarse');
  assert.ok(!g.s.pending);
});

const ok = results.filter(r => r[1]).length;
console.log('test_rendimiento_092: ' + ok + '/' + results.length + ' OK');
if (ok !== results.length) { process.exitCode = 1; if (require.main !== module) throw new Error('test_rendimiento_092 falló'); }
