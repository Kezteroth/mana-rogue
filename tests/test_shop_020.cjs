const assert=require('node:assert/strict');
const M=require('./load.cjs'),{Run,CARDS:C}=M;
const name=id=>C[id].name.split(/\s*\/\/\s*/)[0].toLowerCase().trim();
let tests=0,failed=0;
function test(name,fn){tests++;try{fn();console.log('PASS 020 '+name);}catch(e){failed++;console.error('FAIL 020 '+name+'\n'+e.stack);}}
function shop(seed=32,focus='dinosaurios'){
 const r=Run.create('doom',seed);Run.useClassicDeck(r);r.state='shop';r.gold=100000;r.node=r.map.nodes[0].id;r.shop=Run.genShop(r,focus);return r;
}
test('Un reroll cambia todas las singles y elimina el enfoque y las etiquetas bonus',()=>{
 const r=shop(),old=r.shop.cards.map(c=>c.id),col=r.col.length,price=Run.rerollPrice(r),gold=r.gold;
 assert.equal(r.shop.focus,'dinosaurios');assert.equal(old.length,6);assert(Run.reroll(r));
 assert.equal(r.shop.focus,null);assert(r.shop.randomSingles);assert.equal(r.shop.cards.length,5);
 assert.equal(new Set(r.shop.cards.map(c=>c.id)).size,5);assert(r.shop.cards.every(c=>!old.includes(c.id)&&!c.tag&&!c.sold));
 assert.equal(r.col.length,col,'refrescar no concede cartas');assert.equal(r.gold,gold-price);
});
test('Todos los refrescos posteriores renuevan las singles desde el catálogo general',()=>{
 const r=shop();const initial=new Set(M.focusCards('dinosaurios'));let outside=0;
 for(let k=0;k<100;k++){
  const old=r.shop.cards.map(c=>c.id),oldNames=old.map(name);assert(Run.reroll(r));
  assert.equal(r.shop.focus,null);assert.equal(r.shop.rerolls,k+1);assert.equal(r.shop.cards.length,5);assert.equal(new Set(r.shop.cards.map(c=>name(c.id))).size,5);
  for(const it of r.shop.cards){assert(!old.includes(it.id));assert(!oldNames.includes(name(it.id)),'se repite la misma carta con otro ID');assert(!it.tag);assert(M.collectible(C[it.id]));assert(!C[it.id].exclusive);if(!initial.has(it.id))outside++;}
 }
 assert(outside>300,'el reroll sigue restringido al enfoque');
});
test('Singles vendidas tampoco reaparecen inmediatamente; bloquear reliquias no bloquea singles',()=>{
 const r=shop(),ids=r.shop.cards.map(c=>c.id);r.shop.cards[0].sold=true;r.shop.relics[0].locked=true;
 const locked=JSON.parse(JSON.stringify(r.shop.relics[0]));assert(Run.reroll(r));
 assert(r.shop.cards.every(it=>!ids.includes(it.id)));assert(r.shop.relics.some(it=>it.id===locked.id&&it.locked&&it.price===locked.price));
});
test('Sin monedas no cambia el inventario ni se consume el enfoque inicial',()=>{
 const r=shop();r.gold=0;const before=JSON.stringify(r);assert(!Run.reroll(r));assert.equal(JSON.stringify(r),before);
});
test('El bonus se genera al ganar; salir y entrar no regenera ofertas ni repetir el reroll recupera el bonus',()=>{
 const r=Run.create('pantlaza',42);Run.useClassicDeck(r);r.reveal=[];r.firstDeck=false;r.gold=1000;
 const node=r.map.nodes.find(n=>n.row===0);node.focus='dinosaurios';assert(Run.enter(r,node.id));Run.duelEnded(r,true,8,{},20);Run.finishReward(r);
 assert.equal(r.state,'shop');assert.equal(r.shop.focus,'dinosaurios');const first=JSON.stringify(r.shop);
 Run.closeShop(r);assert(Run.openShop(r));assert.equal(JSON.stringify(r.shop),first,'entrar y salir no regenera el bonus');
 assert(Run.reroll(r));assert.equal(r.shop.focus,null);const normal=JSON.stringify(r.shop);
 Run.closeShop(r);assert(Run.openShop(r));assert.equal(JSON.stringify(r.shop),normal);assert.equal(r.shop.focus,null);
});
test('Un guardado de tienda 0.2.19 respeta compras y renueva las singles al próximo reroll',()=>{
 const r=shop();r.shop.rerolls=2;r.shop.cards[0].sold=true;const old=r.shop.cards.map(c=>c.id),col=r.col.length;
 const h=Run.migrate(JSON.parse(JSON.stringify(r)));assert(h);assert(h.shop.cards[0].sold);assert(Run.reroll(h));
 assert(h.shop.cards.every(c=>!old.includes(c.id)));assert.equal(h.shop.focus,null);assert.equal(h.col.length,col);
});
test('Cada personaje tiene su sobre en la primera tienda de cada acto y con la reliquia en cada refresco',()=>{
 for(const [hero, profile] of Object.entries(M.STARTERS)){
  const run=Run.create(hero,12);run.gold=5000;
  for(let act=0;act<M.ACTS.length;act++){
   run.relics=[];run.state='map';run.node=null;run.map=Run.genMap(run,act);
   assert(Run.openShop(run));const mine=profile.pack;
   const verify=()=>{
    const offered=run.shop.packs[0];
    assert.equal(offered.id,mine,hero+' · acto '+(act+1));assert.equal(offered.price,M.PACKS[mine].price);assert(!offered.sold);
    assert.equal(new Set(run.shop.packs.map(p=>p.id)).size,3);
   };
   verify();
   assert(Run.reroll(run));assert(!run.shop.packs.some(p=>p.id===mine));
   Run.gainRelic(run,'relic25_024');assert(run.shop.packs.some(p=>p.id===mine));
   for(let i=0;i<2;i++){
    assert(Run.reroll(run));verify();assert(Run.buy(run,'packs',0));
    Run.closeShop(run);assert(Run.openShop(run));assert(run.shop.packs[0].sold,'reabrir respeta la compra');
   }
  }
 }
});
test('Una tienda guardada con la reliquia cambia el sobre de otro personaje sin borrar compras ni bloqueos',()=>{
 const run=shop();run.shop.rerolls=2;run.relics=['relic25_024'];
 delete run.shop.packAct;delete run.shop.personalOffer;
 run.shop.packs[0]={id:'c2',price:20,sold:false};
 run.shop.packs[1].sold=true;run.shop.relics[0].locked=true;run.shop.cards[0].sold=true;
 const {packs,relics,cards}=run.shop;
 const restored=Run.migrate(JSON.parse(JSON.stringify(run)));
 assert(restored.shop.packs.some(p=>!p.sold&&p.id==='c1'));
 assert(!restored.shop.packs.some(p=>p.id==='c2'));
 assert.deepEqual(restored.shop.packs[1],packs[1]);assert.deepEqual(restored.shop.relics,relics);assert.deepEqual(restored.shop.cards,cards);
});
console.log(JSON.stringify({shop020Tests:tests,failed}));if(failed)process.exitCode=1;
