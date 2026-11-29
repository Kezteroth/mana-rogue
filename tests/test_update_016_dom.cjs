/* Interacciones de interfaz en DOM: no reemplaza una prueba visual en Android. */
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {parseHTML}=require(process.env.MANAROGUE_DOM_MODULE||'linkedom');
const M=require('./load.cjs');
const {window}=parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const {document}=window;window.MR=M;window.innerWidth=420;window.innerHeight=900;
window.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:80,height:100});
const timers=new Set();const timer=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);return t;};
const errors=[];const context=vm.createContext({window,document,setTimeout:timer,clearTimeout,console:{log:console.log,error:e=>errors.push(e)}});
for(const f of ['ui-core.js','ui-duel.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8'),context);
const {UI,Duel,CARDS:C}=M;UI.fast=true;UI.sfx.on=false;UI.init();
const lab=()=>{const g=new Duel({seed:21,players:[{deck:Array(40).fill('mtg_island')},{deck:Array(40).fill('mtg_island')}]});g.keep();g.P(0).hand=[];g.takeFx();return g;};
const put=(g,id)=>{const c=g.enter(0,g.mk(id));g.flush();return c;};
const click=n=>{assert(n,'botón ausente');assert(!n.disabled,'botón deshabilitado');n.dispatchEvent(new window.Event('click',{bubbles:true}));};
const idle=async()=>{for(let i=0;i<300&&UI.duelState().busy;i++)await new Promise(r=>setTimeout(r,10));assert(!UI.duelState().busy,'acción bloqueada');};
(async()=>{
  let g=lab();const p=put(g,'c1_099'),v=put(g,'c1_002');g.takeFx();UI.startDuel(g,{});
  assert(document.querySelector(`[data-k="c${p.uid}"] .chip-ability`));
  UI.detail(p.id,p,g);let button=document.querySelector(`[data-a="abilityUse:${p.uid}:0"]`);assert(button,'Plan debe mostrar su habilidad genérica');click(button);await idle();
  assert(g.s.pending&&g.s.pending.choices.some(c=>c.value===v.uid));
  const k=g.s.pending.choices.findIndex(c=>c.value===v.uid);UI.actions.pick(k);await idle();assert(v.tapped);assert.equal(p.avCounters.plan,1);
  UI.detail(p.id,p,g);assert(document.querySelector('.ability-list button').disabled,'sin Villanos enderezados');assert(document.querySelector('#overlay').textContent.includes('Contadores de plan: 1'));UI.closeModal();UI.stopDuel();
  g=lab();put(g,'mtg_swamp');const swarm=g.mk('c1_082');g.P(0).hand.push(swarm);assert(g.discard(0,swarm.uid,true));g.flush();g.takeFx();UI.startDuel(g,{});
  const ready=document.querySelector('#grave-ready');assert(!ready.hidden);assert(ready.textContent.includes('1 jugable'));click(ready);
  button=document.querySelector(`[data-a="graveCast:${swarm.uid}"]`);assert(button.textContent.includes('Mayhem'));assert(button.querySelector('[data-mana="N"]'));click(button);await idle();assert(g.find(swarm.uid));assert(document.querySelector('#grave-ready').hidden);UI.stopDuel();
  // Las cartas con habilidades genéricas de todos los sobres muestran un botón por habilidad.
  let checked=0;for(const d of Object.values(C).filter(d=>['creature','artifact','enchantment','land'].includes(d.type)&&((d.mech||{}).abilities||(d.b2||{}).abilities))){
    const h=lab(),c=h.mk(d.id);Object.assign(c,{pl:0,instance:1,tapped:false,sick:false,damage:0,counters:0});h.P(0).field.push(c);const a=h.abilities(c);if(!a.length)continue;
    UI.detail(d.id,c,h);assert.equal(document.querySelectorAll('.ability-list button').length,a.length,d.name);checked++;
  }
  assert(checked>=70);assert.deepEqual(errors,[]);console.log('PASS DOM 016: Plan activado por clic, selección del Villano, botón Mayhem y '+checked+' cartas con habilidades visibles.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{for(const t of timers)clearTimeout(t);});
