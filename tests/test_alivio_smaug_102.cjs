'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { CARDS, Run, cardColorsOf } = require('./load.cjs');

function atGate(hearts = 2, act = 0, rush = true) {
  const run = Run.create('pantlaza', 1000, { rush });
  if (rush) {
    run.deck = run.col.filter(({ id }) => CARDS[id].type !== 'land').slice(0, run.deckSize).map(({ k }) => k);
  } else Run.useClassicDeck(run);
  assert.ok(Run.deckValid(run), 'la prueba necesita un mazo legal');
  if (act) { run.act = act; run.map = Run.genMap(run, act); }
  const { id } = run.map.nodes.find(n => n.type === 'boss');
  run.reveal = []; run.firstDeck = false;
  // Arrancamos en el nodo anterior, no damos victorias artificiales ni modificamos al jefe.
  run.pos = run.map.nodes.find(n => n.next.includes(id)).id;
  run.hearts = hearts;
  return { run, id };
}

test('oferta determinista, carta útil no premium, opciones gratis excluyentes y persistencia', () => {
  const { run, id } = atGate();
  const deck = run.deck.slice(), state = JSON.stringify(run), gold = run.gold;
  const offer = Run.alivioSmaug(run, id);
  assert.ok(offer.heal && offer.card);
  assert.deepEqual(Run.alivioSmaug(JSON.parse(state), id), offer);
  assert.equal(JSON.stringify(run), state, 'previsualizar no cambia semilla, colección ni estado');
  const card = CARDS[offer.card];
  const colors = new Set(Run.deckIds(run).flatMap(cid => cardColorsOf(CARDS[cid])));
  assert.ok(cardColorsOf(card).length === 0 || cardColorsOf(card).some(c => colors.has(c)));
  assert.ok(Run.hasManaForAlivio102(run, card));
  assert.ok(card.r <= 2 && !card.mythic);
  assert.equal(Run.enter(run, id), false, 'no se salta silenciosamente una decisión disponible');
  const existing = Run.owned(run, card.id);
  assert.deepEqual(Run.takeAlivioSmaug(run, id, 'card'), { choice: 'card', card: card.id });
  assert.deepEqual(run.deck, deck, 'la ayuda no cambia el mazo del jugador');
  assert.equal(run.hearts, 2);
  assert.equal(run.gold, gold);
  assert.equal(Run.owned(run, card.id), existing + 1);
  const reload = Run.migrate(JSON.parse(JSON.stringify(run)));
  assert.equal(Run.takeAlivioSmaug(reload, id, 'heal'), null, 'recargar no permite tomar la otra opción');
  assert.equal(Run.enter(reload, id), true);
  reload.state = 'map'; reload.node = null; reload.hearts = 1;
  assert.equal(Run.alivioSmaug(reload, id), null, 'volver tras perder no repone la oferta');
  assert.equal(Run.enter(reload, id), true, 'un reintento normal sigue permitido');
});

test('aliento restaura exactamente 1; tope, declinar y sin opciones no bloquean', () => {
  const { run, id } = atGate(1);
  const oldSize = run.col.length;
  assert.ok(Run.takeAlivioSmaug(run, id, 'heal'));
  assert.equal(run.hearts, 2);
  assert.equal(run.col.length, oldSize);
  assert.equal(Run.takeAlivioSmaug(run, id, 'heal'), null);
  const full = atGate(3);
  assert.equal(Run.alivioSmaug(full.run, full.id).heal, false);
  assert.equal(Run.takeAlivioSmaug(full.run, full.id, 'heal'), null);
  assert.equal(Run.takeAlivioSmaug(full.run, full.id, 'skip').choice, 'skip');
  assert.equal(Run.enter(full.run, full.id), true);
  const unavailable = atGate(3), max = Run.maxCopies;
  try {
    Run.maxCopies = () => 0;
    assert.deepEqual(Run.alivioSmaug(unavailable.run, unavailable.id), { heal: false, card: null });
    assert.equal(Run.takeAlivioSmaug(unavailable.run, unavailable.id, 'card'), null);
    assert.equal(Run.enter(unavailable.run, unavailable.id), true, 'sin opciones se va directo al duelo');
    assert.equal(unavailable.run.alivioSmaug102.choice, 'skip');
  } finally { Run.maxCopies = max; }
});

test('los demás actos, modo clásico, ruta inaccesible y mazo inválido no ven el piloto', () => {
  for (const act of [1, 2]) {
    const { run, id } = atGate(1, act);
    assert.equal(Run.alivioSmaug(run, id), null);
    assert.equal(Run.enter(run, id), true);
  }
  const classic = atGate(1, 0, false);
  assert.equal(Run.alivioSmaug(classic.run, classic.id), null);
  assert.equal(Run.enter(classic.run, classic.id), true);
  const { run, id } = atGate();
  run.deck.pop();
  assert.equal(Run.alivioSmaug(run, id), null);
  assert.equal(Run.enter(run, id), false);
  const remote = atGate(); remote.run.pos = null;
  assert.equal(Run.alivioSmaug(remote.run, remote.id), null);
  assert.equal(Run.takeAlivioSmaug(remote.run, remote.id, 'heal'), null);
});

test('el mazo de tierras Rush debe cubrir los símbolos normales y al menos una rama de cada híbrido', () => {
  const { run, id } = atGate();
  run.basics = { S: 1, M: 0, N: 0, F: 0, V: 1 };
  assert.ok(Run.hasManaForAlivio102(run, { cost: '1[SM]' }));
  assert.ok(Run.hasManaForAlivio102(run, { cost: '1M', hybridCost: [['S', 'M']] }));
  assert.ok(Run.hasManaForAlivio102(run, { cost: 'S[SV]' }));
  assert.equal(Run.hasManaForAlivio102(run, { cost: 'SS' }), false);
  assert.equal(Run.hasManaForAlivio102(run, { cost: 'SF' }), false);
  assert.equal(Run.hasManaForAlivio102(run, { cost: '2[SM]' }), false);
  const offer = Run.alivioSmaug(run, id);
  assert.ok(offer.card && Run.hasManaForAlivio102(run, CARDS[offer.card]));
});
