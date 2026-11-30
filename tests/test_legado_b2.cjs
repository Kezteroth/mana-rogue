/* Sucesora de test_b2 (v0.2.73). El sobre B2 y casi todas sus cartas salieron del catálogo en 0.2.35/0.2.41 (quedan 28 de
 * 160). Retirado: sus casos de cartas eliminadas, el recuento de 160, el sobre B2, el lanzamiento de las 160 y los 60
 * duelos con mazos B2. Village Rites y Rapacious Dragon usan su ID actual. */
/* Pruebas del sobre B2: datos, sobre, mecánicas nuevas y un lanzamiento de cada una de las 160 cartas. */
const assert=require('assert'),fs=require('fs'),path=require('path');
const MR=require('./load-rules-fixtures.cjs'),{CARDS:C,PACKS,Duel,Run,AI}=MR;
let n=0,failed=0;
function test(name,fn){n++;try{fn();console.log('PASS L-B2 '+name);}catch(e){failed++;console.log('FAIL L-B2 '+name+'\n     '+(e.stack||e).toString().split('\n').slice(0,3).join('\n     '));}}
const B2=Object.values(C).filter(d=>d.b2Member&&!d.token&&!d.b2Face);
function lab(o){o=o||{};const g=new Duel({seed:o.seed||5,players:[{name:'A',deck:Array(30).fill('mtg_forest')},{name:'B',deck:Array(30).fill('mtg_mountain')}]});g.keep();g.takeFx();return g;}
const put=(g,pl,id,o)=>{const c=g.enter(pl,g.mk(id),o||{});c.sick=false;c.tapped=false;g.flush();return c;};
const give=(g,pl,id)=>{const c=g.mk(id);g.P(pl).hand.push(c);return c;};
const mana=(g,pl,n,ids)=>{ids=ids||['mtg_plains','mtg_island','mtg_swamp','mtg_mountain','mtg_forest'];for(let k=0;k<n;k++)put(g,pl,ids[k%ids.length]);};
/* resuelve decisiones pendientes: pick(fn) elige la opción que cumpla fn; sin fn, la de mayor puntuación */
function pick(g,fn){const q=g.s.pending;assert(q,'no hay decisión pendiente');if(q.type==='pick')return g.choose(q.ok.findIndex(Boolean));const k=fn?q.choices.findIndex(c=>!c.disabled&&fn(c)):q.choices.map((c,k)=>({c,k})).filter(x=>!x.c.disabled).sort((a,b)=>(b.c.score||0)-(a.c.score||0))[0].k;assert(k>=0,'opción no encontrada en: '+q.choices.map(c=>c.label).join(' | '));return g.choose(k);}
const label=s=>c=>String(c.label).includes(s);
function drain(g,max){for(let i=0;i<(max||40)&&g.s.pending;i++)pick(g);}
const field=(g,pl,id)=>g.P(pl).field.filter(c=>c.id===id);

/* ── datos y sobre ── */
test('Coste adicional: sacrificar (Negro 10) y descartar (Rojo 11)',()=>{const g=lab();mana(g,0,4,['mtg_swamp','mtg_mountain']);const v=put(g,0,'v_oso');const c=give(g,0,'mox41_c10_village_rites');assert(g.play(0,c.uid,[]));pick(g,x=>x.value===v.uid);drain(g);assert(!g.find(v.uid));
  const d=give(g,0,'b2_rojo_11'),junk=give(g,0,'v_oso');const before=g.P(0).hand.length;assert(g.play(0,d.uid,[]));pick(g,x=>x.value===junk.uid);drain(g);assert(g.P(0).grave.some(x=>x.uid===junk.uid));assert.equal(g.P(0).hand.length,before-2+2);assert(g.P(0).field.some(x=>(C[x.id].col||{}).treasure),'Tesoro');});
test('Maná por sacrificio: Rojo 01 agrega RR y se sacrifica; Rojo 05 da prisa a la criatura pagada',()=>{const g=lab();const d=put(g,0,'b2_rojo_01');d.sick=true;const c=give(g,0,'f_toro');put(g,0,'mtg_mountain');put(g,0,'mtg_mountain');assert(g.play(0,c.uid,[]));drain(g);assert(!g.find(d.uid),'sacrificado');assert(field(g,0,'f_toro').length);
  const h=lab();put(h,0,'b2_rojo_05');put(h,0,'mtg_forest');const e=give(h,0,'v_oso');assert(h.play(0,e.uid,[]));drain(h);const bear=field(h,0,'v_oso')[0];assert(h.kw(bear,'haste'),'prisa');});
test('Comida (Verde 14): crea Comida por legendaria; sacrificarla da contadores y arrollar',()=>{const g=lab();mana(g,0,3,['mtg_forest']);const b=put(g,0,'b2_verde_14');const food=g.P(0).field.filter(x=>x.id==='bt_food');assert.equal(food.length,1);const k=g.abilities(b).findIndex(a=>/Comida/.test(a.label));assert(g.useAbility(0,{uid:b.uid,instance:b.instance},k));drain(g);assert.equal(b.counters,2);assert(g.kw(b,'trample'));assert.equal(g.P(0).field.filter(x=>x.id==='bt_food').length,0);});
test('Contador de arrollar (Verde 31) da arrollar mientras permanezca y suma el tipo Oso',()=>{const g=lab();const v=put(g,0,'b2_verde_31'),t=put(g,0,'s_recluta');g.beginCombat(0);pick(g,x=>x.value===t.uid);drain(g);assert(g.kw(t,'trample'));assert(g.hasType(t,'Oso'));assert.deepEqual(g.stats(t),{p:4,t:3},'+2/+2 de los Osos');});
test('Habilidades desde el cementerio (Verde 01) y desde la mano (Rojo 07)',()=>{const g=lab();mana(g,0,7,['mtg_forest','mtg_mountain']);const b=g.mk('b2_verde_01');g.P(0).grave.push(b);const ab=g.b2GraveAbilities(0,b.uid);assert(ab.length);assert(g.b2UseGrave(0,b.uid,ab[0].k));drain(g);assert.equal(g.creatures(0).filter(c=>c.id==='b2t_bear').length,2);assert(g.P(0).exile.some(x=>x.uid===b.uid));
  const t=put(g,0,'v_oso');const r=give(g,0,'b2_rojo_07');assert(g.play(0,r.uid,[]));pick(g,label('Desde la mano'));pick(g,x=>x.value===t.uid);drain(g);assert.equal(t.counters,1);assert(g.P(0).grave.some(x=>x.uid===r.uid));});
test('Rojo 26: exiliar un Elemental vinculado; vuelve a la mano cuando sale; los Elementales que entran golpean al rival',()=>{const g=lab();mana(g,0,4,['mtg_mountain']);const e=put(g,0,'b2_rojo_17');const c=give(g,0,'b2_rojo_26');assert(g.play(0,c.uid,[]));pick(g,x=>x.value===e.uid);drain(g);assert(g.P(0).exile.some(x=>x.uid===e.uid));put(g,0,'b2t_elemental');drain(g);assert.equal(g.P(1).life,19);g.die([field(g,0,'b2_rojo_26')[0]]);g.flush();assert(g.P(0).hand.some(x=>x.uid===e.uid),'vuelve a la mano');});

console.log(JSON.stringify({b2Tests:n,failed}));process.exit(failed?1:0);
