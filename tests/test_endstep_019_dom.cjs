const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {parseHTML}=require(process.env.MANAROGUE_DOM_MODULE||'linkedom');
const M=require('./load.cjs'),{window}=parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const {document}=window;window.MR=M;window.innerWidth=420;window.innerHeight=900;
window.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:80,height:100});
const timers=new Set(),errors=[];
const timer=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);return t;};
const context=vm.createContext({window,document,setTimeout:timer,clearTimeout,console:{log:console.log,error:e=>errors.push(String(e))}});
for(const f of ['ui-core.js','ui-duel.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js',f),'utf8'),context);
const {UI,Duel}=M;UI.fast=true;UI.sfx.on=false;UI.init();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,label)=>{for(let i=0;i<300&&!fn();i++)await delay(10);assert(fn(),label);};
function click(node){assert(node,'botón ausente');assert(!node.disabled,'botón deshabilitado');node.dispatchEvent(new window.Event('click',{bubbles:true}));}
async function pick(g,kind,value){await until(()=>!UI.duelState().busy&&g.s.pending&&g.s.pending.action.kind===kind,'decisión ausente: '+kind);const k=g.s.pending.choices.findIndex(c=>c.value===value&&!c.disabled);assert(k>=0);click(document.querySelector(`[data-a="pick:${k}"]`));}
(async()=>{
 const g=new Duel({seed:23,players:[{name:'Doom',deck:Array(40).fill('mtg_swamp')},{name:'Vivi',deck:Array(40).fill('mtg_island'),ai:true}]});g.keep();g.s.phase='main2';for(const p of g.s.players)p.hand=[];
 const s=g.enter(0,g.mk('c1_079')),dead=g.enter(1,g.mk('c1_002'));g.die([dead]);g.flush();const card=g.mk('c1_093');g.P(0).hand.push(card);const lib=g.P(0).lib.length;g.takeFx();UI.startDuel(g,{});
 assert(document.querySelector('#primary').textContent.includes('Fin'));click(document.querySelector('#primary'));
 await pick(g,'b2_target',s.uid);assert.equal(g.s.phase,'end');await pick(g,'av_connive',card.uid);
 await until(()=>g.s.turn===3&&g.s.active===0&&g.s.phase==='main1'&&!g.s.pending&&!UI.duelState().busy,'no terminó la ronda tras el descarte');
 assert.equal(s.counters,1);assert.equal(g.P(0).lib.length,lib-2,'un robo por confabular y otro por el turno nuevo');assert(!g.s.endStep);
 assert(!document.querySelector('#hint').textContent.includes('Elige una carta'));
 UI.stopDuel();UI.closeModal();
 const h=Duel.restore(require('./fixtures-endstep-018.json').discard),oldCard=h.P(0).hand.find(c=>c.id==='c1_093');UI.startDuel(h,{});
 await pick(h,'av_connive',oldCard.uid);await until(()=>h.s.turn>=2&&!h.s.endStep,'no se recuperó el paso final del guardado anterior');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({endstep019DomTests:2,failed:0}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{UI.stopDuel();for(const t of timers)clearTimeout(t);});
