/* Sucesora de test_pending_018_dom (v0.2.73): bomba de la interfaz real, habilidades de la IA y decisiones humanas.
 * Thermo-Alchemist (b3_rojo_10) salió del catálogo; como lo que se prueba es el menú de habilidad de la IA
 * (col_ability), se usa una ficha de prueba con su misma habilidad. Goblin Electromancer usa su ID actual. */
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {parseHTML}=require(process.env.MANAROGUE_DOM_MODULE||'linkedom');
const M=require('./load.cjs');
const {window}=parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const {document}=window;window.MR=M;window.innerWidth=420;window.innerHeight=900;
window.scrollTo=()=>{};
const saved=new Map(),localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,String(v)),removeItem:k=>saved.delete(k)};
window.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:80,height:100});
const timers=new Set();const timer=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);return t;};
const errors=[];const context=vm.createContext({window,document,localStorage,setTimeout:timer,clearTimeout,console:{log:console.log,error:e=>errors.push(String(e))}});
for(const f of ['ui-core.js','ui-duel.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8'),context);
const {UI,Duel,CARDS:C}=M;
/* Ficha solo de prueba (nunca la carga la app): la habilidad de Thermo-Alchemist, «Girar: 1 daño a cada oponente». */
C.fx018_thermo={id:'fx018_thermo',name:'Thermo-Alchemist (ficha de prueba)',type:'creature',cost:'1F',r:1,el:'F',p:0,t:3,cardTypes:['creature'],types:['Humano','Chamán'],kw:['defender'],g:'🧪',mech:{abilities:[{label:'Girar: 1 daño a cada oponente',cost:'',tap:true,ops:[{k:'dmg',n:1,w:'opp'}]}]}};UI.fast=true;UI.sfx.on=false;UI.init();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,label)=>{for(let i=0;i<150&&!fn();i++)await delay(10);assert(fn(),label);};
const click=n=>{assert(n,'botón ausente');assert(!n.disabled,'botón deshabilitado');n.dispatchEvent(new window.Event('click',{bubbles:true}));};
function lab(active=0){const g=new Duel({seed:21,players:[{name:'Dr Doom',img:'art/portraits/doom.webp',deck:Array(40).fill('mtg_island')},{name:'Vivi',img:'art/portraits/vivi.webp',deck:Array(40).fill('mtg_mountain'),ai:true}]});g.keep();for(const p of g.s.players)p.hand=[];g.s.active=active;g.s.phase='main1';g.takeFx();return g;}
const put=(g,pl,id)=>{const c=g.enter(pl,g.mk(id));c.sick=false;c.tapped=false;g.flush();return c;};
function thermoPending(){const g=lab(1);put(g,0,'c1_094');put(g,1,'c35_goblin_electromancer');const t=put(g,1,'fx018_thermo');assert(g.activate(1,t.uid));assert.equal(g.s.pending.pl,1);assert.equal(g.s.pending.action.kind,'col_ability');g.takeFx();return {g,t};}
let tests=0,failed=0;
async function test(name,fn){tests++;try{await fn();console.log('PASS L018 '+name);}catch(e){failed++;console.error('FAIL L018 '+name+'\n'+e.stack);}finally{UI.stopDuel();UI.closeModal();}}
(async()=>{
 await test('Thermo-Alchemist enemigo: el menú de habilidad pendiente se resuelve y causa el daño',async()=>{
  const {g,t}=thermoPending();UI.startDuel(g,{});
  await until(()=>g.P(0).life===19,'la IA queda esperando su propio menú de habilidad');
  assert(t.tapped);assert(!g.s.pending);assert(!document.querySelector('#hint').textContent.includes('Elige una carta'));
 });
 await test('Turno real de Vivi: el pump activa Thermo-Alchemist y devuelve el control al jugador',async()=>{
  const g=lab(1);const t=put(g,1,'fx018_thermo');g.takeFx();UI.startDuel(g,{});
  await until(()=>g.s.active===0&&g.s.phase==='main1'&&!g.s.pending&&!UI.duelState().busy,'el turno del rival no termina');
  assert.equal(g.P(0).life,19);assert(t.tapped);assert(!document.querySelector('#primary').disabled);
 });
 await test('Reanudar el duelo guardado con la decisión IA atascada recupera la partida',async()=>{
  const {g}=thermoPending(),h=Duel.restore(JSON.parse(JSON.stringify(g.s)));
  UI.startDuel(h,{});await until(()=>h.P(0).life===19,'el guardado sigue bloqueado');assert(!h.s.pending);
 });
 await test('Decisión humana de Ultron: se puede reabrir con Elegir carta y descartar por clic',async()=>{
  const g=lab(),u=put(g,0,'c1_094');const card=g.mk('c1_093');g.P(0).hand.push(card);
  g.op({k:'mech',a:'connive'},{pl:0,src:u,targets:[]});g.flush();assert.equal(g.s.pending.pl,0);g.takeFx();UI.startDuel(g,{});
  assert(!document.querySelector('#overlay').hidden);UI.closeModal();
  const button=document.querySelector('#primary');assert.equal(button.textContent,'Elegir carta');click(button);
  assert(!document.querySelector('#overlay').hidden);assert.equal(g.s.pending.pl,0);
  const k=g.s.pending.choices.findIndex(c=>c.value===card.uid);assert(k>=0);click(document.querySelector(`[data-a="pick:${k}"]`));
  await until(()=>g.P(0).grave.some(c=>c.uid===card.uid),'no se resolvió el descarte');
 });
 await test('Una elección del jugador en turno rival espera al jugador: la IA no la responde',async()=>{
  const g=lab(1),u=put(g,0,'c1_094');g.P(0).hand.push(g.mk('c1_093'));
  g.op({k:'mech',a:'connive'},{pl:0,src:u,targets:[]});g.flush();const pending=g.s.pending;assert.equal(pending.pl,0);g.takeFx();UI.startDuel(g,{});
  await delay(100);assert.equal(g.s.pending,pending);assert(!document.querySelector('#overlay').hidden);assert(!document.querySelector('#primary').disabled);
 });
 await test('El selector clásico de biblioteca de la IA también se resuelve sin menú humano',async()=>{
  const g=lab();g.P(1).ai=false;g.look(1,3);g.P(1).ai=true;assert.equal(g.s.pending.pl,1);assert.equal(g.s.pending.type,'pick');g.takeFx();
  const before=g.P(1).hand.length;UI.startDuel(g,{});await until(()=>!g.s.pending&&!UI.duelState().busy,'selector de biblioteca IA bloqueado');
  assert.equal(g.P(1).hand.length,before+1);assert(document.querySelector('#overlay').hidden);
 });
 await test('Una partida 0.2.17 se reanuda desde App y conserva expedición, mazo, oro y alientos',async()=>{
  const run=M.Run.create('doom',123,{rush:true});M.Run.useClassicDeck(run);run.gold=321;run.hearts=2;run.stats.encounters=3;
  run.reveal=[];run.firstDeck=false;
  const node=run.map.nodes.find(n=>n.row===0);node.enemyTier=0;run.node=node.id;run.state='duel';
  const {g}=thermoPending(),deck=M.Run.deckIds(run).slice(),hand=g.P(0).hand.map(c=>c.uid);
  saved.set('mana-rogue-v3',JSON.stringify({contentVersion:'0.2.17',run,duel:g.s,practice:null}));
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js/ui-run.js'),'utf8'),context);
  assert(M.App.load(),'la actualización rechaza la partida 0.2.17');M.UI.actions.resume();
  await until(()=>M.App.duel.P(0).life===19,'la partida reanudada sigue bloqueada');
  assert.equal(M.App.run.gold,321);assert.equal(M.App.run.hearts,2);assert.equal(M.App.run.stats.encounters,3);
  assert.equal(M.App.run.node,node.id);assert.deepEqual(Array.from(M.Run.deckIds(M.App.run)),deck);assert.deepEqual(Array.from(M.App.duel.P(0).hand,c=>c.uid),hand);
  M.App.save();assert.equal(M.App.load().contentVersion,'0.2.17');
 });
 assert.deepEqual(errors,[]);console.log(JSON.stringify({pending018DomTests:tests,failed}));if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{UI.stopDuel();for(const t of timers)clearTimeout(t);});
