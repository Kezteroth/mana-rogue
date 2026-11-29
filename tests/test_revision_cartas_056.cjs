const A = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, CARDS: C } = MR, cases = new Map();
const KON = 'mox41b_c21_syr_konrad_the_grim', PUT = 'c21_putrefy', GARR = 'mox41b_c21_garruk_s_uprising';
const BURIED = 'mox41b_c21_buried_alive', ST = 'mox41b_stitch_together', TERR = 'c21_terramorphic_expanse';
const MY = 'c21_myriad_landscape', SAL = 'c21_grisly_salvage', RHY = 'c21_rhythm_wild';
const SUP = 'mox41b_c21_stitcher_s_supplier', AL = 'c21_altar_goyf', RIV = 'c21_riveteers_overlook';
const ANA = 'c21_aftermath_analyst', MOLE = 'mox41b_c21_pothole_mole', SIZ = 'mox41b_c21_sizzling_changeling';
const FP = 'c21_fabled_passage', SEL = 'c21_selvala', GOYF = 'mox41b_c21_lhurgoyf', MOR = 'mox41b_c21_mortivore';
const IGNITION = 'mox41b_c21_chandra_s_ignition', DEAD = 'mox41b_deadbridge_chant', WT = 'mox41b_c21_worldly_tutor';
const MU = 'mox41b_c21_multani_yavimaya_s_avatar', NEX = 'c21_maskwood_nexus', HIE = 'mox41b_c21_ignoble_hierarch';
const S = 'mtg_swamp', F = 'mtg_forest', M = 'mtg_mountain', I = 'mtg_island', P = 'mtg_plains';
const E = 'col_fdn_227', Z = 'bt_zombie', GRIM = 'mtg_grimgrin_corpse_born', ART = NEX;
const CS = 'mox41_c10_counterspell', TK = 'c21t_shapeshifter', HEX = 'audit56_hex', LETHAL = 'audit56_lethal';
const fixtures = [HEX, LETHAL];
C[HEX] = { ...C[E], id: HEX, kw: ['hexproof'] };
C[LETHAL] = { ...C[E], id: LETHAL, p: 3, t: 4, kw: ['deathtouch','lifelink'] };

function check(id, fn) { A.ok(C[id] && !cases.has(id), id); cases.set(id, fn); }
function duel() {
  const g = new Duel({ seed: 56, players: [{name:'A',deck:Array(50).fill(S)}, {name:'B',deck:Array(50).fill(I)}] });
  g.keep(); g.s.active=0; g.s.phase='main1'; g.P(0).hand=[]; g.P(1).hand=[];
  return g;
}
const put = (g,id,pl=0,options={}) => g.enter(pl,g.mk(id),options);
const lands = (g,ids,pl=0) => ids.map(id => put(g,id,pl));
const add = (g,zone,ids,pl=0) => ids.map(id => { const c=g.mk(id); g.P(pl)[zone].push(c); return c; });
const setTop = (g,ids,pl=0) => { g.P(pl).lib=[]; return add(g,'lib',ids.concat(Array(25).fill(pl===0?S:I)),pl); };
const flush = g => { g.flush(); return g; };
const cast = (g,id,pl=0,tt=[]) => { const [c]=add(g,'hand',[id],pl); A.ok(g.play(pl,c.uid,tt)); return c; };
const use = (g,c,k=0) => g.useAbility(c.pl,c,k);
const ops = (g,list,src,pl=0,targets=[]) => list.forEach(o => g.op(o,{pl,src,targets}));
function pick(g,want,alternate) {
  const q=g.s.pending;
  A.ok(q,'Debe haber una elección');
  const pred = typeof want==='function' ? want : x=>x.value===want || alternate!=null && x.value===alternate;
  const i=q.choices.findIndex(c=>!c.disabled&&pred(c));
  A.ok(i>=0,JSON.stringify(q.choices)); A.ok(g.choose(i));
}
function capture(g) {
  const events=[], emit=g.emit;
  g.emit=function(e){ events.push({ ...e, enteredTapped:e.t==='enter' ? g.find(e.uid)?.tapped : undefined }); return emit.call(this,e); };
  return events;
}
function end(g) { g.s.phase='main2'; A.ok(g.endTurn(g.s.active)); }

check(KON,id=>{
  let g=duel(); const kon=put(g,id), ally=put(g,E), other=put(g,Z,1,{token:true});
  g.die([kon,ally,other]); flush(g); A.equal(g.P(1).life,18);
  g=duel(); const watcher=put(g,id); lands(g,[S,S]); setTop(g,[E]); setTop(g,[E],1);
  A.ok(use(g,watcher)); flush(g); A.equal(g.P(1).life,18);
  const own=g.P(0).grave.shift(), rival=g.P(1).grave.shift();
  g.P(0).exile.push(own); g.P(1).exile.push(rival); g.emit({t:'exile',uid:own.uid}); flush(g);
  A.equal(g.P(1).life,17);
  const [countered]=add(g,'hand',[E],1); g.sendSpellAway({pl:1,card:countered},true); flush(g);
  A.equal(g.P(1).life,16);
});
check(PUT,id=>{
  const g=duel(), art=put(g,ART,1), hex=put(g,HEX,1), regen=put(g,LETHAL,1);
  regen.regenShield=g.s.turn; lands(g,[S,F,F]);
  const legal=g.legal(0,C[id],0,[]); A.ok(legal.includes(art.uid)&&legal.includes(regen.uid)&&!legal.includes(hex.uid));
  cast(g,id,0,[regen.uid]); A.ok(!g.find(regen.uid)&&g.find(art.uid));
});
check(GARR,id=>{
  let g=duel(); put(g,id); put(g,GRIM); flush(g); A.equal(g.P(0).hand.length,1);
  g=duel(); const first=put(g,GRIM); put(g,id); g.die([first]); flush(g); A.equal(g.P(0).hand.length,0);
  g=duel(); put(g,id); flush(g); const strong=put(g,GRIM); strong.tp=-3;
  A.equal(g.P(0).hand.length,0); flush(g); A.equal(g.P(0).hand.length,1);
  A.ok(g.kw(strong,'trample'));
});
check(BURIED,id=>{
  const g=duel(), candidates=Object.values(C).filter(d=>d.type==='creature'&&!d.token).slice(0,16).map(d=>d.id);
  const top=setTop(g,candidates); lands(g,[S,S,S]); cast(g,id);
  const last=top[15];
  pick(g,last.uid); A.ok(g.P(0).lib.includes(last),'La búsqueda aún se está resolviendo');
  pick(g,top[0].uid); pick(g,null);
  A.ok(g.P(0).grave.includes(last)&&g.P(0).grave.includes(top[0])&&!g.P(0).lib.includes(last));
  A.equal(g.P(0).grave.filter(c=>C[c.id].type==='creature').length,2);
});
check(ST,id=>{
  let g=duel(); const [a,b]=add(g,'grave',[E,GRIM,S,S,S,S,S]); lands(g,[S,S]);
  const other=put(g,E,1);
  A.deepEqual(g.legal(0,C[id],0,[]),[a.uid,b.uid]);
  cast(g,id,0,[a.uid]); A.ok(g.find(a.uid)&&g.P(0).grave.includes(b)&&g.find(other.uid));
  g=duel(); const [c]=add(g,'grave',[E,S,S,S,S,S]); lands(g,[S,S]); cast(g,id,0,[c.uid]);
  A.ok(g.P(0).hand.includes(c)&&!g.find(c.uid));
});
check(TERR,id=>{
  const g=duel(), [target]=setTop(g,[F]), land=put(g,id);
  A.deepEqual(g.floatLandColors(0,land.uid),[]);
  A.ok(use(g,land)); pick(g,target.uid,F);
  A.ok(!g.find(land.uid)&&g.find(target.uid)?.tapped);
});
check(MY,id=>{
  const g=duel(), [a,b,swamp]=setTop(g,[F,F,S]), land=put(g,id);
  A.ok(land.tapped); land.tapped=false; A.deepEqual(g.floatLandColors(0,land.uid),['C']);
  lands(g,[S,S]); A.ok(use(g,land)); pick(g,a.uid,F);
  A.ok(!g.s.pending.choices.some(c=>c.value===swamp.uid||c.value===S));
  pick(g,b.uid,F); A.ok(g.find(a.uid)?.tapped&&g.find(b.uid)?.tapped&&!g.find(land.uid));
});
check(SAL,id=>{
  const g=duel(), top=setTop(g,[E,RHY,F,GRIM,CS,F]); lands(g,[S,F]); const events=capture(g);
  cast(g,id); A.ok(events.some(e=>e.t==='reveal'&&e.ids.length===5));
  A.deepEqual(g.s.pending.choices.filter(c=>!c.disabled).map(c=>c.value),[top[0].uid,top[2].uid,top[3].uid,null]);
  A.equal(g.s.pending.choices.filter(c=>c.disabled).length,2);
  pick(g,top[2].uid); A.ok(g.P(0).hand.includes(top[2])&&g.P(0).lib.includes(top[5]));
  A.equal(g.P(0).grave.length,5);
});
check(RHY,id=>{
  const g=duel(); put(g,id); put(g,id); lands(g,[F]); lands(g,[I,I],1);
  const [counter]=add(g,'hand',[CS],1);
  const casted=cast(g,E); pick(g,x=>x.value?.uid===counter.uid);
  A.ok(!g.find(casted.uid),'Disturbio se elige antes de entrar');
  const events=capture(g);
  pick(g,'counter','ctr'); pick(g,'haste');
  const elf=g.find(casted.uid);
  A.ok(elf&&g.kw(elf,'haste')&&elf.counters===1&&g.P(1).grave.includes(counter));
  A.ok(events.some(e=>e.t==='enter'&&e.uid===elf.uid));
  g.cleanup(0); A.ok(g.kw(elf,'haste'));
  put(g,Z,0,{token:true}); flush(g); A.equal(g.s.pending,null);
});
check(SUP,id=>{
  const g=duel(); setTop(g,[S,F,E,S,M,E]); const p=g.P(0), supplier=put(g,id);
  flush(g); A.equal(p.grave.length,3); g.sacrifice([supplier]); flush(g);
  A.equal(p.grave.length,7); A.ok(p.grave.some(c=>c.id===id));
});
check(AL,id=>{
  const g=duel(), altar=put(g,id), a=put(g,GRIM), b=put(g,E);
  add(g,'grave',[ART,E]); add(g,'grave',[AL,F],1);
  A.ok(g.kw(a,'trample')===false && !g.kw(b,'trample'));
  A.ok(MR.hasCardType(C[altar.id],'kindred'));
  b.sick=false; A.ok(g.declareAttackers(0,[b.uid]));
  A.equal(g.stats(b).p,C[E].p+4);
  const other=duel(), goyf=put(other,GOYF);
  put(other,id); A.ok(other.kw(goyf,'trample'));
});
check(RIV,id=>{
  const g=duel(), [a,b]=setTop(g,[F,I]), land=put(g,id);
  A.deepEqual(g.floatLandColors(0,land.uid),[]);
  A.equal(g.P(0).life,20); flush(g);
  A.ok(!g.find(land.uid)&&!g.s.pending.choices.some(x=>x.value===b.uid||x.value===I));
  pick(g,a.uid,F); A.ok(g.find(a.uid)?.tapped); A.equal(g.P(0).life,21);
  const other=duel(); setTop(other,[]); const src=put(other,id); other.bounce(src); flush(other);
  A.equal(other.P(0).life,20);
});
check(ANA,id=>{
  const g=duel(); const top=setTop(g,[F,E,I]); const analyst=put(g,id); flush(g);
  A.deepEqual(g.P(0).grave.slice(),top.slice(0,3));
  const [spent]=lands(g,[S,S,S,S]); A.ok(!g.canActivate(analyst.uid)); spent.tapped=true; lands(g,[F]);
  A.ok(use(g,analyst)); flush(g);
  A.ok(g.find(top[0].uid)?.tapped&&g.find(top[2].uid)?.tapped&&!g.find(analyst.uid));
  A.ok(g.P(0).grave.includes(top[1]));
});
check(MOLE,id=>{
  const g=duel(), [old]=add(g,'grave',[S]), top=setTop(g,[F,E,I]);
  put(g,id); flush(g);
  A.deepEqual(new Set(g.s.pending.choices.map(c=>c.value)),new Set([old.uid,top[0].uid,top[2].uid,null]));
  pick(g,old.uid); A.ok(g.P(0).hand.includes(old));
});
check(SIZ,id=>{
  const g=duel(); g.s.active=1; const [top]=setTop(g,[F]); const sizzling=put(g,id);
  A.ok(g.hasType(sizzling,'Zombi')&&g.cardHasType(0,C[id],'Trasgo'));
  A.deepEqual(C[id].types,['Cambiaformas']);
  g.die([sizzling]); flush(g); A.ok(g.P(0).exile.includes(top)&&top.playPl===0);
  end(g); A.equal(g.s.active,0);
  A.ok(g.canExternal(0,top.uid,'exile'));
  end(g); end(g); A.equal(g.s.active,0);
  A.ok(!g.canExternal(0,top.uid,'exile'));
});
check(FP,id=>{
  const g=duel(), [top]=setTop(g,[F]), land=put(g,id);
  A.deepEqual(g.floatLandColors(0,land.uid),[]);
  lands(g,[S,I,M]); const ev=capture(g);
  A.ok(use(g,land)); pick(g,top.uid,F);
  A.ok(ev.some(e=>e.t==='enter'&&e.uid===top.uid&&e.enteredTapped));
  A.ok(ev.some(e=>e.t==='untap'&&e.uid===top.uid)&&!g.find(top.uid).tapped);
});
check(SEL,id=>{
  const g=duel(), s=put(g,id), entering=put(g,GRIM,1); flush(g);
  A.equal(g.s.pending?.pl,1); pick(g,true); A.equal(g.P(1).hand.length,1);
  put(g,LETHAL,1); entering.tp=-3; flush(g);
  A.equal(g.s.pending?.pl,1); pick(g,null); A.equal(g.P(1).hand.length,1);
  s.sick=false; lands(g,[F]); A.ok(use(g,s));
  pick(g,x=>x.value?.e==='F'&&x.value.n===1); pick(g,x=>x.value?.e==='V'&&x.value.n===1);
  A.deepEqual(g.P(0).manaPool,{F:1,V:1});
  A.deepEqual(C[id].printing,{set:'M3C',number:'246',foil:false});
  g.die([entering,...g.creatures(1)]); flush(g);
  const leaving=put(g,LETHAL,1); leaving.tp=-2; g.bounce(leaving); flush(g);
  A.equal(g.s.pending,null,'Recuerda la fuerza con la que la criatura salió');
});
check(GOYF,id=>{
  const g=duel(), c=put(g,id);
  A.deepEqual(g.stats(c),{p:0,t:1});
  add(g,'grave',[E,F]); add(g,'grave',[MOR,ART],1);
  A.deepEqual(g.stats(c),{p:2,t:3}); g.P(1).grave.shift();
  A.deepEqual(g.stats(c),{p:1,t:2});
  const blanked=g.blanked;
  g.blanked=x=>x?.uid===c.uid||blanked.call(g,x);
  A.deepEqual(g.stats(c),{p:0,t:1});
});
check(MOR,id=>{
  const g=duel(); add(g,'grave',[E]); add(g,'grave',[MOLE],1); const mort=put(g,id);
  A.deepEqual(g.stats(mort),{p:2,t:2}); lands(g,[S,S]);
  A.ok(use(g,mort)&&use(g,mort)); g.hurt(mort,2,false,1); flush(g);
  A.ok(g.find(mort.uid)&&mort.tapped&&mort.damage===0);
  g.destroyPermanents([mort]); A.ok(g.find(mort.uid));
  g.hurt(mort,2,false,1); flush(g); A.ok(!g.find(mort.uid));
});
check(IGNITION,id=>{
  const g=duel(), src=put(g,LETHAL), own=put(g,E), enemy=put(g,HEX,1), artifact=put(g,ART,1);
  lands(g,[M,M,M,M,M]);
  A.deepEqual(new Set(g.legal(0,C[id],0,[])),new Set([src.uid,own.uid]));
  cast(g,id,0,[src.uid]); A.equal(g.P(1).life,17); A.equal(g.P(0).life,29);
  A.ok(g.find(src.uid)&&g.find(artifact.uid)&&!g.find(own.uid)&&!g.find(enemy.uid));
});
check(DEAD,id=>{
  let g=duel(), enchant=put(g,id); flush(g); A.equal(g.P(0).grave.length,10);
  g.P(0).grave=[]; const [c]=add(g,'grave',[E,S]);
  let read=0; g.random=()=>{read++;return 0;};
  ops(g,C[id].upkeep,enchant); flush(g); A.equal(read,1); A.ok(g.find(c.uid));
  g=duel(); enchant=put(g,id); flush(g); g.P(0).grave=[];
  const [land]=add(g,'grave',[S]); ops(g,C[id].upkeep,enchant); A.ok(g.P(0).hand.includes(land));
});
check(WT,id=>{
  const g=duel(), choices=Object.values(C).filter(c=>c.type==='creature'&&!c.token).slice(0,15).map(c=>c.id);
  const deck=setTop(g,choices); lands(g,[F]); const events=capture(g); cast(g,id);
  pick(g,deck[14].uid);
  A.equal(g.P(0).lib[0],deck[14]); A.ok(events.some(e=>e.t==='reveal'&&e.ids.includes(deck[14].id)));
});
check(MU,id=>{
  const g=duel(), a=put(g,id); const [forest,swamp,island]=lands(g,[F,S,I]);
  add(g,'grave',[F]); A.deepEqual(g.stats(a),{p:4,t:4});
  A.ok(g.kw(a,'trample')&&g.kw(a,'reach'));
  g.die([a]); flush(g);
  swamp.owner=1; g.s.active=1; g.s.phase='main1';
  A.ok(g.b2GraveAbilities(0,a.uid).some(x=>x.k===901));
  A.ok(g.b2UseGrave(0,a.uid,901)); pick(g,swamp.uid); pick(g,island.uid);
  A.ok(g.P(1).hand.some(c=>c.uid===swamp.uid)&&g.P(0).hand.some(c=>c.uid===island.uid));
  A.ok(g.P(0).hand.some(c=>c.uid===a.uid)&&g.find(forest.uid));
});
check(NEX,id=>{
  const g=duel(), nexus=put(g,id), elf=put(g,E), [dead]=add(g,'grave',[E]);
  A.ok(g.hasType(elf,'Lhurgoyf')&&g.cardHasType(0,C[dead.id],'Zombi')); lands(g,[S,S,S]);
  A.ok(use(g,nexus)); flush(g);
  const token=g.creatures(0).find(c=>c.id===TK); A.ok(token&&token.token&&g.hasType(token,'Guerrero'));
  A.deepEqual(g.stats(token),{p:2,t:2});
  A.deepEqual(C[TK].printing,{set:'TDRC',number:'4'}); A.equal(C[TK].el,'M');
});
check(HIE,id=>{
  const g=duel(), c=put(g,id), a=put(g,E);
  A.equal(g.manaSources(0,{g:0,c:[]}).some(m=>m.uid===c.uid),false);
  c.sick=false; A.equal(g.manaSources(0,{g:0,c:[]}).find(m=>m.uid===c.uid)?.colors,'NFV');
  A.ok(use(g,c)); pick(g,'N'); A.equal(g.P(0).manaPool.N,1); A.ok(c.tapped);
  a.sick=false; A.ok(g.declareAttackers(0,[a.uid])); A.equal(g.stats(a).p,C[E].p+1);
});

A.equal(cases.size,25);
let failures=0;
for(const [id,fn] of cases) {
  try { fn(id); }
  catch(err) { failures++; console.error(id + ': ' + err.stack); }
}
for(const id of fixtures) delete C[id];
if(failures) process.exitCode=1;
console.log('Revisión v0.2.56 · '+(25-failures)+'/25 cartas superaron sus escenarios');
