/* Prueba genérica de TODOS los sobres de expansión (los creados con tools/generar_sobre.py: B2, B3…).
 * Para cada sobre: IDs estables, imagen provisional, reglas completas (sin pendientes), casillas de apertura con míticas a
 * peso 0,5, sin mezclarse con otros sobres, guardar/cargar, y que CADA carta se lance (o use su cara alternativa),
 * active sus habilidades y pase un fin de turno sin errores. Un sobre nuevo queda cubierto sin escribir pruebas. */
const assert=require('assert'),fs=require('fs'),path=require('path');
const MR=require('./load-rules-fixtures.cjs'),{CARDS:C,PACKS,Duel,Run}=MR;
let n=0,failed=0;
function test(name,fn){n++;try{fn();console.log('PASS SOBRES '+name);}catch(e){failed++;console.log('FAIL SOBRES '+name+'\n     '+(e.stack||e).toString().split('\n').slice(0,4).join('\n     '));}}
function lab(seed){const g=new Duel({seed,players:[{name:'A',deck:Array(30).fill('mtg_forest')},{name:'B',deck:Array(30).fill('mtg_mountain')}]});g.keep();g.takeFx();for(const p of g.s.players)p.hand=[];return g;}
const put=(g,pl,id)=>{const c=g.enter(pl,g.mk(id),{});c.sick=false;c.tapped=false;g.flush();return c;};
function drain(g,max){for(let i=0;i<(max||60)&&g.s.pending;i++){const q=g.s.pending;if(q.type==='pick'){g.choose(q.ok.findIndex(Boolean));continue;}const k=q.choices.map((c,k)=>({c,k})).filter(x=>!x.c.disabled).sort((a,b)=>(b.c.score||0)-(a.c.score||0))[0];if(!k)break;g.choose(k.k);}}
/* escenario común: tierras de todos los colores, criaturas en ambos lados (incluido un Elemental), cartas en mano y cementerio */
const ELEM=Object.values(C).find(d=>d.token&&d.type==='creature'&&MR.hasSubtype(d,'Elemental')).id;
const LANDS=['mtg_plains','mtg_island','mtg_swamp','mtg_mountain','mtg_forest'];

const sets=Object.values(PACKS).filter(p=>p.set);
assert(sets.length,'no hay sobres de expansión');
for(const p of sets){const code=p.set,low=code.toLowerCase(),L=Object.values(C).filter(d=>d.set===code&&!d.token&&!d.b2Face&&!d.backOf);
  test(`${code}: ${L.length} cartas con ID estable, reglas completas e imagen local`,()=>{
    assert(L.length>=8,'pocas cartas');const pend=[];
    for(const d of L){assert(new RegExp(`^${low}_([a-z_]+_)?\\d{2,3}$`).test(d.id),'ID '+d.id);assert.equal(d.rulesKey,d.id);assert(d.displayName);
      assert(fs.existsSync(path.join(__dirname,'../assets',d.faceImage)),'falta imagen '+d.faceImage);if(d.pending)pend.push(d.id);}
    assert.equal(pend.length,0,`${pend.length} cartas sin reglas (busca {todo} en content/${low}-rules.js): ${pend.slice(0,10).join(', ')}`);});
  test(`${code}: aperturas de 8 cartas distintas, míticas a peso 0,5 y compartidas solo por lista explícita`,()=>{
    const run=Run.create(Object.keys(MR.STARTERS)[0],5);let myth=0;const nm=L.filter(d=>d.mythic).length,nr=L.filter(d=>d.r===3&&!d.mythic).length;
    for(let i=0;i<800;i++){const cards=Run.openPack(run,p.id);assert.equal(new Set(cards).size,8);const t={common:0,uncommon:0,premium:0};for(const id of cards){assert.equal(C[id].set,code);t[Run.tierOf(id)]++;}assert(t.premium===1||t.premium===2);assert.deepEqual(t,{common:6-t.premium,uncommon:2,premium:t.premium});if(C[cards[7]].mythic)myth++;}
    if(nm&&nr){const expect=nm*0.5/(nm*0.5+nr);assert(Math.abs(myth/800-expect)<0.05,'míticas '+(myth/800).toFixed(3)+' vs '+expect.toFixed(3));}
    for(const q of Object.values(PACKS))if(q!==p&&!q.mono){const l=MR.packLists(q),allowed=(MR.CP024_POOLS[q.code]||(q.code==='C5'?MR.C5:{})).cardIds||[];for(const id of l.common.concat(l.rare).filter(id=>C[id].set===code))assert(allowed.includes(id),code+' no declarado en '+q.id);}});
  test(`${code}: cada carta se lanza o usa su cara, activa sus habilidades, pasa un turno y el estado se guarda`,()=>{const errs=[];let k=0;
    for(const d of L){k++;try{const g=lab(k+31);for(let i=0;i<16;i++)put(g,0,LANDS[i%5]);for(const id of ['v_oso','s_recluta',ELEM])put(g,0,id);g.P(0).hand.push(g.mk('v_oso'),g.mk('f_chispazo'));for(const id of ['f_toro','n_caminante'])put(g,1,id);g.P(0).grave.push(g.mk('v_oso'),g.mk('f_chispazo'));
        const c=g.mk(d.id);g.P(0).hand.push(c);if((d.col||{}).counter)continue;
        if(!g.playable(0,c.uid)){errs.push(d.id+' no se puede jugar con 16 tierras');continue;}
        const sp=g.specs(d),targets=[];if(sp.length&&!g.optionalTargets(d))for(let i=0;i<sp.length;i++){const l=g.legal(0,d,i,targets);if(!l.length)break;targets.push(l.find(u=>{const x=g.find(u);return !x||x.pl===1;})||l[0]);}
        g.play(0,c.uid,targets);drain(g);JSON.parse(JSON.stringify(g.s));
        const perm=g.P(0).field.find(x=>x.uid===c.uid);if(perm)g.abilities(perm).forEach((a,i)=>{if(g.abilityOK(perm,a,i)){g.useAbility(0,{uid:perm.uid,instance:perm.instance},i);drain(g);}});
        g.endTurn(0);drain(g);const h=Duel.restore(JSON.parse(JSON.stringify(g.s)));assert.equal(JSON.stringify(h.s),JSON.stringify(g.s));}catch(e){errs.push(d.id+': '+e.message);}}
    assert.equal(errs.length,0,errs.slice(0,12).join('\n'));});
}
/* sobres monocolor y tienda */
test('Sobres monocolor: cinco colores, solo cartas de su color de B1, B2 y B3, casillas de apertura',()=>{const mono=Object.values(PACKS).filter(p=>p.mono);assert.equal(mono.length,5);assert(!PACKS.pk_mono_gris,'sin sobre gris');const run=Run.create(Object.keys(MR.STARTERS)[0],13);
  for(const p of mono){const el=p.id.slice(-1);const l=MR.packLists(p);for(const id of l.common.concat(l.rare)){assert.equal(C[id].el,el,id+' en '+p.id);/* 042-fase4-sobres */ assert(C[id]&&!C[id].exclusive&&!C[id].rushExclusive,id);}
    for(let i=0;i<100;i++){const cs=Run.openPack(run,p.id);assert.equal(new Set(cs).size,8);const t={common:0,uncommon:0,premium:0};for(const id of cs)t[Run.tierOf(id)]++;assert(t.premium===1||t.premium===2);assert.deepEqual(t,{common:6-t.premium,uncommon:2,premium:t.premium});}}
  assert(mono.every(p=>MR.packLists(p).common.concat(MR.packLists(p).rare).length>=8),'pool minimo monocolor');});
test('Tienda: el sobre del personaje garantizado solo en la primera tienda del acto, a precio normal; tres sobres distintos y 70/30 entre expansiones y monocolor',()=>{const r=Run.create(MR.STARTERS.pantlaza?'pantlaza':Object.keys(MR.STARTERS)[0],21);r.gold=1e6;r.state='shop';r.node=r.map.nodes[0].id;
  const first=Run.genShop(r);assert.equal(first.packs[0].id,(MR.STARTERS.pantlaza||MR.STARTERS[Object.keys(MR.STARTERS)[0]]).pack);assert.equal(first.packs[0].price,PACKS[first.packs[0].id].price);assert(!first.packs[0].gift);r.shop=first;assert(Run.reroll(r));assert(!r.shop.packs.some(p=>PACKS[p.id].personal),'el refresco no lo garantiza');
  let e=0,m=0;for(let i=0;i<2000;i++){const s=Run.genShop(r);assert.equal(new Set(s.packs.map(p=>p.id)).size,3);for(const p of s.packs){assert(!PACKS[p.id].personal);if(PACKS[p.id].mono)m++;else e++;}}const share=e/(e+m);assert(Math.abs(share-0.7)<0.03,'expansiones '+share.toFixed(3));});
console.log(JSON.stringify({setTests:n,failed,sets:sets.map(p=>p.set)}));if(failed)process.exitCode=1;

// Los sobres de 5 cartas también se rigen por el mismo sorteo.
for (const pack of Object.values(PACKS)) {
  const run = { seed: 12, col: [] };
  let doublePremium = 0;
  for (let i = 0; i < 1000; i++) {
    const cards = Run.openPack(run, pack.id);
    const isPremium = id => Run.tierOf(id, pack) === 'premium';
    const premiumCount = cards.filter(isPremium).length;
    assert.equal(new Set(cards).size, pack.size, pack.id);
    assert.equal(cards.length, pack.size, pack.id);
    assert(premiumCount === 1 || premiumCount === 2, pack.id);
    assert(cards.slice(-premiumCount).every(isPremium), pack.id);
    if (premiumCount === 2) doublePremium++;
  }
  assert.equal(Run.packOdds(pack.id).extraPremium, 0.1, pack.id);
  assert(doublePremium >= 70 && doublePremium <= 130, pack.id + ' · ' + doublePremium / 10 + ' %');
  console.log(pack.id + ' · ' + doublePremium / 10 + ' % de aperturas dobles');
}
