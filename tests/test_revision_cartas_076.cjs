/* Suite de auditoría individual v0.2.76 — 25 cartas de C8 (Ghalta) */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 86000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_forest');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_forest');
  const g = new Duel({ seed: 76, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.P(0).ai = false;
  g.P(1).ai = false;
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_forest')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 35 - p1Lib.length)).fill('mtg_forest')).map(id => mkCard(id, 1));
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
  const img = 'art/cards/mox_c1_c15/lci-214.webp';
  const def = (id, obj) => {
    if (!C[id]) C[id] = Object.assign({ id, r: 1, g: '🃏', faceImage: img, img }, obj);
  };
  def('l76_aux_human', {
    name: 'Caballero Aux L76', type: 'creature', cardTypes: ['creature'],
    cost: '2S', el: 'S', p: 4, t: 4, kw: [], sub: 'Humano Caballero', types: ['Humano', 'Caballero']
  });
  def('l76_aux_flyer', {
    name: 'Halcón Aux L76', type: 'creature', cardTypes: ['creature'],
    cost: '1M', el: 'M', p: 2, t: 4, kw: ['flying'], sub: 'Ave', types: ['Ave']
  });
  def('l76_aux_artifact', {
    name: 'Relicario Aux L76', type: 'artifact', cardTypes: ['artifact'],
    cost: '2', el: '', kw: [], tx: ''
  });
  def('l76_aux_vehicle', {
    name: 'Carro Aux L76', type: 'artifact', cardTypes: ['artifact'],
    cost: '3', el: '', sub: 'Vehículo', types: ['Vehículo'], p: 4, t: 4, kw: [], tx: ''
  });
  def('l76_aux_counter', {
    name: 'Anular Aux L76', type: 'instant', cardTypes: ['instant'],
    cost: '1M', el: 'M', col: { counter: 'any' }, fx: [{ k: 'gain', n: 0 }], tx: 'Contrarresta el hechizo objetivo.'
  });
  def('l76_aux_legend', {
    name: 'Leyenda Blanca Aux L76', type: 'creature', cardTypes: ['creature'],
    cost: '2S', el: 'S', p: 3, t: 3, kw: [], sub: 'Héroe', types: ['Héroe'], legendary: true
  });
  def('l76_aux_destroy_art', {
    name: 'Romper Artefacto Aux L76', type: 'instant', cardTypes: ['instant'],
    cost: '1V', el: 'V', tg: 'artifact', fx: [{ k: 'destroy', w: 't' }], tx: 'Destruye el artefacto objetivo.'
  });
  def('l76_aux_ward', {
    name: 'Centinela Ward L76', type: 'creature', cardTypes: ['creature'],
    cost: '2S', el: 'S', p: 2, t: 2, kw: [], sub: 'Soldado', types: ['Soldado'],
    col: { ward: { mana: 2 } }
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

// 1. mox41_c8_staggering_size: Staggering Size
run('mox41_c8_staggering_size', 'Staggering Size: +3/+3 y arrollar a cualquier criatura objetivo (propia o rival)', () => {
  const d = C.mox41_c8_staggering_size;
  assert(d && d.type === 'instant' && d.cost === '1V');
  assert.strictEqual(d.tg, 'c', 'Oracle dice "Target creature", debe aceptar criaturas propias y rivales');

  const g = duel(['mox41_c8_staggering_size']);
  addLands(g, 0, 'mtg_forest', 2);
  const foe = addPerm(g, 1, 'l76_aux_flyer'); // 2/4
  const legal = g.legal(0, d, 0, []);
  assert(legal.includes(foe.uid), 'Debe poder hacer objetivo a una criatura rival');
  assert(g.play(0, g.P(0).hand[0].uid, [foe.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(foe), { p: 5, t: 7 }, 'Debe dar +3/+3');
  assert.strictEqual(g.kw(foe, 'trample'), true, 'Debe otorgar arrollar');
});

// 2. col_fdn_110: Quakestrider Ceratops
run('col_fdn_110', 'Quakestrider Ceratops: Dinosaurio vanilla 12/8 por {3}{G}{G}{G}', () => {
  const d = C.col_fdn_110;
  assert(d && d.type === 'creature' && d.cost === '3VVV');
  assert.strictEqual(d.p, 12);
  assert.strictEqual(d.t, 8);
  assert(MR.hasSubtype(d, 'Dinosaurio'));
  assert(!d.kw || d.kw.length === 0);
});

// 3. mox41_terrian_world_tyrant: Terrian, World Tyrant
run('mox41_terrian_world_tyrant', 'Terrian, World Tyrant: Dinosaurio Cieno legendario vanilla 9/7 por {2}{G}{G}{G}', () => {
  const d = C.mox41_terrian_world_tyrant;
  assert(d && d.type === 'creature' && d.cost === '2VVV');
  assert.strictEqual(d.legendary, true);
  assert.strictEqual(d.p, 9);
  assert.strictEqual(d.t, 7);
  assert(MR.hasSubtype(d, 'Dinosaurio') && MR.hasSubtype(d, 'Cieno'));
});

// 4. col_spm_116: Spider-Rex, Daring Dino
run('col_spm_116', 'Spider-Rex, Daring Dino: Araña Dinosaurio Héroe legendario 6/6 con alcance, arrolla y rebatir {2}', () => {
  const d = C.col_spm_116;
  assert(d && d.legendary && d.cost === '4VV' && d.p === 6 && d.t === 6);
  const g = duel();
  const srex = addPerm(g, 1, 'col_spm_116');
  assert(g.kw(srex, 'reach') && g.kw(srex, 'trample'));
  assert.deepStrictEqual(g.wardFor(0, srex.uid), { mana: 2 });
});

// 5. mox41_glorious_decay: Glorious Decay
run('mox41_glorious_decay', 'Glorious Decay: modo 3 exige carta objetivo de un cementerio y exilia exactamente la elegida', () => {
  const gEmpty = duel(['mox41_glorious_decay']);
  addLands(gEmpty, 0, 'mtg_forest', 2);
  assert.strictEqual(gEmpty.playable(0, gEmpty.P(0).hand[0].uid), false, 'Sin objetivos en campo ni cementerio no debe poder lanzarse');

  const g = duel(['mox41_glorious_decay']);
  addLands(g, 0, 'mtg_forest', 2);
  const graveCard = mkCard('mtg_plains', 1);
  g.P(1).grave.push(graveCard);
  const hBefore = g.P(0).hand.length;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'col_cast_mode');
  pick(g, ch => /Exiliar/i.test(ch.label));
  assert(g.s.pending && g.s.pending.action.kind === 'col_cast_target', 'Modo 3 debe pedir carta objetivo de cementerio');
  pick(g, ch => ch.value === graveCard.uid);
  drain(g);
  assert.strictEqual(g.P(1).grave.length, 0, 'La carta elegida debe salir del cementerio');
  assert(g.P(1).exile.some(x => x.uid === graveCard.uid), 'La carta objetivo debe quedar en exilio');
  assert.strictEqual(g.P(0).hand.length, hBefore, 'Debe exiliar y robar 1 carta (-1 +1 = 0)');
});

// 6. col_msh_185: Savage Land Dinosaur
run('col_msh_185', 'Savage Land Dinosaur: arrolla y ciclo de tierra básica {2} incluso en modo Rush', () => {
  const g = duel(['col_msh_185']);
  g.s.rush = true;
  g.P(0).lib = [mkCard('mox41_gigantosaurus', 0)];
  g.P(0).landLib = [mkCard('mtg_plains', 0)];
  addLands(g, 0, 'mtg_forest', 2);
  const sld = g.P(0).hand[0];
  assert(g.canCycle(0, sld.uid), 'Debe poder ciclar en modo Rush');
  assert(g.cycle(0, sld.uid), 'Ciclar debe tener éxito');
  assert(g.s.pending && g.s.pending.choices.some(ch => ch.label === 'Plains'), 'Debe encontrar la tierra básica en landLib en Rush');
  pick(g, ch => ch.label === 'Plains');
  drain(g);
  assert(g.P(0).hand.some(c => c.id === 'mtg_plains'), 'La básica debe llegar a la mano');
  assert(g.P(0).grave.some(c => c.uid === sld.uid), 'El Dinosaurio descartado debe ir al cementerio');
});

// 7. col_fra_260: Ghalta the Unstoppable
run('col_fra_260', 'Ghalta the Unstoppable: descuento por mayor fuerza propia (no del rival activo) + arrolla a tus criaturas', () => {
  const g = duel([], ['col_fra_260']);
  addPerm(g, 0, 'mox41_gigantosaurus'); // 10/10 del jugador activo 0
  addPerm(g, 1, 'l76_aux_flyer'); // 2/4 del jugador 1 no activo
  g.s.active = 0;
  const costP1 = g.spellCost(1, C.col_fra_260, { zone: 'hand', targets: [] });
  assert.strictEqual(costP1.g, 6, 'El descuento de P1 debe usar SU mayor fuerza (2 -> 8-2=6), nunca el 10 del rival activo');

  const ghalta = addPerm(g, 0, 'col_fra_260');
  const other = addPerm(g, 0, 'l76_aux_flyer');
  assert.strictEqual(g.kw(ghalta, 'trample'), true);
  assert.strictEqual(g.kw(other, 'trample'), true);
});

// 8. mox41_c8_return_of_the_wildspeaker: Return of the Wildspeaker
run('mox41_c8_return_of_the_wildspeaker', 'Return of the Wildspeaker: modal oficial (robar >=5 sin tope o +3/+3 a no Humanos)', () => {
  const g = duel(['mox41_c8_return_of_the_wildspeaker', 'mox41_c8_return_of_the_wildspeaker']);
  addLands(g, 0, 'mtg_forest', 10);
  const dino = addPerm(g, 0, 'mox41_gigantosaurus'); // 10/10 no Humano
  const human = addPerm(g, 0, 'l76_aux_human'); // 4/4 Humano
  // Con 1 Humano 4/4 y 1 Dino 10/10: robar debe robar 10 (no tope de 5)
  const h0 = g.P(0).hand.length;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  pick(g, ch => /Robar/i.test(ch.label));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, h0 - 1 + 10, 'Debe robar 10 cartas sin tope de 5');

  // Modo 2: +3/+3 solo a no Humanos
  const second = g.P(0).hand.find(c => c.id === 'mox41_c8_return_of_the_wildspeaker');
  assert(g.play(0, second.uid, []));
  pick(g, ch => /\+3\/\+3/i.test(ch.label));
  drain(g);
  assert.deepStrictEqual(g.stats(dino), { p: 13, t: 13 }, 'No Humano recibe +3/+3');
  assert.deepStrictEqual(g.stats(human), { p: 4, t: 4 }, 'Humano NO debe recibir +3/+3');
});

// 9. mox41_c8_the_great_henge: The Great Henge
run('mox41_c8_the_great_henge', 'The Great Henge: legendaria, descuento {X}, {T}: {V}{V} + 2 vidas y ETB solo en no ficha ni blanked', () => {
  const d = C.mox41_c8_the_great_henge;
  assert.strictEqual(d.legendary, true, 'The Great Henge debe ser legendaria');

  const g = duel(['mox41_c8_the_great_henge']);
  addPerm(g, 0, 'mox41_gigantosaurus'); // 10/10 -> descuento 10 -> solo {V}{V}
  addLands(g, 0, 'mtg_forest', 2);
  const cost = g.spellCost(0, d, { zone: 'hand', targets: [] });
  assert.strictEqual(cost.g, 0);
  assert.deepStrictEqual(cost.c, ['V', 'V']);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  const henge = g.P(0).field.find(c => c.id === 'mox41_c8_the_great_henge');
  assert(henge, 'Debe poder pagarse con 2 Bosques gracias al descuento');

  // Tap para maná {V}{V} y +2 vidas en pago automático
  assert(g.pay(0, { g: 0, c: ['V', 'V'] }), 'The Great Henge debe generar 2 verdes {V}{V}');
  assert.strictEqual(henge.tapped, true);
  assert.strictEqual(g.P(0).life, 42, 'Al agregarse maná de Henge debes ganar 2 vidas');

  // ETB: no ficha gana +1/+1 y roba 1; ficha NO dispara
  const handBefore = g.P(0).hand.length;
  const ally = g.enter(0, mkCard('l76_aux_flyer', 0), {});
  drain(g);
  assert.strictEqual(ally.counters, 1, 'Criatura no ficha debe recibir +1/+1');
  assert.strictEqual(g.P(0).hand.length, handBefore + 1, 'Criatura no ficha debe robar 1 carta');

  const handTokBefore = g.P(0).hand.length;
  const toks = g.createTokens(0, 'l76_aux_flyer', 1);
  drain(g);
  assert.strictEqual(toks[0].counters || 0, 0, 'Ficha NO debe recibir +1/+1 de The Great Henge');
  assert.strictEqual(g.P(0).hand.length, handTokBefore, 'Ficha NO debe hacer robar carta');
});

// 10. mox41_c8_heroic_intervention: Heroic Intervention
run('mox41_c8_heroic_intervention', 'Heroic Intervention: todos tus permanentes (también artefactos) ganan antimaleficio e indestructible', () => {
  const g = duel(['mox41_c8_heroic_intervention'], ['l76_aux_destroy_art']);
  addLands(g, 0, 'mtg_forest', 2);
  addLands(g, 1, 'mtg_forest', 2);
  const art = addPerm(g, 0, 'l76_aux_artifact');
  const cr = addPerm(g, 0, 'l76_aux_flyer');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(g.kw(art, 'hexproof') && g.kw(art, 'indestructible'), 'El artefacto propio debe tener antimaleficio e indestructible');
  assert(g.kw(cr, 'hexproof') && g.kw(cr, 'indestructible'), 'La criatura propia debe tener antimaleficio e indestructible');
  const legalOpp = g.legal(1, C.l76_aux_destroy_art, 0, []);
  assert(!legalOpp.includes(art.uid), 'El rival no puede hacer objetivo al artefacto con antimaleficio');
  g.destroyPermanents([art, cr]);
  assert(g.current(art) && g.current(cr), 'Ningún permanente protegido debe destruirse');
});

// 11. mox41_rampaging_brontodon: Rampaging Brontodon
run('mox41_rampaging_brontodon', 'Rampaging Brontodon: +1/+1 por cada tierra al atacar (y no dispara si está blanked)', () => {
  const g = duel();
  addLands(g, 0, 'mtg_forest', 4);
  const rb = addPerm(g, 0, 'mox41_rampaging_brontodon');
  assert(g.declareAttackers(0, [rb.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(rb), { p: 11, t: 11 }, 'Con 4 tierras debe ser 11/11 al atacar');

  g.cleanup(0);
  g.s.active = 0; g.s.phase = 'main1'; g.s.turn++;
  rb.tapped = false;
  rb.b2blankTurn = g.s.turn;
  assert(g.declareAttackers(0, [rb.uid]));
  drain(g);
  assert.deepStrictEqual(g.stats(rb), { p: 7, t: 7 }, 'Si pierde habilidades (blanked) no debe hincharse al atacar');
});

// 12. mox41_c8_overwhelming_stampede: Overwhelming Stampede
run('mox41_c8_overwhelming_stampede', 'Overwhelming Stampede: otorga +X/+X y arrollar real (kw("trample") === true)', () => {
  const g = duel(['mox41_c8_overwhelming_stampede']);
  addLands(g, 0, 'mtg_forest', 5);
  const big = addPerm(g, 0, 'mox41_gigantosaurus'); // 10/10
  const small = addPerm(g, 0, 'l76_aux_flyer'); // 2/4
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.deepStrictEqual(g.stats(big), { p: 20, t: 20 });
  assert.deepStrictEqual(g.stats(small), { p: 12, t: 14 });
  assert.strictEqual(g.kw(small, 'trample'), true, 'La criatura debe ganar realmente la palabra clave trample');
});

// 13. mox41_mosswort_bridge: Mosswort Bridge
run('mox41_mosswort_bridge', 'Mosswort Bridge: entra girada, Escondite 4 (JSON) y lanza la escondida gratis con fuerza 10+', () => {
  const g = duel(['mox41_mosswort_bridge'], [], ['mtg_plains', 'mox41_gigantosaurus', 'mtg_forest', 'mtg_swamp']);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  const bridge = g.P(0).field.find(c => c.id === 'mox41_mosswort_bridge');
  assert(bridge && bridge.tapped === true, 'Mosswort Bridge debe entrar girada');
  drain(g);
  assert(g.s.pending && g.s.pending.action.kind === 'l76_mosswort_pick', 'Debe abrir Escondite 4');
  const g2 = saveRestore(g);
  pick(g2, ch => ch.label === 'Gigantosaurus');
  drain(g2);
  const bridge2 = g2.find(bridge.uid);
  assert(bridge2.l76Hideaway, 'La carta escondida debe quedar vinculada al puente');
  assert.strictEqual(g2.P(0).exile.length, 1, '1 carta exiliada boca abajo');
  assert.strictEqual(g2.P(0).exile[0].faceDown, true);

  // Sin fuerza 10+, no puede activar
  bridge2.tapped = false;
  addLands(g2, 0, 'mtg_forest', 1);
  const playIdxBefore = g2.abilities(bridge2).findIndex(a => a.kind === 'l76MosswortPlay');
  assert(playIdxBefore >= 0);
  assert.strictEqual(g2.abilityOK(bridge2, g2.abilities(bridge2)[playIdxBefore], playIdxBefore), false, 'Sin fuerza total 10+ no se puede activar');

  // Con fuerza 10+, activa pagando {G} + {T} (no puede girarse a sí misma para pagar su propio {G})
  addPerm(g2, 0, 'mox41_gigantosaurus');
  assert.strictEqual(g2.abilityOK(bridge2, g2.abilities(bridge2)[playIdxBefore], playIdxBefore), true);
  assert(g2.useAbility(0, bridge2, playIdxBefore));
  assert.strictEqual(bridge2.tapped, true);
  assert(g2.s.pending && g2.s.pending.action.kind === 'l76_mosswort_play');
  pick(g2, ch => ch.value === true);
  drain(g2);
  assert.strictEqual(g2.creatures(0).filter(c => c.id === 'mox41_gigantosaurus').length, 2, 'La carta escondida debe haberse jugado al campo');
});

// 14. mox41_gigantosaurus: Gigantosaurus
run('mox41_gigantosaurus', 'Gigantosaurus: Dinosaurio vanilla 10/10 por {G}{G}{G}{G}{G}', () => {
  const d = C.mox41_gigantosaurus;
  assert(d && d.type === 'creature' && d.cost === 'VVVVV' && d.p === 10 && d.t === 10);
  assert(MR.hasSubtype(d, 'Dinosaurio'));
});

// 15. mox41_c8_beast_whisperer: Beast Whisperer
run('mox41_c8_beast_whisperer', 'Beast Whisperer: roba 1 (solo 1, no 2) al lanzar un hechizo de criatura', () => {
  const g = duel(['l76_aux_flyer']);
  addLands(g, 0, 'mtg_forest', 2);
  addLands(g, 0, 'mtg_island', 2);
  const bw = addPerm(g, 0, 'mox41_c8_beast_whisperer');
  const h0 = g.P(0).hand.length;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, h0, 'Debe robar exactamente 1 carta al lanzar 1 criatura (-1 +1 = 0), aunque es cierto que B1 y C35 no deben duplicar');

  bw.b2blankTurn = g.s.turn;
  g.P(0).hand.push(mkCard('l76_aux_flyer', 0));
  const h1 = g.P(0).hand.length;
  assert(g.play(0, g.P(0).hand[g.P(0).hand.length - 1].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).hand.length, h1 - 1, 'Si está blanked no debe robar');
});

// 16. mox41_c8_carnage_tyrant: Carnage Tyrant
run('mox41_c8_carnage_tyrant', 'Carnage Tyrant: no puede ser contrarrestado, arrolla y antimaleficio', () => {
  const g = duel(['mox41_c8_carnage_tyrant'], ['l76_aux_counter']);
  addLands(g, 0, 'mtg_forest', 6);
  addLands(g, 1, 'mtg_island', 2);
  const ct = g.P(0).hand[0];
  assert(g.play(0, ct.uid, []));
  // Si entró directo sin preguntar contrarrestar es porque counterOptions devolvió []
  assert(!g.s.pending || g.s.pending.pl !== 1, 'El rival no debe recibir ventana de contrarrestar contra Carnage Tyrant');
  drain(g);
  const perm = g.P(0).field.find(c => c.id === 'mox41_c8_carnage_tyrant');
  assert(perm && g.kw(perm, 'trample') && g.kw(perm, 'hexproof'), 'Carnage Tyrant debe entrar con arrollar y antimaleficio');
});

// 17. mox41_c8_unnatural_growth: Unnatural Growth
run('mox41_c8_unnatural_growth', 'Unnatural Growth: duplica F/R al comienzo de tu combate y del combate rival', () => {
  const g = duel();
  addPerm(g, 0, 'mox41_c8_unnatural_growth');
  const ally = addPerm(g, 0, 'l76_aux_flyer'); // 2/4
  g.s.phase = 'main1';
  g.s.active = 0;
  assert(g.beginCombat(0));
  drain(g);
  assert.deepStrictEqual(g.stats(ally), { p: 4, t: 8 }, 'Debe duplicar F/R en tu combate');
  g.cleanup(0);
  g.s.turn++;
  g.s.active = 1;
  g.s.phase = 'main1';
  assert(g.beginCombat(1));
  drain(g);
  assert.deepStrictEqual(g.stats(ally), { p: 4, t: 8 }, 'Debe duplicar F/R también al comienzo del combate rival');
});

// 18. mox41_c8_surrak_and_goreclaw: Surrak and Goreclaw
run('mox41_c8_surrak_and_goreclaw', 'Surrak and Goreclaw: legendaria, arrolla a otras criaturas, +1/+1 y prisa solo a no ficha ni blanked', () => {
  assert.strictEqual(C.mox41_c8_surrak_and_goreclaw.legendary, true, 'Debe ser legendaria');
  const g = duel();
  const surrak = addPerm(g, 0, 'mox41_c8_surrak_and_goreclaw');
  const nontok = g.enter(0, mkCard('l76_aux_flyer', 0), {});
  drain(g);
  assert.strictEqual(nontok.counters, 1, 'Otra criatura no ficha entra con +1/+1');
  assert.strictEqual(g.kw(nontok, 'haste'), true, 'Otra criatura no ficha gana prisa');
  assert.strictEqual(g.kw(nontok, 'trample'), true, 'Otras criaturas ganan arrollar');

  const toks = g.createTokens(0, 'l76_aux_flyer', 1);
  drain(g);
  assert.strictEqual(toks[0].counters || 0, 0, 'Ficha NO debe recibir +1/+1');
  assert.strictEqual(g.kw(toks[0], 'haste'), false, 'Ficha NO debe ganar prisa');
  assert.strictEqual(g.kw(toks[0], 'trample'), true, 'Las fichas sí reciben arrollar mientras Surrak esté vivo');

  surrak.b2blankTurn = g.s.turn;
  assert.strictEqual(g.kw(toks[0], 'trample'), false, 'Si Surrak está blanked no da arrollar');
});

// 19. mox41_c8_delighted_halfling: Delighted Halfling
run('mox41_c8_delighted_halfling', 'Delighted Halfling: {C} para cualquier coste; cualquier color solo para legendarios y los vuelve incontrarrestables', () => {
  const g = duel(['l76_aux_legend'], ['l76_aux_counter']);
  addLands(g, 0, 'mtg_forest', 2);
  addLands(g, 1, 'mtg_island', 2);
  const dh = addPerm(g, 0, 'mox41_c8_delighted_halfling');

  // Para coste coloreado no legendario (ej. Staggering Size 1V = {1}{V}, con 0 tierras) NO puede dar {V}
  const sourcesNonLeg = g.manaSources(0, { g: 1, c: ['V'], isSpell: true, spellId: 'mox41_c8_staggering_size' })
    .filter(s => (s.card && s.card.uid === dh.uid) || s.uid === dh.uid);
  assert(sourcesNonLeg.length === 1 && sourcesNonLeg[0].colors === 'C', 'Para hechizos no legendarios solo da {C}');

  // Para coste {2}{S} de hechizo legendario con 2 Bosques + Delighted Halfling, paga el {S} y lo vuelve incontrarrestable
  const leg = g.P(0).hand[0];
  assert(g.play(0, leg.uid, []));
  assert(!g.s.pending || g.s.pending.pl !== 1, 'El hechizo legendario pagado con Delighted Halfling no puede contrarrestarse');
  drain(g);
  assert(g.P(0).field.some(c => c.id === 'l76_aux_legend'), 'El permanente legendario debe resolver al campo');
});

// 20. mox41_c8_ghalta_stampede_tyrant: Ghalta, Stampede Tyrant
run('mox41_c8_ghalta_stampede_tyrant', 'Ghalta, Stampede Tyrant: legendaria y al entrar permite elegir qué criaturas de la mano bajan (JSON)', () => {
  assert.strictEqual(C.mox41_c8_ghalta_stampede_tyrant.legendary, true, 'Debe ser legendaria');
  const g = duel(['mox41_c8_ghalta_stampede_tyrant', 'l76_aux_flyer', 'l76_aux_human', 'mtg_forest']);
  addLands(g, 0, 'mtg_forest', 8);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'l76_ghalta_pick', 'Debe ofrecer elegir qué criaturas bajar de la mano');
  const g2 = saveRestore(g);
  pick(g2, ch => ch.value === g2.P(0).hand.find(c => c.id === 'l76_aux_flyer').uid);
  pick(g2, ch => ch.value === 'DONE');
  drain(g2);
  assert(g2.P(0).field.some(c => c.id === 'l76_aux_flyer'), 'La criatura elegida debe entrar al campo');
  assert(g2.P(0).hand.some(c => c.id === 'l76_aux_human'), 'La criatura no elegida debe permanecer en la mano');
});

// 21. mox41_c8_pugnacious_hammerskull: Pugnacious Hammerskull
run('mox41_c8_pugnacious_hammerskull', 'Pugnacious Hammerskull: contador stun al atacar sin otro Dinosaurio (y el stun remueve de 1 en 1 en tu enderezar)', () => {
  const g = duel();
  const ph = addPerm(g, 0, 'mox41_c8_pugnacious_hammerskull');
  assert(g.declareAttackers(0, [ph.uid]));
  drain(g);
  assert.strictEqual(ph.stun, 1, 'Sin otro Dinosaurio debe ganar 1 contador de aturdimiento');
  // Con 2 contadores stun: 1er turno baja a 1 (sigue girado), 2do baja a 0 (sigue girado), 3er turno se endereza
  ph.stun = 2;
  g.startTurn(0);
  assert.strictEqual(ph.tapped, true, 'No debe enderezarse mientras quita el 1er contador stun');
  assert.strictEqual(ph.stun, 1, 'Debe quitar exactamente 1 contador stun, no borrar todos a 0');
  g.startTurn(0);
  assert.strictEqual(ph.tapped, true, 'Al quitar el último contador stun aún sustituye al enderezar');
  assert.strictEqual(ph.stun, 0, 'Debe quedar con 0 contadores stun');

  // Con otro Dinosaurio en campo, NO gana stun
  g.startTurn(0); // sin stun ya se endereza
  assert.strictEqual(ph.stun, 0);
  assert.strictEqual(ph.tapped, false);
  addPerm(g, 0, 'mox41_gigantosaurus');
  g.s.phase = 'main1';
  assert(g.declareAttackers(0, [ph.uid]));
  drain(g);
  assert.strictEqual(ph.stun || 0, 0, 'Con otro Dinosaurio al atacar no debe ganar contador stun');
});

// 22. mox41_c8_hulking_raptor: Hulking Raptor
run('mox41_c8_hulking_raptor', 'Hulking Raptor: Rebatir {2} y {G}{G} al comienzo de tu primera fase principal', () => {
  const g = duel();
  const hr = addPerm(g, 0, 'mox41_c8_hulking_raptor');
  assert.deepStrictEqual(g.wardFor(1, hr.uid), { mana: 2 });
  g.startTurn(0);
  assert.strictEqual((g.P(0).manaPool && g.P(0).manaPool.V) || 0, 2, 'Debe agregar {G}{G} en main1');
  g.P(0).manaPool = {};
  hr.b2blankTurn = g.s.turn + 1;
  g.startTurn(0);
  assert.strictEqual((g.P(0).manaPool && g.P(0).manaPool.V) || 0, 0, 'Si está blanked no debe agregar maná');
});

// 23. mox41_c8_vaultborn_tyrant: Vaultborn Tyrant
run('mox41_c8_vaultborn_tyrant', 'Vaultborn Tyrant: ETB fuerza 4+ (+3 vidas, roba 1, respeta blanked) y al morir no ficha crea ficha copia artefacto', () => {
  const g = duel();
  const hand0 = g.P(0).hand.length;
  const vt = g.enter(0, mkCard('mox41_c8_vaultborn_tyrant', 0), {});
  drain(g);
  assert.strictEqual(g.P(0).life, 43, 'Al entrar gana 3 vidas');
  assert.strictEqual(g.P(0).hand.length, hand0 + 1, 'Al entrar roba 1 carta');

  g.enter(0, mkCard('mox41_gigantosaurus', 0), {});
  drain(g);
  assert.strictEqual(g.P(0).life, 46, 'Con otra criatura 4+ vuelve a ganar 3 vidas');
  assert.strictEqual(g.P(0).hand.length, hand0 + 2, 'Y vuelve a robar 1 carta');

  g.die([vt]);
  drain(g);
  const tok = g.P(0).field.find(c => c.id === 'mox41_c8_vaultborn_tyrant' && c.token);
  assert(tok, 'Al morir no ficha debe crear una ficha copia');
  assert.strictEqual(g.permanentType(tok, 'artifact'), true, 'La ficha copia debe ser artefacto además de criatura');
  assert.strictEqual(g.P(0).life, 49, 'La ficha copia 6/6 dispara su ETB (+3 vidas)');

  // La ficha al morir NO debe crear otra ficha
  g.die([tok]);
  drain(g);
  assert(!g.P(0).field.some(c => c.id === 'mox41_c8_vaultborn_tyrant'), 'Si muere siendo ficha no debe crear otra ficha');
});

// 24. mox41_c8_agonasaur_rex: Agonasaur Rex
run('mox41_c8_agonasaur_rex', 'Agonasaur Rex: Arrolla, Ciclo {2}{G} con 2 contadores +1/+1, arrollar e indestructible a criatura o Vehículo (JSON + Ward)', () => {
  const g = duel(['mox41_c8_agonasaur_rex']);
  addLands(g, 0, 'mtg_forest', 3);
  const veh = addPerm(g, 0, 'l76_aux_vehicle');
  const h0 = g.P(0).hand.length;
  const rex = g.P(0).hand[0];
  assert(g.canCycle(0, rex.uid), 'Debe poder activarse Ciclo {2}{G}');
  assert(g.cycle(0, rex.uid));
  assert.strictEqual(g.P(0).hand.length, h0, 'Ciclar roba 1 carta tras descartar (-1 +1 = 0)');
  assert(g.s.pending && g.s.pending.action.kind === 'l76_agonasaur_target', 'Debe permitir elegir hasta una criatura o Vehículo objetivo');
  const g2 = saveRestore(g);
  const veh2 = g2.find(veh.uid);
  pick(g2, ch => ch.value === veh2.uid);
  drain(g2);
  assert.strictEqual(veh2.counters, 2, 'Debe poner 2 contadores +1/+1 sobre el Vehículo');
  assert(g2.kw(veh2, 'trample') && g2.kw(veh2, 'indestructible'), 'Debe ganar arrollar e indestructible hasta fin de turno');
});

// 25. mox41_c8_regal_imperiosaur: Regal Imperiosaur
run('mox41_c8_regal_imperiosaur', 'Regal Imperiosaur: otros Dinosaurios +1/+1 y respeta blanked', () => {
  const g = duel();
  const ri = addPerm(g, 0, 'mox41_c8_regal_imperiosaur');
  const otherDino = addPerm(g, 0, 'mox41_gigantosaurus');
  const nonDino = addPerm(g, 0, 'l76_aux_flyer');
  assert.deepStrictEqual(g.stats(ri), { p: 5, t: 4 }, 'No se da bono a sí mismo');
  assert.deepStrictEqual(g.stats(otherDino), { p: 11, t: 11 }, 'Da +1/+1 a otros Dinosaurios');
  assert.deepStrictEqual(g.stats(nonDino), { p: 2, t: 4 }, 'No da bono a no Dinosaurios');

  ri.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(otherDino), { p: 10, t: 10 }, 'Si está blanked deja de dar el bono');
});

const failed = results.filter(r => !r.ok);
console.log(`✓ Lote 076 completado: ${results.length - failed.length} pasaron, ${failed.length} fallaron`);
if (failed.length) {
  console.log('Fallaron IDs:', failed.map(f => f.id).join(', '));
  process.exit(1);
}
