'use strict';
// Expedición v0.2.102: carga el mismo catálogo y motor que assets/index.html.
// Las partidas se construyen en memoria y el DOM usa almacenamiento desechable.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const M = require('./load.cjs');
const { Run, CARDS, PACKS, RELICS, ELS } = M;
const general = Object.values(CARDS).filter(d => M.collectible(d) && !d.exclusive &&
  !d.retired && !d.adventureOf && !d.backOf && d.type !== 'land');
const fits = (d, colors) => M.parseCost(d.cost || '').c.every(x => [].concat(x).some(e => colors.includes(e) || e === 'C'));
const red = general.filter(d => M.parseCost(d.cost).c.length && M.parseCost(d.cost).c.every(x => x === 'F'));
const green = general.filter(d => M.parseCost(d.cost).c.length && M.parseCost(d.cost).c.every(x => x === 'V'));
const baseFixture = JSON.stringify(Run.create('doom', 102, { rush: true }));
function fixture(seed = 102, reserve = 0) {
  const r = JSON.parse(baseFixture);
  r.seed = seed;
  r.reveal = []; r.firstDeck = false;
  r.col = []; r.deck = []; r.basics = { S:0, M:0, N:0, F:6, V:4 }; r.gold = 60;
  red.slice(0, 18).concat(green.slice(0, 2)).forEach(d => r.deck.push(Run.addCard(r, d.id).k));
  [...red, ...green].filter(d => d.r <= 2 && !Run.owned(r, d.id)).slice(0, reserve)
    .forEach(d => Run.addCard(r, d.id));
  assert.ok(Run.deckValid(r));
  return r;
}
function enter(r, kind) {
  const id = Run.available(r)[0];
  const n = Run.node(r, id);
  Object.assign(n, { type: ['forge', 'lands', 'sanctuary'].includes(kind) ? kind : 'event', eventKind: kind });
  assert.equal(Run.enter(r, id), true);
  assert.equal(r.state, 'event');
  return r.event;
}
const borrow = (obj, key, fn, run) => {
  const save = obj[key]; obj[key] = fn;
  try { return run(); } finally { obj[key] = save; }
};
function legal(r) {
  assert.ok(Run.deckValid(r));
  assert.equal(new Set(r.deck).size, r.deck.length);
  for (const id of Run.deckIds(r)) assert.ok(Run.inDeck(r, id) <= Run.maxCopies(r), id);
}

test('Forja cambia proporciones sin crear tierras ni alterar el mazo', () => {
  const r = fixture(), ev = enter(r, 'forge');
  r.basics = { S:10, M:0, N:0, F:0, V:0 };
  const deck = r.deck.slice();
  assert.equal(Run.resolveEvent(r, 'rebalance').ok, true);
  assert.equal(Run.basicsCount(r), 10);
  assert.equal(r.basics.S, 0);
  assert.ok(r.basics.F > r.basics.V && r.basics.V > 0);
  assert.deepEqual(r.deck, deck);
  assert.equal(r.resolvedEvents[ev.nodeId].action, 'rebalance');
  legal(r);
});
test('Forja reparte híbridos sin duplicar demanda; sin demanda respeta básicas', () => {
  const hybrid = general.find(d => M.parseCost(d.cost).c.some(x => Array.isArray(x) && x.every(e => ELS.includes(e))) &&
    M.parseCost(d.cost).c.length === 1);
  assert.ok(hybrid);
  const r = fixture(), [a,b] = M.parseCost(hybrid.cost).c[0];
  r.deck = [Run.addCard(r, hybrid.id).k];
  let alloc = Run.basicRebalance(r);
  assert.equal(alloc[a], 5); assert.equal(alloc[b], 5);
  r.deck = [];
  alloc = Run.basicRebalance(r);
  assert.deepEqual(alloc, r.basics);
});
test('Santuario sin reemplazo no cobra ni pierde la carta ni resuelve', () => {
  const r = fixture(), ev = enter(r, 'sanctuary');
  const snap = JSON.stringify(r);
  assert.equal(Run.resolveEvent(r, 'remove', r.deck[0]).ok, false);
  assert.equal(JSON.stringify(r), snap);
  assert.equal(r.event, ev);
});
test('Santuario paga solo una vez, cambia por una reserva y conserva el cupo', () => {
  const r = fixture(102, 2), ev = enter(r, 'sanctuary');
  const key = r.deck[0], gold = r.gold, before = r.col.length;
  assert.equal(Run.resolveEvent(r, 'remove', key).ok, true);
  assert.equal(r.col.length, before - 1);
  assert.ok(!r.col.some(e => e.k === key));
  assert.equal(r.gold, gold + ev.removeGold);
  assert.equal(Run.resolveEvent(r, 'remove', key).ok, false);
  // A replayed/stale event cannot credit the same node again.
  r.event = { ...ev, resolved: false }; const other = r.col.find(e => !r.deck.includes(e.k));
  assert.equal(Run.resolveEvent(r, 'remove', other.k).ok, false);
  assert.ok(r.col.some(e => e.k === other.k));
  assert.equal(r.gold, gold + ev.removeGold);
  legal(r);
});
test('Santuario transforma al reemplazo elegido, sin permitir ofertas falsas', () => {
  const r = fixture(), ev = enter(r, 'sanctuary');
  const k = r.deck.find(k => Run.eventTransformChoices(r, k).length);
  assert.ok(k);
  const options = Run.eventTransformChoices(r, k);
  assert.ok(options.length <= 3 && options.every(id => fits(CARDS[id], 'FV')));
  const before = JSON.stringify(r);
  assert.equal(Run.resolveEvent(r, 'transform', k, 'no-existe').ok, false);
  assert.equal(JSON.stringify(r), before);
  assert.equal(Run.resolveEvent(r, 'transform', k, options[0]).ok, true);
  assert.equal(r.resolvedEvents[ev.nodeId].to, options[0]);
  assert.ok(!r.col.some(e => e.k === k));
  assert.ok(Run.deckIds(r).includes(options[0]));
  legal(r);
});
test('Altar reemplaza directamente una carta activa sin necesitar reserva', () => {
  const r = fixture(), ev = enter(r, 'altar');
  const next = ev.cards[0], k = r.deck[0];
  const snapshot = JSON.stringify(r);
  assert.equal(Run.resolveEvent(r, 'sacrifice', k, 'inválida').ok, false);
  assert.equal(JSON.stringify(r), snapshot);
  assert.equal(Run.resolveEvent(r, 'sacrifice', k, next).ok, true);
  assert.equal(Run.deckIds(r)[0], next);
  legal(r);
});
test('Sujeto bloquea apuestas sin reemplazo antes de sortear; resultado negativo real y sin duplicar el pago', () => {
  const r = fixture(), ev = enter(r, 'shadow_dealer');
  const entry = r.col[0]; entry.id = red.find(d => d.mythic).id;
  assert.equal(Run.resolveEvent(r, 'accept').ok, true);
  const before = JSON.stringify(r);
  assert.ok(!Run.mythicColEntries(r).some(x => x.k === entry.k));
  assert.equal(Run.resolveEvent(r, 'bet', entry.k).ok, false);
  assert.equal(JSON.stringify(r), before);
  Run.addCard(r, green[18].id);
  assert.ok(Run.mythicColEntries(r).some(x => x.k === entry.k));
  const gold = r.gold;
  assert.equal(borrow(Run, 'rnd', () => 0.99, () => Run.resolveEvent(r, 'bet', entry.k)).ok, true);
  assert.equal(ev.outcome.won, false);
  assert.ok(!r.col.includes(entry));
  assert.equal(r.gold, gold + 2);
  assert.equal(Run.resolveEvent(r, 'bet', entry.k).ok, false);
  assert.equal(Run.resolveEvent(r, 'finish').ok, true);
  assert.equal(r.gold, gold + 2);
  legal(r);
});
test('Sujeto duplica la mítica seleccionada sin meterla al mazo', () => {
  const r = fixture(), e = Run.addCard(r, red.find(d => d.mythic).id);
  const d = r.deck.slice(), ev = enter(r, 'shadow_dealer'), gold = r.gold;
  assert.equal(Run.resolveEvent(r, 'accept').ok, true);
  const copies = Run.owned(r, e.id);
  assert.equal(borrow(Run, 'rnd', () => 0, () => Run.resolveEvent(r, 'bet', e.k)).ok, true);
  assert.equal(ev.outcome.cardId, e.id);
  assert.equal(Run.owned(r, e.id), copies + 1);
  assert.deepEqual(r.deck, d);
  assert.equal(r.gold, gold);
});
test('Biblioteca ofrece hasta tres cartas jugables, por funciones distintas de ser posible', () => {
  const r = fixture(), e = enter(r, 'library');
  assert.equal(e.cards.length, 3);
  assert.equal(new Set(Object.values(e.cardRoles)).size, 3);
  assert.ok(e.cards.every(id => fits(CARDS[id], 'FV')));
  assert.equal(Run.resolveEvent(r, 'take', e.cards[0]).ok, true);
  legal(r);
});
test('Mercader aplica descuento según la carta sobrante y rechaza regalar al no poder pagar', () => {
  const r = fixture(102, 10), e = enter(r, 'wandering');
  assert.ok(e.specialty);
  const offered = e.cards[0], eligible = Run.eventTradeCards(r, offered, true)[0];
  assert.ok(eligible);
  const price = e.cost - e.tradeDiscount;
  r.gold = price - 1;
  const before = JSON.stringify(r.col);
  assert.equal(Run.resolveEvent(r, 'trade', offered, eligible.k).ok, false);
  assert.equal(JSON.stringify(r.col), before);
  assert.equal(r.gold, price - 1);
  r.gold = price;
  assert.equal(Run.resolveEvent(r, 'trade', offered, eligible.k).ok, true);
  assert.equal(r.gold, 0);
  assert.ok(!r.col.includes(eligible));
  legal(r);
});
test('Pacto: pagar y conservar vidas o aceptar −3 sin oro; sin compras duplicadas', () => {
  const r = fixture(), e = enter(r, 'pact');
  const free = JSON.parse(JSON.stringify(r)), poor = JSON.parse(JSON.stringify(r));
  poor.gold = e.buyout - 1;
  assert.equal(Run.resolveEvent(poor, 'buyout').ok, false);
  assert.ok(!poor.relics.includes(e.relic));
  assert.equal(Run.resolveEvent(free, 'accept').ok, true);
  assert.equal(free.gold, r.gold);
  assert.equal(free.curses[0].lifeDelta, -3);
  assert.ok(free.relics.includes(e.relic));
  assert.equal(Run.resolveEvent(r, 'buyout').ok, true);
  assert.equal(r.gold, 10);
  assert.equal(r.curses.length, 0);
  assert.ok(r.relics.includes(e.relic));
});
test('Falla táctico no paga oro y el +3 no sobrescribe la Hoguera', () => {
  const r = fixture(), a = fixture();
  enter(r, 'rift'); enter(a, 'bonfire');
  assert.equal(Run.resolveEvent(a, 'buff').ok, true);
  r.eventBuff = a.eventBuff;
  assert.equal(Run.resolveEvent(r, 'tactical').ok, true);
  assert.equal(r.gold, a.gold);
  assert.equal(r.eventBuff.lifeDelta, 7);
});
test('Expansión perdida garantiza un primer sobre compatible o un sustituto con afinidad', () => {
  for (const colors of ['F','FV','SM','NF','MN','SMN','SMNFV']) {
    const r = fixture(); r.basics = Object.fromEntries([...ELS].map(e => [e, colors.includes(e) ? 2 : 0]));
    const ev = enter(r, 'lost_pack');
    assert.equal(new Set(ev.packs).size, 3);
    assert.ok(ev.packs[0] === 'pk_aleatorio' || [...PACKS[ev.packs[0]].el].every(e => colors.includes(e)));
  }
});
test('Pulverizador: +120/1 sobre pendiente no se pisa; 10 sobrantes dan mítica de los colores', () => {
  const r = fixture(102, 28), ev = enter(r, 'pulverizer_station');
  const picks = Run.pulverizeEligible(r).slice(0, 10).map(e => e.k);
  r.pulverizeBuff = { gold: 120, count: 8, pack: 'pk_aleatorio' };
  const snap = JSON.stringify(r);
  assert.equal(Run.resolveEvent(r, 'pulverize', picks, 'buff').ok, false);
  assert.equal(JSON.stringify(r), snap);
  assert.equal(Run.resolveEvent(r, 'pulverize', picks, 'rarity').ok, true);
  const id = r.resolvedEvents[ev.nodeId].cardId;
  assert.ok(CARDS[id].mythic && fits(CARDS[id], 'FV'));
  assert.equal(r.pulverizeBuff.gold, 120);
  legal(r);
});
test('Desafío: con oro inmediato, el importe mostrado coincide con el cobro; derrota no paga ni pierde aliento', () => {
  for (const won of [true, false]) {
    const r = fixture(), ev = enter(r, 'one_shot_challenge');
    ev.prize = 'immediate_gold'; ev.prizeLabel = '45 oro';
    assert.equal(Run.resolveEvent(r, 'fight').ok, true);
    const n = Run.node(r, r.node);
    const quote = Run.quoteReward(r, n, won, 12, {}, 17, { first: 0 });
    const before = r.gold, hearts = r.hearts;
    Run.duelEnded(r, won, 12, {}, 17, { first: 0 });
    assert.equal(r.gold - before, quote.total);
    assert.equal(r.hearts, hearts);
    assert.equal(quote.lines.some(row => row[1] === 45 && /Desafío/.test(row[0])), won);
  }
});
test('Desafío: si el descuento de una partida antigua ya no sirve, entrega un sobre efectivo', () => {
  const r = fixture(), ev = enter(r, 'one_shot_challenge');
  ev.prize = 'shop_upgrade_half'; ev.prizeLabel = '50% tienda'; r.shopLevel = 6;
  assert.equal(Run.resolveEvent(r, 'fight').ok, true);
  Run.duelEnded(r, true, 12, {}, 17, { first: 0 });
  assert.equal(r.resolvedEvents[ev.nodeId].prize, 'free_premium_pack');
  assert.ok(r.reveal.some(e => e.pack === ev.prizePack));
});
test('Mismo punto de entrada de la app: navegador simulado elige Forja y transforma por UI sin guardar en disco', () => {
  const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');
  const { window } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
  const { document } = window;
  window.MR = M; window.scrollTo = () => {};
  window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 90, height: 120 });
  const storage = new Map(), errors = [];
  const ctx = vm.createContext({ window, document, setTimeout, clearTimeout,
    console: { log: () => {}, warn: () => {}, error: e => errors.push(String(e)) },
    localStorage: { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k), key: i => [...storage.keys()][i] ?? null, get length() { return storage.size; } }
  });
  for (const f of ['ui-core', 'ui-duel', 'ui-packs', 'ui-deck', 'ui-run'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', f + '.js'), 'utf8'), ctx);
  const { UI, App } = M;
  UI.fast = true; UI.sfx.on = false; UI.init();
  const show = kind => { App.run = fixture(); App.slot = 0; enter(App.run, kind); return App.run; };
  const r = show('forge');
  r.basics = { S:10, M:0, N:0, F:0, V:0 }; UI.go();
  const rebalance = document.querySelector('[data-a="evAct:rebalance"]');
  assert.ok(rebalance && !rebalance.disabled);
  UI.actions.evAct('rebalance'); assert.equal(r.state, 'map'); legal(r);
  const s = show('sanctuary'); UI.go();
  UI.actions.evMode('transform');
  const k = s.deck.find(k => Run.eventTransformChoices(s, k).length);
  UI.actions.evSelectCol(k);
  const choice = Run.eventTransformChoices(s, k)[0];
  assert.ok(document.querySelector(`[data-a="evSelectCard:${choice}"]`));
  UI.actions.evSelectCard(choice); UI.actions.evAct('transform');
  assert.equal(s.state, 'map'); legal(s);

  const altar = show('altar');
  for (const d of red.slice(60, 110)) Run.addCard(altar, d.id);
  UI.go();
  UI.actions.evSelectCard(altar.event.cards[0]);
  const firstPage = [...document.querySelectorAll('[data-a^="evSelectCol:"]')];
  assert.equal(firstPage.length, 24);
  const firstAction = firstPage[0].getAttribute('data-a');
  UI.actions.evSelectCol(firstAction.split(':')[1]);
  assert.ok(document.querySelector(`[data-a="${firstAction}"]`).classList.contains('in'));
  UI.actions.evPage(1);
  assert.equal(document.querySelector(`[data-a="${firstAction}"]`), null);
  assert.equal(document.querySelector('[data-a="evAct:sacrifice"]').hasAttribute('disabled'), false);
  UI.actions.evPage(0);
  assert.ok(document.querySelector(`[data-a="${firstAction}"]`).classList.contains('in'));
  UI.actions.evAct('sacrifice');
  assert.equal(altar.state, 'map'); legal(altar);
  assert.deepEqual(errors, []);
});
