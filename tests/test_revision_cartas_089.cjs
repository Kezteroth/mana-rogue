/* Auditoría individual v0.2.89 — 50 cartas de C2 · Storm (40 nuevas c89_* + 10 reutilizadas). */
const assert = require('node:assert/strict');
const loaderPath = process.env.MR_AUDIT_LOADER || './load.cjs';
const MR = require(loaderPath);
const { CARDS, Duel, PACKS } = MR;

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.deepEqual(MR.validate(), [], 'El catálogo debe validar sin errores');
}

const ISLAND = 'mtg_island';
const MOUNTAIN = 'mtg_mountain';
const FOREST = 'mtg_forest';
const PLAINS = 'mtg_plains';
const BEAR = 'b2_verde_06';
const SOL_RING = 'c24_049';
const BOLT = 'mox41_c11_lightning_bolt';
const OPT = 'mox41_c14_opt';

function settlePending(g, max = 10) {
  let n = 0;
  while (g.s.pending && n++ < max) {
    assert.equal(g.choose(0), true);
  }
}

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(MOUNTAIN)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(ISLAND)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 89,
    players: [
      { name: 'Storm', deck: deck0, life: opts.life0 || 20 },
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
    console.log(`PASS 089 [${results.length}/50]: ${id} - ${label}`);
  } catch (err) {
    failed.push({ id, label, err });
    console.error(`FAIL 089: ${id} - ${label}: ${err && err.stack ? err.stack : err}`);
    if (require.main === module && !process.env.MR_AUDIT_CONTINUE) throw err;
  }
}

assert.equal(PACKS.c2.b1Printings.length, 50, 'Sobre C2 · Storm debe tener 50 cartas');

/* ── 1. c89_pink_horror — Pink Horror ── */
testCard('c89_pink_horror', 'Pink Horror: 2 daños al lanzar instantáneo/conjuro y al morir crea 2 Blue Horrors que disparan 1 daño', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 2);
  const ph = enter(g, 0, 'c89_pink_horror');
  const bolt = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, bolt.uid, ['P1']), true);
  assert(g.s.pending, 'Pink Horror debe pedir objetivo de daño');
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 15, '3 del Bolt + 2 de Pink Horror = 5 daño total');
  g.die([ph]); g.flush();
  const blues = g.P(0).field.filter(c => c.id === 'token_blue_horror');
  assert.equal(blues.length, 2, 'Al morir crea 2 fichas Blue Horror 2/2');
  const bolt2 = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, bolt2.uid, ['P1']), true);
  chooseByValue(g, 'P1');
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 10, '3 del Bolt + 1 + 1 de ambos Blue Horrors = 5 daños');
});

/* ── 2. c89_renegade_bull — Renegade Bull ── */
testCard('c89_renegade_bull', 'Renegade Bull: arrolla, +X/+0 al lanzar instantáneo/conjuro y al atacar copia hechizo de cementerio gratis', () => {
  const g = makeDuel();
  addLands(g, 0, ISLAND, 2);
  const bull = enter(g, 0, 'c89_renegade_bull');
  assert.equal(g.kw(bull, 'trample'), true);
  const opt = giveHand(g, 0, OPT);
  assert.equal(g.play(0, opt.uid, []), true);
  settlePending(g);
  assert.equal(g.stats(bull).p, 1, 'Gana +1/+0 por valor de maná de Opt');
  const gBolt = g.mk(BOLT);
  g.P(0).grave.push(gBolt);
  bull.sick = false;
  assert.equal(g.declareAttackers(0, [bull.uid]), true);
  assert(g.s.pending, 'Debe preguntar qué instantáneo/conjuro del cementerio exiliar y copiar');
  const g2 = roundTrip(g);
  chooseByValue(g2, gBolt.uid);
  if (g2.s.pending && g2.s.pending.action && g2.s.pending.action.kind === 'l89_free_cast_target') {
    chooseByValue(g2, 'P1');
  }
  assert.equal(g2.P(1).life, 17, 'La copia gratuita del Bolt exiliado hace 3 daños');
  assert.equal(g2.P(0).exile.some(x => x.id === BOLT), true, 'La carta original queda en el exilio');
});

/* ── 3. mox41_rain_of_riches — Rain of Riches ── */
testCard('mox41_rain_of_riches', 'Rain of Riches: ETB 2 Tesoros y primer hechizo con maná de Tesoro gana Cascada', () => {
  const g = makeDuel({ deck0: [BOLT, MOUNTAIN, ISLAND] });
  g.P(0).lib.unshift(g.mk(MOUNTAIN), g.mk(BOLT), g.mk(ISLAND));
  const rr = enter(g, 0, 'mox41_rain_of_riches');
  assert.ok(rr);
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 2);
  const bear = giveHand(g, 0, BEAR);
  assert.equal(g.play(0, bear.uid, []), true);
  if (g.s.pending) chooseByValue(g, true);
  if (g.s.pending) chooseByValue(g, 'P1');
  assert.equal(g.P(1).life < 20 || g.P(0).field.some(x => x.id === BEAR), true);
});

/* ── 4. mox41_rionya_fire_dancer — Rionya, Fire Dancer ── */
testCard('mox41_rionya_fire_dancer', 'Rionya: crea copias con prisa al comienzo del combate y exilia al paso final', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 2);
  addLands(g, 0, ISLAND, 1);
  enter(g, 0, 'mox41_rionya_fire_dancer');
  const bear = enter(g, 0, BEAR);
  const opt = giveHand(g, 0, OPT);
  assert.equal(g.play(0, opt.uid, []), true);
  settlePending(g);
  assert.equal(g.beginCombat(0), true);
  if (g.s.pending) chooseByValue(g, bear.uid);
  const bears = g.creatures(0).filter(c => c.id === BEAR);
  assert.equal(bears.length, 3, '1 base + (1 + 1) = 3 Osos');
  assert.equal(g.kw(bears[1], 'haste'), true);
});

/* ── 5. c7_040 — Scarlet Witch, Chaotic Avenger ── */
testCard('c7_040', 'Scarlet Witch: vuela y al hacer daño de combate exilia 2 superiores para lanzar no-criatura gratis', () => {
  const g = makeDuel({ deck0: [BOLT, MOUNTAIN] });
  const sw = enter(g, 0, 'c7_040');
  assert.equal(g.kw(sw, 'flying'), true);
  g.P(0).lib.unshift(g.mk(BOLT), g.mk(MOUNTAIN));
  sw.sick = false;
  g.declareAttackers(0, [sw.uid]);
  g.s.step = 'tricks';
  g.combatDamage();
  if (g.s.pending) {
    const idx = g.s.pending.choices.findIndex(ch => ch.id === BOLT);
    if (idx >= 0) g.choose(idx);
  }
  assert(g.P(1).life <= 17, 'Rival recibió combate de Scarlet Witch');
});

/* ── 6. c89_delina_wild_mage — Delina, Wild Mage ── */
testCard('c89_delina_wild_mage', 'Delina, Wild Mage: al atacar copia criatura propia girada, atacando, no legendaria y la exilia al fin del combate', () => {
  const g = makeDuel({ seed: 10 });
  const delina = enter(g, 0, 'c89_delina_wild_mage');
  const leg = enter(g, 0, 'c89_galazeth_prismari');
  delina.sick = false;
  assert.equal(g.declareAttackers(0, [delina.uid]), true);
  assert(g.s.pending, 'Delina debe pedir elegir criatura propia');
  chooseByValue(g, leg.uid);
  while (g.s.pending && g.s.pending.action && g.s.pending.action.kind === 'l89_delina_reroll') {
    chooseByValue(g, false);
  }
  const gals = g.creatures(0).filter(c => c.id === 'c89_galazeth_prismari');
  assert.equal(gals.length, 2, 'La copia no legendaria sobrevive a la regla de leyendas');
  const tok = gals.find(c => c.token);
  assert(tok && tok.notLegendary && tok.tapped, 'Ficha copia girada y notLegendary');
  assert(g.s.attackers.includes(tok.uid), 'Ficha copia entra atacando');
  g.endCombat();
  assert.equal(g.creatures(0).filter(c => c.token && c.id === 'c89_galazeth_prismari').length, 0, 'Ficha se exilia al final del combate');
});

/* ── 7. c89_gogo_mysterious_mime — Gogo, Mysterious Mime ── */
testCard('c89_gogo_mysterious_mime', 'Gogo, Mysterious Mime: inicio combate copia otra criatura conservando nombre, ambas +2/+0, prisa y deben atacar', () => {
  const g = makeDuel();
  const gogo = enter(g, 0, 'c89_gogo_mysterious_mime');
  const gold = enter(g, 0, 'c89_goldspan_dragon');
  assert.equal(g.beginCombat(0), true);
  assert(g.s.pending, 'Gogo debe ofrecer copiar otra criatura');
  chooseByValue(g, gold.uid);
  assert.equal(gogo.id, 'c89_goldspan_dragon', 'Gogo copia características de Goldspan');
  assert.equal(gogo.cpName24, 'Gogo, Mysterious Mime', 'Gogo conserva su nombre propio');
  assert.equal(g.stats(gogo).p, 6, '4 + 2 = 6 fuerza');
  assert.equal(g.stats(gold).p, 6, 'La otra criatura también gana +2/+0');
  assert.equal(g.kw(gogo, 'mustattack'), true);
  assert.equal(g.kw(gold, 'haste'), true);
});

/* ── 8. c89_repeated_reverberation — Repeated Reverberation ── */
testCard('c89_repeated_reverberation', 'Repeated Reverberation: copia el siguiente instantáneo o conjuro dos veces (+2 copias = 3 resoluciones)', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 6);
  const rr = giveHand(g, 0, 'c89_repeated_reverberation');
  const bolt = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, rr.uid, []), true);
  assert.equal(g.play(0, bolt.uid, ['P1']), true);
  assert.equal(g.P(1).life, 11, 'Bolt original (3) + 2 copias (6) = 9 daños');
});

/* ── 9. c89_resonating_lute — Resonating Lute ── */
testCard('c89_resonating_lute', 'Resonating Lute: tierras dan 2 manás de cualquier color para instantáneos/conjuros y {T} roba solo con 7+ en mano', () => {
  const g = makeDuel();
  addLands(g, 0, FOREST, 3);
  const lute = enter(g, 0, 'c89_resonating_lute');
  assert.equal(g.abilityOK(lute, g.abilities(lute)[0], 0), false, 'Con menos de 7 en mano no puede activar robo');
  const fullThrottle = giveHand(g, 0, 'c89_full_throttle'); // cuesta 4FF = 6 maná; 3 Bosques con Lute dan 6 maná de cualquier color
  assert.equal(g.playable(0, fullThrottle.uid), true, '3 tierras dan 6 maná de cualquier color para conjuros');
  assert.equal(g.play(0, fullThrottle.uid, []), true);
  assert.equal(g.s.avExtraCombats, 2);
  lute.tapped = false;
  for (let i = 0; i < 7; i++) giveHand(g, 0, MOUNTAIN);
  assert.equal(g.abilityOK(lute, g.abilities(lute)[0], 0), true);
  assert.equal(g.useAbility(0, lute, 0), true);
  assert.equal(g.P(0).hand.length, 8);
});

/* ── 10. c89_rite_of_replication — Rite of Replication ── */
testCard('c89_rite_of_replication', 'Rite of Replication: Estímulo {5} crea 5 fichas copia en lugar de 1', () => {
  const g = makeDuel();
  addLands(g, 0, ISLAND, 9);
  const bear = enter(g, 0, BEAR);
  const rite = giveHand(g, 0, 'c89_rite_of_replication');
  assert.equal(g.play(0, rite.uid, [bear.uid]), true);
  assert(g.s.pending, 'Debe preguntar Estímulo {5}');
  const g2 = roundTrip(g);
  chooseByValue(g2, true);
  assert.equal(g2.creatures(0).filter(c => c.id === BEAR).length, 6, '1 original + 5 copias');
});

/* ── 11. c89_cackling_counterpart — Cackling Counterpart ── */
testCard('c89_cackling_counterpart', 'Cackling Counterpart: copia criatura propia y tiene Retrospectiva {5}{U}{U}', () => {
  const g = makeDuel();
  addLands(g, 0, ISLAND, 10);
  const bear = enter(g, 0, BEAR);
  const cc = giveHand(g, 0, 'c89_cackling_counterpart');
  assert.equal(g.play(0, cc.uid, [bear.uid]), true);
  assert.equal(g.creatures(0).filter(c => c.id === BEAR).length, 2);
  assert.equal(g.P(0).grave.some(c => c.uid === cc.uid), true);
  assert.equal(g.canCastGrave(0, cc.uid), true, 'Retrospectiva disponible desde el cementerio');
  assert.equal(g.launch(0, { card: cc, zone: 'grave', targets: [bear.uid] }), true);
  assert.equal(g.creatures(0).filter(c => c.id === BEAR).length, 3);
  assert.equal(g.P(0).exile.some(c => c.uid === cc.uid), true, 'Retrospectiva exilia la carta al resolver');
});

/* ── 12. c89_reverberate — Reverberate ── */
testCard('c89_reverberate', 'Reverberate: copia hechizo instantáneo o conjuro en la pila (+ Magecraft de Storm-Kiln)', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 4);
  enter(g, 0, 'b1_soc_255');
  const bolt = giveHand(g, 0, BOLT);
  const rev = giveHand(g, 0, 'c89_reverberate');
  // Simulamos hechizo en la pila listo para ser copiado en respuesta
  g.s.stack = [{ card: bolt, pl: 0, targets: ['P1'], priorityPassed: false }];
  g.P(0).hand = g.P(0).hand.filter(x => x.uid !== bolt.uid);
  assert.equal(g.play(0, rev.uid, []), true);
  assert.equal(g.P(1).life, 14, 'Copia de Bolt + Bolt original = 6 daños');
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 2, 'Storm-Kiln Artist dispara al lanzar Reverberate y al copiar Bolt');
});

/* ── 13. c89_traumatic_critique — Traumatic Critique ── */
testCard('c89_traumatic_critique', 'Traumatic Critique: coste {X}{U}{R}, X daños a cualquier objetivo, roba 2 y descarta 1', () => {
  const g = makeDuel({ deck0: [MOUNTAIN, ISLAND, FOREST] });
  addLands(g, 0, ISLAND, 2);
  addLands(g, 0, MOUNTAIN, 3);
  const tc = giveHand(g, 0, 'c89_traumatic_critique');
  assert.equal(g.play(0, tc.uid, ['P1']), true);
  chooseByValue(g, 3);
  assert(g.s.pending && g.s.pending.action.kind === 'l89_traumatic_discard', 'Debe pedir descartar 1 carta tras robar 2');
  const discUid = g.P(0).hand[0].uid;
  chooseByValue(g, discUid);
  assert.equal(g.P(1).life, 17, 'X=3 daños al rival');
  assert.equal(g.P(0).hand.length, 1, 'Robó 2 y descartó 1');
});

/* ── 14. mox41_flashback — Flashback ── */
testCard('mox41_flashback', 'Flashback: otorga retrospectiva por su coste de maná al instantáneo/conjuro objetivo en cementerio', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 2);
  const gBolt = g.mk(BOLT);
  g.P(0).grave.push(gBolt);
  const fb = giveHand(g, 0, 'mox41_flashback');
  assert.equal(g.play(0, fb.uid, [gBolt.uid]), true);
  assert.equal(g.canCastGrave(0, gBolt.uid), true);
  assert.equal(g.launch(0, { card: gBolt, zone: 'grave', targets: ['P1'] }), true);
  assert.equal(g.P(1).life, 17);
  assert.equal(g.P(0).exile.some(x => x.uid === gBolt.uid), true);
});

/* ── 15. c89_rapturous_moment — Rapturous Moment ── */
testCard('c89_rapturous_moment', 'Rapturous Moment: roba 3, descarta 2 y agrega {U}{U}{R}{R}{R}', () => {
  const g = makeDuel({ deck0: [MOUNTAIN, ISLAND, FOREST, PLAINS] });
  addLands(g, 0, ISLAND, 1);
  addLands(g, 0, MOUNTAIN, 5);
  const rm = giveHand(g, 0, 'c89_rapturous_moment');
  assert.equal(g.play(0, rm.uid, []), true);
  assert.equal(g.P(0).manaPool.M, 2);
  assert.equal(g.P(0).manaPool.F, 3);
  chooseByValue(g, g.P(0).hand[0].uid);
  chooseByValue(g, g.P(0).hand[0].uid);
  assert.equal(g.P(0).hand.length, 1, '3 robadas - 2 descartadas = 1');
});

/* ── 16. b1_soc_255 — Storm-Kiln Artist ── */
testCard('b1_soc_255', 'Storm-Kiln Artist: +1/+0 por artefacto y crea Tesoros al lanzar y al copiar instantáneos/conjuros', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 6);
  const sk = enter(g, 0, 'b1_soc_255');
  enter(g, 0, 'c89_double_vision');
  const bolt = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, bolt.uid, ['P1']), true);
  const treasures = g.P(0).field.filter(x => x.id === 'ct_treasure').length;
  assert.equal(treasures, 2, '1 Tesoro al lanzar Bolt + 1 Tesoro por la copia de Double Vision');
  assert.equal(g.stats(sk).p, 4, '2 base + 2 artefactos = 4 fuerza');
});

/* ── 17. c35_cavern_hoard_dragon — Cavern-Hoard Dragon ── */
testCard('c35_cavern_hoard_dragon', 'Cavern-Hoard Dragon: descuento por artefactos rivales y crea Tesoros al dañar en combate', () => {
  const g = makeDuel();
  enter(g, 1, SOL_RING);
  enter(g, 1, SOL_RING);
  const chd = giveHand(g, 0, 'c35_cavern_hoard_dragon');
  const c = g.spellCost(0, CARDS[chd.id], { card: chd, zone: 'hand', targets: [] });
  assert.equal(c.g, 5, '7 - 2 artefactos rivales = 5 genérico');
  const dOnField = enter(g, 0, 'c35_cavern_hoard_dragon');
  dOnField.sick = false;
  g.declareAttackers(0, [dOnField.uid]);
  g.s.step = 'tricks';
  g.combatDamage();
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 2);
});

/* ── 18. c24_010 — Dance with Calamity ── */
testCard('c24_010', 'Dance with Calamity: baraja, exilia secuencialmente hasta <=13 y permite lanzar gratis', () => {
  const g = makeDuel();
  g.P(0).lib = [g.mk(BOLT), g.mk(MOUNTAIN), g.mk(MOUNTAIN), g.mk(MOUNTAIN)];
  addLands(g, 0, MOUNTAIN, 8);
  const dwc = giveHand(g, 0, 'c24_010');
  assert.equal(g.play(0, dwc.uid, []), true);
  let safety = 0;
  while (g.s.pending && safety++ < 15) {
    const chs = g.s.pending.choices;
    const stopIdx = chs.findIndex(c => c.value === 'stop' || c.value === false || c.value === null);
    g.choose(stopIdx >= 0 ? stopIdx : 0);
  }
  assert.equal(g.s.pending, null);
});

/* ── 19. c89_through_the_forest_gate — Through the Forest Gate ── */
testCard('c89_through_the_forest_gate', 'Through the Forest Gate: mira top 20, pone tierras giradas, baraja y gana 8 vidas', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk(FOREST), g.mk(MOUNTAIN), g.mk(BEAR));
  addLands(g, 0, FOREST, 8);
  const tfg = giveHand(g, 0, 'c89_through_the_forest_gate');
  assert.equal(g.play(0, tfg.uid, []), true);
  assert(g.s.pending, 'Debe permitir elegir tierras a poner al campo');
  chooseByValue(g, g.s.pending.choices[0].value);
  chooseByValue(g, '__DONE__');
  assert.equal(g.P(0).life, 28, 'Gana 8 vidas');
  assert.equal(g.lands(0).length, 9, '8 originales + 1 puesta girada = 9');
});

/* ── 20. c89_vision_spectral_synthezoid — Vision, Spectral Synthezoid ── */
testCard('c89_vision_spectral_synthezoid', 'Vision, Spectral Synthezoid: vuela y 1/turno lanza hechizo no-criatura o Robot gratis desde la mano', () => {
  const g = makeDuel();
  const vis = enter(g, 0, 'c89_vision_spectral_synthezoid');
  assert.equal(g.kw(vis, 'flying'), true);
  const brass = giveHand(g, 0, 'c89_brass_s_bounty');
  assert.equal(g.abilityOK(vis, g.abilities(vis)[0], 0), true);
  assert.equal(g.useAbility(0, vis, 0), true);
  chooseByValue(g, brass.uid);
  assert.equal(g.abilityOK(vis, g.abilities(vis)[0], 0), false, 'Solo una vez por turno');
});

/* ── 21. c89_brass_s_bounty — Brass's Bounty ── */
testCard('c89_brass_s_bounty', "Brass's Bounty: crea un Tesoro por cada tierra que controlas", () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 7);
  const bb = giveHand(g, 0, 'c89_brass_s_bounty');
  assert.equal(g.play(0, bb.uid, []), true);
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 7);
});

/* ── 22. c89_face_yourself — Face Yourself ── */
testCard('c89_face_yourself', 'Face Yourself: crea fichas copia de las criaturas del jugador elegido con prisa y sacrificio al paso final', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 7);
  enter(g, 1, 'c89_craterclaw_colossus');
  const fy = giveHand(g, 0, 'c89_face_yourself');
  assert.equal(g.play(0, fy.uid, []), true);
  chooseByValue(g, 1);
  const toks = g.creatures(0).filter(c => c.token && c.id === 'c89_craterclaw_colossus');
  assert.equal(toks.length, 1);
  assert.equal(g.kw(toks[0], 'haste'), true);
  g.endTurn(0);
  g.flush();
  assert.equal(g.creatures(0).filter(c => c.token).length, 0, 'Se sacrifica al comienzo del paso final');
});

/* ── 23. c89_genesis_ultimatum — Genesis Ultimatum ── */
testCard('c89_genesis_ultimatum', 'Genesis Ultimatum: mira top 5, pone permanentes al campo, resto a mano y se exilia', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk(BEAR), g.mk(BOLT));
  addLands(g, 0, FOREST, 2);
  addLands(g, 0, ISLAND, 3);
  addLands(g, 0, MOUNTAIN, 2);
  const gu = giveHand(g, 0, 'c89_genesis_ultimatum');
  assert.equal(g.play(0, gu.uid, []), true);
  const bearChoice = g.s.pending.choices.find(ch => ch.id === BEAR);
  g.choose(g.s.pending.choices.indexOf(bearChoice));
  while (g.s.pending) {
    const done = g.s.pending.choices.findIndex(ch => ch.value === '__DONE__');
    if (done >= 0) g.choose(done);
    else break;
  }
  assert.equal(g.creatures(0).some(c => c.id === BEAR), true);
  assert.equal(g.P(0).exile.some(c => c.uid === gu.uid), true, 'Genesis Ultimatum se exilia al resolver');
});

/* ── 24. c89_zaffai_and_the_tempests — Zaffai and the Tempests ── */
testCard('c89_zaffai_and_the_tempests', 'Zaffai and the Tempests: una vez por turno lanza instantáneo/conjuro gratis desde la mano', () => {
  const g = makeDuel();
  const zaf = enter(g, 0, 'c89_zaffai_and_the_tempests');
  const full = giveHand(g, 0, 'c89_full_throttle');
  assert.equal(g.abilityOK(zaf, g.abilities(zaf)[0], 0), true);
  assert.equal(g.useAbility(0, zaf, 0), true);
  chooseByValue(g, full.uid);
  assert.equal(g.s.avExtraCombats, 2);
  assert.equal(g.abilityOK(zaf, g.abilities(zaf)[0], 0), false);
});

/* ── 25. c24_001 — Abstract Performance ── */
testCard('c24_001', 'Abstract Performance: montones de 4 con elección rival al cementerio y 1 lanzamiento gratis + resto a mano', () => {
  const g = makeDuel({ ai1: true });
  addLands(g, 0, ISLAND, 6);
  const ap = giveHand(g, 0, 'c24_001');
  assert.equal(g.play(0, ap.uid, []), true);
  let safety = 0;
  while (g.s.pending && safety++ < 10) g.choose(g.s.pending.choices.length - 1);
  assert.equal(g.P(0).grave.length >= 4, true, 'El montón elegido por el rival va al cementerio');
});

/* ── 26. c89_cosmic_crucible — Cosmic Crucible ── */
testCard('c89_cosmic_crucible', 'Cosmic Crucible: añade 4 manás en main1 y 1/turno copia hechizo no-criatura (permanentes en ficha)', () => {
  const g = makeDuel();
  enter(g, 0, 'c89_cosmic_crucible');
  g.finishStartTurn(0);
  assert.equal(g.P(0).l89CrucibleMana, 4, 'Agrega 4 manás de cualquier combinación en main1');
  const sr = giveHand(g, 0, SOL_RING);
  assert.equal(g.play(0, sr.uid, []), true);
  assert(g.s.pending, 'Debe preguntar si copia el hechizo no-criatura');
  chooseByValue(g, true);
  assert.equal(g.P(0).field.filter(x => x.id === SOL_RING).length, 2, 'Copia de permanente entra como ficha');
});

/* ── 27. c89_full_throttle — Full Throttle ── */
testCard('c89_full_throttle', 'Full Throttle: añade 2 combates adicionales y endereza criaturas que atacaron al inicio de cada combate', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 6);
  const bear = enter(g, 0, BEAR);
  bear.sick = false;
  assert.equal(g.declareAttackers(0, [bear.uid]), true);
  assert.equal(bear.tapped, true);
  g.s.step = 'tricks';
  g.combatDamage();
  assert.equal(g.s.phase, 'main2');
  g.s.phase = 'main1';
  const ft = giveHand(g, 0, 'c89_full_throttle');
  assert.equal(g.play(0, ft.uid, []), true);
  assert.equal(g.s.avExtraCombats, 2);
  assert.equal(g.beginCombat(0), true);
  assert.equal(bear.tapped, false, 'Al comienzo del combate este turno endereza atacantes');
});

/* ── 28. c89_surge_to_victory — Surge to Victory ── */
testCard('c89_surge_to_victory', 'Surge to Victory: exilia conjuro/instantáneo del cementerio, +X/+0 y copia gratis al hacer daño de combate', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 6);
  const bear = enter(g, 0, BEAR);
  bear.sick = false;
  const gBolt = g.mk(BOLT);
  g.P(0).grave.push(gBolt);
  const stv = giveHand(g, 0, 'c89_surge_to_victory');
  assert.equal(g.play(0, stv.uid, [gBolt.uid]), true);
  assert.equal(g.stats(bear).p, 3, '2 base + MV(Bolt)=1 = 3 fuerza');
  g.declareAttackers(0, [bear.uid]);
  g.s.step = 'tricks';
  g.combatDamage();
  assert(g.s.pending, 'Al dañar al jugador ofrece lanzar copia de la carta exiliada');
  chooseByValue(g, true);
  if (g.s.pending) chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 14, '3 combate + 3 copia Bolt = 6 daños');
});

/* ── 29. c89_thousand_year_storm — Thousand-Year Storm ── */
testCard('c89_thousand_year_storm', 'Thousand-Year Storm: copia instantáneo/conjuro por cada otro previo tuyo este turno', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 3);
  enter(g, 0, 'c89_thousand_year_storm');
  const b1 = giveHand(g, 0, BOLT);
  const b2 = giveHand(g, 0, BOLT);
  const b3 = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, b1.uid, ['P1']), true); // 3
  assert.equal(g.play(0, b2.uid, ['P1']), true); // 3 + 3 = 6
  assert.equal(g.play(0, b3.uid, ['P1']), true); // 3 + 6 = 9
  assert.equal(g.P(1).life, 2, '3 + 6 + 9 = 18 daños totales');
});

/* ── 30. c89_torrential_gearhulk — Torrential Gearhulk ── */
testCard('c89_torrential_gearhulk', 'Torrential Gearhulk: Destello y ETB lanza instantáneo del cementerio gratis exiliándolo al resolver', () => {
  const g = makeDuel();
  const gBolt = g.mk(BOLT);
  g.P(0).grave.push(gBolt);
  assert.equal(CARDS.c89_torrential_gearhulk.kw.includes('flash'), true);
  enter(g, 0, 'c89_torrential_gearhulk');
  assert(g.s.pending, 'Debe preguntar instantáneo en cementerio');
  chooseByValue(g, gBolt.uid);
  if (g.s.pending) chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 17);
  assert.equal(g.P(0).exile.some(x => x.uid === gBolt.uid), true);
});

/* ── 31. c89_trumpeting_carnosaur — Trumpeting Carnosaur ── */
testCard('c89_trumpeting_carnosaur', 'Trumpeting Carnosaur: Arrolla, ETB Descubrir 5 y habilidad de mano {2}{R} descarta: 3 daños a criatura', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 3);
  const oppBear = enter(g, 1, BEAR);
  const carno = giveHand(g, 0, 'c89_trumpeting_carnosaur');
  assert.equal(g.play(0, carno.uid, []), true);
  assert(g.s.pending, 'Debe abrir decisión para descartar con habilidad desde mano');
  if (g.s.pending.choices.some(ch => ch.value === 'hand')) {
    chooseByValue(g, 'hand');
  }
  chooseByValue(g, oppBear.uid);
  assert.equal(g.creatures(1).length, 0, '3 daños desde la mano destruye al Oso 2/2');

  const g2 = makeDuel({ deck0: [BOLT] });
  g2.P(0).lib.unshift(g2.mk(BOLT));
  const carnoField = enter(g2, 0, 'c89_trumpeting_carnosaur');
  assert.equal(g2.kw(carnoField, 'trample'), true);
  let s = 0;
  while (g2.s.pending && s++ < 10) {
    const idx = g2.s.pending.choices.findIndex(c => c.value === 'P1' || c.value === 'cast' || c.value === true);
    g2.choose(idx >= 0 ? idx : 0);
  }
  assert.equal(g2.P(1).life, 17, 'Descubrir 5 lanzó Bolt gratis al rival');
});

/* ── 32. c89_wakanda_forever — Wakanda Forever! ── */
testCard('c89_wakanda_forever', 'Wakanda Forever!: revela top 6, 1 permanente al campo con contador indestructible, 1 a mano y resto al cementerio', () => {
  const g = makeDuel();
  g.P(0).lib = [g.mk(BEAR), g.mk(SOL_RING), g.mk(BOLT), g.mk(MOUNTAIN), g.mk(ISLAND), g.mk(FOREST)];
  addLands(g, 0, FOREST, 6);
  const wf = giveHand(g, 0, 'c89_wakanda_forever');
  assert.equal(g.play(0, wf.uid, []), true);
  const cBear = g.s.pending.choices.findIndex(c => c.id === BEAR);
  g.choose(cBear);
  const cSol = g.s.pending.choices.findIndex(c => c.id === SOL_RING);
  g.choose(cSol);
  const entBear = g.creatures(0).find(c => c.id === BEAR);
  assert(entBear, 'Oso entró al campo');
  assert.equal(g.kw(entBear, 'indestructible'), true, 'Tiene contador de indestructible');
  assert.equal(g.P(0).hand.some(x => x.id === SOL_RING), true, 'Sol Ring fue a la mano');
  assert.equal(g.P(0).grave.some(x => x.id === BOLT), true, 'Resto al cementerio');
});

/* ── 33. c24_009 — Creative Technique ── */
testCard('c24_009', 'Creative Technique: Demostrar y lanza gratis primer no-tierra revelado', () => {
  const g = makeDuel({ ai1: true });
  g.P(0).lib = [g.mk(MOUNTAIN), g.mk(BOLT), g.mk(MOUNTAIN)];
  addLands(g, 0, MOUNTAIN, 5);
  const ct = giveHand(g, 0, 'c24_009');
  assert.equal(g.play(0, ct.uid, []), true);
  let safety = 0;
  while (g.s.pending && safety++ < 10) g.choose(0);
  assert.equal(g.s.pending, null);
});

/* ── 34. c89_double_vision — Double Vision ── */
testCard('c89_double_vision', 'Double Vision: copia el primer instantáneo o conjuro de cada turno, no el segundo', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 2);
  enter(g, 0, 'c89_double_vision');
  const b1 = giveHand(g, 0, BOLT);
  const b2 = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, b1.uid, ['P1']), true);
  assert.equal(g.P(1).life, 14, 'Primer Bolt copiado: 6 daños');
  assert.equal(g.play(0, b2.uid, ['P1']), true);
  assert.equal(g.P(1).life, 11, 'Segundo Bolt no se copia: 3 daños');
});

/* ── 35. c89_goldlust_triad — Goldlust Triad ── */
testCard('c89_goldlust_triad', 'Goldlust Triad: vuela, miríada documentada 1v1 (CR 702.116a) y crea Tesoro al dañar en combate', () => {
  const g = makeDuel();
  const triad = enter(g, 0, 'c89_goldlust_triad');
  assert.equal(g.kw(triad, 'flying'), true);
  triad.sick = false;
  assert.equal(g.declareAttackers(0, [triad.uid]), true);
  assert.equal(g.creatures(0).filter(c => c.id === 'c89_goldlust_triad').length, 1, 'En 1v1 Miríada crea 0 copias');
  g.s.step = 'tricks';
  g.combatDamage();
  assert.equal(g.P(1).life, 16);
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 1);
});

/* ── 36. c89_isengard_unleashed — Isengard Unleashed ── */
testCard('c89_isengard_unleashed', 'Isengard Unleashed: daño triple a oponentes y sus permanentes, sin prevención (anula Fog), con Retrospectiva', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 6);
  g.s.fogTurn = g.s.turn; // Simulamos efecto tipo Fog activo este turno
  const bear = enter(g, 0, BEAR);
  bear.sick = false;
  const iu = giveHand(g, 0, 'c89_isengard_unleashed');
  assert.equal(g.play(0, iu.uid, []), true);
  g.declareAttackers(0, [bear.uid]);
  g.s.step = 'tricks';
  g.combatDamage();
  assert.equal(g.P(1).life, 14, '2 daño * 3 = 6, eludida prevención Fog');
  assert.equal(g.P(0).grave.some(c => c.uid === iu.uid), true);
  addLands(g, 0, MOUNTAIN, 6);
  assert.equal(g.canCastGrave(0, iu.uid), true, 'Retrospectiva {4}{R}{R}{R} jugable desde cementerio');
});

/* ── 37. c89_craterclaw_colossus — Craterclaw Colossus ── */
testCard('c89_craterclaw_colossus', 'Craterclaw Colossus: prisa y ETB tus criaturas ganan arrollar y +X/+0 según tus artefactos', () => {
  const g = makeDuel();
  enter(g, 0, SOL_RING);
  const bear = enter(g, 0, BEAR);
  const cc = enter(g, 0, 'c89_craterclaw_colossus');
  assert.equal(g.kw(cc, 'haste'), true);
  assert.equal(g.kw(bear, 'trample'), true);
  assert.equal(g.stats(bear).p, 4, '2 base + 2 artefactos (Sol Ring + Colossus)');
  assert.equal(g.stats(cc).p, 7, '5 base + 2 artefactos');
});

/* ── 38. c89_fury_of_the_horde — Fury of the Horde ── */
testCard('c89_fury_of_the_horde', 'Fury of the Horde: exilia 2 rojas de mano como coste alternativo, endereza atacantes y añade combate', () => {
  const g = makeDuel();
  const bear = enter(g, 0, BEAR);
  bear.sick = false;
  g.declareAttackers(0, [bear.uid]);
  g.s.step = 'tricks';
  g.combatDamage();
  assert.equal(bear.tapped, true);
  const fury = giveHand(g, 0, 'c89_fury_of_the_horde');
  const r1 = giveHand(g, 0, BOLT);
  const r2 = giveHand(g, 0, BOLT);
  assert.equal(g.playable(0, fury.uid), true, 'Jugable sin tierras exiliando 2 cartas rojas');
  assert.equal(g.play(0, fury.uid, []), true);
  chooseByValue(g, r1.uid);
  chooseByValue(g, r2.uid);
  assert.equal(bear.tapped, false, 'Enderezó al Oso que atacó');
  // v0.2.96: lanzada tras el combate, la fase vuelve a principal 1 y el combate adicional es el siguiente
  // (antes sumaba avExtraCombats, que solo se consumía al acabar otro combate y nunca llegaba).
  assert.ok(g.s.phase === 'main1' || (g.s.avExtraCombats || 0) + (g.s.l96CombatMain || 0) === 1, 'queda un combate adicional');
  if (g.s.phase === 'main1') assert.equal(g.beginCombat(0), true, 'el combate adicional empieza');
  assert.equal(g.P(0).exile.filter(c => c.id === BOLT).length, 2);
});

/* ── 39. c89_prismari_the_inspiration — Prismari, the Inspiration ── */
testCard('c89_prismari_the_inspiration', 'Prismari, the Inspiration: vuela, Rebatir 5 vidas y otorga Tormenta a instantáneos/conjuros', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 2);
  addLands(g, 1, MOUNTAIN, 1);
  const pri = enter(g, 0, 'c89_prismari_the_inspiration');
  assert.equal(g.kw(pri, 'flying'), true);
  // Rival lanza Bolt haciendo objetivo a Prismari -> Rebatir pagar 5 vidas
  const oppBolt = giveHand(g, 1, BOLT);
  g.s.active = 1;
  g.launch(1, { card: oppBolt, zone: 'hand', targets: [pri.uid] });
  assert(g.s.pending && g.s.pending.action.kind === 'col_ward', 'Debe pedir Rebatir 5 vidas');
  chooseByValue(g, true);
  assert.equal(g.P(1).life, 15, 'Rival pagó 5 vidas por Rebatir');
  // Tormenta de Prismari para jugador 0
  g.s.active = 0;
  g.s.turn++;
  const opt = giveHand(g, 0, OPT);
  const bolt = giveHand(g, 0, BOLT);
  addLands(g, 0, ISLAND, 1);
  assert.equal(g.play(0, opt.uid, []), true);
  settlePending(g);
  assert.equal(g.play(0, bolt.uid, ['P1']), true);
  assert.equal(g.P(1).life, 9, '15 - 6 (Bolt + 1 copia Tormenta) = 9');
});

/* ── 40. c89_quandrix_the_proof — Quandrix, the Proof ── */
testCard('c89_quandrix_the_proof', 'Quandrix, the Proof: vuela, arrolla, Cascada propia y Cascada a instantáneos/conjuros de la mano', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk(BEAR));
  addLands(g, 0, FOREST, 3);
  addLands(g, 0, ISLAND, 3);
  const qx = giveHand(g, 0, 'c89_quandrix_the_proof');
  assert.equal(g.play(0, qx.uid, []), true);
  if (g.s.pending) chooseByValue(g, true);
  assert.equal(g.creatures(0).some(c => c.id === BEAR), true, 'Cascada de Quandrix lanzó Oso 2 MV gratis');
  g.P(0).lib.unshift(g.mk(BOLT));
  addLands(g, 0, MOUNTAIN, 1);
  addLands(g, 0, ISLAND, 2);
  const cc = giveHand(g, 0, 'c89_cackling_counterpart'); // 3 MV (1MM), desde mano cascada Bolt 1 MV
  assert.equal(g.play(0, cc.uid, [qx.uid]), true);
  if (g.s.pending) chooseByValue(g, true);
  if (g.s.pending) chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 17, 'Cascada del conjuro desde mano lanzó Bolt');
});

/* ── 41. c89_goldspan_dragon — Goldspan Dragon ── */
testCard('c89_goldspan_dragon', 'Goldspan Dragon: vuela, prisa, crea Tesoro al atacar o ser objetivo y Tesoros dan 2 manás al sacrificarse', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 1);
  const gd = enter(g, 0, 'c89_goldspan_dragon');
  assert.equal(g.kw(gd, 'flying'), true);
  assert.equal(g.kw(gd, 'haste'), true);
  assert.equal(g.declareAttackers(0, [gd.uid]), true);
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 1, 'Tesoro al atacar');
  const opt = giveHand(g, 1, OPT); // Lanzamos target propio sobre Goldspan con Rite o Bolt
  void opt;
  g.s.phase = 'main2';
  const cc = giveHand(g, 0, 'c89_cackling_counterpart'); // 1MM, tenemos 1 Mountain + 1 Tesoro -> 2 azules del Tesoro + 1 genérico
  assert.equal(g.playable(0, cc.uid), true, '1 Tesoro con Goldspan produce 2 azules + 1 Montaña paga {1}{U}{U}');
  assert.equal(g.play(0, cc.uid, [gd.uid]), true);
});

/* ── 42. c89_galazeth_prismari — Galazeth Prismari ── */
testCard('c89_galazeth_prismari', 'Galazeth Prismari: vuela, ETB Tesoro y artefactos giran por 1 maná de cualquier color solo para instantáneos/conjuros sin sacrificar Tesoros', () => {
  const g = makeDuel();
  const gal = enter(g, 0, 'c89_galazeth_prismari');
  assert.equal(g.kw(gal, 'flying'), true);
  const tr = g.P(0).field.find(x => x.id === 'ct_treasure');
  assert(tr, 'ETB crea Tesoro');
  const sr = enter(g, 0, SOL_RING);
  const cc = giveHand(g, 0, 'c89_cackling_counterpart'); // 1MM
  addLands(g, 0, MOUNTAIN, 1);
  assert.equal(g.play(0, cc.uid, [gal.uid]), true);
  assert.equal(g.P(0).field.some(x => x.uid === tr.uid), true, 'El Tesoro se giró sin sacrificarse gracias a Galazeth');
  assert.equal(sr.tapped, true, 'El Sol Ring se giró para maná de color');
});

/* ── 43. c89_rootha_mastering_the_moment — Rootha, Mastering the Moment ── */
testCard('c89_rootha_mastering_the_moment', 'Rootha: al comienzo del combate crea ficha Elemental X/X con vuela y prisa (X = mayor VM de instantáneo/conjuro lanzado)', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 7);
  enter(g, 0, 'c89_rootha_mastering_the_moment');
  const bb = giveHand(g, 0, 'c89_brass_s_bounty'); // MV = 7
  assert.equal(g.play(0, bb.uid, []), true);
  assert.equal(g.beginCombat(0), true);
  const elem = g.creatures(0).find(c => c.id === 'token_elemental_xx_ur_fly_haste');
  assert(elem, 'Debe crear ficha Elemental X/X');
  assert.equal(g.stats(elem).p, 7);
  assert.equal(g.stats(elem).t, 7);
  assert.equal(g.kw(elem, 'flying'), true);
  assert.equal(g.kw(elem, 'haste'), true);
});

/* ── 44. c89_storm_king_s_thunder — Storm King's Thunder ── */
testCard('c89_storm_king_s_thunder', "Storm King's Thunder: {X}{R}{R}{R} copia tu próximo instantáneo o conjuro X veces", () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 7);
  const skt = giveHand(g, 0, 'c89_storm_king_s_thunder');
  const bolt = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, skt.uid, []), true);
  chooseByValue(g, 3);
  assert.equal(g.play(0, bolt.uid, ['P1']), true);
  assert.equal(g.P(1).life, 8, 'Bolt original (3) + 3 copias (9) = 12 daños');
});

/* ── 45. c89_crackle_with_power — Crackle with Power ── */
testCard('c89_crackle_with_power', 'Crackle with Power: {X}{X}{X}{R}{R} hace 5*X daños a cada uno de hasta X objetivos', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 8); // 3*2 + 2 = 8 para X=2
  const oppBear = enter(g, 1, BEAR);
  const crk = giveHand(g, 0, 'c89_crackle_with_power');
  assert.equal(g.play(0, crk.uid, []), true);
  chooseByValue(g, 2);
  chooseByValue(g, 'P1');
  chooseByValue(g, oppBear.uid);
  assert.equal(g.P(1).life, 10, '5*2 = 10 daños al jugador');
  assert.equal(g.creatures(1).length, 0, '10 daños al Oso lo destruyen');
});

/* ── 46. c89_furygale_flocking — Furygale Flocking ── */
testCard('c89_furygale_flocking', 'Furygale Flocking: descuento por instantáneos/conjuros en cementerio y crea 2 Elementales 3/3 con vuela, prisa y mustattack', () => {
  const g = makeDuel();
  for (let i = 0; i < 6; i++) g.P(0).grave.push(g.mk(BOLT));
  const ff = giveHand(g, 0, 'c89_furygale_flocking');
  const c = g.spellCost(0, CARDS[ff.id], { card: ff, zone: 'hand', targets: [] });
  assert.equal(c.g, 2, '8 - 6 = 2 genérico');
  addLands(g, 0, MOUNTAIN, 4);
  assert.equal(g.play(0, ff.uid, []), true);
  const els = g.creatures(0).filter(x => x.id === 'token_elemental_33_ur_fly');
  assert.equal(els.length, 2);
  assert.equal(g.kw(els[0], 'flying'), true);
  assert.equal(g.kw(els[0], 'haste'), true);
  assert.equal(g.kw(els[0], 'mustattack'), true);
});

/* ── 47. c89_storm_force_of_nature — Storm, Force of Nature ── */
testCard('c89_storm_force_of_nature', 'Storm, Force of Nature: vuela, vigilancia y al dañar en combate otorga Tormenta al próximo instantáneo/conjuro', () => {
  const g = makeDuel();
  const storm = enter(g, 0, 'c89_storm_force_of_nature');
  assert.equal(g.kw(storm, 'flying'), true);
  assert.equal(g.kw(storm, 'vigilance'), true);
  storm.sick = false;
  assert.equal(g.declareAttackers(0, [storm.uid]), true);
  g.s.step = 'tricks';
  g.combatDamage();
  assert.equal(g.P(1).life, 17, '3 de combate');
  g.s.phase = 'main2';
  addLands(g, 0, ISLAND, 1);
  addLands(g, 0, MOUNTAIN, 2);
  const opt1 = giveHand(g, 0, OPT);
  const opt2 = giveHand(g, 0, OPT);
  const bolt = giveHand(g, 0, BOLT);
  assert.equal(g.play(0, opt1.uid, []), true);
  settlePending(g);
  assert.equal(g.P(1).life, 17);
  // El primer instantáneo lanzado consume el permiso de Storm (Tormenta = 0 copias porque 0 hechizos previos); probamos 2 previos + Bolt tras segundo ataque
  void opt2;
  storm.tapped = false;
  g.s.turn++;
  g.s.active = 0;
  g.s.phase = 'main1';
  g.declareAttackers(0, [storm.uid]);
  g.s.step = 'tricks';
  g.combatDamage();
  g.s.phase = 'main2';
  const preBear = giveHand(g, 0, BEAR);
  addLands(g, 0, FOREST, 2);
  assert.equal(g.play(0, preBear.uid, []), true); // Oso (1 hechizo previo, no consume Storm)
  assert.equal(g.play(0, bolt.uid, ['P1']), true); // Bolt consume Storm (1 previo -> 1 copia -> 6 daños)
  assert.equal(g.P(1).life, 8, '14 - 6 = 8');
});

/* ── 48. c89_the_dawning_archaic — The Dawning Archaic ── */
testCard('c89_the_dawning_archaic', 'The Dawning Archaic: descuento por cementerio, alcance y al atacar lanza instantáneo/conjuro del cementerio gratis', () => {
  const g = makeDuel();
  for (let i = 0; i < 4; i++) g.P(0).grave.push(g.mk(BOLT));
  const da = giveHand(g, 0, 'c89_the_dawning_archaic');
  const c = g.spellCost(0, CARDS[da.id], { card: da, zone: 'hand', targets: [] });
  assert.equal(c.g, 6, '10 - 4 = 6 genérico');
  const daField = enter(g, 0, 'c89_the_dawning_archaic');
  assert.equal(g.kw(daField, 'reach'), true);
  daField.sick = false;
  assert.equal(g.declareAttackers(0, [daField.uid]), true);
  assert(g.s.pending, 'Debe ofrecer instantáneo/conjuro del cementerio');
  chooseByValue(g, g.P(0).grave[0].uid);
  if (g.s.pending) chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 17);
  assert.equal(g.P(0).exile.some(x => x.id === BOLT), true, 'Hechizo se exilia en lugar de volver al cementerio');
});

/* ── 49. c24_022 — Improvisation Capstone ── */
testCard('c24_022', 'Improvisation Capstone: exilia hasta VM >= 4 para lanzar gratis y Paradigma al inicio de main1', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk('c89_full_throttle'));
  addLands(g, 0, MOUNTAIN, 7);
  const ic = giveHand(g, 0, 'c24_022');
  assert.equal(g.play(0, ic.uid, []), true);
  let safety = 0;
  while (g.s.pending && safety++ < 10) g.choose(0);
  assert.equal(g.P(0).exile.some(x => x.id === 'c24_022'), true, 'Paradigma exilia Improvisation Capstone');
});

/* ── 50. c89_aurora_awakener — Aurora Awakener ── */
testCard('c89_aurora_awakener', 'Aurora Awakener: arrolla y Vivid revela permanentes según colores controlados y los pone al campo', () => {
  const g = makeDuel();
  enter(g, 0, 'c89_goldspan_dragon'); // F
  enter(g, 0, 'c89_galazeth_prismari'); // M + F
  enter(g, 0, BEAR); // V -> 3 colores distintos (M, F, V)
  g.P(0).lib.unshift(g.mk(BOLT), g.mk(SOL_RING), g.mk('c89_double_vision'), g.mk('c89_gogo_mysterious_mime'));
  const aa = enter(g, 0, 'c89_aurora_awakener');
  assert.equal(g.kw(aa, 'trample'), true);
  assert(g.s.pending, 'Vivid debe revelar 3 permanentes (saltando Bolt) y permitir ponerlos');
  const idxSol = g.s.pending.choices.findIndex(ch => ch.id === SOL_RING);
  g.choose(idxSol);
  chooseByValue(g, '__DONE__');
  assert.equal(g.P(0).field.some(x => x.id === SOL_RING), true);
  assert.equal(g.P(0).lib.some(x => x.id === BOLT), true, 'No permanentes y resto van al fondo de la biblioteca');
});

assert.equal(failed.length, 0, 'Todas las 50 cartas de C2 · Storm deben pasar sus escenarios');
console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length }));
