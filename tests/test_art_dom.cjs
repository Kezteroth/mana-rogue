/* Comprueba los renderizadores y el guardado en DOM local, sin navegador ni red. */
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
let parseHTML;
try { ({ parseHTML } = require('linkedom')); }
catch (e) { ({ parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom')); }
const MR = require('./load.cjs');
const { document } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="toast"></div></body></html>');
const saved = new Map();
const localStorage = { getItem: k => saved.get(k) || null, setItem: (k,v) => saved.set(k,String(v)), removeItem: k => saved.delete(k) };
const window = { MR, scrollTo() {} };
const context = vm.createContext({ window, document, localStorage, setTimeout, clearTimeout, console });
for (const f of ['ui-core.js','ui-packs.js','ui-run.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8'),context);
const { UI, App } = MR;
UI.stopDuel = () => {};
const exists = src => assert(fs.existsSync(path.join(__dirname,'../assets',src)),src);
UI.home(); assert(document.querySelector('.home').textContent.includes(require('../package.json').version));
for (const id of ['c1','c2','c3','c22']) { // v0.2.93: pk_coleccion/pk_b2/pk_b3 ya no existen; c2, c3 y c22 tienen arte nuevo
  UI.actions.packInfo(id);
  const im = document.querySelector('#overlay .pack-cover'); assert(im,id); exists(im.getAttribute('src'));
  assert(!document.querySelector('#overlay .pending'));
  UI.closeModal();
}
for (const r of Object.values(MR.RELICS)) {
  UI.actions.relicInfo(r.id);
  const im = document.querySelector('#overlay .relic-art'); assert(im,r.id); exists(im.getAttribute('src'));
  assert.equal(document.querySelectorAll('#overlay .card-face').length,r.grants?1:0);
  assert(!/Reliquia \d{3}|relic25_card_/.test(document.querySelector('#overlay').textContent));
  UI.closeModal();
}
UI.actions.newRun();UI.actions.slotNew(0);
for (const id of ['pantlaza','grimgrin','doom']) {
  const im = document.querySelector(`[data-a^="starter:${id}:"] img`); assert(im,id); exists(im.getAttribute('src'));
  UI.actions.starter(id,1);
  assert(document.querySelector('#overlay .avatar img').getAttribute('src').includes('/portraits/'));
  UI.closeModal();
}
// Al actualizar un duelo antiguo cambia el retrato y conserva mano, biblioteca y estado.
UI.go = () => {};
UI.actions.begin('doom',1);
App.duel.P(0).img = '';
const hand = App.duel.P(0).hand.map(c => c.id), lib = App.duel.P(0).lib.map(c => c.id);
App.save(); App.duel=null; UI.actions.resume();
assert.equal(App.duel.P(0).img,MR.CHARACTERS.doom.img);
assert.deepEqual(App.duel.P(0).hand.map(c=>c.id),hand);
assert.deepEqual(App.duel.P(0).lib.map(c=>c.id),lib);
console.log('PASS DOM: sobres completos, 25 iconos y cartas de reliquia, 3 avatares y reanudación sin pérdidas.');
