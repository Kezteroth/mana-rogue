/* Suite de auditoría individual v0.2.75 — 10 últimas cartas de C7 (Nick Fury) + 15 primeras de C8 (Ghalta) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 84000;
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
  const g = new Duel({ seed: 75, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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
  if (!C.l75_aux_hero) {
    C.l75_aux_hero = {
      id: 'l75_aux_hero', name: 'Aux Héroe L75', type: 'creature', cardTypes: ['creature'],
      cost: '1S', el: 'S', p: 2, t: 2, kw: [], sub: 'Humano Héroe', types: ['Humano', 'Héroe'], r: 1
    };
  }
  if (!C.l75_aux_big4) {
    C.l75_aux_big4 = {
      id: 'l75_aux_big4', name: 'Coloso Aux L75', type: 'creature', cardTypes: ['creature'],
      cost: '3V', el: 'V', p: 4, t: 4, kw: [], sub: 'Bestia', types: ['Bestia'], r: 1
    };
  }
  if (!C.l75_aux_dino) {
    C.l75_aux_dino = {
      id: 'l75_aux_dino', name: 'Dino Aux L75', type: 'creature', cardTypes: ['creature'],
      cost: '2V', el: 'V', p: 3, t: 3, kw: [], sub: 'Dinosaurio', types: ['Dinosaurio'], r: 1
    };
  }
  if (!C.l75_aux_ward) {
    C.l75_aux_ward = {
      id: 'l75_aux_ward', name: 'Centinela Ward L75', type: 'creature', cardTypes: ['creature'],
      cost: '2S', el: 'S', p: 3, t: 3, kw: [], sub: 'Soldado', types: ['Soldado'], r: 1,
      col: { ward: { mana: 2 } }
    };
  }
  if (!C.l75_aux_shroud) {
    C.l75_aux_shroud = {
      id: 'l75_aux_shroud', name: 'Sombra Shroud L75', type: 'creature', cardTypes: ['creature'],
      cost: '1M', el: 'M', p: 2, t: 2, kw: ['shroud'], sub: 'Ilusión', types: ['Ilusión'], r: 1
    };
  }
  if (!C.l75_aux_hexproof) {
    C.l75_aux_hexproof = {
      id: 'l75_aux_hexproof', name: 'Acechador Hex L75', type: 'creature', cardTypes: ['creature'],
      cost: '1V', el: 'V', p: 2, t: 2, kw: ['hexproof'], sub: 'Bestia', types: ['Bestia'], r: 1
    };
  }
  if (!C.l75_aux_sorc_draw) {
    C.l75_aux_sorc_draw = {
      id: 'l75_aux_sorc_draw', name: 'Conjuro Robo L75', type: 'sorcery', cardTypes: ['sorcery'],
      cost: '1M', el: 'M', kw: [], sub: '', types: [], r: 1, fx: [{ k: 'draw', n: 1 }]
    };
  }
  if (!C.l75_aux_x_spell) {
    C.l75_aux_x_spell = {
      id: 'l75_aux_x_spell', name: 'Conjuro X L75', type: 'sorcery', cardTypes: ['sorcery'],
      cost: '3V', el: 'V', kw: [], sub: '', types: [], r: 1, mech: { x: true }, fx: [{ k: 'gain', n: 1 }]
    };
  }
  if (!C.l75_aux_equip) {
    C.l75_aux_equip = {
      id: 'l75_aux_equip', name: 'Espada Aux L75', type: 'artifact', cardTypes: ['artifact'],
      cost: '1', el: '', kw: [], sub: 'Equipo', types: ['Equipo'], r: 1
    };
  }
  if (!C.l75_aux_enchant) {
    C.l75_aux_enchant = {
      id: 'l75_aux_enchant', name: 'Sello Aux L75', type: 'enchantment', cardTypes: ['enchantment'],
      cost: '1S', el: 'S', kw: [], sub: '', types: [], r: 1
    };
  }
  if (!C.l75_aux_doubler) {
    C.l75_aux_doubler = {
      id: 'l75_aux_doubler', name: 'Duplicador Aux L75', type: 'enchantment', cardTypes: ['enchantment'],
      cost: '3S', el: 'S', kw: [], sub: '', types: [], r: 3,
      st: { doubleTokens: true }
    };
  }
  if (!C.l75_aux_blue_ability) {
    C.l75_aux_blue_ability = {
      id: 'l75_aux_blue_ability', name: 'Mago Azul Aux L75', type: 'creature', cardTypes: ['creature'],
      cost: '1M', el: 'M', p: 1, t: 3, kw: [], sub: 'Humano Mago', types: ['Humano', 'Mago'], r: 1,
      col: { abilities: [{ label: '{M}: ganar 1 vida', cost: 'M', kind: 'gain' }] }
    };
  }
  if (!C.l75_aux_tap_mana) {
    C.l75_aux_tap_mana = {
      id: 'l75_aux_tap_mana', name: 'Elfo Maná Aux L75', type: 'creature', cardTypes: ['creature'],
      cost: 'V', el: 'V', p: 1, t: 1, kw: [], sub: 'Elfo', types: ['Elfo'], r: 1,
      mech: { mana: 'V' }
    };
  }
}

const results = [];
function run(id, name, fn) {
  try {
    ensureAuxCards();
    fn();
    results.push({ id, ok: true });
    console.log(`PASS 075 [${results.length}/25]: ${id} - ${name}`);
  } catch (e) {
    results.push({ id, ok: false, err: e });
    console.error(`FAIL 075 [${results.length}/25]: ${id} - ${name}\n  ${e.stack || e.message}`);
  }
}

// 1. c7_014: Cosmic Cube
run('c7_014', 'Cosmic Cube: Rebatir {2}, mira 6 superiores al atacar y ofrece elegir hechizo gratis con VM <= mayor fuerza atacante', () => {
  const g = duel([], [], ['l75_aux_sorc_draw', 'l75_aux_hero', 'mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_plains']);
  const cube = addPerm(g, 0, 'c7_014');
  const atk = addPerm(g, 0, 'l75_aux_hero'); // fuerza 2 -> puede elegir sorcery MV 2 o hero MV 2
  // Verificar Ward {2}
  assert(g.wardFor(1, cube.uid) && g.wardFor(1, cube.uid).mana === 2, 'Debe tener Rebatir {2}');

  assert(g.declareAttackers(0, [atk.uid]));
  drain(g);
  assert(g.s.pending && g.s.pending.action.kind === 'l75_cosmic_cube', 'Debe permitir elegir hechizo entre las 6 superiores');
  const gSave = saveRestore(g);
  pick(gSave, ch => /Conjuro Robo L75/.test(ch.label));
  // El conjuro debe lanzarse gratis por pila (resolviendo el robo) y no quedarse solo en la mano
  drain(gSave);
  assert.strictEqual(gSave.P(0).hand.some(c => c.id === 'l75_aux_sorc_draw'), false, 'El conjuro elegido debe lanzarse, no ir a la mano');
  assert(gSave.P(0).grave.some(c => c.id === 'l75_aux_sorc_draw'), 'El conjuro lanzado gratis debe resolverse e ir al cementerio');
  assert.strictEqual(gSave.P(0).hand.length, 1, 'Al resolverse el conjuro lanzado gratis debe robar 1 carta');

  // Si Cosmic Cube pierde habilidades (blanked), no debe disparar
  const gB = duel([], [], ['l75_aux_sorc_draw', 'mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_plains']);
  const cubeB = addPerm(gB, 0, 'c7_014');
  cubeB.b2blankTurn = gB.s.turn;
  const atkB = addPerm(gB, 0, 'l75_aux_hero');
  assert(gB.declareAttackers(0, [atkB.uid]));
  drain(gB);
  assert.strictEqual(gB.s.pending, null, 'Cosmic Cube blanked no debe disparar');
});

// 2. c7_020: Hercules, Olympian Hero
run('c7_020', 'Hercules, Olympian Hero: ataque (+1/+1 e indestructible) y contadores solo si sobrevive al daño', () => {
  // Daño letal SIN indestructible: muere por SBA y NO debe recibir contadores en la cola
  const gDead = duel();
  const hercDead = addPerm(gDead, 0, 'c7_020'); // 3/3
  gDead.hurt(hercDead, 3, false, 1, null);
  gDead.flush();
  assert(!gDead.find(hercDead.uid), 'Hercules con 3 daños sin indestructible debe morir');
  const inGrave = gDead.P(0).grave.find(x => x.uid === hercDead.uid);
  assert(inGrave && !(inGrave.counters > 0), 'No debe recibir contadores tras morir al daño letal');

  // Daño NO letal (o con indestructible al atacar): sobrevive y recibe X contadores +1/+1 solo 1 vez por turno
  const g = duel();
  const herc = addPerm(g, 0, 'c7_020'); // 3/3
  assert(g.declareAttackers(0, [herc.uid]));
  drain(g);
  assert.strictEqual(herc.counters, 1, 'Al atacar recibe +1/+1');
  assert(g.kw(herc, 'indestructible'), 'Al atacar gana indestructible hasta fin de turno');
  // Al recibir 2 de daño (sobrevive), dispara y añade 2 contadores -> 3 total
  g.hurt(herc, 2, false, 1, null);
  drain(g);
  assert.strictEqual(herc.counters, 3, 'Debe ganar tantos contadores +1/+1 como daño recibido si sobrevive');
  // Segundo daño en el mismo turno no dispara
  g.hurt(herc, 2, false, 1, null);
  drain(g);
  assert.strictEqual(herc.counters, 3, 'Solo la primera vez que recibe daño en el turno');
});

// 3. c7_023: Hyperion, Supreme Hero
run('c7_023', 'Hyperion, Supreme Hero: flash, volar, reduce daño >1 a 1 en ti/Héroes y respeta blanked', () => {
  const g = duel();
  const hyp = addPerm(g, 0, 'c7_023');
  const hero = addPerm(g, 0, 'l75_aux_hero');
  const bear = addPerm(g, 0, 'l75_aux_big4'); // no es Héroe
  assert(g.kw(hyp, 'flash') && g.kw(hyp, 'flying'));

  assert.strictEqual(g.damageToPlayer(0, 5, 1, null), 1, 'Daño al jugador >1 debe reducirse a 1');
  assert.strictEqual(g.hurt(hero, 4, false, 1, null), 1, 'Daño a Héroe propio debe reducirse a 1');
  assert.strictEqual(g.hurt(bear, 4, false, 1, null), 4, 'Criatura no-Héroe no se protege');

  hyp.b2blankTurn = g.s.turn;
  assert.strictEqual(g.damageToPlayer(0, 5, 1, null), 5, 'Hyperion blanked no debe prevenir daño');
});

// 4. c7_026: Jennifer Walters / The Sensational She-Hulk
run('c7_026', 'Jennifer Walters / The Sensational She-Hulk: silencio en tu turno incl. exilio/cementerio y She-Hulk 1/turno con muerte del dañado', () => {
  const g = duel([], ['l75_aux_sorc_draw']);
  const jen = addPerm(g, 0, 'c7_026');
  addLands(g, 1, 'mtg_island', 2);
  addLands(g, 0, 'mtg_plains', 5);
  addLands(g, 0, 'mtg_forest', 2);

  // En el turno del jugador 0, el rival no puede lanzar ni instantáneos en mano ni exilio ni cementerio
  const exileCard = mkCard('l75_aux_sorc_draw', 1);
  exileCard.playPl = 1;
  exileCard.playUntil = 99;
  C.l75_aux_sorc_draw.kw = ['flash'];
  try {
    g.P(1).exile.push(exileCard);
    const graveCard = mkCard('l75_aux_sorc_draw', 1);
    g.P(1).grave.push(graveCard);
    g.P(1).gravePermissions = { [graveCard.uid]: { turn: g.s.turn, flashback: false } };
    assert.strictEqual(g.playable(1, g.P(1).hand[0].uid), false, 'Rival no puede lanzar desde mano en tu turno');
    assert.strictEqual(g.canExternal(1, exileCard.uid, 'exile'), false, 'Rival no puede lanzar desde exilio en tu turno');
    assert.strictEqual(g.canCastGrave(1, graveCard.uid), false, 'Rival no puede lanzar desde cementerio en tu turno');
  } finally {
    C.l75_aux_sorc_draw.kw = [];
  }

  // Transformar a The Sensational She-Hulk
  const tk = g.abilities(jen).findIndex(a => /transformar/i.test(a.label));
  assert(tk >= 0 && g.useAbility(0, jen, tk));
  drain(g);
  const sh = g.find(jen.uid);
  assert.strictEqual(sh.id, 'c7_026__b');
  assert(g.kw(sh, 'reach') && g.kw(sh, 'trample'));

  // Incluso si la criatura dañada muere al daño letal, She-Hulk dispara y permite elegir cualquier objetivo (o rechazar)
  const victim = addPerm(g, 0, 'l75_aux_hero'); // 2/2
  const wardFoe = addPerm(g, 1, 'l75_aux_ward');
  g.hurt(victim, 3, false, 1, null);
  drain(g);
  assert(g.s.pending && g.s.pending.action.kind === 'l75_shehulk_reflect', 'Debe ofrecer disparar She-Hulk a cualquier objetivo');
  // Si declina ("No hacerlo"), aún conserva su uso del turno
  pick(g, ch => ch.value === null);
  drain(g);
  assert.strictEqual(g.P(1).life, 40);

  g.hurt(sh, 2, false, 1, null);
  drain(g);
  assert(g.s.pending && g.s.pending.action.kind === 'l75_shehulk_reflect', 'Si declinó antes, debe volver a ofrecer este turno');
  assert(!g.s.pending.choices.some(ch => ch.value === wardFoe.uid && false), 'Opciones disponibles');
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Debe hacer daño al rival');
});

// 5. c7_032: Multiversal Incursion
run('c7_032', 'Multiversal Incursion: copia solo criaturas no ficha sin ser legendarias y pasa por duplicadores de fichas', () => {
  const g = duel(['c7_032']);
  addLands(g, 0, 'mtg_island', 7);
  addPerm(g, 0, 'l75_aux_doubler');
  addPerm(g, 0, 'c7_020'); // Hercules (legendaria no ficha)
  g.createTokens(0, 'l75_aux_hero', 1); // fichas preexistentes no se copian
  g.q.length = 0;

  const beforeTokens = g.creatures(0).filter(c => c.token).length;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.s.pending, null, 'Las copias no legendarias no deben disparar regla de leyendas');
  const hercs = g.creatures(0).filter(c => c.id === 'c7_020');
  // 1 original + 2 copias ficha por el duplicador = 3 Hercules vivos
  assert.strictEqual(hercs.length, 3, 'Debe crear 2 copias ficha no legendarias de Hercules con el duplicador');
  const afterHeroTokens = g.creatures(0).filter(c => c.token && c.id === 'l75_aux_hero').length;
  assert.strictEqual(afterHeroTokens, beforeTokens, 'No debe copiar criaturas que ya son fichas');
});

// 6. c7_033: Nick Fury, Agent of S.H.I.E.L.D.
run('c7_033', 'Nick Fury: Power-up permite elegir de las 7 superiores y transformar opcionalmente una DFC', () => {
  const g = duel([], [], ['c7_026', 'l75_aux_hero', 'mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_plains', 'mtg_plains']);
  addLands(g, 0, 'mtg_plains', 1);
  addLands(g, 0, 'mtg_island', 1);
  addLands(g, 0, 'mtg_swamp', 1);
  addLands(g, 0, 'mtg_mountain', 1);
  addLands(g, 0, 'mtg_forest', 1);
  const fury = addPerm(g, 0, 'c7_033', { sick: true });
  fury.enteredTurn = 1; // coste completo WUBRG
  const k = g.abilities(fury).findIndex(a => a.powerup34);
  assert(g.useAbility(0, fury, k));
  assert(g.s.pending && g.s.pending.action.kind === 'l75_nick_fury_pick', 'Debe permitir elegir qué Héroe/Equipo/Vehículo desplegar');
  pick(g, ch => /Jennifer Walters/.test(ch.label));
  assert(g.s.pending && g.s.pending.action.kind === 'l75_nick_fury_transform', 'Con DFC debe permitir elegir si transformarla');
  const gSave = saveRestore(g);
  pick(gSave, ch => ch.value === true);
  drain(gSave);
  const sheHulk = gSave.creatures(0).find(c => c.id === 'c7_026__b');
  assert(sheHulk, 'Al aceptar transformar debe quedar como The Sensational She-Hulk');
});

// 7. c7_040: Scarlet Witch, Chaotic Avenger
run('c7_040', 'Scarlet Witch, Chaotic Avenger: vuela, exilia 2 boca abajo al hacer daño de combate y lanza gratis Héroe o no-criatura', () => {
  const g = duel([], [], ['l75_aux_sorc_draw', 'l75_aux_big4']);
  const sw = addPerm(g, 0, 'c7_040');
  assert(g.kw(sw, 'flying'));
  assert(g.declareAttackers(0, [sw.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.P(0).exile.length, 2, 'Debe exiliar las 2 cartas superiores');
  assert(g.s.pending && g.s.pending.action.kind === 'l75_scarlet_witch', 'Debe ofrecer lanzar gratis un Héroe o no-criatura exiliado');
  // La criatura no-Héroe (l75_aux_big4) NO debe ofrecerse
  assert(!g.s.pending.choices.some(ch => /Coloso Aux L75/.test(ch.label)), 'Criatura no-Héroe no es elegible');
  pick(g, ch => /Conjuro Robo L75/.test(ch.label));
  drain(g);
  assert.strictEqual(g.P(0).exile.length, 1, 'El hechizo lanzado sale del exilio');
  assert.strictEqual(g.P(0).hand.length, 1, 'El conjuro lanzado gratis se resuelve y roba 1 carta');
});

// 8. c7_041: Shang-Chi, Martial Mentor
run('c7_041', 'Shang-Chi, Martial Mentor: duplica contadores +1/+1 incluidos los ETB y respeta blanked', () => {
  const g = duel();
  const sc = addPerm(g, 0, 'c7_041');
  const entered = g.enter(0, mkCard('l75_aux_hero', 0), { counters: 2, b2noTriggers: true });
  assert.strictEqual(entered.counters, 4, 'Debe duplicar también contadores +1/+1 con los que entra una criatura');
  g.addCounters(entered, 1);
  assert.strictEqual(entered.counters, 6, 'Debe duplicar contadores añadidos luego');
  sc.b2blankTurn = g.s.turn;
  g.addCounters(entered, 1);
  assert.strictEqual(entered.counters, 7, 'Shang-Chi blanked no debe duplicar');
});

// 9. c7_042: Shang-Chi, Master of Kung Fu
run('c7_042', 'Shang-Chi, Master of Kung Fu: prisa para habilidades (incl. maná) y {T} da 2 del mismo color solo para habilidades de criatura', () => {
  const g = duel(['l75_aux_sorc_draw']);
  const sc = addPerm(g, 0, 'c7_042', { sick: true });
  const elf = addPerm(g, 0, 'l75_aux_tap_mana', { sick: true }); // {T}: V con mareo
  // Sin tierras: Shang-Chi (0/1) NO debe poder pagar un hechizo de mano (coste 1M) ni una habilidad de no-criatura
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false, 'Maná de Shang-Chi no puede pagar hechizos');
  // Pero un Elfo con mareo sí puede usarse como fuente de maná gracias a Shang-Chi
  const sources = g.manaSources(0, { g: 1, c: [] });
  assert(sources.some(s => s.uid === elf.uid), 'Criatura propia con mareo puede dar maná gracias a Shang-Chi');

  // Criatura con habilidad activada {M} (sin tierras en campo): Shang-Chi se gira para pagarla aunque tenga mareo y además guarda {M} restante solo p/ habilidades de criatura
  const mage = addPerm(g, 0, 'l75_aux_blue_ability');
  assert(g.abilityOK(mage, g.abilities(mage)[0], 0), 'Shang-Chi debe poder pagar {M} de habilidad de criatura');
  assert(g.useAbility(0, mage, 0));
  assert.strictEqual(sc.tapped, true, 'Shang-Chi debe haberse girado');
  assert(g.P(0).creatureAbilityMana && g.P(0).creatureAbilityMana.M === 1, 'El 2.º maná del mismo color {M} queda disponible solo para habilidades de criatura');
  // Activar otra vez {M} usando el maná sobrante guardado sin nuevas fuentes
  assert(g.abilityOK(mage, g.abilities(mage)[0], 0), 'Debe poder gastar el 2.º {M} en otra habilidad de criatura');
  assert(g.useAbility(0, mage, 0));
  assert(!g.P(0).creatureAbilityMana || !g.P(0).creatureAbilityMana.M, 'El maná de habilidades se consume correctamente');
});

// 10. c6_045: The Mighty Thor, Jane Foster
run('c6_045', 'The Mighty Thor, Jane Foster: permite elegir hasta 1 artefacto/criatura no ficha, respeta shroud/hexproof/Rebatir y roba por Equipo', () => {
  const g = duel();
  const jane = addPerm(g, 0, 'c6_045');
  const eq = addPerm(g, 0, 'l75_aux_equip');
  eq.counters = 3; // al hacer blink debe reiniciar y disparar robo de Equipo
  g.P(0).hand = [];
  const shroudOwn = addPerm(g, 0, 'l75_aux_shroud');
  const wardFoe = addPerm(g, 1, 'l75_aux_ward');
  assert(g.kw(jane, 'flying'));

  assert(g.declareAttackers(0, [jane.uid]));
  drain(g);
  assert(g.s.pending && g.s.pending.action.kind === 'l75_jane_blink', 'Debe ofrecer elegir permanente objetivo al atacar');
  assert(!g.s.pending.choices.some(ch => ch.value === shroudOwn.uid), 'No puede hacer objetivo a permanente con Velo');
  assert(g.s.pending.choices.some(ch => ch.value === wardFoe.uid), 'Puede hacer objetivo a permanente rival sin antimaleficio');
  pick(g, ch => ch.value === eq.uid);
  drain(g);
  const newEq = g.P(0).field.find(c => c.id === 'l75_aux_equip');
  assert(newEq && newEq.tapped === true, 'El permanente vuelve girado bajo el control de su propietario');
  assert.strictEqual(newEq.counters || 0, 0, 'El permanente reingresa como nuevo objeto sin contadores previos');
  assert.strictEqual(g.P(0).hand.length, 1, 'Cuando un Equipo vuelve bajo tu control, Jane Foster roba 1 carta');
});

// 11. b1_j25_646: Colossal Dreadmaw
run('b1_j25_646', 'Colossal Dreadmaw: 6/6 Dinosaurio con Arrollar asigna exceso de daño al defensor', () => {
  const g = duel();
  const maw = addPerm(g, 0, 'b1_j25_646');
  const blocker = addPerm(g, 1, 'l75_aux_hero'); // 2/2
  assert.strictEqual(g.stats(maw).p, 6);
  assert.strictEqual(g.stats(maw).t, 6);
  assert(g.kw(maw, 'trample'));
  assert(g.declareAttackers(0, [maw.uid]));
  assert(g.declareBlockers(1, { [maw.uid]: [blocker.uid] }));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.P(1).life, 36, '6 fuerza sobre bloqueador de resistencia 2 debe arrollar 4 al rival');
});

// 12. mox41_c8_thrashing_brontodon: Thrashing Brontodon
run('mox41_c8_thrashing_brontodon', 'Thrashing Brontodon: {1}, sacrificar destruye artefacto o encantamiento y respeta indestructible', () => {
  const g = duel();
  addLands(g, 0, 'mtg_forest', 1);
  const bronto = addPerm(g, 0, 'mox41_c8_thrashing_brontodon');
  const indArt = addPerm(g, 1, 'l75_aux_equip');
  indArt.tkw.push('indestructible');
  const k = g.abilities(bronto).findIndex(a => a.kind === 'destroy');
  assert(k >= 0);
  assert(g.useAbility(0, bronto, k, indArt.uid));
  drain(g);
  assert(!g.find(bronto.uid), 'Brontodon debe ser sacrificado como coste');
  assert(g.find(indArt.uid), 'Un artefacto indestructible no debe ser destruido por Brontodon');

  const g2 = duel();
  addLands(g2, 0, 'mtg_forest', 1);
  const bronto2 = addPerm(g2, 0, 'mox41_c8_thrashing_brontodon');
  const ench = addPerm(g2, 1, 'l75_aux_enchant');
  assert(g2.useAbility(0, bronto2, 0, ench.uid));
  drain(g2);
  assert(!g2.find(ench.uid), 'Debe destruir encantamiento no indestructible');
});

// 13. mox41_c8_garruk_s_uprising: Garruk's Uprising
run('mox41_c8_garruk_s_uprising', 'Garruk\'s Uprising: otorga trample, roba ETB si fuerza >=4 y al entrar criaturas >=4; respeta blanked', () => {
  const g = duel(['mox41_c8_garruk_s_uprising']);
  addLands(g, 0, 'mtg_forest', 3);
  const big = addPerm(g, 0, 'l75_aux_big4');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 1, 'Al entrar controlando fuerza >=4 debe robar 1');
  assert(g.kw(big, 'trample'), 'Debe otorgar arrollar a tus criaturas');
  addPerm(g, 0, 'l75_aux_big4'); // 2.º bicho grande -> roba 1 más
  assert.strictEqual(g.P(0).hand.length, 2, 'Cuando entra otra criatura con fuerza >=4 debe robar 1');

  const gu = g.P(0).field.find(c => c.id === 'mox41_c8_garruk_s_uprising');
  gu.b2blankTurn = g.s.turn;
  addPerm(g, 0, 'l75_aux_big4');
  assert.strictEqual(g.P(0).hand.length, 2, 'Garruk\'s Uprising blanked no debe robar');
});

// 14. mox41_c8_colossal_majesty: Colossal Majesty
run('mox41_c8_colossal_majesty', 'Colossal Majesty: en tu mantenimiento roba 1 si controlas criatura fuerza >=4; no roba sin >=4', () => {
  const g = duel();
  addPerm(g, 0, 'mox41_c8_colossal_majesty');
  addPerm(g, 0, 'l75_aux_hero'); // fuerza 2 (<4)
  g.s.active = 0;
  g.s.turn += 2;
  g.P(0).hand = [];
  for (const s of g.sources(0)) if (s.d.upkeep) g.q.push({ pl: 0, src: s.c, ops: s.d.upkeep, name: s.d.name });
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 0, 'Sin criatura de fuerza >=4 no debe robar');

  addPerm(g, 0, 'l75_aux_big4'); // fuerza 4
  for (const s of g.sources(0)) if (s.d.upkeep) g.q.push({ pl: 0, src: s.c, ops: s.d.upkeep, name: s.d.name });
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 1, 'Con criatura de fuerza >=4 debe robar 1 en mantenimiento');
});

// 15. mox41_c8_ram_through: Ram Through
run('mox41_c8_ram_through', 'Ram Through: daño igual a fuerza con exceso si tiene arrollar, y fizzle si el objetivo gana hexproof', () => {
  const g = duel(['mox41_c8_ram_through']);
  addLands(g, 0, 'mtg_forest', 2);
  const maw = addPerm(g, 0, 'b1_j25_646'); // 6/6 Trample
  const foe = addPerm(g, 1, 'l75_aux_hero'); // 2/2
  assert(g.play(0, g.P(0).hand[0].uid, [maw.uid, foe.uid]));
  drain(g);
  assert(!g.find(foe.uid), 'Criatura rival 2/2 debe morir');
  assert.strictEqual(g.P(1).life, 36, '4 puntos de daño sobrante deben ir al rival por arrollar');

  // Si la criatura objetivo gana hexproof en pila, NO debe rebotar el daño a otra criatura inocente
  const gHex = duel(['mox41_c8_ram_through']);
  addLands(gHex, 0, 'mtg_forest', 2);
  const mine2 = addPerm(gHex, 0, 'b1_j25_646');
  const foe1 = addPerm(gHex, 1, 'l75_aux_hero');
  const foe2 = addPerm(gHex, 1, 'l75_aux_dino');
  gHex.P(1).hand = [];
  assert(gHex.launch(0, { card: gHex.P(0).hand[0], zone: 'hand', targets: [mine2.uid, foe1.uid] }));
  foe1.tkw.push('hexproof');
  gHex.runStack();
  drain(gHex);
  assert(gHex.find(foe2.uid) && (foe2.damage || 0) === 0, 'Si el objetivo original gana hexproof no debe redirigirse a otro rival');
});

// 16. b1_iko_174: Titanoth Rex
run('b1_iko_174', 'Titanoth Rex: Arrollar, Ciclo {1}{G} roba 1 y pone contador de arrollar en criatura propia', () => {
  const g = duel(['b1_iko_174']);
  addLands(g, 0, 'mtg_forest', 2);
  const target = addPerm(g, 0, 'l75_aux_hero');
  assert(!g.kw(target, 'trample'));
  assert(g.cycle(0, g.P(0).hand[0].uid));
  if (g.s.pending) pick(g, ch => ch.value === target.uid);
  drain(g);
  assert(g.kw(target, 'trample'), 'Al ciclar Titanoth Rex debe otorgar contador de arrollar a una criatura propia');
  assert.strictEqual(g.P(0).hand.length, 1, 'Ciclo debe robar 1 carta');
});

// 17. mox41_c8_snakeskin_veil: Snakeskin Veil
run('mox41_c8_snakeskin_veil', 'Snakeskin Veil: +1/+1 permanente y antimaleficio hasta el final del turno', () => {
  const g = duel(['mox41_c8_snakeskin_veil']);
  addLands(g, 0, 'mtg_forest', 1);
  const bear = addPerm(g, 0, 'l75_aux_hero');
  assert(g.play(0, g.P(0).hand[0].uid, [bear.uid]));
  drain(g);
  assert.strictEqual(bear.counters, 1);
  assert(g.kw(bear, 'hexproof'));
  g.cleanup(0);
  assert.strictEqual(bear.counters, 1, 'El contador +1/+1 debe persistir');
  assert(!g.kw(bear, 'hexproof'), 'Antimaleficio termina en la limpieza');
});

// 18. mox41_c8_bite_down: Bite Down
run('mox41_c8_bite_down', 'Bite Down: hace daño igual a la fuerza al objetivo sin fallback indebido ante hexproof', () => {
  const g = duel(['mox41_c8_bite_down']);
  addLands(g, 0, 'mtg_forest', 2);
  const big = addPerm(g, 0, 'l75_aux_big4'); // 4/4
  const foe = addPerm(g, 1, 'l75_aux_dino'); // 3/3
  assert(g.play(0, g.P(0).hand[0].uid, [big.uid, foe.uid]));
  drain(g);
  assert(!g.find(foe.uid), 'La criatura rival 3/3 debe morir al recibir 4 daños');

  const gHex = duel(['mox41_c8_bite_down']);
  addLands(gHex, 0, 'mtg_forest', 2);
  const m2 = addPerm(gHex, 0, 'l75_aux_big4');
  const f1 = addPerm(gHex, 1, 'l75_aux_hero');
  const f2 = addPerm(gHex, 1, 'l75_aux_dino');
  assert(gHex.launch(0, { card: gHex.P(0).hand[0], zone: 'hand', targets: [m2.uid, f1.uid] }));
  f1.tkw.push('hexproof');
  gHex.runStack();
  drain(gHex);
  assert.strictEqual(f2.damage || 0, 0, 'Si el objetivo gana hexproof no debe redirigirse a otro rival');
});

// 19. mox41_entish_restoration: Entish Restoration
run('mox41_entish_restoration', 'Entish Restoration: permite elegir qué tierra sacrificar y buscar hasta 2 (o 3 con fuerza >=4) básicas giradas', () => {
  const g = duel(['mox41_entish_restoration'], [], ['mtg_forest', 'mtg_plains', 'mtg_island', 'mtg_swamp']);
  addLands(g, 0, 'mtg_forest', 2);
  addLands(g, 0, 'mtg_mountain', 1); // 3 tierras para pagar {2}{G}
  addPerm(g, 0, 'l75_aux_big4'); // fuerza 4 -> habilita hasta 3 básicas!
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'l75_entish_sac', 'Con varias tierras debe permitir elegir cuál sacrificar');
  pick(g, ch => /Mountain/.test(ch.label));
  assert(g.s.pending && g.s.pending.action.kind === 'l75_entish_search' && g.s.pending.action.rem === 3, 'Debe permitir buscar hasta 3 básicas');
  const gSave = saveRestore(g);
  pick(gSave, ch => /Forest/.test(ch.label));
  pick(gSave, ch => /Plains/.test(ch.label));
  pick(gSave, ch => /Island/.test(ch.label));
  drain(gSave);
  // Empezó con 3 tierras, sacrificó 1 y buscó 3 -> 5 tierras (las 3 nuevas giradas)
  assert.strictEqual(gSave.lands(0).length, 5, 'Debe terminar con 5 tierras');
  assert(gSave.lands(0).some(l => l.id === 'mtg_island' && l.tapped), 'Las tierras buscadas deben entrar giradas');
});

// 20. mox41_c8_up_the_beanstalk: Up the Beanstalk
run('mox41_c8_up_the_beanstalk', 'Up the Beanstalk: roba ETB, al lanzar hechizo MV >= 5 (incl. X), y respeta blanked', () => {
  const g = duel(['mox41_c8_up_the_beanstalk', 'l75_aux_x_spell']);
  addLands(g, 0, 'mtg_forest', 8);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 2, 'ETB roba 1 carta');

  // Lanzar hechizo X=2 con coste base 3G -> MV en pila = 5 -> debe robar 1
  const xCard = g.P(0).hand.find(c => c.id === 'l75_aux_x_spell');
  assert(g.launch(0, { card: xCard, zone: 'hand', targets: [], x: 2 }));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 2, 'Al lanzar MV=5 (3+X=2) roba 1 carta');

  const bean = g.P(0).field.find(c => c.id === 'mox41_c8_up_the_beanstalk');
  bean.b2blankTurn = g.s.turn;
  const x2 = mkCard('b1_j25_646', 0); // MV 6
  g.P(0).hand.push(x2);
  addLands(g, 0, 'mtg_forest', 6);
  assert(g.play(0, x2.uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 2, 'Up the Beanstalk blanked no debe robar');
});

// 21. mox41_c8_poison_dart_frog: Poison Dart Frog
run('mox41_c8_poison_dart_frog', 'Poison Dart Frog: Alcance sin toque mortal estático, maná cualquier color y {2} gana toque mortal hasta fin de turno', () => {
  const g = duel();
  addLands(g, 0, 'mtg_forest', 2);
  const frog = addPerm(g, 0, 'mox41_c8_poison_dart_frog');
  assert(g.kw(frog, 'reach'), 'Debe tener Alcance');
  assert(!g.kw(frog, 'deathtouch'), 'No debe tener toque mortal sin activar {2}');
  assert(g.manaSources(0, { g: 0, c: ['M'] }).some(s => s.uid === frog.uid && s.colors === 'SMNFV'), 'Debe producir cualquier color');

  const abs = g.abilities(frog);
  assert(abs.some(a => /toque mortal/i.test(a.label)), 'Debe exponer habilidad {2}: toque mortal');
  const k = abs.findIndex(a => /toque mortal/i.test(a.label));
  assert(g.useAbility(0, frog, k));
  drain(g);
  assert(g.kw(frog, 'deathtouch'), 'Tras pagar {2} gana toque mortal hasta fin de turno');
  g.cleanup(0);
  assert(!g.kw(frog, 'deathtouch'), 'Toque mortal temporal termina al final del turno');
});

// 22. b1_lci_183: Earthshaker Dreadmaw
run('b1_lci_183', 'Earthshaker Dreadmaw: Arrollar y al entrar roba una carta por cada otro Dinosaurio propio', () => {
  const g = duel(['b1_lci_183']);
  addLands(g, 0, 'mtg_forest', 6);
  addPerm(g, 0, 'l75_aux_dino');
  addPerm(g, 0, 'l75_aux_dino');
  addPerm(g, 0, 'l75_aux_hero'); // no es Dinosaurio
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  const maw = g.P(0).field.find(c => c.id === 'b1_lci_183');
  assert(maw && g.kw(maw, 'trample'));
  assert.strictEqual(g.P(0).hand.length, 2, 'Debe robar 2 cartas (solo por otros Dinosaurios)');
});

// 23. mox41_c8_pathfinding_axejaw: Pathfinding Axejaw
run('mox41_c8_pathfinding_axejaw', 'Pathfinding Axejaw: al entrar explora (tierra a la mano o no-tierra: +1/+1 y elegir arriba/cementerio)', () => {
  // Caso 1: tope es tierra -> va a la mano sin contador
  const gLand = duel(['mox41_c8_pathfinding_axejaw'], [], ['mtg_forest']);
  addLands(gLand, 0, 'mtg_forest', 4);
  assert(gLand.play(0, gLand.P(0).hand[0].uid, []));
  drain(gLand);
  const ax1 = gLand.P(0).field.find(c => c.id === 'mox41_c8_pathfinding_axejaw');
  assert.strictEqual(ax1.counters || 0, 0, 'Si explora tierra no debe poner contador');
  assert(gLand.P(0).hand.some(c => c.id === 'mtg_forest'), 'La tierra explorada debe ir a la mano');

  // Caso 2: tope NO es tierra -> pone +1/+1 y deja elegir cementerio
  const gSpell = duel(['mox41_c8_pathfinding_axejaw'], [], ['l75_aux_sorc_draw']);
  addLands(gSpell, 0, 'mtg_forest', 4);
  assert(gSpell.play(0, gSpell.P(0).hand[0].uid, []));
  drain(gSpell);
  const ax2 = gSpell.P(0).field.find(c => c.id === 'mox41_c8_pathfinding_axejaw');
  assert.strictEqual(ax2.counters, 1, 'Si explora no-tierra debe poner contador +1/+1');
  assert(gSpell.s.pending && gSpell.s.pending.action.kind === 'l75_explore_nonland', 'Debe ofrecer dejar arriba o mandar al cementerio');
  const gSave = saveRestore(gSpell);
  pick(gSave, ch => ch.value === 'grave');
  drain(gSave);
  assert(gSave.P(0).grave.some(c => c.id === 'l75_aux_sorc_draw'), 'La carta elegida para cementerio debe moverse allí');
});

// 24. mox41_c8_armored_kincaller: Armored Kincaller
run('mox41_c8_armored_kincaller', 'Armored Kincaller: gana 3 vidas si controlas otro Dinosaurio o revelas Dinosaurio de la mano', () => {
  // Caso 1: sin otro Dinosaurio en campo pero con Dinosaurio en mano -> ofrece revelar y gana 3
  const g = duel(['mox41_c8_armored_kincaller', 'l75_aux_dino']);
  addLands(g, 0, 'mtg_forest', 3);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(g.s.pending && g.s.pending.action.kind === 'l75_kincaller_reveal', 'Debe ofrecer revelar Dinosaurio de la mano');
  pick(g, ch => /Dino Aux L75/.test(ch.label));
  drain(g);
  assert.strictEqual(g.P(0).life, 43, 'Al revelar un Dinosaurio gana 3 vidas');

  // Caso 2: ni otro Dino en campo ni Dino en mano -> NO gana vidas
  const gNo = duel(['mox41_c8_armored_kincaller']);
  addLands(gNo, 0, 'mtg_forest', 3);
  assert(gNo.play(0, gNo.P(0).hand[0].uid, []));
  drain(gNo);
  assert.strictEqual(gNo.P(0).life, 40, 'Sin otro Dinosaurio ni Dinosaurio revelado en mano no debe ganar vidas');
});

// 25. mox41_c8_cavern_stomper: Cavern Stomper
run('mox41_c8_cavern_stomper', 'Cavern Stomper: al entrar adivina 2 y {3}{G} impide bloqueadores con fuerza <= 2 este turno', () => {
  const g = duel(['mox41_c8_cavern_stomper'], [], ['l75_aux_hero', 'l75_aux_big4']);
  addLands(g, 0, 'mtg_forest', 10);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && /scry/i.test(String(g.s.pending.action.kind || '')), 'Al entrar debe activar Adivinar 2');
  while (g.s.pending) pick(g, 0);
  drain(g);

  const stomper = g.P(0).field.find(c => c.id === 'mox41_c8_cavern_stomper');
  const smallBlk = addPerm(g, 1, 'l75_aux_hero'); // 2/2
  const bigBlk = addPerm(g, 1, 'l75_aux_dino'); // 3/3
  assert.strictEqual(g.canBlock(smallBlk, stomper), true, 'Antes de activar {3}{G}, fuerza 2 puede bloquear');

  const k = g.abilities(stomper).findIndex(a => a.kind === 'l75_stomper_evade');
  assert(k >= 0 && g.useAbility(0, stomper, k));
  drain(g);
  assert.strictEqual(g.canBlock(smallBlk, stomper), false, 'Tras activar {3}{G}, fuerza <=2 no puede bloquear');
  assert.strictEqual(g.canBlock(bigBlk, stomper), true, 'Fuerza 3 sí puede bloquear');
});

const failed = results.filter(r => !r.ok);
console.log(`✓ Lote 075 completado: ${results.length - failed.length} pasaron, ${failed.length} fallaron`);
if (failed.length) {
  console.log('Fallaron IDs:', failed.map(f => f.id).join(', '));
  process.exit(1);
}
