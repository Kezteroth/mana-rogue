const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const MR=require('./fixtures-reliquias.cjs')(require('./load-rules-fixtures.cjs'));const {CARDS:C,Duel,Run,AI,STARTERS,expand}=MR;
const id=name=>Object.values(C).find(c=>c.name===name&&c.id.startsWith('mtg_')).id;
let n=0,failed=0;function test(name,fn){n++;try{fn();console.log('PASS MTG '+name);}catch(e){failed++;console.log('FAIL MTG '+name+'\n'+e.stack);}}
function lab(relics=[]){let g=new Duel({seed:17,players:[{name:'A',deck:Array(30).fill('arboleda'),relics},{name:'B',deck:Array(30).fill('volcan')}]});g.keep();g.P(0).hand=[];g.P(1).hand=[];return g;}
function enter(g,name,pl=0,opts={}){return g.enter(pl,g.mk(id(name)),opts);}
function native(g,cid,pl=0){return g.enter(pl,g.mk(cid),{});}
function ready(g){for(const p of g.s.players)for(const c of p.field){c.sick=false;c.tapped=false;}}
function pick(g,value){let q=g.s.pending;assert(q&&q.type==='choice');let k=q.choices.findIndex(c=>c.value===value&&!c.disabled);assert(k>=0,'Missing choice '+value+' / '+q.action.kind);assert(g.choose(k));}
function settle(g){let k=0;while(g.s.pending&&g.s.winner===null&&k++<50)assert(g.autoChoose());assert(k<50);}
function basic(g,name='Forest',count=1){for(let j=0;j<count;j++)enter(g,name);}
test('El mazo inicial usa las 20 cartas aprobadas de nivel 1',()=>{
 const expected=Object.fromEntries(require('../assets/data/enemy-decks.json').characters.find(c=>c.id==='pantlaza').tiers[0].cards.map(c=>[c.name,c.quantity]));
 const ids=expand(STARTERS.pantlaza.deck),actual={};for(const x of ids)actual[C[x].name]=(actual[C[x].name]||0)+1;
 assert.deepEqual(actual,expected);assert.equal(ids.filter(x=>C[x].type==='land').length,8);
 assert.equal(C[id('Forest')].printing.set,'LTR');assert.equal(C[id('Forest')].printing.number,'270');
 assert.deepEqual(C[id('Mountain')].printing,{set:'40K',number:'316★',foil:true});assert.deepEqual(C[id('Plains')].printing,{set:'FIN',number:'295',foil:true});
 for(const x of ids)assert(fs.existsSync(path.join(__dirname,'../assets',C[x].img)));
});
test('Expedición, migración y guardado conservan las tierras y las 20 cartas del nivel 1',()=>{
 let run=Run.create('pantlaza',12);Run.useClassicDeck(run);let deck=Run.deckIds(run);assert.equal(deck.filter(x=>x===id('Forest')).length,4);assert(deck.includes(id("Ixalli's Lorekeeper"))); assert(!deck.includes('arboleda'));
 run=Run.migrate(JSON.parse(JSON.stringify(run)));assert.deepEqual(Run.deckIds(run),deck);assert(Run.deckValid(run));
});
test('Cinder Glade entra girada con menos de dos básicas y enderezada con dos',()=>{
 let g=lab();let a=enter(g,'Cinder Glade');assert(a.tapped);basic(g,'Forest',2);let b=enter(g,'Cinder Glade');assert(!b.tapped);
});
test('Clifftop Retreat reconoce una Montaña, una Llanura y Cinder Glade; un Bosque no basta',()=>{
 for(const name of ['Mountain','Plains','Cinder Glade']){let g=lab();enter(g,name);assert(!enter(g,'Clifftop Retreat').tapped,name);}
 let g=lab();enter(g,'Forest');assert(enter(g,'Clifftop Retreat').tapped);
});
test('Jungle Shrine siempre entra girada y tiene los tres colores Naya',()=>{let g=lab();assert(enter(g,'Jungle Shrine').tapped);assert.equal(C[id('Jungle Shrine')].el,'FVS');});
test('Lorekeeper respeta mareo de invocación y solo paga hechizos Dinosaurio',()=>{
 let g=lab();let lore=enter(g,"Ixalli's Lorekeeper");basic(g);let cost=g.costOf(C[id('Itzquinth, Firstborn of Gishath')],[]);assert.equal(g.payment(0,cost),null);lore.sick=false;assert(g.payment(0,cost).includes(lore.uid));
 assert.equal(g.payment(0,g.costOf(C[id('Rampant Growth')],[])),null);assert.equal(g.payment(0,{g:2,c:[]}),null);
 assert(g.payment(0,{g:1,c:['S'],dinosaurMana:true}).includes(lore.uid));
});
test('Kinjalli gira las criaturas rivales que entran, no sus tierras ni tus criaturas',()=>{let g=lab();enter(g,"Kinjalli's Sunwing");let enemy=native(g,'n_caminante',1),land=native(g,'volcan',1),own=native(g,'s_recluta');assert(enemy.tapped);assert(!land.tapped);assert(!own.tapped);});
test('Topiary busca una básica girada y no puede combatir hasta controlar siete tierras',()=>{
 let g=lab();g.P(0).lib=[g.mk(id('Forest')),g.mk(id('Mountain'))];let top=enter(g,'Topiary Stomper');g.flush();pick(g,g.P(0).lib[0].uid);assert.equal(g.lands(0).length,1);assert(g.lands(0)[0].tapped);top.sick=false;
 let enemy=native(g,'n_caminante',1);assert(!g.canAttack(top));assert(!g.canBlock(top,enemy));basic(g,'Forest',6);assert(g.canAttack(top));assert(g.canBlock(top,enemy));assert(g.kw(top,'vigilance'));
});
test('Rampant Growth permite elegir básica, entra girada y conserva las demás cartas',()=>{
 let g=lab();g.P(0).lib=[g.mk(id('Forest')),g.mk(id('Mountain')),g.mk(id('Plains'))];const mountain=g.P(0).lib[1];g.resolve({pl:0,ops:[{k:'basic_search'}],targets:[],spell:true});pick(g,mountain.uid);
 assert(g.lands(0).some(c=>c.id===id('Mountain')&&c.tapped));assert.equal(g.P(0).lib.length,2);
});
test('Buscar puede fallar voluntariamente y no pierde cartas',()=>{let g=lab();const before=g.P(0).lib.length;g.extraOp({k:'basic_search'},{pl:0});pick(g,null);assert.equal(g.P(0).lib.length,before);assert.equal(g.lands(0).length,0);});
test('Savage Stomp reduce el coste a G y pone el contador antes de la lucha',()=>{
 let g=lab();basic(g);let own=enter(g,'Itzquinth, Firstborn of Gishath'),foe=native(g,'n_caminante',1);g.q.length=0;let card=g.mk(id('Savage Stomp'));g.P(0).hand.push(card);assert(g.play(0,card.uid,[own.uid,foe.uid]));assert.equal(own.counters,1);assert(!g.find(foe.uid));assert.equal(own.damage,2);
});
test('Itzquinth tiene Prisa; pagar 2 permite daño de un Dinosaurio sin recibir daño de vuelta',()=>{
 let g=lab();basic(g,'Forest',2);let own=native(g,'s_raptor'),foe=native(g,'n_caminante',1);let itz=enter(g,'Itzquinth, Firstborn of Gishath');g.flush();assert(g.canAttack(itz));pick(g,true);pick(g,own.uid);pick(g,foe.uid);assert(!g.find(foe.uid));assert.equal(own.damage,0);assert.equal(g.lands(0).filter(c=>c.tapped).length,2);
});
test('Rechazar el pago de Itzquinth deja el maná libre',()=>{let g=lab();basic(g,'Forest',2);enter(g,'Itzquinth, Firstborn of Gishath');g.flush();pick(g,false);assert(g.lands(0).every(c=>!c.tapped));});
test('Evolucionar compara fuerza o resistencia y vuelve a comprobar al resolver',()=>{
 let g=lab();let egg=enter(g,'Dinosaur Egg');native(g,'n_caminante');g.flush();assert.equal(egg.counters,1);g.addCounters(egg,1);native(g,'s_raptor');native(g,'s_raptor');g.flush();assert.equal(egg.counters,3,'solo uno de los dos disparos sigue cumpliéndose');
});
test('Dinosaur Egg descubre usando su última resistencia con contadores',()=>{
 let g=lab(['t_sol_prueba']),egg=enter(g,'Dinosaur Egg');g.addCounters(egg,2);g.die([egg]);g.flush();assert.equal(g.s.pending.action.n,6);pick(g,false);assert(g.P(0).grave.some(c=>c.id===id('Dinosaur Egg')));
});
test('Pantlaza usa su resistencia con el contador de la reliquia y permite llevar a la mano',()=>{
 let g=lab(['t_sol_prueba']);g.P(0).lib=[g.mk(id('Forest')),g.mk(id('Rampant Growth')),g.mk(id('Topiary Stomper'))];let p=enter(g,'Pantlaza, Sun-Favored');g.flush();assert.equal(p.counters,1);assert.equal(g.s.pending.action.n,5);pick(g,true);assert.equal(g.s.pending.action.card.id,id('Rampant Growth'));pick(g,'decline');assert(g.P(0).hand.some(c=>c.id===id('Rampant Growth')));assert.equal(g.P(0).lib.at(-1).id,id('Forest'));
 native(g,'s_raptor');g.flush();assert.equal(g.s.pending,null,'no repite descubrir en ese turno');
});
test('Rechazar descubrir con Pantlaza no consume el uso del turno',()=>{
 let g=lab();enter(g,'Pantlaza, Sun-Favored');g.flush();pick(g,false);let next=native(g,'s_raptor');g.flush();assert.equal(g.s.pending.action.n,g.stats(next).t);pick(g,false);
});
test('Pantlaza puede descubrir en un turno posterior del rival',()=>{
 let g=lab();enter(g,'Pantlaza, Sun-Favored');g.flush();pick(g,true);settle(g);g.startTurn(1);native(g,'s_raptor');g.flush();assert.equal(g.s.pending.action.kind,'discover_confirm');
});
test('Pantlaza que sale y vuelve es una instancia nueva y puede descubrir de nuevo',()=>{
 let g=lab();let p=enter(g,'Pantlaza, Sun-Favored');g.flush();pick(g,true);settle(g);const old=p.instance;g.bounce(p);let card=g.P(0).hand.find(c=>c.id===id('Pantlaza, Sun-Favored'));let newer=g.enter(0,card,{});g.P(0).hand=g.P(0).hand.filter(c=>c!==card);g.flush();assert.notEqual(newer.instance,old);assert.equal(g.s.pending.action.kind,'discover_confirm');
});
test('Descubrir lanza sin pagar y exige objetivos legales para Savage Stomp',()=>{
 let g=lab();let own=native(g,'s_raptor'),foe=native(g,'n_caminante',1);g.P(0).lib=[g.mk(id('Savage Stomp'))];g.beginDiscover(0,3);pick(g,'cast');pick(g,own.uid);pick(g,foe.uid);assert(!g.find(foe.uid));assert(g.P(0).grave.some(c=>c.id===id('Savage Stomp')));assert.equal(g.lands(0).length,0);
});
test('Una carta descubierta sin objetivos obligatorios disponibles solo puede ir a la mano',()=>{
 let g=lab();g.P(0).lib=[g.mk(id('Savage Stomp'))];g.beginDiscover(0,3);assert(g.s.pending.choices[0].disabled);pick(g,'decline');assert.equal(g.P(0).hand[0].id,id('Savage Stomp'));
});
test('Descubrir usa valor de maná impreso, no el coste reducido de Savage Stomp',()=>{
 let g=lab();g.P(0).lib=[g.mk(id('Savage Stomp')),g.mk(id('Rampant Growth'))];g.beginDiscover(0,2);assert.equal(g.s.pending.action.card.id,id('Rampant Growth'));pick(g,'decline');assert.equal(g.P(0).lib[0].id,id('Savage Stomp'));
});
test('Descubrir sin carta válida devuelve todo al fondo sin perder ni robar cartas',()=>{let g=lab();g.P(0).lib=[g.mk(id('Forest')),g.mk(id('Topiary Stomper'))];g.beginDiscover(0,1);assert.equal(g.s.pending,null);assert.equal(g.P(0).lib.length,2);});
test("Descendants' Path se resuelve antes del robo y permite rechazar la criatura",()=>{
 let g=lab();native(g,'s_raptor');enter(g,"Descendants' Path");g.P(0).lib=[g.mk(id('Dinosaur Egg')),g.mk(id('Forest'))];g.startTurn(0);assert.equal(g.P(0).hand.length,0);assert.equal(g.s.resume,'turnDraw');pick(g,'decline');assert.equal(g.P(0).hand[0].id,id('Forest'));assert.equal(g.P(0).lib[0].id,id('Dinosaur Egg'));assert.equal(g.s.phase,'main1');
});
test("Descendants' Path lanza gratis una criatura que comparte tipo y luego roba",()=>{
 let g=lab();native(g,'s_raptor');enter(g,"Descendants' Path");g.P(0).lib=[g.mk(id('Dinosaur Egg')),g.mk(id('Forest'))];g.startTurn(0);pick(g,'cast');assert(g.creatures(0).some(c=>c.id===id('Dinosaur Egg')));assert.equal(g.P(0).hand[0].id,id('Forest'));
});
test('Curious Altisaur roba por cada Dinosaurio que haga daño de combate al jugador',()=>{
 let g=lab();let a=enter(g,'Curious Altisaur'),b=native(g,'s_raptor');ready(g);assert(g.declareAttackers(0,[a.uid,b.uid]));assert(g.declareBlockers(1,{}));while(g.s.phase==='combat')g.combatDamage();assert.equal(g.P(0).hand.length,2);assert(!a.tapped,'vigilancia');
});
test('Foragers exilia sin matar y devuelve la carta al salir del campo',()=>{
 let g=lab(),enemy=native(g,'n_caminante',1),forager=enter(g,'Bronzebeak Foragers',0,{targets:[enemy.uid]});g.flush();assert(!g.find(enemy.uid));assert.equal(g.P(1).exile.length,1);assert.equal(g.P(1).grave.length,0);g.bounce(forager);assert.equal(g.P(1).exile.length,0);assert(g.creatures(1).some(c=>c.id==='n_caminante'&&c.counters===0));
});
test('Foragers puede exiliar encantamientos y nunca tierras',()=>{
 let g=lab(),enc=native(g,'s_estandarte',1),land=native(g,'volcan',1);let forager=enter(g,'Bronzebeak Foragers',0,{targets:[enc.uid]});g.flush();assert.equal(g.P(1).exile[0].id,'s_estandarte');assert(!g.legal(0,C[forager.id],0,[]).includes(land.uid));
});
test('Habilidad de Foragers paga XW, mueve al cementerio y gana X sin devolver después',()=>{
 let g=lab(),enemy=native(g,'n_caminante',1),f=enter(g,'Bronzebeak Foragers',0,{targets:[enemy.uid]});g.flush();basic(g,'Plains');basic(g,'Forest',2);assert(g.activate(0,f.uid));pick(g,enemy.uid);assert.equal(g.P(0).life,22);assert.equal(g.P(1).exile.length,0);assert(g.P(1).grave.some(c=>c.id==='n_caminante'));g.bounce(f);assert.equal(g.creatures(1).length,0);
});
test('Una ficha exiliada no regresa al salir Foragers',()=>{
 let g=lab(),token=g.enter(1,g.mk('t_zombi'),{token:true}),f=enter(g,'Bronzebeak Foragers',0,{targets:[token.uid]});g.flush();assert.equal(g.P(1).exile.length,0);g.bounce(f);assert.equal(g.creatures(1).length,0);
});
test('Guardar una elección de descubrir conserva la cola y permite continuar',()=>{
 let g=lab(['t_sol_prueba']);g.P(0).lib=[g.mk(id('Forest')),g.mk(id('Rampant Growth')),g.mk(id('Mountain'))];enter(g,'Pantlaza, Sun-Favored');g.flush();pick(g,true);let h=Duel.restore(g.s);assert.equal(h.s.pending.action.card.id,id('Rampant Growth'));pick(h,'cast');settle(h);assert.equal(h.lands(0).length,1);assert(h.P(0).grave.some(c=>c.id===id('Rampant Growth')));assert.strictEqual(h.q,h.s.queue);
});
test('La regla de leyendas conserva una sola copia y las decisiones se guardan',()=>{
 let g=lab();enter(g,'Itzquinth, Firstborn of Gishath');g.q.length=0;let b=enter(g,'Itzquinth, Firstborn of Gishath');g.q.length=0;g.flush();assert.equal(g.s.pending.action.kind,'legend');pick(g,b.uid);assert.equal(g.creatures(0).length,1);assert.equal(g.creatures(0)[0].uid,b.uid);
});
test('20 duelos del nuevo Pantlaza completan con sus habilidades y conservan cartas en exilio',()=>{
 for(let seed=1;seed<=20;seed++){
  const s=STARTERS.pantlaza,f=MR.FOES[Object.keys(MR.FOES)[seed%Object.keys(MR.FOES).length]],g=new Duel({seed:seed*1531,first:seed%2,players:[{name:s.name,deck:expand(s.deck),relics:MR.RELICS[s.relic]?[s.relic]:[],ai:true},{name:f.name,deck:expand(f.tiers[0]),ai:true}]});assert.notEqual(AI.simulate(g,80),null,'seed '+seed);
  for(const p of g.s.players)assert.equal(p.lib.length+p.hand.length+p.grave.length+p.field.filter(c=>!c.token).length+(p.exile||[]).length,20,'seed '+seed);
 }
});
console.log(JSON.stringify({pantlazaTests:n,failed}));process.exit(failed?1:0);
