const assert = require('node:assert/strict');
const loaderPath = process.env.MR_AUDIT_LOADER || './load.cjs';
const MR = require(loaderPath);
const { CARDS, Duel } = MR;

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.deepEqual(MR.validate(), [], 'El catálogo debe validar sin errores');
}

const MOUNTAIN = 'mtg_mountain';
const ISLAND = 'mtg_island';
const FOREST = 'mtg_forest';
const SOL_RING = 'c24_049'; // artefacto {1}
const BOLT = 'mox41_c11_lightning_bolt'; // instantáneo {R}, 3 daños a cualquier objetivo
const BEAR = 'col_fdn_227'; // criatura 1/1
const CREATURE_22 = 'mox41_iguana_parrot'; // criatura 2/2
const MANA_GEYSER = 'mox41_c14_mana_geyser'; // conjuro MV 5 {3}{R}{R}

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(MOUNTAIN)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(ISLAND)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 83,
    players: [
      { name: 'A', deck: deck0, life: opts.life0 || 20, commander: opts.cmd0 || null },
      { name: 'B', deck: deck1, life: opts.life1 || 20, ai: !!opts.ai1 }
    ]
  });
  g.keep();
  g.s.active = 0;
  g.s.phase = 'main1';
  g.P(0).hand = [];
  g.P(1).hand = [];
  return g;
}

function addLands(g, pl, id, n) {
  for (let i = 0; i < n; i++) g.enter(pl, g.mk(id));
}

function setLibTop(g, pl, ids) {
  g.P(pl).lib = ids.map(id => g.mk(id)).concat(g.P(pl).lib);
}

function playFromHand(g, pl, id, targets = []) {
  const c = g.mk(id);
  g.P(pl).hand.push(c);
  assert.equal(g.play(pl, c.uid, targets), true, 'Debe poderse jugar ' + id);
  return c;
}

function roundTrip(g) {
  return Duel.restore(JSON.parse(JSON.stringify(g.s)));
}

function chooseByValue(g, val) {
  assert(g.s.pending && Array.isArray(g.s.pending.choices), 'Debe haber una elección pendiente');
  const ix = g.s.pending.choices.findIndex(c => {
    if (c.disabled) return false;
    if (typeof val === 'function') return val(c.value, c);
    return c.value === val;
  });
  assert(ix >= 0, 'No se encontró la opción esperada: ' + String(val));
  assert.equal(g.chooseExtra(ix), true);
}

const results = [];
function testCard(id, label, fn) {
  fn();
  results.push({ id, label });
}

/* 1. c35_third_path_icono — Third Path Iconoclast */
testCard('c35_third_path_icono', 'Third Path Iconoclast: Soldado artefacto 1/1 incoloro en no criatura', () => {
  const g = makeDuel();
  const icono = g.enter(0, g.mk('c35_third_path_icono'));
  addLands(g, 0, ISLAND, 2);
  playFromHand(g, 0, SOL_RING);
  const toks = g.P(0).field.filter(c => c.token && (CARDS[c.id].types || []).includes('Soldado'));
  assert.equal(toks.length, 1, 'Debe crear 1 ficha de Soldado');
  const tokDef = CARDS[toks[0].id];
  assert.equal(tokDef.el, '', 'La ficha Soldado debe ser incolora');
  assert.equal(g.permanentType(toks[0], 'artifact'), true, 'La ficha Soldado debe ser artefacto');
  assert.deepEqual(g.stats(toks[0]), { p: 1, t: 1 });
  // No dispara con copia ni cuando está blanked
  icono.b2blankTurn = g.s.turn;
  addLands(g, 0, ISLAND, 2);
  playFromHand(g, 0, SOL_RING);
  assert.equal(g.P(0).field.filter(c => c.token).length, 1, 'No debe disparar si está blanked');
});

/* 2. mox41_c14_fiery_inscription — Fiery Inscription */
testCard('mox41_c14_fiery_inscription', 'Fiery Inscription: tienta el Anillo al entrar y daña solo en inst/conj', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 6);
  playFromHand(g, 0, 'mox41_c14_fiery_inscription');
  assert.equal(g.P(0).tempt && g.P(0).tempt.level, 1, 'El Anillo debe tentar al entrar');
  assert.equal(g.P(0).ringLevel, 1);
  // Artefacto no dispara
  playFromHand(g, 0, SOL_RING);
  assert.equal(g.P(1).life, 20, 'Un artefacto no criatura no debe disparar Fiery Inscription');
  // Instantáneo sí dispara 2 daños (+3 del Bolt)
  playFromHand(g, 0, BOLT, ['P1']);
  assert.equal(g.P(1).life, 15, 'Instantáneo debe sumar 2 daños de Fiery Inscription');
});

/* 3. c35_stormcatch_mentor — Stormcatch Mentor */
testCard('c35_stormcatch_mentor', 'Stormcatch Mentor: kw sin duplicado, destreza real y descuento {1}', () => {
  assert.deepEqual(CARDS.c35_stormcatch_mentor.kw, ['haste'], 'No debe duplicar haste en kw');
  const g = makeDuel();
  const mentor = g.enter(0, g.mk('c35_stormcatch_mentor'));
  addLands(g, 0, MOUNTAIN, 3);
  addLands(g, 0, ISLAND, 2);
  const costDisc = g.spellCost(0, CARDS.c35_desperate_ritual, { zone: 'hand', targets: [] });
  assert.equal(costDisc.g, 0);
  const costMastery = g.spellCost(0, CARDS.mox41_mizzix_s_mastery, { zone: 'hand', targets: [] });
  assert.equal(costMastery.g, 2, 'Debe reducir {3}{F} en {1} a {2}{F}');
  playFromHand(g, 0, SOL_RING);
  assert.deepEqual(g.stats(mentor), { p: 2, t: 2 }, 'Destreza debe darle +1/+1 en no criatura');
  mentor.b2blankTurn = g.s.turn;
  const costBlank = g.spellCost(0, CARDS.mox41_mizzix_s_mastery, { zone: 'hand', targets: [] });
  assert.equal(costBlank.g, 3, 'No debe reducir costes cuando está blanked');
});

/* 4. mox41_c14_coruscation_mage — Coruscation Mage */
testCard('mox41_c14_coruscation_mage', 'Coruscation Mage: descendencia {2}, ficha compatible, respeta blanked', () => {
  assert.equal(CARDS.token_coruscation_mage.mech.spellBurn35, 1, 'Conserva compatibilidad test_fichas_050');
  const g = makeDuel();
  const mage = g.enter(0, g.mk('mox41_c14_coruscation_mage'));
  addLands(g, 0, MOUNTAIN, 2);
  playFromHand(g, 0, SOL_RING);
  assert.equal(g.P(1).life, 19, 'Debe hacer 1 daño en hechizo no criatura');
  mage.b2blankTurn = g.s.turn;
  playFromHand(g, 0, SOL_RING);
  assert.equal(g.P(1).life, 19, 'No debe hacer daño cuando está blanked');
});

/* 5. mox41_c14_harnesser_of_storms — Harnesser of Storms */
testCard('mox41_c14_harnesser_of_storms', 'Harnesser of Storms: 1/turno por instancia, Nutria y exilio jugable', () => {
  const g = makeDuel({ deck0: [SOL_RING, MOUNTAIN, ISLAND] });
  addLands(g, 0, MOUNTAIN, 4);
  playFromHand(g, 0, SOL_RING); // No criatura previo ANTES de entrar Harnesser
  const har = g.enter(0, g.mk('mox41_c14_harnesser_of_storms'));
  // Lanza una Nutria criatura (c35_stormcatch_mentor)
  addLands(g, 0, ISLAND, 2);
  let h = playFromHand(g, 0, 'c35_stormcatch_mentor');
  let g2 = g;
  if (g2.s.pending && g2.s.pending.action.kind === 'l83_harnesser_exile') {
    g2 = roundTrip(g2);
    chooseByValue(g2, true);
  }
  assert.equal(g2.P(0).exile.length, 1, 'Debe exiliar 1 carta incluso tras otro no criatura previo');
  const exCard = g2.P(0).exile[0];
  assert.equal(g2.canExternal(0, exCard.uid, 'exile'), true, 'La carta exiliada debe poder jugarse este turno');
  assert.equal(g2.castExternal(0, exCard.uid, 'exile'), true);
  // Segunda vez en el mismo turno no dispara esta instancia
  playFromHand(g2, 0, SOL_RING);
  assert(!g2.s.pending, 'No debe volver a disparar el mismo Harnesser este turno');
  assert.ok(har);
});

/* 6. mox41_fire_magic — Fire Magic */
testCard('mox41_fire_magic', 'Fire Magic: modo Escalonado elegido al lanzar, aplica descuentos y maná gastado', () => {
  let g = makeDuel();
  addLands(g, 0, MOUNTAIN, 6);
  g.enter(0, g.mk('c35_stormcatch_mentor')); // reduce en 1 y sobrevive a 2 daños tras destreza (+1/+1 -> 2/2) o muere si 2
  const foe3 = g.enter(1, g.mk('mox41_c14_harnesser_of_storms')); // 1/4
  const foe2 = g.enter(1, g.mk(CREATURE_22)); // 2/2
  const muse = g.enter(0, g.mk('mox41_muse_seeker')); // 1/2 -> con destreza? No, solo cuando inst/conj roba
  g.P(0).hand.push(g.mk(BOLT));
  const fm = g.mk('mox41_fire_magic');
  g.P(0).hand.push(fm);
  assert.equal(g.play(0, fm.uid), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_fire_magic_tier', 'Debe elegir nivel al lanzar');
  g = roundTrip(g);
  // Fira (+2) menos {1} de Stormcatch Mentor = {1}{F} (solo 2 tierras giradas de 6!)
  chooseByValue(g, 2);
  const tappedCount = g.lands(0).filter(l => l.tapped).length;
  assert.equal(tappedCount, 2, 'Stormcatch Mentor debe reducir Fire Magic Fira de 3 a 2 manás');
  // Muse Seeker disparó al lanzar con 2 manás (<5): resolver el descarte deja resolver Fire Magic
  assert.equal(g.s.pending && g.s.pending.action.kind, 'col_discard');
  chooseByValue(g, g.P(0).hand[0].uid);
  assert.equal(g.find(foe2.uid), null, 'Fira (2 daños) debe matar al 2/2');
  assert(g.find(foe3.uid), '1/4 debe sobrevivir con 2 daños');
  assert.ok(muse);
});

/* 7. mox41_iguana_parrot — Iguana Parrot */
testCard('mox41_iguana_parrot', 'Iguana Parrot: vuela, vigilancia, destreza y respeta blanked', () => {
  const g = makeDuel();
  const bird = g.enter(0, g.mk('mox41_iguana_parrot'));
  assert.equal(g.kw(bird, 'flying'), true);
  assert.equal(g.kw(bird, 'vigilance'), true);
  addLands(g, 0, ISLAND, 1);
  playFromHand(g, 0, SOL_RING);
  assert.deepEqual(g.stats(bird), { p: 3, t: 3 }, 'Destreza +1/+1 al lanzar no criatura');
  bird.b2blankTurn = g.s.turn;
  addLands(g, 0, ISLAND, 1);
  playFromHand(g, 0, SOL_RING);
  assert.deepEqual(g.stats(bird), { p: 3, t: 3 }, 'No dispara destreza cuando está blanked');
});

/* 8. mox41_prismari_charm — Prismari Charm */
testCard('mox41_prismari_charm', 'Prismari Charm: Vigilar 2+robar, 1 daño a 1-2 objetivos any, y rebote', () => {
  // Modo 0: Vigilar 2 (al cementerio!) + robar 1
  let g = makeDuel();
  setLibTop(g, 0, [SOL_RING, BOLT, MOUNTAIN]);
  addLands(g, 0, ISLAND, 1);
  addLands(g, 0, MOUNTAIN, 1);
  playFromHand(g, 0, 'mox41_prismari_charm');
  chooseByValue(g, 0);
  g = roundTrip(g);
  chooseByValue(g, 'mill'); // carta 1 al cementerio (no al fondo!)
  chooseByValue(g, 'top');  // carta 2 se queda arriba y la roba
  assert.equal(g.P(0).grave.some(c => c.id === SOL_RING), true, 'Vigilar debe enviar la carta al cementerio');
  assert.equal(g.P(0).hand.some(c => c.id === BOLT), true, 'Luego debe robar la carta superior');

  // Modo 1: 1 daño a 2 objetivos cualesquiera (ej. criatura + oponente)
  let g2 = makeDuel();
  addLands(g2, 0, ISLAND, 1);
  addLands(g2, 0, MOUNTAIN, 1);
  const cr = g2.enter(1, g2.mk(CREATURE_22));
  playFromHand(g2, 0, 'mox41_prismari_charm');
  chooseByValue(g2, 1);
  g2 = roundTrip(g2);
  chooseByValue(g2, cr.uid);
  chooseByValue(g2, 'P1');
  assert.equal(g2.find(cr.uid).damage, 1);
  assert.equal(g2.P(1).life, 19);

  // Modo 2: devolver permanente no tierra
  let g3 = makeDuel();
  addLands(g3, 0, ISLAND, 1);
  addLands(g3, 0, MOUNTAIN, 1);
  const art = g3.enter(1, g3.mk(SOL_RING));
  playFromHand(g3, 0, 'mox41_prismari_charm');
  chooseByValue(g3, 2);
  chooseByValue(g3, art.uid);
  assert.equal(g3.find(art.uid), null);
  assert.equal(g3.P(1).hand.some(c => c.id === SOL_RING), true);
});

/* 9. mox41_muse_seeker — Muse Seeker */
testCard('mox41_muse_seeker', 'Muse Seeker: Opus comprueba mana gastado >= 5, no MV impreso', () => {
  const g = makeDuel({ deck0: [ISLAND, MOUNTAIN, BOLT, SOL_RING] });
  g.enter(0, g.mk('mox41_muse_seeker'));
  g.enter(0, g.mk('c35_stormcatch_mentor')); // reduce Mana Geyser (MV 5) a 4 manás gastados!
  addLands(g, 0, MOUNTAIN, 5);
  playFromHand(g, 0, MANA_GEYSER); // gasta 4 manás -> DEBE pedir descartar!
  assert(g.s.pending && g.s.pending.action.kind === 'col_discard', 'Con 4 manás gastados en hechizo MV 5, Opus debe hacer descartar');
  chooseByValue(g, g.P(0).hand[0].uid);

  // Ahora lanza Fire Magic Firaga (cuesta {F} + {5} - {1} mentor = 5 manás gastados exactos!)
  addLands(g, 0, MOUNTAIN, 5);
  playFromHand(g, 0, 'mox41_fire_magic');
  chooseByValue(g, 3); // Firaga: total 5 manás gastados
  assert.equal(g.s.pending, null, 'Con 5 manás gastados en Firaga, NO debe descartar');
});

/* 10. mox41_goblin_glasswright — Goblin Glasswright // Craft with Pride */
testCard('mox41_goblin_glasswright', 'Goblin Glasswright: entra preparado, Craft with Pride conjuro por {F}', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 3);
  const gg = playFromHand(g, 0, 'mox41_goblin_glasswright');
  const perm = g.find(gg.uid);
  assert.equal(perm.prepared, true);
  assert.equal(g.useAbility(0, perm, 0), true);
  assert.equal(perm.prepared, false);
  assert.equal(g.P(0).field.some(c => g.isTreasure(c)), true);
  assert.equal(g.P(0).grave.length, 0);
});

/* 11. mox41_mizzix_s_mastery — Mizzix's Mastery */
testCard('mox41_mizzix_s_mastery', "Mizzix's Mastery: no lanzable normal sin objetivo, normal exilia+copia, Sobrecarga {5}{F}{F}{F}", () => {
  const gEmpty = makeDuel();
  addLands(gEmpty, 0, MOUNTAIN, 4);
  const mm0 = gEmpty.mk('mox41_mizzix_s_mastery');
  gEmpty.P(0).hand.push(mm0);
  assert.equal(gEmpty.playable(0, mm0.uid), false, 'Sin objetivos en cementerio ni maná de sobrecarga, no debe ser jugable');

  // Modo Normal: exilia objetivo, lanza copia gratis que no entra al cementerio, y Mizzix se exilia
  let g = makeDuel({ deck0: [ISLAND] });
  addLands(g, 0, MOUNTAIN, 4);
  const bolt = g.mk(BOLT);
  g.P(0).grave.push(bolt);
  const mm = playFromHand(g, 0, 'mox41_mizzix_s_mastery');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_mizzix_cast_opt');
  g = roundTrip(g);
  chooseByValue(g, true);
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 17);
  assert.equal(g.P(0).exile.some(c => c.uid === bolt.uid), true, 'La carta exiliada permanece en el exilio');
  assert.equal(g.P(0).exile.some(c => c.uid === mm.uid), true, "Mizzix's Mastery debe exiliarse");
  assert.equal(g.P(0).grave.length, 0, 'Ni la copia ni Mizzix deben acabar en el cementerio');

  // Modo Sobrecarga {5}{R}{R}{R}: exilia todos los instantáneos/conjuros del cementerio
  let gO = makeDuel({ deck0: [ISLAND, MOUNTAIN] });
  addLands(gO, 0, MOUNTAIN, 8);
  const b1 = gO.mk(BOLT);
  const b2 = gO.mk(BOLT);
  gO.P(0).grave.push(b1, b2);
  playFromHand(gO, 0, 'mox41_mizzix_s_mastery');
  assert.equal(gO.s.pending && gO.s.pending.action.kind, 'l83_mizzix_mode');
  gO = roundTrip(gO);
  chooseByValue(gO, true); // Sobrecarga
  chooseByValue(gO, true); chooseByValue(gO, 'P1');
  chooseByValue(gO, true); chooseByValue(gO, 'P1');
  assert.equal(gO.P(1).life, 14, 'Debe resolver ambas copias gratis');
  assert.equal(gO.P(0).grave.length, 0);
});

/* 12. mox41_archmage_emeritus — Archmage Emeritus */
testCard('mox41_archmage_emeritus', 'Archmage Emeritus: Magecraft roba al lanzar Y al copiar un instantáneo/conjuro', () => {
  const g = makeDuel({ deck0: [ISLAND, MOUNTAIN, SOL_RING, BOLT] });
  g.enter(0, g.mk('mox41_archmage_emeritus'));
  addLands(g, 0, ISLAND, 2);
  addLands(g, 0, MOUNTAIN, 3);
  playFromHand(g, 0, 'c35_desperate_ritual'); // lanza Galvanic Iteration (+1 robo = 1)
  assert.equal(g.P(0).hand.length, 1);
  playFromHand(g, 0, BOLT, ['P1']); // lanza Bolt (+1) y Galvanic copia (+1) -> total 3 cartas en mano
  chooseByValue(g, 'P1'); // nuevo objetivo para la copia
  assert.equal(g.P(0).hand.length, 3, 'Debe robar por lanzar Galvanic, lanzar Bolt y copiar Bolt');
  assert.equal(g.P(1).life, 14);
});

/* 13. mox41_rionya_fire_dancer — Rionya, Fire Dancer */
testCard('mox41_rionya_fire_dancer', 'Rionya, Fire Dancer: elige otra criatura objetivo, crea 1+N copias (>6), exilia al final', () => {
  let g = makeDuel();
  const rionya = g.enter(0, g.mk('mox41_rionya_fire_dancer'));
  const bear1 = g.enter(0, g.mk(BEAR));
  const bear2 = g.enter(0, g.mk(CREATURE_22));
  addLands(g, 0, MOUNTAIN, 6);
  for (let i = 0; i < 6; i++) playFromHand(g, 0, BOLT, ['P1']); // 6 instantáneos lanzados (X = 7)
  // Entrar a combate vía declareAttackers (sin atacantes o con uno) dispara comienzo del combate
  assert.equal(g.beginCombat(0), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_rionya_target', 'Debe permitir elegir otra criatura objetivo');
  g = roundTrip(g);
  assert.equal(g.s.pending.choices.some(c => c.value === rionya.uid), false, 'No debe poder elegirse a sí misma');
  chooseByValue(g, bear2.uid);
  const copies = g.P(0).field.filter(c => c.token && c.id === CREATURE_22);
  assert.equal(copies.length, 7, 'Debe crear 1 + 6 = 7 copias sin tope artificial de 6');
  assert.equal(copies.every(c => g.kw(c, 'haste')), true);
  assert.ok(bear1);
  g.s.phase = 'main2';
  g.endTurn(0);
  assert.equal(g.P(0).field.filter(c => c.token).length, 0, 'Las fichas deben exiliarse en el paso final');
});

/* 14. c35_veyran — Veyran, Voice of Duality */
testCard('c35_veyran', 'Veyran: +2/+2 propio al lanzar/copiar y duplica disparadores C14/lotes recientes', () => {
  const g = makeDuel({ deck0: [ISLAND, MOUNTAIN, SOL_RING, BOLT] });
  const vey = g.enter(0, g.mk('c35_veyran'));
  const icono = g.enter(0, g.mk('c35_third_path_icono'));
  const yp = g.enter(0, g.mk('mox41_c14_young_pyromancer'));
  const har = g.enter(0, g.mk('mox41_c14_harnesser_of_storms'));
  addLands(g, 0, ISLAND, 2);
  addLands(g, 0, MOUNTAIN, 3);
  playFromHand(g, 0, BOLT, ['P1']);
  if (g.s.pending && g.s.pending.action.kind === 'l83_harnesser_exile') {
    chooseByValue(g, true);
  }
  assert.equal(g.s.pending, null, 'Harnesser solo dispara 1/turno y NO debe duplicarse con Veyran');
  assert.equal(g.P(0).exile.length, 1);
  assert.deepEqual(g.stats(vey), { p: 4, t: 4 }, 'Veyran se dispara dos veces por sí misma (+2/+2)');
  assert.equal(g.P(0).field.filter(c => c.token && (CARDS[c.id].types || []).includes('Soldado')).length, 2, 'Third Path Iconoclast dispara 2 veces');
  assert.equal(g.P(0).field.filter(c => c.token && c.id === 'b2t_elemental').length, 2, 'Young Pyromancer dispara 2 veces');
  // Copiar un instantáneo también dispara a Veyran (+2/+2 extra)
  playFromHand(g, 0, 'c35_desperate_ritual'); // +2/+2 -> 6/6
  playFromHand(g, 0, BOLT, ['P1']); // lanzar (+2/+2 -> 8/8) + copiar (+2/+2 -> 10/10)
  chooseByValue(g, 'P1');
  assert.deepEqual(g.stats(vey), { p: 10, t: 10 }, 'Veyran debe ganar +2/+2 también al copiar un instantáneo');
  assert.ok(icono && yp && har);
});

/* 15. c35_desperate_ritual — Galvanic Iteration */
testCard('c35_desperate_ritual', 'Galvanic Iteration: copia próximo instantáneo/conjuro y tiene Retrospectiva {1}{M}{F}', () => {
  const g = makeDuel();
  addLands(g, 0, ISLAND, 2);
  addLands(g, 0, MOUNTAIN, 3);
  const gi = playFromHand(g, 0, 'c35_desperate_ritual');
  assert.equal(g.P(0).grave.some(c => c.uid === gi.uid), true);
  assert.deepEqual(g.spellCost(0, CARDS.c35_desperate_ritual, { zone: 'grave', card: gi, targets: [] }).c, ['M', 'F']);
  assert.equal(g.spellCost(0, CARDS.c35_desperate_ritual, { zone: 'grave', card: gi, targets: [] }).g, 1);
  assert.equal(g.gravePermission(0, gi), true, 'Debe poder lanzarse desde el cementerio por Retrospectiva');
  assert.equal(g.castGrave(0, gi.uid), true);
  // Al lanzar Bolt tras dos copias (normal + flashback) se hacen 2 copias extra -> 3 Bolts = 9 daños
  addLands(g, 0, MOUNTAIN, 1);
  playFromHand(g, 0, BOLT, ['P1']);
  chooseByValue(g, 'P1');
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 11, 'Galvanic x2 + Bolt original = 9 daños');
  assert.equal(g.P(0).exile.some(c => c.uid === gi.uid), true, 'Al lanzarse con Retrospectiva se exilia');
});

/* 16. mox41_gale_waterdeep_prodigy — Gale, Waterdeep Prodigy */
testCard('mox41_gale_waterdeep_prodigy', 'Gale: al lanzar inst de mano en turno rival lanza 1 conjuro del cementerio y lo exilia', () => {
  let g = makeDuel({ deck0: [ISLAND] });
  g.enter(0, g.mk('mox41_gale_waterdeep_prodigy'));
  addLands(g, 0, MOUNTAIN, 6);
  const geyser = g.mk(MANA_GEYSER);
  const boltGrave = g.mk(BOLT);
  g.P(0).grave.push(geyser, boltGrave);
  // Turno rival! (pl 1 activo)
  g.s.active = 1;
  g.s.phase = 'main1';
  playFromHand(g, 0, BOLT, ['P1']);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_gale_pick', 'Gale debe ofrecer conjuro del cementerio');
  g = roundTrip(g);
  assert.equal(g.s.pending.choices.some(c => c.value === boltGrave.uid), false, 'Solo ofrece el OTRO tipo (conjuro)');
  chooseByValue(g, geyser.uid);
  assert.equal(g.P(0).exile.some(c => c.uid === geyser.uid), true, 'El hechizo lanzado desde cementerio vía Gale debe exiliarse');
});

/* 17. mox41_c14_ashling_flame_dancer — Ashling, Flame Dancer */
testCard('mox41_c14_ashling_flame_dancer', 'Ashling, Flame Dancer: legendaria, conserva {F}, Magecraft 1.ª/2.ª/3.ª resolución', () => {
  assert.equal(CARDS.mox41_c14_ashling_flame_dancer.legendary, true);
  let g = makeDuel({ deck0: [ISLAND, MOUNTAIN, SOL_RING, BOLT, BEAR] });
  g.enter(0, g.mk('mox41_c14_ashling_flame_dancer'));
  g.P(0).manaPool = { F: 2, M: 1 };
  g.clearMana();
  assert.equal(g.P(0).manaPool.F, 2, 'Ashling conserva el maná rojo al terminar pasos/fases');
  assert.equal(g.P(0).manaPool.M || 0, 0, 'El maná azul se vacía normalmente');
  g.cleanup(0);
  assert.equal(g.P(0).manaPool.F, 2, 'Ashling conserva el maná rojo también en cleanup entre turnos');
  g.P(0).manaPool = {};

  const foe = g.enter(1, g.mk('mox41_c14_harnesser_of_storms')); // 1/4 sobrevive con 2 daños
  const foe11 = g.enter(1, g.mk(BEAR)); // 1/1 muere con 2 daños
  addLands(g, 0, MOUNTAIN, 3);
  g.P(0).hand.push(g.mk(ISLAND)); // carta para descartar en 1.ª resolución
  playFromHand(g, 0, BOLT, ['P1']); // 1.ª resolución -> descarta + roba
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_ashling_discard');
  g = roundTrip(g);
  chooseByValue(g, g.P(0).hand[0].uid);
  assert.equal(g.P(0).hand.length, 1);

  playFromHand(g, 0, BOLT, ['P1']); // 2.ª resolución -> 2 daños a rival y sus criaturas
  chooseByValue(g, g.P(0).hand[0].uid);
  assert.equal(g.find(foe.uid).damage, 2, '2.ª resolución de Ashling hace 2 daños a criaturas rivales');
  assert.equal(g.find(foe11.uid), null, 'La criatura rival 1/1 debe morir con los 2 daños');
  assert.equal(g.P(1).life, 12, '14 (dos Bolts) - 2 de Ashling = 12');

  playFromHand(g, 0, BOLT, ['P1']); // 3.ª resolución -> agrega {F}{F}{F}{F}
  chooseByValue(g, g.P(0).hand[0].uid);
  assert.equal(g.P(0).manaPool.F, 4, '3.ª resolución agrega {F}{F}{F}{F}');
});

/* 18. mox41_drake_hatcher — Drake Hatcher */
testCard('mox41_drake_hatcher', 'Drake Hatcher: incubación por daño real y coste de retirar 3 contadores al activar', () => {
  const g = makeDuel();
  const dh = g.enter(0, g.mk('mox41_drake_hatcher'));
  dh.sick = false;
  addLands(g, 0, ISLAND, 1);
  playFromHand(g, 0, SOL_RING); // destreza -> 2/4
  assert.deepEqual(g.stats(dh), { p: 2, t: 4 });
  assert.equal(g.declareAttackers(0, [dh.uid]), true);
  assert.equal(g.declareBlockers(1, {}), true);
  assert.equal(g.combatDamage(), true);
  g.flush();
  assert.equal(dh.c35Incub, 2, 'Con 2 daños solo gana 2 contadores de incubación');
  assert.equal(dh.avCounters && dh.avCounters.incubation, 2, 'Debe sincronizar avCounters.incubation para Proliferar');
  assert.equal(g.canActivate(dh.uid), false, 'Con 2 contadores no puede activar (necesita 3)');
  dh.c35Incub = 3;
  dh.avCounters = { incubation: 3 };
  dh.b2blankTurn = g.s.turn;
  addLands(g, 0, ISLAND, 1);
  playFromHand(g, 0, SOL_RING);
  assert.deepEqual(g.stats(dh), { p: 2, t: 4 }, 'Blanked: no dispara destreza (permanece 2/4)');
  assert.equal(g.abilityOK(dh, g.abilities(dh)[0], 0), false, 'Blanked: no puede activar incubación');
  dh.b2blankTurn = 0;
  assert.equal(g.canActivate(dh.uid), true);
  assert.equal(g.useAbility(0, dh, 0), true);
  assert.equal(dh.c35Incub, 0, 'Los 3 contadores se retiran al pagar el coste de activar');
  const drake = g.P(0).field.find(c => c.id === 'mox41_tok_drake22');
  assert(drake && g.kw(drake, 'flying'), 'Crea Draco 2/2 azul con vuela');
});

/* 19. mox41_caldera_pyremaw — Caldera Pyremaw */
testCard('mox41_caldera_pyremaw', 'Caldera Pyremaw: +1/+1 y daño al oponente objetivo; no si oponente tiene antimaleficio', () => {
  const g = makeDuel();
  const cp = g.enter(0, g.mk('mox41_caldera_pyremaw'));
  addLands(g, 0, MOUNTAIN, 1);
  playFromHand(g, 0, BOLT, ['P1']);
  assert.equal(g.stats(cp).p, 4, 'Recibe contador +1/+1 -> 4/4');
  assert.equal(g.P(1).life, 13, '20 - 3 (Bolt) - 4 (Caldera) = 13');
  // Si rival tiene hexproof (Captain America c6_010 con contador de escudo), no tiene objetivo legal ni dispara
  g.enter(1, g.mk('c6_010'));
  addLands(g, 0, MOUNTAIN, 1);
  // Lanza SOL_RING? No, instantáneo o conjuro sin objetivo al rival, p. ej. Galvanic Iteration
  addLands(g, 0, ISLAND, 1);
  playFromHand(g, 0, 'c35_desperate_ritual');
  assert.equal(g.stats(cp).p, 4, 'Con rival con antimaleficio no dispara ni pone contador +1/+1');
  assert.equal(g.P(1).life, 13);
});

/* 20. mox41_will_of_the_jeskai — Will of the Jeskai */
testCard('mox41_will_of_the_jeskai', 'Will of the Jeskai: ambos modos solo con comandante al lanzar y rueda opcional', () => {
  let gNoCmd = makeDuel({ deck0: Array(10).fill(MOUNTAIN), deck1: Array(10).fill(ISLAND) });
  gNoCmd.enter(0, gNoCmd.mk('c35_veyran')); // legendaria que NO es su comandante
  addLands(gNoCmd, 0, MOUNTAIN, 4);
  playFromHand(gNoCmd, 0, 'mox41_will_of_the_jeskai');
  assert.equal(gNoCmd.s.pending.choices.some(c => c.value === 'both'), false, 'Sin comandante real en campo no ofrece ambos modos');
  chooseByValue(gNoCmd, 'fb');

  let g = makeDuel({ deck0: Array(10).fill(MOUNTAIN), deck1: Array(10).fill(ISLAND), cmd0: 'b3_azul_rojo_12' });
  g.enter(0, g.mk('b3_azul_rojo_12'));
  const gBolt = g.mk(BOLT);
  g.P(0).grave.push(gBolt);
  g.P(0).hand.push(g.mk(ISLAND));
  for (let k = 0; k < 6; k++) g.P(1).hand.push(g.mk(ISLAND)); // rival con 6 cartas prefiere conservar mano
  addLands(g, 0, MOUNTAIN, 4);
  playFromHand(g, 0, 'mox41_will_of_the_jeskai');
  assert.equal(g.s.pending.choices.some(c => c.value === 'both'), true, 'Con comandante en campo permite ambos modos');
  g = roundTrip(g);
  chooseByValue(g, 'both');
  // Rueda opcional para jugador 0: elegir descartar y robar 5
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_jeskai_wheel');
  chooseByValue(g, true);
  assert.equal(g.P(0).hand.length, 5, 'Jugador 0 descartó y robó 5');
  assert.equal(g.P(1).hand.length, 6, 'Rival con 6 cartas optó por no descartar');
  assert.equal(g.gravePermission(0, gBolt), true, 'Instantáneos en cementerio ganan retrospectiva');
});

/* 21. b3_azul_rojo_12 — Vivi Ornitier */
testCard('b3_azul_rojo_12', 'Vivi Ornitier: habilidad {0} girada y con mareo, conserva sobrante y no dispara en copias', () => {
  const g = makeDuel();
  const vivi = g.enter(0, g.mk('b3_azul_rojo_12'));
  vivi.tapped = true; // Girada Y con mareo
  assert.equal(vivi.sick, true);
  // Lanza no criatura -> +1/+1 (p=1), 1 daño al rival
  addLands(g, 0, MOUNTAIN, 1);
  playFromHand(g, 0, SOL_RING);
  assert.deepEqual(g.stats(vivi), { p: 1, t: 4 });
  assert.equal(g.P(1).life, 19);
  assert.equal(g.canActivate(vivi.uid), true, 'Vivi debe poder activar {0} aunque esté girada y con mareo');
  // Pagar un hechizo de {F} (Bolt) usando el maná automático de Vivi de fuerza 2 (sobra 1 {F})
  addLands(g, 0, MOUNTAIN, 1);
  playFromHand(g, 0, BOLT, ['P1']); // fuerza pasa a 2 antes de lanzar? No: BOLT cuesta F de montaña; ahora Vivi p=2!
  const b2 = g.mk(BOLT);
  g.P(0).hand.push(b2);
  // Sin tierras enderezadas, solo Vivi con fuerza 2!
  assert.equal(g.playable(0, b2.uid), true, 'Debe contar a Vivi girada como fuente de maná en tu turno');
  assert.equal(g.play(0, b2.uid, ['P1']), true);
  assert.equal(vivi.avManaTurn, g.s.turn, 'Debe marcar el uso único por turno');
  assert.equal(g.P(0).manaPool.F, 1, 'El 1 maná sobrante (fuerza 2 - coste 1) debe quedar en la reserva');
  assert.equal(g.canActivate(vivi.uid), false, 'No debe poderse volver a activar este turno');
  // Probar activación directa {0} -> l83_vivi_split con serialización + copia b2copy no dispara a Vivi
  let g2 = makeDuel();
  const v2 = g2.enter(0, g2.mk('b3_azul_rojo_12'));
  v2.tapped = true;
  g2.addCounters(v2, 2); // fuerza 2
  const viviAbIdx = g2.abilities(v2).findIndex(a => a.l83ViviMana);
  assert(viviAbIdx >= 0 && g2.useAbility(0, v2, viviAbIdx), 'Activación directa de Vivi girada y con mareo');
  assert.equal(g2.s.pending && g2.s.pending.action.kind, 'l83_vivi_split');
  g2 = roundTrip(g2);
  chooseByValue(g2, val => val && val.m === 1 && val.f === 1);
  assert.equal(g2.P(0).manaPool.M, 1);
  assert.equal(g2.P(0).manaPool.F, 1);
  // Copiar b2copy no debe disparar el +1/+1 ni 1 daño de Vivi
  g2.launch(0, { card: g2.mk(BOLT), zone: 'copy', targets: ['P1'], free: true, b2copy: true });
  assert.deepEqual(g2.stats(g2.find(v2.uid)), { p: 2, t: 5 }, 'Una copia no dispara Vivi');
  assert.equal(g2.P(1).life, 17, 'Solo los 3 daños del Bolt copiado');
});

/* 22. mox41_electro_assaulting_battery — Electro, Assaulting Battery */
testCard('mox41_electro_assaulting_battery', 'Electro: conserva maná rojo, agrega {F} y LTB paga {X} para dañar al salir/exiliarse', () => {
  let g = makeDuel();
  const el = g.enter(0, g.mk('mox41_electro_assaulting_battery'));
  addLands(g, 0, MOUNTAIN, 1);
  playFromHand(g, 0, BOLT, ['P1']);
  assert.equal(g.P(0).manaPool.F, 1, 'Electro debe agregar {F} al lanzar instantáneo');
  g.clearMana();
  assert.equal(g.P(0).manaPool.F, 1, 'Electro conserva el maná rojo entre pasos/fases');
  // Exiliar a Electro dispara su habilidad de dejar el campo de batalla
  addLands(g, 0, MOUNTAIN, 2); // total 3 manás disponibles (1 en reserva + 2 montañas)
  g.exilePermanent(el, el);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_electro_x');
  g = roundTrip(g);
  chooseByValue(g, 3);
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 14, '20 - 3 (Bolt) - 3 (Electro LTB) = 14');
});

/* 23. mox41_prismari_pianist — Prismari Pianist */
testCard('mox41_prismari_pianist', 'Prismari Pianist: crea token_elemental_11_ur (1/1 azul/rojo), o 3 si VM >= 5', () => {
  const g = makeDuel();
  g.enter(0, g.mk('mox41_prismari_pianist'));
  addLands(g, 0, MOUNTAIN, 1);
  playFromHand(g, 0, BOLT, ['P1']);
  let els = g.P(0).field.filter(c => c.token && c.id === 'token_elemental_11_ur');
  assert.equal(els.length, 1, 'Debe crear 1 Elemental azul y rojo');
  assert.equal(CARDS.token_elemental_11_ur.el, 'MF');
  assert.deepEqual(g.stats(els[0]), { p: 1, t: 1 });
  addLands(g, 0, MOUNTAIN, 5);
  playFromHand(g, 0, MANA_GEYSER);
  els = g.P(0).field.filter(c => c.token && c.id === 'token_elemental_11_ur');
  assert.equal(els.length, 4, 'VM >= 5 debe crear 3 Elementales (1 + 3 = 4)');
});

/* 24. mox41_flashback — Flashback */
testCard('mox41_flashback', 'Flashback: objetivo grave_spell, otorga retrospectiva por su coste de maná ({M}{F} sobre Galvanic)', () => {
  const g = makeDuel();
  const fbEmpty = g.mk('mox41_flashback');
  g.P(0).hand.push(fbEmpty);
  addLands(g, 0, MOUNTAIN, 1);
  assert.equal(g.playable(0, fbEmpty.uid), false, 'Sin instantáneo/conjuro en cementerio no tiene objetivo legal');

  const gi = g.mk('c35_desperate_ritual'); // impreso {U}{R}, Retrospectiva impresa {1}{U}{R}
  g.P(0).grave.push(gi);
  assert.equal(g.play(0, fbEmpty.uid, [gi.uid]), true);
  // El coste en cementerio ahora debe ser su coste de maná ({M}{F}), sin {1} genérico!
  const costNow = g.spellCost(0, CARDS.c35_desperate_ritual, { zone: 'grave', card: gi, targets: [] });
  assert.equal(costNow.g, 0, 'Flashback otorga retrospectiva igual a su coste de maná ({M}{F})');
  assert.deepEqual(costNow.c, ['M', 'F']);
});

/* 25. mox41_thor_guardian_of_midgard — Thor, Guardian of Midgard */
testCard('mox41_thor_guardian_of_midgard', 'Thor, Guardian of Midgard: daño no de combate, opcional, sin tope 4, no combate', () => {
  let g = makeDuel();
  setLibTop(g, 0, [MOUNTAIN, SOL_RING, BOLT, ISLAND, FOREST, BEAR]);
  const thor = g.enter(0, g.mk('mox41_thor_guardian_of_midgard'));
  thor.sick = false;
  // Daño de combate NO debe disparar Thor
  assert.equal(g.declareAttackers(0, [thor.uid]), true);
  assert.equal(g.declareBlockers(1, {}), true);
  assert.equal(g.combatDamage(), true);
  g.flush();
  assert.equal(g.s.pending, null, 'Daño de combate no dispara a Thor');
  assert.equal(g.P(0).exile.length, 0);

  // Daño no de combate de 5 -> pregunta opcional y exilia las 5 cartas (sin tope de 4!)
  const sr = g.enter(0, g.mk('c35_veyran')); // dummy src
  g.damageToPlayer(1, 5, 0, sr);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l83_thor_exile', 'Debe ser opcional');
  g = roundTrip(g);
  chooseByValue(g, true);
  assert.equal(g.P(0).exile.length, 5, 'Debe exiliar las 5 cartas completas (sin tope de 4)');
  const mountainEx = g.P(0).exile.find(c => c.id === MOUNTAIN);
  assert(mountainEx && g.canExternal(0, mountainEx.uid, 'exile'), 'Permite jugar tierra exiliada este turno');
  assert.equal(g.castExternal(0, mountainEx.uid, 'exile'), true);
});

console.log(`OK v0.2.83: ${results.length}/25 cartas de C14 validadas.`);
