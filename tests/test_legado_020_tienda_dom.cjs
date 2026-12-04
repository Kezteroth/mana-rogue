/* Sucesora de test_shop_020_dom (v0.2.73). Adaptado: la tienda empieza en nivel 3, el primero que ofrece reliquias
 * desde la tienda por niveles de 0.2.70, y la recompensa usa relic25_023 en lugar de relic25_025 (retirada).
 * Retirado: las medidas de mano y permanentes (clientWidth desde 0.2.62; linkedom no mide). Cambiados: pk_b3 → c1 y
 * las cartas B3 retiradas por cartas actuales; la rareza de Xenagos se lee de los datos actuales (mítica en C5). */
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {parseHTML}=require(process.env.MANAROGUE_DOM_MODULE||'linkedom');
const M=require('./load.cjs'),{window}=parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const {document}=window;window.MR=M;window.innerWidth=393;window.innerHeight=852;window.scrollTo=()=>{};
window.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:80,height:100});
Object.defineProperty(window.HTMLElement.prototype,'clientWidth',{configurable:true,get(){return window.innerWidth;}});
Object.defineProperty(window.HTMLElement.prototype,'clientHeight',{configurable:true,get(){return this.classList.contains('creatures')?180:60;}});
Object.defineProperty(window.HTMLElement.prototype,'scrollHeight',{configurable:true,get(){return this.classList.contains('pad')?1100:60;}});
Object.defineProperty(window.HTMLElement.prototype,'scrollTop',{configurable:true,get(){return this._scrollTop||0;},set(value){this._scrollTop=Math.min(value,Math.max(0,this.scrollHeight-this.clientHeight));}});
const timers=new Set(),errors=[],saved=new Map();
const localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,String(v)),removeItem:k=>saved.delete(k)};
const timer=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);return t;};
const context=vm.createContext({window,document,localStorage,setTimeout:timer,clearTimeout,console:{log:console.log,error:e=>errors.push(String(e))}});
for(const f of ['ui-core.js','ui-duel.js','ui-packs.js','ui-run.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8'),context);
const {UI,App,Run,Duel}=M;UI.fast=true;UI.sfx.on=false;UI.init();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,label)=>{for(let i=0;i<200&&!fn();i++)await delay(10);assert(fn(),label);};
const css=fs.readFileSync(path.join(__dirname,'../assets/css/style.css'),'utf8');
function rule(selector){const escaped=selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return css.match(new RegExp(escaped+'\\s*\\{([^}]+)\\}'))?.[1]||'';}
let tests=0;
(async()=>{
 const r=App.run=Run.create('doom',87);Run.useClassicDeck(r);r.reveal=[];r.firstDeck=false;r.state='shop';r.gold=1000;r.node=r.map.nodes[0].id;r.shopLevel=3;r.shop=Run.genShop(r,'dinosaurios');UI.go();   // nivel 3: el primero con reliquias (0.2.70)
 assert(document.querySelector('.shop').textContent.includes('Tienda bonus'));const old=Array.from(document.querySelectorAll('.shop .cardrow [data-card]'),n=>n.dataset.card);
 document.querySelector('[data-a="shopReroll"]').dispatchEvent(new window.Event('click',{bubbles:true}));
 await until(()=>r.shop.rerolls===1,'el botón no ejecuta reroll');const shown=Array.from(document.querySelectorAll('.shop .cardrow [data-card]'),n=>n.dataset.card);
 assert.equal(shown.length,6);assert(shown.every(id=>!old.includes(id)));assert(!document.querySelector('.shop').textContent.includes('Tienda bonus'));assert.equal(document.querySelectorAll('.tag-b').length,0);
 assert(document.querySelector('.shop').textContent.includes('reroll escalable'));assert(!App.load().run.shop.focus);tests++;
 const click=action=>document.querySelector(`[data-a="${action}"]`).dispatchEvent(new window.Event('click',{bubbles:true}));
 click('shopTab:packs');
 assert(document.querySelector('.shop .packrow .pack'));
 assert(!document.querySelector('.shop .cardrow'));
 assert(document.querySelector('.shop .flow-footer [data-a="leaveNode"]'));
 click('shopTab:relics');
 assert(document.querySelector('.shop .relicrow .reliccard'));
 const lock=r.shop.relics[0].id;click('shopLock:0');click('shopReroll');
 await until(()=>r.shop.rerolls===2,'el botón dejó de responder en Reliquias');
 assert.equal(document.querySelector('.shop .flow-tabs [aria-pressed=true]').dataset.a,'shopTab:relics');
 assert(r.shop.relics.some(it=>it.id===lock&&it.locked));
 click('leaveNode');assert.equal(r.state,'map');tests++;
 r.state='reward';r.offer={cards:M.C5.cardIds.slice(0,3),pack:'c5',relics:['relic25_024','relic25_023'],gold:8,tally:[['Victoria',8]]};UI.go();
 click('rewardDetails');assert.match(document.querySelector('#overlay').textContent,/Victoria/);UI.closeModal();
 document.querySelector('.duel-reward .pad').scrollTop=185;
 click('rwCard:'+r.offer.cards[0]);
 assert.equal(document.querySelector('.duel-reward .pad').scrollTop,185);
 click('rwTakeCard');
 assert(r.offer.tookCard);assert.equal(document.querySelector('.duel-reward .pad').scrollTop,0);
 assert.equal(document.querySelector('.duel-reward .flow-tabs [aria-pressed=true]').dataset.a,'rewardTab:relic');
 click('rwRelic:relic25_024');assert.match(document.querySelector('.flow-description').textContent,/tu personaje/);click('rwTakeRelic');
 assert(r.offer.tookRelic);
 assert(document.querySelector('.duel-reward .flow-footer [data-a="rwPack"]'));
 assert(document.querySelector('.duel-reward .flow-footer [data-a="rwDone"]'));tests++;
 UI.actions.hallOfFame();
 assert(rule('#fx .ghost').includes('pointer-events: none'));
 assert(!/^\.ghost\s*\{/m.test(css));
 click('home');assert(document.querySelector('.home'),'el botón Inicio sale del Salón de la fama');tests++;
 const g=new Duel({seed:13,players:[{deck:Array(40).fill('mtg_swamp')},{deck:Array(40).fill('mtg_island'),ai:true}]});g.keep();g.P(0).hand=[g.mk('c1_094'),g.mk('c1_079'),g.mk('c1_093')];g.enter(0,g.mk('c1_094'));g.takeFx();UI.startDuel(g,{});
 /* Los tamaños --hw/--pw se miden con clientWidth desde 0.2.62: linkedom no tiene motor de diseño y no se comprueban aquí. */
 for(const id of ['c1_002','c1_013','c1_061','c1_064','c35_goblin_electromancer','c1_093'])g.enter(0,g.mk(id));
 g.takeFx();UI.startDuel(g,{});
 assert(document.querySelector('#crea0').children.length>=6);assert(rule('.row').includes('display: flex'));assert(css.includes('overflow-x: auto; overflow-y: hidden; justify-content: flex-start'));tests++;
 UI.stopDuel();UI.openPacks([{pack:'c1',cards:Run.openPack(r,'c1'),fresh:Array(8).fill(true)}],()=>{});
 // Desde 0.2.62 el sobre es una escena 3D (pk3d-scene); debe mostrar la portada del sobre.
 const pack=document.querySelector('#th-stage .th-pack');assert(pack);assert([...pack.querySelectorAll('img')].some(i=>i.getAttribute('src')===UI.packCover(M.PACKS.c1)),'la escena del sobre muestra su portada');
 const cap=rule('.th-pack .pack.big').match(/--pk:\s*min\(([^)]+)\)/);assert(cap,'el premio necesita un límite de tamaño');
 for(const [w,h]of [[320,568],[393,852],[480,1040],[768,1024]]){
  const width=Math.min(...cap[1].split(',').map(x=>{x=x.trim();return parseFloat(x)*(x.endsWith('vw')?w/100:x.endsWith('vh')?h/100:1);}));
  assert(width<=156&&width<=w*.4);assert(width*1.42<=h*.31);
 }
 assert(css.includes('.pack-cover { max-width: 100%; max-height: 100%;'));tests++;
 assert(rule('.shopitem .card').includes('40vw'));assert(rule('.d-card .card').includes('340px'));assert(css.includes('clamp(124px, 40vw, 176px)'));tests++;
 UI.actions.packInfo('c5');
 assert(document.querySelector('#overlay').textContent.includes('10 %'));
 const xenagos=M.C5.nameToId['Xenagos, God of Revels'], flaming=M.C5.nameToId['Flaming Tyrannosaurus'];
 UI.openPacks([{pack:'c5',cards:[xenagos,flaming],fresh:[true,true]}],()=>{});
 UI.actions.thTap();
 await until(()=>document.querySelector('.pack-rarity'),'la apertura no muestra su rareza');
 // rarezas de sobre actuales (rarezas-personalizadas.js): Xenagos es mítica en C5
 const lab=id=>{const x=M.packRarity(M.PACKS.c5,id);return x.mythic?'Mítica':{1:'Común',2:'Poco común',3:'Rara'}[x.r];};
 assert.deepEqual(Array.from(document.querySelectorAll('.pack-rarity'),e=>e.textContent),[xenagos,flaming].map(lab));
 assert.equal(!!document.querySelector('.flip.myth'),[xenagos,flaming].some(id=>M.packRarity(M.PACKS.c5,id).mythic));tests++;
 assert.deepEqual(errors,[]);console.log(JSON.stringify({shop020DomTests:tests,failed:0}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{UI.stopDuel();for(const t of timers)clearTimeout(t);});
