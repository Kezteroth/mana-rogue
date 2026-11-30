/* Sucesora de test_expedicion_029 (v0.2.73). Retirado: Savage Ventmaw (fuera del catálogo). Adaptado: Headless Rider
 * usa su ID actual, el salón de la fama vive en mana-rogue-expediciones-v2:meta la etiqueta F/R del rival se ve siempre y
 * el resumen del salón de la fama lista las cartas ganadoras (las tierras van aparte desde 0.2.37). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');
const M = require('./load.cjs');
const { Duel, Run } = M;

function duel() {
  const g = new Duel({ seed: 29, first: 0, players: [0, 1].map(i => ({ name: 'Duelista ' + i, deck: Array(24).fill('mtg_forest') })) });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  for (const p of g.s.players) { p.field = []; p.hand = []; }
  return g;
}

function enter(g, id, player = 0) {
  const card = g.enter(player, g.mk(id), {});
  card.sick = false;
  g.flush();
  return card;
}

function uiFixture(clock = { setTimeout: () => 1, clearTimeout: () => {} }) {
  const { window } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
  const { document } = window;
  const saved = new Map();
  const localStorage = { getItem: k => saved.get(k) || null, setItem: (k, v) => saved.set(k, String(v)), removeItem: k => saved.delete(k) };
  window.MR = M;
  window.innerWidth = 393;
  window.innerHeight = 852;
  window.scrollTo = () => {};
  const context = vm.createContext({ window, document, localStorage, console, ...clock });
  for (const file of ['ui-core.js', 'ui-duel.js', 'ui-packs.js', 'ui-deck.js', 'ui-run.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', file), 'utf8'), context);
  }
  M.UI.fast = true;
  M.UI.sfx.on = false;
  M.UI.init();
  M.UI.home();
  return { UI: M.UI, App: M.App, window, document, saved };
}

test('se puede tripular después de ver atacantes y bloquear con el vehículo', () => {
  const { UI, document } = uiFixture();
  const g = duel();
  const balloon = enter(g, 'c24_078');
  const pilot = enter(g, 'c24_060');
  const attacker = enter(g, 'c24_060', 1);
  g.s.active = 1;
  assert(g.declareAttackers(1, [attacker.uid]));
  assert(g.canActivate(balloon.uid));
  UI.startDuel(g, {});
  assert.match(document.querySelector('#hint').textContent, /Atacantes declarados/);
  assert(document.querySelector('[data-a="ability:' + balloon.uid + '"]'));
  const crew = g.abilities(balloon).findIndex(a => a.cpCrew);
  assert(g.useAbility(0, balloon, crew));
  assert(g.canCancelChoice(0));
  assert(g.cancelChoice(0));
  assert(!pilot.tapped && !g.isCreature(balloon));
  assert(g.useAbility(0, balloon, crew));
  assert(g.choose(g.s.pending.choices.findIndex(c => c.value === pilot.uid)));
  assert(pilot.tapped && g.isCreature(balloon));
  assert(g.declareBlockers(0, { [attacker.uid]: [balloon.uid] }));
  UI.stopDuel();
});

test('autopago preserva el rojo de la mano y usa primero maná flotante utilizable', () => {
  const g = duel();
  const m = enter(g, 'mtg_mountain');
  const i = enter(g, 'mtg_island');
  g.P(0).hand.push(g.mk('col_msh_142'));
  assert.deepEqual(g.payment(0, { g: 1, c: [] }), [i.uid]);
  assert(g.floatLand(0, i.uid, 'M'));
  assert.equal(g.P(0).manaPool.M, 1);
  assert.equal(g.payment(0, { g: 1, c: [] })[0], 'pool:M:0');
  assert(g.pay(0, { g: 1, c: [] }));
  assert.equal(g.P(0).manaPool.M, 0);
  assert(!m.tapped);
  assert(g.floatLand(0, m.uid, 'F'));
  assert(g.beginCombat(0));
  assert.deepEqual(g.P(0).manaPool, {});
});

test('Zacama puede elegir una criatura artefacto y cancelar antes de pagar', () => {
  const { UI, document } = uiFixture();
  const g = duel();
  const z = enter(g, 'c5_049');
  const titan = enter(g, 'c24_048', 1);
  g.P(0).manaPool = { V: 3 };
  const index = g.abilities(z).findIndex(a => a.target === 'artifact_enchantment');
  assert(index >= 0);
  assert(g.useAbility(0, z, index));
  assert(g.s.pending.choices.some(c => c.value === titan.uid));
  UI.startDuel(g, {});
  assert(document.querySelector('[data-a="cancelDuelChoice"]'));
  assert(g.cancelChoice(0));
  assert.deepEqual(g.P(0).manaPool, { V: 3 });
  assert(g.find(titan.uid));
  assert(g.useAbility(0, z, index, titan.uid));
  assert(!g.find(titan.uid));
  assert.equal(g.P(0).manaPool.V, 0);
  UI.stopDuel();
});

test('cancelar X preserva el hechizo, una elección posterior a su lanzamiento no se deshace', () => {
  const g = duel();
  const spell = g.mk(Object.values(M.CARDS).find(c => c.name === 'Hangarback Walker').id);
  g.P(0).hand.push(spell);
  g.P(0).manaPool = { C: 8 };
  assert(g.play(0, spell.uid, []));
  assert(g.canCancelChoice(0));
  assert(g.cancelChoice(0));
  assert(g.P(0).hand.some(c => c.uid === spell.uid));
  assert.equal(g.P(0).manaPool.C, 8);
  const who = g.mk('col_msh_142');
  g.P(0).hand.push(who);
  g.P(0).manaPool = { F: 2 };
  g.s.runRecords = {};
  assert(g.play(0, who.uid, ['P1']));
  assert(!g.cancelChoice(0));
  assert(!g.P(0).hand.some(c => c.uid === who.uid));
  assert.equal(g.s.runRecords.damage, 3);
});

test('tres ranuras aisladas y registro del mazo, reliquias y récords previos al botín', () => {
  const { UI, App, document, saved } = uiFixture();
  UI.actions.newRun();
  assert.equal(document.querySelectorAll('[data-a^="slotNew:"]').length, 3);
  const roster = ['pantlaza', 'ghalta', 'doom'];
  for (const [slot, hero] of roster.entries()) {
    UI.actions.slotNew(slot);
    App.run = Run.create(hero, slot + 29);
    Run.useClassicDeck(App.run);
    App.run.reveal = [];
    App.run.gold = 10 + slot;
    UI.actions.saveExit();
    assert.equal(App.run, null);
    assert.equal(App.load(slot).run.gold, 10 + slot);
  }
  UI.actions.resume(1);
  const run = App.run;
  run.map = Run.genMap(run, 2);
  run.node = run.map.nodes.find(n => n.type === 'boss').id;
  run.state = 'duel';
  const winning = Array.from(Run.deckIds(run));
  const relics = Array.from(run.relics);
  Run.duelEnded(run, true, 10, { heal: 12, token: 3 }, 26, { damage: 22, bestHit: 14, widest: 5, largest: { id: 'c5_049', name: 'Zacama', p: 12, t: 12 } });
  run.relics.push(Object.keys(M.RELICS).find(r => !run.relics.includes(r)));
  run.basics.V++;
  Run.finishReward(run);
  assert.equal(run.state, 'won');
  assert(App.save());
  assert(App.save()); // Volver a guardar no duplica la victoria.
  assert.equal(App.load(1), null);
  assert.equal(App.load(0).run.starter, roster[0]);
  assert.equal(App.load(2).run.starter, roster[2]);
  const book = JSON.parse(saved.get('mana-rogue-expediciones-v2:meta'));   // salón de la fama en el registro meta desde las 3 ranuras
  assert.equal(book.hall.length, 1);
  const [victory] = book.hall;
  assert.deepEqual(victory.deck.map(c => c.id), winning);
  assert.deepEqual(victory.relics.map(r => r.id), relics);
  assert.equal(victory.records.damage, 22);
  assert.equal(victory.records.healing, 12);
  UI.actions.hallOfFame();
  UI.actions.hallEntry(0);
  assert.match(document.querySelector('.run-summary').textContent, /Ghalta/);
  assert.match(document.querySelector('.run-summary').textContent, /12\/12/);
  // Desde 0.2.37 las tierras del personaje van aparte (tierras-personajes-037) y no figuran en el mazo guardado.
  for (const id of new Set(winning)) assert(document.querySelector('.summary-deck').textContent.includes(M.CARDS[id].name), M.CARDS[id].name);
  UI.actions.resume(2);
  App.run.state = 'lost';
  assert(App.save());
  assert.equal(App.load(2), null);
  assert(App.load(0));
  assert.equal(JSON.parse(saved.get('mana-rogue-expediciones-v2:meta')).hall.length, 1);
});

test('el rival enseña fuerza y resistencia de atacantes aunque coincidan con las impresas', () => {
  const { UI, document } = uiFixture();
  const g = duel();
  const first = enter(g, 'c24_060', 1);
  const second = enter(g, 'c24_060', 1);
  g.s.active = 1;
  assert(g.declareAttackers(1, [first.uid]));
  UI.startDuel(g, {});
  for (const creature of [first, second]) {
    const badge = document.querySelector('#crea1 [data-uid="' + creature.uid + '"] .p-pt');
    // Desde el HUD de 0.2.62 la fuerza/resistencia se muestra siempre; se comprueban sus valores.
    assert.equal(badge.querySelector('.c-atk').textContent, String(g.stats(creature).p));
    assert.equal(badge.querySelector('.c-def').textContent, String(g.stats(creature).t));
  }
  UI.stopDuel();
});

test('la apertura centra cada carta por orden y permite revisar el sobre y pasar al siguiente', () => {
  let time = 0, id = 0;
  const queue = new Map();
  const clock = {
    setTimeout(callback, delay) { queue.set(++id, { callback, when: time + delay }); return id; },
    clearTimeout(handle) { queue.delete(handle); }
  };
  const { UI, window, document } = uiFixture(clock);
  const centers = [];
  window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 418 });
  Object.defineProperties(window.HTMLElement.prototype, {
    clientWidth: { get() { return 400; } },
    offsetWidth: { get() { return 300; } },
    offsetLeft: { get() { return 50 + Array.from(this.parentNode.children).indexOf(this) * 320; } }
  });
  window.HTMLElement.prototype.scrollTo = ({ left }) => centers.push(left);
  const cards = Run.openPack(Run.create('pantlaza', 30), 'c5');
  const fresh = cards.map(() => true);
  let done = 0;
  UI.openPacks([{ pack: 'c5', cards, fresh }, { pack: 'c5', cards, fresh }], () => { done++; });
  UI.actions.thTap();
  while (queue.size) {
    const [handle, task] = [...queue].sort((a, b) => a[1].when - b[1].when)[0];
    queue.delete(handle);
    time = task.when;
    task.callback();
  }
  assert.deepEqual(centers, cards.map((_, i) => i * 320));
  assert.equal(document.querySelectorAll('.th-cards.review .flip.on').length, cards.length);
  assert.equal(document.querySelectorAll('.f-front[aria-hidden=true]').length, 0);
  assert.match(document.querySelector('#th-h').textContent, /Desliza/);
  UI.actions.thNext();
  assert(document.querySelector('.th-pack'));
  UI.actions.thTap();
  const [handle, task] = [...queue].sort((a, b) => a[1].when - b[1].when)[0];
  queue.delete(handle);
  task.callback();
  UI.actions.thSkip();
  assert.equal(centers.at(-1), (cards.length - 1) * 320);
  assert(document.querySelector('#th-skip').hidden);
  assert.equal(document.querySelectorAll('.th-cards.review .flip.on').length, cards.length);
  UI.actions.thNext();
  assert.equal(done, 1);
});

const tribalLandIds = ['c1_080', 'c1_095'];
function tribalDuel() {
  const g = new Duel({ seed: 32, first: 0, players: [
    { name: 'Doom', deck: [...Array(20).fill('mtg_mountain'), 'c1_061', 'c1_024', 'c1_061'] },
    { name: 'Rival', deck: [...Array(20).fill('mtg_forest'), 'mox41_c10_headless_rider'] }
  ] });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  for (const p of g.s.players) { p.field = []; p.hand = []; }
  return g;
}
function chooseTribe(g, type) {
  const index = g.s.pending.choices.findIndex(option => option.value === type);
  assert(index >= 0);
  assert(g.choose(index));
}

test('las dos tierras piden solo tipos del mazo inicial y conservan la elección', () => {
  const { UI, document } = uiFixture();
  for (const id of tribalLandIds) {
    const g = tribalDuel();
    g.P(0).grave.push(g.mk('mox41_c10_headless_rider')); // Una carta ajena al mazo no añade opciones.
    const land = g.mk(id);
    g.P(0).hand.push(land);
    assert(g.play(0, land.uid, []));
    UI.startDuel(g, {});
    assert.deepEqual(Array.from(document.querySelectorAll('.tribal-choices [data-a^="pick:"]'), b => b.textContent),
      ['Humano', 'Villano', 'Mercenario', 'Noble']);
    assert.equal(g.payment(0, { g: 0, c: ['N'], spellId: 'c1_061' }), null);
    chooseTribe(g, 'Villano');
    const resumed = Duel.restore(JSON.parse(JSON.stringify(g.s)));
    assert.equal(resumed.find(land.uid).chosenType, 'Villano');
    assert.deepEqual(resumed.payment(0, { g: 0, c: ['N'], spellId: 'c1_061' }), [land.uid]);
    assert.deepEqual(resumed.payment(0, { g: 0, c: ['C'] }), [land.uid]);
    assert.equal(resumed.payment(0, { g: 0, c: ['N'], spellId: 'mox41_c10_headless_rider' }), null);
    assert.equal(resumed.payment(0, { g: 0, c: ['M'], spellId: 'c1_033' }), null);
    assert.equal(resumed.payment(0, { g: 0, c: ['C', 'N'], spellId: 'c1_061' }), null);
    resumed.P(0).manaPool = { C: 1 };
    const matchingSpell = resumed.mk('c1_061');
    resumed.P(0).hand.push(matchingSpell);
    assert(resumed.playable(0, matchingSpell.uid));
    assert(resumed.play(0, matchingSpell.uid, []));
    assert(resumed.find(land.uid).tapped);
    UI.stopDuel(); UI.closeModal();
  }
});

test('Courtyard paga una habilidad de la tribu, Territory solo el lanzamiento', () => {
  for (const id of tribalLandIds) {
    const g = tribalDuel();
    const source = enter(g, 'c1_061');
    enter(g, id);
    chooseTribe(g, 'Villano');
    g.P(0).manaPool = { C: 3 };
    const canPay = id === 'c1_080';
    assert.equal(g.canActivate(source.uid), canPay);
    assert.equal(g.useAbility(0, source, 0), canPay);
  }
});

test('el maná de color flotado queda reservado y se vacía al cambiar de fase', () => {
  for (const id of tribalLandIds) {
    let g = tribalDuel();
    const land = enter(g, id);
    chooseTribe(g, 'Villano');
    assert.deepEqual(g.floatLandColors(0, land.uid), ['C', 'S', 'M', 'N', 'F', 'V']);
    assert(g.floatLand(0, land.uid, 'N'));
    g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
    assert(!g.pay(0, { g: 0, c: ['N'], spellId: 'mox41_c10_headless_rider' }));
    assert(g.pay(0, { g: 0, c: ['N'], spellId: 'c1_061' }));
    assert.equal(g.P(0).tribalMana.length, 0);
    g.find(land.uid).tapped = false;
    assert(g.floatLand(0, land.uid, 'F'));
    assert(g.beginCombat(0));
    assert(!g.P(0).tribalMana?.length);
  }
});

test('al reanudar un duelo antiguo las tierras sin tipo piden su primera elección', () => {
  const g = tribalDuel();
  const land = enter(g, 'c1_095');
  const legacy = JSON.parse(JSON.stringify(g.s));
  legacy.pending = null;
  delete legacy.players[0].deckCreatureTypes;
  legacy.players[0].lib.push({ uid: legacy.n++, id: 'c1_061' });
  const resumed = Duel.restore(legacy);
  assert.equal(resumed.s.pending.action.kind, 'b1_type');
  chooseTribe(resumed, 'Villano');
  assert.equal(resumed.find(land.uid).chosenType, 'Villano');
});

test('habilidades activadas muestran su coste visible en el campo y en el detalle', () => {
  const { UI, document } = uiFixture();
  const g = duel();
  const source = enter(g, 'c1_061');
  UI.startDuel(g, {});
  const selector = '.p-act[data-a="ability:' + source.uid + '"]';
  assert(document.querySelector(selector).disabled);

  g.P(0).manaPool = { N: 4 };
  UI.startDuel(g, {});
  const badge = document.querySelector(selector);
  assert(!badge.disabled);
  assert.equal(badge.querySelector('.activation-cost .pip-value').textContent, '3');
  assert(badge.querySelector('.activation-cost [data-mana=N]'));

  UI.detail(source.id, source, g);
  const action = document.querySelector('.d-actions [data-a="abilityUse:' + source.uid + ':0"]');
  assert.equal(action.querySelector('.activation-cost .pip-value').textContent, '3');
  assert(action.querySelector('.activation-cost [data-mana=N]'));
  assert(!document.querySelector('.d-scroll').contains(action));
  UI.stopDuel(); UI.closeModal();
});

test('Animate Dead abre ambos cementerios y reanima la criatura rival elegida', () => {
  const { UI, document, window } = uiFixture();
  window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 });
  const g = duel();
  const aura = g.mk('relic25_card_012');
  const own = g.mk('mox41_c10_headless_rider');
  const rival = g.mk('c24_048');
  const noncreature = g.mk('mtg_forest');
  g.P(0).hand.push(aura);
  g.P(0).manaPool = { N: 2 };
  UI.startDuel(g, {});
  assert(!g.playable(0, aura.uid));
  g.P(0).grave.push(own);
  g.P(1).grave.push(noncreature, rival);

  UI.actions.hand(aura.uid);
  const zones = [...document.querySelectorAll('.grave-targets')];
  assert.deepEqual(zones.map(z => z.querySelector('h4').textContent), ['Tu cementerio', 'Cementerio rival']);
  assert.deepEqual(zones.map(z => z.querySelector('.choice-grid [data-a]').dataset.a), ['tgt:' + own.uid, 'tgt:' + rival.uid]);
  assert(!document.querySelector('[data-a="tgt:' + noncreature.uid + '"]'));

  UI.actions.cancelTarget();
  assert(document.querySelector('#overlay').hidden);
  assert.deepEqual(g.P(0).manaPool, { N: 2 });
  assert(g.P(0).hand.includes(aura));
  UI.actions.hand(aura.uid);
  UI.actions.tgt(String(rival.uid));
  assert.equal(g.find(rival.uid).pl, 0);
  assert.equal(g.find(aura.uid).attached.uid, rival.uid);
  assert(g.P(0).grave.includes(own));
  assert(g.P(1).grave.includes(noncreature));
  UI.stopDuel(); UI.closeModal();
});

test('el selector alinea las cartas y conserva sus índices aunque haya acciones de texto', () => {
  const { UI, document } = uiFixture();
  const g = duel();
  const cards = ['c24_048', 'c1_061', 'mox41_c10_headless_rider'];
  g.ask(0, 'Elige un objetivo', '', { kind: 'col_ability_target' }, [
    { id: cards[0], label: M.CARDS[cards[0]].name, value: 10 },
    { label: 'No hacerlo', value: null },
    { id: cards[1], label: M.CARDS[cards[1]].name, value: 11, disabled: true },
    { id: cards[2], label: M.CARDS[cards[2]].name, value: 12 }
  ]);
  UI.startDuel(g, {});
  const tiles = [...document.querySelectorAll('.choice-grid .card')];
  assert.deepEqual(tiles.map(n => n.dataset.card), cards);
  assert.deepEqual(tiles.map(n => n.dataset.a), ['pick:0', undefined, 'pick:3']);
  assert(document.querySelector('.pick-buttons [data-a="pick:1"]'));
  UI.stopDuel(); UI.closeModal();
});
