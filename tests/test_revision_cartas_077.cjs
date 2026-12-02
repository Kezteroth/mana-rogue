/* Suite de auditoría individual v0.2.77 — 2 últimas cartas de C8 (Ghalta) + 23 primeras de C9 (Arahbo) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 87000;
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
  const g = new Duel({ seed: 77, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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
  const img = 'art/cards/mox_c1_c15/inr-29.webp';
  const def = (id, obj) => {
    if (!C[id]) C[id] = Object.assign({ id, r: 1, g: '🃏', faceImage: img, img }, obj);
  };
  def('l77_aux_cat44', {
    name: 'León Coloso Aux L77', type: 'creature', cardTypes: ['creature'],
    cost: '3S', el: 'S', p: 4, t: 4, kw: [], sub: 'Gato', types: ['Gato']
  });
  def('l77_aux_cat33', {
    name: 'Lince Aux L77', type: 'creature', cardTypes: ['creature'],
    cost: '2S', el: 'S', p: 3, t: 3, kw: [], sub: 'Gato', types: ['Gato']
  });
  def('l77_aux_hex_foe', {
    name: 'Sombra Hex Aux L77', type: 'creature', cardTypes: ['creature'],
    cost: '1M', el: 'M', p: 2, t: 2, kw: ['hexproof'], sub: 'Ilusión', types: ['Ilusión']
  });
  def('l77_aux_ward_foe', {
    name: 'Centinela Ward Aux L77', type: 'creature', cardTypes: ['creature'],
    cost: '2S', el: 'S', p: 2, t: 2, kw: [], sub: 'Soldado', types: ['Soldado'],
    col: { ward: { mana: 2 } }
  });
  def('l77_aux_indestr', {
    name: 'Gólem Indestr Aux L77', type: 'creature', cardTypes: ['creature'],
    cost: '4', el: '', p: 4, t: 4, kw: ['indestructible'], sub: 'Gólem', types: ['Gólem']
  });
  def('l77_aux_enchant_cr', {
    name: 'Espíritu Encantamiento Aux L77', type: 'creature', cardTypes: ['creature', 'enchantment'],
    cost: '1S', el: 'S', p: 2, t: 2, kw: [], sub: 'Espíritu', types: ['Espíritu']
  });
  def('l77_aux_vanilla_bear', {
    name: 'Oso Aux L77', type: 'creature', cardTypes: ['creature'],
    cost: '1V', el: 'V', p: 2, t: 2, kw: [], sub: 'Oso', types: ['Oso']
  });
}

ensureAuxCards();

const results = [];
function run(id, label, fn) {
  try {
    fn();
    results.push({ id, ok: true });
    console.log('PASS', id, '—', label);
  } catch (err) {
    results.push({ id, ok: false, err });
    console.log('FAIL', id, '—', label + ':', err && err.message ? err.message : err);
  }
}

// 1 (C8). mox41_c8_lumbering_worldwagon
run('mox41_c8_lumbering_worldwagon', 'Lumbering Worldwagon: Vehículo */4, Tripular 4, ETB/ataque rampa básica opcional (JSON)', () => {
  const g = duel(['mox41_c8_lumbering_worldwagon'], [], ['mtg_forest', 'mtg_plains']);
  addLands(g, 0, 'mtg_forest', 3);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'l77_worldwagon_ramp', 'Al entrar debe permitir buscar básica');
  const g2 = saveRestore(g);
  pick(g2, ch => ch.value === 'mtg_plains');
  drain(g2);
  const ww = g2.P(0).field.find(c => c.id === 'mox41_c8_lumbering_worldwagon');
  assert(ww, 'Worldwagon en campo');
  assert.strictEqual(g2.isCreature(ww), false, 'Sin tripular no es criatura');
  assert.strictEqual(g2.stats(ww).p, 4, 'Su fuerza */4 debe contar las 4 tierras (incluyendo la recién buscada)');

  // Tripular 4 + atacar -> vuelve a permitir buscar básica (opcional)
  const pilot = addPerm(g2, 0, 'l77_aux_cat44'); // 4/4
  const crewIdx = g2.abilities(ww).findIndex(a => /Tripular/i.test(a.label));
  assert(crewIdx >= 0, 'Debe tener habilidad Tripular 4');
  assert(g2.useAbility(0, ww, crewIdx));
  if (g2.s.pending) pick(g2, ch => ch.value === pilot.uid);
  drain(g2);
  assert.strictEqual(g2.isCreature(ww), true, 'Tras tripular 4 es criatura');
  ww.sick = false;
  assert(g2.declareAttackers(0, [ww.uid]));
  assert(g2.s.pending && g2.s.pending.action.kind === 'l77_worldwagon_ramp', 'Al atacar debe ofrecer buscar básica');
  pick(g2, ch => ch.value === null); // declinar opcional
  drain(g2);
  assert.strictEqual(g2.lands(0).length, 4, 'Al declinar no agrega más tierras');
});

// 2 (C8). mox41_radagast_of_rhosgobel
run('mox41_radagast_of_rhosgobel', 'Radagast of Rhosgobel: 1.ª criatura cada turno -{2} y con destello (turno rival y combate, respeta blanked)', () => {
  const g = duel(['l77_aux_cat44', 'l77_aux_cat33']); // 3S y 2S
  addLands(g, 0, 'mtg_plains', 2);
  const rad = addPerm(g, 0, 'mox41_radagast_of_rhosgobel');
  // En turno del rival (active=1, phase=combat), puede lanzar la 1ra criatura con destello y -{2} (3S -> 1S)
  g.s.active = 1;
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  const cat4 = g.P(0).hand.find(c => c.id === 'l77_aux_cat44');
  assert.strictEqual(g.playable(0, cat4.uid), true, 'La 1.ª criatura debe poder lanzarse como instantáneo');
  assert(g.play(0, cat4.uid, []));
  drain(g);
  assert(g.P(0).field.some(c => c.id === 'l77_aux_cat44'), 'La criatura entró en turno rival');

  // La 2.ª criatura el mismo turno ya NO tiene descuento ni destello
  const cat3 = g.P(0).hand.find(c => c.id === 'l77_aux_cat33');
  assert.strictEqual(g.playable(0, cat3.uid), false, 'La 2.ª criatura del mismo turno ya no tiene destello');

  // Turno nuevo con Radagast blanked: pierde descuento y destello
  g.s.turn++;
  rad.b2blankTurn = g.s.turn;
  assert.strictEqual(g.playable(0, cat3.uid), false, 'Blanked no da destello ni descuento');
});

// 3 (C9). b1_plst_fdn_135: Ajani's Pridemate
run('b1_plst_fdn_135', "Ajani's Pridemate: Gato Soldado 2/2, gana +1/+1 cuando ganas vida", () => {
  const g = duel();
  const pm = addPerm(g, 0, 'b1_plst_fdn_135');
  g.gain(0, 3);
  drain(g);
  assert.deepStrictEqual(g.stats(pm), { p: 3, t: 3 });
});

// 4 (C9). col_fdn_146: Savannah Lions
run('col_fdn_146', 'Savannah Lions: Gato vanilla 2/1 por {W}', () => {
  const d = C.col_fdn_146;
  assert(d && d.type === 'creature' && d.cost === 'S' && d.p === 2 && d.t === 1);
  assert(MR.hasSubtype(d, 'Gato'));
});

// 5 (C9). mox41_c9_intangible_virtue: Intangible Virtue
run('mox41_c9_intangible_virtue', 'Intangible Virtue: fichas de criatura +1/+1 y vigilancia, respetando blanked', () => {
  const g = duel();
  const iv = addPerm(g, 0, 'mox41_c9_intangible_virtue');
  const tok = g.createTokens(0, 'ct_cat', 1)[0]; // 1/1
  const nonTok = addPerm(g, 0, 'col_fdn_146'); // 2/1
  drain(g);
  assert.deepStrictEqual(g.stats(tok), { p: 2, t: 2 });
  assert.strictEqual(g.kw(tok, 'vigilance'), true);
  assert.deepStrictEqual(g.stats(nonTok), { p: 2, t: 1 }, 'No afecta a no-fichas');

  iv.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(tok), { p: 1, t: 1 }, 'Blanked deja de dar +1/+1');
  assert.strictEqual(g.kw(tok, 'vigilance'), false, 'Blanked deja de dar vigilancia');
});

// 6 (C9). mox41_inspiring_roar: Inspiring Roar
run('mox41_inspiring_roar', 'Inspiring Roar: pone un contador +1/+1 sobre cada criatura que controlas', () => {
  const g = duel(['mox41_inspiring_roar']);
  addLands(g, 0, 'mtg_plains', 4);
  const a = addPerm(g, 0, 'col_fdn_146');
  const foe = addPerm(g, 1, 'col_fdn_146');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(a.counters, 1);
  assert.strictEqual(foe.counters || 0, 0);
});

// 7 (C9). b1_fdn_573: Felidar Cub
run('b1_fdn_573', 'Felidar Cub: sacrificar para destruir encantamiento objetivo (respeta indestructible)', () => {
  const g = duel();
  const cub = addPerm(g, 0, 'b1_fdn_573');
  const enc = addPerm(g, 1, 'mox41_c9_intangible_virtue');
  assert(g.useAbility(0, cub, 0, enc.uid));
  drain(g);
  assert(!g.current(cub) && !g.current(enc), 'Debe sacrificarse y destruir el encantamiento');
});

// 8 (C9). mox41_c9_king_of_the_pride: King of the Pride
run('mox41_c9_king_of_the_pride', 'King of the Pride: otros Gatos +2/+1 y respeta blanked', () => {
  const g = duel();
  const king = addPerm(g, 0, 'mox41_c9_king_of_the_pride');
  const cat = addPerm(g, 0, 'col_fdn_146'); // 2/1
  const bear = addPerm(g, 0, 'l77_aux_vanilla_bear'); // 2/2
  assert.deepStrictEqual(g.stats(king), { p: 2, t: 1 }, 'No se bonifica a sí mismo');
  assert.deepStrictEqual(g.stats(cat), { p: 4, t: 2 }, 'Otros Gatos obtienen +2/+1');
  assert.deepStrictEqual(g.stats(bear), { p: 2, t: 2 }, 'No Gatos sin bono');

  king.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(cat), { p: 2, t: 1 }, 'Si está blanked deja de bonificar');
});

// 9 (C9). mox41_c9_leonin_skyhunter: Leonin Skyhunter
run('mox41_c9_leonin_skyhunter', 'Leonin Skyhunter: Gato Caballero 2/2 con volar por {W}{W}', () => {
  const d = C.mox41_c9_leonin_skyhunter;
  assert(d && d.cost === 'SS' && d.p === 2 && d.t === 2);
  const g = duel();
  const ls = addPerm(g, 0, 'mox41_c9_leonin_skyhunter');
  assert(g.kw(ls, 'flying'));
});

// 10 (C9). col_fdn_499: Leonin Vanguard
run('col_fdn_499', 'Leonin Vanguard: inicio de combate con 3+ criaturas da +1/+1 y gana 1 vida', () => {
  const g = duel();
  const lv = addPerm(g, 0, 'col_fdn_499');
  addPerm(g, 0, 'col_fdn_146');
  g.beginCombat(0);
  drain(g);
  assert.deepStrictEqual(g.stats(lv), { p: 1, t: 1 }, 'Con < 3 criaturas no dispara');
  assert.strictEqual(g.P(0).life, 40);

  g.cleanup(0);
  g.s.active = 0; g.s.prio = 0; g.s.phase = 'main1'; g.s.turn++;
  addPerm(g, 0, 'col_fdn_146');
  assert(g.beginCombat(0));
  drain(g);
  assert.deepStrictEqual(g.stats(lv), { p: 2, t: 2 }, 'Con 3+ criaturas gana +1/+1');
  assert.strictEqual(g.P(0).life, 41, 'Con 3+ criaturas gana 1 vida');
});

// 11 (C9). mox41_ironpaw_aspirant: Ironpaw Aspirant
run('mox41_ironpaw_aspirant', 'Ironpaw Aspirant: ETB +1/+1 respeta hexproof rival, Rebatir y JSON', () => {
  const g = duel(['mox41_ironpaw_aspirant']);
  addLands(g, 0, 'mtg_plains', 2);
  const hexFoe = addPerm(g, 1, 'l77_aux_hex_foe');
  const wardFoe = addPerm(g, 1, 'l77_aux_ward_foe');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'l77_ctr_any', 'Debe pedir criatura objetivo');
  const g2 = saveRestore(g);
  assert(!g2.s.pending.choices.some(ch => ch.value === hexFoe.uid), 'No debe permitir hacer objetivo a criatura rival con hexproof');
  pick(g2, ch => ch.value === wardFoe.uid);
  // Debe ofrecer Rebatir {2} y poder rechazar pagar
  assert(g2.s.pending && /ward/i.test(String(g2.s.pending.action.kind || '')), 'Hacer objetivo a criatura rival con Rebatir debe activar Ward');
  pick(g2, ch => ch.value === false);
  drain(g2);
  assert.strictEqual(g2.find(wardFoe.uid).counters || 0, 0, 'Al no pagar Rebatir, el contador se contrarresta');
});

// 12 (C9). mox41_c9_hinterland_sanctifier: Hinterland Sanctifier
run('mox41_c9_hinterland_sanctifier', 'Hinterland Sanctifier: gana 1 vida cuando entra otra criatura, respetando blanked', () => {
  const g = duel();
  const hs = addPerm(g, 0, 'mox41_c9_hinterland_sanctifier');
  g.enter(0, mkCard('col_fdn_146', 0), {});
  drain(g);
  assert.strictEqual(g.P(0).life, 41, 'Gana 1 vida al entrar otra criatura');

  hs.b2blankTurn = g.s.turn;
  g.enter(0, mkCard('col_fdn_146', 0), {});
  drain(g);
  assert.strictEqual(g.P(0).life, 41, 'Blanked no dispara al entrar otra criatura');
});

// 13 (C9). mox41_c9_claws_out: Claws Out
run('mox41_c9_claws_out', 'Claws Out: Afinidad por Gatos y +2/+2 a tus criaturas hasta fin de turno', () => {
  const g = duel(['mox41_c9_claws_out']);
  addLands(g, 0, 'mtg_plains', 2);
  const c1 = addPerm(g, 0, 'col_fdn_146'); // 2/1
  const c2 = addPerm(g, 0, 'col_fdn_146');
  const c3 = addPerm(g, 0, 'col_fdn_146');
  assert(g.play(0, g.P(0).hand[0].uid, []), 'Con 3 Gatos cuesta solo {W}{W}');
  drain(g);
  assert.deepStrictEqual(g.stats(c1), { p: 4, t: 3 });
  assert.deepStrictEqual(g.stats(c2), { p: 4, t: 3 });
  assert.deepStrictEqual(g.stats(c3), { p: 4, t: 3 });
});

// 14 (C9). col_j25_32: Qala, Ajani's Pridemate
run('col_j25_32', "Qala, Ajani's Pridemate: +X/+0 con cualquier clase de contadores y respeta blanked", () => {
  const g = duel();
  const qala = addPerm(g, 0, 'col_j25_32');
  qala.counters = 1;
  qala.stun = 1;
  const ally = addPerm(g, 0, 'col_fdn_146'); // 2/1
  assert(g.declareAttackers(0, [qala.uid, ally.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(ally), { p: 4, t: 1 }, 'Debe dar +2/+0 por los 2 contadores (+1/+1 y stun)');

  g.cleanup(0);
  g.s.active = 0; g.s.prio = 0; g.s.phase = 'main1'; g.s.turn++;
  qala.tapped = false; ally.tapped = false;
  qala.b2blankTurn = g.s.turn;
  assert(g.declareAttackers(0, [qala.uid, ally.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(ally), { p: 2, t: 1 }, 'Blanked no dispara al atacar');
});

// 15 (C9). mox41_coeurl: Coeurl
run('mox41_coeurl', 'Coeurl: {1}{W}, {T}: gira criatura objetivo que no sea encantamiento', () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 2);
  const coe = addPerm(g, 0, 'mox41_coeurl');
  const normFoe = addPerm(g, 1, 'col_fdn_146');
  const enchFoe = addPerm(g, 1, 'l77_aux_enchant_cr');
  const ab = g.abilities(coe)[0];
  const targets = g.abilityTargets(coe, ab);
  assert(targets.includes(normFoe.uid), 'Criatura normal es legal');
  assert(!targets.includes(enchFoe.uid), 'Criatura encantamiento NO es objetivo legal');
  assert(g.useAbility(0, coe, 0, normFoe.uid));
  drain(g);
  assert.strictEqual(normFoe.tapped, true);
});

// 16 (C9). mox41_spiritcall_enthusiast: Spiritcall Enthusiast // Scrollboost
run('mox41_spiritcall_enthusiast', 'Spiritcall Enthusiast // Scrollboost: prepara al entrar ficha (no si blanked), Scrollboost respeta hexproof/JSON', () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 2);
  const sc = addPerm(g, 0, 'mox41_spiritcall_enthusiast');
  sc.b2blankTurn = g.s.turn;
  g.createTokens(0, 'ct_cat', 1);
  drain(g);
  assert(!sc.prepared, 'Blanked no debe quedar preparado');

  g.s.turn++; // deja de estar blanked
  const tok = g.createTokens(0, 'ct_cat', 1)[0];
  drain(g);
  assert.strictEqual(sc.prepared, true, 'Al entrar ficha queda preparado');
  const foeHex = addPerm(g, 1, 'l77_aux_hex_foe');
  const idx = g.abilities(sc).findIndex(a => a.kind === 'prepared');
  assert(idx >= 0 && g.useAbility(0, sc, idx));
  assert(g.s.pending && g.s.pending.action.kind === 'l77_scroll1', 'Al resolver Scrollboost elige objetivos');
  const g2 = saveRestore(g);
  assert(!g2.s.pending.choices.some(ch => ch.value === foeHex.uid), 'Scrollboost no puede hacer objetivo a rival con hexproof');
  pick(g2, ch => ch.value === tok.uid);
  pick(g2, ch => ch.value === sc.uid);
  drain(g2);
  assert.deepStrictEqual(g2.stats(g2.find(tok.uid)), { p: 3, t: 3 });
  assert.deepStrictEqual(g2.stats(g2.find(sc.uid)), { p: 5, t: 5 });
});

// 17 (C9). mox41_ajani_s_response: Ajani's Response
run('mox41_ajani_s_response', "Ajani's Response: {3} menos si hace objetivo a criatura girada y destruye", () => {
  const g = duel(['mox41_ajani_s_response']);
  addLands(g, 0, 'mtg_plains', 2);
  const tapFoe = addPerm(g, 1, 'col_fdn_146'); tapFoe.tapped = true;
  const untapFoe = addPerm(g, 1, 'col_fdn_146');
  const ar = g.P(0).hand[0];
  assert.strictEqual(g.play(0, ar.uid, [untapFoe.uid]), false, 'No alcanza para criatura enderezada con 2 manás');
  assert.strictEqual(g.play(0, ar.uid, [tapFoe.uid]), true, 'Con objetivo girado cuesta {1}{W} y se lanza con 2 manás');
  drain(g);
  assert(!g.current(tapFoe));
});

// 18 (C9). mox41_honorbound_page: Honorbound Page // Forum's Favor
run('mox41_honorbound_page', "Honorbound Page // Forum's Favor: golpear primero, entra preparado y lanza Forum's Favor", () => {
  const g = duel();
  addLands(g, 0, 'mtg_plains', 1);
  const hp = g.enter(0, mkCard('mox41_honorbound_page', 0), {});
  drain(g);
  assert.strictEqual(g.kw(hp, 'first'), true);
  assert.strictEqual(hp.prepared, true);
  assert(g.useAbility(0, hp, 0));
  pick(g, ch => ch.value === hp.uid);
  drain(g);
  assert.deepStrictEqual(g.stats(hp), { p: 4, t: 3 });
  assert.strictEqual(g.kw(hp, 'flying'), true);
});

// 19 (C9). mox41_dusk: Dusk // Dawn
run('mox41_dusk', 'Dusk // Dawn: Dusk respeta indestructible y Dawn (Secuela) recupera criaturas fuerza <=2 del cementerio', () => {
  const g = duel(['mox41_dusk']);
  addLands(g, 0, 'mtg_plains', 9);
  const ind = addPerm(g, 1, 'l77_aux_indestr'); // 4/4 indestructible
  const big = addPerm(g, 1, 'l77_aux_cat33'); // 3/3 destructible
  const small = addPerm(g, 0, 'col_fdn_146'); // 2/1 -> sobrevive a Dusk
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(g.current(ind), 'Dusk NO debe destruir criaturas indestructibles');
  assert(!g.current(big), 'Dusk sí destruye criaturas fuerza >=3 destructibles');
  assert(g.current(small), 'Fuerza <=2 sobrevive a Dusk');

  // Dawn desde cementerio (Secuela -> se exilia tras resolver y devuelve pequeñas del cementerio)
  const deadSmall = mkCard('col_fdn_146', 0);
  const deadBig = mkCard('l77_aux_cat44', 0);
  g.P(0).grave.push(deadSmall, deadBig);
  const duskInGrave = g.P(0).grave.find(c => c.id === 'mox41_dusk');
  assert(duskInGrave && g.canCastGrave(0, duskInGrave.uid));
  assert(g.castGrave(0, duskInGrave.uid));
  drain(g);
  assert(g.P(0).hand.some(c => c.uid === deadSmall.uid), 'Dawn devuelve fuerza <= 2 a la mano');
  assert(!g.P(0).hand.some(c => c.uid === deadBig.uid), 'Dawn no devuelve fuerza >= 3');
  assert(g.P(0).exile.some(c => c.uid === duskInGrave.uid), 'Tras Secuela queda exiliada');
});

// 20 (C9). mox41_hour_of_reckoning: Hour of Reckoning
run('mox41_hour_of_reckoning', 'Hour of Reckoning: Convocar gira criaturas realmente (JSON) y respeta indestructible al destruir no fichas', () => {
  const g = duel(['mox41_hour_of_reckoning']);
  addLands(g, 0, 'mtg_plains', 5); // 4SSS total = 7; faltan 2 manás -> requiere girar 2 criaturas por Convocar
  const tokCat = g.createTokens(0, 'ct_cat', 1)[0]; // blanca -> {W}
  const tokBear = g.createTokens(0, 'l77_aux_vanilla_bear', 1)[0]; // verde -> {1}
  const tokExtra = g.createTokens(0, 'ct_cat', 1)[0]; // 3.ª ficha disponible para probar el botón 'launch'
  const nonTok = addPerm(g, 1, 'col_fdn_146');
  const ind = addPerm(g, 1, 'l77_aux_indestr');

  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true, 'Con 5 Llanuras + fichas para Convocar sí es lanzable');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'l77_convoke', 'Debe abrir selector de Convocar');
  const g2 = saveRestore(g);
  pick(g2, ch => ch.value === tokCat.uid);
  pick(g2, ch => ch.value === tokBear.uid);
  pick(g2, ch => ch.value === 'launch');
  drain(g2);
  assert.strictEqual(g2.find(tokCat.uid).tapped, true, 'La ficha blanca usada en Convocar debe quedar girada');
  assert.strictEqual(g2.find(tokExtra.uid).tapped, false, 'La ficha no elegida permanece enderezada');
  assert(!g2.current(nonTok), 'La criatura no ficha debe destruirse');
  assert(g2.current(ind), 'La criatura no ficha indestructible NO debe destruirse');
});

// 21 (C9). mox41_c9_authority_of_the_consuls: Authority of the Consuls
run('mox41_c9_authority_of_the_consuls', 'Authority of the Consuls: criaturas rivales entran giradas y ganas 1 vida (respeta blanked)', () => {
  const g = duel();
  const auth = addPerm(g, 0, 'mox41_c9_authority_of_the_consuls');
  const foe1 = g.enter(1, mkCard('col_fdn_146', 1), {});
  drain(g);
  assert.strictEqual(foe1.tapped, true, 'Criatura rival entra girada');
  assert.strictEqual(g.P(0).life, 41, 'Controlador gana 1 vida');

  auth.b2blankTurn = g.s.turn;
  const foe2 = g.enter(1, mkCard('col_fdn_146', 1), {});
  drain(g);
  assert.strictEqual(foe2.tapped, false, 'Blanked ya no gira criaturas rivales');
  assert.strictEqual(g.P(0).life, 41, 'Blanked ya no da vidas');
});

// 22 (C9). mox41_c9_brimaz_king_of_oreskos: Brimaz, King of Oreskos
run('mox41_c9_brimaz_king_of_oreskos', 'Brimaz, King of Oreskos: legendario, crea Gato Soldado 1/1 vigilancia atacando y también al bloquear', () => {
  assert.strictEqual(C.mox41_c9_brimaz_king_of_oreskos.legendary, true);
  const g = duel();
  const brimaz = addPerm(g, 0, 'mox41_c9_brimaz_king_of_oreskos');
  assert(g.declareAttackers(0, [brimaz.uid]));
  drain(g);
  const atkTok = g.creatures(0).find(c => c.id === 'token_cat_soldier_vigilance');
  assert(atkTok, 'Al atacar debe crear token_cat_soldier_vigilance');
  assert.strictEqual(atkTok.tapped, false, 'La ficha tiene vigilancia y entra enderezada atacando');
  assert(g.kw(atkTok, 'vigilance'));
  assert(g.s.attackers.includes(atkTok.uid), 'La ficha debe quedar incluida en attackers');

  // Turno rival: Brimaz bloquea a un atacante rival -> crea otra ficha bloqueadora
  g.endCombat();
  g.s.turn++;
  g.s.active = 1;
  g.s.phase = 'combat';
  g.s.step = 'block';
  const foeAtk = addPerm(g, 1, 'col_fdn_146');
  g.s.attackers = [foeAtk.uid];
  assert(g.declareBlockers(0, { [foeAtk.uid]: [brimaz.uid] }));
  drain(g);
  const blkTokens = g.creatures(0).filter(c => c.id === 'token_cat_soldier_vigilance' && c.uid !== atkTok.uid);
  assert.strictEqual(blkTokens.length, 1, 'Al bloquear debe crear otro Gato Soldado 1/1 con vigilancia');
  assert((g.s.blocks[foeAtk.uid] || []).includes(blkTokens[0].uid), 'La ficha nueva debe estar bloqueando al mismo atacante');
});

// 23 (C9). mox41_c9_jazal_goldmane: Jazal Goldmane
run('mox41_c9_jazal_goldmane', 'Jazal Goldmane: legendario, golpear primero y {3}{W}{W}: atacantes +X/+X', () => {
  assert.strictEqual(C.mox41_c9_jazal_goldmane.legendary, true);
  const g = duel();
  addLands(g, 0, 'mtg_plains', 5);
  const jaz = addPerm(g, 0, 'mox41_c9_jazal_goldmane');
  const ally = addPerm(g, 0, 'col_fdn_146'); // 2/1
  assert(g.kw(jaz, 'first'));
  assert(g.declareAttackers(0, [jaz.uid, ally.uid]));
  assert(g.useAbility(0, jaz, 0));
  drain(g);
  assert.deepStrictEqual(g.stats(jaz), { p: 6, t: 6 }, 'Con 2 atacantes obtiene +2/+2');
  assert.deepStrictEqual(g.stats(ally), { p: 4, t: 3 }, 'Aliado atacante obtiene +2/+2');
});

// 24 (C9). mox41_c9_felidar_retreat: Felidar Retreat
run('mox41_c9_felidar_retreat', 'Felidar Retreat: Aterrizaje modal (Gato Bestia 2/2 o +1/+1 y vigilancia) respetando blanked', () => {
  const g = duel(['mtg_plains', 'mtg_plains']);
  const fr = addPerm(g, 0, 'mox41_c9_felidar_retreat');
  const ally = addPerm(g, 0, 'col_fdn_146');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'c35_mox41_felidar', 'Landfall debe usar selector serializable c35_mox41_felidar');
  pick(g, ch => ch.value === 'pump');
  drain(g);
  assert.strictEqual(ally.counters, 1);
  assert.strictEqual(g.kw(ally, 'vigilance'), true);

  g.s.turn++; g.P(0).landPlayed = false;
  fr.b2blankTurn = g.s.turn;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(!g.s.pending && ally.counters === 1, 'Si Felidar Retreat está blanked no debe disparar Aterrizaje');
});

// 25 (C9). c35_adeline_cathar: Adeline, Resplendent Cathar
run('c35_adeline_cathar', 'Adeline, Resplendent Cathar: fuerza */4 respetando blanked (0/4) y al atacar crea Humano 1/1 girado y atacando', () => {
  const g = duel();
  const adeline = addPerm(g, 0, 'c35_adeline_cathar');
  const ally = addPerm(g, 0, 'col_fdn_146');
  assert.deepStrictEqual(g.stats(adeline), { p: 2, t: 4 }, 'Antes de atacar controla 2 criaturas -> 2/4');
  assert(g.declareAttackers(0, [ally.uid]), 'Debe disparar incluso si ataca otra criatura');
  drain(g);
  const hum = g.creatures(0).find(c => c.id === 'b2t_human');
  assert(hum && hum.tapped === true, 'La ficha Humano 1/1 debe entrar girada');
  assert(g.s.attackers.includes(hum.uid), 'La ficha Humano 1/1 debe entrar atacando');
  assert.deepStrictEqual(g.stats(adeline), { p: 3, t: 4 }, 'Con la ficha ahora controla 3 criaturas -> 3/4');

  adeline.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(adeline), { p: 0, t: 4 }, 'Blanked deja su CDA en 0/4');
});

const failed = results.filter(r => !r.ok);
console.log(`✓ Lote 077 completado: ${results.length - failed.length} pasaron, ${failed.length} fallaron`);
if (failed.length) {
  console.log('Fallaron IDs:', failed.map(f => f.id).join(', '));
  process.exit(1);
}
