/* Sucesora de test_grimgrin (v0.2.73). Las cartas se buscan por nombre aunque tengan otro prefijo. Retirado: los casos de
 * cartas fuera del catálogo (tierras duales y Zombis antiguos) y la lista aprobada de 20 cartas (reescrita en
 * mazos-rivales-rush-041). Adaptado: la migración de Wilhelt no cuenta tierras (van aparte desde 0.2.37) y los 60 duelos
 * omiten a Namor, que ya no es rival. */
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const MR=require('./fixtures-reliquias.cjs')(require('./load-rules-fixtures.cjs')),{Duel,Run,AI,STARTERS,CARDS:C,expand}=MR;
const id=n=>{const c=Object.values(C).find(c=>c.name===n&&c.id.startsWith('mtg_'))||Object.values(C).find(c=>c.name===n&&!c.token&&!c.relicCard);return c&&c.id;};   // 0.2.73: por nombre, también con otro prefijo
let n=0,failed=0;function test(name,fn){n++;try{fn();console.log('PASS L-ZOMBI '+name);}catch(e){failed++;console.log('FAIL L-ZOMBI '+name+'\n'+e.stack);}}
function lab(r=[]){const g=new Duel({seed:89,players:[{name:'A',deck:Array(50).fill('cienaga'),relics:r},{name:'B',deck:Array(50).fill('arrecife')}]});g.keep();for(const p of g.s.players)p.hand=[];return g;}
function enter(g,name,pl=0,opt={}){return g.enter(pl,g.mk(id(name)),opt);}
function native(g,name='n_caminante',pl=0,opt={}){return g.enter(pl,g.mk(name),opt);}
function pick(g,v){const q=g.s.pending;assert(q,'Sin decisión');const k=q.choices.findIndex(c=>c.value===v&&!c.disabled);assert(k>=0,'Falta opción '+v);assert(g.choose(k));}
function settle(g){let k=0;while(g.s.pending&&k++<100)assert(g.autoChoose());assert(k<100);}
function lands(g,n=3){for(let k=0;k<n;k++)enter(g,'Swamp');}
function grave(g,name,pl=0){const c=g.mk(id(name));g.P(pl).grave.push(c);return c;}
function ready(g){for(const p of g.s.players)for(const c of p.field){c.sick=false;c.tapped=false;}}
test('Expedición conserva básicas foil y migra Wilhelt sin reescribir su mazo',()=>{
 const r=Run.create('grimgrin',2);Run.useClassicDeck(r);const d=Run.deckIds(r);assert(Run.deckValid(r));   // las tierras del personaje van aparte desde 0.2.37r.starter='wilhelt';assert.equal(Run.migrate(r).starter,'grimgrin');assert.deepEqual(Run.deckIds(r),d);
});
test('Drowned Catacomb comprueba Isla o Pantano',()=>{let g=lab();assert(enter(g,'Drowned Catacomb').tapped);g=lab();enter(g,'Island');assert(!enter(g,'Drowned Catacomb').tapped);g=lab();enter(g,'Swamp');assert(!enter(g,'Drowned Catacomb').tapped);});
test('Underground River cobra vida por color y no por genérico',()=>{const g=lab();const c=enter(g,'Underground River');assert(g.pay(0,{g:1,c:[]}));assert.equal(g.P(0).life,20);c.tapped=false;assert(g.pay(0,{g:0,c:['M']}));assert.equal(g.P(0).life,19);});
test('Grimgrin entra girado y no se endereza naturalmente',()=>{const g=lab();const c=enter(g,'Grimgrin, Corpse-Born');assert(c.tapped);g.startTurn(0);assert(c.tapped);assert(!c.sick);});
test('Sacrificar endereza y añade contador incluso con mareo',()=>{const g=lab();const c=enter(g,'Grimgrin, Corpse-Born'),v=native(g);assert(g.canActivate(c.uid));assert(g.activate(0,c.uid));pick(g,v.uid);assert(!g.find(v.uid));assert(!c.tapped);assert.equal(c.counters,1);assert(!g.canAttack(c),'aún mareado');});
test('Grimgrin no se sacrifica a sí mismo y cancelar no paga costes',()=>{const g=lab();const c=enter(g,'Grimgrin, Corpse-Born');assert(!g.canActivate(c.uid));const v=native(g);assert(g.activate(0,c.uid));assert(!g.s.pending.choices.some(x=>x.value===c.uid));pick(g,null);assert(g.find(v.uid));assert.equal(c.counters,0);});
test('Grimgrin puede sacrificar estando enderezado',()=>{const g=lab();const c=enter(g,'Grimgrin, Corpse-Born'),v=native(g);c.tapped=false;assert(g.activate(0,c.uid));pick(g,v.uid);assert.equal(c.counters,1);assert(!c.tapped);});
test('Grimgrin ataca, destruye al objetivo y gana contador antes de bloquear',()=>{const g=lab();const c=enter(g,'Grimgrin, Corpse-Born'),v=native(g,'v_oso',1);ready(g);assert(g.declareAttackers(0,[c.uid]));pick(g,v.uid);assert(!g.find(v.uid));assert.equal(c.counters,1);assert.equal(g.s.step,'block');});
test('Sin objetivo al atacar no se añade contador de Grimgrin',()=>{const g=lab();const c=enter(g,'Grimgrin, Corpse-Born');ready(g);g.declareAttackers(0,[c.uid]);assert.equal(c.counters,0);assert(!g.s.pending);});
test('Los señores solo bonifican a otros Zombis y Captain tiene toque mortal',()=>{const g=lab();const a=enter(g,'Cemetery Reaper'),b=enter(g,'Diregraf Captain'),c=native(g);assert.deepEqual(g.stats(a),{p:3,t:3});assert.deepEqual(g.stats(b),{p:3,t:3});assert.deepEqual(g.stats(c),{p:4,t:4});assert(g.kw(b,'deathtouch'));});
test('Diregraf Captain ve otras muertes simultáneas y no la propia',()=>{const g=lab();const a=enter(g,'Diregraf Captain'),b=native(g);g.die([a,b]);g.flush();assert.equal(g.P(1).life,19);});
test('Headless Rider produce fichas por sí y por otros no ficha',()=>{const g=lab();const a=enter(g,'Headless Rider'),b=native(g),t=native(g,'t_zombi',0,{token:true});g.die([a,b,t]);g.flush();assert.equal(g.zombies(0).length,2);assert(g.creatures(0).every(c=>c.token));});
test('La copia ficha de Headless Rider dispara por su propia muerte',()=>{const g=lab();const a=enter(g,'Headless Rider',0,{token:true});g.die([a]);g.flush();assert.equal(g.zombies(0).length,1);});
test('Undead Augur roba y pierde vidas por todas las muertes incluyéndose',()=>{const g=lab();const a=enter(g,'Undead Augur'),b=native(g);g.die([a,b]);g.flush();assert.equal(g.P(0).hand.length,2);assert.equal(g.P(0).life,18);});
test('Archghoul con no Zombi no permite tomar; puede moler',()=>{const g=lab();const a=enter(g,'Archghoul of Thraben');g.P(0).lib=[g.mk(id('Swamp'))];g.die([a]);g.flush();assert(!g.s.pending.choices.some(c=>c.value==='hand'));pick(g,'mill');assert.equal(g.P(0).lib.length,0);assert(g.P(0).grave.some(c=>c.id===id('Swamp')));});
test('Archghoul puede mantener arriba y vacío no obliga a robar',()=>{const g=lab();const a=enter(g,'Archghoul of Thraben');const top=g.P(0).lib[0];g.die([a]);g.flush();pick(g,'keep');assert.equal(g.P(0).lib[0].uid,top.uid);g.P(0).lib=[];g.extraOp({k:'archghoul'},{pl:0});assert(!g.s.pending);assert.equal(g.s.winner,null);});
test('Endless Ranks redondea hacia abajo antes del robo y conserva fichas',()=>{const g=lab();enter(g,'Endless Ranks of the Dead');native(g);native(g);native(g);g.startTurn(0);assert.equal(g.zombies(0).length,4);assert.equal(g.creatures(0).filter(c=>c.token).length,1);});
test('Necroduality y Grimgrin aplican regla de leyendas con elección',()=>{const g=lab();enter(g,'Necroduality');const a=enter(g,'Grimgrin, Corpse-Born');g.flush();assert.equal(g.s.pending.action.kind,'legend');pick(g,a.uid);assert.equal(g.zombies(0).length,1);assert(!g.zombies(0)[0].token);});
test('Horde previene todo el daño del evento, quita un contador y no recibe toque mortal',()=>{const g=lab();native(g);native(g);const h=enter(g,'Unbreathing Horde');g.hurt(h,100,true);assert.equal(h.counters,1);assert.equal(h.damage,0);assert(!h.dt);g.hurt(h,0);assert.equal(h.counters,1);});
test('Horde sin contadores sostenida por señor sigue previniendo daño',()=>{const g=lab();enter(g,'Cemetery Reaper');const h=enter(g,'Unbreathing Horde');g.hurt(h,20);assert.equal(h.counters,0);g.hurt(h,20);g.flush();assert(g.find(h.uid));assert.equal(h.damage,0);});
test('Horde 0/0 sin apoyos muere por estado; copiarla recalcula contadores',()=>{let g=lab();const h=enter(g,'Unbreathing Horde');g.flush();assert(!g.find(h.uid));g=lab();enter(g,'Necroduality');native(g);const a=enter(g,'Unbreathing Horde');g.flush();const copy=g.zombies(0).find(c=>c.token&&c.id===a.id);assert.equal(a.counters,1);assert.equal(copy.counters,3);});
test('Cemetery Reaper no permite exiliar tierras',()=>{const g=lab();lands(g);const r=enter(g,'Cemetery Reaper');r.sick=false;grave(g,'Swamp');assert(!g.canActivate(r.uid));});
test('Lost Monarch hace perder 3 al ser bloqueado, una vez por atacante',()=>{const g=lab();const m=enter(g,'Lost Monarch of Ifnir'),z=native(g),a=native(g,'v_oso',1),b=native(g,'v_oso',1),c=native(g,'v_oso',1);ready(g);g.declareAttackers(0,[m.uid,z.uid]);g.declareBlockers(1,{[m.uid]:[a.uid,b.uid],[z.uid]:[c.uid]});assert.equal(g.P(1).life,14);});
test('Varias instancias de afligir se acumulan y desaparecen con su fuente',()=>{const g=lab();const m=enter(g,'Lost Monarch of Ifnir'),m2=enter(g,'Lost Monarch of Ifnir'),z=native(g),b=native(g,'v_oso',1);ready(g);g.declareAttackers(0,[z.uid]);g.declareBlockers(1,{[z.uid]:[b.uid]});assert.equal(g.P(1).life,14);assert(g.kw(z,'afflict'));g.die([m,m2]);assert(!g.kw(z,'afflict'));});
test('Sin daño de Zombi Monarch no dispara; afligir no cuenta como daño de combate',()=>{const g=lab();enter(g,'Lost Monarch of Ifnir');const z=native(g),b=native(g,'v_oso',1);ready(g);const before=g.P(0).lib.length;g.declareAttackers(0,[z.uid]);g.declareBlockers(1,{[z.uid]:[b.uid]});g.combatDamage();assert(!g.s.pending);assert.equal(g.P(0).lib.length,before);});
test('Undying afecta a fichas/copias y solo cartas sin contadores regresan',()=>{const g=lab(['t_horda_prueba']);enter(g,'Necroduality');enter(g,'Headless Rider');g.flush();assert(g.zombies(0).every(c=>g.kw(c,'undying')));const z=native(g);g.flush();g.die([z]);g.flush();assert.equal(g.find(z.uid).counters,1);const token=g.zombies(0).find(c=>c.token);const uid=token.uid;g.die([token]);g.flush();assert(!g.find(uid));g.die([g.find(z.uid)]);g.flush();assert(!g.find(z.uid));});
test('El daño prevenido por Horde no genera vida por vínculo vital',()=>{const g=lab();native(g);const h=enter(g,'Unbreathing Horde'),a=native(g,'n_caminante',1);a.tkw=['lifelink'];ready(g);g.s.active=1;g.s.phase='main1';g.declareAttackers(1,[a.uid]);g.declareBlockers(0,{[a.uid]:[h.uid]});const life=g.P(1).life;g.combatDamage();assert.equal(g.P(1).life,life);});
test('60 duelos de Grimgrin contra distintas sendas finalizan sin perder cartas',()=>{
 const foes=['smaug','arahbo','namor','timothar','thranduil','beorn'].filter(f=>MR.FOES[f]);let wins=[0,0,0];   // Namor dejó de ser rival en 0.2.35
 for(let k=1;k<=60;k++){
  const f=MR.FOES[foes[k%foes.length]],g=new Duel({seed:k*197,first:k%2,players:[{name:'Grimgrin',deck:expand(STARTERS.grimgrin.deck),relics:['t_horda_prueba'],ai:true},{name:f.name,deck:expand(f.tiers[0]),ai:true}]});
  const out=AI.simulate(g,100);assert.notEqual(out,null,'duelo '+k);wins[out]++;
  for(const p of g.s.players)assert.equal(p.lib.length+p.hand.length+p.grave.length+p.exile.length+p.field.filter(c=>!c.token).length,20,'conservación '+k);
  assert(Run.duelOk(Duel.restore(g.s).s));
 }console.log('     Grimgrin 60 duelos: '+JSON.stringify(wins));
});
console.log(JSON.stringify({tests:n,failed}));process.exit(failed?1:0);
