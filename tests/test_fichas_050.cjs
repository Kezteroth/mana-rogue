const assert = require('node:assert/strict');
const MR = require('./load.cjs');
const { CARDS, Duel } = MR;
const MAGE = 'mox41_c14_coruscation_mage', CHILD = 'token_coruscation_mage';
const MOUNTAIN = 'mtg_mountain', ISLAND = 'mtg_island', ELF = 'col_fdn_227';

function duel() {
  const g = new Duel({ seed: 50, players: [{ name: 'A', deck: Array(40).fill(MOUNTAIN) },
    { name: 'B', deck: Array(40).fill(ISLAND) }] });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  g.P(0).hand = [];
  g.P(1).hand = [];
  return g;
}

function play(g, id, targets = []) {
  const card = g.mk(id);
  g.P(0).hand.push(card);
  assert(g.play(0, card.uid, targets));
  return card;
}

assert.equal(CARDS[MAGE].offspringTokenId, CHILD);
assert.equal(CARDS[CHILD].mech.spellBurn35, 1);
assert.equal(MR.mech.of(CARDS[CHILD]).offspring, undefined);
for (const { available, pay, count } of [
  { available: 2, pay: false, count: 0 },
  { available: 5, pay: false, count: 0 },
  { available: 5, pay: true, count: 1 }
]) {
  let g = duel();
  for (let k = 0; k < available; k++) g.enter(0, g.mk(MOUNTAIN));
  const mage = play(g, MAGE);
  if (available === 5) {
    assert.equal(g.s.pending?.action.m, 'offspring');
    g = Duel.restore(g.s);
    const ix = g.s.pending.choices.findIndex(c => c.value === pay);
    assert(ix >= 0 && g.chooseExtra(ix));
  }
  const tokens = g.P(0).field.filter(c => c.id === CHILD && c.token);
  assert.equal(tokens.length, count);
  assert.deepEqual(g.stats(g.find(mage.uid)), { p: 2, t: 2 });
  if (count) {
    assert.deepEqual(g.stats(tokens[0]), { p: 1, t: 1 });
    assert.equal(CARDS[tokens[0].id].cost, '1F');
    assert.equal(g.P(0).field.filter(c => c.id === MAGE).length, 1);
    play(g, 'mox41_c11_lightning_bolt', ['P1']);
    assert.equal(g.P(1).life, 15, 'Las dos Nutrias suman dos disparos al instantáneo de tres daños');
  }
}

{
  const g = duel(), old = g.enter(0, g.mk(MAGE), { token: true });
  old.offspringToken = true;
  old.c35BasePT = { p: 1, t: 1 };
  const restored = Duel.restore(g.s), c = restored.find(old.uid);
  assert.equal(c.id, CHILD);
  assert.equal(c.token, true);
  assert.deepEqual(restored.stats(c), { p: 1, t: 1 });
}

for (const [spell, token, pt, colors] of [
  ['mox41_resculpt', 'mox41_tok_elem44', 4, 'MF'],
  ['mox41_rapid_hybridization', 'mox41_tok_frog_lizard', 3, 'V']
]) {
  const g = duel();
  g.enter(0, g.mk(ISLAND));
  g.enter(0, g.mk(MOUNTAIN));
  const target = g.enter(1, g.mk(ELF));
  play(g, spell, [target.uid]);
  const created = g.P(1).field.find(c => c.id === token && c.token);
  assert(created);
  assert.deepEqual(g.stats(created), { p: pt, t: pt });
  assert.equal(CARDS[created.id].el, colors);
  assert(!g.P(0).field.some(c => c.id === token));
  assert.notEqual(CARDS[created.id].faceKind === 'official' && CARDS[created.id].faceImage,
    CARDS[spell].faceImage);
}

for (const [id, spec] of Object.entries(MR.IMPRESIONES_FICHAS)) {
  assert(CARDS[id].token && !CARDS[id].b2Face, id);
  const art = MR.FICHAS_SCRYFALL[id];
  if (art) {
    assert.equal(CARDS[id].faceKind, 'official');
    assert.match(art.faceImage, /^art\/cards\/scryfall-tokens\//);
    if (spec.set) assert.deepEqual(art.printing, { set: spec.set.toUpperCase(), number: spec.number });
  } else {
    assert.equal(CARDS[id].faceKind, 'token-summary');
    assert.equal(CARDS[id].tokenArtPending, true);
  }
}
assert.equal(CARDS.mox41_tok_lizard88.faceImage, CARDS.upd022_lizard.faceImage);
assert.equal(CARDS.mox41_tok_mutagen.faceImage, CARDS.b3t_mutagen.faceImage);
assert.equal(CARDS.mox41_tok_zombie_army.faceImage, CARDS.b2t_army.faceImage);
console.log('OK fichas: Descendencia, recuperación del guardado, Resculpt, Rapid Hybridization y catálogo de arte.');
