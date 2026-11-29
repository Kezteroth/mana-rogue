const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { CARDS, Duel, parseCost } = MR;
const checked = new Set(), failures = [];
const lands = { S: 'mtg_plains', M: 'mtg_island', N: 'mtg_swamp', F: 'mtg_mountain', V: 'mtg_forest' };
const ELF = 'col_fdn_227', GOBLIN = 'mox41b_c19_goblin_warchief';
const ROCK = 'c35_chromatic_lantern', BOLT = 'mox41_c11_lightning_bolt';

function check(id, test) {
  assert(CARDS[id] && !checked.has(id), id);
  checked.add(id);
  try { test(id); }
  catch (e) { failures.push(id); console.error(id + ': ' + (process.env.MR_AUDIT_LOADER ? e.message.split('\n')[0] : e.stack)); }
}
function duel() {
  const g = new Duel({ seed: 49, players: [{ name: 'A', deck: Array(40).fill(lands.N) },
    { name: 'B', deck: Array(40).fill(lands.M) }] });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  g.P(0).hand = [];
  g.P(1).hand = [];
  g.takeFx();
  return g;
}
function field(g, id, pl = 0, extras = {}) { return g.enter(pl, { ...g.mk(id), ...extras }, {}); }
function prepare(g, id) {
  const cost = parseCost(CARDS[id].cost);
  for (const color of cost.c) field(g, lands[color]);
  for (let n = 0; n < cost.g; n++) field(g, lands.N);
}
function hand(g, id, pl = 0) {
  const c = g.mk(id);
  g.P(pl).hand.push(c);
  return c;
}
function cast(g, id, targets = []) {
  const c = hand(g, id);
  assert(g.play(0, c.uid, targets), 'El lanzamiento debe comenzar');
  return c;
}
function choose(g, kind, value) {
  const p = g.s.pending;
  assert.equal(p?.action.kind, kind);
  const i = p.choices.findIndex(o => o.value === value);
  assert(i >= 0 && !p.choices[i].disabled, 'Falta la opción ' + value);
  assert(g.chooseExtra(i));
}
function resume(g) { return Duel.restore(JSON.parse(JSON.stringify(g.s))); }
function library(g, ids) {
  const cards = ids.map(id => g.mk(id));
  g.P(0).lib = cards.slice();
  return cards;
}
const contains = (zone, card) => zone.some(c => c.uid === card.uid);
const cost = (g = 0, c = []) => ({ g, c });
const legal = (g, id) => g.legal(0, CARDS[id], 0, []);
function manaOptions(g, c, colors) {
  assert.deepEqual(g.floatLandColors(0, c.uid).sort(), [...colors].sort());
}

for (const [id, colors] of [
  ['c1_084', 'CMN'], ['c1_085', 'CNF'], ['c24_045', 'CMF'],
  ['c7_045', 'CFS'], ['c7_047', 'CSM']
]) check(id, name => {
  for (const symbol of colors) {
    const g = duel(), c = field(g, name);
    assert(g.pay(0, cost(0, [symbol])));
    assert.equal(g.P(0).life, symbol === 'C' ? 20 : 19);
    assert(c.tapped);
    assert.equal(g.payment(0, cost(1)), null);
    const damage = g.takeFx().filter(e => e.t === 'life' && e.n === -1 && e.pl === 0);
    assert.equal(damage.length, symbol === 'C' ? 0 : 1);
  }
  const g = duel(), c = field(g, name), colored = colors[1];
  assert(g.pay(0, cost(1)));
  assert.equal(g.P(0).life, 20);
  c.tapped = false;
  manaOptions(g, c, colors);
  assert(!g.floatLand(0, c.uid, 'V') && !c.tapped);
  assert(g.floatLand(0, c.uid, colored));
  assert.equal(g.P(0).manaPool[colored], 1);
  assert.equal(g.P(0).life, 19);
  assert(c.tapped && !g.floatLand(0, c.uid, 'C'));
});

for (const [id, color] of [['c24_042', 'M'], ['c24_062', 'F'], ['mox41_charcoal_diamond', 'N']]) check(id, name => {
  const g = duel();
  prepare(g, name);
  const card = cast(g, name), c = g.find(card.uid);
  assert(c.tapped && g.payment(0, cost(0, [color])) === null);
  g.startTurn(1);
  g.startTurn(0);
  assert(!c.tapped);
  manaOptions(g, c, color);
  assert(g.floatLand(0, c.uid, color) && c.tapped);
  assert.equal(g.P(0).manaPool[color], 1);
});

for (const [id, n] of [['c24_049', 2], ['c24_050', 3]]) check(id, name => {
  const g = duel(), source = field(g, name);
  assert(g.pay(0, cost(0, ['C'])));
  assert.equal(g.P(0).manaPool.C, n - 1);
  assert(source.tapped);
  assert.equal(g.payment(0, cost(0, ['V'])), null);
  g.clearMana();
  source.tapped = false;
  manaOptions(g, source, 'C');
  assert(g.floatLand(0, source.uid, 'C'));
  assert.equal(g.P(0).manaPool.C, n);
});

check('c24_003', id => {
  const g = duel();
  for (let n = 0; n < 3; n++) field(g, lands.N);
  const helpers = [g.createTokens(0, 'bt_food', 1)[0], g.createTokens(0, 'bt_food', 1)[0]];
  const spell = cast(g, id);
  const source = g.find(spell.uid);
  assert(source?.tapped && helpers.every(c => c.tapped));
  g.startTurn(1);
  g.startTurn(0);
  manaOptions(g, source, 'C');
  assert(g.floatLand(0, source.uid, 'C'));
  assert.equal(g.P(0).manaPool.C, 3);
});

check('c24_004', id => {
  const g = duel(), c = field(g, id);
  assert(g.pay(0, cost(1)) && c.tapped);
  assert.equal(g.P(0).manaPool.C, 2);
  g.startTurn(1);
  g.startTurn(0);
  assert(c.tapped, 'El turno normal no lo endereza');
  const k = g.abilities(c).findIndex(a => /enderezar/.test(a.label));
  assert(k >= 0);
  assert(!g.abilityOK(c, g.abilities(c)[k], k));
  for (let i = 0; i < 3; i++) field(g, lands.N);
  assert(g.useAbility(0, { uid: c.uid, instance: c.instance }, k));
  g.flush();
  assert(!c.tapped);
  manaOptions(g, c, 'C');
  assert(g.floatLand(0, c.uid, 'C') && c.tapped);
  assert.equal(g.P(0).manaPool.C, 3);
});

check('c24_051', id => {
  for (const x of [0, 2]) {
    const g = duel();
    for (let i = 0; i < 6; i++) field(g, lands.N);
    const spell = cast(g, id);
    const opts = g.s.pending.choices.map(c => c.value);
    assert.deepEqual(opts, [0, 1, 2]);
    choose(g, 'mech', x);
    const c = g.find(spell.uid);
    assert.equal(c.avCounters?.charge || 0, x);
    if (x) assert.equal(g.payment(0, cost(0, ['M', 'F'])), null);
    manaOptions(g, c, x ? 'SMNFV' : '');
    assert(!g.floatLand(0, c.uid, 'C'));
    assert.equal(g.floatLand(0, c.uid, 'F'), !!x);
    assert.equal(g.P(0).manaPool.F || 0, x);
  }
});

check('c24_061', id => {
  for (const kicks of [0, 2]) {
    const g = duel();
    for (let i = 0; i < 4; i++) field(g, lands.N);
    const spell = cast(g, id);
    assert.equal(g.s.pending.action.m, 'multikicker24');
    assert.deepEqual(g.s.pending.choices.map(o => o.value), [0, 1, 2]);
    choose(g, 'mech', kicks);
    const c = g.find(spell.uid);
    assert.equal(c.avCounters?.charge || 0, kicks);
    assert.equal(g.lands(0).filter(l => l.tapped).length, kicks * 2);
    manaOptions(g, c, kicks ? 'C' : '');
    assert.equal(g.floatLand(0, c.uid, 'C'), !!kicks);
    assert.equal(g.P(0).manaPool.C || 0, kicks);
  }
});

for (const id of ['c7_012', ROCK]) check(id, name => {
  const g = duel(), own = field(g, 'dl_pain_mn'), opposing = field(g, lands.N, 1);
  manaOptions(g, own, 'CMN');
  assert(g.pay(0, cost(0, ['M'])));
  assert.equal(g.P(0).life, 19);
  own.tapped = false;
  const lantern = field(g, name);
  manaOptions(g, own, 'CSMNFV');
  assert.deepEqual(g.floatLandColors(1, opposing.uid), ['N']);
  manaOptions(g, lantern, 'SMNFV');
  assert(g.floatLand(0, lantern.uid, 'S'));
  assert(g.pay(0, cost(0, ['N'])), 'Se puede usar el maná de la linterna para evitar el daño');
  assert.equal(g.P(0).life, 19);
  own.tapped = false;
  assert(g.floatLand(0, own.uid, 'V'));
  assert.equal(g.P(0).manaPool.V, 1);
  assert.equal(g.P(0).life, 19);
});

check('c24_101', id => {
  for (const choice of ['artifact', 'two', 'noArtifact']) {
    let g = duel();
    const [first, second, third] = library(g, [choice === 'noArtifact' ? ELF : ROCK, BOLT, GOBLIN, lands.N]);
    prepare(g, id);
    cast(g, id);
    if (choice !== 'noArtifact') choose(g, 'revisionThirstMode', choice);
    if (choice === 'artifact') {
      assert.deepEqual(g.s.pending.choices.map(c => c.value), [first.uid]);
      choose(g, 'revisionThirstArtifact', first.uid);
    } else {
      choose(g, 'col_discard', first.uid);
      g = resume(g);
      choose(g, 'col_discard', second.uid);
    }
    assert(contains(g.P(0).grave, first));
    assert.equal(contains(g.P(0).grave, second), choice !== 'artifact');
    assert(contains(g.P(0).hand, third));
  }
});

check('mox41_c14_brainstorm', id => {
  let g = duel();
  const before = hand(g, ELF), [a, b, c, d] = library(g, [ROCK, BOLT, GOBLIN, lands.N]);
  prepare(g, id);
  cast(g, id);
  assert.deepEqual(g.s.pending.choices.map(o => o.value), [before.uid, a.uid, b.uid, c.uid]);
  choose(g, 'revisionBrainstorm', before.uid);
  g = resume(g);
  assert(!g.s.pending.choices.some(o => o.value === before.uid));
  choose(g, 'revisionBrainstorm', b.uid);
  assert.deepEqual(g.P(0).lib.map(x => x.uid), [before.uid, b.uid, d.uid]);
  assert.deepEqual(g.P(0).hand.map(x => x.uid), [a.uid, c.uid]);
});

check('mox41_c14_frantic_search', id => {
  for (const count of [0, 3]) {
    let g = duel();
    const [c, d] = library(g, [ROCK, BOLT, lands.N]);
    const blue = field(g, lands.M), black = field(g, lands.N), forest = field(g, lands.V), enemy = field(g, lands.S, 1);
    const artifact = field(g, 'c24_004', 1);
    enemy.tapped = true;
    artifact.tapped = true;
    cast(g, id);
    assert(g.lands(0).every(l => l.tapped), 'El maná se paga antes de descartar');
    choose(g, 'col_discard', c.uid);
    assert(g.lands(0).every(l => l.tapped));
    choose(g, 'col_discard', d.uid);
    assert(!g.s.pending.choices.some(o => o.value === artifact.uid));
    if (count) {
      choose(g, 'revisionUntapLands', blue.uid);
      g = resume(g);
      choose(g, 'revisionUntapLands', enemy.uid);
      choose(g, 'revisionUntapLands', forest.uid);
    } else choose(g, 'revisionUntapLands', null);
    assert.equal(g.find(blue.uid).tapped, !count);
    assert.equal(g.find(enemy.uid).tapped, !count);
    assert.equal(g.find(forest.uid).tapped, !count);
    assert(g.find(black.uid).tapped && g.find(artifact.uid).tapped);
  }
});

check('mox41_sleight_of_hand', id => {
  for (const n of [0, 1, 3]) {
    let g = duel();
    const [a, b, c] = library(g, [ROCK, BOLT, ELF].slice(0, n));
    prepare(g, id);
    cast(g, id);
    if (n === 3) {
      g = resume(g);
      choose(g, 'c35_mox41_sleight', 1);
      assert.deepEqual(g.P(0).lib.map(x => x.uid), [c.uid, a.uid]);
    } else assert.equal(g.s.winner, null);
    assert.deepEqual(g.P(0).hand.map(x => x.uid), n === 3 ? [b.uid] : n ? [a.uid] : []);
  }
});

check('mox41_rapid_hybridization', id => {
  for (const indestructible of [true, false]) {
    const g = duel(), victim = field(g, ELF, 1, { owner: 0 });
    const own = field(g, GOBLIN), rock = field(g, ROCK, 1);
    victim.regenShield = g.s.turn;
    if (indestructible) victim.tkw.push('indestructible');
    prepare(g, id);
    assert.deepEqual(legal(g, id), [victim.uid, own.uid]);
    assert(!legal(g, id).includes(rock.uid));
    cast(g, id, [victim.uid]);
    assert.equal(!!g.find(victim.uid), indestructible);
    const token = g.P(1).field.find(c => c.token);
    assert(g.hasType(token, 'Rana') && g.hasType(token, 'Lagarto'));
    assert.deepEqual(g.stats(token), { p: 3, t: 3 });
    assert.equal(CARDS[token.id].el, 'V');
    assert(!g.P(0).field.some(c => c.token));
  }
});

check('mox41_resculpt', id => {
  for (const creature of [true, false]) {
    const g = duel(), target = field(g, creature ? 'mox41b_night_incarnate' : ROCK, 1, { owner: 0 });
    const own = field(g, ELF), land = field(g, lands.N, 1);
    prepare(g, id);
    assert(legal(g, id).includes(target.uid) && legal(g, id).includes(own.uid));
    assert(!legal(g, id).includes(land.uid) && !legal(g, id).includes('P1'));
    cast(g, id, [target.uid]);
    assert(!g.find(target.uid) && contains(g.P(0).exile, target));
    assert.equal(!!g.find(own.uid), !creature);
    const token = g.P(1).field.find(c => c.token);
    assert(g.hasType(token, 'Elemental'));
    assert.equal(CARDS[token.id].el, 'MF');
    assert.deepEqual([CARDS[token.id].p, CARDS[token.id].t], [4, 4]);
  }
});

check('mox41_compelling_deterrence', id => {
  for (const withZombie of [false, true]) {
    const g = duel(), target = field(g, ROCK, 1, { owner: 0 }), land = field(g, lands.N, 1);
    const payment = hand(g, ELF), rival = hand(g, GOBLIN, 1);
    if (withZombie) g.createTokens(0, 'bt_zombie', 1);
    prepare(g, id);
    assert(legal(g, id).includes(target.uid) && !legal(g, id).includes(land.uid));
    cast(g, id, [target.uid]);
    assert(contains(g.P(0).hand, target));
    if (withZombie) {
      assert.equal(g.s.pending?.pl, 0);
      choose(g, 'col_discard', payment.uid);
      assert(contains(g.P(0).grave, payment));
    } else assert.equal(g.s.pending, null);
    assert(contains(g.P(1).hand, rival));
  }
});

check('mox41b_aetherize', id => {
  const g = duel(), stolen = field(g, ELF, 1, { owner: 0 }), idle = field(g, GOBLIN, 1);
  const token = g.createTokens(1, 'ct_goblin', 1)[0];
  prepare(g, id);
  g.s.active = 1;
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  g.s.attackers = [stolen.uid, token.uid];
  cast(g, id);
  assert(!g.find(stolen.uid) && !g.find(token.uid) && g.find(idle.uid));
  assert(contains(g.P(0).hand, stolen) && !contains(g.P(1).hand, token));
  assert.deepEqual(g.s.attackers, []);
});

check('mox41b_giant_growth', id => {
  for (const pl of [0, 1]) {
    const g = duel(), creature = field(g, ELF, pl), rock = field(g, ROCK, 1);
    prepare(g, id);
    assert(legal(g, id).includes(creature.uid) && !legal(g, id).includes(rock.uid) && !legal(g, id).includes('P0'));
    cast(g, id, [creature.uid]);
    assert.deepEqual(g.stats(creature), { p: 4, t: 4 });
    g.cleanup(0);
    assert.deepEqual(g.stats(creature), { p: 1, t: 1 });
  }
});

assert.equal(checked.size, 25);
if (failures.length) throw new Error(failures.length + '/25 IDs con fallos: ' + failures.join(', '));
console.log('OK v0.2.49: 25 IDs revisados con maná, descartes, objetivos y cambios de zona.');
