const assert=require('node:assert/strict');
const M=require('./load.cjs'),{Duel,CARDS:C}=M;
const legacy=require('./fixtures-endstep-018.json');
let tests=0,failed=0;
function test(name,fn){tests++;try{fn();console.log('PASS 019 '+name);}catch(e){failed++;console.error('FAIL 019 '+name+'\n'+e.stack);}}
function lab(ai=false){const g=new Duel({seed:23,players:[{deck:Array(60).fill('mtg_swamp'),ai},{deck:Array(60).fill('mtg_island'),ai:true}]});g.keep();g.s.phase='main2';g.P(0).hand=[g.mk('c1_093')];g.takeFx();return g;}
const put=(g,id,pl=0)=>{const c=g.enter(pl,g.mk(id));g.flush();return c;};
function death(g){const c=put(g,'c1_002',1);g.die([c]);g.flush();}
function choose(g,value){assert(g.s.pending);const k=g.s.pending.choices.findIndex(c=>!c.disabled&&c.value===value);assert(k>=0,'opción ausente');assert(g.choose(k));}
function settle(g){for(let k=0;k<60&&g.s.pending;k++)assert(g.autoChoose());assert(!g.s.pending,'decisión sin salida');}
function next(g,turn=1){assert.equal(g.s.active,1);assert.equal(g.s.turn,turn+1);assert.equal(g.s.phase,'main1');assert(!g.s.endStep);}

test('Scorpion confabula una vez y pasa al turno rival sin regresar a Main 2',()=>{
 const g=lab(),s=put(g,'c1_079'),card=g.P(0).hand[0];death(g);const n=g.s.turn,lib=g.P(0).lib.length;
 assert(g.endTurn(0));assert.equal(g.s.phase,'end');assert.equal(g.s.pending.action.kind,'b2_target');
 assert(!g.endTurn(0),'no se puede volver a comenzar el mismo paso final');
 choose(g,s.uid);assert.equal(g.s.pending.action.kind,'av_connive');choose(g,card.uid);
 next(g,n);assert.equal(g.P(0).lib.length,lib-1);assert.equal(s.counters,1);assert(!g.endTurn(0));
});
test('Sin muerte no se ofrece confabular; el turno termina normalmente',()=>{
 const g=lab();put(g,'c1_079');const n=g.s.turn,lib=g.P(0).lib.length;assert(g.endTurn(0));next(g,n);assert.equal(g.P(0).lib.length,lib);
});
test('Scorpion del rival no dispara al terminar tu turno',()=>{
 const g=lab();put(g,'c1_079',1);death(g);const lib=g.P(1).lib.length;g.endTurn(0);next(g);assert.equal(g.P(1).lib.length,lib-1,'solo el robo de inicio de turno');
});
test('Scorpion y otro disparo final se resuelven una sola vez cada uno',()=>{
 const g=lab(),s=put(g,'c1_079');put(g,'c1_023');death(g);const life=g.P(0).life,lib=g.P(0).lib.length;
 g.endTurn(0);choose(g,s.uid);choose(g,g.P(0).hand.find(c=>c.id==='c1_093').uid);settle(g);next(g);
 assert.equal(g.P(0).lib.length,lib-2);assert.equal(g.P(0).life,life-1);
});
test('Cadena Scorpion → Ultron → descartar → pagar Robot conserva la continuación final',()=>{
 const g=lab();put(g,'c1_079');const u=put(g,'c1_094');put(g,'mtg_swamp');death(g);
 g.endTurn(0);choose(g,u.uid);choose(g,g.P(0).hand.find(c=>c.id==='c1_093').uid);
 assert(g.s.pending,'Ultron debe preguntar por pagar');settle(g);next(g);assert.equal(u.counters,1);
 assert(g.P(0).field.some(c=>c.id==='c1t_robot'));
});
for(const when of ['target','discard'])test('Guardar/restaurar durante '+when+' no repite el disparo',()=>{
 let g=lab();const s=put(g,'c1_079');death(g);g.endTurn(0);if(when==='discard')choose(g,s.uid);
 const lib=g.P(0).lib.length;g=Duel.restore(JSON.parse(JSON.stringify(g.s)));settle(g);next(g);
 assert.equal(g.P(0).lib.length,lib-(when==='target'?1:0));
});
for(const when of ['target','discard'])test('Recuperar el guardado real 0.2.18 en '+when+' termina el paso final',()=>{
 const g=Duel.restore(legacy[when]),n=g.s.turn;assert.equal(g.s.phase,'end');assert(g.s.endStep);settle(g);next(g,n);
});
test('La IA resuelve el paso final de Scorpion y avanza una sola vez',()=>{
 const g=lab(true);put(g,'c1_079');death(g);const lib=g.P(0).lib.length;g.endTurn(0);next(g);assert.equal(g.P(0).lib.length,lib-1);
});
test('El exceso de mano va a descarte después de los disparos y luego cambia de turno',()=>{
 const g=lab(),s=put(g,'c1_079');g.P(0).hand=Array.from({length:9},()=>g.mk('c1_093'));death(g);g.endTurn(0);choose(g,s.uid);
 choose(g,g.P(0).hand.find(c=>c.id==='c1_093').uid);assert.equal(g.s.phase,'discard');assert.equal(g.s.active,0);
 while(g.s.active===0&&g.P(0).hand.length>g.handLimit(0))assert(g.discard(0,g.P(0).hand[0].uid));next(g);assert.equal(g.P(0).hand.length,7);
});
test('Sin máximo de mano y máximo ocho se aplican al terminar el paso final',()=>{
 const unlimited=lab();put(unlimited,'b2_azul_14');unlimited.P(0).hand=Array.from({length:10},()=>unlimited.mk('c1_093'));unlimited.endTurn(0);next(unlimited);assert.equal(unlimited.P(0).hand.length,10);
 const eight=lab();put(eight,'c1_025');eight.P(0).hand=Array.from({length:8},()=>eight.mk('c1_093'));eight.endTurn(0);next(eight);assert.equal(eight.P(0).hand.length,8);
});
test('Los disparos finales clásicos siguen ejecutándose una sola vez',()=>{
 const g=lab();put(g,'col_fdn_93');g.s.attacked={[0]:g.s.turn};const before=g.P(0).field.length;g.endTurn(0);next(g);assert.equal(g.P(0).field.length,before+1);
});
console.log(JSON.stringify({endstep019Tests:tests,failed}));if(failed)process.exitCode=1;
