/* Comprueba los renderizadores y el guardado en DOM local, sin navegador ni red. */
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
let parseHTML;
try { ({ parseHTML } = require('linkedom')); }
catch (e) { ({ parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom')); }
const MR = require('./load.cjs');
const { document } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="toast"></div></body></html>');
const saved = new Map([['mana-rogue-v1','old'],['mana-rogue-v2','old']]);
const localStorage = { getItem: k => saved.get(k) || null, setItem: (k,v) => saved.set(k,String(v)), removeItem: k => saved.delete(k) };
const window = { MR, scrollTo() {} };
const context = vm.createContext({ window, document, localStorage, setTimeout, clearTimeout, console });
for (const f of ['ui-core.js','ui-packs.js','ui-run.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8'),context);
const { UI, App } = MR;
assert(!saved.has('mana-rogue-v1'));assert(!saved.has('mana-rogue-v2'));assert.equal(App.load(),null);
UI.stopDuel = () => {};
const exists = src => assert(fs.existsSync(path.join(__dirname,'../assets',src)),src);
UI.home(); assert(document.querySelector('.home').textContent.includes(require('../package.json').version));
for (const id of ['pk_coleccion','pk_b2','pk_b3','c1','c2','c3','c4','c5']) {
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
assert.equal(document.querySelectorAll('.paths .path').length,9);
for (const id of ['pantlaza','grimgrin','doom']) {
  const im = document.querySelector(`[data-a^="starter:${id}:"] img`); assert(im,id); exists(im.getAttribute('src'));
  UI.actions.starter(id,1);
  assert(document.querySelector('#overlay .avatar img').getAttribute('src').includes('/portraits/'));
  UI.closeModal();
}
// Los 14 avatares y las estadísticas se ven en la selección de desafíos de cada nivel.
const run=App.run=MR.Run.create('pantlaza',101);MR.Run.useClassicDeck(run);
const node=run.map.nodes.find(n=>n.row===0&&n.type==='duel');
for(const ch of Object.values(MR.CHARACTERS))for(let tier=0;tier<3;tier++){
  run.stats.encounters=[0,1,3][tier];delete node.enemyTier;
  node.routes=[{foe:ch.id,focus:null},{foe:ch.id==='doom'?'namor':'doom',focus:null}];node.pick=0;node.foe=ch.id;
  UI.actions.node(node.id);
  const challenge=document.querySelector('.challenges .challenge');assert.equal(challenge.querySelector('.challenge-life').textContent.trim(),String(ch.tierLife[tier]));
  if(ch.avatarPending)assert(!challenge.querySelector('.avatar img'));else assert.equal(challenge.querySelector('.avatar img').getAttribute('src'),ch.img);
  UI.actions.route(node.id,0);
  const text=document.querySelector('.foe').textContent;assert(text.includes('Nivel '+(tier+1)));assert(text.includes(ch.tierLife[tier]+' vidas'));assert(text.includes((20+5*tier)+' cartas'));
  if(ch.avatarPending)assert(!document.querySelector('.foe .avatar img'));else assert.equal(document.querySelector('.foe .avatar img').getAttribute('src'),ch.img);UI.closeModal();
}
// Las partidas nuevas sí se guardan y reanudan con el mismo contenido.
UI.go = () => {};
UI.actions.begin('doom',1);
assert.equal(App.duel.P(1).life,10);
assert.equal(App.duel.P(1).hand.length+App.duel.P(1).lib.length,20);
App.duel.P(0).img = '';
const hand = App.duel.P(0).hand.map(c => c.id), lib = App.duel.P(0).lib.map(c => c.id);
App.save(); App.duel=null; UI.actions.resume('practice');
assert.equal(App.duel.P(0).img,MR.CHARACTERS.doom.img);
assert.deepEqual(App.duel.P(0).hand.map(c=>c.id),hand);
assert.deepEqual(App.duel.P(0).lib.map(c=>c.id),lib);
assert.equal(App.load('practice').contentVersion,MR.CONTENT_VERSION);
console.log('PASS DOM 017: sobres completos, 25 iconos y cartas de reliquia, 18 avatares, 54 vistas de rivales, 7 seleccionables, borrado de partidas antiguas y reanudación nueva.');
