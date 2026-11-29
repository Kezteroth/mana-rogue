/* Pruebas del intérprete genérico de mecánicas (engine-mecanicas.js): cada mecánica se define una vez y las cartas de
 * colección, B1 y B2 la comparten. Aquí se comprueba la normalización de datos antiguos y, sobre todo, que mecánicas
 * de sobres distintos interactúan bien entre sí. */
const assert=require('assert');
const MR=require('./load-rules-fixtures.cjs'),{CARDS:C,Duel,AI}=MR;
let n=0,failed=0;
function test(name,fn){n++;try{fn();console.log('PASS MEC '+name);}catch(e){failed++;console.log('FAIL MEC '+name+'\n     '+(e.stack||e).toString().split('\n').slice(0,3).join('\n     '));}}
function lab(){const g=new Duel({seed:9,players:[{name:'A',deck:Array(30).fill('mtg_forest')},{name:'B',deck:Array(30).fill('mtg_mountain')}]});g.keep();g.takeFx();for(const p of g.s.players)p.hand=[];return g;}
const put=(g,pl,id,o)=>{const c=g.enter(pl,g.mk(id),o||{});c.sick=false;c.tapped=false;g.flush();return c;};
const give=(g,pl,id)=>{const c=g.mk(id);g.P(pl).hand.push(c);return c;};
function pick(g,fn){const q=g.s.pending;assert(q,'no hay decisión pendiente');const k=fn?q.choices.findIndex(c=>!c.disabled&&fn(c)):q.choices.map((c,k)=>({c,k})).filter(x=>!x.c.disabled).sort((a,b)=>(b.c.score||0)-(a.c.score||0))[0].k;assert(k>=0,'opción no encontrada en '+q.choices.map(c=>c.label).join(' | '));assert(g.choose(k));}
const label=s=>c=>String(c.label).includes(s);
function skip(g){while(g.s.pending){const k=g.s.pending.choices.findIndex(c=>c.value==null&&!c.disabled);if(k<0)return drain(g);g.choose(k);}}
function drain(g,max){for(let i=0;i<(max||40)&&g.s.pending;i++)pick(g);}
const M=MR.mech;

/* Cartas de prueba escritas directamente en el formato canónico d.mech */
MR.add.card('mt_hidra','Hidra de prueba','creature','V',{el:'V',r:1,g:'🃏',p:0,t:0,types:['Hidra'],sub:'Hidra',tx:'Prueba',
  mech:{x:{counters:true},kicker:{cost:'2',label:'Estímulo {2}'},discount:[{per:'artifacts',n:1}]},etb:[{k:'ctr',n:2,w:'self',if:'kicked'}]});
MR.add.card('mt_trasgo','Trasgo guerrero de prueba','creature','3F',{el:'F',r:1,g:'🃏',p:2,t:2,types:['Trasgo','Guerrero'],sub:'Trasgo Guerrero',tx:'Prueba'});
for(const id of ['mt_hidra','mt_trasgo'])C[id].collectibleOverride=false;

/* 042-fase4-mec */ if(C.col_fdn_711&&C.b1_tmt_43&&C.b2_blanco_32) test('Normaliza los campos heredados de colección, B1 y B2 al mismo formato',()=>{
  assert.deepEqual(M.of(C.col_fdn_711).kicker.cost,{g:5,c:[]},'estímulo de colección');
  assert.equal(M.of(C.b1_tmt_43).discount[0].per,'artifacts','afinidad por artefactos (B1)');
  assert.deepEqual(M.of(C.b1_hob_122).discount[0].per,{sub:'Elfo'},'afinidad por tipo (B1)');
  assert.deepEqual(M.of(C.b2_blanco_32).discount[0].per,{sub:'Caballero'},'B2 reutiliza la afinidad');
  assert.equal(M.of(C.col_hob_108).equip.p,2,'equipo de colección');
  assert.equal(M.of(C.b1_afc_202).equip.loseFlying,true,'equipo B1');
  assert.deepEqual(M.of(C.b2_blanco_30).equip.cost,{g:2,c:['S','S']},'equipo B2');
  assert(M.of(C.b2_verde_21).aura.blank&&M.of(C.b2_verde_21).aura.base,'aura B2 con anular y base');
  assert.equal(M.of(C.b1_msc_786).aura.p,2,'aura B1');
  assert.deepEqual(M.of(C.col_hob_84).add,[{sac:'artifact_creature',orMana:4}],'coste adicional de colección');
  assert(M.of(C.b2_verde_32).x.counters&&!M.of(C.col_fdn_88).x.counters,'X con y sin contadores');
  assert(M.of(C.b2_blanco_03).adventure&&M.of(C.b2_verde_07).bestow&&M.of(C.b2_blanco_08).alt,'caras alternativas');});

test('Formato canónico: X + estímulo + afinidad en una misma carta; la afinidad reduce también lo añadido por X',()=>{
  const g=lab();for(let k=0;k<4;k++)put(g,0,'mtg_forest');g.makeTokens(0,'treasure',2);
  const k=g.spellCost(0,C.mt_hidra,{zone:'hand',targets:[],x:3,kicked:true});assert.deepEqual([k.g,k.c],[3,['V']],'V + 3 + 2 − 2 artefactos');
  const c=give(g,0,'mt_hidra');assert(g.play(0,c.uid,[]));pick(g,label('X = 3'));pick(g,label('Pagar'));drain(g);
  const h=g.P(0).field.find(x=>x.id==='mt_hidra');assert(h,'en el campo');assert.equal(h.counters,5,'3 por X + 2 por estímulo');assert(h.kicked&&h.xPaid===3);
  const used=g.P(0).field.filter(x=>x.id==='mtg_forest'&&x.tapped).length+(2-g.P(0).field.filter(x=>g.isTreasure(x)).length);assert.equal(used,4,'paga 4 manás');});

test('Guardar y cargar a mitad del estímulo continúa el lanzamiento',()=>{
  const g=lab();for(let k=0;k<6;k++)put(g,0,'mtg_forest');const c=give(g,0,'mt_hidra');assert(g.play(0,c.uid,[]));pick(g,label('X = 2'));
  assert.equal(g.s.pending.action.kind,'mech');const h=Duel.restore(JSON.parse(JSON.stringify(g.s)));pick(h,label('Pagar'));drain(h);
  assert.equal(h.P(0).field.find(x=>x.id==='mt_hidra').counters,4);});

test('Afinidad B1 cuenta artefactos de cualquier sobre (Tesoros y equipo B2)',()=>{
  const g=lab();g.makeTokens(0,'treasure',2);put(g,0,'b2_blanco_30');skip(g);g._b1CostPl=0;try{assert.equal(g.costOf(C.b1_tmt_43,[]).g,3,'6 − 3');}finally{delete g._b1CostPl;}});

test('Las reducciones de fuentes de B1 y B2 se suman en un mismo hechizo',()=>{
  const g=lab();put(g,0,'b1_plst_j22_548');put(g,0,'b2_rojo_07');assert.equal(g.spellCost(0,C.mt_trasgo,{zone:'hand',targets:[]}).g,1,'3 − 1 (Trasgo, B1) − 1 (Guerrero, B2)');});

test('Tesoro y Comida son las mismas fichas para todos los sobres',()=>{
  const g=lab();g.op({k:'b2',a:'treasure',n:1},{pl:0,targets:[]});g.op({k:'mech',a:'treasure',n:1,tapped:true},{pl:0,targets:[]});g.op({k:'b2',a:'food',n:1},{pl:0,targets:[]});
  const tr=g.P(0).field.filter(c=>g.isTreasure(c)),fo=g.P(0).field.filter(c=>g.isFood(c));assert.equal(tr.length,2);assert(tr.every(c=>c.id===M.tokens.treasure));assert.equal(fo.length,1);assert.equal(fo[0].id,M.tokens.food);
  assert.equal(g.b2N({treasures:true},{pl:0}),2,'B2 cuenta los Tesoros');assert(g.sacOK('food',fo[0],0)&&g.sacOK('treasure',tr[0],0));
  put(g,0,'mtg_forest');put(g,0,'mtg_forest');const life=g.P(0).life;assert(g.activate(0,fo[0].uid));pick(g,x=>x.value===0);drain(g);assert.equal(g.P(0).life,life+3,'la Comida de B1 funciona creada por B2');});

test('Contadores con palabra clave: el de arrollar de B1 y el de B2 son el mismo y permanecen',()=>{
  const g=lab();const c=put(g,0,'v_oso');g.op({k:'b2',a:'trampleCounter'},{pl:0,targets:[c.uid]});g.addKwCounter(c,'trample');g.op({k:'mech',a:'kwCounter',kw:'flying'},{pl:0,targets:[c.uid]});
  assert.deepEqual(c.counterKw,['trample','flying']);assert(g.kw(c,'trample')&&g.kw(c,'flying'));g.endTurn(0);assert(g.kw(c,'trample'),'no caduca');
  const base=g.stats(c);g.addCounters(c,2);g.addCounters(c,-1);assert.deepEqual(g.stats(c),{p:base.p+1,t:base.t+1},'+1/+1 y -1/-1 se anulan');assert.equal(c.counters,1);});

test('Equipos de colección, B1 y B2 en la misma criatura: se suman y «pierde vuelo» gana a «da vuelo»',()=>{
  const g=lab();const b=put(g,0,'v_oso'),base=g.stats(b),sp=put(g,0,'col_hob_108'),ham=put(g,0,'b1_afc_202'),b30=put(g,0,'b2_blanco_30');skip(g);
  for(const e of [sp,ham,b30])e.attached={uid:b.uid,instance:b.instance};
  assert.deepEqual(g.stats(b),{p:base.p+2+10+2,t:base.t+0+10+2});assert(!g.kw(b,'flying'),'el martillo quita vuelo');assert(g.kw(b,'first'),'primer golpe de B2');
  g.die([ham]);g.flush();assert(g.kw(b,'flying'),'sin martillo vuelve el vuelo');g.die([b]);g.flush();assert(!sp.attached&&!b30.attached,'se desanexan al morir la criatura');});

test('Equipar es una sola habilidad: la reducción de Dwarven Mauler (B1) abarata el equipo B2',()=>{
  const g=lab();const m=put(g,0,'b1_hob_95'),eq=put(g,0,'b2_blanco_30');skip(g);assert(!eq.attached);put(g,0,'mtg_plains');put(g,0,'mtg_plains');
  const k=g.abilities(eq).findIndex(a=>a.kind==='equip');assert(k>=0,'habilidad Equipar');assert.equal(g.abilities(eq)[k].label,'Equipar · {2SS}');
  assert(g.abilityOK(eq,g.abilities(eq)[k],k),'con solo WW basta si el objetivo es el Mauler');assert(g.useAbility(0,{uid:eq.uid,instance:eq.instance},k,m.uid));g.flush();
  assert.equal(eq.attached.uid,m.uid);assert.deepEqual(g.stats(m),{p:C.b1_hob_95.p+2,t:C.b1_hob_95.t+2});});

test('Aura B2 que anula y fija la base + equipo B1: base 3/3 más +10/+10 y sin habilidades; al morir cae el aura',()=>{
  const g=lab();const b=put(g,1,'s_raptor'),ham=put(g,1,'b1_afc_202');ham.attached={uid:b.uid,instance:b.instance};
  const au=g.enter(0,g.mk('b2_verde_21'),{targets:[b.uid]});g.flush();assert.equal(au.attached.uid,b.uid);
  assert(g.blanked(b));assert.deepEqual(g.stats(b),{p:13,t:13});for(const k of C.s_raptor.kw||[])assert(!g.kw(b,k),'pierde '+k);
  g.die([b]);g.flush();assert(!g.P(0).field.some(x=>x.uid===au.uid),'el aura va al cementerio');assert(!ham.attached);});

test('Coste adicional de colección pagado sacrificando un Tesoro: no se usa como maná y se sacrifica al pagar',()=>{
  const g=lab();const sw=put(g,0,'mtg_swamp');const [tr]=g.makeTokens(0,'treasure',1);const t=put(g,1,'v_oso');const c=give(g,0,'col_hob_84');
  assert(g.play(0,c.uid,[t.uid]));pick(g,x=>x.value===tr.uid);drain(g);assert(!g.find(tr.uid),'Tesoro sacrificado');assert(sw.tapped,'el pantano paga');assert(!g.find(t.uid),'objetivo destruido');});

test('Coste adicional de B2 pagado con maná alternativo no existe, pero el de colección sí ofrece «Pagar {4}»',()=>{
  const g=lab();for(let k=0;k<5;k++)put(g,0,'mtg_swamp');const t=put(g,1,'v_oso');const c=give(g,0,'col_hob_84');assert(g.play(0,c.uid,[t.uid]));
  assert(g.s.pending.choices.some(x=>x.value==='mana'&&!x.disabled));pick(g,x=>x.value==='mana');drain(g);assert(!g.find(t.uid));assert.equal(g.P(0).field.filter(x=>x.tapped).length,5);});

test('Una mecánica nueva se añade con MR.mech.define y se combina con las existentes',()=>{
  const spec=M.define('pruebaConvocar',{read:d=>d.mech&&d.mech.pruebaConvocar,discount(pl,d,m){return this.creatures(pl).filter(c=>!c.tapped).length*m.n;}});
  try{MR.add.card('mt_convocar','Convocatoria de prueba','creature','5V',{el:'V',r:1,g:'🃏',p:3,t:3,tx:'Prueba',mech:{pruebaConvocar:{n:1},discount:[{per:'artifacts',n:1}]}});C.mt_convocar.collectibleOverride=false;
    const g=lab();put(g,0,'v_oso');put(g,0,'v_oso');g.makeTokens(0,'treasure',1);assert.equal(g.spellCost(0,C.mt_convocar,{zone:'hand',targets:[]}).g,2,'5 − 2 criaturas − 1 artefacto');}
  finally{M.list.splice(M.list.indexOf(spec),1);M.reset();}});

test('Disparadores y efectos comunes: una carta escrita solo en mech reacciona a cartas de cualquier sobre',()=>{
  MR.add.card('mt_vigia','Vigía de prueba','creature','2S',{el:'S',r:1,g:'🃏',p:1,t:1,tx:'Prueba',mech:{on:[
    {when:'enter',ops:[{k:'gain',n:2,w:'you'}]},
    {when:'allyEnter',f:{sub:'Oso'},ops:[{k:'mech',a:'treasure',n:1}]},
    {when:'attacks',ops:[{k:'dmg',n:1,w:'opp'}]},
    {when:'dies',ops:[{k:'mech',a:'food',n:1}]},
    {when:'cast',f:{type:'instant'},ops:[{k:'mech',a:'kwCounter',kw:'trample',w:'self'}]}]}});C.mt_vigia.collectibleOverride=false;
  const g=lab();const life=g.P(0).life;const v=put(g,0,'mt_vigia');assert.equal(g.P(0).life,life+2,'enter');
  put(g,0,'v_oso');assert.equal(g.P(0).field.filter(c=>g.isTreasure(c)).length,1,'allyEnter con un oso de otro sobre');
  for(let k=0;k<2;k++)put(g,0,'mtg_mountain');const bolt=g.mk('f_chispazo');g.P(0).hand.push(bolt);assert(g.play(0,bolt.uid,['P1']));drain(g);assert(g.kw(v,'trample'),'cast + kwCounter');
  const opp=g.P(1).life;g.s.phase='combat';g.emit({t:'attack',pl:0,uids:[v.uid]});g.flush();assert.equal(g.P(1).life,opp-1,'attacks');
  g.die([v]);g.flush();assert.equal(g.P(0).field.filter(c=>g.isFood(c)).length,1,'dies');});

test('Las operaciones {k:"mech"} y {k:"b2"} son el mismo vocabulario',()=>{
  const g=lab();g.op({k:'mech',a:'treasure',n:{count:{type:'land'}}},{pl:0,targets:[]});assert.equal(g.P(0).field.filter(c=>g.isTreasure(c)).length,0,'cantidad dinámica');
  put(g,0,'mtg_forest');g.op({k:'mech',a:'treasure',n:{count:{type:'land'}}},{pl:0,targets:[]});g.op({k:'b2',a:'treasure',n:1},{pl:0,targets:[]});assert.equal(g.P(0).field.filter(c=>g.isTreasure(c)).length,2);
  g.P(0).lib.unshift(g.mk('v_oso'));g.op({k:'mech',a:'scry',n:1},{pl:0,targets:[]});assert(g.s.pending&&g.s.pending.action.kind==='b2_scry','adivinar pregunta');});

test('40 duelos IA con mazos que mezclan colección, B1 y B2 terminan sin bloqueo',()=>{
  const pool=Object.values(C).filter(d=>!d.token&&!d.b2Face&&d.type!=='land'&&(d.b1Member||d.b2Member||/^col_/.test(d.id))&&(d.el||'').length===1&&'VF'.includes(d.el)&&!/^mt_/.test(d.id)).map(d=>d.id);const res=[0,0,0];
  for(let seed=1;seed<=40;seed++){const deck=off=>['mtg_forest','mtg_forest','mtg_forest','mtg_mountain','mtg_mountain','mtg_mountain'].concat(Array.from({length:9},(_,k)=>pool[(seed*13+k*7+off)%pool.length]));const d0=deck(0).concat(deck(0)),d1=deck(5).concat(deck(5));
    const g=new Duel({seed,first:seed%2,players:[{name:'A',deck:d0,ai:true},{name:'B',deck:d1,ai:true}]});const w=AI.simulate(g,60);res[w==null?2:w]++;}
  console.log('     duelos mezclados',JSON.stringify(res));assert(res[2]<=2,'demasiados duelos sin terminar');});

console.log(JSON.stringify({mechanicTests:n,failed}));if(failed)process.exitCode=1;
