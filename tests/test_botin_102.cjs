'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');
const MR = require('./load.cjs');
const ASSETS = path.join(__dirname, '../assets');

const run = MR.Run.create('doom', 102202, {rush:true});
const pool = MR.Run.packOdds('c5').groups;
const pack1 = { pack:'c5', cards:pool.common.slice(0,6), fresh:[true,false,true,false,false,false] };
const pack2 = { pack:'c5', cards:[pack1.cards[0],pack1.cards[2],...pool.uncommon.slice(0,3)], fresh:[false,false,true,false,true] };
const before = JSON.stringify(run);
const loot = MR.Run.lootOverview(run,[pack1,pack2]);
assert.equal(loot.items.reduce((n,r)=>n+r.count,0),11);
assert.equal(loot.items.length,9);
assert.equal(loot.items.find(r=>r.id===pack1.cards[0]).count,2);
assert.equal(loot.items.find(r=>r.id===pack1.cards[0]).fresh,true);
assert(loot.picks.length<=3 && loot.picks.every(r=>r.why));
assert.equal(JSON.stringify(run),before,'El resumen no altera mazo, colección ni semilla');

const plain = Object.values(MR.CARDS).find(d=>d.r===2 && d.type==='creature' && MR.parseCost(d.cost).c.join('')==='S' && !d.adventureOf && !d.backOf);
const notCastable = MR.Run.lootOverview({...run,basics:{M:5,N:5}},[{cards:[plain.id],fresh:[true]}]);
assert.equal(notCastable.picks.length,0,'No recomienda cartas imposibles de pagar con las básicas actuales');
const ids = Object.keys(MR.RELICS);
const groups = MR.Run.lootRelicGroups(ids.concat(ids[0],'inexistente'));
assert.equal(groups.length,4);
assert.deepEqual(groups.flatMap(g=>g.ids).sort(),ids.sort(),'Agrupa las reliquias una sola vez');

const {window} = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const {document}=window;
const store = new Map();
const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const M=Object.assign({},MR,{App:{run}});
window.MR=M;
window.HTMLElement.prototype.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,width:80,height:110});
const sandbox=vm.createContext({window,document,localStorage,setTimeout,clearTimeout,console,navigator:{}});
for(const f of ['ui-core.js','arte.js','ui-packs.js','ui-botin-102.js']){
  vm.runInContext(fs.readFileSync(path.join(ASSETS,'js',f),'utf8'),sandbox);
}
const UI=M.UI;
UI.fast=true; UI.sfx.on=false; UI.stopDuel=()=>{};
let completions=0;
UI.openPacks([pack1,pack2],()=>completions++);
const firstPack=document.querySelector('.pk3d-model');
assert(!document.getElementById('th-loot').hidden);
UI.actions.thLoot();
assert(document.querySelector('.loot-summary').textContent.includes('11 cartas'));
assert.equal(document.querySelectorAll('.loot-summary .loot-list').length,loot.picks.length?2:1);
UI.actions.thLootBack();
assert.equal(document.querySelector('.pk3d-model'),firstPack,'Volver conserva el sobre y sus eventos');
UI.actions.thTap(); UI.actions.thSkip();
assert.equal(document.querySelectorAll('.flip.on').length,6,'Sigue la apertura normal');
UI.actions.thLoot();
UI.actions.thLootDone(); UI.actions.thLootDone(); UI.actions.thNext();
assert.equal(completions,1,'Confirmar el lote solo termina una vez; no vuelve a conceder premios');
assert.equal(JSON.stringify(run),before);
console.log('PASS 102 botín: agrupación, compatibilidad, reliquias y regreso a animación sin doble adjudicación');
