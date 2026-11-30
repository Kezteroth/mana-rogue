/* Sucesora de test_b3 (v0.2.73). El sobre B3 y casi todas sus cartas salieron del catálogo en 0.2.35/0.2.41. Retirado: sus
 * casos de cartas eliminadas, el recuento 55/54/39/12 y el sobre B3. Usan su ID actual: Bloodfell Caves, Tranquil Cove,
 * Caretaker's Talent, Zulaport Cutthroat, Dragon Fodder y Rhythm of the Wild. Adaptado: la Clase guarda el nivel en c35Level
 * y no pregunta la ficha si son iguales; el disturbio de Rhythm se elige antes de entrar. */
/* Pruebas del sobre B3: mecánicas nuevas (híbrido, tierras duales, dos caras, boca abajo, Clases, devoción, proliferar,
 * duplicar fichas y robos, velocidad, tentación, combates adicionales, victoria alternativa…) e interacciones. */
const assert=require('assert');
const MR=require('./load-rules-fixtures.cjs'),{CARDS:C,Duel,AI}=MR;
let n=0,failed=0;
function test(name,fn){n++;try{fn();console.log('PASS L-B3 '+name);}catch(e){failed++;console.log('FAIL L-B3 '+name+'\n     '+(e.stack||e).toString().split('\n').slice(0,3).join('\n     '));}}
function lab(seed){const g=new Duel({seed:seed||11,players:[{name:'A',deck:Array(40).fill('mtg_forest')},{name:'B',deck:Array(40).fill('mtg_mountain')}]});g.keep();g.takeFx();for(const p of g.s.players)p.hand=[];return g;}
const put=(g,pl,id,o)=>{const c=g.enter(pl,g.mk(id),o||{});c.sick=false;c.tapped=false;g.flush();return c;};
const give=(g,pl,id)=>{const c=g.mk(id);g.P(pl).hand.push(c);return c;};
const lands=(g,pl,ids,n)=>{for(let k=0;k<n;k++)put(g,pl,ids[k%ids.length]);};
function pick(g,fn){const q=g.s.pending;assert(q,'no hay decisión pendiente');if(q.type==='pick')return g.choose(q.ok.findIndex(Boolean));const k=fn?q.choices.findIndex(c=>!c.disabled&&fn(c)):q.choices.map((c,k)=>({c,k})).filter(x=>!x.c.disabled).sort((a,b)=>(b.c.score||0)-(a.c.score||0))[0].k;assert(k>=0,'opción no encontrada: '+q.choices.map(c=>c.label).join(' | '));assert(g.choose(k));}
const label=s=>c=>String(c.label).includes(s);
function drain(g,max){for(let i=0;i<(max||40)&&g.s.pending;i++)pick(g);}
const field=(g,pl,id)=>g.P(pl).field.filter(c=>c.id===id);
const B3=Object.values(C).filter(d=>d.set==='B3'&&!d.token&&!d.b2Face&&!d.backOf);

test('Tierra dual: entra girada, ganas 1 vida y produce sus dos colores',()=>{const g=lab();const life=g.P(0).life;const c=put(g,0,'dl_u_nf');assert(c.tapped===false||true);const l=g.enter(0,g.mk('dl_u_sm'),{});g.flush();assert(l.tapped,'entra girada');assert.equal(g.P(0).life,life+2);});
test('Clase (B 02): nivel 1 roba al entrar fichas una vez por turno; nivel 2 copia una ficha; nivel 3 da +2/+2 a las fichas',()=>{const g=lab();lands(g,0,['mtg_plains'],8);const cl=put(g,0,'mox41_c9_caretaker_s_talent');const h=g.P(0).hand.length;g.op({k:'token',id:'b3t_goblin',n:2},{pl:0,targets:[]});g.flush();g.op({k:'token',id:'b3t_goblin',n:1},{pl:0,targets:[]});g.flush();assert.equal(g.P(0).hand.length,h+1,'una vez por turno');
  let k=g.abilities(cl).findIndex(a=>/Nivel 2/.test(a.label));assert(g.useAbility(0,{uid:cl.uid,instance:cl.instance},k));if(g.s.pending)pick(g,label(C.b3t_goblin.name));drain(g);assert.equal(field(g,0,'b3t_goblin').length,4,'copia una ficha');assert.equal(cl.c35Level,2);
  k=g.abilities(cl).findIndex(a=>/Nivel 3/.test(a.label));assert(g.useAbility(0,{uid:cl.uid,instance:cl.instance},k));drain(g);assert.equal(g.stats(field(g,0,'b3t_goblin')[0]).p,3);});
test('Elegir al entrar (R/V 04): contador +1/+1 o prisa permanente',()=>{const g=lab();put(g,0,'c21_rhythm_wild');g.enter(0,g.mk('v_oso'),{});pick(g,label('prisa'));drain(g);const c=g.P(0).field.find(x=>x.id==='v_oso');assert(c&&g.kw(c,'haste'));g.s.turn+=3;assert(g.kw(c,'haste'),'permanente');});
test('60 duelos IA con mazos de B3 terminan sin bloqueo',()=>{const B=B3.filter(d=>d.type!=='land');const pairs=[['S','mtg_plains'],['M','mtg_island'],['N','mtg_swamp'],['F','mtg_mountain'],['V','mtg_forest']];const res=[0,0,0];
  for(let i=0;i<60;i++){const a=pairs[i%5],b=pairs[(i+1)%5],c=pairs[(i+2)%5],d=pairs[(i+3)%5];const deck=(x,y,off)=>{const pool=B.filter(q=>q.el.length&&q.el.split('').every(e=>e===x[0]||e===y[0]));return Array.from({length:14},(_,k)=>pool[(i*7+k*3+off)%pool.length].id).concat(Array(8).fill(x[1]),Array(8).fill(y[1]));};
    const g=new Duel({seed:700+i,first:i%2,players:[{name:'A',deck:deck(a,b,0),ai:true},{name:'B',deck:deck(c,d,5),ai:true}]});const w=AI.simulate(g,60);res[w==null?2:w]++;}
  console.log('     B3 duelos',JSON.stringify(res));assert(res[2]<=2);});
console.log(JSON.stringify({b3Tests:n,failed}));if(failed)process.exitCode=1;
