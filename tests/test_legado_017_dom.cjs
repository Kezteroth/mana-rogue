/* Sucesora de test_roster_017_dom (v0.2.72). Retirado por obsoleto: el borrado de las claves de guardado de 0.2.1
 * (mana-rogue-v1/v2), que el juego ya no usa. Los sobres se recorren desde el catálogo actual y solo se exige
 * «sin pendientes» a los sobres que no tienen cartas pendientes (hoy C13 tiene 1). Las reliquias sin ilustración (hoy 16 de 25) deben mostrar su emoji. */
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
assert.equal(App.load(),null);
UI.stopDuel = () => {};
const exists = src => assert(fs.existsSync(path.join(__dirname,'../assets',src)),src);
UI.home(); assert(document.querySelector('.home').textContent.includes(require('../package.json').version));
for (const id of Object.keys(MR.PACKS)) {
  UI.actions.packInfo(id);
  const im = document.querySelector('#overlay .pack-cover'), cover = UI.packCover(MR.PACKS[id]);
  if (cover) { assert(im, id); assert.equal(im.getAttribute('src'), cover, id); exists(cover); } else assert(document.querySelector('#overlay .decklist, #overlay h2'), id + ' (emblema sin portada)');
  if (!(MR.packPending && MR.packPending(MR.PACKS[id]).length)) assert(!document.querySelector('#overlay .pending'), id);
  UI.closeModal();
}
for (const r of Object.values(MR.RELICS)) {
  UI.actions.relicInfo(r.id);
  const im = document.querySelector('#overlay .relic-art');
  if (r.img) { assert(im, r.id); assert.equal(im.getAttribute('src'), r.img, r.id); exists(r.img); } else assert(document.querySelector('#overlay').textContent.includes(r.g), r.id + ' muestra su emoji mientras no tenga ilustración');
  assert.equal(document.querySelectorAll('#overlay .card-face').length,r.grants?1:0);
  assert(!/Reliquia \d{3}|relic25_card_/.test(document.querySelector('#overlay').textContent));
  UI.closeModal();
}
UI.actions.newRun();UI.actions.slotNew(0);
assert.equal(document.querySelectorAll('.paths .path').length,Object.keys(MR.STARTERS).length);
for (const id of ['pantlaza','grimgrin','doom']) {
  const im = document.querySelector(`[data-a^="starter:${id}:"] img`); assert(im,id); exists(im.getAttribute('src'));
  UI.actions.starter(id,1);
  assert(document.querySelector('#overlay .avatar img').getAttribute('src').includes('/portraits/'));
  UI.closeModal();
}
// Los 14 avatares y las estadísticas se ven en la selección de desafíos de cada nivel.
const run=App.run=MR.Run.create('pantlaza',101);MR.Run.useClassicDeck(run);
const node=run.map.nodes.find(n=>n.row===0&&n.type==='duel');
const foeIds=Object.keys(MR.FOES);
for(const ch of foeIds.map(id=>MR.CHARACTERS[id]))for(let tier=0;tier<3;tier++){
  node.enemyTier=tier;   // el cálculo del nivel por encuentros cambió después de 0.2.17; aquí se prueba cómo se muestra cada nivel
  node.routes=[{foe:ch.id,focus:null},{foe:foeIds.find(x=>x!==ch.id),focus:null}];node.pick=0;node.foe=ch.id;
  run.scouted={[node.id]:true};   // rivales revelados (la exploración de pago llegó después de 0.2.17)
  UI.actions.node(node.id);
  const challenge=document.querySelector('.challenges .challenge');assert.equal(challenge.querySelector('.challenge-life').textContent.replace(/\D+/g,''),String(ch.tierLife[tier]));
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
console.log('PASS L-DOM017: '+Object.keys(MR.PACKS).length+' sobres, '+Object.keys(MR.RELICS).length+' reliquias, '+Object.keys(MR.FOES).length+' rivales en 3 niveles, '+Object.keys(MR.STARTERS).length+' seleccionables y reanudación de una partida nueva.');
