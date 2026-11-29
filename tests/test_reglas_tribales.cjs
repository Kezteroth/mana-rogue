const assert = require('node:assert/strict');
const MR = require('./load.cjs');
const { Duel, CARDS } = MR;

const NOVA = 'mox41b_nova_chaser';
const LACKEY = 'mox41b_goblin_lackey';
const MATRON = 'mox41b_goblin_matron';
const INSTIGATOR = 'mox41b_goblin_instigator';
const CHANGELING = 'mox41b_c21_mutable_explorer';
const ELF = 'col_fdn_227';

function duel(ai = false) {
  const g = new Duel({ seed: 45, players: [
    { name: 'A', deck: Array(40).fill('mtg_swamp') },
    { name: 'B', deck: Array(40).fill('mtg_island'), ai }
  ] });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  g.takeFx();
  return g;
}

function pick(g, eligible) {
  assert(g.s.pending, 'Falta el selector de la habilidad');
  const i = g.s.pending.choices.findIndex(eligible);
  assert(i >= 0, 'Falta la opción esperada');
  assert(g.chooseExtra(i));
}

function ready(g, id, pl = 0) {
  const c = g.enter(pl, g.mk(id), {});
  g.flush();
  return c;
}

function combat(g, attacker, blocker) {
  attacker.sick = false;
  assert(g.declareAttackers(0, [attacker.uid]));
  assert(g.declareBlockers(1, blocker ? { [attacker.uid]: [blocker.uid] } : {}));
  assert(g.combatDamage());
}

{
  let g = duel();
  const elemental = ready(g, CHANGELING), elf = ready(g, ELF);
  const enemy = g.enter(1, g.mk('mox41b_catalyst_elemental'), {});
  g.flush();
  const nova = ready(g, NOVA);
  assert.equal(g.s.pending.action.kind, 'tribalChampion');
  assert.deepEqual(g.s.pending.choices.map(c => c.value?.uid ?? null), [elemental.uid, null]);
  assert(g.current(elf));
  assert(g.current(enemy));

  // El selector y el vínculo sobreviven a restauraciones independientes.
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, c => c.value?.uid === elemental.uid);
  assert(!g.current(elemental));
  assert(g.P(0).exile.some(c => c.uid === elemental.uid));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.bounce(g.current(nova));
  g.flush();
  const back = g.find(elemental.uid);
  assert(back && !g.current(elemental));
  assert.equal(back.pl, 0);
  assert(!g.P(0).exile.some(c => c.uid === elemental.uid));
}

{
  const g = duel();
  const nova = ready(g, NOVA);
  assert.equal(g.s.pending, null);
  assert(!g.current(nova));
  assert(g.P(0).grave.some(c => c.uid === nova.uid));
}

{
  const g = duel(), elemental = ready(g, 'mox41b_catalyst_elemental');
  const nova = ready(g, NOVA);
  pick(g, c => c.value === null);
  assert(g.current(elemental));
  assert(g.P(0).grave.some(c => c.uid === nova.uid));
}

{
  const g = duel();
  const token = g.enter(0, g.mk('mox41_tok_elem44'), { token: true });
  const nova = ready(g, NOVA);
  pick(g, c => c.value?.uid === token.uid);
  g.exileFromPlay(nova);
  g.flush();
  assert(!g.current(token));
  assert(!g.P(0).exile.some(c => c.uid === token.uid));
}

{
  const g = duel(), elemental = ready(g, 'mox41b_catalyst_elemental');
  const nova = ready(g, NOVA);
  const field = g.P(0).field;
  field.splice(field.indexOf(nova), 1);
  g.P(1).field.push(nova);
  nova.pl = 1;
  g.flush();
  assert.equal(g.s.pending.action.kind, 'tribalChampion');
  pick(g, c => c.value?.uid === elemental.uid);
  g.sacrifice([nova]);
  g.flush();
  assert.equal(g.find(elemental.uid)?.pl, 0);
  assert.equal(g.P(1).field.length, 0);
}

{
  const g = duel(), elemental = ready(g, 'mox41b_catalyst_elemental');
  const nova = g.enter(0, g.mk(NOVA), {});
  g.exileFromPlay(nova);
  g.flush();
  pick(g, c => c.value?.uid === elemental.uid);
  assert(!g.find(elemental.uid));
  assert(g.P(0).exile.some(c => c.uid === elemental.uid));
  assert(!g.s.championLinks?.length);
}

{
  const g = duel(), lackey = ready(g, LACKEY);
  const goblin = g.mk(INSTIGATOR), changeling = g.mk(CHANGELING), elf = g.mk(ELF);
  g.P(0).hand = [goblin, changeling, elf];
  combat(g, lackey);
  assert.equal(g.P(1).life, 19);
  assert.deepEqual(g.s.pending.choices.map(c => c.value), [goblin.uid, changeling.uid, null]);
  pick(g, c => c.value === goblin.uid);
  assert(g.find(goblin.uid));
  assert(g.P(0).field.some(c => c.token && MR.hasSubtype(CARDS[c.id], 'Trasgo')));
  assert(!g.takeFx().some(e => e.t === 'cast' && e.uid === goblin.uid));
  assert(g.P(0).hand.some(c => c.uid === changeling.uid));
}

{
  const g = duel(), lackey = ready(g, LACKEY), blocker = ready(g, ELF, 1);
  g.P(0).hand = [g.mk(INSTIGATOR)];
  combat(g, lackey, blocker);
  assert.equal(g.P(1).life, 20);
  assert.equal(g.s.pending, null);
}

{
  const g = duel(), lackey = ready(g, LACKEY);
  const goblin = g.mk(INSTIGATOR);
  g.P(0).hand = [goblin];
  g.s.fogTurn = g.s.turn;
  combat(g, lackey);
  assert.equal(g.P(1).life, 20);
  assert.equal(g.s.pending, null);
  // El efecto exige daño efectivo, de combate o por otro medio. Niebla no bloquea el segundo.
  g.damageToPlayer(1, 1, 0, lackey);
  g.flush();
  assert.equal(g.P(1).life, 19);
  pick(g, c => c.value === null);
  assert(g.P(0).hand.includes(goblin));
}

{
  const g = duel(true), lackey = ready(g, LACKEY, 1);
  const goblin = g.mk(INSTIGATOR);
  g.P(1).hand = [goblin];
  g.damageToPlayer(0, 1, 1, lackey);
  g.flush();
  assert(g.find(goblin.uid));
  assert.equal(g.s.pending, null);
}

{
  const g = duel(), goblin = g.mk(INSTIGATOR), elf = g.mk(ELF);
  const library = [goblin, elf];
  g.P(0).lib = library.slice();
  ready(g, MATRON);
  pick(g, c => c.value === null);
  assert.deepEqual(g.P(0).lib, library);
  ready(g, MATRON);
  pick(g, c => c.value === true);
  assert.deepEqual(g.s.pending.choices.map(c => c.value), [goblin.uid, null]);
  pick(g, c => c.value === goblin.uid);
  assert(g.P(0).hand.includes(goblin));
  assert(g.takeFx().some(e => e.t === 'reveal' && e.ids.includes(goblin.id)));
}

// No One Left Behind: el descuento se calcula antes de pagar, a partir de su objetivo.
for (const [creature, mana] of [[ELF, 2], [NOVA, 5]]) {
  const g = duel();
  const reanimation = g.mk('mox41b_c21_no_one_left_behind'), target = g.mk(creature);
  const wrongZone = g.mk(ELF), wrongType = g.mk('mtg_swamp');
  g.P(0).hand = [reanimation];
  g.P(0).grave = [target, wrongType];
  g.P(1).grave = [wrongZone];
  if (creature === NOVA) ready(g, 'mox41b_catalyst_elemental');
  for (let n = 0; n < mana; n++) ready(g, 'mtg_swamp');
  const d = CARDS[reanimation.id];
  assert.deepEqual(g.legal(0, d, 0, []), [target.uid]);
  assert.equal(g.spellCost(0, d, { zone: 'hand', targets: [target.uid] }).g, mana - 1);
  assert(g.playable(0, reanimation.uid));
  assert(g.play(0, reanimation.uid, [target.uid]));
  if (creature === NOVA) pick(g, c => c.value !== null);
  assert(g.find(target.uid));
  assert.equal(g.lands(0).filter(c => c.tapped).length, mana);
  assert.equal(g.P(0).hand.length, 0);
}

const packs = Object.values(MR.PACKS).filter(p => /^c\d+$/.test(p.id));
const catalog = new Set(packs.flatMap(p => Object.values(MR.packLists(p)).flat()));
for (const id of catalog) {
  const d = CARDS[id], text = d.oracle || d.text || d.tx || '';
  if (/champion (?:a|an) [a-z]/i.test(text)) {
    assert(d.etb?.some(op => op.k === 'tribal' && op.a === 'champion'), d.name + ': falta programar Champion');
  }
}

console.log('OK Champion, Goblin Lackey y Goblin Matron: resolución, elecciones, zonas, prevención, IA y guardados.');

