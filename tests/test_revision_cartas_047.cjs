const assert = require('node:assert/strict');
const MR = require('./load.cjs');
const { CARDS, Duel, parseCost } = MR;
const checked = new Set();
const ELF='col_fdn_227', GOB='mox41b_c19_goblin_warchief';
const BOLT='mox41_c11_lightning_bolt', DOOM='c1_026', NAY='c6_049';
const ISLAND='mtg_island', SWAMP='mtg_swamp';
const lands={S:'mtg_plains',M:ISLAND,N:SWAMP,F:'mtg_mountain',V:'mtg_forest'};
const actualBlack=Object.values(CARDS).find(d=>d.id==='col_fdn_77')?.id||'grim_butcher';
const enchant=Object.values(CARDS).find(c=>c.name==='Necroduality').id;
const artifact='c35_chromatic_lantern';
function check(id, fn){assert(CARDS[id],id);fn(id);checked.add(id);}
function duel(){
 const g=new Duel({seed:47,players:[{name:'A',deck:Array(40).fill(SWAMP)},{name:'B',deck:Array(40).fill(ISLAND)}]});
 g.keep();g.s.active=0;g.s.phase='main1';g.takeFx();return g;
}
function enter(g,id,pl=0,opts={}){return g.enter(pl,g.mk(id),opts);}
function mana(g,cost,pl=0){
 const p=parseCost(cost);
 for(const c of p.c)enter(g,lands[c],pl);
 for(let i=0;i<p.g;i++)enter(g,SWAMP,pl);
}
function cast(g,id,targets=[],pl=0){
 const card=g.mk(id);g.P(pl).hand.push(card);
 assert(g.play(pl,card.uid,targets),id+' debe poder lanzarse');
 return card;
}
function choose(g,kind,test){
 const p=g.s.pending;
 assert.equal(p?.action.kind,kind);
 const idx=p.choices.findIndex(test);
 assert(idx>=0,kind+': falta opción');
 assert(!p.choices[idx].disabled);
 assert(g.chooseExtra(idx));
}
const val=x=>c=>c.value===x, ref=x=>c=>c.value?.uid===x.uid;
function resume(g){return Duel.restore(JSON.parse(JSON.stringify(g.s)));}

check('mox41b_fury',id=>{
 let g=duel();
 const own=enter(g,ELF), foe=enter(g,GOB,1);
 const red=g.mk(BOLT), fakeRed=g.mk(lands.F), black=g.mk(DOOM);
 g.P(0).hand=[red,fakeRed,black];
 const c=cast(g,id);
 assert.equal(g.s.pending.action.m,'evoke');
 assert.deepEqual(g.s.pending.choices.map(o=>o.value),[red.uid]);
 g=resume(g);
 choose(g,'mech',val(red.uid));
 assert(g.P(0).exile.some(x=>x.uid===red.uid));
 choose(g,'tribalEvokeOrder',val(true));
 assert(g.find(c.uid));
 choose(g,'tribalFuryTarget',ref(own));
 choose(g,'tribalFuryAmount',val(1));
 choose(g,'tribalFuryTarget',ref(foe));
 choose(g,'tribalFuryAmount',val(3));
 assert(!g.find(own.uid)&&!g.find(foe.uid)&&!g.find(c.uid));
 assert(g.P(0).grave.some(x=>x.uid===c.uid));
 assert(g.takeFx().filter(e=>e.t==='dmg').some(e=>e.uid===foe.uid&&e.n===3));
 for(const pl of [0,1])assert.equal(g.P(pl).life,20);
 g=duel();
 mana(g,CARDS[id].cost);
 const normal=cast(g,id);
 choose(g,'tribalFuryTarget',val(null));
 assert(g.find(normal.uid));
 assert(g.kw(g.find(normal.uid),'double'));
});

check('mox41b_grief',id=>{
 let g=duel();
 const pitch=g.mk(DOOM), wrong=g.mk(BOLT), swamp=g.mk(SWAMP);
 const foe=[g.mk(ISLAND),g.mk(ELF),g.mk(artifact)];
 g.P(0).hand=[wrong,pitch,swamp];
 g.P(1).hand=foe.slice();
 const c=cast(g,id);
 choose(g,'mech',val(pitch.uid));
 choose(g,'tribalEvokeOrder',val(false));
 assert.deepEqual(g.s.pending.choices.map(c=>c.value),foe.slice(1).map(c=>c.uid));
 assert.deepEqual(g.takeFx().find(e=>e.reason==='grief').ids,foe.map(c=>c.id));
 choose(g,'tribalGriefCard',val(foe[2].uid));
 assert(g.P(1).grave.some(x=>x.uid===foe[2].uid));
 assert(!g.find(c.uid)&&g.P(0).exile.some(x=>x.uid===pitch.uid));
 g=duel();
 const only=g.mk(id), wrongColor=g.mk(BOLT);
 g.P(0).hand=[only,wrongColor,g.mk(SWAMP)];
 assert(!g.playable(0,only.uid));
});

check(NAY,id=>{
 for(const {team,available,pay,tax} of [
  {team:false,available:2,pay:true,tax:2},
  {team:false,available:2,pay:false,tax:2},
  {team:true,available:4,pay:true,tax:4},
  {team:true,available:3,pay:false,tax:4}
 ]){
  let g=duel();
  const target=enter(g,ELF,1), use=enter(g,GOB,1);
  mana(g,CARDS[id].cost,1);
  g.P(1).hand=[g.mk(id)];
  mana(g,'F');
  for(let i=0;i<available;i++)enter(g,SWAMP);
  const spell=cast(g,BOLT,['P1']);
  choose(g,'col_counter_response',c=>c.value?.kind==='counter');
  if(team){
   assert.equal(g.s.pending.choices.find(c=>c.value==='confirm').disabled,true);
   choose(g,'h34_teamwork_pick',ref(use));
   choose(g,'h34_teamwork_pick',val('confirm'));
  }else choose(g,'h34_teamwork_pick',val('skip'));
  assert.equal(g.s.pending?.action.tax,tax);
  assert.equal(g.s.pending?.pl,0);
  assert.equal(use.tapped,team);
  assert.equal(target.tapped,false);
  assert.equal(g.s.pending.choices.find(c=>c.value===true).disabled,available<tax);
  g=resume(g);
  choose(g,'col_counter_tax',val(pay));
  assert.equal(g.P(1).life,pay?17:20);
  assert(g.P(0).grave.some(x=>x.uid===spell.uid));
  assert.equal(g.takeFx().some(e=>e.t==='counter'&&e.uid===spell.uid),!pay);
 }
});

for(const id of [BOLT,'mox41_c12_lightning_bolt','mox41_c14_lightning_bolt','col_msh_142'])check(id, name=>{
 for(const whom of [0,1,'creature']){
  const g=duel(), crit=enter(g,GOB,1), rock=enter(g,artifact,1);
  mana(g,CARDS[name].cost);
  const legal=g.legal(0,CARDS[name],0,[]);
  assert(legal.includes('P0')&&legal.includes('P1')&&legal.includes(crit.uid)&&!legal.includes(rock.uid));
  cast(g,name,[whom==='creature'?crit.uid:'P'+whom]);
  if(whom==='creature'){assert(!g.find(crit.uid));assert.equal(g.P(1).life,20);}
  else assert.equal(g.P(whom).life,17);
 }
});

check(DOOM,id=>{
 const g=duel(), black=enter(g,actualBlack,1), other=enter(g,ELF), foe=enter(g,GOB,1);
 const legal=g.legal(0,CARDS[id],0,[]);
 assert(legal.includes(other.uid)&&legal.includes(foe.uid)&&!legal.includes(black.uid));
 mana(g,CARDS[id].cost);
 cast(g,id,[other.uid]);
 assert(!g.find(other.uid)&&g.find(black.uid));
});

for(const id of ['mox41_infernal_grasp','mox41b_c20_infernal_grasp','mox41_withering_torment'])check(id,name=>{
 const g=duel();
 const own=enter(g,ELF), enemy=enter(g,GOB,1), eng=enter(g,enchant,1), rock=enter(g,artifact,1);
 const legal=g.legal(0,CARDS[name],0,[]);
 assert(legal.includes(own.uid)&&legal.includes(enemy.uid)&&!legal.includes(rock.uid));
 assert.equal(legal.includes(eng.uid),name==='mox41_withering_torment');
 mana(g,CARDS[name].cost);
 const victim=name==='mox41_withering_torment'?eng:own;
 cast(g,name,[victim.uid]);
 assert(!g.find(victim.uid));
 assert.equal(g.P(0).life,18);
});

check('mox41b_terminate',id=>{
 const g=duel(), own=enter(g,ELF), foe=enter(g,GOB,1);
 own.regenShield=g.s.turn;
 mana(g,CARDS[id].cost);
 assert(g.legal(0,CARDS[id],0,[]).includes(own.uid));
 cast(g,id,[own.uid]);
 assert(!g.find(own.uid));
 assert(g.find(foe.uid));
 const other=duel(), shield=enter(other,ELF,1);
 shield.damage=1;shield.regenShield=other.s.turn;
 other.op({k:'destroy',w:'t'},{pl:0,targets:[shield.uid]});
 assert(other.find(shield.uid)&&shield.tapped&&shield.damage===0);
});

for(const id of ['c6_042','mox41_c9_swords_to_plowshares','mox41b_c18_swords_to_plowshares'])check(id,name=>{
 const g=duel(), owned=g.mk(ELF);
 const body=g.enter(1,{...owned,owner:0},{});
 body.counters=2;
 mana(g,CARDS[name].cost);
 const own=enter(g,ELF);
 const legal=g.legal(0,CARDS[name],0,[]);
 assert(legal.includes(body.uid)&&legal.includes(own.uid)&&!legal.includes('P1'));
 const power=g.stats(body).p;
 cast(g,name,[body.uid]);
 assert(!g.find(body.uid)&&g.P(0).exile.some(c=>c.uid===body.uid));
 assert.equal(g.P(1).life,20+power);
 assert.equal(g.P(0).life,20);
 const leaves=duel(), night=enter(leaves,'mox41b_night_incarnate',1), fragile=enter(leaves,ELF);
 mana(leaves,CARDS[name].cost);
 cast(leaves,name,[night.uid]);
 assert(!leaves.find(fragile.uid),'exiliar debe disparar la salida del campo');
 assert(!leaves.find(night.uid));
});

for(const id of ['mox41_c14_opt','mox41b_c18_opt','b3_azul_02'])check(id,name=>{
 for(const keep of [true,false]){
  const g=duel(), top=g.mk(ELF), second=g.mk(ISLAND), last=g.mk(SWAMP);
  g.P(0).lib=[top,second,last];mana(g,CARDS[name].cost);
  cast(g,name);
  const surveil=name==='b3_azul_02';
  choose(g,'b2_scry',val(keep?'top':'away'));
  assert(g.P(0).hand.some(c=>c.uid===(keep?top:second).uid));
  if(!keep){
    if(surveil) assert(g.P(0).grave.some(c=>c.uid===top.uid));
    else assert.equal(g.P(0).lib.at(-1).uid,top.uid);
  }
 }
});

check('mox41_c13_dark_ritual',id=>{
 const g=duel();mana(g,'N');cast(g,id);
 assert.equal(g.P(0).manaPool.N,3);
 assert.equal(g.lands(0).filter(c=>c.tapped).length,1);
});

check('mox41b_harmonize',id=>{
 const g=duel(), before=g.P(0).hand.length;
 mana(g,CARDS[id].cost);
 const expected=g.P(0).lib.slice(0,3).map(c=>c.uid);
 cast(g,id);
 assert.equal(g.P(0).hand.length,before+3);
 assert.deepEqual(g.P(0).hand.slice(-3).map(c=>c.uid),expected);
});

check('mox41_repel_calamity',id=>{
 const g=duel(), power=enter(g,ELF), tough=enter(g,ELF,1), small=enter(g,ELF,1);
 power.tp=3;tough.tt=3;
 const opts=g.legal(0,CARDS[id],0,[]);
 assert(opts.includes(power.uid)&&opts.includes(tough.uid)&&!opts.includes(small.uid));
 mana(g,CARDS[id].cost);
 cast(g,id,[tough.uid]);assert(!g.find(tough.uid));
});

for(const id of ['mox41_bedevil','mox41_c10_hero_s_downfall'])check(id,name=>{
 const g=duel(), own=enter(g,ELF), enemy=enter(g,GOB,1), permanent=enter(g,artifact,1);
 const opts=g.legal(0,CARDS[name],0,[]);
 assert(opts.includes(own.uid)&&opts.includes(enemy.uid));
 const bedevil=name==='mox41_bedevil';
 assert.equal(opts.includes(permanent.uid),bedevil);
 mana(g,CARDS[name].cost);
 const victim=bedevil?permanent:own;
 cast(g,name,[victim.uid]);assert(!g.find(victim.uid));
});

check('mox41_c13_sign_in_blood',id=>{
 for(const dest of [0,1]){
  const g=duel(), before=g.P(dest).hand.length;
  mana(g,CARDS[id].cost);
  cast(g,id,['P'+dest]);
  assert.equal(g.P(dest).hand.length,before+2);
  assert.equal(g.P(dest).life,18);assert.equal(g.P(1-dest).life,20);
 }
});

check('mox41_explore',id=>{
 const g=duel(), top=g.P(0).lib[0], before=g.P(0).hand.length;
 mana(g,CARDS[id].cost);
 cast(g,id);
 assert.equal(g.P(0).hand.length,before+1);
 assert(g.P(0).hand.some(c=>c.uid===top.uid));
 for(let i=0;i<2;i++)cast(g,ISLAND);
 const third=g.mk(ISLAND);g.P(0).hand.push(third);
 assert(!g.playable(0,third.uid));
});

assert.equal(checked.size,25);
console.log('OK v0.2.47 · 25 IDs revisados y comprobados por carta.');
module.exports = checked;

