'use strict';
/**
 * Pruebas Entrega 2 (2.3): Previsión exacta de combate frente a combate real
 * en 12 escenarios fijos (primer golpe, doble golpe, arrollar, toque mortal,
 * indestructible, vínculo vital, bloqueo múltiple, contadores y bonificadores).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const M = require('./load.cjs');
const { CARDS: C, Duel, AI } = M;

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

// Cargar ui-combat-preview.js conectado al motor real
const sandbox = {
  window: null,
  MR: { CARDS: C, Duel, AI, UI: {} },
  performance: { now: () => Date.now() },
  Date, JSON, Object, Array, Map, Set, Math, Number, String, Boolean, Error,
  setTimeout, clearTimeout
};
sandbox.window = sandbox;
const ctx = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ASSETS, 'js/ui-combat-preview.js'), 'utf8'), ctx, { filename: 'js/ui-combat-preview.js' });
const { preview } = sandbox.MR.UI.combatPreview;

const LAND = Object.values(C).find(d => d.type === 'land' && d.name === 'Mountain').id;
const VANILLA = 'mtg_archghoul_of_thraben'; // 3/2

function makeLab() {
  const g = new Duel({
    seed: 20264,
    first: 0,
    players: [{ name: 'A', deck: Array(25).fill(LAND) }, { name: 'B', deck: Array(25).fill(LAND) }]
  });
  g.keep();
  for (let k = 0; k < 20 && g.s.pending; k++) g.autoChoose();
  g.takeFx();
  return g;
}

function putCrea(g, pl, opts) {
  const c = g.enter(pl, g.mk(VANILLA), {});
  c.sick = false;
  c.tapped = false;
  if (opts) {
    if (opts.kw) c.ek = [...(c.ek || []), ...opts.kw];
    if (opts.dp || opts.dt) { c.dp = (c.dp || 0) + (opts.dp || 0); c.dt = (c.dt || 0) + (opts.dt || 0); }
    if (opts.plus1) c.ctr = Object.assign({}, c.ctr, { '+1/+1': opts.plus1 });
  }
  g.flush();
  g.takeFx();
  return c;
}

function runRealCombat(g, attackers, blocks) {
  const before = [g.P(0).life, g.P(1).life];
  const uids = [...g.P(0).field, ...g.P(1).field].map(c => c.uid);
  if (g.s.phase === 'main1') {
    g.beginCombat(0);
    for (let k = 0; k < 6 && g.s.pending; k++) g.autoChoose();
  }
  if (g.s.phase === 'combat' && g.s.step === 'attack') {
    g.declareAttackers(0, attackers);
    for (let k = 0; k < 6 && g.s.pending; k++) g.autoChoose();
  }
  if (g.s.phase === 'combat' && g.s.step === 'block') {
    g.declareBlockers(1, blocks);
    for (let k = 0; k < 6 && g.s.pending; k++) g.autoChoose();
  }
  let guard = 0;
  while (g.s.phase === 'combat' && g.s.winner === null && guard < 12) {
    guard++;
    if (g.s.pending) { g.autoChoose(); continue; }
    if (g.s.step === 'tricks' || g.s.step === 'second') g.combatDamage();
    else break;
  }
  g.takeFx();
  const alive = new Set([...g.P(0).field, ...g.P(1).field].map(c => c.uid));
  const dead = {};
  for (const u of uids) dead[u] = !alive.has(u);
  return {
    dmgToDef: Math.max(0, before[1] - g.P(1).life),
    atkLifeDelta: g.P(0).life - before[0],
    dead
  };
}

function checkScenario(name, setupFn) {
  const g = makeLab();
  const { attackers, blocks } = setupFn(g);

  // Preparar el mismo estado en combat/block para comparar previsión exacta con combate real
  g.beginCombat(0);
  for (let k = 0; k < 6 && g.s.pending; k++) g.autoChoose();
  g.declareAttackers(0, attackers);
  for (let k = 0; k < 6 && g.s.pending; k++) g.autoChoose();

  const snapBefore = JSON.stringify(g.s);
  const prev = preview(g, { attackers, blocks });
  assert.equal(JSON.stringify(g.s), snapBefore, `[${name}] preview() nunca debe mutar g.s`);
  assert.ok(prev && prev.exact && !prev.fallback, `[${name}] preview() debe devolver resultado exacto`);

  const real = runRealCombat(g, attackers, blocks);
  assert.equal(prev.dmg, real.dmgToDef, `[${name}] daño al defensor: prev=${prev.dmg} vs real=${real.dmgToDef}`);
  assert.equal(prev.unblocked.atkLifeDelta, real.atkLifeDelta, `[${name}] delta vida atacante: prev=${prev.unblocked.atkLifeDelta} vs real=${real.atkLifeDelta}`);
  for (const [uid, isDead] of Object.entries(real.dead)) {
    assert.equal(prev.creatures[uid].dies, isDead, `[${name}] muerte criatura ${uid}: prev=${prev.creatures[uid].dies} vs real=${isDead}`);
  }
}

const scenarios = [
  ['1. Atacante sin bloquear', g => {
    const a = putCrea(g, 0);
    return { attackers: [a.uid], blocks: {} };
  }],
  ['2. Intercambio mutuo (ambas mueren)', g => {
    const a = putCrea(g, 0), b = putCrea(g, 1);
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }],
  ['3. Bloqueadora grande sobrevive', g => {
    const a = putCrea(g, 0), b = putCrea(g, 1, { dp: 2, dt: 4 });
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }],
  ['4. Primer golpe mata antes de recibir daño', g => {
    const a = putCrea(g, 0, { kw: ['first'] }), b = putCrea(g, 1);
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }],
  ['5. Doble golpe sin bloquear (doble daño)', g => {
    const a = putCrea(g, 0, { kw: ['double'] });
    return { attackers: [a.uid], blocks: {} };
  }],
  ['6. Doble golpe + arrollar contra bloqueadora pequeña', g => {
    const a = putCrea(g, 0, { kw: ['double', 'trample'], dp: 1, dt: 2 }), b = putCrea(g, 1);
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }],
  ['7. Arrollar pasa exceso al jugador', g => {
    const a = putCrea(g, 0, { kw: ['trample'], dp: 3, dt: 3 }), b = putCrea(g, 1);
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }],
  ['8. Toque mortal 1/1 mata a atacante gigante', g => {
    const a = putCrea(g, 0, { dp: 5, dt: 6 }), b = putCrea(g, 1, { kw: ['deathtouch'], dp: -2, dt: -1 });
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }],
  ['9. Indestructible sobrevive daño letal', g => {
    const a = putCrea(g, 0, { kw: ['indestructible'] }), b = putCrea(g, 1, { dp: 4, dt: 4 });
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }],
  ['10. Vínculo vital gana vidas al atacante', g => {
    const a = putCrea(g, 0, { kw: ['lifelink'] });
    return { attackers: [a.uid], blocks: {} };
  }],
  ['11. Bloqueo múltiple (2 bloqueadoras contra 1 atacante grande)', g => {
    const a = putCrea(g, 0, { dp: 2, dt: 3 }), b1 = putCrea(g, 1), b2 = putCrea(g, 1);
    return { attackers: [a.uid], blocks: { [a.uid]: [b1.uid, b2.uid] } };
  }],
  ['12. Contadores +1/+1 y bonificador temporal (+2/+2)', g => {
    const a = putCrea(g, 0, { plus1: 2, dp: 2, dt: 2, kw: ['trample'] }), b = putCrea(g, 1, { plus1: 1 });
    return { attackers: [a.uid], blocks: { [a.uid]: [b.uid] } };
  }]
];

for (const [name, fn] of scenarios) checkScenario(name, fn);

// Verificar también el modo dual (main1: "si no bloquea" vs "bloqueo probable")
const gDual = makeLab();
const atkDual = putCrea(gDual, 0, { dp: 1, dt: 1 });
putCrea(gDual, 1);
const dualRes = preview(gDual, { attackers: [atkDual.uid] });
assert.ok(dualRes && dualRes.preview && dualRes.unblocked && dualRes.probable, 'En main1 debe calcular ambos escenarios (unblocked y probable)');
assert.ok(dualRes.unblocked.dmg > 0, 'Sin bloquear debe prever daño > 0');

console.log(`✓ test_lectura_e2 OK (${scenarios.length}/${scenarios.length} escenarios de combate exactos + escenario dual main1)`);
