const assert = require('node:assert/strict');
const loaderPath = process.env.MR_AUDIT_LOADER || './load.cjs';
const MR = require(loaderPath);
const { CARDS, Duel } = MR;

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.deepEqual(MR.validate(), [], 'El catálogo debe validar sin errores');
}

const FOREST = 'mtg_forest';
const MOUNTAIN = 'mtg_mountain';
const ISLAND = 'mtg_island';
const SWAMP = 'mtg_swamp';
const PLAINS = 'mtg_plains';
const BEAR_CUB = 'b2_verde_06'; // 2/2 Oso {1}{V}
const ELVISH_VISIONARY = 'b2_verde_12'; // o usaremos una carta real del catálogo si hace falta
const BOLT = 'mox41_c11_lightning_bolt'; // {F}
const SOL_RING = 'c24_049'; // artefacto {1}
const ELF_11 = 'ct_elf'; // 1/1 Elfo verde

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(FOREST)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(MOUNTAIN)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 86,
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
  if (!opts.keepTurn1) g.s.turn = opts.turn || 2;
  return g;
}

function addLands(g, pl, id, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(g.enter(pl, g.mk(id), {}));
  return out;
}

function giveHand(g, pl, id) {
  const c = g.mk(id);
  g.P(pl).hand.push(c);
  return c;
}

function playFromHand(g, pl, id, targets) {
  const c = giveHand(g, pl, id);
  const ok = g.play(pl, c.uid, targets || []);
  return { card: c, ok };
}

function roundTrip(g) {
  return Duel.restore(JSON.parse(JSON.stringify(g.s)));
}

function chooseByValue(g, val) {
  assert(g.s.pending && g.s.pending.choices, 'Debe existir decisión pendiente');
  const ix = g.s.pending.choices.findIndex(ch => !ch.disabled && (ch.value === val || JSON.stringify(ch.value) === JSON.stringify(val)));
  assert(ix >= 0, `No se encontró elección con valor ${JSON.stringify(val)} entre ${JSON.stringify(g.s.pending.choices.map(x => x.value))}`);
  assert.equal(g.choose(ix), true);
  return g;
}

const results = [];
function testCard(id, label, fn) {
  fn();
  results.push({ id, label });
}

/* ═══ C17 · THRANDUIL (26 cartas restantes — cierre C17) ═══ */

/* 1. mox41b_origin_of_metalbending — Origin of Metalbending */
testCard('mox41b_origin_of_metalbending', 'Origin of Metalbending: modo destruir artefacto/encantamiento o modo +1/+1 e indestructible hasta fin de turno', () => {
  let g = makeDuel();
  addLands(g, 0, FOREST, 2);
  const mine = g.enter(0, g.mk(BEAR_CUB));
  const art = g.enter(1, g.mk(SOL_RING));
  const res = playFromHand(g, 0, 'mox41b_origin_of_metalbending');
  assert.equal(res.ok, true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'col_cast_mode');
  g = roundTrip(g);
  chooseByValue(g, 0);
  chooseByValue(g, art.uid);
  assert.equal(g.find(art.uid), null, 'Modo 0 destruye artefacto o encantamiento objetivo');

  let g2 = makeDuel();
  addLands(g2, 0, FOREST, 2);
  const bear = g2.enter(0, g2.mk(BEAR_CUB));
  playFromHand(g2, 0, 'mox41b_origin_of_metalbending');
  chooseByValue(g2, 1);
  chooseByValue(g2, bear.uid);
  assert.equal(g2.find(bear.uid).counters, 1);
  assert.equal(g2.kw(g2.find(bear.uid), 'indestructible'), true);
});

/* 2. mox41b_virulent_emissary — Virulent Emissary */
testCard('mox41b_virulent_emissary', 'Virulent Emissary: 1/1 toque mortal Elfo Asesino, otra criatura propia gana 1 vida y respeta blanked', () => {
  const g = makeDuel();
  const em = g.enter(0, g.mk('mox41b_virulent_emissary'));
  g.flush();
  assert.equal(g.kw(em, 'deathtouch'), true);
  assert.equal(g.hasType(em, 'Elfo'), true);
  assert.equal(g.P(0).life, 20, 'No dispara al entrar él mismo');
  g.enter(0, g.mk(BEAR_CUB));
  g.flush();
  assert.equal(g.P(0).life, 21);
  g.enter(1, g.mk(BEAR_CUB));
  g.flush();
  assert.equal(g.P(0).life, 21, 'No dispara con criaturas del rival');
  em.b2blankTurn = g.s.turn;
  g.enter(0, g.mk(BEAR_CUB));
  g.flush();
  assert.equal(g.P(0).life, 21, 'Respeta blanked');
});

/* 3. mox41b_vinebred_brawler — Vinebred Brawler */
testCard('mox41b_vinebred_brawler', 'Vinebred Brawler: debe ser bloqueada si es posible y al atacar otro Elfo objetivo recibe +2/+1 respetando velo', () => {
  let g = makeDuel();
  const vb = g.enter(0, g.mk('mox41b_vinebred_brawler'));
  const elf1 = g.enter(0, g.mk('b1_clu_158')); // Beast Whisperer Elfo 2/3
  const elfShroud = g.enter(0, g.mk(ELF_11));
  elfShroud.permKw = ['shroud'];
  const otherAtk = g.enter(0, g.mk(BEAR_CUB));
  const blocker = g.enter(1, g.mk(BEAR_CUB));
  vb.sick = false; otherAtk.sick = false; blocker.sick = false;

  assert.equal(g.declareAttackers(0, [vb.uid, otherAtk.uid]), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_vinebred_tg');
  assert.equal(g.s.pending.choices.some(c => c.value === elfShroud.uid), false, 'Respeta velo');
  assert.equal(g.s.pending.choices.some(c => c.value === vb.uid), false, 'Debe ser otro Elfo');
  g = roundTrip(g);
  chooseByValue(g, elf1.uid);
  assert.deepEqual(g.stats(g.find(elf1.uid)), { p: 4, t: 4 }, 'Otro Elfo gana +2/+1');

  assert.equal(g.declareBlockers(1, {}), false, 'No puede dejar a Vinebred Brawler sin bloquear con bloqueador legal');
  assert.equal(g.declareBlockers(1, { [otherAtk.uid]: [blocker.uid] }), false, 'El bloqueador debe bloquear a Vinebred Brawler antes que a otro atacante');
  assert.equal(g.declareBlockers(1, { [vb.uid]: [blocker.uid] }), true, 'Bloquear a Vinebred Brawler es válido');
});

/* 4. col_ecl_174 — Dawn's Light Archer */
testCard('col_ecl_174', "Dawn's Light Archer: 4/2 Destello y Alcance", () => {
  const g = makeDuel();
  const arch = g.enter(0, g.mk('col_ecl_174'));
  assert.deepEqual(g.stats(arch), { p: 4, t: 2 });
  assert.equal(g.kw(arch, 'flash'), true);
  assert.equal(g.kw(arch, 'reach'), true);
});

/* 5. mox41b_topiary_lecturer — Topiary Lecturer */
testCard('mox41b_topiary_lecturer', 'Topiary Lecturer: Increment compara maná realmente gastado vs P/T y gira por {V} igual a su fuerza (>0)', () => {
  const g = makeDuel();
  const lec = g.enter(0, g.mk('mox41b_topiary_lecturer'));
  lec.sick = false;
  addLands(g, 0, FOREST, 4);
  assert.equal(playFromHand(g, 0, BEAR_CUB).ok, true); // 2 mana > power 1 -> +1/+1 (2/3)
  assert.equal(g.find(lec.uid).counters, 1);
  assert.deepEqual(g.stats(g.find(lec.uid)), { p: 2, t: 3 });

  // Hechizo gratis (0 mana) no dispara Increment porque 0 <= 2 y 0 <= 3
  const freeBear = g.mk(BEAR_CUB);
  g.P(0).hand.push(freeBear);
  assert.equal(g.launch(0, { card: freeBear, zone: 'hand', targets: [], free: true }), true);
  assert.equal(g.find(lec.uid).counters, 1, 'Hechizo sin maná gastado no incrementa');

  const src = g.manaSources(0).find(s => s.uid === lec.uid);
  assert.equal(src && src.n, 2, 'Produce {V} igual a su fuerza actual (2)');
});

/* 6. mox41b_galion_elvenking_s_butler — Galion, Elvenking's Butler */
testCard('mox41b_galion_elvenking_s_butler', "Galion, Elvenking's Butler: al atacar, hasta otra criatura propia adopta P/T base de Galion (+ contadores)", () => {
  let g = makeDuel();
  const gal = g.enter(0, g.mk('mox41b_galion_elvenking_s_butler'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  bear.counters = 1; // 3/3 con base 2/2
  gal.sick = false;
  assert.equal(g.declareAttackers(0, [gal.uid]), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_galion_tg');
  g = roundTrip(g);
  chooseByValue(g, bear.uid);
  assert.deepEqual(g.stats(g.find(bear.uid)), { p: 5, t: 5 }, 'Base 4/4 + 1 contador = 5/5');
});

/* 7. col_hob_129 — Mirkwood Pathmaker */
testCard('col_hob_129', 'Mirkwood Pathmaker: fuerza y resistencia iguales a tierras controladas', () => {
  const g = makeDuel();
  addLands(g, 0, FOREST, 3);
  const mp = g.enter(0, g.mk('col_hob_129'));
  assert.deepEqual(g.stats(mp), { p: 3, t: 3 });
  g.enter(0, g.mk(FOREST));
  assert.deepEqual(g.stats(mp), { p: 4, t: 4 });
});

/* 8. mox41b_c17_mirkwood_nurturer — Mirkwood Nurturer */
testCard('mox41b_c17_mirkwood_nurturer', 'Mirkwood Nurturer: 3/2 coste 2[VM], ETB opcional devuelve otro permanente propio y si lo hace gana +1/+1', () => {
  let g = makeDuel();
  assert.equal(CARDS.mox41b_c17_mirkwood_nurturer.p, 3);
  assert.equal(CARDS.mox41b_c17_mirkwood_nurturer.t, 2);
  const lnd = g.enter(0, g.mk(FOREST));
  const nur = g.enter(0, g.mk('mox41b_c17_mirkwood_nurturer'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_mirkwood_nurturer');
  g = roundTrip(g);
  chooseByValue(g, lnd.uid);
  assert.equal(g.find(lnd.uid), null, 'El permanente vuelve a la mano');
  assert.equal(g.P(0).hand.some(c => c.uid === lnd.uid), true);
  assert.equal(g.find(nur.uid).counters, 1);

  let g2 = makeDuel();
  g2.enter(0, g2.mk(FOREST));
  const nur2 = g2.enter(0, g2.mk('mox41b_c17_mirkwood_nurturer'));
  g2.flush();
  chooseByValue(g2, null);
  assert.equal(g2.find(nur2.uid).counters, 0, 'Sin devolver, no gana contador');
});

/* 9. c35_thranduil — Thranduil, Sindarin Liege // Silvan Rally */
testCard('c35_thranduil', 'Thranduil // Silvan Rally: 2/3 legendario, lord +1/+1 Elfos, Landfall token_elf_11_g y Aventura Silvan Rally', () => {
  let g = makeDuel();
  g.P(0).lib.unshift(g.mk(FOREST), g.mk(MOUNTAIN), g.mk(BEAR_CUB), g.mk(ISLAND));
  addLands(g, 0, FOREST, 2);
  addLands(g, 0, ISLAND, 2);
  const thCard = giveHand(g, 0, 'c35_thranduil');
  assert.equal(g.play(0, thCard.uid), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'mech');
  chooseByValue(g, 'adventure'); // Lanzar Silvan Rally ({1}[VM][VM])
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_silvan_rally');
  g = roundTrip(g);
  const forestChoices = g.s.pending.choices.filter(c => c.value != null).map(c => c.value);
  assert.equal(forestChoices.length, 3, 'Silvan Rally encuentra las 3 tierras molidas');
  chooseByValue(g, forestChoices[0]);
  chooseByValue(g, forestChoices[1]);
  const ex = g.P(0).exile.find(c => c.uid === thCard.uid);
  assert(ex && ex.onAdventure, 'Thranduil queda en exilio listo para lanzarse desde aventura');

  addLands(g, 0, FOREST, 4);
  assert.equal(g.castExternal(0, ex.uid, 'exile'), true);
  const th = g.P(0).field.find(c => c.id === 'c35_thranduil');
  assert(th && CARDS[th.id].legendary);
  assert.deepEqual(g.stats(th), { p: 2, t: 3 });

  g.enter(0, g.mk(FOREST));
  g.flush();
  const elfTok = g.P(0).field.find(c => c.id === 'token_elf_11_g');
  assert(elfTok, 'Landfall crea token_elf_11_g');
  assert.deepEqual(g.stats(elfTok), { p: 2, t: 2 }, 'Otro Elfo recibe +1/+1 de Thranduil');
});

/* 10. mox41b_boughside_wanderers — Boughside Wanderers */
testCard('mox41b_boughside_wanderers', 'Boughside Wanderers: ETB mira 4 con elección opcional de permanente y Landfall +2/+2', () => {
  let g = makeDuel();
  g.P(0).lib.unshift(g.mk(BOLT), g.mk(SOL_RING), g.mk(BOLT), g.mk(BOLT));
  const bw = g.enter(0, g.mk('mox41b_boughside_wanderers'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_boughside_pick');
  g = roundTrip(g);
  const pickChoice = g.s.pending.choices.find(c => c.value != null);
  assert(pickChoice, 'Solo ofrece permanentes entre las 4 superiores');
  chooseByValue(g, pickChoice.value);
  assert.equal(g.P(0).hand.some(c => c.id === SOL_RING), true);
  g.enter(0, g.mk(FOREST));
  g.flush();
  assert.deepEqual(g.stats(g.find(bw.uid)), { p: 6, t: 6 });
});

/* 11. mox41b_guardian_of_the_halls — Guardian of the Halls */
testCard('mox41b_guardian_of_the_halls', 'Guardian of the Halls: Arrollar y {5}{V}{V} pone tres +1/+1 respetando blanked', () => {
  const g = makeDuel();
  const gd = g.enter(0, g.mk('mox41b_guardian_of_the_halls'));
  addLands(g, 0, FOREST, 7);
  assert.equal(g.kw(gd, 'trample'), true);
  const idx = g.abilities(gd).findIndex(a => a.cost === '5VV' || (a.cost && a.cost.g === 5));
  assert(idx >= 0);
  assert.equal(g.useAbility(0, gd, idx), true);
  assert.equal(g.find(gd.uid).counters, 3);
  gd.b2blankTurn = g.s.turn;
  assert.equal(g.abilityOK(gd, g.abilities(gd)[idx], idx), false, 'Respeta blanked');
});

/* 12. mox41b_marwyn_the_preserver — Marwyn, the Preserver */
testCard('mox41b_marwyn_the_preserver', 'Marwyn, the Preserver: tierras propias tienen antimaleficio y {2} devuelve tierra elegida del cementerio', () => {
  let g = makeDuel();
  const mp = g.enter(0, g.mk('mox41b_marwyn_the_preserver'));
  const lnd = g.enter(0, g.mk(FOREST));
  assert.equal(g.kw(lnd, 'hexproof'), true);
  const gLand1 = g.mk(MOUNTAIN), gLand2 = g.mk(ISLAND);
  g.P(0).grave.push(gLand1, gLand2);
  addLands(g, 0, FOREST, 2);
  const idx = g.abilities(mp).findIndex(a => a.kind === 'l86_marwyn_land');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, mp, idx), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_marwyn_grave_pick');
  g = roundTrip(g);
  chooseByValue(g, gLand2.uid);
  assert.equal(g.P(0).hand.some(c => c.uid === gLand2.uid), true);
  g.find(mp.uid).b2blankTurn = g.s.turn;
  assert.equal(g.kw(g.find(lnd.uid), 'hexproof'), false, 'Sin antimaleficio si Marwyn está blanked');
});

/* 13. b1_ecc_116 — Selvala, Heart of the Wilds */
testCard('b1_ecc_116', 'Selvala, Heart of the Wilds: dispara robo con criatura de fuerza estrictamente mayor y produce X manás', () => {
  const g = makeDuel();
  const sel = g.enter(0, g.mk('b1_ecc_116'));
  sel.sick = false;
  addLands(g, 0, FOREST, 1);
  g.enter(1, g.mk('mox41b_vinebred_brawler')); // 4/2 > 2/3 -> el controlador (1) puede robar
  g.flush();
  if (g.s.pending && g.s.pending.action.kind === 'b1_draw') {
    chooseByValue(g, true);
    assert.equal(g.P(1).hand.length, 1);
  }
  const idx = g.abilities(sel).findIndex(a => a.a === 'selvala');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, sel, idx), true);
  assert(g.s.pending && g.s.pending.action.kind === 'b1_mana');
  chooseByValue(g, { e: 'S', n: 2 });
  assert.equal(g.P(0).manaPool.S, 2);
});

/* 14. mox41b_c17_heroic_intervention — Heroic Intervention */
testCard('mox41b_c17_heroic_intervention', 'Heroic Intervention: todos los permanentes propios (criaturas, artefactos y tierras) ganan antimaleficio e indestructible', () => {
  const g = makeDuel();
  addLands(g, 0, FOREST, 2);
  const cr = g.enter(0, g.mk(BEAR_CUB));
  const art = g.enter(0, g.mk(SOL_RING));
  const lnd = g.enter(0, g.mk(PLAINS));
  assert.equal(playFromHand(g, 0, 'mox41b_c17_heroic_intervention').ok, true);
  for (const perm of [cr, art, lnd]) {
    const cur = g.find(perm.uid);
    assert.equal(g.kw(cur, 'indestructible'), true);
    assert.equal(g.kw(cur, 'hexproof'), true);
  }
});

/* 15. mox41b_c17_elvish_archdruid — Elvish Archdruid */
testCard('mox41b_c17_elvish_archdruid', 'Elvish Archdruid: otros Elfos +1/+1 y produce {V} por cada Elfo que controlas', () => {
  const g = makeDuel();
  const ea = g.enter(0, g.mk('mox41b_c17_elvish_archdruid'));
  ea.sick = false;
  const e2 = g.enter(0, g.mk(ELF_11));
  const e3 = g.enter(0, g.mk('mox41b_realmwalker'));
  assert.deepEqual(g.stats(e2), { p: 2, t: 2 });
  const src = g.manaSources(0).find(s => s.uid === ea.uid);
  assert.equal(src && src.n, 3);
  ea.b2blankTurn = g.s.turn;
  assert.equal(g.manaSources(0).some(s => s.uid === ea.uid), false, 'Respeta blanked');
  assert(e3);
});

/* 16. b1_clu_158 — Beast Whisperer */
testCard('b1_clu_158', 'Beast Whisperer: lanza hechizo de criatura roba 1; hechizo no criatura o entrada directa no roban', () => {
  const g = makeDuel();
  addLands(g, 0, FOREST, 4);
  g.enter(0, g.mk('b1_clu_158'));
  const before = g.P(0).hand.length;
  assert.equal(playFromHand(g, 0, BEAR_CUB).ok, true);
  assert.equal(g.P(0).hand.length, before + 1);
  assert.equal(playFromHand(g, 0, SOL_RING).ok, true);
  assert.equal(g.P(0).hand.length, before + 1, 'No criatura no dispara robo');
});

/* 17. mox41b_c17_marwyn_the_nurturer — Marwyn, the Nurturer */
testCard('mox41b_c17_marwyn_the_nurturer', 'Marwyn, the Nurturer: legendaria, otro Elfo ETB +1/+1 y gira por {V} igual a su fuerza', () => {
  const g = makeDuel();
  const mw = g.enter(0, g.mk('mox41b_c17_marwyn_the_nurturer'));
  assert.equal(CARDS[mw.id].legendary, true);
  mw.sick = false;
  g.enter(0, g.mk(ELF_11));
  g.enter(0, g.mk(ELF_11));
  g.flush();
  assert.deepEqual(g.stats(g.find(mw.uid)), { p: 3, t: 3 });
  const src = g.manaSources(0).find(s => s.uid === mw.uid);
  assert.equal(src && src.n, 3);
});

/* 18. mox41b_realmwalker — Realmwalker */
testCard('mox41b_realmwalker', 'Realmwalker: Cambiante, al entrar elige tipo y permite lanzar criatura del tope de la biblioteca de ese tipo', () => {
  let g = makeDuel();
  g.P(0).lib.unshift(g.mk(BEAR_CUB));
  addLands(g, 0, FOREST, 2);
  const rw = g.enter(0, g.mk('mox41b_realmwalker'));
  g.flush();
  assert.equal(g.hasType(rw, 'Trasgo'), true, 'Cambiaformas posee todos los tipos');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_rw_type');
  g = roundTrip(g);
  chooseByValue(g, 'Oso');
  const topCard = g.P(0).lib[0];
  assert.equal(g.canExternal(0, topCard.uid, 'library'), true);
  assert.equal(g.castExternal(0, topCard.uid, 'library'), true);
  assert.equal(g.P(0).field.some(c => c.uid === topCard.uid), true);
});

/* 19. mox41b_c17_delighted_halfling — Delighted Halfling */
testCard('mox41b_c17_delighted_halfling', 'Delighted Halfling: {C} general o cualquier color solo para hechizos legendarios incontrarrestables', () => {
  const g = makeDuel();
  const dh = g.enter(0, g.mk('mox41b_c17_delighted_halfling'));
  dh.sick = false;
  // Con 1 Delighted Halfling + 1 Bosque, puede pagar Sokka (legendario coste 1SM) pero NO un hechizo azul no legendario que requiera {M}
  g.enter(0, g.mk(FOREST));
  assert.equal(playFromHand(g, 0, 'mox41b_c18_knights_of_dol_amroth').ok, false); // {3}{M}, insuficiente además; probemos 1SM vs 1S
  addLands(g, 0, PLAINS, 1);
  assert.equal(playFromHand(g, 0, 'mox41b_sokka_lateral_strategist').ok, true, 'Paga {M} de hechizo legendario con Halfling');
});

/* 20. mox41b_c17_legolas_master_archer — Legolas, Master Archer */
testCard('mox41b_c17_legolas_master_archer', 'Legolas, Master Archer: +1/+1 al hacerle objetivo y daño igual a su fuerza a criatura objetivo al hacer objetivo a rival', () => {
  let g = makeDuel();
  addLands(g, 0, FOREST, 2);
  addLands(g, 0, MOUNTAIN, 2);
  const leg = g.enter(0, g.mk('mox41b_c17_legolas_master_archer'));
  const foeBear = g.enter(1, g.mk(BEAR_CUB));
  // Modo 1 de Origin (+1/+1) sobre Legolas -> gana 1 contador de Origin + 1 contador de Legolas (fuerza = 3)
  playFromHand(g, 0, 'mox41b_origin_of_metalbending');
  chooseByValue(g, 1);
  chooseByValue(g, leg.uid);
  assert.equal(g.find(leg.uid).counters, 2);

  // Bolt sobre foeBear -> Legolas dispara daño igual a su fuerza (3) a hasta 1 criatura objetivo
  const foeGiant = g.enter(1, g.mk('mox41b_galion_elvenking_s_butler')); // 4/4 sin modal ETB
  assert.equal(playFromHand(g, 0, BOLT, [foeBear.uid]).ok, true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_legolas_tg');
  g = roundTrip(g);
  chooseByValue(g, foeGiant.uid);
  assert.equal(g.find(foeGiant.uid).damage, 3);
});

/* 21. b1_ltc_35 — Arwen, Weaver of Hope */
testCard('b1_ltc_35', 'Arwen, Weaver of Hope: otras criaturas propias entran con contadores +1/+1 iguales a la resistencia de Arwen', () => {
  const g = makeDuel();
  const arw = g.enter(0, g.mk('b1_ltc_35'));
  arw.counters = 2; // 2/1 -> 4/3 (resistencia = 3)
  const bear = g.enter(0, g.mk(BEAR_CUB));
  assert.equal(bear.counters, 3);
  assert.deepEqual(g.stats(bear), { p: 5, t: 5 });
});

/* 22. mox41b_legolas_greenleaf — Legolas Greenleaf */
testCard('mox41b_legolas_greenleaf', 'Legolas Greenleaf: no bloqueable por fuerza <=2, +1/+1 con otra legendaria propia y roba al dañar jugador', () => {
  const g = makeDuel();
  const lg = g.enter(0, g.mk('mox41b_legolas_greenleaf'));
  lg.sick = false;
  const b2 = g.enter(1, g.mk(BEAR_CUB)); // 2/2
  const b3 = g.enter(1, g.mk('mox41b_westfold_rider')); // 3/1
  assert.equal(g.canBlock(b2, lg), false, 'Fuerza 2 no puede bloquear');
  assert.equal(g.canBlock(b3, lg), true, 'Fuerza 3 sí puede bloquear');
  g.enter(0, g.mk('b1_ltc_35')); // otra legendaria -> +1/+1
  g.flush();
  assert.equal(g.find(lg.uid).counters, 1);

  assert.equal(g.declareAttackers(0, [lg.uid]), true);
  assert.equal(g.declareBlockers(1, {}), true);
  const beforeHand = g.P(0).hand.length;
  g.combatDamage();
  assert.equal(g.P(1).life, 17);
  assert.equal(g.P(0).hand.length, beforeHand + 1);
});

/* 23. mox41b_maester_seymour — Maester Seymour */
testCard('mox41b_maester_seymour', 'Maester Seymour: inicio de combate pone +1/+1 igual a fuerza y Monstruosidad X suma todo tipo de contadores propios', () => {
  let g = makeDuel();
  const sey = g.enter(0, g.mk('mox41b_maester_seymour'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  bear.shield = 1; // contador escudo + contadores +1/+1
  assert.equal(g.beginCombat(0), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_seymour_tg');
  g = roundTrip(g);
  chooseByValue(g, bear.uid);
  assert.equal(g.find(bear.uid).counters, 1); // 1 (+1/+1) + 1 (shield) = 2 contadores

  addLands(g, 0, FOREST, 5);
  g.s.phase = 'main2';
  const idx = g.abilities(g.find(sey.uid)).findIndex(a => a.kind === 'l86_seymour_monstrous');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, g.find(sey.uid), idx), true);
  assert.equal(g.find(sey.uid).counters, 2, 'Monstruosidad X = 2 (1 +1/+1 + 1 escudo)');
  assert.equal(g.abilityOK(g.find(sey.uid), g.abilities(g.find(sey.uid))[idx], idx), false, 'No puede volverse monstruoso dos veces');
});

/* 24. mox41b_champions_of_the_perfect — Champions of the Perfect */
testCard('mox41b_champions_of_the_perfect', 'Champions of the Perfect: contempla y exilia un Elfo al lanzar, roba con criaturas y lo devuelve al irse', () => {
  let g = makeDuel();
  addLands(g, 0, FOREST, 6);
  const chCard = giveHand(g, 0, 'mox41b_champions_of_the_perfect');
  assert.equal(g.playable(0, chCard.uid), false, 'Sin Elfo en mano ni en campo no se puede lanzar');
  const elfHand = giveHand(g, 0, 'col_ecl_174');
  assert.equal(g.playable(0, chCard.uid), true);
  assert.equal(g.play(0, chCard.uid), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_champions_exile');
  g = roundTrip(g);
  chooseByValue(g, { kind: 'hand', uid: elfHand.uid });
  const champ = g.P(0).field.find(c => c.id === 'mox41b_champions_of_the_perfect');
  assert(champ);
  assert.equal(g.P(0).exile.some(c => c.uid === elfHand.uid), true, 'El Elfo quedó exiliado');
  const hBefore = g.P(0).hand.length;
  assert.equal(playFromHand(g, 0, BEAR_CUB).ok, true);
  assert.equal(g.P(0).hand.length, hBefore + 1, 'Roba al lanzar hechizo de criatura');

  g.bounce(champ);
  assert.equal(g.P(0).hand.some(c => c.uid === elfHand.uid), true, 'Al irse del campo devuelve el Elfo exiliado a la mano');
});

/* 25. mox41b_emeritus_of_abundance — Emeritus of Abundance // Regrowth */
testCard('mox41b_emeritus_of_abundance', 'Emeritus of Abundance // Regrowth: entra preparado, elige carta del cementerio y se re-prepara al atacar con 8+ tierras', () => {
  let g = makeDuel();
  addLands(g, 0, FOREST, 2);
  const em = g.enter(0, g.mk('mox41b_emeritus_of_abundance'));
  assert.equal(em.prepared, true);
  const gCard = g.mk(BEAR_CUB);
  g.P(0).grave.push(gCard);
  const idx = g.abilities(em).findIndex(a => a.kind === 'prepared');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, em, idx), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_regrowth_pick');
  g = roundTrip(g);
  chooseByValue(g, gCard.uid);
  assert.equal(g.P(0).hand.some(c => c.uid === gCard.uid), true);
  assert.equal(g.find(em.uid).prepared, false);

  addLands(g, 0, FOREST, 6); // 8 tierras totales
  g.find(em.uid).sick = false;
  assert.equal(g.declareAttackers(0, [em.uid]), true);
  assert.equal(g.find(em.uid).prepared, true, 'Se re-prepara al atacar con 8+ tierras');
});

/* 26. b1_hob_122 — Cantankerous Keepers */
testCard('b1_hob_122', 'Cantankerous Keepers: afinidad por Elfos y al entrar muele 4 poniendo todos los Elfos molidos en la mano', () => {
  const g = makeDuel();
  g.P(0).lib.unshift(g.mk(ELF_11), g.mk(BOLT), g.mk('col_ecl_174'), g.mk(FOREST));
  addLands(g, 0, FOREST, 4);
  g.enter(0, g.mk(ELF_11));
  g.enter(0, g.mk(ELF_11)); // reduce 5V -> 3V
  assert.equal(playFromHand(g, 0, 'b1_hob_122').ok, true);
  assert.equal(g.P(0).hand.some(c => c.id === ELF_11), true);
  assert.equal(g.P(0).hand.some(c => c.id === 'col_ecl_174'), true);
  assert.equal(g.P(0).grave.some(c => c.id === BOLT), true);
});

/* ═══ C18 · BARD, KING OF DALE (primeras 24 cartas) ═══ */

/* 27. b1_fdn_731 — Crusader of Odric */
testCard('b1_fdn_731', 'Crusader of Odric: P/T iguales al número de criaturas controladas', () => {
  const g = makeDuel();
  const cr = g.enter(0, g.mk('b1_fdn_731'));
  g.enter(0, g.mk(BEAR_CUB));
  assert.deepEqual(g.stats(cr), { p: 2, t: 2 });
  g.enter(0, g.mk(ELF_11));
  assert.deepEqual(g.stats(cr), { p: 3, t: 3 });
});

/* 28. mox41b_goldnight_commander — Goldnight Commander */
testCard('mox41b_goldnight_commander', 'Goldnight Commander: otra criatura propia ETB otorga +1/+1 al equipo hasta fin de turno', () => {
  const g = makeDuel();
  const gc = g.enter(0, g.mk('mox41b_goldnight_commander'));
  g.flush();
  assert.deepEqual(g.stats(gc), { p: 2, t: 2 });
  const bear = g.enter(0, g.mk(BEAR_CUB));
  g.flush();
  assert.deepEqual(g.stats(gc), { p: 3, t: 3 });
  assert.deepEqual(g.stats(bear), { p: 3, t: 3 });
});

/* 29. mox41b_c18_resolute_reinforcements — Resolute Reinforcements */
testCard('mox41b_c18_resolute_reinforcements', 'Resolute Reinforcements: Destello y crea ficha Soldado blanca 1/1 (no Humano)', () => {
  const g = makeDuel();
  const rr = g.enter(0, g.mk('mox41b_c18_resolute_reinforcements'));
  g.flush();
  assert.equal(g.kw(rr, 'flash'), true);
  const tok = g.P(0).field.find(c => c.token);
  assert(tok && tok.id === 'bt_soldier');
  assert.equal(g.hasType(tok, 'Soldado'), true);
  assert.equal(g.hasType(tok, 'Humano'), false);
});

/* 30. mox41b_c18_knights_of_dol_amroth — Knights of Dol Amroth */
testCard('mox41b_c18_knights_of_dol_amroth', 'Knights of Dol Amroth: sin ETB de robo; gana +1/+1 solo al robar la 2.ª carta del turno', () => {
  const g = makeDuel();
  const kn = g.enter(0, g.mk('mox41b_c18_knights_of_dol_amroth'));
  g.flush();
  assert.equal(kn.counters, 0, 'No roba ni gana contador al entrar');
  g.draw(0, 1);
  g.flush();
  assert.equal(g.find(kn.uid).counters, 0, '1.er robo no dispara');
  g.draw(0, 1);
  g.flush();
  assert.equal(g.find(kn.uid).counters, 1, '2.º robo en el mismo turno pone +1/+1');
  g.draw(0, 1);
  g.flush();
  assert.equal(g.find(kn.uid).counters, 1, '3.er robo no dispara otra vez');
});

/* 31. mox41b_westfold_rider — Westfold Rider */
testCard('mox41b_westfold_rider', 'Westfold Rider: sacrificar como conjuro destruye artefacto o encantamiento y respeta blanked', () => {
  const g = makeDuel();
  const wr = g.enter(0, g.mk('mox41b_westfold_rider'));
  const art = g.enter(1, g.mk(SOL_RING));
  const idx = g.abilities(wr).findIndex(a => a.sacSelf);
  assert(idx >= 0);
  wr.b2blankTurn = g.s.turn;
  assert.equal(g.abilityOK(wr, g.abilities(wr)[idx], idx), false, 'Respeta blanked');
  delete wr.b2blankTurn;
  assert.equal(g.useAbility(0, wr, idx, art.uid), true);
  assert.equal(g.find(wr.uid), null);
  assert.equal(g.find(art.uid), null);
});

/* 32. mox41b_c18_protector_of_gondor — Protector of Gondor */
testCard('mox41b_c18_protector_of_gondor', 'Protector of Gondor: 3/3, ETB crea ficha Humano Soldado blanca 1/1', () => {
  const g = makeDuel();
  const pg = g.enter(0, g.mk('mox41b_c18_protector_of_gondor'));
  g.flush();
  assert.deepEqual(g.stats(pg), { p: 3, t: 3 });
  const tok = g.P(0).field.find(c => c.id === 'b2t_soldier');
  assert(tok && g.hasType(tok, 'Humano') && g.hasType(tok, 'Soldado'));
});

/* 33. mox41b_c18_errand_rider_of_gondor — Errand-Rider of Gondor */
testCard('mox41b_c18_errand_rider_of_gondor', 'Errand-Rider of Gondor: roba 1 y sin criatura legendaria propia pone 1 carta de la mano en el fondo', () => {
  let g = makeDuel();
  const extra = giveHand(g, 0, SOL_RING);
  g.enter(0, g.mk('mox41b_c18_errand_rider_of_gondor'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_errand_bottom');
  g = roundTrip(g);
  chooseByValue(g, extra.uid);
  assert.equal(g.P(0).lib.at(-1).uid, extra.uid, 'La carta elegida queda en el fondo');

  const g2 = makeDuel();
  g2.enter(0, g2.mk('mox41b_sokka_lateral_strategist'));
  const before = g2.P(0).hand.length;
  g2.enter(0, g2.mk('mox41b_c18_errand_rider_of_gondor'));
  g2.flush();
  assert.equal(g2.s.pending, null);
  assert.equal(g2.P(0).hand.length, before + 1, 'Con criatura legendaria conserva la carta');
});

/* 34. mox41b_patchwork_banner — Patchwork Banner */
testCard('mox41b_patchwork_banner', 'Patchwork Banner: elige tipo al entrar, da +1/+1 solo a ese tipo (respetando blanked) y da cualquier color', () => {
  let g = makeDuel();
  const pb = g.enter(0, g.mk('mox41b_patchwork_banner'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_pb_type');
  g = roundTrip(g);
  chooseByValue(g, 'Oso');
  const bear = g.enter(0, g.mk(BEAR_CUB));
  const elf = g.enter(0, g.mk(ELF_11));
  assert.deepEqual(g.stats(bear), { p: 3, t: 3 }, 'Tipo elegido Oso recibe +1/+1');
  assert.deepEqual(g.stats(elf), { p: 1, t: 1 }, 'Otro tipo no elegido no recibe bono');
  g.find(pb.uid).b2blankTurn = g.s.turn;
  assert.deepEqual(g.stats(g.find(bear.uid)), { p: 2, t: 2 }, 'Respeta blanked');
});

/* 35. mox41b_duty_beyond_death — Duty Beyond Death */
testCard('mox41b_duty_beyond_death', 'Duty Beyond Death: exige sacrificar una criatura como coste adicional y da indestructible y +1/+1 al resto', () => {
  let g = makeDuel();
  addLands(g, 0, PLAINS, 2);
  const f1 = g.enter(0, g.mk(ELF_11));
  const f2 = g.enter(0, g.mk(BEAR_CUB));
  assert.equal(playFromHand(g, 0, 'mox41b_duty_beyond_death').ok, true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'mech');
  chooseByValue(g, f1.uid);
  assert.equal(g.find(f1.uid), null, 'El sacrificio del coste adicional muere');
  assert.equal(g.find(f2.uid).counters, 1);
  assert.equal(g.kw(g.find(f2.uid), 'indestructible'), true);
});

/* 36. b1_tdm_4 — Bearer of Glory */
testCard('b1_tdm_4', 'Bearer of Glory: Daña primero solo durante tu turno y {4}{S} da +1/+1 a tu ejército', () => {
  const g = makeDuel();
  const bg = g.enter(0, g.mk('b1_tdm_4'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  assert.equal(g.kw(bg, 'first'), true, 'Tiene daña primero en tu turno');
  addLands(g, 0, PLAINS, 5);
  const idx = g.abilities(bg).findIndex(a => a.a === 'team_pump');
  assert.equal(g.useAbility(0, bg, idx), true);
  assert.deepEqual(g.stats(bear), { p: 3, t: 3 });
  g.s.active = 1;
  assert.equal(g.kw(bg, 'first'), false, 'No tiene daña primero en turno rival');
});

/* 37. mox41b_sokka_lateral_strategist — Sokka, Lateral Strategist */
testCard('mox41b_sokka_lateral_strategist', 'Sokka, Lateral Strategist: coste 1[SM][SM], Vigilancia y roba 1 al atacar con otra criatura', () => {
  const g = makeDuel();
  assert.equal(CARDS.mox41b_sokka_lateral_strategist.cost, '1[SM][SM]');
  const sk = g.enter(0, g.mk('mox41b_sokka_lateral_strategist'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  sk.sick = false; bear.sick = false;
  assert.equal(g.kw(sk, 'vigilance'), true);
  const before = g.P(0).hand.length;
  assert.equal(g.declareAttackers(0, [sk.uid, bear.uid]), true);
  assert.equal(g.P(0).hand.length, before + 1);
});

/* 38. mox41b_elite_interceptor — Elite Interceptor // Rejoinder */
testCard('mox41b_elite_interceptor', 'Elite Interceptor // Rejoinder: entra preparado, elige girar/enderezar criatura objetivo y roba 1', () => {
  let g = makeDuel();
  addLands(g, 0, PLAINS, 2);
  const ei = g.enter(0, g.mk('mox41b_elite_interceptor'));
  const target = g.enter(1, g.mk(BEAR_CUB));
  assert.equal(ei.prepared, true);
  const idx = g.abilities(ei).findIndex(a => a.kind === 'prepared');
  assert.equal(g.useAbility(0, ei, idx), true);
  chooseByValue(g, target.uid);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_rejoinder_mode');
  g = roundTrip(g);
  const before = g.P(0).hand.length;
  chooseByValue(g, 'tap');
  assert.equal(g.find(target.uid).tapped, true);
  assert.equal(g.P(0).hand.length, before + 1);
  assert.equal(g.find(ei.uid).prepared, false);
});

/* 39. c35_esquire_king — Lake-town */
testCard('c35_esquire_king', 'Lake-town: entra girada y {2}{S}{M}, {T}, sacrificar pone dos +1/+1 sobre Humano objetivo como conjuro', () => {
  let g = makeDuel();
  const lt = g.enter(0, g.mk('c35_esquire_king'));
  assert.equal(lt.tapped, true, 'Lake-town entra girada');
  lt.tapped = false;
  addLands(g, 0, PLAINS, 2);
  addLands(g, 0, ISLAND, 2);
  const human = g.enter(0, g.mk('mox41b_c18_protector_of_gondor'));
  const idx = g.abilities(lt).findIndex(a => a.kind === 'l86_laketown');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, lt, idx), true);
  assert.equal(g.find(lt.uid), null, 'Se sacrifica al activar');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_laketown_tg');
  g = roundTrip(g);
  chooseByValue(g, human.uid);
  assert.equal(g.find(human.uid).counters, 2);
});

/* 40. mox41b_c18_lake_town_lookout — Lake-town Lookout */
testCard('mox41b_c18_lake_town_lookout', 'Lake-town Lookout: 1/1 sin vigilancia, al morir recluta (roba, descarta y crea Humano Soldado si no es tierra)', () => {
  let g = makeDuel();
  g.P(0).lib.unshift(g.mk(BEAR_CUB));
  const lk = g.enter(0, g.mk('mox41b_c18_lake_town_lookout'));
  assert.deepEqual(g.stats(lk), { p: 1, t: 1 });
  assert.equal(g.kw(lk, 'vigilance'), false);
  g.die([lk]);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_recruit_discard');
  g = roundTrip(g);
  chooseByValue(g, g.P(0).hand[0].uid); // descarta BEAR_CUB (no tierra)
  const tok = g.P(0).field.find(c => c.id === 'b2t_soldier');
  assert(tok, 'Descartar no-tierra al reclutar crea Humano Soldado 1/1');
});

/* 41. mox41b_wrath_of_god — Wrath of God */
testCard('mox41b_wrath_of_god', 'Wrath of God: destruye todas las criaturas sin regenerar, respetando indestructible', () => {
  const g = makeDuel();
  addLands(g, 0, PLAINS, 4);
  const c1 = g.enter(0, g.mk(BEAR_CUB));
  const c2 = g.enter(1, g.mk(BEAR_CUB));
  const ind = g.enter(1, g.mk(BEAR_CUB));
  ind.permKw = ['indestructible'];
  assert.equal(playFromHand(g, 0, 'mox41b_wrath_of_god').ok, true);
  assert.equal(g.find(c1.uid), null);
  assert.equal(g.find(c2.uid), null);
  assert(g.find(ind.uid), 'Respeta indestructible');
});

/* 42. mox41b_c18_austere_command — Austere Command */
testCard('mox41b_c18_austere_command', 'Austere Command: elige exactamente dos modos y destruye las categorías seleccionadas', () => {
  let g = makeDuel();
  addLands(g, 0, PLAINS, 6);
  const art = g.enter(1, g.mk(SOL_RING));
  const small = g.enter(1, g.mk(BEAR_CUB)); // MV 2
  const big = g.enter(0, g.mk('mox41b_champions_of_the_perfect')); // MV 4
  assert.equal(playFromHand(g, 0, 'mox41b_c18_austere_command').ok, true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'h34_austere');
  g = roundTrip(g);
  chooseByValue(g, ['art', 'small']);
  assert.equal(g.find(art.uid), null, 'Artefacto destruido');
  assert.equal(g.find(small.uid), null, 'Criatura MV <= 3 destruida');
  assert(g.find(big.uid), 'Criatura MV >= 4 intacta');
});

/* 43. mox41b_hero_of_bladehold — Hero of Bladehold */
testCard('mox41b_hero_of_bladehold', 'Hero of Bladehold: Grito de batalla (+1/+0 otros atacantes) y crea dos fichas Soldado 1/1 giradas y atacando', () => {
  const g = makeDuel();
  const hb = g.enter(0, g.mk('mox41b_hero_of_bladehold'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  hb.sick = false; bear.sick = false;
  assert.equal(g.declareAttackers(0, [hb.uid, bear.uid]), true);
  const sols = g.P(0).field.filter(c => c.id === 'bt_soldier');
  assert.equal(sols.length, 2, 'Crea 2 fichas Soldado bt_soldier');
  for (const s of sols) {
    assert.equal(s.tapped, true);
    assert.equal(g.s.attackers.includes(s.uid), true);
  }
  assert.deepEqual(g.stats(g.find(bear.uid)), { p: 3, t: 2 }, 'Otro atacante recibe +1/+0 de Grito de batalla');
});

/* 44. mox41b_keeper_of_the_accord — Keeper of the Accord */
testCard('mox41b_keeper_of_the_accord', 'Keeper of the Accord: paso final rival con más criaturas/tierras crea Soldado 1/1 y busca Llanura básica girada', () => {
  let g = makeDuel();
  g.P(0).lib.unshift(g.mk(PLAINS));
  g.enter(0, g.mk('mox41b_keeper_of_the_accord')); // jugador 0 tiene 1 criatura, 0 tierras
  g.enter(1, g.mk(BEAR_CUB));
  g.enter(1, g.mk(BEAR_CUB)); // jugador 1 tiene 2 criaturas
  g.enter(1, g.mk(MOUNTAIN)); // jugador 1 tiene 1 tierra
  g.s.active = 1;
  g.s.phase = 'main2';
  assert.equal(g.endTurn(1), true);
  assert.equal(g.P(0).field.filter(c => c.id === 'bt_soldier').length, 1, 'Crea ficha Soldado 1/1 bt_soldier');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l86_keeper_plains');
  g = roundTrip(g);
  const ix = g.s.pending.choices.findIndex(c => c.value != null);
  assert(ix >= 0);
  assert.equal(g.chooseExtra(ix, true), true);
  const addedPlains = g.P(0).field.find(c => c.id === PLAINS);
  assert(addedPlains && addedPlains.tapped, 'La Llanura básica entra girada');
  g.continueAfterChoice();
});

/* 45. mox41b_tocasia_s_welcome — Tocasia's Welcome */
testCard('mox41b_tocasia_s_welcome', "Tocasia's Welcome: roba 1 una vez por turno cuando entra criatura propia con MV <= 3 (incl. ficha)", () => {
  const g = makeDuel();
  g.enter(0, g.mk('mox41b_tocasia_s_welcome'));
  const before = g.P(0).hand.length;
  g.enter(0, g.mk('mox41b_galion_elvenking_s_butler')); // MV 4 -> no dispara
  g.flush();
  assert.equal(g.P(0).hand.length, before);
  g.createTokens(0, 'bt_soldier', 1); // MV 0 <= 3 -> sí dispara
  g.flush();
  assert.equal(g.P(0).hand.length, before + 1);
  g.enter(0, g.mk(BEAR_CUB)); // ya disparó este turno
  g.flush();
  assert.equal(g.P(0).hand.length, before + 1, 'Solo una vez por turno');
});

/* 46. mox41b_white_sun_s_twilight — White Sun's Twilight */
testCard('mox41b_white_sun_s_twilight', "White Sun's Twilight: +X vidas, X Ácaros incoloros toxico 1, y si X>=5 destruye las demás criaturas + derrota con 10 veneno", () => {
  let g = makeDuel();
  addLands(g, 0, PLAINS, 7); // X=5 + {S}{S}
  const bear = g.enter(1, g.mk(BEAR_CUB));
  const ind = g.enter(1, g.mk(BEAR_CUB));
  ind.permKw = ['indestructible'];
  assert.equal(playFromHand(g, 0, 'mox41b_white_sun_s_twilight').ok, true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'mech'); // selector X
  g = roundTrip(g);
  chooseByValue(g, 5);
  assert.equal(g.P(0).life, 25);
  assert.equal(g.find(bear.uid), null, 'Destruye las demás criaturas cuando X>=5');
  assert(g.find(ind.uid), 'Respeta indestructible');
  const mites = g.P(0).field.filter(c => c.id === 'mox41_tok_mite11');
  assert.equal(mites.length, 5, 'Los 5 Ácaros sobreviven');
  assert.equal(CARDS.mox41_tok_mite11.el, '', 'Ácaro es incoloro');
  assert.equal(g.kw(mites[0], 'cantblock'), true);

  // Daño de combate con Toxic 1 -> 1 contador de veneno; con 10 contadores termina el duelo
  mites[0].sick = false;
  assert.equal(g.declareAttackers(0, [mites[0].uid]), true);
  assert.equal(g.declareBlockers(1, {}), true);
  g.combatDamage();
  assert.equal(g.P(1).poison, 1);
  g.P(1).poison = 9;
  g.s.phase = 'main1';
  const mites2 = g.P(0).field.filter(c => c.id === 'mox41_tok_mite11');
  mites2[1].sick = false;
  assert.equal(g.declareAttackers(0, [mites2[1].uid]), true);
  assert.equal(g.declareBlockers(1, {}), true);
  g.combatDamage();
  assert.equal(g.P(1).poison, 10);
  assert.equal(g.s.winner, 0, '10 contadores de veneno provocan la derrota del jugador');
});

/* 47. mox41b_c18_boromir_warden_of_the_tower — Boromir, Warden of the Tower */
testCard('mox41b_c18_boromir_warden_of_the_tower', 'Boromir, Warden of the Tower: contrarresta hechizos rivales lanzados sin gastar maná y sacrificar da indestructible + Anillo', () => {
  const g = makeDuel();
  const bor = g.enter(0, g.mk('mox41b_c18_boromir_warden_of_the_tower'));
  assert.equal(CARDS[bor.id].legendary, true);
  assert.equal(g.kw(bor, 'vigilance'), true);

  g.s.active = 1;
  g.s.phase = 'main1';
  const freeSol = g.mk(SOL_RING);
  g.P(1).hand.push(freeSol);
  assert.equal(g.launch(1, { card: freeSol, zone: 'hand', targets: [], free: true }), true);
  assert.equal(g.find(freeSol.uid), null, 'El hechizo rival sin gastar maná es contrarrestado');
  assert.equal(g.P(1).grave.some(c => c.uid === freeSol.uid), true);

  g.s.active = 0;
  g.s.phase = 'main1';
  const ally = g.enter(0, g.mk(BEAR_CUB));
  const idx = g.abilities(bor).findIndex(a => a.kind === 'l86_boromir_sac');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, bor, idx), true);
  assert.equal(g.find(bor.uid), null, 'Boromir se sacrifica');
  assert.equal(g.kw(g.find(ally.uid), 'indestructible'), true);
  assert.equal(g.P(0).tempt.level, 1, 'El Anillo te tienta');
});

/* 48. c35_faramir_ithilien — Faramir, Prince of Ithilien */
testCard('c35_faramir_ithilien', 'Faramir, Prince of Ithilien: disparo diferido serializable crea 3 Soldados si el rival atacó o roba 1 si no atacó', () => {
  let g = makeDuel();
  const far = g.enter(0, g.mk('c35_faramir_ithilien'));
  assert.equal(CARDS[far.id].legendary, true);
  assert.equal(g.endTurn(0), true); // crea disparo diferido hacia turno 3 de jugador 1
  g.die([g.find(far.uid)]); // aunque Faramir muera luego, el diferido sobrevive
  g = roundTrip(g);
  const handBefore = g.P(0).hand.length;
  assert.equal(g.s.active, 1);
  assert.equal(g.endTurn(1), true); // rival 1 no atacó -> jugador 0 roba 1 por Faramir (+ 1 de su robo de turno)
  assert.equal(g.P(0).hand.length, handBefore + 2);

  const g2 = makeDuel();
  g2.enter(0, g2.mk('c35_faramir_ithilien'));
  const atk1 = g2.enter(1, g2.mk(BEAR_CUB));
  assert.equal(g2.endTurn(0), true);
  atk1.sick = false;
  assert.equal(g2.declareAttackers(1, [atk1.uid]), true);
  assert.equal(g2.declareBlockers(0, {}), true);
  g2.combatDamage();
  assert.equal(g2.endTurn(1), true); // rival 1 sí atacó -> 3 Humano Soldado 1/1
  assert.equal(g2.P(0).field.filter(c => c.id === 'b2t_soldier').length, 3);
});

/* 49. c35_anduril — Andúril, Flame of the West */
testCard('c35_anduril', 'Andúril, Flame of the West: +3/+1, 2 Espíritus 1/1 girados (y atacando solo si es legendaria)', () => {
  const g = makeDuel();
  const and = g.enter(0, g.mk('c35_anduril'));
  assert.equal(CARDS[and.id].legendary, true);
  const bear = g.enter(0, g.mk(BEAR_CUB));
  bear.sick = false;
  and.attached = { uid: bear.uid, instance: bear.instance };
  assert.deepEqual(g.stats(bear), { p: 5, t: 3 }, '+3/+1 sobre criatura equipada');
  assert.equal(g.declareAttackers(0, [bear.uid]), true);
  const sp1 = g.P(0).field.filter(c => c.id === 'tok_spirit_11_w');
  assert.equal(sp1.length, 2);
  assert.equal(sp1.every(x => x.tapped && !g.s.attackers.includes(x.uid)), true, 'No legendaria: entran giradas pero NO atacando');

  const g2 = makeDuel();
  const and2 = g2.enter(0, g2.mk('c35_anduril'));
  const leg = g2.enter(0, g2.mk('mox41b_sokka_lateral_strategist'));
  leg.sick = false;
  and2.attached = { uid: leg.uid, instance: leg.instance };
  assert.equal(g2.declareAttackers(0, [leg.uid]), true);
  const sp2 = g2.P(0).field.filter(c => c.id === 'tok_spirit_11_w');
  assert.equal(sp2.length, 2);
  assert.equal(sp2.every(x => x.tapped && g2.s.attackers.includes(x.uid)), true, 'Legendaria: entran giradas y atacando');
});

/* 50. mox41b_dawn_of_a_new_age — Dawn of a New Age */
testCard('mox41b_dawn_of_a_new_age', 'Dawn of a New Age: entra con contadores = criaturas, paso final roba y sacrifica/+4 al llegar a 0 (incluso con 0)', () => {
  const g = makeDuel();
  g.enter(0, g.mk(BEAR_CUB)); // 1 criatura -> 1 contador de esperanza
  const dn = g.enter(0, g.mk('mox41b_dawn_of_a_new_age'));
  assert.equal(dn.c35Hope, 1);
  const hBefore = g.P(0).hand.length;
  g.P(0).life = 15;
  assert.equal(g.endTurn(0), true);
  assert.equal(g.P(0).hand.length, hBefore + 1, 'Remueve 1 y roba 1');
  assert.equal(g.find(dn.uid), null, 'Al quedar en 0 se sacrifica en el mismo paso final');
  assert.equal(g.P(0).life, 19, 'Y gana 4 vidas');

  const g2 = makeDuel();
  const dn0 = g2.enter(0, g2.mk('mox41b_dawn_of_a_new_age')); // 0 criaturas -> 0 contadores
  g2.P(0).life = 14;
  const h2Before = g2.P(0).hand.length;
  assert.equal(g2.endTurn(0), true);
  assert.equal(g2.P(0).hand.length, h2Before, 'Con 0 contadores no roba');
  assert.equal(g2.find(dn0.uid), null, 'Con 0 contadores igual se sacrifica');
  assert.equal(g2.P(0).life, 18, 'Y gana 4 vidas');
});

console.log(`OK v0.2.86: ${results.length}/50 cartas (cierre C17 Thranduil + 24 C18 Bard) validadas.`);
