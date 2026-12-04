/* Auditoría individual v0.2.90 — 18 cartas restantes: C3 · Iron Man (13 + reverso) y C4 · Da Vinci (5). */
const assert = require('node:assert/strict');
const loaderPath = process.env.MR_AUDIT_LOADER || './load.cjs';
const MR = require(loaderPath);
const { CARDS, Duel, PACKS } = MR;

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.deepEqual(MR.validate(), [], 'El catálogo debe validar sin errores');
}

const SWAMP = 'mtg_swamp';
const ISLAND = 'mtg_island';
const MOUNTAIN = 'mtg_mountain';
const FOREST = 'mtg_forest';
const BEAR = 'b2_verde_06';
const SOL_RING = 'c24_049';
const BOLT = 'mox41_c11_lightning_bolt';
const EQUIP = 'c24_063';

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(SWAMP)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(ISLAND)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 90,
    players: [
      { name: 'IronMan', deck: deck0, life: opts.life0 || 20 },
      { name: 'Rival', deck: deck1, life: opts.life1 || 20, ai: !!opts.ai1 }
    ]
  });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  g.P(0).hand = [];
  g.P(1).hand = [];
  if (!opts.keepTurn1) g.s.turn = opts.turn || 2;
  return g;
}

function addLands(g, pl, id, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(g.enter(pl, g.mk(id), {}));
  g.flush();
  return out;
}

function enter(g, pl, id, opt) {
  const c = g.enter(pl, g.mk(id), opt || {});
  g.flush();
  return c;
}

function giveHand(g, pl, id) {
  const c = g.mk(id);
  g.P(pl).hand.push(c);
  return c;
}

function roundTrip(g) {
  return Duel.restore(JSON.parse(JSON.stringify(g.s)));
}

function chooseByValue(g, val) {
  assert(g.s.pending && g.s.pending.choices, 'Debe existir decisión pendiente');
  const ix = g.s.pending.choices.findIndex(
    ch => !ch.disabled && (ch.value === val || JSON.stringify(ch.value) === JSON.stringify(val))
  );
  assert(ix >= 0, `No se encontró elección ${JSON.stringify(val)} en ${JSON.stringify(g.s.pending.choices.map(c => c.value))}`);
  assert.equal(g.choose(ix), true);
  return g;
}

const results = [];
const failed = [];
function testCard(id, label, fn) {
  try {
    fn();
    results.push({ id, label });
    console.log(`PASS 090 [${results.length}/18]: ${id} - ${label}`);
  } catch (err) {
    failed.push({ id, label, err });
    console.error(`FAIL 090: ${id} - ${label}: ${err && err.stack ? err.stack : err}`);
    if (require.main === module && !process.env.MR_AUDIT_CONTINUE) throw err;
  }
}

/* ── C3 · Iron Man (13 cartas) ── */

/* 1. c89_baleful_strix */
testCard('c89_baleful_strix', 'Baleful Strix: criatura artefacto, vuela, toque mortal y ETB roba 1 carta', () => {
  const g = makeDuel();
  const bs = enter(g, 0, 'c89_baleful_strix');
  assert.equal(g.permanentType(bs, 'artifact'), true);
  assert.equal(g.kw(bs, 'flying'), true);
  assert.equal(g.kw(bs, 'deathtouch'), true);
  assert.equal(g.P(0).hand.length, 1, 'ETB roba 1 carta');
});

/* 2. c89_thran_dynamo */
testCard('c89_thran_dynamo', 'Thran Dynamo: artefacto que genera {C}{C}{C} al girarse', () => {
  const g = makeDuel();
  const td = enter(g, 0, 'c89_thran_dynamo');
  const bear = giveHand(g, 0, 'c89_meteor_golem'); // coste 7 -> 4 tierras + 3 de Thran Dynamo
  addLands(g, 0, MOUNTAIN, 4);
  assert.equal(g.playable(0, bear.uid), true);
  assert.equal(g.play(0, bear.uid, []), true);
  assert.equal(td.tapped, true);
});

/* 3. c89_meteor_golem */
testCard('c89_meteor_golem', 'Meteor Golem: lanzable incluso sin objetivos y ETB destruye permanente no tierra rival', () => {
  const gEmpty = makeDuel();
  addLands(gEmpty, 0, MOUNTAIN, 7);
  const mgEmpty = giveHand(gEmpty, 0, 'c89_meteor_golem');
  assert.equal(gEmpty.playable(0, mgEmpty.uid), true, 'Lanzable sin permanentes rivales en mesa');
  assert.equal(gEmpty.play(0, mgEmpty.uid, []), true);

  const g = makeDuel();
  const oppSol = enter(g, 1, SOL_RING);
  const mg = enter(g, 0, 'c89_meteor_golem');
  assert.ok(mg);
  if (g.s.pending) chooseByValue(g, oppSol.uid);
  assert.equal(g.P(1).field.some(x => x.uid === oppSol.uid), false, 'Permanente rival destruido');
});

/* 4. c89_noxious_gearhulk */
testCard('c89_noxious_gearhulk', 'Noxious Gearhulk: amenaza y ETB opcional destruye otra criatura y gana vidas iguales a su resistencia', () => {
  const g = makeDuel();
  const oppCr = enter(g, 1, 'c89_craterclaw_colossus'); // 5/5
  const ng = enter(g, 0, 'c89_noxious_gearhulk');
  assert.equal(g.kw(ng, 'menace'), true);
  assert(g.s.pending, 'Debe preguntar qué otra criatura destruir');
  const g2 = roundTrip(g);
  chooseByValue(g2, oppCr.uid);
  assert.equal(g2.creatures(1).length, 0, 'La criatura rival muere');
  assert.equal(g2.P(0).life, 25, 'Gana 5 vidas por su resistencia');
});

/* 5. c89_chronomancer */
testCard('c89_chronomancer', 'Chronomancer: vuela, {1}/{T} sacrificar otro artefacto roba 1 y Desenterrar {2}{B} funcional', () => {
  const g = makeDuel();
  addLands(g, 0, SWAMP, 1);
  const chr = enter(g, 0, 'c89_chronomancer');
  chr.sick = false;
  assert.equal(g.kw(chr, 'flying'), true);
  const sr = enter(g, 0, SOL_RING);
  assert.equal(g.abilityOK(chr, g.abilities(chr)[0], 0), true);
  assert.equal(g.useAbility(0, chr, 0), true);
  chooseByValue(g, sr.uid);
  assert.equal(g.P(0).hand.length, 1, 'Roba 1 carta tras sacrificar otro artefacto');

  // Desenterrar {2}{B}: vuelve con prisa y exilia si intenta volver a la mano (bounce)
  g.die([chr]); g.flush();
  assert.equal(g.P(0).grave.some(x => x.uid === chr.uid), true);
  addLands(g, 0, SWAMP, 3);
  assert.equal(g.b2UseGrave(0, chr.uid, 0), true, 'Desenterrar {2}{B} desde el cementerio');
  g.flush();
  const reentered = g.find(chr.uid);
  assert(reentered, 'Desenterrar devuelve Chronomancer al campo');
  assert.equal(g.kw(reentered, 'haste'), true, 'Gana prisa');
  g.bounce(reentered); g.flush();
  assert.equal(g.P(0).exile.some(x => x.uid === reentered.uid), true, 'Bounce reemplaza por exilio al tener Desenterrar');
});

/* 6. c89_marionette_apprentice */
testCard('c89_marionette_apprentice', 'Marionette Apprentice: Fabricar 1 (Servo 1/1 o +1/+1) y rival pierde 1 vida al morir otra criatura o artefacto propio', () => {
  const g = makeDuel();
  const ma = enter(g, 0, 'c89_marionette_apprentice');
  assert(g.s.pending, 'Debe preguntar Fabricar 1');
  chooseByValue(g, 'token');
  const servo = g.P(0).field.find(x => x.id === 'token_servo_11');
  assert(servo, 'Crea ficha artefacto criatura Servo 1/1');
  g.die([servo]); g.flush();
  assert.equal(g.P(1).life, 19, 'Rival pierde 1 vida al morir el Servo');
  assert.equal(g.find(ma.uid).counters, 0);
});

/* 7. c89_golbez_crystal_collector */
testCard('c89_golbez_crystal_collector', 'Golbez: escrutar 1 al entrar artefacto y paso final con 8+ artefactos devuelve criatura y daña rival', () => {
  const g = makeDuel({ deck0: [BOLT, BEAR] });
  g.P(0).lib.unshift(g.mk(BOLT));
  enter(g, 0, 'c89_golbez_crystal_collector');
  enter(g, 0, SOL_RING);
  assert(g.s.pending && g.s.pending.action.kind === 'l90_surveil', 'Artefacto propio dispara Escrutar 1');
  chooseByValue(g, 'grave');
  assert.equal(g.P(0).grave.some(x => x.id === BOLT), true);

  for (let i = 0; i < 7; i++) {
    enter(g, 0, SOL_RING);
    if (g.s.pending && g.s.pending.action.kind === 'l90_surveil') chooseByValue(g, 'top');
  }
  const big = g.mk('c89_craterclaw_colossus'); // 5 fuerza
  g.P(0).grave.push(big);
  g.endTurn(0);
  if (g.s.pending) chooseByValue(g, big.uid);
  assert.equal(g.P(0).hand.some(x => x.uid === big.uid), true, 'Devuelve criatura del cementerio a la mano');
  assert.equal(g.P(1).life, 15, 'Con 8+ artefactos el rival pierde vidas iguales a su fuerza (5)');
});

/* 8. c89_umbral_collar_zealot */
testCard('c89_umbral_collar_zealot', 'Umbral Collar Zealot: sacrificar otra criatura o artefacto para escrutar 1', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk(BOLT));
  const uc = enter(g, 0, 'c89_umbral_collar_zealot');
  const sr = enter(g, 0, SOL_RING);
  assert.equal(g.abilityOK(uc, g.abilities(uc)[0], 0), true);
  assert.equal(g.useAbility(0, uc, 0), true);
  chooseByValue(g, sr.uid);
  assert(g.s.pending && g.s.pending.action.kind === 'l90_surveil');
  chooseByValue(g, 'grave');
  assert.equal(g.P(0).grave.some(x => x.id === BOLT), true);
  assert.equal(g.P(0).grave.some(x => x.uid === sr.uid), true);
});

/* 9. c89_obsessive_pursuit */
testCard('c89_obsessive_pursuit', 'Obsessive Pursuit: ETB y mantenimiento -1 vida + Pista, y al atacar pone X contadores +1/+1 y vínculo vital si X>=3', () => {
  const g = makeDuel();
  enter(g, 0, 'c89_obsessive_pursuit');
  assert.equal(g.P(0).life, 19, 'ETB pierde 1 vida');
  const clue = g.P(0).field.find(x => x.id === 'bt_clue');
  assert(clue, 'ETB crea ficha Pista');
  const s1 = enter(g, 0, SOL_RING);
  const s2 = enter(g, 0, SOL_RING);
  g.sacrifice([clue, s1, s2]);
  const bear = enter(g, 0, BEAR);
  bear.sick = false;
  assert.equal(g.declareAttackers(0, [bear.uid]), true);
  assert(g.s.pending && g.s.pending.action.kind === 'l90_obsessive_atk');
  chooseByValue(g, bear.uid);
  assert.equal(bear.counters, 3, '3 sacrificados este turno -> 3 contadores +1/+1');
  assert.equal(g.kw(bear, 'lifelink'), true, 'Con X >= 3 gana vínculo vital');
});

/* 10. c89_phoenix_fleet_airship */
testCard('c89_phoenix_fleet_airship', 'Phoenix Fleet Airship: Tripular 1, copia al final si sacrificaste y con 8+ copias es criatura 4/4 voladora', () => {
  const g = makeDuel();
  const ship = enter(g, 0, 'c89_phoenix_fleet_airship');
  assert.equal(g.isCreature(ship), false, 'Vehículo no es criatura sin tripular ni 8 copias');
  const sr = enter(g, 0, SOL_RING);
  g.sacrifice([sr]);
  g.endTurn(0); g.flush();
  assert.equal(g.P(0).field.filter(x => x.id === 'c89_phoenix_fleet_airship').length, 2, 'Crea copia al paso final tras sacrificar');
  for (let i = 0; i < 6; i++) enter(g, 0, 'c89_phoenix_fleet_airship');
  assert.equal(g.isCreature(ship), true, 'Con 8 Phoenix Fleet Airship se anima automáticamente');
  assert.equal(g.kw(ship, 'flying'), true);
  assert.equal(g.stats(ship).p, 4);
  assert.equal(g.stats(ship).t, 4);
});

/* 11. c89_tony_stark (+ c89_tony_stark__b) */
testCard('c89_tony_stark', 'Tony Stark // The Invincible Iron Man: mira top 4 ({1},{T}), transforma por {4}{U}{R} y en combate pone artefacto/Equipo anexado', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk(BEAR), g.mk(SOL_RING), g.mk(MOUNTAIN), g.mk(ISLAND));
  const ts = enter(g, 0, 'c89_tony_stark');
  assert.equal(g.kw(ts, 'flying'), false, 'Cara frontal según Oracle no vuela ni tiene prisa');
  ts.sick = false;
  addLands(g, 0, ISLAND, 1);
  assert.equal(g.useAbility(0, ts, 0), true);
  chooseByValue(g, g.s.pending.choices.find(c => c.id === SOL_RING).value);
  assert.equal(g.P(0).hand.some(x => x.id === SOL_RING), true, 'Puso Sol Ring de top 4 en mano');

  // Transformar por {4}{U}{R}
  ts.tapped = false;
  addLands(g, 0, ISLAND, 5);
  addLands(g, 0, MOUNTAIN, 1);
  const trCost = g.abilityCost(ts, g.abilities(ts)[1]);
  assert.equal(trCost.g, 4, 'Transformar cuesta {4}{U}{R}');
  assert.equal(g.useAbility(0, ts, 1), true);
  assert.equal(ts.id, 'c89_tony_stark__b', 'Se transforma en The Invincible Iron Man');
  assert.equal(g.kw(ts, 'flying'), true);
  assert.equal(g.kw(ts, 'haste'), true);
  assert.equal(g.stats(ts).p, 5);

  const equip = giveHand(g, 0, EQUIP);
  assert.equal(g.beginCombat(0), true);
  assert(g.s.pending && g.s.pending.action.kind === 'l90_ironman_combat');
  const g2 = roundTrip(g);
  chooseByValue(g2, equip.uid);
  const entEq = g2.P(0).field.find(x => x.uid === equip.uid);
  assert(entEq, 'Equipo puesto en campo desde la mano');
  assert.equal(entEq.attached && entEq.attached.uid, ts.uid, 'Equipo anexado automáticamente a Iron Man');
});

/* 12. c89_scientist_supreme_of_a_i_m */
testCard('c89_scientist_supreme_of_a_i_m', 'Scientist Supreme of A.I.M.: 1/turno en tu turno paga 2 vidas y copia habilidad de artefacto propio', () => {
  const g = makeDuel();
  enter(g, 0, 'c89_scientist_supreme_of_a_i_m');
  enter(g, 0, 'c89_baleful_strix'); // dispara ETB draw 1 desde artefacto propio en turno 0
  assert(g.s.pending && g.s.pending.action.kind === 'l90_aim_copy', 'Debe ofrecer pagar 2 vidas para copiar habilidad de artefacto');
  chooseByValue(g, true);
  assert.equal(g.P(0).life, 18, 'Pagó 2 vidas');
  assert.equal(g.P(0).hand.length, 2, 'Robó 2 cartas (original + copia A.I.M.)');
});

/* 13. c89_szarekh_the_silent_king */
testCard('c89_szarekh_the_silent_king', 'Szarekh, the Silent King: vuela y al atacar muele 3 permitiendo llevar criatura artefacto o Vehículo a mano', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk(BOLT), g.mk('c89_baleful_strix'), g.mk(MOUNTAIN));
  const sz = enter(g, 0, 'c89_szarekh_the_silent_king');
  assert.equal(g.kw(sz, 'flying'), true);
  sz.sick = false;
  assert.equal(g.declareAttackers(0, [sz.uid]), true);
  assert(g.s.pending && g.s.pending.action.kind === 'l90_szarekh');
  chooseByValue(g, g.s.pending.choices.find(c => c.id === 'c89_baleful_strix').value);
  assert.equal(g.P(0).hand.some(x => x.id === 'c89_baleful_strix'), true);
});

/* ── C4 · Da Vinci (5 cartas) ── */

/* 14. c89_brudiclad_telchor_engineer */
testCard('c89_brudiclad_telchor_engineer', 'Brudiclad: fichas criatura ganan prisa; en combate crea Myr 2/1 y convierte otras fichas en copia de la elegida', () => {
  const g = makeDuel();
  enter(g, 0, 'c89_brudiclad_telchor_engineer');
  const goblin = g.createTokens(0, 'ct_goblin', 1)[0];
  g.flush();
  assert.equal(g.kw(goblin, 'haste'), true, 'Fichas criatura ganan prisa');
  assert.equal(g.beginCombat(0), true);
  assert(g.s.pending && g.s.pending.action.kind === 'l90_brudiclad');
  const myr = g.creatures(0).find(c => c.id === 'token_phyrexian_myr_21_u');
  assert(myr, 'Creó ficha Phyrexian Myr azul 2/1');
  chooseByValue(g, myr.uid);
  assert.equal(g.creatures(0).filter(c => c.id === 'token_phyrexian_myr_21_u').length, 2, 'El Trasgo ficha pasó a ser Myr 2/1');
});

/* 15. c89_idol_of_oblivion */
testCard('c89_idol_of_oblivion', 'Idol of Oblivion: {T} roba solo si creaste ficha este turno y {8},{T},Sacrificar crea Eldrazi 10/10', () => {
  const g = makeDuel();
  const idol = enter(g, 0, 'c89_idol_of_oblivion');
  assert.equal(g.abilityOK(idol, g.abilities(idol)[0], 0), false, 'Sin ficha creada este turno no puede activar robo');
  g.createTokens(0, 'ct_treasure', 1);
  assert.equal(g.abilityOK(idol, g.abilities(idol)[0], 0), true);
  assert.equal(g.useAbility(0, idol, 0), true);
  assert.equal(g.P(0).hand.length, 1);

  idol.tapped = false;
  addLands(g, 0, MOUNTAIN, 8);
  assert.equal(g.useAbility(0, idol, 1), true);
  assert.equal(g.P(0).field.some(x => x.uid === idol.uid), false, 'Idol sacrificado');
  const eldrazi = g.creatures(0).find(x => x.id === 'token_eldrazi_1010');
  assert(eldrazi && g.stats(eldrazi).p === 10 && g.stats(eldrazi).t === 10, 'Crea Eldrazi 10/10');
});

/* 16. c89_kuldotha_rebirth */
testCard('c89_kuldotha_rebirth', 'Kuldotha Rebirth: exige sacrificar artefacto como coste adicional y crea 3 Trasgos 1/1 rojos', () => {
  const gNoArt = makeDuel();
  addLands(gNoArt, 0, MOUNTAIN, 1);
  const krNo = giveHand(gNoArt, 0, 'c89_kuldotha_rebirth');
  assert.equal(gNoArt.playable(0, krNo.uid), false, 'No jugable sin artefacto para sacrificar');

  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 1);
  const sr = enter(g, 0, SOL_RING);
  const kr = giveHand(g, 0, 'c89_kuldotha_rebirth');
  assert.equal(g.playable(0, kr.uid), true);
  assert.equal(g.play(0, kr.uid, []), true);
  chooseByValue(g, sr.uid);
  assert.equal(g.P(0).field.some(x => x.uid === sr.uid), false, 'Artefacto sacrificado');
  assert.equal(g.creatures(0).filter(x => x.id === 'ct_goblin').length, 3, 'Crea 3 Trasgos 1/1');
});

/* 17. c89_gleeful_demolition */
testCard('c89_gleeful_demolition', 'Gleeful Demolition: destruye artefacto objetivo y si lo controlabas crea 3 Trasgos pirexianos 1/1', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 2);
  const ownSr = enter(g, 0, SOL_RING);
  const oppSr = enter(g, 1, SOL_RING);
  const gd1 = giveHand(g, 0, 'c89_gleeful_demolition');
  const gd2 = giveHand(g, 0, 'c89_gleeful_demolition');
  assert.equal(g.play(0, gd1.uid, [ownSr.uid]), true);
  assert.equal(g.creatures(0).filter(x => x.id === 'token_phyrexian_goblin_11_r').length, 3, 'Al destruir propio crea 3 Phyrexian Goblins');
  assert.equal(g.play(0, gd2.uid, [oppSr.uid]), true);
  assert.equal(g.P(1).field.some(x => x.uid === oppSr.uid), false, 'Destruye artefacto rival');
  assert.equal(g.creatures(0).filter(x => x.id === 'token_phyrexian_goblin_11_r').length, 3, 'No crea fichas adicionales al destruir rival');
});

/* 18. c89_molten_gatekeeper */
testCard('c89_molten_gatekeeper', 'Molten Gatekeeper: otra criatura propia al entrar hace 1 daño a cada oponente y Desenterrar {R}', () => {
  const g = makeDuel();
  const mg = enter(g, 0, 'c89_molten_gatekeeper');
  enter(g, 0, BEAR);
  assert.equal(g.P(1).life, 19, 'Otra criatura entrando hace 1 daño al rival');

  g.die([mg]); g.flush();
  addLands(g, 0, MOUNTAIN, 1);
  assert.equal(g.b2UseGrave(0, mg.uid, 0), true, 'Desenterrar {R} desde el cementerio');
  g.flush();
  const back = g.find(mg.uid);
  assert(back && g.kw(back, 'haste'), 'Vuelve con prisa vía Desenterrar {R}');
  g.endTurn(0); g.flush();
  assert.equal(g.P(0).exile.some(x => x.uid === back.uid), true, 'Se exilia al comienzo del próximo paso final');
});

assert.equal(failed.length, 0, 'Todas las 18 cartas de C3 y C4 deben pasar sus escenarios');
console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length }));
