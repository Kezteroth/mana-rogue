const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { CARDS, Duel, parseCost } = MR;
const checked = new Set(), failures = [];
const lands = { S: 'mtg_plains', M: 'mtg_island', N: 'mtg_swamp', F: 'mtg_mountain', V: 'mtg_forest' };
const ELF = 'col_fdn_227', BOLT = 'mox41_c11_lightning_bolt', ROCK = 'c35_chromatic_lantern';
const CAT = 'ct_cat', FOOD = 'bt_food', ZOMBIE = 'bt_zombie';
const STORM = 'mox41_c14_stormsplitter', HERO = 'ct_hero';

function check(id, test) {
  assert(CARDS[id] && !checked.has(id), id);
  checked.add(id);
  try { test(id); }
  catch (e) { failures.push(id); console.error(id + ': ' + (process.env.MR_AUDIT_LOADER ? e.message.split('\n')[0] : e.stack)); }
}
function duel() {
  const g = new Duel({ seed: 51, players: [{ name: 'A', deck: Array(40).fill(lands.N) },
    { name: 'B', deck: Array(40).fill(lands.M) }] });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  g.P(0).hand = [];
  g.P(1).hand = [];
  g.takeFx();
  return g;
}
function field(g, id, pl = 0, opts = {}) { return g.enter(pl, g.mk(id), opts); }
function prepare(g, id, extra = 0, pl = 0) {
  const cost = parseCost(CARDS[id].cost);
  for (const color of cost.c) field(g, lands[color], pl);
  for (let n = 0; n < cost.g + extra; n++) field(g, lands.N, pl);
}
function hand(g, id, pl = 0) {
  const c = g.mk(id);
  g.P(pl).hand.push(c);
  return c;
}
function cast(g, id, targets = [], pl = 0) {
  const c = hand(g, id, pl);
  assert(g.play(pl, c.uid, targets), 'El lanzamiento debe comenzar');
  return c;
}
function choose(g, kind, value) {
  const p = g.s.pending;
  assert.equal(p?.action.kind, kind);
  const i = p.choices.findIndex(o => o.value === value);
  assert(i >= 0 && !p.choices[i].disabled, 'Falta la opción ' + value);
  assert(g.chooseExtra(i));
}
function tokens(g, id, pl = 0) { return g.P(pl).field.filter(c => c.id === id && c.token); }
function count(g, id, n, pl = 0) {
  const made = tokens(g, id, pl);
  assert.equal(made.length, n, id);
  return made;
}
function startAttack(g, creature) {
  creature.sick = false;
  assert(g.declareAttackers(creature.pl, [creature.uid]));
  g.flush();
}
function castX(g, id, x) {
  prepare(g, id, x);
  const c = cast(g, id);
  if (g.s.pending) {
    assert.equal(g.s.pending.action.m, 'x');
    choose(g, 'mech', x);
  } else assert.equal(x, 0);
  return c;
}
const contains = (zone, card) => zone.some(c => c.uid === card.uid);

check('mox41_c9_hop_to_it', id => {
  const g = duel();
  const rabbit = 'b3t_rabbit';
  prepare(g, id);
  cast(g, id);
  for (const c of count(g, rabbit, 3)) {
    assert.deepEqual(g.stats(c), { p: 1, t: 1 });
    assert(g.hasType(c, 'Conejo') && !c.tapped);
  }
  assert.equal(CARDS[rabbit].el, 'S');
  count(g, rabbit, 0, 1);
  count(g, CAT, 0);
});

for (const [id, token, n, types, colors, kw] of [
  ['b1_sos_11', 'bt_inkling', 1, 'Tinta', 'NS', null],
  ['col_fdn_21', CAT, 1, 'Gato', 'S', 'vigilance'],
  ['col_fdn_544', 'ct_treasure', 2, 'Treasure', '', 'flying'],
  ['b1_hob_94', 'ct_treasure', 1, 'Treasure', '', 'trample'],
  ['col_ecl_140', 'ct_treasure', 1, 'Treasure', '', 'trample'],
  ['col_ecl_133', 'ct_goblin_br', 1, 'Trasgo', 'NF', null]
]) check(id, name => {
  const g = duel();
  prepare(g, name);
  const permanent = cast(g, name);
  const made = count(g, token, n);
  count(g, token, 0, 1);
  assert.equal(CARDS[token].el, colors);
  if (kw) assert(g.kw(g.find(permanent.uid), kw));
  if (token === 'ct_treasure') {
    assert(made.every(c => g.isTreasure(c) && g.permanentType(c, 'artifact')));
    assert(g.pay(0, { g: 0, c: ['M'] }));
    count(g, token, n - 1);
  } else for (const c of made) {
    assert(g.hasType(c, types));
    assert.deepEqual(g.stats(c), { p: 1, t: 1 });
    assert.equal(g.kw(c, 'flying'), token === 'bt_inkling');
  }
});

check('col_fdn_579', id => {
  const g = duel(), visitor = field(g, CAT), opposing = field(g, CAT, 1);
  prepare(g, id);
  const c = cast(g, id);
  assert.deepEqual(g.stats(g.find(c.uid)), { p: 3, t: 3 });
  assert(!g.kw(g.find(c.uid), 'lifelink'));
  assert.equal(g.stats(visitor).p, 2);
  assert(g.kw(visitor, 'lifelink') && !g.kw(opposing, 'lifelink'));
  for (const t of count(g, 'ct_cat_life', 2)) {
    assert.deepEqual(g.stats(t), { p: 2, t: 2 });
    assert(g.kw(t, 'lifelink'));
  }
});

check('mox41_grave_titan', id => {
  const g = duel();
  prepare(g, id);
  const c = g.find(cast(g, id).uid);
  assert(g.kw(c, 'deathtouch'));
  for (const t of count(g, ZOMBIE, 2)) assert.deepEqual(g.stats(t), { p: 2, t: 2 });
  startAttack(g, c);
  count(g, ZOMBIE, 4);
});

check(STORM, id => {
  let g = duel(), source = field(g, id);
  for (let n = 0; n < 2; n++) field(g, lands.F);
  zeroSpell(g);
  count(g, id, 0);
  cast(g, BOLT, ['P1']);
  const [copy] = count(g, id, 1);
  assert.deepEqual(g.stats(copy), { p: 1, t: 4 });
  assert(g.kw(copy, 'haste'));
  assert.equal(copy.avExileEnd, g.s.turn);
  cast(g, BOLT, ['P1']);
  count(g, id, 3);
  g = Duel.restore(g.s);
  g.s.phase = 'main2';
  assert(g.endTurn(0));
  g.flush();
  count(g, id, 0);
  assert(g.find(source.uid));
  assert(!contains(g.P(0).grave, copy) && !contains(g.P(0).exile, copy));
});

check('mox41_c13_preacher_of_the_schism', id => {
  for (const [player, rival, expectedTokens, draw] of [[20, 20, 1, 1], [17, 20, 1, 0], [20, 17, 0, 1]]) {
    const g = duel(), c = field(g, id);
    g.P(0).life = player;
    g.P(1).life = rival;
    assert(g.kw(c, 'deathtouch'));
    startAttack(g, c);
    if (player === rival) choose(g, 'revisionPreacherOrder', 'draw');
    for (const t of count(g, 'b3t_vampire', expectedTokens)) {
      assert(g.hasType(t, 'Vampiro') && g.kw(t, 'lifelink'));
      assert.deepEqual(g.stats(t), { p: 1, t: 1 });
    }
    assert.equal(g.P(0).hand.length, draw);
    assert.equal(g.P(0).life, player - draw);
    assert.equal(g.P(1).life, rival);
  }
});

check('mox41_c9_leonin_warleader', id => {
  const g = duel(), c = field(g, id), blocker = field(g, ELF, 1);
  count(g, 'ct_cat_life', 0);
  startAttack(g, c);
  for (const t of count(g, 'ct_cat_life', 2)) {
    assert(t.tapped && g.s.attackers.includes(t.uid));
    assert(g.kw(t, 'lifelink') && g.canBlock(blocker, t));
  }
});

check('col_fra_275', id => {
  const g = duel(), c = field(g, id), own = field(g, 'ct_thopter'), foe = field(g, 'ct_thopter', 1);
  assert(g.kw(own, 'haste') && !g.kw(foe, 'haste'));
  field(g, lands.V);
  field(g, lands.F);
  cast(g, ELF);
  count(g, 'ct_thopter', 0);
  cast(g, BOLT, ['P1']);
  const [thopter] = count(g, 'ct_thopter', 1);
  assert(g.permanentType(thopter, 'artifact') && g.kw(thopter, 'flying') && g.kw(thopter, 'haste'));
  g.op({ k: 'destroy', w: 't' }, { pl: 0, targets: [c.uid] });
  assert(!g.kw(thopter, 'haste'));
});

function zeroSpell(g) {
  cast(g, 'c24_061');
  if (g.s.pending?.action.m === 'multikicker24') choose(g, 'mech', 0);
}

check('mox41_empty_the_warrens', id => {
  const g = duel();
  zeroSpell(g);
  prepare(g, BOLT, 0, 1);
  cast(g, BOLT, ['P0'], 1);
  prepare(g, id);
  const spell = cast(g, id);
  count(g, 'ct_goblin', 6);
  assert.equal(g.P(0).grave.length, 1);
  assert(contains(g.P(0).grave, spell));
  assert.equal(g.s.c35SpellsTurn[g.s.turn + ':0'], 2);

  const countered = duel(), counterId = 'mox41_c14_counterspell';
  zeroSpell(countered);
  prepare(countered, counterId);
  prepare(countered, id, 0, 1);
  countered.s.active = 1;
  const counter = hand(countered, counterId);
  const original = cast(countered, id, [], 1);
  assert.equal(countered.s.pending?.action.kind, 'col_counter_response');
  assert.notEqual(countered.s.pending.action.uid, original.uid);
  choose(countered, 'col_counter_response', null);
  assert.equal(countered.s.pending?.action.uid, original.uid);
  const response = countered.s.pending.choices.findIndex(c => c.value?.uid === counter.uid);
  assert(response >= 0 && countered.chooseExtra(response));
  count(countered, 'ct_goblin', 2, 1);
  assert(countered.takeFx().some(e => e.t === 'counter' && e.uid === original.uid));
});

check('mox41_subterranean_tremors', id => {
  for (const x of [3, 4, 8]) {
    const g = duel(), grounded = field(g, ELF, 1), bird = field(g, 'b2t_bird', 1);
    const rock = field(g, ROCK, 1), shielded = field(g, 'c24t_vibranium', 1);
    shielded.tkw.push('indestructible');
    castX(g, id, x);
    assert(!g.find(grounded.uid) && g.find(bird.uid) && g.find(shielded.uid));
    assert.equal(!!g.find(rock.uid), x < 4);
    for (const c of count(g, 'mox41_tok_lizard88', x >= 8 ? 1 : 0)) assert.deepEqual(g.stats(c), { p: 8, t: 8 });
  }
});

check('mox41b_martial_coup', id => {
  for (const x of [0, 4, 5]) {
    const g = duel(), prior = g.createTokens(0, 'bt_soldier', 1)[0], own = field(g, ELF), foe = field(g, ELF, 1);
    const shielded = field(g, ELF, 1);
    shielded.tkw.push('indestructible');
    castX(g, id, x);
    assert.equal(!!g.find(prior.uid), x < 5);
    assert.equal(!!g.find(own.uid), x < 5);
    assert.equal(!!g.find(foe.uid), x < 5);
    assert(g.find(shielded.uid));
    const newTokens = count(g, 'bt_soldier', x + Number(x < 5));
    assert(newTokens.every(t => g.hasType(t, 'Soldado') && !g.hasType(t, 'Humano')));
  }
  const g = duel(), relic = field(g, 'mox41_doubling_season'), old = g.createTokens(0, 'bt_soldier', 1);
  castX(g, id, 5);
  count(g, 'bt_soldier', 10);
  assert(old.every(t => !g.find(t.uid)) && g.find(relic.uid));
});

check('mox41b_secure_the_wastes', id => {
  for (const x of [0, 3]) {
    const g = duel();
    castX(g, id, x);
    for (const t of count(g, 'token_warrior_white', x)) {
      assert(g.hasType(t, 'Guerrero') && !g.hasType(t, 'Soldado'));
      assert.equal(CARDS[t.id].el, 'S');
      assert.deepEqual(g.stats(t), { p: 1, t: 1 });
    }
  }
});

check('mox41_prava_of_the_steel_legion', id => {
  const g = duel(), prava = field(g, id), plain = field(g, ELF);
  for (let n = 0; n < 4; n++) field(g, lands.S);
  const k = g.abilities(prava).findIndex(a => /Soldado/.test(a.label));
  assert(k >= 0 && g.useAbility(0, { uid: prava.uid, instance: prava.instance }, k));
  g.flush();
  const [soldier] = count(g, 'bt_soldier', 1);
  assert.deepEqual(g.stats(soldier), { p: 2, t: 5 });
  assert.deepEqual(g.stats(plain), { p: 1, t: 1 });
  g.startTurn(1);
  assert.deepEqual(g.stats(soldier), { p: 1, t: 1 });
});

for (const id of ['mox41_c9_anointed_procession', 'mox41_parallel_lives', 'mox41_doubling_season', 'mox41_primal_vigor']) check(id, name => {
  const global = name === 'mox41_primal_vigor', doubling = name === 'mox41_doubling_season';
  const g = duel(), enchantment = field(g, name);
  g.createTokens(0, FOOD, 1);
  g.createTokens(1, FOOD, 1);
  count(g, FOOD, 2);
  count(g, FOOD, global ? 2 : 1, 1);
  const [cat] = g.createTokens(0, CAT, 1);
  g.copyTokens(0, cat, 1);
  count(g, CAT, 4);
  const your = field(g, ELF, 0, { counters: 1 }), other = field(g, ELF, 1, { counters: 1 });
  assert.equal(your.counters, doubling || global ? 2 : 1);
  assert.equal(other.counters, global ? 2 : 1);
  g.addCounters(your, 1);
  g.addCounters(other, 1);
  assert.equal(your.counters, doubling || global ? 4 : 2);
  assert.equal(other.counters, global ? 4 : 2);
  const artifact = field(g, ROCK);
  g.cpCounter(artifact, 'charge', 1);
  assert.equal(artifact.avCounters?.charge, doubling ? 2 : 1);
  g.destroyPermanents([enchantment]);
  g.createTokens(0, CAT, 1);
  count(g, CAT, 5);
});

check('mox41_c9_cat_collector', id => {
  for (const previous of [false, true]) {
    const g = duel();
    if (previous) g.gain(0, 1);
    field(g, id);
    g.flush();
    count(g, FOOD, 1);
    count(g, CAT, 0);
    g.gain(0, 3);
    g.gain(0, 1);
    count(g, CAT, previous ? 0 : 1);
    g.startTurn(1);
    g.gain(0, 5);
    count(g, CAT, previous ? 0 : 1);
    g.startTurn(0);
    g.gain(0, 1);
    count(g, CAT, previous ? 1 : 2);
  }
});

for (const [id, token, n, mana] of [['col_msh_7', HERO, 2, 2], ['mox41b_generous_ent', FOOD, 1, 1]]) check(id, name => {
  const g = duel();
  prepare(g, name);
  const spell = cast(g, name);
  for (const c of count(g, token, n)) {
    if (token === HERO) {
      assert(g.kw(c, 'vigilance') && g.hasType(c, 'Héroe'));
      assert.deepEqual(g.stats(c), { p: 3, t: 2 });
    } else assert(g.isFood(c) && g.kw(g.find(spell.uid), 'reach'));
  }
  const h = duel(), cycle = hand(h, name);
  const tree = h.mk(lands.V), dual = h.mk('dl_shk_fv'), mountain = h.mk(lands.F);
  h.s.rush = true;
  h.P(0).landLib = [tree, mountain];
  h.P(0).lib = [dual, h.mk(ELF)];
  assert(!h.canCycle(0, cycle.uid));
  for (let j = 0; j < mana; j++) field(h, lands.N);
  assert(h.canCycle(0, cycle.uid) && h.cycle(0, cycle.uid));
  assert(contains(h.P(0).grave, cycle));
  const options = h.s.pending.choices.map(o => o.value);
  assert(options.includes(tree.uid));
  assert.equal(options.includes(dual.uid), token === FOOD);
  assert.equal(options.includes(mountain.uid), token === HERO);
  choose(h, 'revisionLandPick', token === FOOD ? dual.uid : tree.uid);
  assert(contains(h.P(0).hand, token === FOOD ? dual : tree));
  count(h, token, 0);
});

assert.equal(checked.size, 25);
if (failures.length) throw new Error(failures.length + '/25 IDs con fallos: ' + failures.join(', '));
console.log('OK v0.2.51: 25 IDs de fichas, copias, ataque, ciclado y contadores.');
