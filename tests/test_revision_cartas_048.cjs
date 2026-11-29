const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { CARDS, Duel, parseCost } = MR;
const checked = new Set(), failures = [];
const lands = { S: 'mtg_plains', M: 'mtg_island', N: 'mtg_swamp', F: 'mtg_mountain', V: 'mtg_forest' };
const ELF = 'col_fdn_227', GOBLIN = 'mox41b_c19_goblin_warchief';
const ROCK = 'c35_chromatic_lantern', BOLT = 'mox41_c11_lightning_bolt';
const DUAL = 'dl_shk_fv', GATE = 'dl_c_fv';

function check(id, test) {
  assert(CARDS[id], id);
  assert(!checked.has(id), id);
  checked.add(id);
  try { test(id); }
  catch (e) { failures.push(id); console.error(id + ': ' + (process.env.MR_AUDIT_LOADER ? e.message.split('\n')[0] : e.stack)); }
}
function duel() {
  const g = new Duel({ seed: 48, players: [{ name: 'A', deck: Array(40).fill(lands.N) },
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
function library(g, ids, pl = 0) {
  const cards = ids.map(id => g.mk(id));
  g.P(pl).lib = cards.slice();
  return cards;
}
const contains = (zone, card) => zone.some(c => c.uid === card.uid);
const legal = (g, id) => g.legal(0, CARDS[id], 0, []);

for (const [id, subtype] of [
  ['mox41_c8_beast_within', 'Bestia'], ['mox41_c15_beast_within', 'Bestia'],
  ['mox41b_c17_beast_within', 'Bestia'], ['mox41_generous_gift', 'Elefante']
]) check(id, name => {
  for (const [pl, protectedCard] of [[0, false], [1, true]]) {
    const g = duel(), target = field(g, lands.S, pl, { owner: 1 - pl }), other = field(g, ROCK, 1);
    prepare(g, name);
    if (protectedCard) target.tkw.push('indestructible');
    assert(legal(g, name).includes(target.uid));
    assert(legal(g, name).includes(other.uid) && !legal(g, name).includes('P1'));
    cast(g, name, [target.uid]);
    assert.equal(!!g.find(target.uid), protectedCard);
    assert.equal(contains(g.P(1 - pl).grave, target), !protectedCard);
    const token = g.P(pl).field.find(c => c.token);
    assert(token && g.hasType(token, subtype));
    assert.equal(CARDS[token.id].el, 'V');
    assert.deepEqual(g.stats(token), { p: 3, t: 3 });
    assert.equal(g.kw(token, 'trample'), false);
    assert(!g.P(1 - pl).field.some(c => c.token));
  }
});

for (const id of ['mox41_c9_path_to_exile', 'mox41b_c18_path_to_exile']) check(id, name => {
  for (const search of [true, false, null]) {
    let g = duel();
    const target = field(g, 'mox41b_night_incarnate', 1, { owner: 0 }), fragile = field(g, ELF);
    const [basic, dual] = library(g, [lands.M, DUAL], 1);
    prepare(g, name);
    const own = field(g, GOBLIN);
    assert(legal(g, name).includes(own.uid) && !legal(g, name).includes('P1'));
    cast(g, name, [target.uid]);
    assert(!g.find(target.uid) && contains(g.P(0).exile, target));
    assert.equal(g.s.pending?.pl, 1);
    g = resume(g);
    const rng = g.s.rng;
    choose(g, 'revisionPathSearch', search ? true : search === null ? true : null);
    if (search !== false) {
      assert(!g.s.pending.choices.some(o => o.value === dual.uid));
      choose(g, 'revisionLandPick', search ? basic.uid : null);
    } else assert.equal(g.s.rng, rng);
    assert.equal(g.find(basic.uid)?.tapped, search === true ? true : undefined);
    assert(!g.find(fragile.uid), 'El exilio dispara la salida del campo');
  }
});

check('mox41_c10_feed_the_swarm', id => {
  const enchantment = Object.values(CARDS).find(c => c.name === 'Necroduality').id;
  for (const candidate of [enchantment, GOBLIN]) {
    const g = duel(), own = field(g, ELF), target = field(g, candidate, 1), other = field(g, ROCK, 1);
    target.tkw.push('indestructible');
    prepare(g, id);
    assert.deepEqual(legal(g, id), [target.uid]);
    assert(!legal(g, id).includes(own.uid) && !legal(g, id).includes(other.uid));
    cast(g, id, [target.uid]);
    assert(g.find(target.uid));
    assert.equal(g.P(0).life, 20 - parseCost(CARDS[candidate].cost).mv);
    assert.equal(g.P(1).life, 20);
  }
});

check('mox41_c14_ponder', id => {
  for (const shuffle of [true, false]) {
    let g = duel();
    const [a, b, c, d] = library(g, [BOLT, ELF, GOBLIN, ROCK]);
    prepare(g, id);
    cast(g, id);
    assert.equal(g.P(0).hand.length, 0);
    assert.deepEqual(g.s.pending.choices.map(o => o.value), [a.uid, b.uid, c.uid]);
    choose(g, 'revisionPonderOrder', c.uid);
    g = resume(g);
    choose(g, 'revisionPonderOrder', a.uid);
    choose(g, 'revisionPonderOrder', b.uid);
    assert.deepEqual(g.P(0).lib.map(x => x.uid), [c.uid, a.uid, b.uid, d.uid]);
    let seen = null;
    const randomize = g.shuffle;
    g.shuffle = function (zone) { seen = zone.map(x => x.uid); return randomize.call(this, zone); };
    choose(g, 'revisionPonderShuffle', shuffle);
    assert.deepEqual(seen, shuffle ? [c.uid, a.uid, b.uid, d.uid] : null);
    if (!shuffle) assert.equal(g.P(0).hand[0].uid, c.uid);
    assert.equal(g.P(0).hand.length, 1);
    assert.equal(g.P(0).lib.length, 3);
  }
});

check('mox41_c14_faithless_looting', id => {
  const g = duel(), [a, b, c, d] = library(g, [BOLT, ELF, GOBLIN, ROCK, lands.N]);
  prepare(g, id);
  const spell = cast(g, id);
  choose(g, 'col_discard', b.uid);
  choose(g, 'col_discard', a.uid);
  assert(contains(g.P(0).grave, spell));
  field(g, lands.F);
  field(g, lands.N);
  assert(!g.canCastGrave(0, spell.uid));
  field(g, lands.N);
  assert(g.canCastGrave(0, spell.uid) && g.castGrave(0, spell.uid));
  choose(g, 'col_discard', d.uid);
  choose(g, 'col_discard', c.uid);
  assert(contains(g.P(0).exile, spell) && !contains(g.P(0).grave, spell));
  assert.deepEqual(g.P(0).hand, []);
});

for (const [id, expect, banned, tapped] of [
  ['mox41b_farseek', [lands.S, lands.M, lands.N, lands.F, DUAL], [lands.V, GATE], true],
  ['mox41b_c21_nature_s_lore', [lands.V, DUAL], [lands.F, GATE], false],
  ['mox41_shared_roots', [lands.S, lands.M, lands.N, lands.F, lands.V], [DUAL, GATE], true]
]) check(id, name => {
  const g = duel();
  const basicsZone = name === 'mox41_shared_roots' ? g.P(0).lib : [];
  if (name !== 'mox41_shared_roots') {
    g.s.rush = true;
    g.P(0).landLib = basicsZone;
  }
  g.P(0).lib.splice(0);
  const l = [...expect, ...banned].map(d => g.mk(d));
  for (const c of l) (CARDS[c.id].basic ? basicsZone : g.P(0).lib).push(c);
  prepare(g, name);
  cast(g, name);
  assert.deepEqual(g.s.pending.choices.filter(c => c.value != null).map(c => c.id).sort(), expect.slice().sort());
  const target = l.find(c => c.id === (name === 'mox41_shared_roots' ? lands.S : DUAL));
  choose(g, 'revisionLandPick', target.uid);
  if (name === 'mox41b_c21_nature_s_lore') choose(g, 'dl_shock', true);
  assert.equal(g.find(target.uid)?.tapped, tapped);
  assert.equal(g.P(0).life, name === 'mox41b_c21_nature_s_lore' ? 18 : 20);
});

check('mox41b_c21_cultivate', id => {
  for (const count of [0, 1, 2]) {
    let g = duel();
    const [a, b, duplicate] = library(g, [lands.S, lands.V, lands.V, DUAL]);
    prepare(g, id);
    cast(g, id);
    assert.deepEqual(g.s.pending.choices.map(c => c.value), [a.uid, duplicate.uid, null]);
    choose(g, 'revisionLandPick', count ? duplicate.uid : null);
    if (count) {
      assert(g.s.pending.choices.some(c => c.value === b.uid));
      assert(!g.s.pending.choices.some(c => c.value === duplicate.uid));
      g = resume(g);
      choose(g, 'revisionLandPick', count === 2 ? a.uid : null);
    }
    assert.equal(g.find(duplicate.uid)?.tapped, count ? true : undefined);
    assert.equal(contains(g.P(0).hand, a), count === 2);
    assert.equal(contains(g.P(0).lib, b), true);
  }
});

check('mox41_c8_bushwhack', id => {
  const g = duel(), own = field(g, ELF), foe = field(g, ELF, 1), bigger = field(g, GOBLIN, 1);
  prepare(g, id);
  cast(g, id);
  choose(g, 'col_cast_mode', 1);
  choose(g, 'col_cast_target', own.uid);
  choose(g, 'col_cast_target', foe.uid);
  assert(!g.find(own.uid) && !g.find(foe.uid) && g.find(bigger.uid));
  const h = duel(), [land] = library(h, [lands.F, BOLT]);
  field(h, ELF);
  prepare(h, id);
  cast(h, id);
  assert(h.s.pending.choices[1].disabled);
  choose(h, 'col_cast_mode', 0);
  choose(h, 'revisionLandPick', land.uid);
  assert(contains(h.P(0).hand, land));
  assert(h.takeFx().some(e => e.t === 'reveal' && e.ids[0] === land.id));
});

check('mox41_c15_many_partings', id => {
  for (const find of [true, false]) {
    const g = duel(), [land] = library(g, [lands.F, BOLT, DUAL]);
    prepare(g, id);
    cast(g, id);
    assert(!g.P(0).field.some(c => g.isFood(c)));
    choose(g, 'revisionLandPick', find ? land.uid : null);
    assert.equal(contains(g.P(0).hand, land), find);
    const food = g.P(0).field.filter(c => g.isFood(c));
    assert.equal(food.length, 1);
    assert.equal(CARDS[food[0].id].type, 'artifact');
  }
});

check('mox41_c15_revive_the_shire', id => {
  for (const recover of [ROCK, DUAL]) {
    const g = duel(), artifact = g.mk(ROCK), land = g.mk(DUAL), spell = g.mk(BOLT), away = g.mk(ELF);
    g.P(0).grave = [artifact, land, spell];
    g.P(1).grave = [away];
    prepare(g, id);
    assert.deepEqual(legal(g, id), [artifact.uid, land.uid]);
    cast(g, id, [recover === ROCK ? artifact.uid : land.uid]);
    assert.deepEqual(g.P(0).hand.map(c => c.id), [recover]);
    assert.equal(g.P(0).field.filter(c => g.isFood(c)).length, 1);
  }
});

check('c22_search_for_tomorrow', id => {
  for (const action of ['cast', 'free', 'decline']) {
    let g = duel();
    const [land] = library(g, action === 'cast' ? [lands.S, BOLT, ELF] : [BOLT, lands.S, ELF, ROCK, GOBLIN]).filter(c => c.id === lands.S);
    if (action === 'cast') prepare(g, id);
    else field(g, lands.V);
    const spell = cast(g, id);
    if (action === 'cast') choose(g, 'revisionSuspendFromHand', 'cast');
    else {
      const castNow = g.s.pending.choices.find(c => c.value === 'cast');
      assert(castNow.disabled);
      choose(g, 'revisionSuspendFromHand', 'suspend');
      assert.equal(g.P(0).exile.find(x => x.uid === spell.uid)?.revisionTime, 2);
      g = resume(g);
      g.startTurn(1);
      assert.equal(g.P(0).exile.find(x => x.uid === spell.uid)?.revisionTime, 2);
      g.startTurn(0);
      assert.equal(g.P(0).exile.find(x => x.uid === spell.uid)?.revisionTime, 1);
      g.startTurn(1);
      g.startTurn(0);
      assert.equal(g.s.phase, 'begin');
      choose(g, 'revisionCastSuspended', action === 'free' ? true : null);
    }
    if (action !== 'decline') {
      if (action === 'free') assert.equal(g.s.phase, 'begin');
      choose(g, 'revisionLandPick', land.uid);
      assert(contains(g.P(0).grave, spell));
      assert.equal(g.find(land.uid)?.tapped, false);
      if (action === 'free') assert(g.takeFx().some(e => e.t === 'cast' && e.uid === spell.uid && e.free));
    } else assert(contains(g.P(0).exile, spell));
    assert.equal(g.s.phase, 'main1');
  }
});

for (const [id, treasure] of [['mox41_c10_village_rites', false],
  ['mox41_c10_deadly_dispute', true], ['mox41_c13_deadly_dispute', true]]) check(id, name => {
  const g = duel(), [a, b] = library(g, [ELF, lands.V, BOLT]);
  prepare(g, name);
  const foe = field(g, GOBLIN, 1), spell = hand(g, name);
  assert(!g.playable(0, spell.uid));
  const creature = field(g, ELF), artifact = field(g, ROCK);
  assert(g.play(0, spell.uid, []));
  assert(!g.s.pending.choices.some(c => c.value === foe.uid));
  assert.equal(g.s.pending.choices.some(c => c.value === artifact.uid), treasure);
  assert.equal(g.s.pending.action.m, 'add');
  const sacrifice = treasure ? artifact : creature;
  choose(g, 'mech', sacrifice.uid);
  assert(contains(g.P(0).grave, sacrifice));
  assert.deepEqual(g.P(0).hand.map(c => c.uid), [a.uid, b.uid]);
  assert.equal(g.P(0).field.filter(c => g.isTreasure(c)).length, +treasure);
});

check('b2_rojo_11', id => {
  const g = duel(), [a, b] = library(g, [ELF, lands.V, BOLT]);
  prepare(g, id);
  const spell = hand(g, id);
  assert(!g.playable(0, spell.uid));
  const discard = hand(g, ROCK);
  assert(g.play(0, spell.uid, []));
  choose(g, 'mech', discard.uid);
  assert(contains(g.P(0).grave, discard) && contains(g.P(0).grave, spell));
  assert.deepEqual(g.P(0).hand.map(c => c.uid), [a.uid, b.uid]);
  assert.equal(g.P(0).field.filter(c => g.isTreasure(c)).length, 1);
});

check('mox41b_c19_goblin_grenade', id => {
  for (const target of ['P0', 'P1', 'creature']) {
    const g = duel();
    prepare(g, id);
    const spell = hand(g, id), elf = field(g, ELF), foe = field(g, GOBLIN, 1);
    assert(!g.playable(0, spell.uid));
    const goblin = field(g, GOBLIN);
    assert(legal(g, id).includes(elf.uid));
    assert(g.play(0, spell.uid, [target === 'creature' ? foe.uid : target]));
    assert.deepEqual(g.s.pending.choices.map(c => c.value), [goblin.uid]);
    choose(g, 'mech', goblin.uid);
    assert(contains(g.P(0).grave, goblin));
    assert.equal(g.P(0).life, target === 'P0' ? 15 : 20);
    assert.equal(g.P(1).life, target === 'P1' ? 15 : 20);
    assert.equal(!!g.find(foe.uid), target !== 'creature');
  }
});

check('mox41b_c18_unsummon', id => {
  for (const token of [true, false]) {
    const g = duel();
    prepare(g, id);
    const c = token ? g.createTokens(1, 'ct_goblin', 1)[0] : field(g, ELF, 1, { owner: 0 });
    const own = field(g, GOBLIN), rock = field(g, ROCK, 1);
    assert(legal(g, id).includes(own.uid) && !legal(g, id).includes(rock.uid));
    cast(g, id, [c.uid]);
    assert(!g.find(c.uid));
    assert.equal(contains(g.P(0).hand, c), !token);
    assert(!contains(g.P(1).hand, c) && !contains(g.P(1).grave, c));
  }
});

for (const id of [ELF, 'mox41b_elvish_mystic']) check(id, name => {
  const g = duel(), c = field(g, name), cost = { g: 0, c: ['V'] };
  assert.equal(g.payment(0, cost), null, 'El elfo recién entrado tiene mareo de invocación');
  g.startTurn(1);
  g.startTurn(0);
  const source = g.manaSources(0, cost).find(s => s.card?.uid === c.uid);
  assert(source && source.colors === 'V');
  assert.deepEqual(g.payment(0, cost), [source.uid]);
  assert(g.pay(0, cost) && c.tapped);
  assert.equal(g.payment(0, cost), null);
});

assert.equal(checked.size, 25);
if (failures.length) throw new Error(failures.length + '/25 IDs con fallos: ' + failures.join(', '));
console.log('OK v0.2.48: 25 IDs revisados con búsquedas, objetivos, sacrificios, retrospectiva y suspender.');
