/* Suite de auditoría individual v0.2.80 — 25 primeras cartas de C12: Thorin. */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 90000;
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
  const g = new Duel({ seed: 80, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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

// 1. mox41_colossus_hammer — Colossus Hammer
run('mox41_colossus_hammer', 'Colossus Hammer: equipo +10/+10, quita volar, equipar {8} solo conjuro y respeta blanked', () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 8);
  const eq = addPerm(g, 0, 'mox41_colossus_hammer');
  const fly = addPerm(g, 0, 'mox41_thunder_dragon'); // 5/5 flying
  assert(g.abilities(eq).some(a => a.sorcery && a.cost && a.cost.g === 8), 'Debe tener equipar {8} como conjuro');
  assert(g.useAbility(0, { uid: eq.uid, instance: eq.instance }, 0, fly.uid));
  drain(g);
  assert.deepStrictEqual(g.stats(fly), { p: 15, t: 15 }, 'Debe otorgar +10/+10');
  assert.strictEqual(g.kw(fly, 'flying'), false, 'Debe quitar la habilidad de volar');
  eq.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(fly), { p: 5, t: 5 });
  assert.strictEqual(g.kw(fly, 'flying'), true, 'Al anular el Equipo recupera volar');
});

// 2. mox41_open_the_armory — Open the Armory
run('mox41_open_the_armory', 'Open the Armory: busca Aura o Equipo, permite fallar voluntariamente, revela y baraja incluso tras guardar/cargar', () => {
  let g = duel(['mox41_open_the_armory', 'mox41_open_the_armory'], [], ['mtg_plains', 'mox41_colossus_hammer', 'mtg_plains']);
  addLands(g, 0, 'mtg_plains', 4);
  const events = [];
  const prevEmit = g.emit;
  g.emit = function (ev) { if (ev && ev.t === 'reveal') events.push(ev); return prevEmit.apply(this, arguments); };

  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending, 'Debe abrir selector de búsqueda en biblioteca');
  assert(g.s.pending.choices.some(ch => ch.value === null), 'Debe permitir fallar voluntariamente la búsqueda');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  const events2 = [];
  const prevEmit2 = g.emit;
  g.emit = function (ev) { if (ev && ev.t === 'reveal') events2.push(ev); return prevEmit2.apply(this, arguments); };
  pick(g, ch => ch.value != null);
  drain(g);
  assert(g.P(0).hand.some(c => c.id === 'mox41_colossus_hammer'), 'Debe poner el Equipo elegido en la mano');
  assert(events2.some(ev => ev.ids && ev.ids.includes('mox41_colossus_hammer')), 'Debe emitir evento reveal de la carta buscada');

  // Segunda copia: permite declinar y barajar sin tomar nada
  assert(g.play(0, g.P(0).hand.find(c => c.id === 'mox41_open_the_armory').uid, []));
  if (g.s.pending) {
    pick(g, ch => ch.value === null);
  }
  drain(g);
});

// 3. c35_reyav — Reyav, Master Smith
run('c35_reyav', 'Reyav, Master Smith: legendaria y otorga dañar dos veces al atacar a cualquier criatura propia equipada o encantada (no a Enanos sin equipo)', () => {
  assert.strictEqual(C.c35_reyav.legendary, true, 'Reyav debe ser legendaria');
  const g = duel();
  const reyav = addPerm(g, 0, 'c35_reyav');
  const bear = addPerm(g, 0, 'b2_verde_06'); // no-Enano equipado!
  const unequippedDwarf = addPerm(g, 0, 'b1_fdn_189'); // Enano SIN equipo/aura!
  const boots = addPerm(g, 0, 'mox41_boots_of_speed');
  boots.attached = { uid: bear.uid, instance: bear.instance };

  assert(g.declareAttackers(0, [bear.uid, unequippedDwarf.uid]));
  drain(g);
  assert.strictEqual(g.kw(bear, 'double'), true, 'Criatura no-Enano equipada debe ganar dañar dos veces al atacar');
  assert.strictEqual(g.kw(unequippedDwarf, 'double'), false, 'Enano sin equipo ni aura NO debe ganar dañar dos veces');
  assert.strictEqual(g.kw(unequippedDwarf, 'first'), false, 'No debe otorgar golpear primero genérico a Enanos');

  // Limpia en fin de turno y respeta blanked
  assert(g.declareBlockers(1, {}));
  while (g.s.phase === 'combat') { g.combatDamage(); drain(g); }
  assert(g.endTurn(0)); drain(g);
  g.s.turn++; g.s.active = 0; g.s.phase = 'main1'; bear.tapped = false;
  reyav.b2blankTurn = g.s.turn;
  assert(g.declareAttackers(0, [bear.uid]));
  drain(g);
  assert.strictEqual(g.kw(bear, 'double'), false, 'Reyav en blanco no otorga dañar dos veces');
});

// 4. b1_fdn_189 — Axgard Cavalry
run('b1_fdn_189', 'Axgard Cavalry: {T} da prisa a criatura objetivo hasta fin de turno y respeta mareo/blanked', () => {
  const g = duel();
  const cav = addPerm(g, 0, 'b1_fdn_189');
  const rec = addPerm(g, 0, 'b2_verde_06', { sick: true });
  assert(!g.canAttack(rec), 'Criatura con mareo sin prisa no puede atacar');
  assert(g.useAbility(0, { uid: cav.uid, instance: cav.instance }, 0, rec.uid));
  drain(g);
  assert.strictEqual(cav.tapped, true);
  assert.strictEqual(g.kw(rec, 'haste'), true);
  assert(g.canAttack(rec), 'Debe poder atacar tras recibir prisa');

  cav.tapped = false;
  cav.b2blankTurn = g.s.turn;
  assert(!g.abilityOK(cav, g.abilities(cav)[0], 0), 'En blanco no puede activar');
});

// 5. b1_soc_255 — Storm-Kiln Artist
run('b1_soc_255', 'Storm-Kiln Artist: +1/+0 por cada artefacto propio y Magecraft crea Tesoro al lanzar o copiar instantáneo/conjuro', () => {
  const g = duel(['mox41_c12_gimli_s_fury']);
  addLands(g, 0, 'mtg_mountain', 4);
  const sk = addPerm(g, 0, 'b1_soc_255');
  assert.deepStrictEqual(g.stats(sk), { p: 2, t: 2 });
  addPerm(g, 0, 'mox41_boots_of_speed'); // +1/+0 -> 3/2
  assert.deepStrictEqual(g.stats(sk), { p: 3, t: 2 });

  // Lanzar instantáneo dispara Magecraft (crea Tesoro -> sube fuerza a 4/2!)
  assert(g.play(0, g.P(0).hand[0].uid, [sk.uid]));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 1, 'Lanzar instantáneo debe crear 1 Tesoro');
  assert.deepStrictEqual(g.stats(sk), { p: 7, t: 4 }, 'Base 2 + Gimli Fury (+3/+2) + 2 artefactos (+2/+0) = 7/4');

  // Copiar instantáneo con Mirrorwing Dragon dispara Magecraft por la copia también
  const mw = addPerm(g, 0, 'mox41_mirrorwing_dragon');
  g.P(0).hand.push(mkCard('mox41_c12_gimli_s_fury', 0));
  assert(g.play(0, g.P(0).hand[0].uid, [mw.uid]));
  drain(g);
  // 1 por el lanzamiento + 1 por la copia sobre sk = 2 Tesoros adicionales (total 3)
  assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 3, 'Copiar instantáneo con Mirrorwing debe disparar Magecraft');

  sk.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(sk), { p: 8, t: 6 }, 'Blanked quita el bono +1/+0 por artefactos (mantiene los dos +3/+2 de Gimli Fury)');
});

// 6. c35_bruenor — Bruenor Battlehammer
run('c35_bruenor', 'Bruenor Battlehammer: legendaria, +2/+0 por Equipo anexado, primer equipar cada turno por {0} y respeta blanked', () => {
  assert.strictEqual(C.c35_bruenor.legendary, true, 'Bruenor debe ser legendaria');
  const g = duel();
  const br = addPerm(g, 0, 'c35_bruenor'); // 5/3
  const hammer = addPerm(g, 0, 'mox41_colossus_hammer'); // equip {8}, +10/+10
  const plate = addPerm(g, 0, 'mox41_darksteel_plate'); // equip {2}
  // Sin tierras enderezadas: primer equipar debe costar {0} (gratis)!
  assert(g.abilityOK(hammer, g.abilities(hammer)[0], 0), 'Primer equipar del turno debe poder pagarse gratis con Bruenor');
  assert(g.useAbility(0, { uid: hammer.uid, instance: hammer.instance }, 0, br.uid));
  drain(g);
  assert.deepStrictEqual(g.stats(br), { p: 17, t: 13 }, 'Bruenor (5) + Hammer (10) + Bruenor (2) = 17/13');

  // Segundo equipar en el mismo turno ya NO es gratis
  assert(!g.abilityOK(plate, g.abilities(plate)[0], 0), 'Segundo equipar del turno sin maná debe requerir {2}');
  addLands(g, 0, 'mtg_plains', 2);
  assert(g.useAbility(0, { uid: plate.uid, instance: plate.instance }, 0, br.uid));
  drain(g);
  assert.deepStrictEqual(g.stats(br), { p: 19, t: 13 }, 'Con 2 Equipos anexados obtiene +4/+0 extra');

  br.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(br), { p: 15, t: 13 }, 'Bruenor en blanco ya no da +2/+0 por Equipo');
});

// 7. mox41_boots_of_speed — Boots of Speed
run('mox41_boots_of_speed', 'Boots of Speed: otorga +1/+0, prisa y equipar {1}', () => {
  const g = duel();
  addLands(g, 0, 'mtg_mountain', 1);
  const boots = addPerm(g, 0, 'mox41_boots_of_speed');
  const rec = addPerm(g, 0, 'b2_verde_06', { sick: true });
  assert(g.useAbility(0, { uid: boots.uid, instance: boots.instance }, 0, rec.uid));
  drain(g);
  assert.deepStrictEqual(g.stats(rec), { p: 3, t: 2 });
  assert(g.kw(rec, 'haste') && g.canAttack(rec));
});

// 8. mox41_c12_gimli_s_fury — Gimli's Fury
run('mox41_c12_gimli_s_fury', "Gimli's Fury: puede hacer objetivo a cualquier criatura, +3/+2 y solo da arrollar si es legendaria", () => {
  const g = duel(['mox41_c12_gimli_s_fury', 'mox41_c12_gimli_s_fury']);
  addLands(g, 0, 'mtg_mountain', 4);
  const nonLeg = addPerm(g, 0, 'b2_verde_06');
  const oppLeg = addPerm(g, 1, 'c35_reyav'); // legendaria rival -> también legal!
  const legal = g.legal(0, C.mox41_c12_gimli_s_fury, 0, []);
  assert(legal.includes(oppLeg.uid) && legal.includes(nonLeg.uid), 'Debe poder hacer objetivo a cualquier criatura');

  assert(g.play(0, g.P(0).hand[0].uid, [nonLeg.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(nonLeg), { p: 5, t: 4 });
  assert.strictEqual(g.kw(nonLeg, 'trample'), false, 'Criatura no legendaria NO debe ganar arrollar');

  assert(g.play(0, g.P(0).hand[0].uid, [oppLeg.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(oppLeg), { p: 5, t: 4 });
  assert.strictEqual(g.kw(oppLeg, 'trample'), true, 'Criatura legendaria SÍ debe ganar arrollar');
});

// 9. mox41_c12_gimli_counter_of_kills — Gimli, Counter of Kills
run('mox41_c12_gimli_counter_of_kills', 'Gimli, Counter of Kills: legendaria, arrolla y cuando muere una criatura rival hace 1 daño a su controlador (no al atacar)', () => {
  assert.strictEqual(C.mox41_c12_gimli_counter_of_kills.legendary, true, 'Gimli debe ser legendaria');
  const g = duel();
  const gim = addPerm(g, 0, 'mox41_c12_gimli_counter_of_kills');
  assert.strictEqual(g.kw(gim, 'trample'), true);

  // Atacar por sí solo NO hace 1 daño de disparo!
  const blk = addPerm(g, 1, 'c7t_wall04'); // 0/4 bloqueador
  assert(g.declareAttackers(0, [gim.uid]));
  assert(g.declareBlockers(1, { [gim.uid]: [blk.uid] }));
  g.combatDamage(); // arrolla 0 (4/3 vs 0/4 -> muro muere, 0 daño combate al rival, disparo de muerte = 1!)
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Debe hacer exactamente 1 daño cuando muere la criatura rival (no 1 extra al atacar)');

  // Criatura propia que muere NO dispara Gimli
  const own = addPerm(g, 0, 'b2_verde_06');
  g.die([own]);
  drain(g);
  assert.strictEqual(g.P(0).life, 40);
  assert.strictEqual(g.P(1).life, 39);

  // Blanked no dispara cuando muere criatura rival
  gim.b2blankTurn = g.s.turn;
  g.die([addPerm(g, 1, 'b2_verde_06')]);
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Gimli en blanco no debe disparar al morir criatura rival');
});

// 10. b1_ltr_122 — Erebor Flamesmith
run('b1_ltr_122', 'Erebor Flamesmith: al lanzar instantáneo o conjuro hace 1 daño al rival (no al lanzar criatura) y respeta blanked', () => {
  const g = duel(['mox41_c12_gimli_s_fury', 'b1_fdn_189']);
  addLands(g, 0, 'mtg_mountain', 4);
  const ef = addPerm(g, 0, 'b1_ltr_122');
  assert(g.play(0, g.P(0).hand[0].uid, [ef.uid])); // instantáneo
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Lanzar instantáneo debe hacer 1 daño al rival');

  assert(g.play(0, g.P(0).hand[0].uid, [])); // criatura
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Lanzar criatura NO debe disparar');

  ef.b2blankTurn = g.s.turn;
  addLands(g, 0, 'mtg_mountain', 2);
  g.P(0).hand.push(mkCard('mox41_c12_gimli_s_fury', 0));
  assert(g.play(0, g.P(0).hand[0].uid, [ef.uid]));
  drain(g);
  assert.strictEqual(g.P(1).life, 39, 'Blanked no debe disparar');
});

// 11. mox41_giott_king_of_the_dwarves — Giott, King of the Dwarves
run('mox41_giott_king_of_the_dwarves', 'Giott, King of the Dwarves: dañar dos veces, saquea con discard real al entrar Enano/Equipo y respeta blanked', () => {
  assert.strictEqual(C.mox41_giott_king_of_the_dwarves.legendary, true);
  let g = duel(['b2_verde_06', 'mtg_plains'], [], ['mox41_boots_of_speed', 'mox41_darksteel_plate']);
  let discardEvents = 0;
  const origEmit = g.emit;
  g.emit = function (ev) { if (ev && ev.t === 'discard') discardEvents++; return origEmit.apply(this, arguments); };

  const giott = g.enter(0, mkCard('mox41_giott_king_of_the_dwarves', 0), {});
  g.flush();
  assert(g.s.pending, 'Al entrar Giott debe ofrecer descartar para robar 1');
  assert(!/Hazoret/i.test(g.s.pending.title), 'El título del modal debe ser Giott (no Hazoret)');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  let discardEvents2 = 0;
  const origEmit2 = g.emit;
  g.emit = function (ev) { if (ev && ev.t === 'discard') discardEvents2++; return origEmit2.apply(this, arguments); };
  pick(g, ch => ch.value != null);
  drain(g);
  assert.strictEqual(discardEvents2, 1, 'Debe usar g.discard real emitiendo evento discard');
  assert(g.P(0).hand.some(c => c.id === 'mox41_boots_of_speed'), 'Debe haber robado 1 carta tras descartar');

  // Entrar Equipo también dispara Giott; blanked NO dispara
  g.enter(0, mkCard('mox41_boots_of_speed', 0), {});
  g.flush();
  assert(g.s.pending, 'Entrar Equipo debe disparar Giott');
  pick(g, ch => ch.value === null);
  drain(g);

  const liveGiott = g.find(giott.uid);
  liveGiott.b2blankTurn = g.s.turn;
  g.enter(0, mkCard('mox41_colossus_hammer', 0), {});
  g.flush();
  assert(!g.s.pending, 'Giott en blanco no debe disparar al entrar Equipo');
});

// 12. mox41_mechanical_glider — Mechanical Glider
run('mox41_mechanical_glider', 'Mechanical Glider: ETB anexa a criatura objetivo propia, otorga volar y equipar {2}', () => {
  let g = duel(['mox41_mechanical_glider']);
  addLands(g, 0, 'mtg_plains', 3);
  const c1 = addPerm(g, 0, 'b2_verde_06');
  const c2 = addPerm(g, 0, 'b1_fdn_189');
  const cShroud = addPerm(g, 0, 'b1_ltr_122');
  cShroud.tkw.push('shroud');

  assert(g.play(0, g.P(0).hand[0].uid, []));
  g.flush();
  assert(g.s.pending, 'Con 2 criaturas legales debe pedir elegir a cuál anexar');
  assert(!g.s.pending.choices.some(ch => ch.value === cShroud.uid), 'ETB hace objetivo y debe respetar velo');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === c2.uid);
  drain(g);
  const glider = g.P(0).field.find(x => x.id === 'mox41_mechanical_glider');
  assert(glider && glider.attached && glider.attached.uid === c2.uid);
  assert.strictEqual(g.kw(g.find(c2.uid), 'flying'), true, 'La criatura equipada debe tener volar');
});

// 13. mox41_bifur_melodic_rider — Bifur, Melodic Rider
run('mox41_bifur_melodic_rider', 'Bifur, Melodic Rider: coste {4}{R/W}{R/W}, Storied, +1/+1 al entrar/atacar y duplica disparos de Enanos propios', () => {
  assert.strictEqual(C.mox41_bifur_melodic_rider.legendary, true);
  assert.strictEqual(MR.parseCost(C.mox41_bifur_melodic_rider.cost).mv, 6);
  let g = duel(['mox41_c12_gimli_s_fury']);
  addLands(g, 0, 'mtg_mountain', 4);
  addPerm(g, 0, 'mox41_boots_of_speed'); // artefacto (1)
  addPerm(g, 0, 'mox41_colossus_hammer'); // artefacto (2)
  const erebor = addPerm(g, 0, 'b1_ltr_122'); // Enano con disparo al lanzar hechizo

  // Entra Bifur (legendario #3) -> activa Storied -> su propio ETB pone 2 contadores (+1/+1 x 2)!
  const bifur = g.enter(0, mkCard('mox41_bifur_melodic_rider', 0), {});
  bifur.sick = false;
  g.flush();
  assert.strictEqual(g.P(0).l80EnduringStory, true, 'Con 3 artefactos/legendarios debe conseguir historia perdurable');
  assert(g.s.pending, 'Primer disparo ETB de Bifur');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === bifur.uid);
  g.flush();
  assert(g.s.pending, 'Con historia perdurable, el disparo ETB de Bifur debe disparar una vez adicional');
  pick(g, ch => ch.value === bifur.uid);
  drain(g);
  assert.strictEqual(g.find(bifur.uid).counters, 2, 'Bifur debe tener 2 contadores +1/+1 tras duplicar su ETB');

  // Lanzar instantáneo dispara Erebor Flamesmith DOS veces gracias a Bifur!
  assert(g.play(0, g.P(0).hand[0].uid, [bifur.uid]));
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Disparo de Erebor (Enano) debe disparar dos veces = 2 daños');
});

// 14. b1_hob_95 — Dwarven Mauler
run('b1_hob_95', 'Dwarven Mauler: equipar hacia él cuesta {2} menos y respeta blanked', () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 1); // solo 1 maná disponible
  const dm = addPerm(g, 0, 'b1_hob_95');
  const spear = addPerm(g, 0, 'mox41_ragged_short_spear'); // equip {3} -> con -2 cuesta {1}!
  assert(g.useAbility(0, { uid: spear.uid, instance: spear.instance }, 0, dm.uid));
  drain(g);
  assert(spear.attached && spear.attached.uid === dm.uid, 'Equipar {3} sobre Dwarven Mauler debe costar {1}');

  // En blanco ya NO reduce el coste de equipar
  dm.b2blankTurn = g.s.turn;
  const plate = addPerm(g, 0, 'mox41_darksteel_plate'); // equip {2}
  addLands(g, 0, 'mtg_plains', 1); // 1 disponible total (0 tras usar anterior -> agregamos 1)
  // Ahora solo queda 1 tierra enderezada: con blanked equipar {2} no debe ser pagable para dm
  g.lands(0).forEach(l => l.tapped = true);
  g.P(0).manaPool = { S: 1 };
  assert.strictEqual(g.abilityTargets(plate, g.abilities(plate)[0]).includes(dm.uid), false, 'Dwarven Mauler en blanco no debe abaratar el equipar a {0}');
});

// 15. mox41_iron_hills — Iron Hills
run('mox41_iron_hills', 'Iron Hills: entra girada, agrega {R} o {W}, y su sacrificio pone +1/+1×2 solo a Enanos propios', () => {
  const g = duel();
  const ih = g.enter(0, mkCard('mox41_iron_hills', 0), {});
  assert.strictEqual(ih.tapped, true, 'Iron Hills debe entrar girada');
  assert.strictEqual(g.manaColors(ih), 'FS', 'Debe agregar {R} o {W}');

  ih.tapped = false;
  const bear = addPerm(g, 0, 'b2_verde_06'); // no-Enano
  addLands(g, 0, 'mtg_mountain', 2);
  addLands(g, 0, 'mtg_plains', 2);
  // Sin Enanos, no hay objetivos válidos para la habilidad de sacrificio
  const ab = g.abilities(ih)[0];
  assert.strictEqual(g.abilityTargets(ih, ab).includes(bear.uid), false, 'No debe ofrecer criaturas no-Enano');
  assert(!g.abilityOK(ih, ab, 0), 'Sin Enanos propios no puede activarse');

  const dwarf = addPerm(g, 0, 'b1_fdn_189');
  assert(g.abilityOK(ih, ab, 0), 'Con un Enano propio y {2}{R}{W} debe poder activarse');
  assert(g.useAbility(0, { uid: ih.uid, instance: ih.instance }, 0, dwarf.uid));
  drain(g);
  assert(!g.find(ih.uid) && g.P(0).grave.some(x => x.uid === ih.uid), 'Iron Hills debe sacrificarse al cementerio');
  assert.strictEqual(dwarf.counters, 2, 'El Enano objetivo debe recibir dos contadores +1/+1');
});

// 16. mox41_c12_bombur_gentle_dreamer — Bombur, Gentle Dreamer
run('mox41_c12_bombur_gentle_dreamer', 'Bombur, Gentle Dreamer: legendaria 5/3 Enano Bardo con Storied; no se endereza sin historia perdurable', () => {
  assert.strictEqual(C.mox41_c12_bombur_gentle_dreamer.legendary, true);
  assert.strictEqual(C.mox41_c12_bombur_gentle_dreamer.p, 5);
  assert.strictEqual(C.mox41_c12_bombur_gentle_dreamer.t, 3);
  const g = duel();
  const bombur = addPerm(g, 0, 'mox41_c12_bombur_gentle_dreamer');
  assert(g.hasType(bombur, 'Enano') && g.hasType(bombur, 'Bardo'));
  bombur.tapped = true;
  g.startTurn(0);
  drain(g);
  assert.strictEqual(bombur.tapped, true, 'Sin historia perdurable, Bombur NO debe enderezarse en el paso de enderezar');

  // Al conseguir 3+ artefactos/legendarios (Bombur = 1 + 2 equipos = 3) se endereza en adelante
  addPerm(g, 0, 'mox41_boots_of_speed');
  addPerm(g, 0, 'mox41_colossus_hammer');
  g.startTurn(0);
  drain(g);
  assert.strictEqual(g.P(0).l80EnduringStory, true);
  assert.strictEqual(bombur.tapped, false, 'Con historia perdurable, Bombur SÍ debe enderezarse normalmente');
});

// 17. mox41_c12_bofur_reliable_guardian — Bofur, Reliable Guardian // Concerted Care
run('mox41_c12_bofur_reliable_guardian', 'Bofur // Concerted Care: {W} 1/1 vínculo vital legendario + Aventura {1}{W} antimaleficio e indestructible al artefacto/criatura propio', () => {
  const bd = C.mox41_c12_bofur_reliable_guardian;
  assert.strictEqual(bd.legendary, true);
  assert.strictEqual(bd.cost, 'S');
  assert.deepStrictEqual({ p: bd.p, t: bd.t }, { p: 1, t: 1 });
  assert(bd.kw.includes('lifelink'));

  let g = duel(['mox41_c12_bofur_reliable_guardian']);
  addLands(g, 0, 'mtg_plains', 4);
  const art = addPerm(g, 0, 'mox41_colossus_hammer'); // artefacto propio no criatura
  g.s.phase = 'combat';
  g.s.step = 'tricks'; // instantáneo!
  const card = g.P(0).hand[0];
  assert(g.play(0, card.uid, []));
  assert(g.s.pending, 'Debe permitir elegir el objetivo de Concerted Care o cara');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  if (g.s.pending.choices.some(ch => ch.value === 'adventure')) {
    pick(g, ch => ch.value === 'adventure');
  }
  pick(g, ch => ch.value === art.uid);
  drain(g);
  assert(g.kw(g.find(art.uid), 'hexproof') && g.kw(g.find(art.uid), 'indestructible'), 'Concerted Care debe proteger artefactos propios');
  assert(g.P(0).exile.some(x => x.uid === card.uid && x.onAdventure), 'Tras Aventura debe ir de aventura al exilio');

  g.s.turn += 1; g.s.active = 0; g.s.phase = 'main1';
  assert(g.canExternal(0, card.uid, 'exile') && g.castExternal(0, card.uid, 'exile'));
  drain(g);
  const bofur = g.creatures(0).find(c => c.id === 'mox41_c12_bofur_reliable_guardian');
  assert(bofur && g.kw(bofur, 'lifelink'));
});

// 18. mox41_dwarven_shortsword — Dwarven Shortsword
run('mox41_dwarven_shortsword', 'Dwarven Shortsword: al entrar crea ficha Enano 2/2 roja, la anexa, da +1/+2 y equipar {2}', () => {
  const g = duel(['mox41_dwarven_shortsword']);
  addLands(g, 0, 'mtg_plains', 4);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  const tok = g.creatures(0).find(c => c.id === 'mox41_tok_dwarf22');
  const eq = g.P(0).field.find(x => x.id === 'mox41_dwarven_shortsword');
  assert(tok && eq && eq.attached && eq.attached.uid === tok.uid, 'Debe crear ficha Enano 2/2 roja y anexársele');
  assert.strictEqual(C.mox41_tok_dwarf22.el, 'F');
  assert.deepStrictEqual(g.stats(tok), { p: 3, t: 4 }, 'Ficha 2/2 + +1/+2 = 3/4');
});

// 19. col_hob_28 — Thorin's Last Stand
run('col_hob_28', "Thorin's Last Stand: modo 1 (+2/+1 a tus criaturas) y modo 2 (destruye artefacto/encantamiento y gana 2 vidas)", () => {
  const g = duel(['col_hob_28', 'col_hob_28']);
  addLands(g, 0, 'mtg_plains', 8);
  const c1 = addPerm(g, 0, 'b2_verde_06');
  const foeArt = addPerm(g, 1, 'mox41_boots_of_speed');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  pick(g, ch => ch.value === 0);
  drain(g);
  assert.deepStrictEqual(g.stats(c1), { p: 4, t: 3 });

  assert(g.play(0, g.P(0).hand[0].uid, []));
  pick(g, ch => ch.value === 1);
  pick(g, ch => ch.value === foeArt.uid);
  drain(g);
  assert(!g.find(foeArt.uid) && g.P(0).life === 42);
});

// 20. mox41_ragged_short_spear — Ragged Short Spear
run('mox41_ragged_short_spear', 'Ragged Short Spear: descartar opcional usa discard real, roba 2, da +2/+0 y equipar {3}', () => {
  let g = duel(['mtg_mountain'], [], ['b2_verde_06', 'mox41_boots_of_speed']);
  let discards = 0;
  const origEmit = g.emit;
  g.emit = function (ev) { if (ev && ev.t === 'discard') discards++; return origEmit.apply(this, arguments); };

  g.enter(0, mkCard('mox41_ragged_short_spear', 0), {});
  g.flush();
  assert(g.s.pending);
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  let discards2 = 0;
  const origEmit2 = g.emit;
  g.emit = function (ev) { if (ev && ev.t === 'discard') discards2++; return origEmit2.apply(this, arguments); };
  pick(g, ch => ch.value != null);
  drain(g);
  assert.strictEqual(discards2, 1, 'Debe emitir discard real');
  assert.strictEqual(g.P(0).hand.length, 2, 'Tras descartar 1 y robar 2 debe tener 2 cartas');
});

// 21. mox41_sword_of_the_animist — Sword of the Animist
run('mox41_sword_of_the_animist', 'Sword of the Animist: legendaria, +1/+1, al atacar la equipada busca básica girada opcional y respeta blanked', () => {
  assert.strictEqual(C.mox41_sword_of_the_animist.legendary, true);
  let g = duel([], [], ['mtg_plains', 'mtg_mountain']);
  let sw = addPerm(g, 0, 'mox41_sword_of_the_animist');
  const cr = addPerm(g, 0, 'b2_verde_06');
  sw.attached = { uid: cr.uid, instance: cr.instance };
  assert.deepStrictEqual(g.stats(cr), { p: 3, t: 3 });

  assert(g.declareAttackers(0, [cr.uid]));
  g.flush();
  assert(g.s.pending, 'Debe preguntar qué tierra básica buscar (u omitir)');
  assert(g.s.pending.choices.some(ch => ch.value === null), 'La búsqueda debe ser opcional');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value != null);
  drain(g);
  assert.strictEqual(g.lands(0).length, 1);
  assert.strictEqual(g.lands(0)[0].tapped, true, 'La tierra buscada debe entrar girada');

  // Blanked no dispara al atacar (reobtener referencias tras Duel.restore)
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  g.endTurn(0); drain(g);
  g.s.turn++; g.s.active = 0; g.s.phase = 'main1';
  const crLive = g.creatures(0).find(c => c.id === 'b2_verde_06');
  crLive.tapped = false;
  sw = g.P(0).field.find(x => x.id === 'mox41_sword_of_the_animist');
  sw.b2blankTurn = g.s.turn;
  assert(g.declareAttackers(0, [crLive.uid]));
  drain(g);
  assert.strictEqual(g.lands(0).length, 1, 'En blanco no busca tierra básica');
});

// 22. mox41_unbreakable_formation — Unbreakable Formation
run('mox41_unbreakable_formation', 'Unbreakable Formation: indestructible EOT y Addendum en fase principal propia añade +1/+1 y vigilancia', () => {
  const g = duel(['mox41_unbreakable_formation', 'mox41_unbreakable_formation']);
  addLands(g, 0, 'mtg_plains', 6);
  const c = addPerm(g, 0, 'b2_verde_06');
  assert(g.play(0, g.P(0).hand[0].uid, [])); // main1 -> Addendum activo
  drain(g);
  assert(g.kw(c, 'indestructible') && g.kw(c, 'vigilance') && c.counters === 1);

  g.s.phase = 'combat';
  g.s.step = 'tricks';
  assert(g.play(0, g.P(0).hand[0].uid, [])); // combate -> SIN Addendum
  drain(g);
  assert.strictEqual(c.counters, 1, 'Fuera de fase principal no pone contador +1/+1');
});

// 23. c35_sram_edificer — Sram, Senior Edificer
run('c35_sram_edificer', 'Sram, Senior Edificer: roba al lanzar Aura, Equipo o Vehículo (no otros artefactos/encantamientos) y respeta blanked', () => {
  assert.strictEqual(C.c35_sram_edificer.legendary, true);
  const g = duel(['mox41_boots_of_speed', 'c35_ruby_medallion', 'mox41_flameshadow_conjuring']);
  addLands(g, 0, 'mtg_mountain', 8);
  const sram = addPerm(g, 0, 'c35_sram_edificer');
  const h0 = g.P(0).hand.length;

  // Equipo -> roba 1 (mano pasa de 3 -> gasta 1 + roba 1 = 3)
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, h0, 'Lanzar un Equipo debe robar 1 carta');

  // Artefacto no-Equipo/no-Vehículo -> NO roba
  const beforeMed = g.P(0).hand.length;
  assert(g.play(0, g.P(0).hand.find(c => c.id === 'c35_ruby_medallion').uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, beforeMed - 1, 'Artefacto genérico (Ruby Medallion) NO debe disparar Sram');

  // Encantamiento no-Aura -> NO roba
  const beforeEnch = g.P(0).hand.length;
  assert(g.play(0, g.P(0).hand.find(c => c.id === 'mox41_flameshadow_conjuring').uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, beforeEnch - 1, 'Encantamiento no-Aura NO debe disparar Sram');

  // En blanco no dispara al lanzar Equipo
  sram.b2blankTurn = g.s.turn;
  g.P(0).hand.push(mkCard('mox41_colossus_hammer', 0));
  const beforeBlank = g.P(0).hand.length;
  assert(g.play(0, g.P(0).hand[g.P(0).hand.length - 1].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, beforeBlank - 1, 'Sram en blanco no debe robar');
});

// 24. mox41_darksteel_plate — Darksteel Plate
run('mox41_darksteel_plate', 'Darksteel Plate: indestructible propio, otorga indestructible a la equipada y equipar {2}', () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 2);
  const dp = addPerm(g, 0, 'mox41_darksteel_plate');
  const bear = addPerm(g, 0, 'b2_verde_06');
  assert.strictEqual(g.kw(dp, 'indestructible'), true);
  g.destroyPermanents([dp]);
  assert(g.find(dp.uid), 'Darksteel Plate es indestructible');
  assert(g.useAbility(0, { uid: dp.uid, instance: dp.instance }, 0, bear.uid));
  drain(g);
  assert.strictEqual(g.kw(bear, 'indestructible'), true);
  g.hurt(bear, 5, false, 1, null);
  g.sba();
  assert(g.find(bear.uid), 'Criatura equipada debe sobrevivir al daño letal');
});

// 25. mox41_masterwork_of_ingenuity — Masterwork of Ingenuity
run('mox41_masterwork_of_ingenuity', 'Masterwork of Ingenuity: permite elegir entrar como copia de cualquier Equipo en campo (con su ETB), o no copiar', () => {
  let g = duel(['mox41_masterwork_of_ingenuity']);
  addLands(g, 0, 'mtg_plains', 4);
  const ds = addPerm(g, 0, 'mox41_dwarven_shortsword'); // ETB crea Enano 2/2 y se anexa
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g.flush();
  assert(g.s.pending, 'Con otro Equipo en campo debe preguntar si copiar o declinar');
  assert(g.s.pending.choices.some(ch => ch.value === null), 'La copia debe ser opcional');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === ds.uid);
  drain(g);

  const copies = g.P(0).field.filter(x => x.id === 'mox41_dwarven_shortsword');
  assert.strictEqual(copies.length, 2, 'Masterwork debe entrar como copia del Equipo elegido');
  const mwCopy = copies.find(x => x.originalCardId === 'mox41_masterwork_of_ingenuity');
  assert(mwCopy && mwCopy.attached, 'Debe ejecutar el ETB del Equipo copiado (crear ficha 2/2 y anexarse)');
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'mox41_tok_dwarf22').length, 1);
});

const passed = results.filter(r => r.ok).length;
const failed = results.filter(r => !r.ok).length;
console.log(JSON.stringify({ total: results.length, passed, failed, passedIds: results.filter(r => r.ok).map(r => r.id), failedIds: results.filter(r => !r.ok).map(r => r.id) }));
if (failed) {
  throw new Error('Fallo en test_revision_cartas_080: ' + results.filter(r => !r.ok).map(r => r.id).join(', '));
}
if (require.main === module) process.exit(0);
