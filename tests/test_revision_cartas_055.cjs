const A = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, CARDS: C } = MR;
const cases = new Map();
const AM = 'mox41_prized_amalgam', SC = 'c35_scarab_god', GR = 'mtg_grimgrin_corpse_born';
const RE = 'mtg_cemetery_reaper', G = 'mox41_ghoulcaller_gisa', H = 'mox41_c10_unbreathing_horde';
const RO = 'mox41_c10_rooftop_storm', OA = 'mox41_overcharged_amalgam', NC = 'mox41_c10_necroduality';
const HR = 'mox41_c10_headless_rider', GH = 'mox41_c10_gisa_the_hellraiser', ZU = 'col_fdn_77';
const WR = 'mox41_cursecloth_wrappings', PR = 'mox41_prophet_of_the_scarab', LO = 'mox41_c10_lost_monarch_of_ifnir';
const AN = 'mox41b_c21_anger', EW = 'mox41b_c21_eternal_witness', WI = 'c21_evolving_wilds';
const GP = 'mox41b_c21_grapple_with_the_past', SE = 'mox41b_c21_sakura_tribe_elder', BR = 'mox41b_c21_brawn';
const SA = 'mox41b_c21_satyr_wayfinder', GS = 'mox41b_c21_graveshifter', FR = 'mox41b_c21_spore_frog';
const S = 'mtg_swamp', I = 'mtg_island', F = 'mtg_forest', M = 'mtg_mountain', Z = 'bt_zombie', E = 'col_fdn_227';
const RG = 'token_zombie_rogue_55', IND = 'audit55_indestructible', HEX = 'audit55_hexproof', R = 'audit55_red_land';
const V = 'audit55_green_land', LOSS = 'audit55_loss_multiplier';
C[IND] = { ...C[E], id: IND, kw: ['indestructible'] };
C[HEX] = { ...C[E], id: HEX, kw: ['hexproof'] };
C[R] = { ...C[M], id: R, landTypes: [], basic: false };
C[V] = { ...C[F], id: V, landTypes: [], basic: false };
C[LOSS] = { id: LOSS, name: 'Multiplicador de pérdida de vidas', type: 'enchantment', mech: { bloodletter35: true } };
function check(id, fn) { A.ok(C[id] && !cases.has(id), id); cases.set(id, fn); }
function duel() {
  const g = new Duel({ seed: 55, players: [{ name:'A', deck:Array(45).fill(S) }, { name:'B', deck:Array(45).fill(I) }] });
  g.keep(); g.s.active = 0; g.s.phase = 'main1'; g.P(0).hand = []; g.P(1).hand = [];
  return g;
}
const put = (g, id, pl = 0, options = {}) => g.enter(pl, g.mk(id), options);
const field = (g, id, pl = 0) => g.P(pl).field.filter(c => c.id === id);
const land = (g, ids, pl = 0) => ids.map(id => put(g, id, pl));
const zone = (g, key, ids, pl = 0) => ids.map(id => { const c = g.mk(id); g.P(pl)[key].push(c); return c; });
const use = (g, c, v, k = 0) => g.useAbility(c.pl, c, k, v);
function pick(g, predicate) {
  const q = g.s.pending;
  A.ok(q, 'Debe haber una elección');
  const ix = q.choices.findIndex(x => !x.disabled && (typeof predicate === 'function' ? predicate(x) : x.value === predicate));
  A.ok(ix >= 0, JSON.stringify(q.choices)); A.ok(g.choose(ix));
}
function goEnd(g) {
  g.s.phase = 'main2';
  A.ok(g.endTurn(g.s.active));
}
function op(g, o, pl = 0, src = null) { g.op(o, { pl, src, targets: [] }); }
function reanimate(g, c, from = 0, to = from) {
  const grave = g.P(from).grave;
  grave.splice(grave.indexOf(c), 1);
  return g.enter(to, { ...c, owner: from }, { fromGrave: true });
}

check('b1_msc_670', id => {
  const g = duel(); put(g, id);
  const [x, y, landCard] = zone(g, 'grave', [E, E, S]); g.emit({ t:'mill', pl:0 });
  const before = g.P(1).life;
  const types = [], emit = g.emit;
  g.emit = function (event) { types.push(event.t); return emit.call(this, event); };
  g.P(0).grave = [landCard]; g.P(0).exile.push(x, y); g.emit({ t:'exile', pl:0 }); g.flush();
  A.equal(g.P(1).life, before - 1); A.equal(g.P(0).life, 21);
  A.ok(!types.includes('damage'));
  g.P(0).grave.length = 0; g.emit({ t:'exile', pl:0 }); g.flush(); A.equal(g.P(1).life, before - 1);
  put(g,LOSS); const [again] = zone(g,'grave',[E]); g.emit({t:'mill',pl:0});
  g.P(0).grave.length = 0; g.P(0).exile.push(again); g.emit({t:'exile',pl:0}); g.flush();
  A.equal(g.P(1).life,before-3,'Los efectos que duplican pérdida de vidas se aplican');
});
check(AM, id => {
  let g = duel();
  const [amal, zombie] = zone(g, 'grave', [id, E]); g.flush();
  g.afterCast(0, { card: zombie, zone:'grave', targets:[] });
  goEnd(g); A.ok(g.P(0).grave.includes(amal));
  reanimate(g, zombie); g.flush();
  A.ok(!g.find(amal.uid));
  g = Duel.restore(g.s); g.s.active = 0; goEnd(g);
  A.ok(g.find(amal.uid)?.tapped);
  g = duel();
  const [held] = zone(g, 'grave', [id]); const [rival] = zone(g, 'grave', [E], 1);
  g.flush(); reanimate(g, rival, 1, 0); goEnd(g);
  A.ok(g.P(0).grave.includes(held), 'Debe entrar desde tu propio cementerio');
  const [own] = zone(g, 'grave', [E]); land(g, [F]); g.flush();
  g.s.active = 0; g.s.phase = 'main1';
  g.P(0).gravePermissions = { [own.uid]: { turn: g.s.turn } };
  A.ok(g.castGrave(0, own.uid)); goEnd(g);
  A.ok(g.find(held.uid)?.tapped, 'También se programa si la criatura se lanzó desde el cementerio');
  g = duel();
  const [late, entering] = zone(g, 'grave', [id, E]); g.emit({t:'mill',pl:0});
  g.s.phase = 'end'; reanimate(g, entering); goEnd(g);
  A.ok(g.P(0).grave.includes(late),'Una entrada durante el paso final espera al siguiente');
  g.s.active = 0; goEnd(g); A.ok(g.find(late.uid)?.tapped);
  g = duel();
  const [stolenTrigger, stolen] = zone(g, 'grave', [id, E]); g.emit({t:'mill',pl:0});
  reanimate(g, stolen, 0, 1); goEnd(g);
  A.ok(g.find(stolenTrigger.uid)?.tapped, 'Controlar la criatura reanimada no afecta el disparo');
});
check(SC, id => {
  const g = duel(), god = put(g, id); land(g, [I, S, S, S]);
  const [enemy] = zone(g, 'grave', [AN], 1); g.flush();
  A.ok(use(g, god)); pick(g, enemy.uid);
  const [copy] = field(g, AN);
  A.ok(copy.token && g.kw(copy, 'haste') && g.hasType(copy, 'Zombi') && g.P(1).exile.includes(enemy));
  A.deepEqual(g.stats(copy), { p:4, t:4 });
  A.equal(g.copiableDefinition(copy).el, 'N');
  A.deepEqual(g.creatureTypes(copy), ['Zombi']);
  A.equal(g.copiableDefinition(copy).cost, C[AN].cost);
  for (let i = 0; i < 3; i++) put(g, Z, 0, { token:true });
  const top = g.P(0).lib.slice(0, 4).map(c => c.uid);
  const before = g.P(1).life; op(g, C[id].upkeep[0], 0, god);
  A.equal(g.P(1).life, before - 4);
  for (const uid of top) {
    A.equal(g.s.pending?.action.cards[g.s.pending.action.i].uid, uid);
    pick(g, x => /arriba|dejar/i.test(x.label));
  }
  g.sacrifice([god]); g.flush(); A.ok(g.P(0).grave.some(c => c.uid === god.uid)); goEnd(g);
  A.ok(g.P(0).hand.some(c => c.uid === god.uid));
});
check(GR, id => {
  const g = duel(), grim = put(g, id), victim = put(g, E), ind = put(g, IND, 1), hex = put(g, HEX, 1);
  A.ok(grim.tapped && C[id].noUntap);
  A.ok(g.activate(0, grim.uid)); pick(g, victim.uid);
  A.equal(g.s.avLastSac?.uid, victim.uid); A.ok(!grim.tapped); A.equal(grim.counters, 1);
  grim.sick = false; A.ok(g.declareAttackers(0, [grim.uid]));
  A.deepEqual(g.s.pending?.choices.map(x => x.value), [ind.uid]);
  pick(g, ind.uid); A.ok(g.find(ind.uid) && g.find(hex.uid)); A.equal(grim.counters, 2);
});
check(RE, id => {
  const g = duel(), reaper = put(g, id), ally = put(g, Z, 0, { token:true });
  A.deepEqual(g.stats(reaper), { p:2,t:2 }); A.deepEqual(g.stats(ally), { p:3,t:3 });
  reaper.sick = false; land(g, [S, S, I]);
  const [rival] = zone(g, 'grave', [E], 1); g.flush();
  A.ok(g.activate(0, reaper.uid)); pick(g, 0);
  A.equal(g.s.pending?.choices.find(x => x.value === rival.uid)?.id, E); pick(g, rival.uid);
  A.ok(reaper.tapped && g.P(1).exile.includes(rival)); A.equal(field(g, Z).length, 2);
});
check(G, id => {
  const g = duel(), source = put(g, id), victim = put(g, E), [swamp] = land(g, [S]);
  victim.tp += 2; source.sick = false;
  A.ok(use(g, source)); A.ok(!g.s.pending.choices.some(x => x.value === source.uid));
  A.ok(!swamp.tapped && !source.tapped);
  const power = g.stats(victim).p;
  pick(g, victim.uid); A.equal(g.s.avLastSac?.uid, victim.uid);
  A.ok(source.tapped && swamp.tapped); A.equal(field(g, Z).length, power);
});
check(H, id => {
  const g = duel(); put(g, Z, 0, { token:true }); zone(g, 'grave', [RO, G, AM, E]);
  const horde = put(g, id); A.equal(horde.counters, 2);
  A.equal(g.hurt(horde, 7, false, 1), 0); A.equal(horde.damage, 0); A.equal(horde.counters, 1);
});
check(RO, id => {
  let g = duel(); put(g, id);
  const [z, e, gs] = zone(g, 'hand', [GR, E, GS]);
  A.ok(g.playable(0, z.uid) && !g.playable(0, e.uid) && g.playable(0, gs.uid));
  A.ok(g.play(0, z.uid) && g.find(z.uid));
  g = duel(); put(g, id); const [s] = land(g, [I]); const [cheap] = zone(g,'hand',[ZU]);
  land(g, [S]); A.ok(g.play(0, cheap.uid)); pick(g, false);
  A.ok(s.tapped && g.find(cheap.uid));
});
check(OA, id => {
  let g = duel(); land(g, [I,I,S,S]); const victim = put(g, E);
  const [am] = zone(g,'hand',[id]); zone(g,'hand',[RE],1); land(g,[S,S,S],1);
  const [spell] = g.P(1).hand;
  g.s.active = 1; A.ok(g.play(1, spell.uid)); pick(g, x => x.value?.uid === am.uid);
  pick(g, victim.uid); pick(g, x => x.value?.uid === spell.uid);
  A.ok(!g.find(spell.uid) && g.P(1).grave.some(c => c.uid === spell.uid));
  for (const activated of [false, true]) {
    g = duel(); const food = put(g, E); land(g, [I,I,S,S]);
    const [answer] = zone(g, 'hand', [id]); const reaper = put(g, RE, 1); reaper.sick = false;
    land(g, [S,S,S], 1); const [target] = zone(g,'grave',[E]);
    if (activated) A.ok(use(g, reaper, target.uid));
    else { g.q.push({ pl:1, src:reaper, name:'Disparo de prueba', ops:[{k:'draw',n:1}] }); g.flush(); }
    pick(g, answer.uid); pick(g, food.uid);
    A.ok(g.s.pending.choices.some(x => x.label.startsWith(activated ? 'Habilidad activada' : 'Habilidad disparada')));
    pick(g, x => x.value?.zone === 'held');
    A.ok(g.P(0).grave.includes(target)); A.equal(g.P(1).hand.length, 0);
  }
});
check(NC, id => {
  const g = duel(); put(g, id); const original = put(g, GR, 0, { counters:3 }); g.flush();
  const copy = field(g, GR).find(c => c.token);
  A.ok(copy && copy !== original && copy.tapped && C[copy.id].noUntap && copy.counters === 0);
  A.equal(field(g, GR).length, 2);
  put(g, Z, 0, {token:true}); g.flush(); A.equal(field(g, Z).length, 1);
});
check(HR, id => {
  const g = duel(), rider = put(g, id, 0, { token:true }), other = put(g, RE), plainToken = put(g, Z, 0, { token:true });
  g.sacrifice([rider,other,plainToken]); g.flush(); A.equal(field(g, Z).length, 2);
});
check(GH, id => {
  const g = duel(), gisa = put(g, id); g.flush(); A.equal(field(g, Z).length, 0);
  A.deepEqual(g.wardFor(1, gisa.uid), { list: [{ mana:2, life:2 }] });
  const [x] = zone(g,'grave',[E],1); g.flush();
  g.crime(0,[x.uid]); g.crime(0,['P1']); g.flush();
  const rogues = field(g, RG); A.equal(rogues.length, 2);
  A.ok(rogues.every(c => c.tapped && g.hasType(c, 'Pícaro') && g.kw(c, 'menace') && g.stats(c).p === 3));
  A.deepEqual(C[RG].printing, { set:'TOTJ', number:'15' });
  A.ok(g.offerWard(1, gisa.uid, {kind:'queuedOps',paid:[],declined:[]}));
  A.ok(g.s.pending.choices[0].disabled, 'Tener vidas sin maná no alcanza para Ward');
  pick(g,false);
  const mana = land(g,[I,I],1);
  A.ok(g.offerWard(1, gisa.uid, {kind:'queuedOps',paid:[],declined:[]}));
  const life = g.P(1).life;
  pick(g,true); A.ok(mana.every(l => l.tapped)); A.equal(g.P(1).life,life-2);
  g.s.turn++; g.s.active = 1; g.crime(0,['P1']); g.flush(); A.equal(field(g, RG).length, 4);
});
check(ZU, id => {
  const g = duel(), zul = put(g, id); zul.sick = false;
  const [z, notZ] = zone(g,'grave',[RE,E]); land(g,[S,S,S]); g.flush();
  A.deepEqual(g.wardFor(1,zul.uid),{life:2});
  A.ok(!use(g,zul,notZ.uid) && !zul.tapped);
  A.ok(use(g,zul)); A.ok(!g.s.pending.choices.some(x => x.value === notZ.uid)); pick(g,z.uid);
  A.ok(g.canCastGrave(0,z.uid) && !g.canCastGrave(0,notZ.uid));
  g.s.turn++; A.ok(!g.canCastGrave(0,z.uid));
});
check(WR, id => {
  const g = duel(), wraps = put(g, id);
  const [card, rival] = [zone(g,'grave',[E])[0],zone(g,'grave',[E],1)[0]];
  g.s.active = 1; A.ok(use(g,wraps));
  A.ok(!g.s.pending.choices.some(x => x.value === rival.uid)); pick(g,card.uid);
  A.ok(wraps.tapped && g.P(0).grave.includes(card) && !g.b2GraveAbilities(0,card.uid).length);
  g.s.active = 0; land(g,[F]);
  const [action] = g.b2GraveAbilities(0,card.uid); A.ok(action && g.b2UseGrave(0,card.uid,action.k));
  const [copy] = field(g,E);
  A.ok(copy.token && g.hasType(copy,'Zombi') && g.P(0).exile.includes(card));
  A.equal(g.copiableDefinition(copy).el,'S'); A.equal(g.copiableDefinition(copy).cost,'');
  A.equal(g.stats(copy).p,C[E].p+1);
});
check(PR, id => {
  const g = duel(); put(g,Z,0,{token:true}); zone(g,'grave',[RE,GS,AM]);
  const before = g.P(0).hand.length, p = put(g,id); g.flush();
  A.ok(g.kw(p,'vigilance')); A.equal(g.P(0).hand.length - before, 3);
  const withNexus = duel(); put(withNexus,'c21_maskwood_nexus'); zone(withNexus,'grave',[E,AN,G]);
  put(withNexus,id); withNexus.flush();
  A.equal(withNexus.P(0).hand.length,3,'Maskwood Nexus convierte las criaturas del cementerio en Zombis');
});
check(LO, id => {
  let g = duel(), source = put(g,id), attacker = put(g,RE); attacker.sick = false;
  const frog = put(g,FR,1); A.ok(use(g,frog)); A.ok(g.declareAttackers(0,[attacker.uid]));
  if(g.s.phase==='combat' && g.s.step==='block') A.ok(g.declareBlockers(1,{}));
  if(g.s.phase==='combat') A.ok(g.combatDamage());
  A.notEqual(g.s.zombieCombatTurn,g.s.turn);
  g = duel(); source = put(g,id); attacker = put(g,RE); attacker.sick = false;
  const [card] = zone(g,'grave',[E]); const before = g.P(0).lib.length;
  A.ok(g.declareAttackers(0,[attacker.uid]));
  if(g.s.phase==='combat' && g.s.step==='block') A.ok(g.declareBlockers(1,{}));
  if(g.s.phase==='combat') A.ok(g.combatDamage());
  A.equal(g.s.zombieCombatTurn,g.s.turn);
  A.equal(g.P(0).lib.length,before-3); pick(g,card.uid); A.ok(g.P(0).hand.includes(card));
  A.equal(C[source.id].afflict,3);
});
check(AN, id => {
  const g = duel(), elf = put(g,E), anger = put(g,id);
  zone(g,'grave',[id]); put(g,R);
  A.ok(g.kw(anger,'haste') && !g.kw(elf,'haste'));
  put(g,M); A.ok(g.kw(elf,'haste'));
});
check(EW, id => {
  const g = duel(); const [landCard] = zone(g,'grave',[F,AN]);
  put(g,id); g.flush(); pick(g,landCard.uid); A.ok(g.P(0).hand.includes(landCard));
});
check(WI, id => {
  const g = duel(), w = put(g,id);
  A.equal(g.payment(0,{g:1,c:[]}),null);
  A.deepEqual(g.floatLandColors(0,w.uid),[]);
  A.ok(use(g,w)); A.ok(!g.find(w.uid) && g.s.avLastSac?.uid===w.uid);
  pick(g,S);
  A.ok(g.lands(0).some(c=> C[c.id].basic && c.tapped));
  const other = duel(), w2 = put(other,id);
  A.ok(use(other,w2)); pick(other,null);
  A.ok(!other.lands(0).length && other.P(0).grave.some(c => c.uid === w2.uid));
});
check(GP, id => {
  const g = duel(); const [spell] = zone(g,'hand',[id]); const [old] = zone(g,'grave',[E]);
  const [top] = zone(g,'lib',[AN]); g.P(0).lib = [top,...g.P(0).lib.filter(c => c !== top)];
  land(g,[F,F]); A.ok(g.play(0,spell.uid));
  A.ok(g.s.pending.choices.some(x => x.value===old.uid)); pick(g,top.uid);
  A.ok(g.P(0).hand.includes(top)); A.equal(g.P(0).grave.length,4);
});
check(SE, id => {
  const g = duel(), elder = put(g,id); elder.tapped = true;
  A.ok(use(g,elder)); A.ok(!g.find(elder.uid) && g.P(0).grave.some(c => c.uid===elder.uid));
  A.equal(g.s.avLastSac?.uid,elder.uid);
  pick(g,S);
  A.ok(g.lands(0).some(c => C[c.id].basic && c.tapped));
});
check(BR, id => {
  const g = duel(), elf = put(g,E); const [b] = zone(g,'grave',[id]);
  put(g,V); A.ok(!g.kw(elf,'trample'));
  put(g,F); A.ok(g.kw(elf,'trample')); g.P(0).grave.splice(g.P(0).grave.indexOf(b),1);
  A.ok(!g.kw(elf,'trample'));
});
check(SA, id => {
  for (const take of [true,false]) {
    const g = duel(), top = g.P(0).lib.slice(0,4);
    put(g,id); g.flush(); pick(g,take ? top[0].uid : null);
    A.equal(g.P(0).hand.length,+take); A.equal(g.P(0).grave.length,take ? 3 : 4);
  }
});
check(GS, id => {
  const g = duel(); const [z] = zone(g,'grave',[E,F]); const c = put(g,id); g.flush();
  A.deepEqual(C[id].types,['Cambiaformas']);
  A.ok(g.hasType(c,'Zombi') && g.cardHasType(0,C[id],'Esqueleto') && g.cardHasType(0,C[id],'Trasgo'));
  A.ok(!g.s.pending.choices.some(x=> x.id===F)); pick(g,z.uid); A.ok(g.P(0).hand.includes(z));
});
check(FR, id => {
  const g = duel(), frog = put(g,id), other = put(g,GR,1);
  A.ok(use(g,frog)); A.ok(!g.find(frog.uid));
  A.equal(g.s.avLastSac?.uid,frog.uid);
  A.equal(g.damageToPlayer(0,4,1,other,true),0);
  A.equal(g.damageToPlayer(1,4,0,other,true),0);
  A.equal(g.damageToPlayer(0,2,1,other,false),2);
  g.s.turn++; A.equal(g.damageToPlayer(0,3,1,other,true),3);
});

A.equal(cases.size,25);
let failures = 0;
for (const [id, fn] of cases) {
  try { fn(id); }
  catch (err) { failures++; console.error(id + ': ' + err.stack); }
}
for (const id of [IND,HEX,R,V,LOSS]) delete C[id];
if (failures) process.exitCode = 1;
console.log('Revisión v0.2.55 · ' + (25 - failures) + '/25 cartas superaron sus escenarios');
