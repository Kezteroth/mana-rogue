const A = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, CARDS: C } = MR;
const cases = new Map();
const Z='mox41_c10_carrion_feeder', E='col_fdn_227', S='mtg_swamp', I='mtg_island';
const T='bt_zombie', AR='mox41_tok_zombie_army', OR='b3t_army_orc', DS='mox41_doubling_season', X='audit54_double_loss';
function check(id, fn) { A.ok(C[id] && !cases.has(id), id); cases.set(id, fn); }
function duel() {
  const g = new Duel({ seed: 54, players: [{ name:'A', deck:Array(45).fill(S) }, { name:'B', deck:Array(45).fill(I) }] });
  g.keep(); g.s.active=0; g.s.phase='main1'; g.P(0).hand=[]; g.P(1).hand=[];
  return g;
}
const put=(g,id,pl=0,opt={})=>g.enter(pl,g.mk(id),opt);
const land=(g,n,id=S)=>Array.from({length:n},()=>put(g,id));
const field=(g,id,pl=0)=>g.P(pl).field.filter(c=>c.id===id);
const lives=g=>g.s.players.map(p=>p.life);
const use=(g,c,k=0,v)=>g.useAbility(c.pl,{uid:c.uid,instance:c.instance},k,v);
const kill=(g,...cs)=>{g.die(cs);g.flush();};
function pick(g,kind,value) {
  A.equal(g.s.pending?.action.kind,kind);
  const i=g.s.pending.choices.findIndex(q=>q.value===value&&!q.disabled);
  A.ok(i>=0,String(value)); A.ok(g.choose(i));
}
function attack(g,...cs) {
  for(const c of cs)c.sick=false;
  A.ok(g.declareAttackers(0,cs.map(c=>c.uid))); g.flush();
}

check(Z,id=>{
  const g=duel(), z=put(g,id), a=put(g,E), enemy=put(g,E,1);
  A.ok(g.kw(z,'cantblock')&&!use(g,z,0,enemy.uid)&&g.find(enemy.uid));
  A.ok(use(g,z)); pick(g,'vamp53Cost',a.uid);
  A.equal(z.counters,1); A.equal(g.s.avLastSac.uid,a.uid);
  A.ok(use(g,z,0,z.uid)&&!g.find(z.uid));
});
check('mox41_c10_gray_merchant_of_asphodel',id=>{
  const g=duel(); put(g,X); put(g,Z); put(g,Z,1); put(g,id); g.flush();
  A.deepEqual(lives(g),[26,14]);
});
check('mox41_c10_lord_of_the_accursed',id=>{
  const g=duel(), l=put(g,id), a=put(g,Z), b=put(g,Z,1), elf=put(g,E); land(g,2);
  A.deepEqual(g.stats(a),{p:2,t:2}); A.deepEqual(g.stats(l),{p:2,t:3});
  A.ok(!g.kw(a,'menace')&&!use(g,l)); l.sick=false;
  A.ok(use(g,l)); g.flush();
  A.ok(l.tapped&&g.kw(a,'menace')&&g.kw(b,'menace')&&g.kw(l,'menace')&&!g.kw(elf,'menace'));
  g.cleanup(0); A.ok(!g.kw(a,'menace')&&!g.kw(b,'menace'));
});
check('mox41_fleshbag_marauder',id=>{
  let g=duel();
  const a=put(g,E), b=put(g,Z,1), c=put(g,E,1), f=put(g,id); g.flush();
  A.equal(g.s.pending?.pl,0); A.ok(g.find(b.uid)&&g.find(c.uid));
  pick(g,'z54Sacrifice',f.uid);
  A.equal(g.s.pending?.pl,1); A.ok(g.find(f.uid)&&g.find(b.uid));
  g=Duel.restore(g.s); pick(g,'z54Sacrifice',b.uid);
  A.ok(!g.find(f.uid)&&!g.find(b.uid)&&g.find(a.uid)&&g.find(c.uid));
});
check('mox41_graf_harvest',id=>{
  const g=duel(), a=put(g,id), z=put(g,Z), one=g.mk(E), two=g.mk(Z);
  g.P(0).grave.push(one,two,g.mk(S)); g.P(1).grave.push(g.mk(E)); land(g,4);
  A.ok(g.kw(z,'menace')&&use(g,a));
  A.deepEqual(g.s.pending.choices.map(c=>c.value).filter(Boolean),[one.uid,two.uid]);
  pick(g,'z54Payment',null); A.ok(!g.lands(0).some(c=>c.tapped)&&!g.P(0).exile.length);
  A.ok(use(g,a)); pick(g,'z54Payment',two.uid);
  A.equal(g.P(0).exile[0].uid,two.uid);
  A.equal(field(g,T).length,1); A.ok(g.kw(field(g,T)[0],'menace'));
});
check('mtg_diregraf_captain',id=>{
  const g=duel(), a=put(g,id), b=put(g,Z), rival=put(g,Z,1);
  A.ok(g.kw(a,'deathtouch')); A.equal(g.stats(b).p,2);
  kill(g,rival); A.deepEqual(lives(g),[20,20]);
  g.P(1).hexproofTurn54=g.s.turn; kill(g,b); A.deepEqual(lives(g),[20,20]);
  delete g.P(1).hexproofTurn54; kill(g,a,put(g,Z)); A.deepEqual(lives(g),[20,19]);
});
check('mox41_eternal_skylord',id=>{
  const g=duel(), a=put(g,OR,0,{token:true,counters:2}), b=put(g,AR,0,{token:true,counters:1});
  const ordinary=put(g,Z), foe=g.createTokens(1,T,1)[0];
  put(g,id);g.flush();pick(g,'z54Army',a.uid);
  A.equal(a.counters,4); A.equal(b.counters,1);
  A.ok(g.hasType(a,'Orco')&&g.hasType(a,'Zombi')&&g.kw(a,'flying')&&g.kw(b,'flying'));
  A.ok(!g.kw(ordinary,'flying')&&!g.kw(foe,'flying'));
});
check('c35_gleaming_overseer',id=>{
  const g=duel(), a=put(g,id), b=put(g,Z), foe=g.createTokens(1,T,1)[0];g.flush();
  const [army]=field(g,AR);
  A.ok(army&&army.counters===1&&g.kw(army,'hexproof')&&g.kw(army,'menace'));
  A.ok(!g.kw(a,'hexproof')&&!g.kw(b,'menace')&&!g.kw(foe,'hexproof'));
});
check('mox41_c10_lazotep_plating',id=>{
  let g=duel(); const elf=put(g,E), season=put(g,DS), enemy=put(g,E,1);land(g,2,I);
  const spell=g.mk(id);g.P(0).hand=[spell];A.ok(g.play(0,spell.uid,[]));
  const armies=field(g,AR); A.equal(armies.length,2);
  g=Duel.restore(g.s);pick(g,'z54Army',armies[1].uid);
  const [army]=field(g,AR);
  A.equal(field(g,AR).length,1); A.equal(army.uid,armies[1].uid); A.equal(army.counters,2);
  A.ok(g.kw(army,'hexproof')&&g.kw(g.find(elf.uid),'hexproof')&&g.kw(g.find(season.uid),'hexproof'));
  A.ok(!g.kw(army,'indestructible')&&!g.kw(g.find(enemy.uid),'hexproof'));
  A.ok(!g.legal(1,{tg:'any'},0,[]).includes('P0')&&!g.legal(1,{tg:'perm'},0,[]).includes(season.uid));
  A.ok(g.legal(0,{tg:'player'},0,[]).includes('P0')); g.cleanup(0);
  A.ok(g.legal(1,{tg:'any'},0,[]).includes('P0')&&!g.kw(army,'hexproof'));
});
check('mtg_undead_augur',id=>{
  const g=duel(),a=put(g,id),b=put(g,Z);
  kill(g,put(g,Z,1),put(g,E)); A.deepEqual(lives(g),[20,20]);
  kill(g,a,b); A.deepEqual(lives(g),[18,20]); A.equal(g.P(0).hand.length,2);
});
check('b1_fdc_120',id=>{
  const g=duel(),a=put(g,E),b=put(g,E,1);a.tt+=4;b.tt+=4;
  put(g,id);g.flush();A.equal(a.tp,-1);A.equal(b.tp,-1);
  const z=put(g,Z,1);g.flush();A.equal(a.tp,-2);A.equal(b.tp,-2);A.equal(z.tp,0);
});
check('b1_tdc_196',id=>{
  const g=duel(), top=g.P(0).lib.slice(0,6).map(c=>c.uid), a=put(g,id);
  g.flush();g.sacrifice([a]);g.flush();A.deepEqual(g.P(0).grave.filter(c=>c.uid!==a.uid).map(c=>c.uid),top);
});
check('mox41_lazotep_chancellor',id=>{
  const g=duel();put(g,id);put(g,id);land(g,1);
  const card=g.mk(E);g.P(0).hand=[card];A.ok(g.discard(0,card.uid,true));g.flush();
  pick(g,'z54Chancellor',false);A.equal(field(g,AR).length,0);
  pick(g,'z54Chancellor',true);A.equal(field(g,AR)[0].counters,2);A.equal(g.s.pending,null);
});
check('b3_negro_08',id=>{
  for(const mode of [0,1]){
    const g=duel(), a=put(g,id), b=put(g,E,1);b.tt+=3;kill(g,a);
    A.ok(g.s.pending&&g.choose(mode));
    if(mode===0){pick(g,'b2_target',b.uid);A.equal(b.tp,-1);}
    else A.equal(field(g,'ct_treasure').length,1);
  }
});
check('c35_bladestitched_skaab',id=>{
  const g=duel(),a=put(g,id),b=put(g,Z),c=put(g,Z,1);
  A.deepEqual(g.stats(a),{p:2,t:3});A.deepEqual(g.stats(b),{p:2,t:1});A.deepEqual(g.stats(c),{p:1,t:1});
});
check('mox41_c10_ghoulish_procession',id=>{
  const g=duel();put(g,id);
  kill(g,g.createTokens(1,T,1)[0]);A.equal(g.zombies(0).length,0);
  kill(g,put(g,E,1),put(g,E));
  const [d]=field(g,'token_zombie_decayed');
  A.ok(d&&g.kw(d,'decay')&&!g.canBlock(d,put(g,E,1)));
  kill(g,put(g,E));A.equal(g.zombies(0).length,1);
  attack(g,d);g.leaveCombat(d.uid);g.endCombat();
  A.ok(!g.find(d.uid));A.equal(g.s.avLastSac.uid,d.uid);
  g.startTurn(1);kill(g,put(g,E,1));A.equal(field(g,'token_zombie_decayed').length,1);
});
check('mtg_archghoul_of_thraben',id=>{
  const g=duel();put(g,id);const top=g.mk(Z),next=g.mk(E);g.P(0).lib.unshift(top,next);
  kill(g,put(g,Z));pick(g,'archghoul','hand');A.equal(g.P(0).hand[0].uid,top.uid);
  kill(g,put(g,Z));A.ok(!g.s.pending.choices.some(c=>c.value==='hand'));
  pick(g,'archghoul','mill');A.ok(g.P(0).grave.some(c=>c.uid===next.uid));
});
check('mox41_c10_gravecrawler',id=>{
  const g=duel(),card=g.mk(id);g.P(0).grave.push(card);land(g,1);put(g,Z,1);
  A.ok(!g.canCastGrave(0,card.uid));put(g,Z);
  A.ok(g.canCastGrave(0,card.uid)&&g.castGrave(0,card.uid)&&g.kw(g.find(card.uid),'cantblock'));
});
check('mox41_c10_cryptbreaker',id=>{
  const g=duel(),a=put(g,id), z=put(g,Z), y=put(g,Z), spare=put(g,Z), enemy=put(g,Z,1);
  const card=g.mk(E);g.P(0).hand=[card];land(g,2);
  A.ok(!use(g,a));a.sick=false;A.ok(use(g,a));
  A.ok(!a.tapped&&field(g,T).length===0);pick(g,'vamp53Cost',card.uid);
  A.ok(a.tapped&&field(g,T).length===1&&g.find(a.uid));
  const [token]=field(g,T);A.ok(use(g,a,1));pick(g,'z54Payment',z.uid);
  A.ok(!z.tapped&&!g.s.pending.choices.some(x=>x.value===z.uid||x.value===enemy.uid));
  pick(g,'z54Payment',token.uid);pick(g,'z54Payment',y.uid);
  A.ok(z.tapped&&token.tapped&&y.tapped&&!spare.tapped);
  A.deepEqual(lives(g),[19,20]);A.equal(g.P(0).hand.length,1);
});
check('b3_negro_06',id=>{
  const g=duel(),a=put(g,id),[copy]=g.createTokens(0,id,1);
  kill(g,copy);A.deepEqual(lives(g),[20,20]);kill(g,a,put(g,E));
  A.deepEqual(lives(g),[18,20]);A.equal(g.P(0).hand.length,2);
});
check('mox41_c10_dreadhorde_invasion',id=>{
  const g=duel();put(g,id);g.startTurn(0);const [army]=field(g,AR);
  A.ok(army&&army.counters===1);A.equal(g.P(0).life,19);
  const [small]=g.createTokens(0,T,1),real=put(g,Z);g.addCounters(army,5);g.addCounters(real,5);
  attack(g,army,small,real);A.ok(g.kw(army,'lifelink')&&!g.kw(small,'lifelink')&&!g.kw(real,'lifelink'));
});
check('mox41_plague_belcher',id=>{
  const g=duel(),a=put(g,Z),enemy=put(g,Z,1);a.tt+=6;put(g,DS);const b=put(g,id);g.flush();
  A.ok(g.kw(b,'menace')&&!g.s.pending.choices.some(c=>c.value===enemy.uid));
  pick(g,'b2_target',a.uid);A.equal(a.counters,-4);kill(g,a,b);A.equal(g.P(1).life,19);
});
check('mox41_c10_death_baron',id=>{
  const g=duel(),a=put(g,id),b=put(g,E),c=put(g,Z),d=put(g,Z,1);
  b.extraTypes=['Esqueleto'];c.extraTypes=['Esqueleto'];
  A.ok(g.kw(b,'deathtouch')&&g.kw(c,'deathtouch')&&!g.kw(a,'deathtouch')&&!g.kw(d,'deathtouch'));
  A.equal(g.stats(c).p,2);A.equal(g.stats(b).p,C[E].p+1);
});
check('mox41_endless_ranks_of_the_dead',id=>{
  const g=duel();put(g,id);for(let i=0;i<5;i++)put(g,Z);put(g,Z,1);g.startTurn(0);
  A.equal(field(g,T).length,2);
});
check('b1_mid_91',id=>{
  const g=duel(),a=put(g,id); g.flush();A.equal(a.counters,0);
  put(g,Z,1);put(g,E);g.flush();A.equal(a.counters,0);
  g.createTokens(0,T,2);g.flush();A.equal(a.counters,2);
});
A.equal(cases.size,25);
C[X]={...C[E],id:X,cost:'',mech:{bloodletter35:true}};
const failures=[];
for(const [id,fn] of cases) {
  try {fn(id);}
  catch(err){failures.push(id);console.error(id+': '+(process.env.MR_AUDIT_LOADER?err.message.split('\n')[0]:err.stack));}
}
delete C[X];
A.equal(failures.length,0, 'Fallos '+failures.length+'/25: '+failures.join(', '));
console.log('OK v0.2.54: 25 cartas del sobre de Grimgrin.');
