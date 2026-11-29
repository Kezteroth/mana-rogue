const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { CARDS, Duel, parseCost } = MR;
const checked = new Set(), failures = [];
const L = { S: 'mtg_plains', M: 'mtg_island', N: 'mtg_swamp', F: 'mtg_mountain', V: 'mtg_forest' };
const ELF = 'col_fdn_227', CAT = 'ct_cat', FOOD = 'bt_food', GOBLIN = 'ct_goblin';
const DWARF = 'b1_hob_94', SOLDIER = 'b2t_soldier', ROCK = 'c35_chromatic_lantern';

function check(id, test) {
  assert(CARDS[id] && !checked.has(id), id);
  checked.add(id);
  try { test(id); }
  catch (e) { failures.push(id); console.error(id + ': ' + (process.env.MR_AUDIT_LOADER ? e.message.split('\n')[0] : e.stack)); }
}
function duel() {
  const g = new Duel({ seed: 52, players: [{ name: 'A', deck: Array(40).fill(L.N) },
    { name: 'B', deck: Array(40).fill(L.M) }] });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  g.P(0).hand = [];
  g.P(1).hand = [];
  g.takeFx();
  return g;
}
function field(g, id, pl = 0) { return g.enter(pl, g.mk(id), {}); }
function prepare(g, id, extra = 0, pl = 0) {
  const cost = parseCost(CARDS[id].cost);
  for (const color of cost.c) field(g, L[color], pl);
  for (let n = 0; n < cost.g + extra; n++) field(g, L.N, pl);
}
function hand(g, id, pl = 0) {
  const c = g.mk(id);
  g.P(pl).hand.push(c);
  return c;
}
function cast(g, id, targets = [], pl = 0) {
  const c = hand(g, id, pl);
  assert(g.play(pl, c.uid, targets), 'Debe poder lanzar ' + id);
  return c;
}
function choose(g, kind, value) {
  const pending = g.s.pending;
  assert.equal(pending?.action.kind, kind);
  const i = pending.choices.findIndex(o => o.value === value);
  assert(i >= 0 && !pending.choices[i].disabled, 'Falta opción ' + value);
  assert(g.chooseExtra(i));
}
function tokens(g, id, n, pl = 0) {
  const made = g.P(pl).field.filter(c => c.id === id && c.token);
  assert.equal(made.length, n, id);
  return made;
}
function castX(g, id, amount) {
  prepare(g, id, amount);
  const spell = cast(g, id);
  assert.equal(g.s.pending?.action.m, 'x');
  choose(g, 'mech', amount);
  return spell;
}
function attack(g, ...cs) {
  for (const c of cs) c.sick = false;
  assert(g.declareAttackers(0, cs.map(c => c.uid)));
  g.flush();
}
function use(g, c, k, target) {
  assert(g.useAbility(c.pl, { uid: c.uid, instance: c.instance }, k, target));
  g.flush();
}
const has = (zone, c) => zone.some(x => x.uid === c.uid);
function destroy(g, c) { g.op({ k: 'destroy', w: 't' }, { pl: 1 - c.pl, targets: [c.uid] }); }

check('mox41_bumi_s_feast_lecture', id => {
  for (const removal of ['die', 'exile', 'bounce']) {
    let g = duel();
    const land = field(g, L.V), opposing = field(g, L.V, 1);
    g.createTokens(0, FOOD, 1);
    prepare(g, id);
    cast(g, id);
    tokens(g, FOOD, 2);
    assert(!g.s.pending.choices.some(c => c.value === opposing.uid));
    g = Duel.restore(g.s);
    choose(g, 'earthbend52', land.uid);
    const bent = g.find(land.uid);
    assert(g.isCreature(bent) && g.lands(0).includes(bent) && g.kw(bent, 'haste'));
    assert.equal(bent.counters, 4);
    assert.deepEqual(g.stats(bent), { p: 4, t: 4 });
    tokens(g, 'mox41_tok_earthbend', 0);
    g.cleanup(0);
    assert(g.isCreature(bent));
    if (removal === 'die') destroy(g, bent);
    if (removal === 'exile') g.exileFromPlay(bent);
    if (removal === 'bounce') g.bounce(bent);
    g.flush();
    const returned = g.find(bent.uid);
    if (removal === 'bounce') assert(!returned && has(g.P(0).hand, bent));
    else assert(returned?.tapped && !g.isCreature(returned) && returned.counters === 0);
  }
});

for (const [id, isDino] of [['mox41_c8_nurturing_bristleback', true], ['b1_fin_173', false]]) check(id, name => {
  const g = duel();
  prepare(g, name);
  const spell = cast(g, name);
  if (isDino) {
    const [dino] = tokens(g, 'token_dinosaur_plain33', 1);
    assert.deepEqual(g.stats(dino), { p: 3, t: 3 });
    assert(g.hasType(dino, 'Dinosaurio') && !g.kw(dino, 'trample'));
  } else assert(g.kw(g.find(spell.uid), 'trample') && g.P(0).life === 23);
  const h = duel(), card = hand(h, name), forest = h.mk(L.V), dual = h.mk('dl_shk_fv'), mountain = h.mk(L.F);
  h.s.rush = true;
  h.P(0).landLib = [forest, mountain];
  h.P(0).lib = [dual, h.mk(ELF)];
  field(h, L.N);
  assert(!h.canCycle(0, card.uid));
  field(h, L.N);
  assert(h.canCycle(0, card.uid) && h.cycle(0, card.uid));
  assert(has(h.P(0).grave, card));
  assert(h.s.pending.choices.some(c => c.value === forest.uid));
  assert(!h.s.pending.choices.some(c => c.value === mountain.uid));
  choose(h, 'revisionLandPick', dual.uid);
  assert(has(h.P(0).hand, dual));
});

check('mox41_c12_dwarven_reinforcements', id => {
  let g = duel();
  field(g, L.F);
  field(g, L.N);
  const card = hand(g, id);
  assert(g.canForetell(0, card.uid) && g.foretell(0, card.uid));
  assert.equal(g.P(0).exile.find(c => c.uid === card.uid)?.faceDown, true);
  assert(!g.canExternal(0, card.uid, 'exile'));
  g = Duel.restore(g.s);
  g.startTurn(1);
  assert(!g.canExternal(0, card.uid, 'exile'));
  g.startTurn(0);
  assert(g.castExternal(0, card.uid, 'exile'));
  assert(!g.P(0).grave.find(c => c.uid === card.uid)?.faceDown);
  for (const t of tokens(g, 'c35t_dwarf21', 2)) {
    assert.deepEqual(g.stats(t), { p: 2, t: 1 });
    assert(g.hasType(t, 'Enano') && g.hasType(t, 'Berserker'));
  }
});

check('mox41_grand_crescendo', id => {
  for (const amount of [0, 2]) {
    const g = duel(), own = field(g, CAT), rival = field(g, ELF, 1);
    castX(g, id, amount);
    assert(g.kw(own, 'indestructible') && !g.kw(rival, 'indestructible'));
    for (const t of tokens(g, 'c22_tok_citizen', amount)) {
      assert(g.hasType(t, 'Ciudadano') && g.kw(t, 'indestructible'));
      assert.deepEqual(g.stats(t), { p: 1, t: 1 });
    }
    g.cleanup(0);
    assert(!g.kw(own, 'indestructible'));
  }
});

check('mox41_rootborn_defenses', id => {
  const g = duel(), cat = g.createTokens(0, CAT, 1)[0], rival = g.createTokens(1, CAT, 1)[0];
  const second = g.createTokens(0, CAT, 1)[0], ownFood = g.createTokens(0, FOOD, 1)[0];
  g.cpApplyMods(second, { copiable: true, base: { p: 2, t: 3 }, kw: ['vigilance'] });
  second.counters = 2;
  second.tapped = true;
  prepare(g, id);
  cast(g, id);
  assert.deepEqual(g.s.pending.choices.map(c => c.value), [cat.uid, second.uid]);
  choose(g, 'populate52', second.uid);
  const copy = tokens(g, CAT, 3).find(c => c.uid !== cat.uid && c.uid !== second.uid);
  assert.deepEqual(g.stats(copy), { p: 2, t: 3 });
  assert(g.kw(copy, 'vigilance') && !copy.tapped && !copy.counters);
  assert(g.kw(copy, 'indestructible') && g.kw(cat, 'indestructible'));
  assert(!g.kw(rival, 'indestructible') && !g.kw(ownFood, 'indestructible'));
});

check('mox41b_second_harvest', id => {
  const g = duel(), original = g.createTokens(0, CAT, 13)[0];
  g.cpApplyMods(original, { copiable: true, base: { p: 3, t: 2 } });
  original.counters = 5;
  original.tapped = true;
  const snack = g.createTokens(0, FOOD, 1)[0];
  field(g, 'mox41_c15_peregrin_took');
  g.flush();
  g.createTokens(1, FOOD, 1);
  const prior = new Set(g.P(0).field.map(c => c.uid));
  prepare(g, id);
  cast(g, id);
  const copies = tokens(g, CAT, 26).filter(c => !prior.has(c.uid));
  assert(copies.every(c => !c.counters && !c.tapped));
  assert(copies.some(c => g.stats(c).p === 3 && g.stats(c).t === 2));
  tokens(g, FOOD, 3);
  tokens(g, FOOD, 1, 1);
  assert(g.find(snack.uid));
});

check('mox41_giant_opportunity', id => {
  for (const branch of ['giant', 'food']) {
    let g = duel();
    const snacks = g.createTokens(0, FOOD, 3);
    prepare(g, id);
    cast(g, id);
    if (branch === 'giant') {
      choose(g, 'food52', snacks[2].uid);
      g = Duel.restore(g.s);
      choose(g, 'food52', snacks[1].uid);
      const [giant] = tokens(g, 'mox41_tok_giant77', 1);
      assert.deepEqual(g.stats(giant), { p: 7, t: 7 });
      tokens(g, FOOD, 1);
      assert(g.find(snacks[0].uid));
    } else {
      choose(g, 'food52', null);
      tokens(g, FOOD, 6);
      tokens(g, 'mox41_tok_giant77', 0);
    }
  }
});

check('mox41_c15_halsin_emerald_archdruid', id => {
  const g = duel(), c = field(g, id), foe = g.createTokens(1, FOOD, 1)[0], own = field(g, ELF);
  g.flush();
  tokens(g, FOOD, 0);
  assert.deepEqual(g.stats(c), { p: 2, t: 4 });
  const [snack] = g.createTokens(0, FOOD, 1);
  field(g, L.N);
  const a = g.abilities(c)[0];
  assert.deepEqual(g.abilityTargets(c, a), [snack.uid]);
  assert(!g.abilityTargets(c, a).includes(foe.uid) && !g.abilityTargets(c, a).includes(own.uid));
  use(g, c, 0, snack.uid);
  assert(g.isCreature(snack) && g.hasType(snack, 'Oso') && g.isFood(snack) && g.permanentType(snack, 'artifact'));
  assert(g.filterMatch({ color: 'V' }, CARDS[snack.id], 0, snack));
  assert.deepEqual(g.stats(snack), { p: 4, t: 4 });
  g.cleanup(0);
  assert(!g.isCreature(snack) && !g.hasType(snack, 'Oso') && g.isFood(snack));
});

check('mox41_c15_peregrin_took', id => {
  const g = duel(), c = field(g, id);
  g.flush();
  tokens(g, FOOD, 0);
  g.createTokens(0, FOOD, 1);
  tokens(g, FOOD, 2);
  g.createTokens(0, CAT, 2);
  tokens(g, FOOD, 3);
  tokens(g, CAT, 2);
  const costs = tokens(g, FOOD, 3);
  use(g, c, 0);
  for (const snack of costs.slice().reverse()) choose(g, 'food52', snack.uid);
  tokens(g, FOOD, 0);
  assert.equal(g.P(0).hand.length, 1);
});

check('mox41_c15_gilded_goose', id => {
  const g = duel(), c = field(g, id);
  g.flush();
  const [snack] = tokens(g, FOOD, 1);
  assert(g.kw(c, 'flying') && !g.abilityOK(c, g.abilities(c)[1], 1));
  c.sick = false;
  assert.equal(g.payment(0, { g: 0, c: ['M'] }), null, 'No produce maná gratuito');
  use(g, c, 1);
  choose(g, 'food52', snack.uid);
  choose(g, 'gooseMana52', 'M');
  assert(c.tapped && g.P(0).manaPool.M === 1);
  tokens(g, FOOD, 0);
  g.startTurn(1);
  g.startTurn(0);
  field(g, L.V);
  field(g, L.N);
  use(g, c, 0);
  assert(c.tapped);
  tokens(g, FOOD, 1);
});

check('c35_horn_of_gondor', id => {
  const g = duel(), horn = field(g, id);
  g.flush();
  tokens(g, SOLDIER, 1);
  for (let i = 0; i < 5; i++) field(g, 'b1_fdn_8');
  field(g, ELF);
  for (let i = 0; i < 3; i++) field(g, L.N);
  use(g, horn, 0);
  assert(horn.tapped);
  for (const s of tokens(g, SOLDIER, 7)) assert(g.hasType(s, 'Humano') && g.hasType(s, 'Soldado'));
});

check('mox41b_battle_cry_goblin', id => {
  for (const big of [false, true]) {
    const g = duel(), c = field(g, id), friend = field(g, GOBLIN), rival = field(g, GOBLIN, 1);
    field(g, L.F);
    field(g, L.N);
    use(g, c, 0);
    assert(g.kw(c, 'haste') && g.kw(friend, 'haste') && !g.kw(rival, 'haste'));
    const original = big ? [c, friend, field(g, GOBLIN)] : [c];
    attack(g, ...original);
    for (const t of tokens(g, GOBLIN, big ? 1 : 0)) assert(t.tapped && g.s.attackers.includes(t.uid));
  }
});

check('mox41b_c19_general_kreat_the_boltbringer', id => {
  const g = duel(), general = field(g, id), a = field(g, GOBLIN), b = field(g, GOBLIN);
  assert.equal(g.P(1).life, 18);
  attack(g, a, b);
  const [token] = tokens(g, GOBLIN, 1);
  assert(token.tapped && g.s.attackers.includes(token.uid));
  assert(!g.s.attackers.includes(general.uid) && g.P(1).life === 17);
});

check('mox41b_c21_dread_summons', id => {
  for (const x of [0, 2]) {
    const g = duel();
    const yours = [g.mk(ELF), g.mk(L.N), g.mk(CAT)], theirs = [g.mk(GOBLIN), g.mk(ROCK), g.mk(L.M)];
    g.P(0).lib = yours.slice();
    g.P(1).lib = theirs.slice();
    castX(g, id, x);
    assert.equal(g.P(0).lib.length, 3 - x);
    assert.equal(g.P(1).lib.length, 3 - x);
    for (const t of tokens(g, 'c21t_zombie', x)) {
      assert(t.tapped && g.hasType(t, 'Zombi'));
      assert.deepEqual(g.stats(t), { p: 2, t: 2 });
    }
  }
});

check('col_fdn_93', id => {
  for (const declared of [false, true]) {
    const g = duel(), c = field(g, id), other = field(g, ELF);
    if (declared) attack(g, other);
    g.s.phase = 'main2';
    assert(g.endTurn(0));
    tokens(g, GOBLIN, Number(declared));
    assert(g.find(c.uid));
  }
});

check('mox41b_patient_instructor', id => {
  for (const discardLand of [false, true]) {
    const g = duel(), top = g.mk(discardLand ? L.S : ELF);
    g.P(0).lib = [top, ...g.P(0).lib];
    prepare(g, id);
    const c = cast(g, id);
    choose(g, 'av_discard', top.uid);
    assert(has(g.P(0).grave, top) && g.kw(g.find(c.uid), 'vigilance'));
    tokens(g, SOLDIER, discardLand ? 0 : 1);
  }
});

check('mox41b_c19_siege_gang_commander', id => {
  const g = duel(), c = field(g, id);
  g.flush();
  const foetok = g.createTokens(1, GOBLIN, 1)[0];
  const [sac] = tokens(g, GOBLIN, 3);
  field(g, L.F);
  field(g, L.N);
  let paidBySacrifice = false;
  const die = g.die;
  g.die = function (list) {
    if (list.some(x => x.uid === sac.uid)) paidBySacrifice = this._sacrificing === true;
    return die.call(this, list);
  };
  use(g, c, 0, 'P1');
  assert(!g.s.pending.choices.some(x => x.value === foetok.uid));
  choose(g, 'b1_cost', sac.uid);
  assert(!g.find(sac.uid) && g.P(1).life === 18);
  assert(paidBySacrifice);
  tokens(g, GOBLIN, 2);
});

check('mox41_thorin_king_of_durin_s_folk', id => {
  const g = duel(), c = field(g, id);
  g.flush();
  tokens(g, 'ct_treasure', 1);
  const friend = field(g, DWARF), rival = field(g, DWARF, 1);
  g.flush();
  tokens(g, 'ct_treasure', 3);
  tokens(g, 'ct_treasure', 1, 1);
  g.createTokens(0, FOOD, 1);
  assert.equal(g.stats(friend).p, CARDS[DWARF].p + 4);
  assert.equal(g.stats(rival).p, CARDS[DWARF].p);
  assert.equal(g.stats(c).p, CARDS[id].p);
});

for (const [id, draw, trample] of [['col_fdn_16', 1, false], ['mox41_c15_owlbear', 1, true]]) check(id, name => {
  const g = duel(), top = g.P(0).lib[0];
  prepare(g, name);
  const c = cast(g, name);
  assert.equal(g.P(0).hand.length, draw);
  assert(has(g.P(0).hand, top));
  assert.equal(g.kw(g.find(c.uid), 'trample'), trample);
});

check('mox41b_preposterous_proportions', id => {
  const g = duel(), own = field(g, ELF), foe = field(g, ELF, 1);
  prepare(g, id);
  cast(g, id);
  assert.deepEqual(g.stats(own), { p: 11, t: 11 });
  assert(g.kw(own, 'vigilance') && !g.kw(foe, 'vigilance'));
  assert.equal(g.stats(foe).p, 1);
  g.cleanup(0);
  assert.equal(g.stats(own).p, 1);
});

check('mox41b_blossoming_defense', id => {
  const g = duel(), own = field(g, ELF), foe = field(g, ELF, 1);
  prepare(g, id);
  assert.deepEqual(g.legal(0, CARDS[id], 0, []), [own.uid]);
  cast(g, id, [own.uid]);
  assert.deepEqual(g.stats(own), { p: 3, t: 3 });
  assert(g.kw(own, 'hexproof') && !g.kw(foe, 'hexproof'));
  g.cleanup(0);
  assert(!g.kw(own, 'hexproof'));
});

check('b1_fdn_8', id => {
  const g = duel(), veteran = field(g, id), friend = field(g, ELF), rival = field(g, ELF, 1);
  attack(g, veteran);
  assert.deepEqual(g.stats(veteran), { p: 3, t: 3 });
  assert.deepEqual(g.stats(friend), { p: 2, t: 2 });
  assert.deepEqual(g.stats(rival), { p: 1, t: 1 });
  g.cleanup(0);
  assert.equal(g.stats(friend).p, 1);
});

check('mox41_well_worn_spatula', id => {
  const g = duel(), c = field(g, id), bearer = field(g, ELF), rival = field(g, ELF, 1);
  g.flush();
  assert.equal(g.P(0).life, 22);
  field(g, L.N);
  const a = g.abilities(c)[0];
  assert(g.abilityTargets(c, a).includes(bearer.uid) && !g.abilityTargets(c, a).includes(rival.uid));
  use(g, c, 0, bearer.uid);
  assert(g.attachedTo(bearer).includes(c));
  assert.deepEqual(g.stats(bearer), { p: 2, t: 2 });
  assert.deepEqual(g.stats(rival), { p: 1, t: 1 });
});

assert.equal(checked.size, 25);
if (failures.length) throw new Error(failures.length + '/25 IDs con fallos: ' + failures.join(', '));
console.log('OK v0.2.52: 25 IDs revisados con fichas, combate, Profetizar y Controlar la tierra.');
