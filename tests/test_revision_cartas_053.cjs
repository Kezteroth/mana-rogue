const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, CARDS } = MR;
const cases = new Map();
function check(id, run) { assert(CARDS[id] && !cases.has(id), id); cases.set(id, run); }
const BLOOD = 'b3t_blood', CAT = 'ct_cat', SWAMP = 'mtg_swamp', DEATH = 'mox41_c13_voldaren_bloodcaster';
const MAJOR = 'mox41_c13_champion_of_dusk', NIGHT = 'col_fdn_186', DIRE = 'mox41_c13_vampire_of_the_dire_moon';
const ZEA = 'mox41_c13_dusk_legion_zealot', INTER = 'col_fdn_530', ART = 'mox41_c13_blood_artist';
const elf = 'col_fdn_227';
const BLOODLETTER = 'mox41_audit53_bloodletter';

function duel() {
  const g = new Duel({ seed: 53, players: [{ name: 'A', deck: Array(40).fill(SWAMP) },
    { name: 'B', deck: Array(40).fill('mtg_island') }] });
  g.keep();
  g.s.active = 0; g.s.phase = 'main1';
  g.P(0).hand = []; g.P(1).hand = [];
  return g;
}
function enter(g, id, pl = 0) { return g.enter(pl, g.mk(id), {}); }
function mana(g, n) { for (let i = 0; i < n; i++) enter(g, SWAMP); }
const field = (g, id, pl = 0) => g.P(pl).field.filter(c => c.id === id);
const ref = c => ({ uid: c.uid, instance: c.instance });
const totals = g => [g.P(0).life, g.P(1).life];
const inZone = (zone, uid, id) => zone.some(c => c.uid === uid && (!id || c.id === id));
function choose(g, kind, value) {
  const q = g.s.pending;
  assert.equal(q?.action.kind, kind);
  const k = q.choices.findIndex(c => c.value === value && !c.disabled);
  assert(k >= 0, 'Falta la opción ' + value);
  assert(g.choose(k));
}
function ability(g, c, k = 0, value) { return g.useAbility(c.pl, ref(c), k, value); }
function attack(g, ...cs) {
  for (const c of cs) c.sick = false;
  assert(g.declareAttackers(0, cs.map(c => c.uid)));
  g.flush();
}
function keywordCombat(id) {
  const g = duel(), a = enter(g, id), b = enter(g, MAJOR, 1);
  g.q.length = 0;
  assert(g.kw(a, 'deathtouch') && g.kw(a, 'lifelink'));
  if (id === NIGHT) b.tkw.push('reach');
  attack(g, a);
  assert(g.declareBlockers(1, { [a.uid]: [b.uid] }));
  g.combatDamage();
  assert(!g.find(b.uid));
  assert.deepEqual(totals(g), [20 + CARDS[id].p, 20]);
}

check(DEATH, id => {
  let g = duel();
  const v = enter(g, id);
  g.flush();
  assert.equal(field(g, 'c35t_bat22').length, 0);
  assert.equal(field(g, BLOOD).length, 0);
  g.createTokens(0, BLOOD, 4);
  const [allyToken] = g.createTokens(0, CAT, 1);
  const opposing = enter(g, elf, 1);
  g.die([allyToken, opposing]); g.flush();
  assert.equal(field(g, BLOOD).length, 4);
  const victim = enter(g, elf);
  g.die([victim]); g.flush();
  assert.equal(g.find(v.uid).id, id + '__b');
  assert.deepEqual(g.stats(g.find(v.uid)), { p: 3, t: 3 });
  assert.equal(MR.mv(id + '__b'), 2);
  assert(!MR.collectible(CARDS[id + '__b']));
  const [b] = field(g, BLOOD);
  const [opponentBlood] = g.createTokens(1, BLOOD, 1);
  assert(g.beginCombat(0));
  assert(!g.s.pending.choices.some(x => x.value === opponentBlood.uid));
  g = Duel.restore(g.s);
  choose(g, 'vamp53Blood', b.uid);
  const bat = g.find(b.uid);
  assert.equal(bat.id, BLOOD);
  assert(bat.token && g.isCreature(bat) && g.permanentType(bat, 'artifact') && g.hasType(bat, 'Murciélago'));
  assert(g.kw(bat, 'flying') && g.kw(bat, 'haste') && g.filterMatch({ color: 'N' }, CARDS[BLOOD], 0, bat));
  assert.deepEqual(g.stats(bat), { p: 2, t: 2 });
  g.cleanup(0);
  assert(g.isCreature(bat) && g.kw(bat, 'flying'));
  mana(g, 1);
  const discard = g.mk(SWAMP);
  g.P(0).hand = [discard];
  assert(ability(g, bat));
  assert(g.find(b.uid) && !g.find(b.uid).tapped);
  choose(g, 'vamp53Cost', null);
  assert(g.find(b.uid) && inZone(g.P(0).hand, discard.uid));
  assert(ability(g, bat));
  choose(g, 'vamp53Cost', discard.uid);
  assert(!g.find(b.uid) && inZone(g.P(0).grave, discard.uid));
  assert.equal(g.P(0).hand.length, 1);
  g.die([g.find(v.uid)]); g.flush();
  assert(inZone(g.P(0).grave, v.uid, id));
  assert.equal(field(g, BLOOD).length, 4);

  const h = duel();
  const front = enter(h, id);
  h.die([front]); h.flush();
  assert.equal(field(h, BLOOD).length, 1);
  h.createTokens(0, BLOOD, 3);
  const f = enter(h, id);
  h.createTokens(0, BLOOD, 1);
  h.sacrifice([field(h, BLOOD)[0]]); h.flush();
  assert.equal(f.id, id);
  h.createTokens(0, BLOOD, 1); h.flush();
  assert.equal(f.id, id + '__b');
});

for (const id of [ART, 'b1_j25_441']) check(id, id => {
  const g = duel(), a = enter(g, id), x = enter(g, elf, 1);
  g.die([a, x]); g.flush();
  assert.deepEqual(g.s.pending?.choices.map(c => c.value).sort(), ['P0', 'P1']);
  choose(g, 'vamp53Drain', 'P0');
  assert.deepEqual(totals(g), [20, 20]);
  choose(g, 'vamp53Drain', 'P1');
  assert.deepEqual(totals(g), [21, 19]);
  assert.equal(g.s.pending, null);
});

check(ZEA, id => {
  const g = duel(); enter(g, id); g.flush();
  assert.equal(g.P(0).hand.length, 1);
  assert.deepEqual(totals(g), [19, 20]);
});
check(NIGHT, id => { assert(CARDS[id].kw.includes('flying')); keywordCombat(id); });
check(DIRE, keywordCombat);

check('mox41_viscera_seer', id => {
  const g = duel(), c = enter(g, id), rival = enter(g, elf, 1);
  const top = g.mk(elf);
  g.P(0).lib.unshift(top);
  assert.equal(ability(g, c, 0, rival.uid), false);
  assert(g.find(rival.uid) && g.find(c.uid));
  assert(ability(g, c));
  choose(g, 'vamp53Cost', c.uid);
  assert(!g.find(c.uid) && g.s.avLastSac.uid === c.uid);
  assert.equal(g.s.pending.action.kind, 'b2_scry');
  const bottom = g.s.pending.choices.findIndex(o => /fondo/i.test(o.label));
  assert(bottom >= 0 && g.choose(bottom));
  assert.equal(g.P(0).lib.at(-1).uid, top.uid);
});

check('mox41_indulgent_aristocrat', id => {
  const g = duel(), a = enter(g, id), vamp = enter(g, DIRE), non = enter(g, elf), rival = enter(g, DIRE, 1);
  assert(g.kw(a, 'lifelink'));
  mana(g, 2);
  assert(!ability(g, a, 0, rival.uid));
  assert(!g.lands(0).some(x => x.tapped));
  assert(ability(g, a, 0, a.uid));
  assert(!g.find(a.uid) && g.s.avLastSac.uid === a.uid);
  assert.equal(vamp.counters, 1);
  assert.equal(non.counters + rival.counters, 0);
});

check('mox41_c13_vampire_cutthroat', id => {
  const g = duel(), a = enter(g, id), big = enter(g, MAJOR, 1), small = enter(g, DIRE, 1);
  assert(g.kw(a, 'lifelink') && g.kw(a, 'skulk'));
  assert(!g.canBlock(big, a) && g.canBlock(small, a));
  a.tp += 3;
  assert(g.canBlock(big, a));
});

for (const id of ['mox41_c13_zulaport_cutthroat', 'col_fdn_76']) check(id, id => {
  const g = duel(), c = enter(g, id);
  const [x] = g.createTokens(0, CAT, 1);
  g.die([enter(g, elf, 1)]); g.flush();
  assert.deepEqual(totals(g), [20, 20]);
  g.die([x, c]); g.flush();
  assert.deepEqual(totals(g), [22, 18]);
  // La pérdida de vida debe aplicar los efectos que duplican pérdida, incluso sin daño.
  const h = duel(), source = enter(h, id);
  enter(h, BLOODLETTER); h.flush();
  h.die([source]); h.flush();
  assert.deepEqual(totals(h), [21, 18]);
});

check('mox41_vampiric_rites', id => {
  const g = duel(), a = enter(g, id), own = enter(g, elf), rival = enter(g, elf, 1);
  mana(g, 2);
  assert(!ability(g, a, 0, rival.uid));
  assert(ability(g, a));
  choose(g, 'vamp53Cost', null);
  assert(g.find(own.uid) && g.lands(0).every(c => !c.tapped));
  assert(ability(g, a));
  choose(g, 'vamp53Cost', own.uid);
  assert(!g.find(own.uid) && g.s.avLastSac.uid === own.uid);
  assert.deepEqual(totals(g), [21, 20]);
  assert.equal(g.P(0).hand.length, 1);
});

check(INTER, id => {
  const g = duel(), a = enter(g, DIRE, 1), b = enter(g, id);
  assert(g.kw(b, 'flying') && !g.canBlock(b, a));
});

check('b1_j25_125', id => {
  const g = duel();
  enter(g, BLOODLETTER);
  const a = enter(g, id); g.flush();
  assert(g.kw(a, 'flying'));
  assert.deepEqual(totals(g), [21, 18]);
});

check('mox41_oathsworn_vampire', id => {
  let g = duel(), a = enter(g, id);
  assert(a.tapped);
  g.die([a]); g.flush(); mana(g, 2);
  assert(!g.canCastGrave(0, a.uid));
  g.gain(0, 1); g.flush();
  g = Duel.restore(g.s);
  assert(g.canCastGrave(0, a.uid) && g.castGrave(0, a.uid));
  assert(g.find(a.uid).tapped && !inZone(g.P(0).grave, a.uid));
});

check('mox41_vicious_conquistador', id => {
  const g = duel(), a = enter(g, id);
  assert.equal(g.P(1).life, 20);
  attack(g, a);
  assert.deepEqual(totals(g), [20, 19]);
});

check('mox41_marauding_blight_priest', id => {
  const g = duel(); enter(g, id);
  g.gain(0, 4); g.flush();
  assert.deepEqual(totals(g), [24, 19]);
  g.gain(1, 3); g.gain(0, 1); g.flush();
  assert.deepEqual(totals(g), [25, 21]);
});

check('mox41_cutthroat_contender', id => {
  const g = duel(), a = enter(g, id);
  assert(ability(g, a));
  assert.equal(g.stats(a).p, 2);
  assert.deepEqual(totals(g), [19, 20]);
  assert(!ability(g, a));
  g.cleanup(0);
  assert.equal(g.stats(a).p, 1);
  g.P(0).life = 1;
  assert(ability(g, a));
  assert.equal(g.s.winner, 1);
});

check('mox41_c13_vampire_gourmand', id => {
  for (const sacrifice of [true, false]) {
    const g = duel(), a = enter(g, id), own = enter(g, elf), rival = enter(g, DIRE, 1);
    attack(g, a);
    assert.equal(g.P(0).hand.length, 0);
    assert(!g.s.pending?.choices.some(x => x.value === a.uid || x.value === rival.uid));
    choose(g, 'vamp53Gourmand', sacrifice ? own.uid : null);
    assert.equal(!!g.find(own.uid), !sacrifice);
    assert.equal(g.P(0).hand.length, sacrifice ? 1 : 0);
    assert.equal(g.canBlock(rival, a), !sacrifice);
    assert.deepEqual(totals(g), [20, 20]);
  }
});

check('mox41_c13_vito_thorn_of_the_dusk_rose', id => {
  const g = duel(), a = enter(g, id), ally = enter(g, elf), rival = enter(g, elf, 1);
  mana(g, 5);
  assert(ability(g, a));
  g.flush();
  assert(g.kw(a, 'lifelink') && g.kw(ally, 'lifelink') && !g.kw(rival, 'lifelink'));
  g.gain(0, 3); g.flush();
  assert.deepEqual(totals(g), [23, 17]);
});

check('mox41_defiant_bloodlord', id => {
  const g = duel(), a = enter(g, id), b = enter(g, id);
  assert(g.kw(a, 'flying') && g.kw(b, 'flying'));
  g.gain(0, 3); g.flush();
  assert.deepEqual(totals(g), [23, 14]);
});

check('mox41_yahenni_undying_partisan', id => {
  const g = duel(), a = enter(g, id), own = enter(g, elf), rival = enter(g, DIRE, 1);
  assert(g.kw(a, 'haste') && !ability(g, a, 0, a.uid));
  g.die([rival]); g.flush();
  assert.equal(a.counters, 1);
  assert(ability(g, a));
  choose(g, 'vamp53Cost', own.uid);
  assert(g.s.avLastSac.uid === own.uid && g.kw(a, 'indestructible'));
  assert.equal(a.counters, 1);
  g.cleanup(0);
  assert(!g.kw(a, 'indestructible'));
});

check(MAJOR, id => {
  const g = duel();
  for (let i = 0; i < 5; i++) enter(g, DIRE);
  enter(g, DIRE, 1); enter(g, elf);
  enter(g, id); g.flush();
  assert.equal(g.P(0).hand.length, 6);
  assert.deepEqual(totals(g), [14, 20]);
});

check('mox41_sanctum_seeker', id => {
  const g = duel(), a = enter(g, id), b = enter(g, DIRE), e = enter(g, elf);
  enter(g, 'mox41_marauding_blight_priest');
  attack(g, a, b, e);
  assert.deepEqual(totals(g), [22, 16]);
});

check('mox41_vraan_executioner_thane', id => {
  const g = duel(), v = enter(g, id);
  g.die([enter(g, elf, 1)]); g.flush();
  assert.deepEqual(totals(g), [20, 20]);
  g.die([enter(g, elf), enter(g, elf)]); g.flush();
  g.die([enter(g, elf)]); g.flush();
  assert.deepEqual(totals(g), [22, 18]);
  g.startTurn(1);
  g.die([enter(g, elf), v]); g.flush();
  assert.deepEqual(totals(g), [24, 16]);
});

assert.equal(cases.size, 25);
const failures = [];
CARDS[BLOODLETTER] = { ...CARDS[DIRE], id: BLOODLETTER, name: 'Bloodletter of Aclazotz (fixture)', mech: { bloodletter35: true } };
for (const [id, run] of cases) {
  try { run(id); }
  catch (e) { failures.push(id); console.error(id + ': ' + (process.env.MR_AUDIT_LOADER ? e.message.split('\n')[0] : e.stack)); }
}
delete CARDS[BLOODLETTER];
assert.equal(failures.length, 0, 'Fallos ' + failures.length + '/25: ' + failures.join(', '));
console.log('OK v0.2.53: 25 IDs de Vampiros, Sangre, sacrificios y pérdida de vidas.');
