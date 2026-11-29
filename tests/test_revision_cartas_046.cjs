const assert = require('node:assert/strict');
const MR = require('./load.cjs');
const { Duel, CARDS, parseCost } = MR;

const id = {
  recruiter: 'mox41b_goblin_recruiter', marshal: 'mox41b_c19_mogg_war_marshal',
  ingot: 'mox41b_c16_ingot_chewer', aether: 'mox41b_aethersnipe', wisp: 'mox41b_wispmare',
  breaker: 'mox41b_c16_foundation_breaker', drifter: 'mox41b_c16_mulldrifter',
  never: 'mox41b_nevermaker', warp11: 'mox41_c11_chaos_warp', warp20: 'mox41b_c20_chaos_warp',
  elf: 'col_fdn_227', stone: 'c35_chromatic_lantern', aura: 'upd022_eoe_62',
  goblin: 'mox41b_goblin_matron', changeling: 'mox41b_c21_mutable_explorer',
  bolt: 'mox41_c11_lightning_bolt'
};
const land = { S:'mtg_plains', M:'mtg_island', N:'mtg_swamp', F:'mtg_mountain', V:'mtg_forest' };
function duel() {
  const g = new Duel({ seed: 46, players: [
    { name:'A', deck:Array(40).fill(land.N) }, { name:'B', deck:Array(40).fill(land.M) }
  ] });
  g.keep();
  g.s.active = 0; g.s.phase = 'main1';
  g.takeFx();
  return g;
}
function permanent(g, name, side = 0, owner = side, opts) {
  return g.enter(side, { ...g.mk(name), owner }, opts || {});
}
function hand(g, name) {
  const c = g.mk(name);
  g.P(0).hand.push(c);
  return c;
}
function mana(g, cost) {
  const p = parseCost(cost);
  for (const c of p.c) permanent(g, land[c]);
  for (let i = 0; i < p.g; i++) permanent(g, land.N);
}
function choice(g, kind, test) {
  const q = g.s.pending;
  assert.equal(q?.action.kind, kind);
  const index = q.choices.findIndex(test);
  assert(index >= 0, 'falta la opción del selector ' + kind);
  assert(!q.choices[index].disabled);
  assert(g.chooseExtra(index));
}
function target(g, c) {
  choice(g, 'tribalPermanentTarget', opt => opt.value.uid === c.uid);
}
function evoke(g, name, cost) {
  mana(g, cost);
  const c = hand(g, name);
  assert(g.playable(0, c.uid));
  assert(g.play(0, c.uid, []));
  if (g.s.pending?.action?.m === 'faces') {
    choice(g, 'mech', option => option.value === 'evoke');
  }
  return c;
}

{
  let g = duel();
  const selections = [g.mk(id.goblin), g.mk(id.changeling), g.mk(id.marshal), g.mk(id.goblin)];
  const other = g.mk(id.elf);
  g.P(0).lib = [selections[3], other, selections[1], selections[0], selections[2]];
  permanent(g, id.recruiter);
  g.flush();
  assert(!g.s.pending.choices.some(x => x.value === other.uid));
  choice(g, 'tribalRecruiter', x => x.value === selections[0].uid);
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  for (const selected of selections.slice(1)) choice(g, 'tribalRecruiter', x => x.value === selected.uid);
  assert.deepEqual(g.P(0).lib.map(c => c.uid), [...selections, other].map(c => c.uid));
  assert.deepEqual(g.takeFx().find(e => e.reason === 'goblinRecruiter')?.ids, selections.map(c => c.id));
}
{
  const g = duel();
  const goblin = g.mk(id.goblin);
  g.P(0).lib = [goblin];
  let shuffled = 0;
  g.shuffle = () => { shuffled++; };
  permanent(g, id.recruiter);
  g.flush();
  choice(g, 'tribalRecruiter', x => x.value === null);
  assert.equal(shuffled, 1);
  assert.equal(g.P(0).lib[0].uid, goblin.uid);
}

for (const pay of [true, false]) {
  let g = duel();
  if (pay) mana(g, '1F');
  const c = permanent(g, id.marshal);
  g.flush();
  assert.equal(g.creatures(0).filter(p => p.token).length, 1);
  g.startTurn(1);
  g.startTurn(0);
  assert.equal(g.s.pending.action.kind, 'tribalEcho');
  assert.equal(g.s.pending.choices[0].disabled, !pay);
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  choice(g, 'tribalEcho', x => x.value === pay);
  assert.equal(!!g.current(c), pay);
  assert.equal(g.creatures(0).filter(p => p.token).length, pay ? 1 : 2);
  if (pay) {
    assert.equal(g.lands(0).filter(p => p.tapped).length, 2);
    g.startTurn(1);
    g.startTurn(0);
    assert.equal(g.s.pending, null);
  }
}

for (const warp of [id.warp11, id.warp20]) {
  const g = duel();
  const stolen = permanent(g, id.elf, 1, 0);
  const top = g.mk(id.stone), spell = g.mk(id.bolt);
  g.P(0).lib = [top];
  g.P(1).lib = [spell];
  const shuffled = [];
  g.shuffle = zone => { shuffled.push(zone); };
  mana(g, '2F');
  const c = hand(g, warp);
  assert(g.play(0, c.uid, [stolen.uid]));
  assert.equal(shuffled.length, 1);
  assert.equal(shuffled[0], g.P(0).lib);
  assert(!g.current(stolen));
  assert.equal(g.find(top.uid)?.pl, 0);
  assert(g.P(0).lib.some(p => p.uid === stolen.uid));
  assert.deepEqual(g.P(1).lib, [spell]);
  assert(g.takeFx().some(e => e.reason === 'chaosWarp' && e.ids[0] === top.id));
}

{
  const g = duel(), spell = g.mk(id.bolt);
  const c = permanent(g, 'ct_goblin', 1, 1, { token: true });
  g.P(1).lib = [spell];
  let shuffled;
  g.shuffle = zone => { shuffled = zone; };
  g.op({ k:'mech', a:'mox41ChaosWarp' }, { pl:0, targets:[c.uid] });
  g.flush();
  assert.equal(shuffled, g.P(1).lib);
  assert.deepEqual(g.P(1).lib, [spell]);
  shuffled = null;
  g.op({ k:'mech', a:'mox41ChaosWarp' }, { pl:0, targets:[c.uid] });
  assert.equal(shuffled, null);
}

{
  const quantum = Object.values(CARDS).find(c => c.name === 'Quantum Reduction');
  assert(quantum);
  for (const hasCreature of [true,false]) {
    const g = duel(), victim = permanent(g, land.S, 1);
    const host = hasCreature ? permanent(g, id.elf, 0) : null;
    if (host) host.tkw.push('hexproof');
    const aura = g.mk(quantum.id);
    g.P(1).lib = [aura]; g.shuffle = () => {};
    g.op({k:'mech',a:'mox41ChaosWarp'},{pl:0,targets:[victim.uid]});
    if (host) {
      choice(g, 'tribalWarpAura', option => option.value === host.uid);
      assert.equal(g.find(aura.uid)?.attached.uid, host.uid);
    } else {
      assert.equal(g.s.pending, null);
      assert.equal(g.P(1).lib[0], aura);
    }
  }
}

{
  const g = duel(), own = permanent(g, id.stone), foe = permanent(g, id.stone, 1);
  const card = evoke(g, id.ingot, 'F');
  choice(g, 'tribalEvokeOrder', opt => opt.value);
  assert(g.find(card.uid), 'primero se fija el objetivo');
  target(g, own);
  assert(!g.find(own.uid));
  assert(g.find(foe.uid));
  assert(!g.find(card.uid));
  const died = g.takeFx().filter(e => e.t === 'die').map(e => e.uid);
  assert.deepEqual(died, [card.uid, own.uid]);
}
{
  const g = duel(), own = permanent(g, id.stone);
  mana(g, '4F');
  const card = hand(g, id.ingot);
  assert(g.play(0, card.uid, []));
  choice(g, 'mech', opt => opt.value === 'main');
  target(g, own);
  assert(!g.find(own.uid));
  assert(g.find(card.uid));
}
{
  const g = duel();
  const card = evoke(g, id.ingot, 'F');
  choice(g, 'tribalEvokeOrder', opt => !opt.value);
  assert(!g.s.pending);
  assert(!g.find(card.uid));
}

for (const sacFirst of [false,true]) {
  const g = duel();
  const c = evoke(g, id.aether, '1MM');
  choice(g, 'tribalEvokeOrder', opt => opt.value === sacFirst);
  assert.equal(g.s.pending.choices.length, 1);
  target(g, c);
  const p = g.P(0);
  assert.equal(p.grave.some(x => x.uid === c.uid), sacFirst);
  assert.equal(p.hand.some(x => x.uid === c.uid), !sacFirst);
}

{
  const g = duel();
  const enchant = Object.values(CARDS).find(c => c.name === 'Necroduality');
  assert(enchant);
  const e = permanent(g, enchant.id), a = permanent(g, id.stone, 1);
  const c = evoke(g, id.wisp, 'S');
  choice(g, 'tribalEvokeOrder', opt => !opt.value);
  assert(!g.s.pending.choices.some(x => x.value.uid === a.uid));
  target(g, e);
  assert(!g.find(c.uid));
  assert(!g.current(e));
  assert(g.current(a));
}

for (const destroy of [true,false]) {
  const g = duel(), own = permanent(g, id.stone);
  const c = evoke(g, id.breaker, '1V');
  choice(g, 'tribalEvokeOrder', opt => !opt.value);
  target(g, own);
  choice(g, 'tribalPermanentConfirm', opt => Boolean(opt.value) === destroy);
  assert.equal(!!g.current(own), !destroy);
  assert(!g.find(c.uid));
}

for (const sacrificeFirst of [true,false]) {
  const g = duel(), before = g.P(0).hand.length;
  const c = evoke(g, id.drifter, '2M');
  choice(g, 'tribalEvokeOrder', x => x.value === sacrificeFirst);
  assert.equal(g.P(0).hand.length, before + 2);
  assert(!g.find(c.uid));
}

for (const mode of ['evoke', 'bounce', 'exile']) {
  const g = duel(), victim = permanent(g, id.elf, 1, 0);
  let c;
  if (mode === 'evoke') c = evoke(g, id.never, '3M');
  else {
    c = permanent(g, id.never);
    if (mode === 'bounce') g.bounce(c);
    else g.exileFromPlay(c);
    g.flush();
  }
  target(g, victim);
  assert(!g.find(c.uid));
  assert.equal(g.P(0).lib[0]?.uid, victim.uid);
}

for (const [name, cost, counts] of [
  ['mox41b_c19_brightstone_ritual', 'F', [0, 1, 2]],
  ['mox41b_c19_battle_hymn', '1F', [0, 0, 2]]
]) {
  for (const [n, count] of counts.entries()) {
    const g = duel();
    if (n) permanent(g, 'ct_goblin', 1, 1, { token:true });
    if (n === 2) {
      permanent(g, 'ct_goblin', 0, 0, { token:true });
      permanent(g, id.elf);
    }
    mana(g, cost);
    const c = hand(g, name);
    assert(g.play(0, c.uid, []));
    assert.equal(g.P(0).manaPool?.F || 0, count, name);
  }
}

for (const side of [0, 1]) {
  const g = duel();
  permanent(g, 'ct_goblin', 0, 0, { token:true });
  permanent(g, id.elf);
  permanent(g, 'ct_goblin', 1, 1, { token:true });
  mana(g, 'F');
  const c = hand(g, 'mox41b_goblin_war_strike');
  assert.deepEqual(g.legal(0, CARDS[c.id], 0, []), ['P1','P0']);
  assert(g.play(0, c.uid, ['P'+side]));
  assert.equal(g.P(side).life, 19);
  assert.equal(g.P(1-side).life, 20);
}

for (const [name, amount] of [
  ['b1_tdc_205', 2], ['mox41b_goblin_instigator', 1],
  ['mox41b_c19_dragon_fodder', 2], ['mox41b_c19_krenko_s_command', 2]
]) {
  const g = duel();
  const d = CARDS[name];
  mana(g, d.cost);
  const c = hand(g, name);
  assert(g.play(0, c.uid, []));
  const tokens = g.P(0).field.filter(x => x.token);
  assert.equal(tokens.length, amount, name);
  for (const token of tokens) {
    assert.equal(token.pl, 0);
    assert(MR.hasSubtype(CARDS[token.id], 'Trasgo'));
    assert.equal(CARDS[token.id].el, 'F');
    const stats = g.stats(token);
    assert.equal(stats.p, 1);
    assert.equal(stats.t, 1);
  }
}

{
  const g = duel();
  const stock = [g.mk(id.elf), g.mk(id.goblin), g.mk(id.bolt)];
  g.P(1).hand = stock.slice();
  const c = evoke(g, 'mox41b_mournwhelk', '3N');
  choice(g, 'tribalEvokeOrder', opt => opt.value === true);
  assert(g.find(c.uid));
  choice(g, 'tribalDiscardTarget', opt => opt.value === 'P1');
  assert(!g.find(c.uid));
  assert.equal(g.s.pending.pl, 1);
  choice(g, 'tribalDiscardCards', opt => opt.value === stock[2].uid);
  assert.equal(g.P(1).hand.length, 3);
  choice(g, 'tribalDiscardCards', opt => opt.value === stock[0].uid);
  assert.deepEqual(g.P(1).hand, [stock[1]]);
  assert.deepEqual(g.P(1).grave, [stock[2], stock[0]]);
}

for (const mode of ['bounce', 'evoke', 'exile']) {
  const g = duel(), own = permanent(g, id.elf), foe = permanent(g, id.elf, 1);
  let body;
  if (mode === 'evoke') body = evoke(g, 'mox41b_night_incarnate', '3N');
  else {
    body = permanent(g, 'mox41b_night_incarnate');
    g.flush();
    assert(g.current(own) && g.current(foe));
    if (mode === 'bounce') g.bounce(body);
    else g.exileFromPlay(body);
    g.flush();
  }
  assert(!g.find(body.uid) && !g.current(own) && !g.current(foe));
}

{
  const g = duel(), oldHand = g.P(0).hand.length;
  const c = permanent(g, 'mox41b_nulldrifter');
  g.flush();
  assert.equal(g.P(0).hand.length, oldHand);
  assert(g.kw(c, 'flying'));
  const keep = permanent(g, id.elf, 1), paid = permanent(g, land.M, 1);
  c.sick = false;
  assert(g.declareAttackers(0, [c.uid]));
  assert.equal(g.s.pending.pl, 1);
  choice(g, 'tribalAnnihilator', opt => opt.value.uid === paid.uid);
  assert(g.current(keep));
  assert(g.P(1).grave.some(x => x.uid === paid.uid));
}

for (const countered of [false,true]) {
  const g = duel(), oldHand = g.P(0).hand.length;
  if (countered) {
    g.P(1).ai = true;
    const counter = CARDS.mox41_c10_counterspell;
    assert(MR.fxData(counter).counter || counter.col?.counter);
    g.P(1).hand = [g.mk(counter.id)];
    permanent(g, land.M, 1);
    permanent(g, land.M, 1);
  }
  const c = evoke(g, 'mox41b_nulldrifter', '2M');
  assert.equal(g.P(0).hand.length, oldHand + 2);
  assert(!g.find(c.uid));
  const events = g.takeFx();
  assert.equal(events.some(e => e.t === 'counter' && e.uid === c.uid), countered);
}
for (const [counter, price, coversCreature] of [
  ['mox41_c10_counterspell', 'MM', true],
  ['mox41_c14_counterspell', 'MM', true],
  ['mox41b_c18_counterspell', 'MM', true],
  ['col_m20_69', '1M', false]
]) {
  for (const [spell, type, targets] of [[id.elf, 'creature', []], [id.bolt, 'instant', ['P1']]]) {
    const g = duel();
    g.P(1).ai = true;
    const counterCard = g.mk(counter), cost = parseCost(price);
    g.P(1).hand = [counterCard];
    for (let i = 0; i < cost.g; i++) permanent(g, land.N, 1);
    for (const color of cost.c) permanent(g, land[color], 1);
    const cast = hand(g, spell), eligible = type === 'instant' || coversCreature;
    assert.equal(g.counterOptions(1, { pl:0, card:cast }).some(c => c.uid === counterCard.uid), eligible);
    g.s.stack = [{ pl:0, card:cast }];
    assert.equal(g.canCastFree(1, CARDS[counter]), eligible);
    g.s.stack = [];
    mana(g, CARDS[spell].cost);
    assert(g.play(0, cast.uid, targets));
    assert.equal(g.takeFx().some(e => e.t === 'counter' && e.uid === cast.uid), eligible);
    if (type === 'creature') assert.equal(!!g.find(cast.uid), !eligible);
    else assert.equal(g.P(1).life, eligible ? 20 : 17);
  }
}
console.log('OK revisión por carta: 24 IDs con pruebas de costes, objetivos, zonas, fichas y elecciones.');
