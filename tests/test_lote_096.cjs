/* v0.2.96 — combates adicionales, dados, habilidades visibles y equipos (assets/js/engine-lote-096.js).
 *
 * 1. Fury of the Horde lanzada en la fase principal 2 (tras atacar) da un combate adicional de verdad y otra fase
 *    principal; lanzada en la principal 1: combate → principal adicional → combate adicional → principal 2.
 * 2. Full Throttle en la principal 2 también da sus combates.
 * 3. El estado nuevo sobrevive a guardar y restaurar (JSON).
 * 4. Earth-Cult Elemental anuncia la tirada (evento 'roll') con el mismo número que usa el efecto y el registro.
 * 5. Equipar: la etiqueta ya no repite el coste, se emiten 'ability' y 'attach', y al elegir criatura se prefiere la
 *    que puede atacar este turno.
 * 6. La IA equipa antes de lanzar hechizos si una criatura puede atacar.
 */
'use strict';
const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, AI, CARDS } = MR;

const results = [];
function run(name, fn) {
  try { fn(); results.push([name, true]); }
  catch (e) { results.push([name, false]); console.error('✗ ' + name + '\n  ' + (e && e.stack || e)); }
}

const MT = Object.keys(CARDS).find(id => CARDS[id].name === 'Mountain' && CARDS[id].basic);
const roundTrip = g => Duel.restore(JSON.parse(JSON.stringify(g.s)));

function newDuel(seed = 5) {
  const g = new Duel({ seed, first: 0, players: [{ name: 'A', deck: Array(40).fill(MT) }, { name: 'B', deck: Array(40).fill(MT), ai: true }] });
  if (g.keep) g.keep();
  while (!(g.s.active === 0 && g.s.phase === 'main1')) { if (g.s.pending) g.autoChoose(); else break; }
  assert.equal(g.s.phase, 'main1');
  assert.equal(g.s.active, 0);
  for (let k = 0; k < 8; k++) g.enter(0, g.mk(MT));
  return g;
}
function attackWith(g, uids) {
  assert.ok(g.beginCombat(0), 'se puede empezar el combate');
  g.declareAttackers(0, uids);
  let guard = 0;
  while (g.s.phase === 'combat' && guard++ < 40) {
    if (g.s.pending) g.autoChoose();
    else if (g.s.step === 'block') g.declareBlockers(1, {});
    else g.combatDamage();
  }
}
function cast(g, id) {
  const c = g.mk(id); g.P(0).hand.push(c);
  for (const l of g.P(0).field) if (CARDS[l.id].type === 'land') l.tapped = false;
  assert.ok(g.play(0, c.uid, []), 'se lanza ' + id);
  let guard = 0;
  while (g.s.pending && guard++ < 20) g.autoChoose();
  return c;
}
function readyElf(g) { const e = g.enter(0, g.mk('ct_elf')); e.sick = false; return e; }

run('Fury of the Horde en la principal 2: combate adicional y otra fase principal', () => {
  const g = newDuel();
  const elf = readyElf(g);
  attackWith(g, [elf.uid]);
  assert.equal(g.s.phase, 'main2');
  const life0 = g.P(1).life;
  cast(g, 'c89_fury_of_the_horde');
  assert.equal(elf.tapped, false, 'endereza a los que atacaron');
  assert.equal(g.s.phase, 'main1', 'vuelve a haber una fase principal antes del combate adicional');
  attackWith(g, [elf.uid]);
  assert.equal(g.P(1).life, life0 - CARDS.ct_elf.p, 'el segundo ataque hace daño');
  assert.equal(g.s.phase, 'main2', 'tras el combate adicional llega la fase principal adicional');
  assert.equal(g.beginCombat(0), false, 'no hay un tercer combate');
});

run('Fury of the Horde en la principal 1: combate → principal → combate → principal 2 (y sobrevive a JSON)', () => {
  let g = newDuel(7);
  const elf = readyElf(g), elf2 = readyElf(g);     // en la principal 1 aún no atacó nadie: no endereza a ninguno
  cast(g, 'c89_fury_of_the_horde');
  assert.equal(g.s.phase, 'main1');
  g = roundTrip(g);
  attackWith(g, [elf.uid]);
  assert.equal(g.s.phase, 'main1', 'tras el primer combate hay una fase principal adicional');
  g = roundTrip(g);
  const life0 = g.P(1).life;
  attackWith(g, [elf2.uid]);
  assert.equal(g.P(1).life, life0 - CARDS.ct_elf.p, 'el combate adicional hace daño');
  assert.equal(g.s.phase, 'main2');
  assert.equal(g.beginCombat(0), false);
});

run('Full Throttle en la principal 2 da sus combates adicionales', () => {
  const g = newDuel(9);
  const elf = readyElf(g);
  attackWith(g, [elf.uid]);
  assert.equal(g.s.phase, 'main2');
  cast(g, 'c89_full_throttle');
  assert.equal(g.s.phase, 'main1', 'se puede volver a combatir');
  const life0 = g.P(1).life;
  attackWith(g, [elf.uid]);
  assert.ok(g.P(1).life < life0, 'el combate adicional hace daño');
});

run('Earth-Cult Elemental anuncia la tirada con el mismo número del efecto', () => {
  for (const seed of [3, 11, 21, 40]) {
    const g = newDuel(seed);
    for (let k = 0; k < 4; k++) g.enter(1, g.mk(MT));
    g.takeFx();
    cast(g, 'mox41b_earth_cult_elemental');
    const fx = g.takeFx();
    const roll = fx.find(e => e.t === 'roll');
    assert.ok(roll, 'hay evento de tirada');
    assert.equal(roll.sides, 20);
    const line = g.s.log.find(l => /tira d20 = (\d+)/.test(l));
    assert.ok(line, 'el registro anota la tirada');
    assert.equal(roll.n, +line.match(/tira d20 = (\d+)/)[1], 'mismo número en el anuncio y en el efecto');
    assert.ok(roll.outcome && roll.outcome.length > 5, 'explica el resultado');
    const trig = fx.findIndex(e => e.t === 'trig'), ri = fx.indexOf(roll), first = fx.findIndex(e => e.t === 'die');
    assert.ok(trig >= 0 && trig < ri, 'la tirada va tras el anuncio de la habilidad');
    if (first >= 0) assert.ok(ri < first, 'la tirada va antes de los sacrificios');
    // La partida restaurada sigue igual
    assert.doesNotThrow(() => roundTrip(g));
  }
});

run('Equipar: etiqueta sin coste repetido, eventos visibles y criatura que puede atacar', () => {
  const g = newDuel(13);
  const sp = g.enter(0, g.mk('mox41_well_worn_spatula'));
  const big = g.enter(0, g.mk('c1_065'));            // más valiosa, pero acaba de entrar (no puede atacar)
  const elf = readyElf(g);
  const abs = g.abilities(sp);
  const eq = abs.find(a => a.kind === 'equip' || a.mechEquip);
  assert.ok(eq, 'tiene habilidad de equipar');
  assert.equal(eq.label, 'Equipar', 'el coste se muestra aparte, no en la etiqueta');
  g.takeFx();
  assert.ok(g.activate(0, sp.uid));
  let guard = 0;
  while (g.s.pending && guard++ < 10) g.autoChoose();
  assert.ok(sp.attached, 'queda equipado');
  assert.equal(sp.attached.uid, elf.uid, 'equipa a la criatura que puede atacar este turno, no a ' + CARDS[big.id].name);
  const fx = g.takeFx();
  const ab = fx.find(e => e.t === 'ability'), at = fx.find(e => e.t === 'attach');
  assert.ok(ab && ab.uid === sp.uid && ab.name === 'Equipar', 'evento de habilidad');
  assert.ok(at && at.to === elf.uid && at.toId === 'ct_elf', 'evento de equipar');
  assert.ok(fx.indexOf(ab) < fx.indexOf(at));
});

run('El Gavel conserva su etiqueta especial', () => {
  const id = Object.keys(CARDS).find(k => /gavel/i.test(k) || /Gavel/.test(CARDS[k].name || ''));
  if (!id) return;
  const g = newDuel(15);
  const c = g.enter(0, g.mk(id));
  const labels = g.abilities(c).map(a => a.label);
  assert.ok(!labels.includes('Equipar') || labels.some(l => /quitando/.test(l)), JSON.stringify(labels));
});

run('La IA equipa antes de lanzar una criatura si alguien puede atacar', () => {
  const g = newDuel(17);
  for (const l of g.P(0).field.slice()) if (CARDS[l.id].type === 'land') g.P(0).field.splice(g.P(0).field.indexOf(l), 1);
  for (let k = 0; k < 3; k++) g.enter(0, g.mk(MT));
  const sp = g.enter(0, g.mk('mox41_well_worn_spatula'));
  const elf = readyElf(g);
  g.P(0).hand.length = 0;
  g.P(0).hand.push(g.mk('ct_elf'));
  const a = AI.next(g, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), { type: 'ability', uid: sp.uid }, 'equipa primero');
  AI.apply(g, 0, a);
  let guard = 0;
  while (g.s.pending && guard++ < 10) g.autoChoose();
  assert.equal(sp.attached && sp.attached.uid, elf.uid);
  const b = AI.next(g, 0);
  assert.equal(b && b.type, 'play', 'después lanza la criatura');
});

run('Sin criatura que pueda atacar, la IA no se adelanta a equipar', () => {
  const g = newDuel(19);
  g.enter(0, g.mk('mox41_well_worn_spatula'));
  const e = g.enter(0, g.mk('ct_elf')); e.sick = true;
  g.P(0).hand.length = 0;
  g.P(0).hand.push(g.mk('ct_elf'));
  const a = AI.next(g, 0);
  assert.notEqual(a && a.type, 'ability');
});

const ok = results.filter(r => r[1]).length;
console.log(`test_lote_096: ${ok}/${results.length}`);
if (ok !== results.length) process.exitCode = 1;
