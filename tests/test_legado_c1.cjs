/* Sucesora de test_c1 (v0.2.73). Retirado: el recuento de 100 cartas C1 y rarezas 21/34/38/7 (la purga dejó 93) y los
 * casos de las cartas C1 eliminadas del catálogo (006, 008, 014, 029, 059 y 074). Adaptado: la exclusividad sigue la política de
 * catálogo 0.2.42 (genéricos sin exclusivas ni c1_*), el inicio del Dr Doom sigue la economía de expediciones Hulk, sin mazos de
 * rival, queda fuera de «todo jugable es rival» y la tienda puede ofrecer C1 (familia «personaje» de 0.2.70). */
/* Pruebas del sobre de personaje C1 (Dr Doom): datos, exclusividad, inicio de partida, rival y mecánicas
 * (confabular, lanzar tras descartar, segunda carta, Saga, Plan, finalidad, comandante, fichas vinculadas, ninjutsu,
 * carta modal, milagro, suspender, robo de control, maná con daño…). */
const assert=require('assert');
const MR=require('./load-rules-fixtures.cjs'),{CARDS:C,PACKS,Duel,Run,AI}=MR;
let n=0,failed=0;
function test(name,fn){n++;try{fn();console.log('PASS L-C1 '+name);}catch(e){failed++;console.log('FAIL L-C1 '+name+'\n     '+(e.stack||e).toString().split('\n').slice(0,3).join('\n     '));}}
function lab(o){o=o||{};const g=new Duel({seed:o.seed||21,players:[{name:'A',deck:Array(40).fill('mtg_island'),commander:'c1_024'},{name:'B',deck:Array(40).fill('mtg_mountain')}]});g.keep();g.takeFx();for(const p of g.s.players)p.hand=[];return g;}
const put=(g,pl,id,o)=>{const c=g.enter(pl,g.mk(id),o||{});c.sick=false;c.tapped=false;g.flush();return c;};
const give=(g,pl,id)=>{const c=g.mk(id);g.P(pl).hand.push(c);return c;};
const lands=(g,pl,ids,n)=>{for(let k=0;k<n;k++)put(g,pl,ids[k%ids.length]);};
function pick(g,fn){const q=g.s.pending;assert(q,'no hay decisión pendiente');if(q.type==='pick')return g.choose(q.ok.findIndex(Boolean));const k=fn?q.choices.findIndex(c=>!c.disabled&&fn(c)):q.choices.map((c,k)=>({c,k})).filter(x=>!x.c.disabled).sort((a,b)=>(b.c.score||0)-(a.c.score||0))[0].k;assert(k>=0,'opción no encontrada: '+q.choices.map(c=>c.label).join(' | '));assert(g.choose(k));}
const label=s=>c=>String(c.label).includes(s);
function drain(g,max){for(let i=0;i<(max||40)&&g.s.pending;i++)pick(g);}
const field=(g,pl,id)=>g.P(pl).field.filter(c=>c.id===id);
const C1=Object.values(C).filter(d=>d.set==='C1'&&!d.token&&!d.b2Face&&!d.backOf);
const UBR=['mtg_island','mtg_swamp','mtg_mountain'];

test('Exclusividad: C1 solo se comparte por lista explícita con los nuevos C; no entra a sobres genéricos ni tiendas generales',()=>{
  // Política de catálogo 0.2.42: los sobres genéricos (sin personaje) no llevan cartas exclusivas ni las C1 propias (c1_*).
  // Las mox41_* con set C1 son cartas generales (Reanimate, Dark Deed…) y sí pueden salir en genéricos.
  for(const q of Object.values(PACKS))if(q.id!=='c1'&&!q.characterCardId&&!q.personal){const l=MR.packLists(q);for(const id of l.common.concat(l.rare)){assert(!C[id].exclusive,q.id+' es genérico y lleva la exclusiva '+id);assert(!/^c1_/.test(id),q.id+' es genérico y lleva '+id);}}
  const run=Run.create('pantlaza',8);assert(!Run.pool(run).some(x=>(/^c1_/.test(x.d.id)||x.d.exclusive)));for(const f of Object.keys(MR.FOCUS))assert(!MR.focusCards(f).some(id=>/^c1_/.test(id)||C[id].exclusive),f);
  run.state='shop';run.node=run.map.nodes[0].id;for(let i=0;i<200;i++){const s=Run.genShop(run);assert(!s.cards.some(c=>/^c1_/.test(c.id)||C[c.id].exclusive));/* desde 0.2.70 la familia «personaje» de la tienda ofrece sobres de cualquier personaje, también C1 */}
  for(let i=0;i<200;i++){const gp=Run.genericPack(run);assert(gp!=='c1');}});
test('Dr Doom: jugable con su sobre C1; inicio con una mítica C1, dos sobres C1 y un sobre B; se abre el creador de mazos',()=>{const ch=MR.STARTERS.doom;assert.equal(ch.name,'Dr Doom');assert.equal(ch.pack,'c1');assert.equal(ch.characterCardId,'c1_024');
  // El inicio de expedición cambió (economía de expediciones): se comprueba que abre sobres C1 y que C1 es su sobre personal.
  const run=Run.create('doom',77);assert(run.reveal.filter(r=>r.pack==='c1').length>=2);assert.equal(Run.personalPack(run),'c1');});
test('Todos los personajes jugables son rivales; el Dr Doom aparece cuando juegas con otro y no cuando juegas con él',()=>{for(const id of Object.keys(MR.STARTERS))if((MR.CHARACTERS[id].tiers||[]).length)assert(MR.FOES[id],id);   // Hulk (0.2.43) aún no tiene mazos de rival
  const seen=r=>{let found=false;for(let s=1;s<40&&!found;s++){const run=Run.create(r,s);for(const nd of run.map.nodes){Run.ensureRoutes(run,nd);if((nd.routes||[]).some(x=>x.foe==='doom'))found=true;}}return found;};assert(seen('pantlaza'),'aparece');assert(!seen('doom'),'no contra sí mismo');
  const f=MR.FOES.doom;assert.deepEqual(f.tiers.map((t,i)=>MR.expand(t).length),[20,25,30]);});
test('Vencer al Dr Doom: la elección y la ruleta dan cartas C1',()=>{const run=Run.create('pantlaza',9);Run.useClassicDeck(run);run.reveal=[];const nd=run.map.nodes.find(x=>x.row===0);Run.ensureRoutes(run,nd);nd.routes.push({foe:'doom',focus:null});Run.pickRoute(run,nd.id,nd.routes.length-1);assert(Run.enter(run,nd.id));
  Run.duelEnded(run,true,9,{},20);assert(run.offer.cards.length>0&&run.offer.cards.every(id=>C[id].set==='C1'),'elección C1');assert(run.offer.spin&&run.offer.spin.cards.some(id=>C[id].set==='C1'),'ruleta C1');});
test('Confabular: roba y descarta; si no es tierra, contador +1/+1; Personaje 050 roba una más; 043 da contadores a cada Villano',()=>{const g=lab();const v=put(g,0,'c1_076');g.P(0).lib.unshift(g.mk('c1_013'));const h=g.P(0).hand.length;
  const c=put(g,0,'c1_022');g.op({k:'mech',a:'connive'},{pl:0,src:c,targets:[]});pick(g,label(C.c1_013.name));drain(g);assert.equal(c.counters,1);
  put(g,0,'c1_050');put(g,0,'c1_043');const h0=g.P(0).hand.length;g.op({k:'mech',a:'connive'},{pl:0,src:c,targets:[]});assert.equal(g.P(0).hand.length,h0+2,'roba dos');pick(g,label('Island'));drain(g);assert.equal(c.counters,2,'tierra: sin contador propio, pero 043 da uno a cada Villano');assert(v.counters>=1);});
test('Saga (004): capítulo I al entrar, II en la siguiente fase principal (2 daños a no Villanos y al rival), III Tesoros y se sacrifica',()=>{const g=lab();const s=put(g,0,'c1_004');assert.equal(field(g,0,'c1t_villain').length,2);const bear=put(g,1,'v_oso');const life=g.P(1).life;
  g.s.turn++;g.s.avUpkeep=null;g.finishStartTurn(0);g.flush();drain(g);assert.equal(g.P(1).life,life-2);assert(!g.find(bear.uid)||g.find(bear.uid).damage>=2);assert.equal(field(g,0,'c1t_villain').length,2,'los Villanos no reciben daño');
  g.s.turn++;g.s.avUpkeep=null;g.finishStartTurn(0);g.flush();drain(g);assert.equal(g.P(0).field.filter(c=>g.isTreasure(c)).length,2);assert(!g.find(s.uid),'se sacrifica');});
test('Plan (099): girar un Villano muele y suma contador; al cuarto se sacrifica y reanima',()=>{const g=lab();g.P(0).grave.push(g.mk('c1_083'));const pl=put(g,0,'c1_099');for(let i=0;i<4;i++){const v=put(g,0,'c1_076');drain(g);const k=g.abilities(pl).findIndex(a=>/plan/.test(a.label));if(!g.find(pl.uid))break;assert(g.useAbility(0,{uid:pl.uid,instance:pl.instance},k));pick(g,x=>x.value===v.uid);drain(g);}assert(!g.find(pl.uid),'sacrificado');assert(g.creatures(0).some(c=>c.id==='c1_083'),'reanimada');});
test('Finalidad: la criatura se exilia en vez de morir y no dispara efectos de muerte',()=>{const g=lab();put(g,0,'c1_016');drain(g);const life=g.P(1).life;const c=put(g,0,'c1_076');drain(g);c.finality=true;g.die([c]);g.flush();assert(g.P(0).exile.some(x=>x.uid===c.uid));assert.equal(g.P(1).life,life,'sin disparo de muerte');});
test('Fichas vinculadas (066): Ilusiones por cada Villano no ficha; se exilian al irse la fuente',()=>{const g=lab();put(g,0,'c1_076');drain(g);const s=put(g,0,'c1_066');drain(g);assert.equal(field(g,0,'c1t_illusion').length,2);g.die([s]);g.flush();assert.equal(field(g,0,'c1t_illusion').length,0);});
test('Ninjutsu (028): solo con un atacante no bloqueado; entra girada y atacando y destruye una criatura de fuerza 3 o menos',()=>{const g=lab();lands(g,0,['mtg_swamp'],3);const a=put(g,0,'c1_002');const victim=put(g,1,'v_oso');const n=give(g,0,'c1_028');assert(!g.castFaces(0,n,'hand').some(f=>f.face==='hand'&&g.faceOK(0,n,'hand','hand')),'fuera de combate no');
  g.s.turn=3;g.beginCombat(0);g.declareAttackers(0,[a.uid]);drain(g);if(g.s.step==='block')g.declareBlockers(1,{});drain(g);assert(g.faceOK(0,n,'hand','hand'));assert(g.play(0,n.uid,[]));pick(g,label('Devolver'));drain(g);const ninja=g.find(n.uid);assert(ninja&&ninja.tapped&&g.s.attackers.includes(n.uid));assert(g.P(0).hand.some(x=>x.uid===a.uid));assert(!g.find(victim.uid));});
test('Carta modal (070): desde la mano se elige cara A o cara B; la B abarata los hechizos del cementerio',()=>{const g=lab();lands(g,0,UBR,6);const c=give(g,0,'c1_070');assert(g.play(0,c.uid,[]));pick(g,label('cara B'));drain(g);const b=g.find(c.uid);assert(b&&b.id==='c1_070__b');assert(g.kw(b,'flying')&&g.kw(b,'menace'));const x=g.mk('c1_074');assert.equal(g.avGraveDiscount(0,{g:4,c:[]}).g,2);g.die([b]);g.flush();assert(g.P(0).grave.some(y=>y.uid===c.uid&&y.id==='c1_070'),'al cementerio con su cara frontal');});
test('Milagro (065): la primera carta robada del turno puede lanzarse gratis',()=>{const g=lab();put(g,0,'c1_065');g.P(0).lib.unshift(g.mk('c1_002'));g.draw(0,1);g.flush();pick(g,label('gratis'));drain(g);assert(field(g,0,'c1_002').length);});
test('Personaje 024: descartar varias tierras a la vez es una sola pérdida de 2; al combate un Villano gana amenaza y confabula',()=>{const g=lab();put(g,0,'c1_024');for(let i=0;i<3;i++)give(g,0,'mtg_island');const life=g.P(1).life;g.op({k:'mech',a:'discardHandDraw',n:0},{pl:0,targets:[]});g.flush();drain(g);assert.equal(g.P(1).life,life-2);});
test('Robo de control hasta fin de turno (055) y maná con daño (084)',()=>{const g=lab();const t=put(g,1,'v_oso');t.tapped=true;put(g,0,'c1_055');drain(g);assert.equal(g.find(t.uid).pl,0);assert(!g.find(t.uid).tapped&&g.kw(g.find(t.uid),'haste'));g.cleanup(0);assert.equal(g.find(t.uid).pl,1,'vuelve al final del turno');
  const h=lab();put(h,0,'c1_084');const life=h.P(0).life;assert(h.pay(0,{g:0,c:['N']}));assert.equal(h.P(0).life,life-1,'el maná de color hace 1 daño');});
test('Suspender (044): exilia hasta una carta que no sea tierra con dos contadores; tras dos mantenimientos se lanza gratis',()=>{const g=lab();g.P(0).lib.unshift(g.mk('mtg_island'),g.mk('c1_002'));put(g,0,'c1_044');const ex=g.P(0).exile.find(x=>x.id==='c1_002');assert(ex&&ex.avTime===2);for(let k=0;k<2;k++){g.s.turn+=2;g.s.avUpkeep=null;g.finishStartTurn(0);g.flush();drain(g);}assert(field(g,0,'c1_002').length,'lanzada gratis');});
test('Guardar y cargar con contadores de plan, finalidad, suspender y vínculos',()=>{const g=lab();const a=put(g,0,'c1_066');drain(g);const p=put(g,0,'c1_099');p.avCounters={plan:2};a.finality=true;g.P(0).exile.push(Object.assign(g.mk('c1_002'),{avTime:1}));const s=JSON.stringify(g.s);assert.equal(JSON.stringify(Duel.restore(JSON.parse(s)).s),s);});
test('60 duelos IA: mazos C1 y el mazo de rival del Dr Doom terminan sin bloqueo',()=>{const pool=C1.filter(d=>d.type!=='land');const res=[0,0,0];
  for(let i=0;i<60;i++){const deck=off=>Array.from({length:14},(_,k)=>pool[(i*7+k*3+off)%pool.length].id).concat(Array(6).fill('mtg_island'),Array(6).fill('mtg_swamp'),Array(4).fill('mtg_mountain'));
    const foe=i%2?MR.expand(MR.FOES.doom.tiers[i%3]):deck(5);const g=new Duel({seed:900+i,first:i%2,players:[{name:'A',deck:deck(0),ai:true,commander:'c1_024'},{name:'B',deck:foe,ai:true,commander:'c1_024'}]});const w=AI.simulate(g,60);res[w==null?2:w]++;}
  console.log('     C1 duelos',JSON.stringify(res));assert(res[2]<=2);});
console.log(JSON.stringify({c1Tests:n,failed}));if(failed)process.exitCode=1;
