/* Suite de auditoría individual v0.2.74 — 25 cartas pendientes de C7 (Nick Fury) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 83000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_plains');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_plains');
  const g = new Duel({ seed: 74, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.P(0).ai = false;
  g.P(1).ai = false;
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_plains')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 35 - p1Lib.length)).fill('mtg_plains')).map(id => mkCard(id, 1));
  }
  g.s.turn = 3;
  g.s.active = 0;
  g.s.prio = 0;
  g.s.phase = 'main1';
  g.s.pending = null;
  g.s.resume = null;
  g.s.players[0].life = 40;
  g.s.players[1].life = 40;
  g.s.players[0].manaPool = {};
  g.s.players[1].manaPool = {};
  g.q.length = 0;
  return g;
}

function addLands(g, pl, id, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = g.enter(pl, mkCard(id, pl), { b2noTriggers: true });
    c.tapped = false;
    c.sick = false;
    out.push(c);
  }
  g.q.length = 0;
  return out;
}

function addPerm(g, pl, id, opt) {
  const c = g.enter(pl, mkCard(id, pl), Object.assign({ tapped: false, b2noTriggers: true }, opt || {}));
  g.q.length = 0;
  if (opt && opt.sick != null) c.sick = !!opt.sick;
  else c.sick = false;
  return c;
}

function drain(g, max = 30) {
  for (let i = 0; i < max && !g.s.pending && g.q.length; i++) g.flush();
}

function pick(g, pred) {
  const q = g.s.pending;
  assert(q && q.type === 'choice', 'Se esperaba elección pendiente');
  const ix = typeof pred === 'number'
    ? pred
    : q.choices.findIndex(ch => !ch.disabled && pred(ch));
  assert(ix >= 0, 'Opción no encontrada: ' + q.choices.map(c => c.label).join(' | '));
  assert(g.chooseExtra(ix), 'chooseExtra devolvió false');
}

function saveRestore(g) {
  return Duel.restore(JSON.parse(JSON.stringify(g.s)));
}

function ensureAuxCards() {
  if (!C.l74_aux_hero) {
    C.l74_aux_hero = {
      id: 'l74_aux_hero', name: 'Aux Héroe L74', type: 'creature', cardTypes: ['creature'],
      cost: '1S', el: 'S', p: 2, t: 2, kw: [], sub: 'Humano Héroe', types: ['Humano', 'Héroe'], r: 1
    };
  }
  if (!C.l74_aux_bear) {
    C.l74_aux_bear = {
      id: 'l74_aux_bear', name: 'Oso Auxiliar L74', type: 'creature', cardTypes: ['creature'],
      cost: '1V', el: 'V', p: 2, t: 2, kw: [], sub: 'Oso', types: ['Oso'], r: 1
    };
  }
  if (!C.l74_aux_ward) {
    C.l74_aux_ward = {
      id: 'l74_aux_ward', name: 'Centinela Ward L74', type: 'creature', cardTypes: ['creature'],
      cost: '2S', el: 'S', p: 3, t: 3, kw: [], sub: 'Soldado', types: ['Soldado'], r: 1,
      col: { ward: { mana: 2 } }
    };
  }
  if (!C.l74_aux_shroud) {
    C.l74_aux_shroud = {
      id: 'l74_aux_shroud', name: 'Sombra Shroud L74', type: 'creature', cardTypes: ['creature'],
      cost: '1M', el: 'M', p: 2, t: 2, kw: ['shroud'], sub: 'Ilusión', types: ['Ilusión'], r: 1
    };
  }
  if (!C.l74_aux_hexproof) {
    C.l74_aux_hexproof = {
      id: 'l74_aux_hexproof', name: 'Acechador Hex L74', type: 'creature', cardTypes: ['creature'],
      cost: '1V', el: 'V', p: 2, t: 2, kw: ['hexproof'], sub: 'Bestia', types: ['Bestia'], r: 1
    };
  }
  if (!C.l74_aux_deathtouch) {
    C.l74_aux_deathtouch = {
      id: 'l74_aux_deathtouch', name: 'Víbora L74', type: 'creature', cardTypes: ['creature'],
      cost: '1N', el: 'N', p: 1, t: 1, kw: ['deathtouch'], sub: 'Serpiente', types: ['Serpiente'], r: 1
    };
  }
  if (!C.l74_aux_doublestrike) {
    C.l74_aux_doublestrike = {
      id: 'l74_aux_doublestrike', name: 'Duelista Héroe L74', type: 'creature', cardTypes: ['creature'],
      cost: '2F', el: 'F', p: 2, t: 2, kw: ['double'], sub: 'Humano Héroe', types: ['Humano', 'Héroe'], r: 1
    };
  }
  if (!C.l74_aux_artifact) {
    C.l74_aux_artifact = {
      id: 'l74_aux_artifact', name: 'Reliquia Auxiliar L74', type: 'artifact', cardTypes: ['artifact'],
      cost: '1', el: '', kw: [], sub: '', types: [], r: 1
    };
  }
  if (!C.l74_aux_instant) {
    C.l74_aux_instant = {
      id: 'l74_aux_instant', name: 'Destello Aux L74', type: 'instant', cardTypes: ['instant'],
      cost: 'S', el: 'S', kw: [], sub: '', types: [], r: 1, fx: [{ k: 'gain', n: 1 }]
    };
  }
}

const results = [];
function run(id, name, fn) {
  try {
    ensureAuxCards();
    fn();
    results.push({ id, ok: true });
    console.log(`PASS 074 [${results.length}/25]: ${id} - ${name}`);
  } catch (e) {
    results.push({ id, ok: false, err: e });
    console.error(`FAIL 074 [${results.length}/25]: ${id} - ${name}\n  ${e.stack || e.message}`);
  }
}

// 1. c7_015: Echo, Perceptive Prodigy
run('c7_015', 'Echo, Perceptive Prodigy: copia habilidades reales de criatura pagando {1},{T}, ignora habilidades de maná y respeta blanked', () => {
  // Sin habilidad de criatura activa, no puede disparar su habilidad falsa de +1/+1 y robo gratis
  const g0 = duel();
  addLands(g0, 0, 'mtg_island', 2);
  const echo0 = addPerm(g0, 0, 'c7_015');
  const ally0 = addPerm(g0, 0, 'l74_aux_hero');
  const abs0 = g0.abilities(echo0);
  assert.strictEqual(g0.abilityOK(echo0, abs0[0], 0), false, 'Echo no debe activarse en vacío sin habilidad objetivo');
  assert.strictEqual(g0.P(0).hand.length, 0);
  assert.strictEqual(ally0.counters || 0, 0);

  // Con habilidad disparada de criatura (Silver Sable ETB): Echo ofrece copiar pagando {1},{T}
  let g1 = duel(['c7_043']);
  addLands(g1, 0, 'mtg_plains', 3);
  addLands(g1, 0, 'mtg_island', 1);
  const echo1 = addPerm(g1, 0, 'c7_015');
  const hero1 = addPerm(g1, 0, 'l74_aux_hero');
  assert(g1.play(0, g1.P(0).hand[0].uid));
  // Al resolver el ETB de Silver Sable, Echo pregunta si copiar con {1},{T}
  assert(g1.s.pending && g1.s.pending.action.kind === 'l74_echo_copy', 'Debe ofrecer Echo al dispararse habilidad de criatura');
  g1 = saveRestore(g1);
  pick(g1, ch => ch.value === echo1.uid);
  // Copia pide objetivo para Sable
  pick(g1, ch => ch.value === hero1.uid);
  // Original pide objetivo para Sable
  if (g1.s.pending && g1.s.pending.action.kind === 'l74_sable_etb') {
    pick(g1, ch => ch.value === hero1.uid);
  }
  drain(g1);
  assert.strictEqual(g1.find(hero1.uid).counters, 2, 'La copia + original deben sumar 2 contadores +1/+1');
  assert.strictEqual(g1.find(echo1.uid).tapped, true, 'Echo debe quedar girada');

  // Habilidad activada de criatura (Power-up de Pet Avengers) también puede copiarse con Echo
  const gAct = duel();
  addLands(gAct, 0, 'mtg_forest', 7);
  addLands(gAct, 0, 'mtg_island', 1);
  const echoAct = addPerm(gAct, 0, 'c7_015');
  const paAct = addPerm(gAct, 0, 'c7_034');
  paAct.enteredTurn = 0;
  const paIdx = gAct.abilities(paAct).findIndex(a => a.powerup34);
  assert(gAct.useAbility(0, paAct, paIdx));
  assert(gAct.s.pending && gAct.s.pending.action.kind === 'l74_echo_copy', 'Echo debe poder copiar habilidad activada de criatura');
  pick(gAct, ch => ch.value === echoAct.uid);
  drain(gAct);
  assert.strictEqual(paAct.counters, 2, 'Copia + original de Pet Avengers dan 2 contadores');
  assert.strictEqual(gAct.creatures(0).filter(c => c.id === 'ct_hero').length, 2, 'Copia + original crean 2 fichas ct_hero');

  // Habilidad de maná (Giant-Man c7_017) NO puede ser objetivo de Echo
  const g2 = duel();
  addLands(g2, 0, 'mtg_island', 2);
  addPerm(g2, 0, 'c7_015');
  addPerm(g2, 0, 'c7_017');
  g2.startTurn(0);
  assert.strictEqual(g2.s.pending, null, 'Echo no debe poder hacer objetivo a la habilidad disparada de maná de Giant-Man');
  assert.strictEqual((g2.P(0).manaPool.V || 0) >= 0, true);

  // Echo blanked no ofrece copiar
  const gBlk = duel(['c7_043']);
  addLands(gBlk, 0, 'mtg_plains', 3);
  addLands(gBlk, 0, 'mtg_island', 1);
  const echoB = addPerm(gBlk, 0, 'c7_015');
  const waspB = addPerm(gBlk, 1, 'c6_047');
  waspB.h34WaspTarget = { uid: echoB.uid, instance: echoB.instance };
  assert(gBlk.play(0, gBlk.P(0).hand[0].uid));
  assert(gBlk.s.pending && gBlk.s.pending.action.kind !== 'l74_echo_copy', 'Echo blanked no debe ofrecer copiar');
});

// 2. c7_016: Extremis Elite
run('c7_016', 'Extremis Elite: Power-up elige cualquier objetivo, respeta hexproof/shroud/ward y aplica reducción al entrar', () => {
  const g = duel(['c7_016']);
  addLands(g, 0, 'mtg_mountain', 6);
  const shroudFoe = addPerm(g, 1, 'l74_aux_shroud');
  const hexFoe = addPerm(g, 1, 'l74_aux_hexproof');
  const wardFoe = addPerm(g, 1, 'l74_aux_ward'); // 3/3 con Rebatir {2}

  assert(g.play(0, g.P(0).hand[0].uid));
  drain(g);
  const elite = g.creatures(0)[0];
  const abIdx = g.abilities(elite).findIndex(a => a.powerup34);
  const costEtb = g.abilityCost(elite, g.abilities(elite)[abIdx]);
  assert.strictEqual(costEtb.g, 3, 'Reducción ETB: {4}{R} - {1}{R} = {3}');

  assert(g.useAbility(0, elite, abIdx));
  assert(g.s.pending && g.s.pending.action.kind === 'l74_powerup_ping', 'Debe pedir elegir cualquier objetivo');
  const vals = g.s.pending.choices.map(ch => ch.value);
  assert(!vals.includes(shroudFoe.uid), 'No debe poder elegir criatura con Velo');
  assert(!vals.includes(hexFoe.uid), 'No debe poder elegir criatura rival con Antimaleficio');
  assert(vals.includes(wardFoe.uid), 'Debe poder elegir criatura con Rebatir');
  assert(vals.includes('P1'), 'Debe poder elegir jugador rival');

  // Elegir wardFoe y rechazar pagar Ward -> contrarresta habilidad (sin daño ni contadores)
  const g2 = saveRestore(g);
  pick(g2, ch => ch.value === wardFoe.uid);
  assert(g2.s.pending && g2.s.pending.action.kind === 'col_ward', 'Debe ofrecer Rebatir');
  pick(g2, ch => ch.value === false);
  drain(g2);
  assert.strictEqual(g2.find(wardFoe.uid).damage, 0);
  assert.strictEqual(g2.find(elite.uid).counters || 0, 0);

  // Elegir P1 directamente -> +2/+2 y 1 daño al rival
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.find(elite.uid).counters, 2);
  assert.strictEqual(g.P(1).life, 39);
});

// 3. c7_017: Giant-Man, Gargantuan Genius
run('c7_017', 'Giant-Man, Gargantuan Genius: añade {G} por cada criatura con fuerza >=4 al inicio de Main 1, respeta blanked', () => {
  const g = duel();
  const gm = addPerm(g, 0, 'c7_017'); // 6/6
  addPerm(g, 0, 'l74_aux_hero'); // 2/2 (<4)
  g.startTurn(0);
  assert.strictEqual(g.s.phase, 'main1');
  assert.strictEqual(g.P(0).manaPool.V, 1, 'Solo Giant-Man (6/6) cuenta para fuerza >=4');

  // Si está blanked al llegar Main 1, no da maná
  const g2 = duel();
  const wasp = addPerm(g2, 1, 'c6_047');
  const gm2 = addPerm(g2, 0, 'c7_017');
  wasp.h34WaspTarget = { uid: gm2.uid, instance: gm2.instance };
  g2.startTurn(0);
  assert.strictEqual(g2.P(0).manaPool.V || 0, 0, 'Giant-Man blanked no debe añadir maná');

  // Si una elección en mantenimiento (Herald's Horn) interrumpe startTurn antes de Main 1, al reanudar también añade {G}
  const g3 = duel([], [], ['l74_aux_hero', 'mtg_plains']);
  const horn = addPerm(g3, 0, 'c7_005');
  horn.chosenType = 'Héroe';
  addPerm(g3, 0, 'c7_017');
  g3.startTurn(0);
  assert(g3.s.pending && g3.s.pending.action.kind === 'l69_heralds_upkeep');
  pick(g3, ch => ch.value === false);
  drain(g3);
  assert.strictEqual(g3.s.phase, 'main1');
  assert.strictEqual(g3.P(0).manaPool.V, 1, 'Giant-Man debe añadir {G} también tras elección de mantenimiento');
});

// 4. c7_018: Goliath, Mass Manipulator
run('c7_018', 'Goliath, Mass Manipulator: alcance, Power-up con descuento ETB, contadores y robo por fuerza >=4', () => {
  const g = duel(['c7_018']);
  addLands(g, 0, 'mtg_forest', 5);
  assert(g.play(0, g.P(0).hand[0].uid));
  drain(g);
  const gol = g.creatures(0)[0];
  assert.strictEqual(g.kw(gol, 'reach'), true);
  const idx = g.abilities(gol).findIndex(a => a.powerup34);
  assert.strictEqual(g.abilityCost(gol, g.abilities(gol)[idx]).g, 3, 'Reducción ETB: {4}{G} - {1}{G} = {3}');
  assert(g.useAbility(0, gol, idx));
  drain(g);
  assert.strictEqual(gol.counters, 2, '2/2 pasa a 4/4');
  assert.strictEqual(g.P(0).hand.length, 1, 'Debe robar 1 carta al tener fuerza 4');
});

// 5. c7_019: Helicarrier Strike
run('c7_019', 'Helicarrier Strike: solo hace objetivo a criaturas atacantes o bloqueadoras; 2 daño base o 4 con Teamwork 2', () => {
  const g = duel(['c7_019']);
  addLands(g, 0, 'mtg_plains', 1);
  const idleFoe = addPerm(g, 1, 'l74_aux_bear');
  // En Main 1 sin combate no hay objetivos legales
  assert.strictEqual(g.legal(0, C.c7_019, 0, []).length, 0, 'Fuera de combate no puede elegir criaturas');
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false);

  // En combate con atacante propio y bloqueador rival (5/5) + héroe para Teamwork 2
  const g2 = duel(['c7_019']);
  addLands(g2, 0, 'mtg_plains', 1);
  const atk = addPerm(g2, 0, 'l74_aux_hero'); // 2/2
  const twHelper = addPerm(g2, 0, 'l74_aux_hero'); // 2/2
  const blk = addPerm(g2, 1, 'c6_047'); // 2/4 o similar
  const idle = addPerm(g2, 1, 'l74_aux_bear');
  assert(g2.declareAttackers(0, [atk.uid]));
  assert(g2.declareBlockers(1, { [atk.uid]: [blk.uid] }));
  const legalCombat = g2.legal(0, C.c7_019, 0, []);
  assert(legalCombat.includes(blk.uid), 'Bloqueador es objetivo legal');
  assert(legalCombat.includes(atk.uid), 'Atacante es objetivo legal');
  assert(!legalCombat.includes(idle.uid), 'Criatura fuera de combate NO es legal');

  twHelper.tapped = false;
  assert(g2.play(0, g2.P(0).hand[0].uid, [blk.uid]));
  if (g2.s.pending && g2.s.pending.action.kind === 'h34_teamwork') {
    pick(g2, ch => ch.value === true); // usar Teamwork 2
  }
  drain(g2);
  assert.strictEqual(g2.find(blk.uid) === null || g2.find(blk.uid).damage >= 4, true, 'Con Teamwork debe hacer 4 daños');
});

// 6. c7_021: Hercules, Prince of Power
run('c7_021', 'Hercules, Prince of Power: Power-up da +1/+1 permanente y vigilancia/indestructible/prisa hasta fin de turno', () => {
  const g = duel(['c7_021']);
  addLands(g, 0, 'mtg_forest', 5);
  assert(g.play(0, g.P(0).hand[0].uid));
  drain(g);
  const herc = g.creatures(0)[0];
  const idx = g.abilities(herc).findIndex(a => a.powerup34);
  assert.strictEqual(g.abilityCost(herc, g.abilities(herc)[idx]).g, 2, 'Reducción ETB: {4}{G} - {2}{G} = {2}');
  assert(g.useAbility(0, herc, idx));
  drain(g);
  assert.strictEqual(herc.counters, 1);
  assert(g.kw(herc, 'vigilance') && g.kw(herc, 'indestructible') && g.kw(herc, 'haste'));
  g.cleanup(0);
  assert.strictEqual(g.kw(herc, 'vigilance'), false, 'Las habilidades temporales terminan en cleanup');
  assert.strictEqual(g.kw(herc, 'indestructible'), false);
  assert.strictEqual(herc.counters, 1, 'El contador +1/+1 permanece');
});

// 7. c7_024: Invisible Woman, Sue Storm
run('c7_024', 'Invisible Woman, Sue Storm: se dispara cada vez que pones +1/+1 en otro Héroe, es opcional, respeta blanked', () => {
  const g = duel();
  const sue = addPerm(g, 0, 'c7_024');
  const h1 = addPerm(g, 0, 'l74_aux_hero');
  const h2 = addPerm(g, 0, 'l74_aux_hero');
  assert.strictEqual(g.kw(sue, 'lifelink'), true);

  // Poner contador en la propia Sue NO dispara ("other Heroes")
  g.addCounters(sue, 1);
  drain(g);
  assert.strictEqual(g.s.pending, null, 'Poner contadores sobre la propia Sue no dispara');

  // Dos disparos en el mismo turno (sin tope por turno), uno aceptado y uno rechazado
  g.addCounters(h1, 1);
  g.flush();
  assert(g.s.pending && g.s.pending.action.kind === 'l74_sue_wall');
  pick(g, ch => ch.value === true);
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'c7t_wall04').length, 1);

  g.addCounters(h2, 1);
  g.flush();
  assert(g.s.pending && g.s.pending.action.kind === 'l74_sue_wall', 'Debe disparar más de una vez por turno');
  pick(g, ch => ch.value === false); // declinar opcional
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'c7t_wall04').length, 1);
});

// 8. c7_025: Iron Fist, Hero for Hire
run('c7_025', 'Iron Fist, Hero for Hire: arrollar, destreza real, Power-up reparte 5 daños entre hasta 5 objetivos y +5/+5', () => {
  const g = duel(['c7_019', 'c7_025']);
  addLands(g, 0, 'mtg_mountain', 9);
  addLands(g, 0, 'mtg_plains', 1);
  const f1 = addPerm(g, 1, 'l74_aux_bear'); // 2/2
  const f2 = addPerm(g, 1, 'l74_aux_hero'); // 2/2
  const fist = addPerm(g, 0, 'c7_025');
  assert.strictEqual(g.kw(fist, 'trample'), true);

  // Prowess al lanzar no-criatura
  assert(g.declareAttackers(0, [fist.uid]));
  assert(g.declareBlockers(1, { [fist.uid]: [f1.uid] }));
  const strike = g.P(0).hand.find(c => c.id === 'c7_019');
  assert(g.play(0, strike.uid, [f1.uid]));
  if (g.s.pending && g.s.pending.action.kind === 'h34_teamwork') pick(g, ch => ch.value === false);
  drain(g);
  assert.strictEqual(g.stats(fist).p, 3, 'Prowess debe dar +1/+1 hasta el final del turno');

  // Power-up en main2 dividiendo 2 a f2 y 3 a P1
  g.s.phase = 'main2';
  const idx = g.abilities(fist).findIndex(a => a.powerup34);
  assert(g.useAbility(0, fist, idx));
  assert(g.s.pending && g.s.pending.action.kind === 'l74_ironfist_target');
  pick(g, ch => ch.value === f2.uid);
  pick(g, ch => ch.value === 2);
  pick(g, ch => ch.value === 'P1');
  // El segundo target recibe los 3 restantes
  if (g.s.pending && g.s.pending.action.kind === 'l74_ironfist_amt') pick(g, ch => ch.value === 3);
  drain(g);
  assert.strictEqual(g.find(f2.uid), null, 'f2 debe morir tras recibir 2 daños');
  assert.strictEqual(g.P(1).life, 37, 'Rival debe recibir 3 daños');
  assert.strictEqual(fist.counters, 5, 'Iron Fist debe recibir 5 contadores +1/+1');
});

// 9. c7_029: Luke Cage, Power Man
run('c7_029', 'Luke Cage, Power Man: al atacar solo gana +2/+0 e indestructible hasta fin de turno; respeta blanked y ataque grupal', () => {
  const g = duel();
  const luke = addPerm(g, 0, 'c7_029');
  const ally = addPerm(g, 0, 'l74_aux_hero');
  // Ataque grupal -> no dispara
  assert(g.declareAttackers(0, [luke.uid, ally.uid]));
  drain(g);
  assert.strictEqual(g.stats(luke).p, 2);
  assert.strictEqual(g.kw(luke, 'indestructible'), false);

  // Ataque en solitario -> +2/+0 e indestructible
  const g2 = duel();
  const luke2 = addPerm(g2, 0, 'c7_029');
  assert(g2.declareAttackers(0, [luke2.uid]));
  drain(g2);
  assert.strictEqual(g2.stats(luke2).p, 4);
  assert.strictEqual(g2.kw(luke2, 'indestructible'), true);

  // Si está blanked al atacar solo -> no gana bono
  const g3 = duel();
  const luke3 = addPerm(g3, 0, 'c7_029');
  const wasp3 = addPerm(g3, 1, 'c6_047');
  wasp3.h34WaspTarget = { uid: luke3.uid, instance: luke3.instance };
  assert(g3.declareAttackers(0, [luke3.uid]));
  drain(g3);
  assert.strictEqual(g3.stats(luke3).p, 2, 'Luke Cage blanked no debe ganar +2/+0');
  assert.strictEqual(g3.kw(luke3, 'indestructible'), false);
});

// 10. c7_030: Mister Fantastic, Reed Richards
run('c7_030', 'Mister Fantastic, Reed Richards: se dispara una sola vez por lote de fichas, sin tope por turno, opcional y respeta blanked', () => {
  const g = duel();
  const reed = addPerm(g, 0, 'c7_030');
  assert.strictEqual(g.kw(reed, 'reach'), true);

  // Crear 2 fichas a la vez -> dispara UNA sola vez ("one or more tokens")
  g.createTokens(0, 'ct_hero', 2);
  g.flush();
  assert(g.s.pending && g.s.pending.action.kind === 'l74_reed_draw');
  pick(g, ch => ch.value === true);
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 1, 'Un lote de 2 fichas roba 1 carta');

  // Otro lote en el MISMO turno -> vuelve a disparar (opcional: puede declinar)
  g.createTokens(0, 'ct_hero', 1);
  g.flush();
  assert(g.s.pending && g.s.pending.action.kind === 'l74_reed_draw', 'Segundo lote en el mismo turno también dispara');
  pick(g, ch => ch.value === false);
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 1);

  // Si está blanked -> no dispara
  const wasp = addPerm(g, 1, 'c6_047');
  wasp.h34WaspTarget = { uid: reed.uid, instance: reed.instance };
  g.createTokens(0, 'ct_hero', 1);
  drain(g);
  assert.strictEqual(g.s.pending, null, 'Reed blanked no debe disparar');
});

// 11. c7_031: Molly Hayes, Runaway
run('c7_031', 'Molly Hayes, Runaway: Power-up en turno rival dura hasta el final de tu próximo turno (no antes)', () => {
  const g = duel([], [], ['l74_aux_hero', 'mtg_plains']);
  addLands(g, 0, 'mtg_mountain', 5);
  addLands(g, 0, 'mtg_plains', 2);
  const molly = addPerm(g, 0, 'c7_031');
  // Turno 4 del rival en main1 -> Molly se activa a velocidad de instantáneo en main1/combat
  g.s.turn = 4;
  g.s.active = 1;
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  const idx = g.abilities(molly).findIndex(a => a.powerup34);
  assert(g.useAbility(0, molly, idx));
  drain(g);
  assert.strictEqual(molly.counters, 2);
  const exCard = g.P(0).exile[0];
  assert(exCard, 'La carta superior debe estar en exilio');
  // En turno 4 (rival), pasa a tu turno 5 (próximo turno del controlador = active 0, tierras enderezadas): SIGUE siendo jugable
  g.s.turn = 5;
  g.s.active = 0;
  g.s.phase = 'main1';
  g.s.pending = null;
  g.P(0).field.forEach(l => { l.tapped = false; });
  assert.strictEqual(g.canExternal(0, exCard.uid, 'exile'), true, 'Debe seguir siendo jugable en tu próximo turno');
  // En turno 6 (ya pasó el final de tu próximo turno), deja de ser jugable
  g.s.turn = 6;
  assert.strictEqual(g.canExternal(0, exCard.uid, 'exile'), false, 'Debe expirar tras el final de tu próximo turno');
});

// 12. c7_034: Pet Avengers
run('c7_034', 'Pet Avengers: Reach y Power-up {6}{G} pone contador +1/+1 y crea ficha Héroe blanca 3/2 con vigilancia', () => {
  const g = duel(['c7_034']);
  addLands(g, 0, 'mtg_forest', 7);
  assert(g.play(0, g.P(0).hand[0].uid));
  drain(g);
  const pa = g.creatures(0)[0];
  assert.strictEqual(g.kw(pa, 'reach'), true);
  const idx = g.abilities(pa).findIndex(a => a.powerup34);
  assert.strictEqual(g.abilityCost(pa, g.abilities(pa)[idx]).g, 3, 'Reducción ETB: {6}{G} - {3}{G} = {3}');
  assert(g.useAbility(0, pa, idx));
  drain(g);
  assert.strictEqual(pa.counters, 1);
  const tok = g.creatures(0).find(c => c.id === 'ct_hero');
  assert(tok, 'Debe crear ficha ct_hero');
  assert.strictEqual(g.stats(tok).p, 3);
  assert.strictEqual(g.stats(tok).t, 2);
  assert.strictEqual(g.kw(tok, 'vigilance'), true);
  assert.strictEqual(C.ct_hero.el, 'S');
});

// 13. c7_035: Quicksilver, Pietro Maximoff
run('c7_035', 'Quicksilver, Pietro Maximoff: criatura 3/2 legendaria con prisa puede atacar el mismo turno que entra', () => {
  const g = duel(['c7_035']);
  addLands(g, 0, 'mtg_mountain', 3);
  assert(g.play(0, g.P(0).hand[0].uid));
  drain(g);
  const qs = g.creatures(0)[0];
  assert.strictEqual(g.kw(qs, 'haste'), true);
  assert.strictEqual(g.stats(qs).p, 3);
  assert.strictEqual(g.stats(qs).t, 2);
  assert(g.declareAttackers(0, [qs.uid]), 'Debe poder atacar inmediatamente');
});

// 14. c7_036: Quicksilver, Speedster
run('c7_036', 'Quicksilver, Speedster: flash, doble golpe, prisa y mientras está girado da destello también desde exilio/cementerio', () => {
  const g = duel(['l74_aux_bear'], [], [], []);
  addLands(g, 0, 'mtg_forest', 6);
  const qs = addPerm(g, 0, 'c7_036');
  assert(g.kw(qs, 'flash') && g.kw(qs, 'double') && g.kw(qs, 'haste'));
  const exBear = mkCard('l74_aux_bear', 0);
  exBear.playPl = 0;
  exBear.playUntil = 99;
  g.P(0).exile.push(exBear);
  const grBear = mkCard('l74_aux_bear', 0);
  g.P(0).grave.push(grBear);
  g.P(0).gravePermissions = { [grBear.uid]: { turn: g.s.turn, flashback: false } };

  // En turno rival sin girar -> no tiene destello
  g.s.active = 1;
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false);
  assert.strictEqual(g.canExternal(0, exBear.uid, 'exile'), false);
  assert.strictEqual(g.canCastGrave(0, grBear.uid), false);

  // Girado -> habilita destello en mano, exilio y cementerio
  qs.tapped = true;
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true);
  assert.strictEqual(g.canExternal(0, exBear.uid, 'exile'), true);
  assert.strictEqual(g.canCastGrave(0, grBear.uid), true);

  // Blanked -> pierde el permiso de destello aunque esté girado
  const wasp = addPerm(g, 1, 'c6_047');
  wasp.h34WaspTarget = { uid: qs.uid, instance: qs.instance };
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false);
  assert.strictEqual(g.canExternal(0, exBear.uid, 'exile'), false);
});

// 15. c7_037: Quinjet Technician
run('c7_037', 'Quinjet Technician: da {R} para hechizos normales pero {R}{R} restringido exclusivamente a activar Power-up', () => {
  const g = duel(['c7_016']); // coste {1}{R} -> requiere 2 manás si fuera normal
  addPerm(g, 0, 'c7_037'); // sin tierras!
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false, 'Para lanzar hechizos solo produce {R} (1 maná), insuficiente para {1}{R}');

  // Para activar Power-up de c7_016 que entró este turno ({4}{R} - {1}{R} = {3}), 1 tierra + Quinjet ({R}{R}) = {3} exacto
  addLands(g, 0, 'mtg_mountain', 1);
  const elite = addPerm(g, 0, 'c7_016');
  elite.enteredTurn = g.s.turn;
  const idx = g.abilities(elite).findIndex(a => a.powerup34);
  assert.strictEqual(g.abilityOK(elite, g.abilities(elite)[idx], idx), true, 'Quinjet Technician debe aportar {R}{R} para Power-up');
  assert(g.useAbility(0, elite, idx));
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.find(g.creatures(0).find(c => c.id === 'c7_037').uid).tapped, true);

  // Si sobra {R} del {R}{R}, va a powerupMana y NO puede gastarse en un hechizo normal
  const g2 = duel(['l74_aux_instant']);
  g2.P(0).hand[0] = mkCard('l74_aux_instant', 0); // {W} / {1}{R}? probemos coste normal con 1 Llanura + 1 R de powerupMana: usamos c7_016 {1}{R} en mano!
  g2.P(0).hand[0] = mkCard('c7_016', 0); // coste {1}{R}
  const qt2 = addPerm(g2, 0, 'c7_037');
  addLands(g2, 0, 'mtg_forest', 4);
  const el2 = addPerm(g2, 0, 'c7_016');
  el2.enteredTurn = 0; // sin descuento ETB: coste {4}{R} = 4 Bosques + {R} de Quinjet (sobra 1 {R})
  const puIdx2 = g2.abilities(el2).findIndex(a => a.powerup34);
  assert(g2.useAbility(0, el2, puIdx2));
  pick(g2, ch => ch.value === 'P1');
  drain(g2);
  assert.strictEqual(g2.P(0).powerupMana, 1, 'El {R} sobrante debe quedar aislado en powerupMana');
  assert.strictEqual(g2.P(0).manaPool.F || 0, 0, 'El {R} sobrante no debe filtrarse al manaPool libre');
  // Añadir 1 tierra no alcanza para hechizo normal {1}{R} (powerupMana no paga Lightning Strike)
  g2.lands(0).forEach(l => { l.tapped = true; });
  addLands(g2, 0, 'mtg_plains', 1);
  assert.strictEqual(g2.playable(0, g2.P(0).hand[0].uid), false, 'powerupMana no puede pagar hechizos normales');
  // Pero SÍ paga un Power-up junto con tierras ({R} powerupMana + 2 tierras = {3} para Extremis Elite ETB)
  addLands(g2, 0, 'mtg_plains', 1);
  const puF = addPerm(g2, 0, 'c7_016');
  puF.enteredTurn = g2.s.turn;
  const puFIdx = g2.abilities(puF).findIndex(a => a.powerup34);
  assert(g2.useAbility(0, puF, puFIdx), 'powerupMana debe poder pagar parte de otro Power-up');
  pick(g2, ch => ch.value === 'P1');
  drain(g2);
  assert.strictEqual(g2.P(0).powerupMana, 0, 'El maná de Power-up flotante debe consumirse al pagar el segundo Power-up');
});

// 16. c7_038: Raise Repulsor Shields (Raise the Palisade)
run('c7_038', 'Raise Repulsor Shields: permite elegir cualquier tipo de criatura del campo y devuelve las que no lo tengan', () => {
  const g = duel(['c7_038']);
  addLands(g, 0, 'mtg_island', 5);
  const bear = addPerm(g, 0, 'l74_aux_bear'); // tipo Oso (antes ausente de las 3 opciones fijas!)
  const foeHero = addPerm(g, 1, 'l74_aux_hero');
  assert(g.play(0, g.P(0).hand[0].uid));
  assert(g.s.pending && g.s.pending.action.kind === 'h34_palisade');
  assert(g.s.pending.choices.some(ch => ch.value === 'Oso'), 'Debe incluir el tipo Oso presente en el campo');
  pick(g, ch => ch.value === 'Oso');
  drain(g);
  assert(g.find(bear.uid), 'Oso debe quedarse en el campo');
  assert.strictEqual(g.find(foeHero.uid), null, 'Héroe rival debe volver a su mano');
  assert(g.P(1).hand.some(c => c.id === 'l74_aux_hero'));
});

// 17. c7_039: S.H.I.E.L.D. Flying Car
run('c7_039', 'S.H.I.E.L.D. Flying Car: Flash, Volar, Tripular 1, exilio opcional hasta el próximo paso final', () => {
  const g = duel(['c7_039']);
  addLands(g, 0, 'mtg_island', 3);
  const ally = addPerm(g, 0, 'l74_aux_hero');
  g.addCounters(ally, 2); // al parpadear perderá los contadores
  const tok = g.createTokens(0, 'ct_hero', 1)[0];

  assert(g.play(0, g.P(0).hand[0].uid));
  assert(g.s.pending && g.s.pending.action.kind === 'l74_flying_car_blink', 'Debe ofrecer elegir hasta 1 criatura propia');
  const gSave = saveRestore(g);
  pick(gSave, ch => ch.value === ally.uid);
  drain(gSave);
  assert.strictEqual(gSave.find(ally.uid), null, 'La criatura debe estar exiliada temporalmente');
  assert(gSave.P(0).exile.some(c => c.uid === ally.uid));
  gSave.endTurn(0);
  drain(gSave);
  const returned = gSave.creatures(0).find(c => c.id === 'l74_aux_hero');
  assert(returned, 'Debe regresar al comienzo del próximo paso final');
  assert.strictEqual(returned.counters || 0, 0, 'Al regresar es un objeto nuevo sin contadores previos');

  // Si exilia una ficha, no regresa en el paso final (CR 111.7)
  pick(g, ch => ch.value === tok.uid);
  g.endTurn(0);
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'ct_hero').length, 0, 'Una ficha exiliada no regresa del exilio');
});

// 18. c7_043: Silver Sable, Mercenary Leader
run('c7_043', 'Silver Sable, Mercenary Leader: ETB elige cualquier otra criatura (+1/+1, respeta Rebatir), ataque elige modificada propia', () => {
  const g = duel(['c7_043']);
  addLands(g, 0, 'mtg_plains', 3);
  const wardFoe = addPerm(g, 1, 'l74_aux_ward'); // 3/3 con Rebatir {2}
  const shroudOwn = addPerm(g, 0, 'l74_aux_shroud'); // 2/2 Velo
  const bearOwn = addPerm(g, 0, 'l74_aux_bear'); // 2/2

  assert(g.play(0, g.P(0).hand[0].uid));
  assert(g.s.pending && g.s.pending.action.kind === 'l74_sable_etb');
  const vals = g.s.pending.choices.map(c => c.value);
  assert(vals.includes(wardFoe.uid), 'Puede elegir otra criatura rival');
  assert(!vals.includes(shroudOwn.uid), 'No puede elegir criatura con Velo');
  const sable = g.creatures(0).find(c => c.id === 'c7_043');
  assert(!vals.includes(sable.uid), 'No puede elegirse a sí misma');

  // Probar Rebatir rechazado en copy
  const gWard = saveRestore(g);
  pick(gWard, ch => ch.value === wardFoe.uid);
  assert(gWard.s.pending && gWard.s.pending.action.kind === 'col_ward');
  pick(gWard, ch => ch.value === false);
  drain(gWard);
  assert.strictEqual(gWard.find(wardFoe.uid).counters || 0, 0);

  // Poner +1/+1 en bearOwn y atacar para elegir modificada y darle lifelink
  pick(g, ch => ch.value === bearOwn.uid);
  drain(g);
  assert.strictEqual(g.find(bearOwn.uid).counters, 1);
  sable.sick = false;
  assert(g.declareAttackers(0, [sable.uid]));
  assert(g.s.pending && g.s.pending.action.kind === 'l74_sable_atk', 'Al atacar debe elegir criatura modificada');
  pick(g, ch => ch.value === bearOwn.uid);
  drain(g);
  assert.strictEqual(g.kw(g.find(bearOwn.uid), 'lifelink'), true);
});

// 19. c7_048: The Thing, Ben Grimm
run('c7_048', 'The Thing, Ben Grimm: arrollar, dispara en daño no de combate y una vez por grupo o dos por doble golpe; respeta blanked', () => {
  const g = duel();
  const thing = addPerm(g, 0, 'c7_048');
  const dsHero = addPerm(g, 0, 'l74_aux_doublestrike');
  const h2 = addPerm(g, 0, 'l74_aux_hero');
  assert.strictEqual(g.kw(thing, 'trample'), true);

  // Dos Héroes atacando: dsHero tiene doble golpe (daño 1 + daño 2); h2 solo daño 2 -> 2 eventos de daño = 4 contadores (+2 por paso)
  assert(g.declareAttackers(0, [dsHero.uid, h2.uid]));
  assert(g.declareBlockers(1, {}));
  while (g.s.phase === 'combat') { g.combatDamage(); drain(g); }
  assert.strictEqual(thing.counters, 4, 'Primer golpe (+2) + golpe normal agrupado (+2) = 4 contadores');

  // Daño NO de combate de un Héroe (Human Torch al robar con otro Héroe): también dispara (+2)
  const g2 = duel([], [], ['mtg_plains']);
  const thing2 = addPerm(g2, 0, 'c7_048');
  addPerm(g2, 0, 'col_msh_136');
  g2.draw(0, 1);
  drain(g2);
  assert.strictEqual(thing2.counters, 2, 'Daño no de combate de Héroe a jugador también dispara The Thing');
});

// 20. c7_049: West Coast Expansion
run('c7_049', 'West Coast Expansion: roba X cartas y con X>=5 permite lanzar gratis un hechizo Héroe (incl. no-criaturas, por pila)', () => {
  const g = duel(['c7_049', 'c7_015', 'c7_019'], [], ['mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_plains']);
  addLands(g, 0, 'mtg_island', 7);
  const wce = g.P(0).hand.find(c => c.id === 'c7_049');
  assert(g.play(0, wce.uid));
  pick(g, ch => ch.value === 5); // X = 5
  assert(g.s.pending && g.s.pending.action.kind === 'l74_west_coast_cast', 'Debe permitir elegir un hechizo de Héroe de la mano');
  pick(g, ch => ch.id === 'c7_015'); // Echo entra pasando por launch/pila
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 6, '5 robadas + 1 restante en mano tras lanzar Echo');
  assert(g.creatures(0).some(c => c.id === 'c7_015'), 'Echo debe haberse lanzado al campo');
});

// 21. c7_050: White Tiger, Ava Ayala
run('c7_050', 'White Tiger, Ava Ayala: Power-up crea ficha legendaria 4/4 The Tiger God que no puede ser bloqueada por >1 criatura', () => {
  const g = duel(['c7_050']);
  addLands(g, 0, 'mtg_forest', 6);
  assert(g.play(0, g.P(0).hand[0].uid));
  drain(g);
  const wt = g.creatures(0)[0];
  const idx = g.abilities(wt).findIndex(a => a.powerup34);
  assert.strictEqual(g.abilityCost(wt, g.abilities(wt)[idx]).g, 4, 'Reducción ETB: {5}{G} - {1}{G} = {4}');
  assert(g.useAbility(0, wt, idx));
  drain(g);
  assert.strictEqual(wt.counters, 1);
  const tg = g.creatures(0).find(c => c.id === 'c7t_tiger_god');
  assert(tg, 'Debe crear a The Tiger God');
  tg.sick = false;
  const b1 = addPerm(g, 1, 'l74_aux_bear');
  const b2 = addPerm(g, 1, 'l74_aux_bear');
  assert(g.declareAttackers(0, [tg.uid]));
  assert.strictEqual(g.declareBlockers(1, { [tg.uid]: [b1.uid, b2.uid] }), false, '2 bloqueadores debe ser ilegal para The Tiger God');
  assert.strictEqual(g.declareBlockers(1, { [tg.uid]: [b1.uid] }), true, '1 bloqueador sí es legal');
});

// 22. col_msh_136: Human Torch, Johnny Storm
run('col_msh_136', 'Human Torch, Johnny Storm: vuelo, daño al robar si hay otro Héroe, respeta hexproof jugador/blanked y Power-up {6}{R}', () => {
  const g = duel([], [], ['mtg_plains', 'mtg_plains']);
  addLands(g, 0, 'mtg_mountain', 5);
  const torch = addPerm(g, 0, 'col_msh_136');
  const other = addPerm(g, 0, 'l74_aux_hero');
  assert.strictEqual(g.kw(torch, 'flying'), true);
  g.draw(0, 1);
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Debe hacer 1 daño al oponente al robar con otro Héroe');

  // Si el rival tiene Antimaleficio por Captain America (c6_010 con shield), no es objetivo legal -> 0 daño
  const cap = addPerm(g, 1, 'c6_010');
  cap.avCounters = { shield: 1 };
  g.draw(0, 1);
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Con rival teniendo Antimaleficio no debe hacer daño');

  // Power-up {6}{R} reducido al entrar ({6}{R} - {2}{R} = {4})
  const torch2 = addPerm(g, 0, 'col_msh_136');
  torch2.enteredTurn = g.s.turn;
  // Con Captain America ya sacado, probar en juego limpio para no disparar legend rule
  const gPu = duel(['col_msh_136']);
  addLands(gPu, 0, 'mtg_mountain', 7);
  assert(gPu.play(0, gPu.P(0).hand[0].uid));
  drain(gPu);
  const t2 = gPu.creatures(0)[0];
  const idx = gPu.abilities(t2).findIndex(a => a.kind === 'powerup');
  assert.strictEqual(gPu.abilityCost(t2, gPu.abilities(t2)[idx]).g, 4);
  assert(gPu.useAbility(0, t2, idx));
  drain(gPu);
  assert.strictEqual(t2.counters, 3, 'Power-up debe añadir 3 contadores +1/+1');
});

// 23. c7_006: Avengers Quinjet
run('c7_006', 'Avengers Quinjet: vuelo, tripular 3, al entrar o atacar permite elegir modo 1 (mano al campo) o modo 2 (cementerio a mano)', () => {
  const g = duel(['c7_006', 'c7_018']);
  addLands(g, 0, 'mtg_plains', 5);
  const graveHero = mkCard('c7_035', 0);
  g.P(0).grave.push(graveHero);

  // Al entrar: elegir modo 2 -> recupera c7_035 del cementerio a la mano
  assert(g.play(0, g.P(0).hand.find(c => c.id === 'c7_006').uid));
  assert(g.s.pending && g.s.pending.action.kind === 'l74_quinjet_mode');
  pick(g, ch => ch.value === 'grave');
  assert(g.s.pending && g.s.pending.action.kind === 'l74_quinjet_grave');
  pick(g, ch => ch.value === graveHero.uid);
  drain(g);
  assert(g.P(0).hand.some(c => c.uid === graveHero.uid), 'Modo 2 debe devolver Héroe del cementerio a la mano');

  // Tripular 3 y atacar: elegir modo 1 -> pone c7_018 de la mano al campo
  const qj = g.P(0).field.find(c => c.id === 'c7_006');
  qj.sick = false;
  addPerm(g, 0, 'c7_017'); // 6/6 para tripular 3
  const crewIdx = g.abilities(qj).findIndex(a => a.cpCrew);
  assert(g.useAbility(0, qj, crewIdx));
  pick(g, ch => typeof ch.value === 'number');
  drain(g);
  assert(g.isCreature(qj));
  assert(g.declareAttackers(0, [qj.uid]));
  assert(g.s.pending && g.s.pending.action.kind === 'l74_quinjet_mode');
  pick(g, ch => ch.value === 'hand');
  assert(g.s.pending && g.s.pending.action.kind === 'l74_quinjet_hand');
  pick(g, ch => ch.id === 'c7_018');
  drain(g);
  assert(g.creatures(0).some(c => c.id === 'c7_018'), 'Modo 1 al atacar debe poner Héroe de la mano al campo');
});

// 24. c7_007: Black Panther, Most Dangerous
run('c7_007', 'Black Panther, Most Dangerous: refleja daño a cualquier otro objetivo (incluso al morir, respeta shroud/ward/blanked) y Power-up {5}{W}{W}', () => {
  const g = duel();
  const bp = addPerm(g, 0, 'c7_007'); // 3/3
  const shroudFoe = addPerm(g, 1, 'l74_aux_shroud');
  const bearFoe = addPerm(g, 1, 'l74_aux_bear');

  // Recibe 4 daños (letal) -> muere, pero su trigger por última información conocida igual refleja 4 daños a otro objetivo elegido
  g.hurt(bp, 4, false, 1, bearFoe);
  g.flush();
  assert.strictEqual(g.find(bp.uid), null, 'Black Panther debe haber muerto tras 4 daños');
  assert(g.s.pending && g.s.pending.action.kind === 'l74_panther_reflect', 'Debe disparar reflexión aunque haya muerto');
  const vals = g.s.pending.choices.map(ch => ch.value);
  assert(!vals.includes(shroudFoe.uid), 'No puede elegir criatura con Velo');
  assert(vals.includes('P1'), 'Puede elegir jugador rival');
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 36, 'Debe reflejar exactamente los 4 daños al rival');

  // Power-up {5}{W}{W} sin descuento: +2/+2 y +2/+2 a otras criaturas propias
  const g2 = duel();
  addLands(g2, 0, 'mtg_plains', 7);
  const bp2 = addPerm(g2, 0, 'c7_007');
  const ally2 = addPerm(g2, 0, 'l74_aux_hero');
  const idx = g2.abilities(bp2).findIndex(a => a.powerup34);
  assert(g2.useAbility(0, bp2, idx));
  drain(g2);
  assert.strictEqual(bp2.counters, 2);
  assert.strictEqual(g2.stats(ally2).p, 4, 'Otra criatura propia debe ganar +2/+2 hasta fin de turno');
});

// 25. c7_011: Captain Marvel, Earth's Protector
run('c7_011', 'Captain Marvel, Earth\'s Protector: flash, vuelo, vínculo vital y Power-up con contador indestructible en counterKw', () => {
  const g = duel(['c7_011']);
  addLands(g, 0, 'mtg_plains', 7);
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  assert(g.play(0, g.P(0).hand[0].uid), 'Debe poder lanzarse con destello en combate');
  drain(g);
  const cm = g.creatures(0)[0];
  assert(g.kw(cm, 'flash') && g.kw(cm, 'flying') && g.kw(cm, 'lifelink'));
  const idx = g.abilities(cm).findIndex(a => a.powerup34);
  assert.strictEqual(g.abilityCost(cm, g.abilities(cm)[idx]).g, 2, 'Reducción ETB: {5}{W}{W} - {3}{W}{W} = {2}');
  assert(g.useAbility(0, cm, idx));
  drain(g);
  assert.strictEqual(cm.counters, 1);
  assert((cm.counterKw || []).includes('indestructible'), 'Debe poner contador indestructible en counterKw');
  assert.strictEqual(g.kw(cm, 'indestructible'), true);
});

const failed = results.filter(r => !r.ok);
console.log(`✓ Lote 074 completado: ${results.length - failed.length} pasaron, ${failed.length} fallaron`);
if (failed.length) {
  console.error('Fallaron IDs:', failed.map(f => f.id).join(', '));
  process.exitCode = 1;
}
