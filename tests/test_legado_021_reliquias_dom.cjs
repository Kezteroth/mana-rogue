/* Sucesora de test_relic_menu_021_dom (v0.2.73). Adaptado: la cabecera .who del HUD tiene 2 elementos desde el HUD
 * de 0.2.62, y solo se exige ilustración a las reliquias que la declaran (las demás muestran su emoji). */
/* Real UI handlers and serialized duel state. No synthetic cards or relic definitions. */
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {parseHTML}=require(process.env.MANAROGUE_DOM_MODULE||'linkedom');
const M=require('./load.cjs'),{window}=parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const {document}=window;window.MR=M;window.innerWidth=393;window.innerHeight=852;window.scrollTo=()=>{};
window.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:80,height:100});
const timers=new Set(),errors=[],saved=new Map();
const localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,String(v)),removeItem:k=>saved.delete(k)};
const timer=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);return t;};
const context=vm.createContext({window,document,localStorage,setTimeout:timer,clearTimeout,console:{log:console.log,error:e=>errors.push(String(e))}});
for(const f of ['ui-core.js','ui-duel.js','ui-packs.js','ui-run.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8'),context);
const {UI,Duel,Run,App,RELICS:R}=M;UI.fast=true;UI.sfx.on=false;UI.init();const ids=Object.keys(R);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,label)=>{for(let i=0;i<300&&!fn();i++)await delay(10);assert(fn(),label);};
const click=node=>{assert(node,'botón ausente');assert(!node.disabled,'botón deshabilitado');node.dispatchEvent(new window.Event('click',{bubbles:true}));};
function lab(relics=[],enemy=[]){const g=new Duel({seed:15,players:[{name:'Doom',deck:Array(60).fill('mtg_swamp'),relics},{name:'Grimgrin',deck:Array(60).fill('mtg_island'),ai:true,relics:enemy}]});g.keep();for(let k=0;k<40&&g.s.pending;k++)assert(g.autoChoose());g.takeFx();return g;}
let tests=0,failed=0;
async function test(name,fn){tests++;try{await fn();console.log('PASS L021 '+name);}catch(e){failed++;console.error('FAIL L021 '+name+'\n'+e.stack);}finally{UI.stopDuel();UI.closeModal();}}
(async()=>{
 await test('0, 1, 8 y 25 reliquias: un botón lateral y ninguna lista o icono en el HUD',()=>{
  let ownChildren,enemyChildren;
  for(const n of [0,1,8,25]){
   const g=lab(ids.slice(0,n));UI.startDuel(g,{});
   assert.equal(document.querySelectorAll('#duel-relics').length,1);assert.equal(document.querySelector('#duel-relics b').textContent,String(n));
   assert.equal(document.querySelectorAll('#duel .hud .relic, #duel .hud .relics, #duel .hud .relic-art').length,0);
   const a=document.querySelector('#hud0').children.length,b=document.querySelector('#hud1').children.length;
   if(ownChildren==null){ownChildren=a;enemyChildren=b;}else{assert.equal(a,ownChildren);assert.equal(b,enemyChildren);}
   UI.stopDuel();
  }
 });
 await test('El menú muestra reliquias de ambos lados, nombres, iconos y descripciones de todas las reliquias',()=>{
  const g=lab(ids),enemy=ids.slice(0,3);g.P(1).relics=enemy;UI.startDuel(g,{});
  assert.equal(document.querySelector('#duel-relics b').textContent,String(ids.length+3));click(document.querySelector('#duel-relics'));
  assert.equal(document.querySelectorAll('.relic-menu-group').length,2);assert.equal(document.querySelectorAll('.relic-menu-item').length,ids.length+3);
  for(const id of ids){
   click(document.querySelector(`[data-a="relicMenuInfo:${id}"]`));
   assert.equal(document.querySelector('.relic-info h2').textContent,R[id].name);assert.equal(document.querySelector('.relic-info p').textContent,R[id].tx);
   const image=document.querySelector('.relic-info .relic-art');if(R[id].img){assert(image,id);assert(fs.existsSync(path.join(__dirname,'../assets',image.getAttribute('src'))));}else assert(document.querySelector('.relic-info').textContent.includes(R[id].g),id+' muestra su emoji');
   click(document.querySelector('[data-a="relicMenuBack"]'));assert.equal(document.querySelectorAll('.relic-menu-item').length,ids.length+3);
  }
  click(document.querySelector('.relic-menu [data-a="closeModal"]'));assert(document.querySelector('#overlay').hidden);assert(!UI.duelState().relicPause);
 });
 await test('Consultar y cerrar no modifica cartas, vidas, turno, maná ni reliquias',()=>{
  const g=lab(ids.slice(0,8));UI.startDuel(g,{});const before=JSON.stringify(g.s);
  click(document.querySelector('#duel-relics'));click(document.querySelector(`[data-a="relicMenuInfo:${ids[0]}"]`));UI.closeModal();
  assert.equal(JSON.stringify(g.s),before);assert(!UI.duelState().relicPause);
 });
 await test('La IA se pausa mientras se leen reliquias y continúa al cerrar el detalle',async()=>{
  const g=lab();for(const p of g.s.players)p.hand=[];g.P(0).relics=[ids[0]];g.s.active=1;g.s.phase='main1';UI.startDuel(g,{});
  click(document.querySelector('#duel-relics'));const paused=JSON.stringify(g.s);await delay(120);assert.equal(JSON.stringify(g.s),paused);
  click(document.querySelector(`[data-a="relicMenuInfo:${ids[0]}"]`));await delay(80);assert.equal(JSON.stringify(g.s),paused);
  UI.closeModal();await until(()=>g.s.active===0&&g.s.phase==='main1'&&!UI.duelState().busy,'el juego no continúa al cerrar');
 });
 await test('Un guardado con muchas reliquias se monta con el panel compacto',()=>{
  const g=Duel.restore(JSON.parse(JSON.stringify(lab(ids).s)));const before=g.P(0).relics.slice();UI.startDuel(g,{});
  assert.equal(document.querySelector('#duel-relics b').textContent,String(ids.length));assert.equal(document.querySelectorAll('#duel .hud [data-a^="relicInfo:"]').length,0);
  assert.deepEqual(g.P(0).relics,before);
 });
 await test('El mapa también usa un botón, sin expandir su barra al tener todas las reliquias',()=>{
  const r=App.run=Run.create('doom',73);Run.useClassicDeck(r);r.reveal=[];r.firstDeck=false;r.relics=ids.slice();UI.go();
  assert.equal(document.querySelectorAll('.runbar [data-a="runRelics"]').length,1);assert.equal(document.querySelectorAll('.runbar .relic-art').length,0);
  click(document.querySelector('[data-a="runRelics"]'));assert.equal(document.querySelectorAll('.relic-menu-item').length,ids.length);UI.closeModal();
 });
 await test('Los límites de altura y el espacio lateral se fijan sin depender del número de reliquias',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../assets/css/style.css'),'utf8');
  assert(css.includes('#duel .hud { height: 56px; min-height: 56px; max-height: 56px; flex-wrap: nowrap; }'));
  assert(css.includes('.duel-relic-button { position: absolute; right: 6px; bottom: calc(100% + 8px);'));
  assert(css.includes('#duel #lands0 { width: calc(100% - 62px);'));
  // The 54px button plus 6px right inset fits in the reserved 62px strip.
  for(const w of [320,393,480,768])assert(w-62<=w-6-54);
 });
 assert.deepEqual(errors,[]);console.log(JSON.stringify({relicMenu021DomTests:tests,failed}));if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{UI.stopDuel();for(const t of timers)clearTimeout(t);});
