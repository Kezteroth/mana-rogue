/* Suite de auditoría individual v0.2.79 — 25 últimas cartas de C11: Smaug (cierre del sobre). */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 89000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_mountain');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_mountain');
  const g = new Duel({ seed: 79, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.P(0).ai = false;
  g.P(1).ai = false;
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_mountain')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 35 - p1Lib.length)).fill('mtg_mountain')).map(id => mkCard(id, 1));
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

function pick(g, pred) {
  const q = g.s.pending;
  assert(q, 'Se esperaba una decisión pendiente');
  if (q.type === 'pick') {
    const k = q.ok.findIndex(Boolean);
    assert(k >= 0, 'Sin opción legal en pick');
    assert(g.choose(k));
    return;
  }
  const idx = q.choices.findIndex(ch => !ch.disabled && pred(ch));
  assert(idx >= 0, 'No se encontró opción: ' + q.choices.map(c => c.label).join(' | '));
  assert(g.choose(idx));
}

function drain(g) {
  for (let i = 0; i < 60; i++) {
    g.flush();
    if (!g.s.pending) return;
    if (g.s.pending.type === 'pick') {
      pick(g, () => true);
      continue;
    }
    const chs = g.s.pending.choices.map((c, k) => ({ c, k })).filter(x => !x.c.disabled);
    assert(chs.length > 0, 'Todas las opciones están deshabilitadas');
    chs.sort((a, b) => (b.c.score || 0) - (a.c.score || 0));
    assert(g.choose(chs[0].k));
  }
  assert(!g.s.pending, 'Bucle o decisión sin resolver');
}

const results = [];
function run(id, label, fn) {
  try {
    assert(C[id], 'Falta definición de ' + id);
    fn();
    results.push({ id, ok: true });
    console.log('PASS ' + id + ' — ' + label);
  } catch (e) {
    results.push({ id, ok: false, err: e });
    console.log('FAIL ' + id + ' — ' + label + ': ' + (e && e.message ? e.message : e));
  }
}

// 1. b2_rojo_22 — Lathliss, Dragon Queen
run('b2_rojo_22', 'Lathliss, Dragon Queen: Dragón no-ficha crea Dragón 5/5 rojo volador, ficha no dispara, {1}{R} +1/+0 a Dragones y respeta blanked', () => {
  assert.strictEqual(C.b2_rojo_22.legendary, true);
  const g = duel();
  addLands(g, 0, 'mtg_mountain', 4);
  const lath = addPerm(g, 0, 'b2_rojo_22');
  const other = g.enter(0, mkCard('upd022_afr_160', 0), {}); // Red Dragon
  g.flush();
  const toks = g.creatures(0).filter(c => c.id === 'b2t_dragon');
  assert.strictEqual(toks.length, 1, 'Otro Dragón no-ficha debe disparar Lathliss creando 1 ficha b2t_dragon');
  assert.deepStrictEqual(g.stats(toks[0]), { p: 5, t: 5 });
  assert.strictEqual(g.kw(toks[0], 'flying'), true);
  assert.strictEqual(C.b2t_dragon.el, 'F');

  // Entrar una ficha Dragón NO debe disparar Lathliss de nuevo
  g.createTokens(0, 'b2t_dragon', 1);
  g.flush();
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'b2t_dragon').length, 2, 'Ficha Dragón no debe disparar Lathliss');

  // Habilidad {1}{R}: tus Dragones +1/+0
  const bear = addPerm(g, 0, 'b2_verde_06');
  assert(g.useAbility(0, { uid: lath.uid, instance: lath.instance }, 0));
  assert.strictEqual(g.stats(other).p, (C.upd022_afr_160.p || 4) + 1);
  assert.strictEqual(g.stats(bear).p, C.b2_verde_06.p, 'No Dragones no deben recibir +1/+0');

  // Blanked suprime habilidad activada y disparo
  lath.b2blankTurn = g.s.turn;
  const ab = g.abilities(lath)[0];
  assert(!g.abilityOK(lath, ab, 0), 'Lathliss en blanco no puede activar su habilidad');
  g.enter(0, mkCard('mox41_thunder_dragon', 0), {});
  g.flush();
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'b2t_dragon').length, 2, 'Blanked no dispara creación de Dragón');
});

// 2. mox41_c11_drakuseth_maw_of_flames — Drakuseth, Maw of Flames
run('mox41_c11_drakuseth_maw_of_flames', 'Drakuseth, Maw of Flames: legendaria, al atacar elige hasta 1 objetivo (4) + 2 distintos (3 c/u), respeta hexproof/ward, JSON y blanked', () => {
  assert.strictEqual(C.mox41_c11_drakuseth_maw_of_flames.legendary, true, 'Drakuseth debe ser legendaria');
  let g = duel();
  addLands(g, 0, 'mtg_mountain', 6);
  const drak = addPerm(g, 0, 'mox41_c11_drakuseth_maw_of_flames');
  const opp1 = addPerm(g, 1, 'b2_verde_06'); // 2/2
  const opp2 = addPerm(g, 1, 'mox41_mirrorwing_dragon'); // 4/5
  const hex = addPerm(g, 1, 'col_fdn_146');
  hex.tkw.push('hexproof');

  assert(g.declareAttackers(0, [drak.uid]));
  assert(g.s.pending, 'Al atacar debe abrir elección de objetivo principal');
  assert(!g.s.pending.choices.some(ch => ch.value === hex.uid), 'No debe ofrecer criatura rival con antimaleficio');

  // Guardar y restaurar a mitad de la selección
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === 'P1'); // 4 al jugador rival
  assert(g.s.pending, 'Debe preguntar por primer objetivo secundario');
  assert(!g.s.pending.choices.some(ch => ch.value === 'P1'), 'No debe permitir repetir el objetivo principal');
  pick(g, ch => ch.value === opp2.uid); // 3 a opp2
  assert(g.s.pending, 'Debe preguntar por segundo objetivo secundario');
  assert(!g.s.pending.choices.some(ch => ch.value === opp2.uid || ch.value === 'P1'), 'No debe permitir repetir objetivos');
  pick(g, ch => ch.value === opp1.uid); // 3 a opp1
  drain(g);

  assert.strictEqual(g.P(1).life, 36, 'Objetivo principal (' + g.P(1).life + ') debe recibir exactamente 4 daños');
  assert.strictEqual(g.find(opp2.uid).damage, 3, 'Segundo objetivo debe recibir 3 daños');
  assert(!g.find(opp1.uid), 'Tercer objetivo 2/2 debe morir por los 3 daños');

  // Comprueba blanked
  const g2 = duel();
  const drak2 = addPerm(g2, 0, 'mox41_c11_drakuseth_maw_of_flames');
  drak2.b2blankTurn = g2.s.turn;
  assert(g2.declareAttackers(0, [drak2.uid]));
  assert(!g2.s.pending, 'Drakuseth en blanco no debe disparar');
});

// 3. mox41_c11_blasphemous_act — Blasphemous Act
run('mox41_c11_blasphemous_act', 'Blasphemous Act: descuenta 1 por cada criatura en ambos campos (hasta R) y hace 13 daño a todas las criaturas', () => {
  const g = duel(['mox41_c11_blasphemous_act']);
  addLands(g, 0, 'mtg_mountain', 1); // Solo 1 mana rojo disponible
  for (let i = 0; i < 4; i++) addPerm(g, 0, 'b2_verde_06');
  for (let i = 0; i < 4; i++) addPerm(g, 1, 'b2_verde_06');
  const big = addPerm(g, 1, 'mox41_thunder_dragon'); // 5/5 (9 criaturas total -> 8+1 = 9 -> cuesta 0+R = R)
  const ind = addPerm(g, 0, 'col_fdn_146');
  ind.tkw.push('indestructible');
  const cost = g.spellCost(0, C.mox41_c11_blasphemous_act, { zone: 'hand', targets: [] });
  assert.strictEqual(cost.g, 0, 'Con 9 criaturas en campo, el coste genérico debe bajar de 8 a 0');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(!g.find(big.uid), 'Criatura normal debe morir por 13 daños');
  assert(g.find(ind.uid) && g.find(ind.uid).damage === 13, 'Indestructible sobrevive con 13 daños marcados');
});

// 4. mox41_magmaquake — Magmaquake
run('mox41_magmaquake', 'Magmaquake: instantáneo {X}{R}{R} daña X a todas las criaturas sin volar en ambos campos y respeta voladoras', () => {
  const g = duel(['mox41_magmaquake']);
  addLands(g, 0, 'mtg_mountain', 5); // X = 3 + RR
  const g1 = addPerm(g, 0, 'b2_verde_06');
  const g2 = addPerm(g, 1, 'b2_verde_06');
  const fly = addPerm(g, 1, 'mox41_thunder_dragon');
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  assert(g.playable(0, g.P(0).hand[0].uid), 'Magmaquake es instantáneo');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  pick(g, ch => /X = 3\b/.test(ch.label));
  drain(g);
  assert(!g.find(g1.uid) && !g.find(g2.uid), 'Criaturas sin volar deben recibir 3 daños y morir');
  assert.strictEqual(fly.damage, 0, 'Criatura con volar no debe recibir daño de Magmaquake');
});

// 5. c35_ruby_medallion — Ruby Medallion
run('c35_ruby_medallion', 'Ruby Medallion: reduce {1} en hechizos rojos, apila, no reduce hechizos no rojos y respeta blanked', () => {
  const g = duel();
  const m1 = addPerm(g, 0, 'c35_ruby_medallion');
  const redSpell = C.mox41_c11_dragonhawk_fate_s_tempest; // {3}{R}{R}
  const greenSpell = C.b2_verde_06; // {1}{G}
  const c1 = g.spellCost(0, redSpell, { zone: 'hand', targets: [] });
  assert.strictEqual(c1.g, 2);
  assert.deepStrictEqual(c1.c, ['F', 'F'], 'No debe reducir pips de color rojo');
  const cg = g.spellCost(0, greenSpell, { zone: 'hand', targets: [] });
  assert.strictEqual(cg.g, 1, 'No debe reducir hechizos verdes');

  const m2 = addPerm(g, 0, 'c35_ruby_medallion');
  assert.strictEqual(g.spellCost(0, redSpell, { zone: 'hand', targets: [] }).g, 1, 'Dos Medallions reducen {2}');

  m1.b2blankTurn = g.s.turn;
  assert.strictEqual(g.spellCost(0, redSpell, { zone: 'hand', targets: [] }).g, 2, 'Ruby Medallion en blanco no debe reducir coste');
});

// 6. mox41_thunder_dragon — Thunder Dragon
run('mox41_thunder_dragon', 'Thunder Dragon: ETB hace 3 daños a cada criatura sin volar de ambos bandos y respeta voladoras', () => {
  const g = duel(['mox41_thunder_dragon']);
  addLands(g, 0, 'mtg_mountain', 7);
  const ownWalk = addPerm(g, 0, 'b2_verde_06');
  const oppWalk = addPerm(g, 1, 'b2_verde_06');
  const oppFly = addPerm(g, 1, 'mox41_mirrorwing_dragon');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(!g.find(ownWalk.uid) && !g.find(oppWalk.uid), 'Criaturas sin volar de ambos jugadores deben morir');
  assert.strictEqual(oppFly.damage, 0, 'Voladora no debe recibir daño');
});

// 7. mox41_hellkite_tyrant — Hellkite Tyrant
run('mox41_hellkite_tyrant', 'Hellkite Tyrant: al hacer daño de combate roba artefactos preservando propietario y mareo, gana con 20+ en mantenimiento y respeta blanked', () => {
  const g = duel();
  const ht = addPerm(g, 0, 'mox41_hellkite_tyrant');
  const oppArt = addPerm(g, 1, 'c35_ruby_medallion');
  const oppCreArt = addPerm(g, 1, 'b2_verde_06');
  oppCreArt.artifactUntil = true; // simular criatura artefacto

  assert(g.declareAttackers(0, [ht.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);

  const stolen = g.find(oppArt.uid);
  assert(stolen && stolen.pl === 0, 'Debe ganar el control de los artefactos del defensor');
  assert.strictEqual(stolen.owner, 1, 'Debe conservar al propietario original');
  const stolenCre = g.find(oppCreArt.uid);
  assert(stolenCre && stolenCre.pl === 0 && stolenCre.sick === true, 'Criatura artefacto robada debe entrar con mareo de invocación');

  // 19 artefactos en mantenimiento no ganan
  for (let i = 0; i < 17; i++) addPerm(g, 0, 'ct_treasure', { token: true });
  assert.strictEqual(g.P(0).field.filter(x => g.permanentType(x, 'artifact')).length, 19);
  g.startTurn(0);
  drain(g);
  assert.strictEqual(g.s.winner, null, 'Con 19 artefactos no debe ganar');

  // 20 artefactos con Hellkite en blanco tampoco gana; sin blanked gana
  addPerm(g, 0, 'ct_treasure', { token: true });
  ht.b2blankTurn = g.s.turn + 1;
  g.startTurn(0);
  drain(g);
  assert.strictEqual(g.s.winner, null, 'Hellkite en blanco en mantenimiento no debe ganar');

  g.startTurn(0);
  drain(g);
  assert.strictEqual(g.s.winner, 0, 'Con 20+ artefactos en mantenimiento debe ganar la partida');
});

// 8. mox41_mirrorwing_dragon — Mirrorwing Dragon
run('mox41_mirrorwing_dragon', 'Mirrorwing Dragon: copia instantáneos/conjuros lanzados sobre él solo para cada otra criatura del lanzador elegible; respeta blanked y múltiples objetivos', () => {
  const g = duel(['mox41_c11_spit_flame'], ['mox41_c11_spit_flame']);
  addLands(g, 0, 'mtg_mountain', 6);
  addLands(g, 1, 'mtg_mountain', 6);
  const mw = addPerm(g, 0, 'mox41_mirrorwing_dragon'); // 4/5
  const ally1 = addPerm(g, 0, 'upd022_afr_160'); // 4/4 -> morirá si recibe 4 daños
  const allyShroud = addPerm(g, 0, 'b2_verde_06');
  allyShroud.tkw.push('shroud'); // no elegible para objetivo
  const oppCre = addPerm(g, 1, 'upd022_lizard'); // 2/2 -> rival sí se copia sobre oppCre si rival lanza Spit Flame!

  // Jugador 0 lanza Spit Flame haciendo objetivo SOLO a su Mirrorwing
  assert(g.play(0, g.P(0).hand[0].uid, [mw.uid]));
  drain(g);
  assert.strictEqual(mw.damage, 4, 'El hechizo original hace 4 daños a Mirrorwing');
  assert(!g.find(ally1.uid), 'La copia debe hacer 4 daños a otra criatura controlada por el lanzador');
  assert(g.find(allyShroud.uid), 'No debe copiarse para criaturas que el hechizo no puede hacer objetivo');
  assert.strictEqual(oppCre.damage, 0, 'No debe copiarse para criaturas que el lanzador NO controla');

  // Ahora Mirrorwing sin daño previo, el rival (pl=1) lanza Spit Flame haciendo objetivo a Mirrorwing
  mw.damage = 0;
  oppCre.damage = 0;
  g.s.active = 1;
  g.s.prio = 1;
  g.s.phase = 'main1';
  assert(g.play(1, g.P(1).hand[0].uid, [mw.uid]));
  drain(g);
  assert.strictEqual(oppCre.damage, 4, 'Al lanzar el rival sobre Mirrorwing, el rival copia el hechizo sobre sus propias criaturas');
  assert.strictEqual(mw.damage, 4, 'Original resuelve después de la copia sobre Mirrorwing');

  // En blanco no copia
  mw.damage = 0;
  mw.b2blankTurn = g.s.turn;
  const ally2 = addPerm(g, 0, 'b2_verde_06');
  g.P(0).hand.push(mkCard('mox41_c11_spit_flame', 0));
  g.s.active = 0;
  g.s.prio = 0;
  assert(g.play(0, g.P(0).hand[0].uid, [mw.uid]));
  drain(g);
  assert(g.find(ally2.uid), 'Mirrorwing en blanco no debe copiar hechizos');
});

// 9. mox41_siege_dragon — Siege Dragon
run('mox41_siege_dragon', 'Siege Dragon: ETB destruye Muros rivales respetando indestructible; al atacar sin Muros hace 2 a no-voladoras rivales; respeta blanked', () => {
  const g = duel();
  const wallSoft = addPerm(g, 1, 'c7t_wall04');
  const wallInd = addPerm(g, 1, 'c7t_wall04');
  wallInd.tkw.push('indestructible');
  const siege = g.enter(0, mkCard('mox41_siege_dragon', 0), {});
  siege.sick = false;
  drain(g);
  assert(!g.find(wallSoft.uid), 'ETB debe destruir Muros rivales');
  assert(g.find(wallInd.uid), 'ETB debe respetar indestructible en Muros');

  const oppGround = addPerm(g, 1, 'b2_verde_06');
  const oppFly = addPerm(g, 1, 'mox41_mirrorwing_dragon');
  // Mientras el rival tenga el Muro indestructible, atacar NO hace los 2 daños
  assert(g.declareAttackers(0, [siege.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(oppGround.damage, 0, 'Con Muro rival no debe hacer 2 daños al atacar');

  // Quitamos el Muro rival y atacamos en el siguiente turno
  g.die([g.find(wallInd.uid)]);
  g.s.turn++;
  g.s.active = 0;
  g.s.phase = 'main1';
  siege.tapped = false;
  assert(g.declareAttackers(0, [siege.uid]));
  drain(g);
  assert(!g.find(oppGround.uid), 'Sin Muros rivales, criatura sin volar 2/2 debe morir');
  assert.strictEqual(oppFly.damage, 0, 'Voladora rival no recibe daño');
});

// 10. mox41_scourge_of_the_throne — Scourge of the Throne
run('mox41_scourge_of_the_throne', 'Scourge of the Throne: Dethrone (+1/+1), primer ataque contra líder en vida endereza solo atacantes y añade combate extra', () => {
  const g = duel();
  g.P(0).life = 30;
  g.P(1).life = 40;
  const sc = addPerm(g, 0, 'mox41_scourge_of_the_throne');
  const otherAtk = addPerm(g, 0, 'b2_verde_06');
  const bystander = addPerm(g, 0, 'b2_verde_06');
  bystander.tapped = true; // no ataca, debe seguir girada

  assert(g.declareAttackers(0, [sc.uid, otherAtk.uid]));
  drain(g);
  assert.strictEqual(sc.counters, 1, 'Dethrone debe poner un contador +1/+1');
  assert.strictEqual(sc.tapped, false, 'Debe enderezar al propio atacante');
  assert.strictEqual(otherAtk.tapped, false, 'Debe enderezar a los demás atacantes');
  assert.strictEqual(bystander.tapped, true, 'Criaturas que no atacaron NO deben enderezarse');
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.s.phase, 'combat', 'Debe conceder una fase de combate adicional');
  assert.strictEqual(g.s.step, 'attack');

  // Segundo combate en el mismo turno vuelve a disparar Dethrone (+1/+1 -> 2), pero NO da otro combate extra
  g.P(1).life = 50;
  assert(g.declareAttackers(0, [sc.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.s.phase, 'main2', 'Solo funciona la primera vez que ataca cada turno');
  assert.strictEqual(sc.counters, 2, 'Dethrone sí vuelve a disparar en el segundo combate');

  // Blanked suprime tanto Dethrone como el enderezar atacantes
  g.s.turn++;
  g.s.active = 0;
  g.s.phase = 'main1';
  sc.tapped = false;
  sc.b2blankTurn = g.s.turn;
  assert(g.declareAttackers(0, [sc.uid]));
  assert.strictEqual(sc.counters, 2, 'En blanco no dispara Dethrone');
  assert.strictEqual(sc.tapped, true, 'En blanco no endereza atacantes');
});

// 11. mox41_c11_scourge_of_valkas — Scourge of Valkas
run('mox41_c11_scourge_of_valkas', 'Scourge of Valkas: dispara consigo y con otro Dragón eligiendo cualquier objetivo con origen=entrante y habilidad {R}: +1/+0', () => {
  const g = duel();
  addLands(g, 0, 'mtg_mountain', 3);
  const sc = g.enter(0, mkCard('mox41_c11_scourge_of_valkas', 0), {});
  g.flush();
  assert(g.s.pending, 'Al entrar debe permitir elegir cualquier objetivo');
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Con 1 Dragón hace 1 daño a cualquier objetivo');

  // Otro Dragón con vínculo vital entra bajo control -> ese Dragón entrante hace 2 daños con lifelink!
  const other = mkCard('upd022_tdc_214', 0);
  const ent = g.enter(0, other, {});
  ent.tkw.push('lifelink');
  g.flush();
  assert(g.s.pending, 'Otro Dragón que entra debe disparar Scourge of Valkas');
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 37, 'Con 2 Dragones debe hacer 2 daños');
  assert.strictEqual(g.P(0).life, 42, 'El Dragón entrante es la fuente del daño (aplica su vínculo vital)');

  // Habilidad {R}: +1/+0 hasta fin de turno
  assert(g.useAbility(0, { uid: sc.uid, instance: sc.instance }, 0));
  assert.deepStrictEqual(g.stats(sc), { p: 5, t: 4 });

  // Blanked suprime habilidad y trigger
  sc.b2blankTurn = g.s.turn;
  assert(!g.abilityOK(sc, g.abilities(sc)[0], 0));
  g.enter(0, mkCard('mox41_thunder_dragon', 0), {});
  g.flush();
  assert(!g.s.pending, 'Blanked no dispara por entrada de otros Dragones');
});

// 12. mox41_flameshadow_conjuring — Flameshadow Conjuring
run('mox41_flameshadow_conjuring', 'Flameshadow Conjuring: dispara por cada copia no-blanked, sobrevive JSON, crea ficha con prisa y la exilia al paso final con exileFromPlay', () => {
  let g = duel();
  addLands(g, 0, 'mtg_mountain', 4);
  const fs1 = addPerm(g, 0, 'mox41_flameshadow_conjuring');
  const fs2 = addPerm(g, 0, 'mox41_flameshadow_conjuring');

  // Con 2 Flameshadow activas, entran 2 disparadores independientes
  g.enter(0, mkCard('b2_verde_06', 0), {});
  g.flush();
  assert(g.s.pending, 'Primera Flameshadow debe preguntar si pagar {R}');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === true);
  g.flush();
  assert(g.s.pending, 'Segunda Flameshadow también debe preguntar si pagar {R}');
  pick(g, ch => ch.value === true);
  drain(g);

  const bears = g.creatures(0).filter(c => c.id === 'b2_verde_06');
  assert.strictEqual(bears.length, 3, 'Debe haber original + 2 fichas copia');
  assert.strictEqual(bears.filter(c => c.token && g.kw(c, 'haste')).length, 2, 'Ambas fichas deben tener prisa');

  g.endTurn(0);
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'b2_verde_06').length, 1, 'Ambas fichas deben exiliarse en el próximo paso final');

  // En blanco no dispara (reobtener referencias tras Duel.restore)
  for (const fsCard of g.P(0).field.filter(c => c.id === 'mox41_flameshadow_conjuring')) {
    fsCard.b2blankTurn = g.s.turn;
  }
  g.enter(0, mkCard('upd022_lizard', 0), {});
  g.flush();
  assert(!g.s.pending, 'Flameshadow Conjuring en blanco no debe disparar');
});

// 13. mox41_c11_dragon_tempest — Dragon Tempest
run('mox41_c11_dragon_tempest', 'Dragon Tempest: voladora gana prisa y Dragón entrante es la fuente del daño X (vínculo vital y Rebatir)', () => {
  const g = duel();
  addPerm(g, 0, 'mox41_c11_dragon_tempest');
  addPerm(g, 0, 'upd022_afr_160'); // ya 1 Dragón en campo
  const opp = addPerm(g, 1, 'b2_verde_06');
  opp.mech = Object.assign({}, C.b2_verde_06.mech);

  const d = g.enter(0, mkCard('mox41_thunder_dragon', 0), {});
  d.tkw.push('lifelink');
  g.flush();
  assert.strictEqual(g.kw(d, 'haste'), true, 'Voladora que entra debe ganar prisa');
  assert(g.s.pending, 'Dragón que entra debe pedir objetivo para daño X');
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Con 2 Dragones debe hacer 2 daños al objetivo');
  assert.strictEqual(g.P(0).life, 42, 'La fuente del daño es el Dragón entrante (su vínculo vital gana 2 vidas)');
});

// 14. mox41_c11_spit_flame — Spit Flame
run('mox41_c11_spit_flame', 'Spit Flame: 4 daños solo a criatura y dispara por cada copia en el cementerio al entrar un Dragón', () => {
  let g = duel(['mox41_c11_spit_flame']);
  addLands(g, 0, 'mtg_mountain', 6);
  const foe = addPerm(g, 1, 'mox41_mirrorwing_dragon'); // 4/5
  assert(!g.legal(0, C.mox41_c11_spit_flame, 0, []).includes('P1'), 'Spit Flame solo hace objetivo a criaturas');
  assert(g.play(0, g.P(0).hand[0].uid, [foe.uid]));
  drain(g);
  assert.strictEqual(foe.damage, 4);

  // Ponemos una segunda Spit Flame en el cementerio
  g.P(0).grave.push(mkCard('mox41_c11_spit_flame', 0));
  assert.strictEqual(g.P(0).grave.filter(c => c.id === 'mox41_c11_spit_flame').length, 2);

  g.enter(0, mkCard('upd022_afr_160', 0), {});
  g.flush();
  assert(g.s.pending, 'Primera Spit Flame debe preguntar');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === true);
  g.flush();
  assert(g.s.pending, 'Segunda Spit Flame también debe preguntar por separado');
  pick(g, ch => ch.value === true);
  drain(g);

  assert.strictEqual(g.P(0).hand.filter(c => c.id === 'mox41_c11_spit_flame').length, 2, 'Ambas copias deben volver pagando {R} por cada una');
  assert.strictEqual(g.P(0).grave.filter(c => c.id === 'mox41_c11_spit_flame').length, 0);
});

// 15. mox41_rain_of_riches — Rain of Riches
run('mox41_rain_of_riches', 'Rain of Riches: ETB crea 2 Tesoros y el primer hechizo con maná de Tesoro cada turno tiene Cascada (sobrevive JSON y respeta blanked)', () => {
  let g = duel(
    ['mox41_rain_of_riches', 'mox41_ran_and_shaw', 'b2_verde_06', 'mox41_c11_spit_flame'],
    [],
    ['mtg_mountain', 'b2_verde_06', 'mtg_mountain']
  );
  addLands(g, 0, 'mtg_mountain', 8);
  const foe = addPerm(g, 1, 'mox41_mirrorwing_dragon');

  // Lanzar Rain of Riches crea 2 Tesoros
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 2, 'Rain of Riches debe crear 2 Tesoros al entrar');

  // Lanzar un hechizo de coste 2 sin usar Tesoro NO consume la Cascada del turno
  const bearHand = g.P(0).hand.find(c => c.id === 'b2_verde_06');
  g.P(0).manaPool = { V: 1 }; // paga con tierra+pool, sin Tesoro (las tierras están enderezadas, añadimos Bosque)
  addLands(g, 0, 'mtg_forest', 2);
  assert(g.play(0, bearHand.uid, []));
  drain(g);
  assert(!g.P(0).l79RainTurn, 'Hechizo sin maná de Tesoro no debe gastar Rain of Riches');

  // Girar todas las Montañas para forzar pago del hechizo de coste {3}{R}{R} usando el Tesoro
  for (const l of g.lands(0)) l.tapped = true;
  g.P(0).manaPool = { F: 4 }; // necesita 1 Tesoro para pagar {3}{F}{F} = 5 MV!
  const ranHand = g.P(0).hand.find(c => c.id === 'mox41_ran_and_shaw');
  assert(g.play(0, ranHand.uid, []));
  g.flush();
  assert(g.s.pending && g.s.pending.action && g.s.pending.action.kind === 'l79_cascade_cast', 'El primer hechizo pagado con Tesoro debe disparar Cascada');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === true); // lanza b2_verde_06 gratis por Cascada!
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'b2_verde_06').length, 2, 'La carta encontrada por Cascada debe lanzarse gratis');

  // El segundo hechizo con Tesoro en el mismo turno NO tiene Cascada
  g.P(0).manaPool = { F: 2 }; // 2F + 2.º Tesoro = {2}{F} para Spit Flame
  const spitHand = g.P(0).hand.find(c => c.id === 'mox41_c11_spit_flame');
  assert(g.play(0, spitHand.uid, [foe.uid]));
  drain(g);
  assert.strictEqual(g.P(0).exile.length, 0, 'Segundo hechizo con Tesoro en el turno no debe volver a hacer Cascada');
});

// 16. upd022_clb_207 — Wrathful Red Dragon
run('upd022_clb_207', 'Wrathful Red Dragon: cuando un Dragón propio recibe daño hace ese daño a cualquier objetivo no-Dragón y sobrevive guardar/cargar', () => {
  let g = duel();
  const wr = addPerm(g, 0, 'upd022_clb_207');
  const otherD = addPerm(g, 1, 'upd022_afr_160');
  const nonD = addPerm(g, 1, 'b2_verde_06');
  g.hurt(wr, 5, false, 1, null);
  g.flush();
  assert(!g.find(wr.uid), 'Daño letal sigue disparando');
  assert(g.s.pending, 'Debe abrir elección de objetivo');
  assert(!g.s.pending.choices.some(ch => ch.value === otherD.uid), 'Nunca debe ofrecer Dragones como objetivo');
  assert(g.s.pending.choices.some(ch => ch.value === nonD.uid) && g.s.pending.choices.some(ch => ch.value === 'P1'));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 35);
});

// 17. mox41_c11_nogi_draco_zealot — Nogi, Draco-Zealot
run('mox41_c11_nogi_draco_zealot', 'Nogi, Draco-Zealot: legendaria, reduce {1} hechizos Dragón (respeta blanked), al atacar con 3+ Dragones se vuelve Dragón 5/5 base volador', () => {
  assert.strictEqual(C.mox41_c11_nogi_draco_zealot.legendary, true, 'Nogi debe ser legendaria');
  const g = duel();
  const nogi = addPerm(g, 0, 'mox41_c11_nogi_draco_zealot');
  const dragonSpec = C.mox41_c11_dragonhawk_fate_s_tempest; // {3}{R}{R}
  assert.strictEqual(g.spellCost(0, dragonSpec, { zone: 'hand', targets: [] }).g, 2);

  nogi.b2blankTurn = g.s.turn;
  assert.strictEqual(g.spellCost(0, dragonSpec, { zone: 'hand', targets: [] }).g, 3, 'Nogi en blanco no reduce hechizos de Dragón');

  // Con solo 2 Dragones no se transforma al atacar
  addPerm(g, 0, 'upd022_afr_160');
  addPerm(g, 0, 'mox41_thunder_dragon');
  g.s.turn++;
  g.s.active = 0;
  g.s.phase = 'main1';
  assert(g.declareAttackers(0, [nogi.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(nogi), { p: 3, t: 3 }, 'Con 2 Dragones Nogi sigue 3/3');
  assert.strictEqual(g.hasType(nogi, 'Dragón'), false);

  // Con 3+ Dragones se convierte en Dragón 5/5 base volador hasta fin de turno
  g.endTurn(0); drain(g);
  g.s.turn++; g.s.active = 0; g.s.phase = 'main1'; nogi.tapped = false;
  addPerm(g, 0, 'mox41_mirrorwing_dragon');
  assert(g.declareAttackers(0, [nogi.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(nogi), { p: 5, t: 5 }, 'Con 3+ Dragones Nogi pasa a ser base 5/5 (no +2/+2)');
  assert.strictEqual(g.kw(nogi, 'flying'), true, 'Gana volar hasta fin de turno');
  assert.strictEqual(g.hasType(nogi, 'Dragón'), true, 'Se convierte en Dragón hasta fin de turno');
  assert.strictEqual(g.hasType(nogi, 'Kóbold'), false, 'Pierde Kóbold mientras sea solo Dragón hasta fin de turno');

  // En limpieza revierte a Kóbold Chamán 3/3 sin volar
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert(g.endTurn(0));
  drain(g);
  assert.deepStrictEqual(g.stats(nogi), { p: 3, t: 3 });
  assert.strictEqual(g.hasType(nogi, 'Dragón'), false);
  assert.strictEqual(g.hasType(nogi, 'Kóbold'), true);
  assert.strictEqual(g.kw(nogi, 'flying'), false);
});

// 18. c35_cavern_hoard_dragon — Cavern-Hoard Dragon
run('c35_cavern_hoard_dragon', 'Cavern-Hoard Dragon: reduce coste por artefactos rivales, vuela/arrolla/prisa, crea Tesoros al golpear y respeta blanked', () => {
  const g = duel();
  for (let i = 0; i < 4; i++) addPerm(g, 1, 'ct_treasure', { token: true });
  assert.strictEqual(g.spellCost(0, C.c35_cavern_hoard_dragon, { zone: 'hand', targets: [] }).g, 3, '7 - 4 = 3 genérico');
  const chd = addPerm(g, 0, 'c35_cavern_hoard_dragon');
  assert(g.kw(chd, 'flying') && g.kw(chd, 'trample') && g.kw(chd, 'haste'));
  assert(g.declareAttackers(0, [chd.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 4, 'Debe crear 1 Tesoro por artefacto rival');

  chd.b2blankTurn = g.s.turn + 1;
  g.s.turn++; g.s.active = 0; g.s.phase = 'main1'; chd.tapped = false;
  assert(g.declareAttackers(0, [chd.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 4, 'Blanked no debe crear Tesoros al golpear');
});

// 19. mox41_c11_dragonhawk_fate_s_tempest — Dragonhawk, Fate's Tempest
run('mox41_c11_dragonhawk_fate_s_tempest', 'Dragonhawk, Fate\'s Tempest: legendaria, exilia X (criaturas p>=4) al entrar y atacar, jugables hasta tu próximo paso final y hace 2 por cada aún exiliada', () => {
  assert.strictEqual(C.mox41_c11_dragonhawk_fate_s_tempest.legendary, true, 'Dragonhawk debe ser legendaria');
  let g = duel([], [], ['b2_verde_06', 'mtg_mountain', 'upd022_afr_160', 'mox41_c11_spit_flame']);
  addLands(g, 0, 'mtg_forest', 2);
  addPerm(g, 0, 'b2_verde_06'); // fuerza 2 -> no cuenta para X
  const handBefore = g.P(0).hand.length;
  const dh = g.enter(0, mkCard('mox41_c11_dragonhawk_fate_s_tempest', 0), {}); // 5/5 -> X = 1
  dh.sick = false;
  drain(g);

  assert.strictEqual(g.P(0).hand.length, handBefore, 'No debe robar carta; debe exiliar');
  assert.strictEqual(g.P(0).exile.length, 1, 'Con 1 criatura fuerza >= 4 debe exiliar 1 carta');
  const ex0 = g.P(0).exile[0];
  assert(g.canExternal(0, ex0.uid, 'exile'), 'La carta exiliada debe poder jugarse desde el exilio este turno');

  // Guardar/cargar con el trigger diferido de Dragonhawk y jugarla desde exilio
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  assert(g.castExternal(0, ex0.uid, 'exile'));
  drain(g);
  assert.strictEqual(g.P(0).exile.length, 0);

  // En el paso final, si se jugó la exiliada (0 siguen exiliadas), hace 0 daños
  g.endTurn(0);
  drain(g);
  assert.strictEqual(g.P(1).life, 40, 'Si 0 cartas siguen exiliadas al paso final, hace 0 daños');

  // Turno 5 (jugador 0 otra vez): tiene Dragonhawk (5/5) + otro bicho 4+ (p=4) -> al atacar exilia 2!
  g.s.turn = 5; g.s.active = 0; g.s.phase = 'main1'; dh.tapped = false;
  addPerm(g, 0, 'upd022_afr_160'); // 4/4 -> total 2 criaturas fuerza >= 4
  assert(g.declareAttackers(0, [dh.uid]));
  drain(g);
  assert.strictEqual(g.P(0).exile.length, 2, 'Al atacar con 2 criaturas p>=4 debe exiliar 2 cartas');
  // Matamos a Dragonhawk antes del paso final: la habilidad retrasada igualmente hace 2*2=4 daños
  g.die([dh]);
  g.s.phase = 'main2';
  g.endTurn(0);
  drain(g);
  assert.strictEqual(g.P(1).life, 36, 'Al comenzar el paso final debe hacer 2 daños al rival por cada carta aún exiliada (incluso si Dragonhawk murió)');
});

// 20. col_fdn_97 — Twinflame Tyrant
run('col_fdn_97', 'Twinflame Tyrant: dobla daño propio al rival y sus criaturas (combate y hechizo), apila x4, no dobla autodaño ni daño recibido y respeta blanked', () => {
  const g = duel(['mox41_c11_spit_flame']);
  addLands(g, 0, 'mtg_mountain', 4);
  const t1 = addPerm(g, 0, 'col_fdn_97');
  const foe = addPerm(g, 1, 'mox41_c11_drakuseth_maw_of_flames'); // 7/7
  assert(g.play(0, g.P(0).hand[0].uid, [foe.uid])); // 4 * 2 = 8 -> mata 7/7
  drain(g);
  assert(!g.find(foe.uid), 'Debe doblar daño no de combate a criatura rival');

  // 2 Twinflame Tyrant -> x4 daño de combate al rival (3 * 4 = 12 cada uno = 24!)
  const t2 = addPerm(g, 0, 'col_fdn_97');
  t2.b2blankTurn = g.s.turn; // uno blanked -> sigue x2 (solo t1 activo -> 3 * 2 + 3 * 2 = 12)
  assert(g.declareAttackers(0, [t1.uid, t2.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.P(1).life, 28, 'Con 1 Twinflame activo: 6 + 6 = 12 daños de combate');

  // Ambos activos -> x4
  g.s.turn++; g.s.active = 0; g.s.phase = 'main1'; t1.tapped = false; t2.tapped = false;
  assert(g.declareAttackers(0, [t1.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.P(1).life, 16, 'Con 2 Twinflame activos: 3 * 4 = 12 daños de combate');

  // Daño al propio jugador 0 (autodaño o daño rival) NO se dobla
  g.damageToPlayer(0, 3, 1, addPerm(g, 1, 'b2_verde_06'));
  g.damageToPlayer(0, 2, 0, t1);
  assert.strictEqual(g.P(0).life, 35, 'No debe doblar autodaño ni daño recibido');
});

// 21. upd022_eoe_148 — Nova Hellkite
run('upd022_eoe_148', 'Nova Hellkite: Warp {2}{R} hace 1 daño al entrar, exilia al paso final y permite relanzarlo en turno posterior sin volver a exiliarse', () => {
  let g = duel(['upd022_eoe_148']);
  g.P(0).manaPool = { F: 3 };
  const foe = addPerm(g, 1, 'mox41_mirrorwing_dragon');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  if (g.s.pending && g.s.pending.choices.some(ch => ch.value === 'warp')) {
    pick(g, ch => ch.value === 'warp');
  }
  pick(g, ch => ch.value === foe.uid);
  drain(g);
  const nh = g.creatures(0).find(c => c.id === 'upd022_eoe_148');
  assert(nh && foe.damage === 1, 'Debe hacer 1 daño a criatura objetivo rival');

  g.endTurn(0);
  drain(g);
  assert(!g.find(nh.uid) && g.P(0).exile.some(x => x.uid === nh.uid), 'Con Warp debe exiliarse en el paso final');
  assert(!g.canExternal(0, nh.uid, 'exile'), 'No debe poder lanzarse en el turno siguiente inmediato (rival)');

  g.s.turn += 1;
  g.s.active = 0;
  g.s.phase = 'main1';
  g.P(0).manaPool = { F: 5 };
  assert(g.canExternal(0, nh.uid, 'exile'), 'Debe poder lanzarse desde el exilio en un turno posterior');
  assert(g.castExternal(0, nh.uid, 'exile'));
  pick(g, ch => ch.value === foe.uid);
  drain(g);
  assert(g.find(nh.uid), 'Debe permanecer en el campo al relanzarlo');
  g.endTurn(0);
  drain(g);
  assert(g.find(nh.uid), 'Tras relanzarlo normal ya no vuelve a exiliarse');
});

// 22. mox41_ran_and_shaw — Ran and Shaw
run('mox41_ran_and_shaw', 'Ran and Shaw: Firebending 2 persiste hasta fin de combate, ETB copia no legendaria solo al lanzar con 3+ Dragón/Lección en cementerio, y {3}{R}: +2/+0', () => {
  const g = duel(['mox41_ran_and_shaw']);
  addLands(g, 0, 'mtg_mountain', 6);
  // Sin lanzar (directo al campo) NO crea copia ni aunque haya 3 Dragones en cementerio
  for (let i = 0; i < 3; i++) g.P(0).grave.push(mkCard('upd022_afr_160', 0));
  const nonCast = g.enter(0, mkCard('mox41_ran_and_shaw', 0), {});
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'mox41_ran_and_shaw').length, 1, 'Si no fue lanzada no debe crear ficha copia');
  g.die([nonCast]);
  g.flush();

  // Lanzada con 3+ Dragones en cementerio crea 1 copia ficha no legendaria sin bucle ni regla de leyendas
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  const copies = g.creatures(0).filter(c => c.id === 'mox41_ran_and_shaw');
  assert.strictEqual(copies.length, 2, 'Al lanzarla con 3+ Dragones en cementerio crea 1 ficha copia sin morir por regla de leyendas');
  const tok = copies.find(c => c.token);
  assert(tok && tok.notLegendary === true, 'La ficha debe marcar notLegendary: true');

  // Firebending 2 persiste tras declareBlockers y se vacía en main2
  const orig = copies.find(c => !c.token);
  orig.sick = false;
  assert(g.declareAttackers(0, [orig.uid]));
  assert(g.declareBlockers(1, {}));
  assert.strictEqual(g.P(0).manaPool.F || 0, 2, 'El maná de Firebending 2 debe seguir disponible durante el paso de trucos de combate');
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.s.phase, 'main2');
  assert.strictEqual(g.P(0).manaPool.F || 0, 0, 'El maná de Firebending debe vaciarse al terminar el combate');

  // Habilidad {3}{R}: tus Dragones +2/+0
  addLands(g, 0, 'mtg_mountain', 4);
  const abIdx = g.abilities(orig).findIndex(a => /\+2\/\+0/.test(a.label));
  assert(abIdx >= 0 && g.useAbility(0, { uid: orig.uid, instance: orig.instance }, abIdx));
  assert.strictEqual(g.stats(orig).p, 6);
  assert.strictEqual(g.stats(tok).p, 6);
});

// 23. b2_rojo_30 — Smaug the Magnificent
run('b2_rojo_30', 'Smaug the Magnificent: mantenimiento crea Tesoro, al atacar hace daño igual a Tesoros a cualquier objetivo con origen=Smaug y respeta blanked', () => {
  const g = duel();
  const sm = addPerm(g, 0, 'b2_rojo_30');
  sm.tkw.push('lifelink');
  g.startTurn(0);
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 1, 'Mantenimiento debe crear 1 Tesoro');
  addPerm(g, 0, 'ct_treasure', { token: true });
  assert(g.declareAttackers(0, [sm.uid]));
  assert(g.s.pending, 'Con 2 Tesoros debe elegir cualquier objetivo');
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Debe hacer 2 daños igual a Tesoros');
  assert.strictEqual(g.P(0).life, 42, 'Vínculo vital de Smaug aplica al daño del disparo');

  // Blanked no dispara al atacar
  sm.b2blankTurn = g.s.turn + 1;
  g.s.turn++; g.s.active = 0; g.s.phase = 'main1'; sm.tapped = false;
  assert(g.declareAttackers(0, [sm.uid]));
  assert(!g.s.pending, 'Smaug en blanco no debe disparar al atacar');
});

// 24. upd022_hob_93 — Desolation of Smaug
run('upd022_hob_93', 'Desolation of Smaug: 3 daños a criaturas no-Dragón de ambos bandos y agrega 4 manás solo para Dragones', () => {
  const g = duel(['upd022_hob_93', 'upd022_tdc_214', 'b2_verde_06']);
  addLands(g, 0, 'mtg_mountain', 4);
  const dragon = addPerm(g, 0, 'upd022_afr_160');
  const ownBear = addPerm(g, 0, 'b2_verde_06');
  const oppBear = addPerm(g, 1, 'b2_verde_06');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(dragon.damage, 0, 'Dragones no deben recibir daño');
  assert(!g.find(ownBear.uid) && !g.find(oppBear.uid), 'No-Dragones de ambos jugadores deben morir');
  assert.strictEqual(g.P(0).dragonPool, 4, 'Debe agregar 4 manás solo para Dragones');
  for (const l of g.lands(0)) l.tapped = true;
  const drHand = g.P(0).hand.find(c => c.id === 'upd022_tdc_214');
  const bearHand = g.P(0).hand.find(c => c.id === 'b2_verde_06');
  assert(!g.playable(0, bearHand.uid), 'El maná de Desolation no puede pagar no-Dragones');
  assert(g.playable(0, drHand.uid), 'El maná de Desolation puede pagar un Dragón');
  g.clearMana();
  assert.strictEqual(g.P(0).dragonPool, 0, 'El maná restringido se vacía al cambiar de fase');
});

// 25. mox41_desert_were_worm — Desert Were-Worm
run('mox41_desert_were_worm', 'Desert Were-Worm: +2/+0 solo por Montañas reales, atacar con fuerza total >= 12 endereza solo atacantes 1/turno y respeta blanked', () => {
  const g = duel();
  addLands(g, 0, 'mtg_mountain', 3); // +6/+0 -> 6/5
  addLands(g, 0, 'dl_chk_nf', 2); // Dragonskull Summit (NO tiene subtipo Montaña!)
  const worm = addPerm(g, 0, 'mox41_desert_were_worm');
  assert.deepStrictEqual(g.stats(worm), { p: 6, t: 5 }, 'Solo debe contar Montañas reales (+6/+0, no dl_chk_nf)');

  addLands(g, 0, 'mtg_mountain', 3); // total 6 Montañas -> Worm es 12/5
  assert.strictEqual(g.stats(worm).p, 12);
  const bystander = addPerm(g, 0, 'b2_verde_06');
  bystander.tapped = true;

  assert(g.declareAttackers(0, [worm.uid]));
  drain(g);
  assert.strictEqual(worm.tapped, false, 'Atacar con fuerza >= 12 debe enderezar atacantes');
  assert.strictEqual(bystander.tapped, true, 'Criaturas no atacantes no se enderezan');
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.s.phase, 'combat', 'Debe añadir fase de combate adicional');
  assert.strictEqual(g.s.step, 'attack');

  // Segundo combate en el mismo turno no vuelve a disparar
  assert(g.declareAttackers(0, [worm.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.s.phase, 'main2', 'Solo una vez por turno');

  // Blanked suprime tanto el bono +2/+0 como el combate extra
  worm.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(worm), { p: 0, t: 5 }, 'En blanco vuelve a 0/5');
});

const passed = results.filter(r => r.ok).length;
const failed = results.filter(r => !r.ok).length;
console.log(JSON.stringify({ total: results.length, passed, failed, passedIds: results.filter(r => r.ok).map(r => r.id), failedIds: results.filter(r => !r.ok).map(r => r.id) }));
if (failed) {
  throw new Error('Fallo en test_revision_cartas_079: ' + results.filter(r => !r.ok).map(r => r.id).join(', '));
}
if (require.main === module) process.exit(0);
