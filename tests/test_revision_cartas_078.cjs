/* Suite de auditoría individual v0.2.78 — 10 últimas cartas de C9 (Arahbo) + 15 primeras de C11 (Smaug) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 88000;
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
  const g = new Duel({ seed: 78, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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

// 1 (C9). mox41_c9_kemba_kha_enduring: Kemba, Kha Enduring
run('mox41_c9_kemba_kha_enduring', 'Kemba, Kha Enduring: legendaria, autoanexa Equipo al entrar Gato, +1/+1 a equipadas y crea ficha Gato 2/2 blanca', () => {
  assert.strictEqual(C.mox41_c9_kemba_kha_enduring.legendary, true, 'Kemba debe ser legendaria');
  let g = duel(['mox41_c9_kemba_kha_enduring']);
  addLands(g, 0, 'mtg_plains', 8);
  const crown = addPerm(g, 0, 'mox41_mirrormind_crown');
  const otherCat = addPerm(g, 0, 'mox41_c9_kutzil_s_flanker'); // 3/1 sin allyEtb
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending, 'Al entrar Kemba (Gato), debe preguntar si anexar un Equipo');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === crown.uid);
  drain(g);

  const kemba = g.creatures(0).find(c => c.id === 'mox41_c9_kemba_kha_enduring');
  const otherCatNow = g.find(otherCat.uid);
  assert(kemba && crown && g.find(crown.uid).attached && g.find(crown.uid).attached.uid === kemba.uid, 'El Equipo debe anexarse a Kemba');
  assert.deepStrictEqual(g.stats(kemba), { p: 3, t: 3 }, 'Kemba equipada obtiene +1/+1');
  assert.deepStrictEqual(g.stats(otherCatNow), { p: 3, t: 1 }, 'Otro Gato no equipado NO debe recibir +1/+1');

  const abIdx = g.abilities(kemba).findIndex(a => /2\/2/.test(a.label));
  assert(abIdx >= 0, 'Kemba debe tener habilidad {3}{W}{W}: ficha Gato 2/2');
  assert(g.useAbility(0, { uid: kemba.uid, instance: kemba.instance }, abIdx));
  if (g.s.pending && g.s.pending.action && g.s.pending.action.kind === 'l78_mirrormind') {
    pick(g, ch => ch.value === 'orig');
  }
  g.flush();
  // Al entrar la ficha Gato 2/2, Kemba vuelve a disparar para poder mover el Equipo a esa ficha
  assert(g.s.pending && g.s.pending.action && g.s.pending.action.kind === 'l78_kemba_attach', 'Otro Gato que entra debe disparar el anexo de Kemba');
  pick(g, ch => ch.value === null);
  drain(g);
  const tok = g.creatures(0).find(c => c.id === 'token_cat_22_white');
  assert(tok, 'Debe crear la ficha oficial Gato blanca 2/2 (token_cat_22_white)');
  assert.deepStrictEqual(g.stats(tok), { p: 2, t: 2 });
  assert.strictEqual(C.token_cat_22_white.el, 'S');
});

// 2 (C9). mox41_c9_ojer_taq_deepest_foundation: Ojer Taq, Deepest Foundation // Temple of Civilization
run('mox41_c9_ojer_taq_deepest_foundation', 'Ojer Taq // Temple of Civilization: triplica fichas, al morir vuelve girada transformada y retransforma tras atacar con 3+', () => {
  assert.strictEqual(C.mox41_c9_ojer_taq_deepest_foundation.legendary, true, 'Ojer Taq debe ser legendario');
  let g = duel();
  addLands(g, 0, 'mtg_plains', 6);
  const ojer = addPerm(g, 0, 'mox41_c9_ojer_taq_deepest_foundation');
  assert.strictEqual(g.kw(ojer, 'vigilance'), true);
  g.createTokens(0, 'ct_cat', 1);
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'ct_cat').length, 3, 'Debe triplicar fichas de criatura');

  g.die([ojer]);
  drain(g);
  const temple = g.P(0).field.find(c => c.uid === ojer.uid);
  assert(temple && temple.id === 'mox41_c9_ojer_taq_deepest_foundation__b', 'Al morir debe regresar transformada en Temple of Civilization');
  assert.strictEqual(temple.tapped, true, 'Temple of Civilization debe entrar girada');
  temple.tapped = false;

  const canEarly = g.abilities(temple).findIndex(a => /Transformar/.test(a.label));
  assert(canEarly >= 0 && !g.abilityOK(temple, g.abilities(temple)[canEarly], canEarly), 'No puede transformarse sin atacar con 3+ criaturas este turno');

  const a1 = addPerm(g, 0, 'ct_cat');
  const a2 = addPerm(g, 0, 'ct_cat');
  const a3 = addPerm(g, 0, 'ct_cat');
  assert(g.declareAttackers(0, [a1.uid, a2.uid, a3.uid]));
  assert(g.declareBlockers(1, {}));
  g.combatDamage();
  drain(g);
  assert.strictEqual(g.s.phase, 'main2');
  assert(g.abilityOK(temple, g.abilities(temple)[canEarly], canEarly), 'En main2 tras atacar con 3+ debe poder transformarse');
  assert(g.useAbility(0, { uid: temple.uid, instance: temple.instance }, canEarly));
  drain(g);
  const frontAgain = g.find(temple.uid);
  assert(frontAgain && frontAgain.id === 'mox41_c9_ojer_taq_deepest_foundation', 'Debe volver a Ojer Taq');

  // Salir del campo transformada vuelve cara frontal en el exilio
  g.die([frontAgain]);
  drain(g);
  const templeAgain = g.P(0).field.find(c => c.uid === frontAgain.uid);
  assert(templeAgain);
  g.exileFromPlay(templeAgain);
  assert(g.P(0).exile.some(x => x.uid === frontAgain.uid && x.id === 'mox41_c9_ojer_taq_deepest_foundation'), 'Al exiliarse transformada vuelve su cara frontal (CR 712.8a)');
});

// 3 (C9). mox41_c9_kutzil_s_flanker: Kutzil's Flanker
run('mox41_c9_kutzil_s_flanker', "Kutzil's Flanker: Destello, cuenta salidas no mortales, adivina 2 real con 2 vidas y permite exiliar cementerio objetivo", () => {
  // Caso A: salida por exilio/rebote cuenta para contadores +1/+1
  let g = duel(['mox41_c9_kutzil_s_flanker'], [], ['col_fdn_146', 'mtg_mountain', 'mtg_plains']);
  addLands(g, 0, 'mtg_plains', 4);
  const Ally1 = addPerm(g, 0, 'col_fdn_146');
  const Ally2 = addPerm(g, 0, 'col_fdn_146');
  g.bounce(Ally1);
  g.exileFromPlay(Ally2);
  g.s.phase = 'combat'; g.s.step = 'tricks';
  assert(g.playable(0, g.P(0).hand[0].uid), 'Kutzil Flanker tiene Destello');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending, 'Debe abrir selector modal al entrar');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === 'ctr');
  drain(g);
  const flanker = g.creatures(0).find(c => c.id === 'mox41_c9_kutzil_s_flanker');
  assert(flanker && flanker.counters === 2, 'Debe recibir 2 contadores por bounce + exileFromPlay este turno');

  // Caso B: Ganar 2 vidas y adivinar 2 interactivo (modo b2_scry)
  const g2 = duel(['mox41_c9_kutzil_s_flanker'], [], ['col_fdn_146', 'mtg_mountain']);
  addLands(g2, 0, 'mtg_plains', 4);
  assert(g2.play(0, g2.P(0).hand[0].uid, []));
  pick(g2, ch => ch.value === 'life');
  assert(g2.s.pending && g2.s.pending.action && g2.s.pending.action.kind === 'b2_scry', 'Debe abrir selector interactivo de Adivinar 2');
  pick(g2, ch => /fondo/i.test(ch.label));
  pick(g2, ch => /arriba/i.test(ch.label));
  drain(g2);
  assert.strictEqual(g2.P(0).life, 42);
  assert.strictEqual(g2.P(0).lib[0].id, 'mtg_mountain', 'Adivinar 2 debe reordenar la cima de biblioteca');

  // Caso C: Exiliar cementerio del jugador objetivo (propio o rival)
  const g3 = duel(['mox41_c9_kutzil_s_flanker']);
  addLands(g3, 0, 'mtg_plains', 4);
  g3.P(0).grave.push(mkCard('col_fdn_146', 0));
  assert(g3.play(0, g3.P(0).hand[0].uid, []));
  pick(g3, ch => ch.value === 'exile_self');
  drain(g3);
  assert.strictEqual(g3.P(0).grave.length, 0, 'Debe poder exiliar el cementerio del jugador objetivo (también el propio)');
  assert.strictEqual(g3.P(0).exile.length, 1);
});

// 4 (C9). b1_mh3_38: Ocelot Pride
run('b1_mh3_38', 'Ocelot Pride: Ascender, paso final crea Gato 1/1 si ganó vida y duplica fichas entradas este turno con bendición de la ciudad', () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 8);
  const cat = addPerm(g, 0, 'b1_mh3_38');
  assert(g.kw(cat, 'first') && g.kw(cat, 'lifelink'));
  g.gain(0, 1);
  g.createTokens(0, 'ct_treasure', 1);
  drain(g);
  // 8 tierras + Ocelot + Treasure = 10 permanentes -> bendición de la ciudad
  g.endTurn(0);
  drain(g);
  assert.strictEqual(g.P(0).cityBlessing, true, 'Debe obtener la bendición de la ciudad con 10+ permanentes');
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'ct_cat').length, 2, 'Crea 1 Gato 1/1 y lo copia con la bendición de la ciudad');
  assert.strictEqual(g.P(0).field.filter(c => c.id === 'ct_treasure').length, 2, 'Copia también las demás fichas que entraron este turno');
});

// 5 (C9). mox41_c9_caretaker_s_talent: Caretaker's Talent
run('mox41_c9_caretaker_s_talent', "Caretaker's Talent: Nivel 1/2/3 respetan blanked y Nivel 2 exige ficha objetivo legal que controlas", () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 8);
  const ct = addPerm(g, 0, 'mox41_c9_caretaker_s_talent');
  const lvl2 = g.abilities(ct).findIndex(a => /Nivel 2/.test(a.label));
  assert(lvl2 >= 0);
  assert(g.useAbility(0, { uid: ct.uid, instance: ct.instance }, lvl2));
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.token).length, 0, 'Sin ficha objetivo legal, Nivel 2 no debe regalar un Gato');
  assert.strictEqual(ct.c35Level, 2);

  // Con una ficha Tesoro y otra Soldado, permite elegir cuál copiar
  const tokCat = addPerm(g, 0, 'ct_cat', { token: true });
  const tokSol = addPerm(g, 0, 'bt_soldier', { token: true });
  ct.c35Level = 1;
  assert(g.useAbility(0, { uid: ct.uid, instance: ct.instance }, lvl2));
  assert(g.s.pending, 'Debe permitir elegir la ficha objetivo a copiar');
  pick(g, ch => ch.value && ch.value.uid === tokSol.uid);
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'bt_soldier').length, 2);

  // Nivel 3 da +2/+2 solo si no está blanked
  const lvl3 = g.abilities(ct).findIndex(a => /Nivel 3/.test(a.label));
  assert(g.useAbility(0, { uid: ct.uid, instance: ct.instance }, lvl3));
  drain(g);
  assert.deepStrictEqual(g.stats(tokCat), { p: 3, t: 3 }, 'Nivel 3 otorga +2/+2 a fichas de criatura');

  ct.b2blankTurn = g.s.turn;
  const hBefore = g.P(0).hand.length;
  g.createTokens(0, 'ct_cat', 1);
  drain(g);
  assert.strictEqual(g.P(0).hand.length, hBefore, 'Blanked no debe disparar Nivel 1 al entrar ficha');
  assert.deepStrictEqual(g.stats(tokCat), { p: 1, t: 1 }, 'Blanked no debe otorgar +2/+2 en Nivel 3');
});

// 6 (C9). col_fdn_2: Arahbo, the First Fang
run('col_fdn_2', 'Arahbo, the First Fang: +1/+1 a otros Gatos, crea Gato al entrar y cuando entra otro Gato no-ficha respetando blanked', () => {
  const g = duel();
  const cat = addPerm(g, 0, 'mox41_c9_kutzil_s_flanker'); // 3/1 Gato Guerrero
  const arahbo = g.enter(0, mkCard('col_fdn_2', 0), {});
  g.flush();
  drain(g);
  assert.deepStrictEqual(g.stats(cat), { p: 4, t: 2 });
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'ct_cat').length, 1, 'ETB de Arahbo crea 1 Gato 1/1');
  const tok = g.creatures(0).find(c => c.id === 'ct_cat');
  assert.deepStrictEqual(g.stats(tok), { p: 2, t: 2 }, 'La ficha Gato también recibe +1/+1');

  // Otro Gato no-ficha dispara Arahbo; una ficha Gato no dispara allyEtb
  g.enter(0, mkCard('mox41_sally_pride_lioness_leader', 0), { b2noTriggers: true });
  g.flush();
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'ct_cat').length, 2, 'Otro Gato no-ficha crea 1 Gato');
  g.createTokens(0, 'ct_cat', 1);
  g.flush();
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'ct_cat').length, 3, 'Una ficha Gato no vuelve a disparar Arahbo');

  arahbo.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(cat), { p: 3, t: 1 }, 'Blanked quita el +1/+1');
});

// 7 (C9). col_fdn_23: Skyknight Squire
run('col_fdn_23', 'Skyknight Squire: contadores cuando entra otra criatura; con 3+ gana vuelo y Caballero respetando blanked', () => {
  const g = duel();
  const sq = addPerm(g, 0, 'col_fdn_23');
  for (let i = 0; i < 3; i++) {
    g.enter(0, mkCard('col_fdn_146', 0), { b2noTriggers: true });
    g.flush();
  }
  assert.strictEqual(sq.counters, 3);
  assert.strictEqual(g.kw(sq, 'flying'), true);
  assert.strictEqual(g.hasType(sq, 'Caballero'), true);
  sq.b2blankTurn = g.s.turn;
  assert.strictEqual(g.kw(sq, 'flying'), false, 'Blanked quita vuelo');
  assert.strictEqual(g.hasType(sq, 'Caballero'), false, 'Blanked quita el subtipo Caballero ganado');
});

// 8 (C9). c35_basri_champion: Basri, Tomorrow's Champion
run('c35_basri_champion', 'Basri, Tomorrow\'s Champion: activar conlleva Esfuerzo (no endereza siguiente turno) y Ciclo {2}{W} protege tus Gatos', () => {
  const g = duel(['c35_basri_champion']);
  addLands(g, 0, 'mtg_plains', 5);
  const basri = addPerm(g, 0, 'c35_basri_champion');
  assert(g.useAbility(0, { uid: basri.uid, instance: basri.instance }, 0));
  drain(g);
  assert.strictEqual(basri.tapped, true);
  assert.strictEqual(basri.exerted78, true, 'Debe quedar esforzado');
  assert(g.creatures(0).some(c => c.id === 'ct_cat_life' && g.kw(c, 'lifelink')), 'Crea Gato 1/1 con vínculo vital');

  g.startTurn(0);
  drain(g);
  assert.strictEqual(basri.tapped, true, 'Esforzado NO se endereza en tu próximo paso de enderezar');
  assert.strictEqual(basri.exerted78, undefined, 'La marca de esfuerzo expira tras saltar un enderezar');
  g.startTurn(0);
  drain(g);
  assert.strictEqual(basri.tapped, false, 'En el turno siguiente ya debe enderezarse normal');

  // Ciclo {2}{W}: roba 1 y los Gatos ganan hexproof e indestructible hasta fin de turno
  const cat = g.creatures(0).find(c => c.id === 'ct_cat_life');
  const handCard = g.P(0).hand.find(c => c.id === 'c35_basri_champion');
  assert(g.canCycle(0, handCard.uid), 'Basri debe tener Ciclo {2}{W}');
  assert(g.cycle(0, handCard.uid));
  drain(g);
  assert.strictEqual(g.kw(cat, 'hexproof'), true);
  assert.strictEqual(g.kw(cat, 'indestructible'), true);
  assert(g.P(0).hand.length >= 1, 'Ciclar roba 1 carta');
});

// 9 (C9). mox41_mirrormind_crown: Mirrormind Crown
run('mox41_mirrormind_crown', 'Mirrormind Crown: opcional solo en la primera creación de fichas del turno (no segunda si ya creaste antes)', () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 4);
  const crown = addPerm(g, 0, 'mox41_mirrormind_crown');
  const host = addPerm(g, 0, 'upd022_afr_160'); // 4/4 no legendario
  crown.attached = { uid: host.uid, instance: host.instance };

  // Caso A: primera creación del turno con Crown anexada permite elegir copiar al portador
  g.createTokens(0, 'ct_cat', 1);
  assert(g.s.pending && g.s.pending.action.kind === 'l78_mirrormind', 'Debe ofrecer opcionalmente sustituir por copias del portador');
  pick(g, ch => ch.value === 'copy');
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'upd022_afr_160' && c.token).length, 1);

  // Segunda creación en el mismo turno NO vuelve a sustituir
  g.createTokens(0, 'ct_cat', 1);
  drain(g);
  assert.strictEqual(g.creatures(0).filter(c => c.id === 'ct_cat').length, 1);

  // Caso B: si ya creaste fichas antes de equipar en el mismo turno, ya NO es la primera vez del turno
  const g2 = duel();
  const crown2 = addPerm(g2, 0, 'mox41_mirrormind_crown');
  const host2 = addPerm(g2, 0, 'upd022_afr_160');
  g2.createTokens(0, 'ct_cat', 1);
  drain(g2);
  crown2.attached = { uid: host2.uid, instance: host2.instance };
  g2.createTokens(0, 'ct_cat', 1);
  drain(g2);
  assert.strictEqual(g2.creatures(0).filter(c => c.id === 'upd022_afr_160' && c.token).length, 0, 'No debe sustituir la segunda creación de fichas del turno');
});

// 10 (C9). mox41_sally_pride_lioness_leader: Sally Pride, Lioness Leader
run('mox41_sally_pride_lioness_leader', 'Sally Pride: ETB crea Mutant 2/2 rojos por cada no-ficha y al atacar pone +1/+1 respetando blanked', () => {
  const g = duel();
  addPerm(g, 0, 'col_fdn_146'); // 1 no-ficha
  addPerm(g, 0, 'ct_cat', { token: true }); // ficha no cuenta
  const sally = g.enter(0, mkCard('mox41_sally_pride_lioness_leader', 0), {});
  g.flush();
  drain(g);
  const muts = g.creatures(0).filter(c => c.id === 'mox41_tok_mutant');
  assert.strictEqual(muts.length, 2, 'Debe crear 2 fichas Mutante 2/2 rojas (Ally + Sally)');
  assert.strictEqual(C.mox41_tok_mutant.el, 'F');
  assert.deepStrictEqual(g.stats(muts[0]), { p: 2, t: 2 });

  sally.sick = false;
  assert(g.declareAttackers(0, [sally.uid]));
  drain(g);
  assert.strictEqual(sally.counters, 1);
  assert.strictEqual(muts[0].counters, 1);

  g.s.phase = 'main1'; g.s.step = null;
  sally.tapped = false;
  sally.b2blankTurn = g.s.turn;
  assert(g.declareAttackers(0, [sally.uid]));
  drain(g);
  assert.strictEqual(sally.counters, 1, 'Blanked no debe disparar contadores al atacar');
});

// 11 (C11). mox41_c11_dragonlord_s_servant: Dragonlord's Servant
run('mox41_c11_dragonlord_s_servant', "Dragonlord's Servant: reduce {1} hechizos Dragón y respeta blanked", () => {
  const g = duel(['upd022_afr_160']); // Red Dragon 4FF -> 3FF
  const serv = addPerm(g, 0, 'mox41_c11_dragonlord_s_servant');
  const d = C.upd022_afr_160;
  assert.strictEqual(g.spellCost(0, d, { zone: 'hand', targets: [] }).g, 3);
  serv.b2blankTurn = g.s.turn;
  assert.strictEqual(g.spellCost(0, d, { zone: 'hand', targets: [] }).g, 4, 'Blanked no debe reducir el coste');
});

// 12 (C11). mox41_c11_dragonspeaker_shaman: Dragonspeaker Shaman
run('mox41_c11_dragonspeaker_shaman', 'Dragonspeaker Shaman: reduce {2} hechizos Dragón y respeta blanked', () => {
  const g = duel(['upd022_afr_160']);
  const sham = addPerm(g, 0, 'mox41_c11_dragonspeaker_shaman');
  const d = C.upd022_afr_160;
  assert.strictEqual(g.spellCost(0, d, { zone: 'hand', targets: [] }).g, 2);
  sham.b2blankTurn = g.s.turn;
  assert.strictEqual(g.spellCost(0, d, { zone: 'hand', targets: [] }).g, 4, 'Blanked no debe reducir el coste');
});

// 13 (C11). mox41_hazoret_s_monument: Hazoret's Monument
run('mox41_hazoret_s_monument', "Hazoret's Monument: reduce {1} criaturas rojas, saquea con discard real (dispara Mayhem) y respeta blanked", () => {
  const g = duel(['upd022_tdc_214', 'c22_abomination_world_ravager', 'mtg_mountain']);
  addLands(g, 0, 'mtg_mountain', 6);
  const mon = addPerm(g, 0, 'mox41_hazoret_s_monument');
  assert.strictEqual(g.spellCost(0, C.upd022_tdc_214, { zone: 'hand', targets: [] }).g, 1, 'Gadrak 2F pasa a 1F');

  const gadrak = g.P(0).hand[0];
  const mayhemCard = g.P(0).hand[1];
  assert(g.play(0, gadrak.uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'l78_hazoret', 'Debe preguntar si descartar para robar');
  pick(g, ch => ch.value === mayhemCard.uid);
  drain(g);
  assert(g.avDiscardedThisTurn(0, mayhemCard.uid) && g.canCastGrave(0, mayhemCard.uid), 'El descarte real de Hazoret Monument debe habilitar Mayhem');

  mon.b2blankTurn = g.s.turn;
  assert.strictEqual(g.spellCost(0, C.upd022_tdc_214, { zone: 'hand', targets: [] }).g, 2, 'Blanked quita reducción');
});

// 14 (C11). upd022_afr_160: Red Dragon
run('upd022_afr_160', 'Red Dragon: Vuelo 4/4 y ETB hace 4 puntos de daño al oponente (no si blanked al entrar)', () => {
  const g = duel(['upd022_afr_160']);
  addLands(g, 0, 'mtg_mountain', 6);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  const rd = g.creatures(0).find(c => c.id === 'upd022_afr_160');
  assert(rd && g.kw(rd, 'flying'));
  assert.deepStrictEqual(g.stats(rd), { p: 4, t: 4 });
  assert.strictEqual(g.P(1).life, 36);
});

// 15 (C11). upd022_afr_139: Dragon's Fire
run('upd022_afr_139', "Dragon's Fire: contempla Dragón con fuerza actualizada al resolver y limpia estado previo si se declina después", () => {
  const g = duel(['upd022_afr_139', 'upd022_afr_139']);
  addLands(g, 0, 'mtg_mountain', 4);
  const dragon = addPerm(g, 0, 'upd022_afr_160'); // 4/4
  const target1 = addPerm(g, 1, 'mox41_sally_pride_lioness_leader'); // 2/4
  const target2 = addPerm(g, 1, 'mox41_c9_ojer_taq_deepest_foundation'); // 6/6

  const f1 = g.P(0).hand[0];
  assert(g.play(0, f1.uid, [target1.uid]));
  pick(g, ch => ch.value === dragon.uid);
  // Modificar la fuerza del Dragón en respuesta/antes de resolver si estuviera en pila
  dragon.tp = 2; // ahora 6/4
  drain(g);
  assert(!g.find(target1.uid) && g.P(1).grave.some(c => c.uid === target1.uid), 'Con fuerza actualizada 6 debe matar al 2/4');

  // Segundo Dragon's Fire sin elegir Dragón debe hacer 3, no 6 arrastrado
  const f2 = g.P(0).hand[0];
  assert(g.play(0, f2.uid, [target2.uid]));
  pick(g, ch => ch.value === null);
  drain(g);
  assert.strictEqual(target2.damage, 3, 'Declinar debe hacer exactamente 3 de daño');
});

// 16 (C11). b2_rojo_13: Ganax, Astral Hunter
run('b2_rojo_13', 'Ganax, Astral Hunter: Vuelo, legendario y crea Tesoro al entrar él u otro Dragón propio', () => {
  const g = duel(['b2_rojo_13']);
  addLands(g, 0, 'mtg_mountain', 5);
  assert.strictEqual(C.b2_rojo_13.legendary, true);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 1);
  g.enter(0, mkCard('upd022_afr_160', 0), {});
  g.flush();
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 2, 'Otro Dragón crea otro Tesoro');
});

// 17 (C11). b2_rojo_14: Swashbuckler Extraordinaire
run('b2_rojo_14', 'Swashbuckler Extraordinaire: ETB Tesoro; al atacar sacrifica X Tesoros y elige hasta X criaturas objetivo cualesquiera para double strike', () => {
  let g = duel(['b2_rojo_14']);
  addLands(g, 0, 'mtg_mountain', 3);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 1);

  const swash = g.creatures(0).find(c => c.id === 'b2_rojo_14');
  swash.sick = false;
  const stayHome = addPerm(g, 0, 'col_fdn_146'); // NO ataca, igual es objetivo legal!
  g.makeTokens(0, 'treasure', 1); // 2 Tesoros en total

  assert(g.declareAttackers(0, [swash.uid]));
  assert(g.s.pending && g.s.pending.action.kind === 'l78_swash_sac');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === 2);
  pick(g, ch => ch.value === swash.uid);
  pick(g, ch => ch.value === stayHome.uid);
  drain(g);
  assert.strictEqual(g.kw(g.find(swash.uid), 'double'), true);
  assert.strictEqual(g.kw(g.find(stayHome.uid), 'double'), true, 'Cualquier criatura objetivo distinta puede recibir Dañar dos veces, aunque no esté atacando');
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 0);
});

// 18 (C11). b2_rojo_02: Patron of the Arts
run('b2_rojo_02', 'Patron of the Arts: crea Tesoro al entrar y al morir, salvo si está blanked al morir', () => {
  const g = duel(['b2_rojo_02']);
  addLands(g, 0, 'mtg_mountain', 3);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 1);

  const pat1 = g.creatures(0).find(c => c.id === 'b2_rojo_02');
  g.die([pat1]);
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 2, 'Al morir crea otro Tesoro');

  const pat2 = addPerm(g, 0, 'b2_rojo_02');
  pat2.b2blankTurn = g.s.turn;
  g.die([pat2]);
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 2, 'Si muere estando blanked NO debe crear Tesoro');
});

// 19 (C11). b2_rojo_01: Reckless Barbarian
run('b2_rojo_01', 'Reckless Barbarian: se sacrifica para {R}{R} aunque esté girado y el {R} sobrante permanece en reserva', () => {
  const g = duel(['b2_rojo_14']); // cuesta 2F; pondremos 2 llanuras + Barbarian girado -> 2 + RR = 4! Mejor hechizo de 1F: b1_mh3? No, usar c.cost '1' o mox41_molten_exhale (1F)!
  const g2 = duel(['mox41_molten_exhale']); // cuesta 1F (2 total)
  const target = addPerm(g2, 1, 'col_fdn_146');
  const barb = addPerm(g2, 0, 'b2_rojo_01');
  barb.tapped = true;
  barb.sick = true;
  const g3 = duel(['b2_rojo_01']); // cuesta 1F -> con solo 1 Montaña enderezada (0) NO, pongamos hechizo que cueste exactamente 1F no: pongamos hechizo de coste 'F' para que 1 F quede sobrante!
  const f1Id = Object.values(C).find(d => d.cost === 'F' && d.type === 'creature').id;
  const gSac = duel([f1Id]);
  const barbSac = addPerm(gSac, 0, 'b2_rojo_01');
  barbSac.tapped = true;
  assert(gSac.play(0, gSac.P(0).hand[0].uid, []), 'Barbarian girado debe poder sacrificarse para pagar {R}');
  drain(gSac);
  assert(!gSac.find(barbSac.uid), 'Barbarian debe quedar sacrificado');
  assert.strictEqual(gSac.P(0).manaPool.F, 1, 'El {R} sobrante de {R}{R} debe quedar flotando en manaPool.F');

  // También verificar target en g2 con 1 Llanura + Barbarian girado para pagar 1F
  addLands(g2, 0, 'mtg_plains', 1);
  assert(g2.play(0, g2.P(0).hand[0].uid, [target.uid]), 'Debe poder usar {R} de Barbarian girado + 1 maná incoloro/blanco');
  drain(g2);
  assert(!g2.find(barb.uid));
});

// 20 (C11). mox41_breaching_dragonstorm: Breaching Dragonstorm
run('mox41_breaching_dragonstorm', 'Breaching Dragonstorm: deja tierras exiliadas en exilio, permite declinar lanzar gratis (a mano) y vuelve a mano al entrar Dragón', () => {
  let g = duel(['mox41_breaching_dragonstorm'], [], ['mtg_mountain', 'mtg_mountain', 'b2_rojo_01', 'mtg_plains']);
  addLands(g, 0, 'mtg_mountain', 5);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'l78_breaching', 'Debe permitir elegir lanzar gratis o poner en mano');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === 'cast');
  drain(g);

  assert.strictEqual(g.P(0).exile.filter(c => c.id === 'mtg_mountain').length, 2, 'Las tierras exiliadas en el camino permanecen en el exilio');
  const castDrag = g.creatures(0).find(c => c.id === 'b2_rojo_01');
  assert(castDrag, 'La carta no-tierra VM<=8 se lanza gratis');
  assert(!g.P(0).field.some(c => c.id === 'mox41_breaching_dragonstorm') && g.P(0).hand.some(c => c.id === 'mox41_breaching_dragonstorm'), 'Al entrar Dragón propio, Breaching Dragonstorm regresa a la mano');

  // Modo opcional "a tu mano" si el jugador declina lanzar gratis
  const g2 = duel(['mox41_breaching_dragonstorm'], [], ['col_fdn_146', 'mtg_plains']);
  addLands(g2, 0, 'mtg_mountain', 5);
  assert(g2.play(0, g2.P(0).hand[0].uid, []));
  pick(g2, ch => ch.value === 'hand');
  drain(g2);
  assert(g2.P(0).hand.some(c => c.id === 'col_fdn_146'), 'Debe poder ponerse en la mano en lugar de lanzarse gratis');
  assert(!g2.creatures(0).some(c => c.id === 'col_fdn_146'));
});

// 21 (C11). upd022_tdm_124: Stormshriek Feral // Flush Out
run('upd022_tdm_124', 'Stormshriek Feral // Flush Out: Flush Out es conjuro (no instantáneo) y aliento +1/+0 respeta blanked', () => {
  const g = duel(['upd022_tdm_124', 'col_fdn_146']);
  addLands(g, 0, 'mtg_mountain', 6);
  g.s.phase = 'combat'; g.s.step = 'tricks';
  const card = g.P(0).hand[0];
  const canCastFlushInCombat = g.castFaces(0, card, 'hand').some(f => f.face === 'adventure' && g.faceOK(0, card, 'adventure', 'hand'));
  assert.strictEqual(canCastFlushInCombat, false, 'Flush Out (Sorcery — Omen) NO puede lanzarse a velocidad de instantáneo en combate');

  g.s.phase = 'main1'; g.s.step = null;
  const s = addPerm(g, 0, 'upd022_tdm_124');
  const ab0 = g.abilities(s)[0];
  assert(g.useAbility(0, { uid: s.uid, instance: s.instance }, 0));
  assert.strictEqual(g.stats(s).p, 4);
  s.b2blankTurn = g.s.turn;
  assert.strictEqual(g.abilityOK(s, ab0, 0), false, 'Blanked debe impedir activar el aliento +1/+0');
  assert.strictEqual(g.canActivate(s.uid), false);
});

// 22 (C11). mox41_molten_exhale: Molten Exhale
run('mox41_molten_exhale', 'Molten Exhale: hace objetivo a cualquier criatura (propia o rival) y puede lanzarse con Destello contemplando un Dragón', () => {
  const g = duel(['mox41_molten_exhale', 'upd022_afr_160']);
  addLands(g, 0, 'mtg_mountain', 2);
  const ownTarget = addPerm(g, 0, 'mox41_c9_ojer_taq_deepest_foundation'); // 6/6 propio

  g.s.phase = 'combat'; g.s.step = 'tricks';
  const spell = g.P(0).hand[0];
  assert(g.playable(0, spell.uid), 'Con un Dragón en mano, Molten Exhale debe poder lanzarse en ventana instantánea');
  assert(g.legal(0, C.mox41_molten_exhale, 0, []).includes(ownTarget.uid), 'Debe poder hacer objetivo también a una criatura propia');
  assert(g.play(0, spell.uid, [ownTarget.uid]));
  assert(g.s.pending && g.s.pending.action.m === 'moltenExhale78', 'Debe pedir contemplar un Dragón (campo o mano) para flash');
  pick(g, ch => ch.value && ch.value.kind === 'hand');
  drain(g);
  assert.strictEqual(ownTarget.damage, 4);

  // Sin ningún Dragón en mano ni campo, NO tiene flash en combate
  const g2 = duel(['mox41_molten_exhale']);
  addLands(g2, 0, 'mtg_mountain', 2);
  addPerm(g2, 1, 'col_fdn_146');
  g2.s.phase = 'combat'; g2.s.step = 'tricks';
  assert.strictEqual(g2.playable(0, g2.P(0).hand[0].uid), false, 'Sin Dragón, no puede lanzarse a velocidad de instantáneo');
});

// 23 (C11). upd022_hob_109: Smaug, the Great Calamity // Spew Flame
run('upd022_hob_109', 'Smaug // Spew Flame: Aventura 5 daños a criatura y exilio; criatura legendaria 5/5 voladora desde exilio', () => {
  assert.strictEqual(C.upd022_hob_109.legendary, true);
  let g = duel(['upd022_hob_109']);
  addLands(g, 0, 'mtg_mountain', 7);
  const foe = addPerm(g, 1, 'mox41_c9_ojer_taq_deepest_foundation'); // 6/6
  const sm = g.P(0).hand[0];
  assert(g.play(0, sm.uid, []));
  pick(g, ch => ch.value === 'adventure');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === foe.uid);
  drain(g);
  assert.strictEqual(g.find(foe.uid).damage, 5);
  assert(g.P(0).exile.some(x => x.uid === sm.uid && x.onAdventure));
  for (const l of g.lands(0)) l.tapped = false;
  assert(g.castExternal(0, sm.uid, 'exile'));
  drain(g);
  const entered = g.creatures(0).find(c => c.uid === sm.uid);
  assert(entered && g.kw(entered, 'flying') && g.stats(entered).p === 5 && g.stats(entered).t === 5);
});

// 24 (C11). upd022_tdc_214: Gadrak, the Crown-Scourge
run('upd022_tdc_214', 'Gadrak, the Crown-Scourge: no ataca con <4 artefactos (sí si está blanked) y Tesoros al paso final por muertes reales', () => {
  const g = duel();
  const gad = addPerm(g, 0, 'upd022_tdc_214');
  assert.strictEqual(g.canAttack(gad), false, 'Sin 4 artefactos no puede atacar');
  gad.b2blankTurn = g.s.turn;
  assert.strictEqual(g.canAttack(gad), true, 'Si está blanked puede atacar sin 4 artefactos');
  gad.b2blankTurn = null;
  g.makeTokens(0, 'treasure', 4);
  assert.strictEqual(g.canAttack(gad), true, 'Con 4 artefactos puede atacar');

  const d1 = addPerm(g, 1, 'col_fdn_146');
  const dTok = addPerm(g, 0, 'ct_cat', { token: true });
  g.die([d1, dTok]);
  drain(g);
  g.endTurn(0);
  drain(g);
  assert.strictEqual(g.P(0).field.filter(c => g.isTreasure(c)).length, 5, 'Crea +1 Tesoro solo por la no-ficha muerta');
});

// 25 (C11). mox41_c11_terror_of_the_peaks: Terror of the Peaks
run('mox41_c11_terror_of_the_peaks', 'Terror of the Peaks: coste adicional de 3 vidas al hacerle objetivo con hechizo rival y dispara daño por otra criatura a cualquier objetivo', () => {
  let g = duel([], ['upd022_afr_139']);
  addLands(g, 0, 'mtg_mountain', 4);
  addLands(g, 1, 'mtg_mountain', 4);
  const terror = addPerm(g, 0, 'mox41_c11_terror_of_the_peaks');
  const allyBig = addPerm(g, 0, 'mox41_c9_ojer_taq_deepest_foundation'); // 6/6

  // Disparo al entrar otra criatura (puede hacer objetivo al jugador rival O a una criatura)
  const drEnter = g.enter(0, mkCard('upd022_afr_160', 0), {}); // 4/4
  g.flush();
  // En la cola entran Red Dragon ETB (4 daño directo) y Terror ETB (selector l78_terror_target)
  // Primero Red Dragon (bajar vida a 36), luego Terror:
  assert(g.s.pending && g.s.pending.action.kind === 'l78_terror_target', 'Debe abrir selector de cualquier objetivo');
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  pick(g, ch => ch.value === 'P1');
  drain(g);
  assert.strictEqual(g.P(1).life, 32, 'Debe hacer 4 daños al rival (36 - 4 = 32)');

  // Hechizo rival que hace objetivo a Terror cuesta 3 vidas adicionales
  g.s.active = 1; g.s.prio = 1;
  g.s.players[1].life = 2;
  assert.strictEqual(g.legal(1, C.upd022_afr_139, 0, []).includes(terror.uid), false, 'Con <3 vidas no puede elegir a Terror como objetivo');
  g.s.players[1].life = 10;
  assert.strictEqual(g.legal(1, C.upd022_afr_139, 0, []).includes(terror.uid), true);
  assert(g.play(1, g.P(1).hand[0].uid, [terror.uid]));
  drain(g);
  assert.strictEqual(g.P(1).life, 7, 'Debe pagar 3 vidas adicionales por hacer objetivo a Terror');
  assert.strictEqual(g.find(terror.uid).damage, 3);
});

const failed = results.filter(r => !r.ok);
console.log(`✓ Lote 078 completado: ${results.length - failed.length} pasaron, ${failed.length} fallaron`);
if (failed.length) {
  console.log('Fallaron IDs:', failed.map(f => f.id).join(', '));
  process.exit(1);
}
