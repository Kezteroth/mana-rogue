'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');
const MR = require('./load.cjs');

test('mapa y modal de Smaug: se presenta y se guarda una única ayuda', () => {
  const { window } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
  const { document } = window;
  window.MR = MR; window.scrollTo = () => {};
  window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 80, height: 100 });
  const storage = new Map();
  const localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) };
  const context = vm.createContext({ window, document, localStorage, setTimeout, clearTimeout, console });
  for (const file of ['ui-core.js', 'ui-duel.js', 'ui-packs.js', 'ui-run.js', 'ui-alivio-102.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', file), 'utf8'), context);
  }
  const { App, Run, UI, CARDS } = MR;
  UI.fast = true; UI.sfx.on = false; UI.init();
  const click = action => {
    const w = document.querySelector(`[data-a="${action}"]`);
    assert.ok(w, action);
    w.dispatchEvent(new window.Event('click', { bubbles: true }));
  };
  const r = App.run = Run.create('pantlaza', 1000, { rush: true });
  r.reveal = []; r.firstDeck = false; r.hearts = 1; App.slot = 0;
  r.deck = r.col.filter(x => CARDS[x.id].type !== 'land').slice(0, r.deckSize).map(x => x.k);
  const { id } = r.map.nodes.find(n => n.type === 'boss');
  r.pos = r.map.nodes.find(n => n.next.includes(id)).id;
  const before = r.col.length;
  assert.ok(App.save());
  UI.go(); click('node:' + id); click('fight:' + id);
  assert.match(document.querySelector('#overlay h2').textContent, /La última fogata/);
  assert.ok(document.querySelector(`[data-a="alivioSmaug:${id}:heal"]`));
  click('closeModal');
  assert.ok(document.querySelector('#overlay').hidden);
  assert.equal(r.col.length, before);
  assert.equal(r.hearts, 1);
  click('node:' + id); click('fight:' + id); click('alivioSmaug:' + id + ':card');
  assert.ok(document.querySelector('[data-a="openDeck"]'));
  assert.equal(App.load(0).run.alivioSmaug102.choice, 'card');
  App.run = App.load(0).run;
  UI.closeModal(); UI.go(); click('node:' + id); click('fight:' + id);
  assert.equal(App.run.state, 'duel');
  assert.equal(App.run.col.length, before + 1);
  assert.equal(App.run.hearts, 1);
});
