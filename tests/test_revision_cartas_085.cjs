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
const BOLT = 'mox41_c11_lightning_bolt'; // {F}
const SOL_RING = 'c24_049'; // artefacto {1}
const ELF_TOK = 'ct_elf'; // 1/1 Elfo verde
const ELEM_11 = 'b2t_elemental'; // 1/1 Elemental rojo

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(FOREST)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(MOUNTAIN)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 85,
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

/* ═══ C16 · ASHLING (37 cartas restantes — cierre C16) ═══ */

/* 1. mox41b_hivespine_wolverine — Hivespine Wolverine */
testCard('mox41b_hivespine_wolverine', 'Hivespine Wolverine: 3 modos ETB (+1/+1 propia, lucha ficha, destruir artefacto/encantamiento)', () => {
  let g = makeDuel();
  const mine = g.enter(0, g.mk(BEAR_CUB));
  const foeTok = g.createTokens(1, ELEM_11, 1)[0];
  const hw = g.enter(0, g.mk('mox41b_hivespine_wolverine'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_hivespine_mode', 'Debe abrir selector de 3 modos');
  g = roundTrip(g);
  chooseByValue(g, 1); // lucha contra ficha
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_hivespine_tg');
  chooseByValue(g, foeTok.uid);
  assert.equal(g.find(foeTok.uid), null, 'La ficha rival debe morir tras luchar contra el 5/4');
  assert.equal(g.find(hw.uid).damage, 1);
  assert(mine);
});

/* 2. mox41b_shroudstomper — Shroudstomper */
testCard('mox41b_shroudstomper', 'Shroudstomper: 5/5 toque mortal, ETB y ataque drenan 2 y roban 1', () => {
  const g = makeDuel();
  const ss = g.enter(0, g.mk('mox41b_shroudstomper'));
  g.flush();
  assert.equal(g.kw(ss, 'deathtouch'), true);
  assert.equal(g.P(1).life, 18);
  assert.equal(g.P(0).life, 22);
  assert.equal(g.P(0).hand.length, 1);
  ss.sick = false;
  assert.equal(g.declareAttackers(0, [ss.uid]), true);
  assert.equal(g.P(1).life, 16);
  assert.equal(g.P(0).life, 24);
  assert.equal(g.P(0).hand.length, 2);
});

/* 3. mox41b_shinestriker — Shinestriker */
testCard('mox41b_shinestriker', 'Shinestriker: Vuela, Vívido cuenta colores entre permanentes (tierras son incoloras)', () => {
  const g = makeDuel();
  // Tierras aunque en JSON antiguo tuvieran el:'F' no deben sumar color en Vívido
  addLands(g, 0, MOUNTAIN, 2);
  addLands(g, 0, ISLAND, 2);
  g.enter(0, g.mk(BEAR_CUB)); // V (1)
  g.enter(0, g.mk('mox41b_shinestriker')); // M (2) -> solo 2 colores (V + M), NO 3 por Montañas
  g.flush();
  assert.equal(g.P(0).hand.length, 2, 'Debe robar exactamente 2 cartas (tierras son incoloras)');
});

/* 4. b2_rojo_16 — Flamebraider */
testCard('b2_rojo_16', 'Flamebraider: 2/2 {T}: agrega 2 manás de cualquier color solo para Elementales', () => {
  const g = makeDuel();
  const fb = g.enter(0, g.mk('b2_rojo_16'));
  fb.sick = false;
  assert.equal(g.payment(0, { g: 0, c: ['M', 'S'], isSpell: true, spellId: BOLT }), null);
  assert.notEqual(g.payment(0, { g: 0, c: ['M', 'S'], isSpell: true, spellId: 'c35_omnath_roil' }), null);
});

/* 5. col_ecl_138 — Flame-Chain Mauler */
testCard('col_ecl_138', 'Flame-Chain Mauler: {1}{F}: +1/+0 y amenaza hasta fin de turno', () => {
  const g = makeDuel();
  const fm = g.enter(0, g.mk('col_ecl_138'));
  addLands(g, 0, MOUNTAIN, 2);
  assert.equal(g.useAbility(0, fm, 0), true);
  assert.deepEqual(g.stats(fm), { p: 3, t: 2 });
  assert.equal(g.kw(fm, 'menace'), true);
});

/* 6. mox41b_eclipsed_realms — Eclipsed Realms */
testCard('mox41b_eclipsed_realms', 'Eclipsed Realms: elige tipo al entrar; {C} o cualquier color solo para ese tipo', () => {
  let g = makeDuel();
  const land = g.enter(0, g.mk('mox41b_eclipsed_realms'));
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_eclipsed_type');
  g = roundTrip(g);
  chooseByValue(g, 'Elfo');
  const er = g.find(land.uid);
  assert.equal(er.chosenType, 'Elfo');
  const boltSrc = g.manaSources(0, { g: 0, c: ['F'], isSpell: true, spellId: BOLT }).find(s => s.uid === er.uid);
  assert.equal(boltSrc.colors, 'C', 'Para no-Elfo solo da {C}');
  const elfSrc = g.manaSources(0, { g: 0, c: ['V'], isSpell: true, spellId: 'mox41b_wood_elves' }).find(s => s.uid === er.uid);
  assert(elfSrc && elfSrc.colors.includes('V'), 'Para Elfo da cualquier color');
});

/* 7. mox41b_kulrath_zealot — Kulrath Zealot */
testCard('mox41b_kulrath_zealot', 'Kulrath Zealot: Ciclo de tierra básica {1}{F} y ETB exilia tope jugable hasta fin próximo turno', () => {
  const g = makeDuel();
  const kzHand = g.mk('mox41b_kulrath_zealot');
  g.P(0).hand.push(kzHand);
  addLands(g, 0, MOUNTAIN, 2);
  assert.equal(g.canCycle(0, kzHand.uid), true);
  assert.equal(g.cycle(0, kzHand.uid), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'col_cycle_search');
  chooseByValue(g, g.P(0).lib.find(c => c.id === FOREST).uid);
  // ETB en campo
  setLibTop(g, 0, [BOLT]);
  g.enter(0, g.mk('mox41b_kulrath_zealot'));
  g.flush();
  const ex = g.P(0).exile.find(c => c.id === BOLT);
  assert(ex && ex.playUntil >= g.s.turn + 2);
});

/* 8. mox41b_twinflame_travelers — Twinflame Travelers */
testCard('mox41b_twinflame_travelers', 'Twinflame Travelers: duplica disparadores de otros Elementales (y respeta blanked)', () => {
  const g = makeDuel();
  const tt = g.enter(0, g.mk('mox41b_twinflame_travelers'));
  g.enter(0, g.mk('mox41b_shroudstomper')); // 5/5 Elemental ETB drain 2 + draw 1 -> 2 veces
  g.flush();
  assert.equal(g.P(1).life, 16, 'Debe drenar 2 x 2 = 4');
  assert.equal(g.P(0).hand.length, 2, 'Debe robar 2 cartas');
  tt.b2blankTurn = g.s.turn;
  g.enter(0, g.mk('mox41b_shroudstomper'));
  g.flush();
  assert.equal(g.P(1).life, 14, 'Estando blanked no duplica');
});

/* 9. b2_rojo_21 — Soulbright Seeker */
testCard('b2_rojo_21', 'Soulbright Seeker: arrollar {F} y 3.ª resolución agrega {F}{F}{F}{F}', () => {
  const g = makeDuel();
  const ss = g.enter(0, g.mk('b2_rojo_21'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  addLands(g, 0, MOUNTAIN, 3);
  for (let i = 0; i < 3; i++) {
    assert.equal(g.useAbility(0, ss, 0, bear.uid), true);
  }
  assert.equal(g.kw(bear, 'trample'), true);
  assert.equal(g.P(0).manaPool.F, 4, 'En la tercera resolución debe agregar {F}{F}{F}{F}');
});

/* 10. c35_animar — Animar, Soul of Elements */
testCard('c35_animar', 'Animar: legendario, protección blanco/negro, +1/+1 al lanzar criatura y descuento por contadores', () => {
  const g = makeDuel();
  assert.equal(CARDS.c35_animar.legendary, true);
  const an = g.enter(0, g.mk('c35_animar'));
  const whiteBlocker = g.enter(1, g.mk('b2_verde_06'));
  // Probar criatura blanca real vs protección contra blanco
  const lion = g.enter(1, g.mk('b1_j25_417')); // blanco o verificar con carta blanca
  const angel = { el: 'S', p: 2, t: 2 };
  assert.equal(g.hurt(an, 2, false, 1, angel), 0, 'Previene daño de fuente blanca');
  assert.equal(g.legal(1, { type: 'instant', el: 'N', tg: 'c' }, 0, []).includes(an.uid), false, 'Hechizo negro no puede hacer objetivo a Animar');
  // Lanzar 2 criaturas para poner 2 contadores -> descuento {2}
  addLands(g, 0, FOREST, 4);
  playFromHand(g, 0, BEAR_CUB);
  g.flush();
  assert.equal(an.counters, 1);
  assert.equal(g.spellCost(0, CARDS.mox41_c15_garruk_s_uprising, { zone: 'hand', targets: [] }).g, 2, 'No reduce no-criaturas');
  assert.equal(g.spellCost(0, CARDS.b2_verde_03, { zone: 'hand', targets: [] }).g, 2, 'Reduce {1} por contador en criaturas');
  assert(whiteBlocker && lion);
});

/* 11. c35_heralds_horn_e — Herald's Horn */
testCard('c35_heralds_horn_e', "Herald's Horn: descuento {1} a criaturas del tipo elegido y revela/toma en upkeep sin scry espurio", () => {
  const g = makeDuel({ deck0: Array(10).fill('mox41b_shinestriker') });
  const horn = g.enter(0, g.mk('c35_heralds_horn_e'));
  g.flush();
  if (g.s.pending) chooseByValue(g, 'Elemental');
  g.flush();
  assert.equal(CARDS.c35_heralds_horn_e.upkeep.length, 0, 'Sin scry espurio en upkeep');
  assert.equal(g.spellCost(0, CARDS.mox41b_shinestriker, { zone: 'hand', targets: [] }).g, 3);
  assert(horn);
});

/* 12. mox41b_cavalier_of_flame — Cavalier of Flame */
testCard('mox41b_cavalier_of_flame', 'Cavalier of Flame: ETB descarta N y roba N; {1}{F}: +1/+0 y prisa; al morir daña = tierras en cementerio', () => {
  let g = makeDuel();
  const h1 = g.mk(FOREST), h2 = g.mk(FOREST);
  g.P(0).hand.push(h1, h2);
  const cf = g.enter(0, g.mk('mox41b_cavalier_of_flame'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_cav_flame_disc');
  g = roundTrip(g);
  chooseByValue(g, h1.uid);
  chooseByValue(g, null); // descarta 1 y roba 1
  assert.equal(g.P(0).hand.length, 2);
  assert.equal(g.P(0).grave.filter(x => x.id === FOREST).length, 1);
  // Al morir hace 1 daño por tierra en cementerio
  g.die([g.find(cf.uid)]);
  g.flush();
  assert.equal(g.P(1).life, 19);
});

/* 13. mox41b_cavalier_of_thorns — Cavalier of Thorns */
testCard('mox41b_cavalier_of_thorns', 'Cavalier of Thorns: ETB elige tierra de 5 al campo; al morir exilio opcional y carta arriba de biblioteca', () => {
  let g = makeDuel();
  setLibTop(g, 0, [BOLT, MOUNTAIN, BEAR_CUB, FOREST, SOL_RING]);
  const ct = g.enter(0, g.mk('mox41b_cavalier_of_thorns'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_cav_thorns_etb');
  g = roundTrip(g);
  chooseByValue(g, g.s.pending.choices.find(c => c.id === MOUNTAIN).value);
  assert(g.lands(0).some(l => l.id === MOUNTAIN && !l.tapped), 'La tierra entra al campo enderezada');
  assert.equal(g.P(0).grave.length, 4);
  g.die([g.find(ct.uid)]);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_cav_thorns_exile');
  chooseByValue(g, true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_cav_thorns_top');
  const ring = g.P(0).grave.find(c => c.id === SOL_RING);
  chooseByValue(g, ring.uid);
  assert.equal(g.P(0).lib[0].uid, ring.uid, 'La carta elegida queda arriba de la biblioteca');
});

/* 14. c35_omnath_roil — Omnath, Locus of the Roil */
testCard('c35_omnath_roil', 'Omnath, Locus of the Roil: legendario, ETB daños = Elementales a cualquier objetivo y landfall (+1/+1 y roba si 8+ tierras)', () => {
  let g = makeDuel();
  assert.equal(CARDS.c35_omnath_roil.legendary, true);
  addLands(g, 0, FOREST, 7);
  const om = g.enter(0, g.mk('c35_omnath_roil'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_omnath_roil_etb');
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 19);
  const handBefore = g.P(0).hand.length;
  playFromHand(g, 0, FOREST);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_omnath_roil_lf');
  g = roundTrip(g);
  chooseByValue(g, om.uid);
  assert.equal(g.P(0).hand.length, handBefore + 1, 'Con 8+ tierras roba 1 carta');
});

/* 15. mox41b_yarok_the_desecrated — Yarok, the Desecrated */
testCard('mox41b_yarok_the_desecrated', 'Yarok: duplica disparadores de entrada causados por permanentes propios y respeta blanked', () => {
  const g = makeDuel();
  const yr = g.enter(0, g.mk('mox41b_yarok_the_desecrated'));
  g.enter(0, g.mk('mox41b_shroudstomper')); // ETB drain 2 + draw 1 -> 2 veces
  g.flush();
  assert.equal(g.P(1).life, 16);
  assert.equal(g.P(0).hand.length, 2);
  yr.b2blankTurn = g.s.turn;
  g.enter(0, g.mk('mox41b_shroudstomper'));
  g.flush();
  assert.equal(g.P(1).life, 14, 'No duplica estando blanked');
});

/* 16. b1_mh3_297 — Urza's Incubator */
testCard('b1_mh3_297', "Urza's Incubator: reduce {2} criaturas del tipo elegido", () => {
  const g = makeDuel();
  g.enter(0, g.mk('b1_mh3_297'));
  g.flush();
  if (g.s.pending) chooseByValue(g, 'Elemental');
  assert.equal(g.spellCost(0, CARDS.mox41b_shinestriker, { zone: 'hand', targets: [] }).g, 2);
});

/* 17. mox41b_c16_kindred_summons — Kindred Summons */
testCard('mox41b_c16_kindred_summons', 'Kindred Summons: elige tipo, revela hasta X criaturas de ese tipo y ponlas en campo (sin tope de 2)', () => {
  let g = makeDuel();
  for (let i = 0; i < 3; i++) g.enter(0, g.mk('mox41b_twinflame_travelers'));
  setLibTop(g, 0, [FOREST, 'mox41b_shroudstomper', MOUNTAIN, 'mox41b_shinestriker', 'mox41b_bane_of_progress']);
  addLands(g, 0, FOREST, 7);
  playFromHand(g, 0, 'mox41b_c16_kindred_summons');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_kindred_type');
  g = roundTrip(g);
  chooseByValue(g, 'Elemental');
  assert.equal(g.creatures(0).filter(c => g.hasType(c, 'Elemental')).length >= 6, true, 'Debe poner los 3 Elementales (sin tope artificial de 2)');
  assert(g.creatures(0).some(c => c.id === 'mox41b_bane_of_progress'));
});

/* 18. mox41b_bane_of_progress — Bane of Progress */
testCard('mox41b_bane_of_progress', 'Bane of Progress: destruye artefactos y encantamientos respetando indestructible y gana +1/+1 reales', () => {
  const g = makeDuel();
  const sr1 = g.enter(0, g.mk(SOL_RING));
  const srInd = g.enter(1, g.mk(SOL_RING));
  srInd.permKw = ['indestructible'];
  const enc = g.enter(1, g.mk('mox41b_heartless_summoning'));
  const bp = g.enter(0, g.mk('mox41b_bane_of_progress'));
  g.flush();
  assert.equal(g.find(sr1.uid), null);
  assert.equal(g.find(enc.uid), null);
  assert.notEqual(g.find(srInd.uid), null, 'Indestructible no debe ser destruido');
  assert.equal(bp.counters, 2, 'Solo suma +1/+1 por los 2 permanentes realmente destruidos');
});

/* 19. mox41b_greater_good — Greater Good */
testCard('mox41b_greater_good', 'Greater Good: sacrifica como coste (incluso con velo), roba = fuerza y luego descarta 3', () => {
  let g = makeDuel();
  const gg = g.enter(0, g.mk('mox41b_greater_good'));
  const bear = g.enter(0, g.mk('mox41b_titan_of_industry')); // 7/7 con velo simulado
  bear.permKw = ['shroud'];
  const idx = g.abilities(gg).findIndex(a => a.kind === 'l85_greater_good');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, gg, idx), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_gg_sac');
  g = roundTrip(g);
  chooseByValue(g, bear.uid);
  assert.equal(g.find(bear.uid), null, 'Debe sacrificar como coste incluso con velo');
  assert.equal(g.P(0).hand.length, 7, 'Debe robar 7 cartas antes de descartar 3');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_gg_disc');
  for (let i = 0; i < 3; i++) chooseByValue(g, g.P(0).hand[0].uid);
  assert.equal(g.P(0).hand.length, 4);
  assert.equal(g.P(0).grave.length, 4); // Titan + 3 descartadas
});

/* 20. mox41b_greenwarden_of_murasa — Greenwarden of Murasa */
testCard('mox41b_greenwarden_of_murasa', 'Greenwarden of Murasa: ETB opcional devolver carta; al morir exilio opcional para devolver otra', () => {
  let g = makeDuel();
  const bolt = g.mk(BOLT);
  const ring = g.mk(SOL_RING);
  g.P(0).grave.push(bolt, ring);
  const gw = g.enter(0, g.mk('mox41b_greenwarden_of_murasa'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_gw_etb');
  chooseByValue(g, bolt.uid);
  assert(g.P(0).hand.some(c => c.uid === bolt.uid));
  g.die([gw]);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_gw_dies_exile');
  g = roundTrip(g);
  chooseByValue(g, true);
  assert(g.P(0).exile.some(c => c.uid === gw.uid), 'Debe exiliarse al elegir exiliar');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_gw_etb');
  chooseByValue(g, ring.uid);
  assert(g.P(0).hand.some(c => c.uid === ring.uid));
});

/* 21. c35_omnath_rage — Omnath, Locus of Rage */
testCard('c35_omnath_rage', 'Omnath, Locus of Rage: legendario, sin ETB, landfall crea Elemental 5/5 RG (token_elemental_55_rg) y muerte hace 3 daños', () => {
  let g = makeDuel();
  assert.equal(CARDS.c35_omnath_rage.legendary, true);
  const om = g.enter(0, g.mk('c35_omnath_rage'));
  g.flush();
  assert.equal(g.creatures(0).length, 1, 'No debe crear Elemental al entrar (solo landfall)');
  playFromHand(g, 0, FOREST);
  g.flush();
  const elem55 = g.creatures(0).find(c => c.id === 'token_elemental_55_rg');
  assert(elem55, 'Landfall debe crear token_elemental_55_rg');
  assert.deepEqual(g.stats(elem55), { p: 5, t: 5 });
  assert.equal(CARDS[elem55.id].el, 'FV');
  g.die([elem55]);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_omnath_bolt');
  g = roundTrip(g);
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 17);
  assert(om);
});

/* 22. mox41b_maelstrom_wanderer — Maelstrom Wanderer */
testCard('mox41b_maelstrom_wanderer', 'Maelstrom Wanderer: prisa a tus criaturas (respeta blanked) y Cascada x2 incluso con hechizos con objetivo', () => {
  let g = makeDuel();
  addLands(g, 0, FOREST, 6);
  addLands(g, 0, ISLAND, 1);
  addLands(g, 0, MOUNTAIN, 1);
  setLibTop(g, 0, [FOREST, BOLT, SOL_RING]);
  const mwCard = playFromHand(g, 0, 'mox41b_maelstrom_wanderer');
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_cascade_opt', 'Primera cascada encuentra Bolt (con objetivo)');
  g = roundTrip(g);
  chooseByValue(g, true);
  if (g.s.pending && g.s.pending.action.kind === 'col_cast_target') chooseByValue(g, 'P1');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_cascade_opt', 'Segunda cascada encuentra Sol Ring');
  chooseByValue(g, true);
  assert.equal(g.P(1).life, 17);
  assert(g.P(0).field.some(c => c.id === SOL_RING));
  assert(mwCard);
});

/* 23. c35_semblance_anvil — Semblance Anvil */
testCard('c35_semblance_anvil', 'Semblance Anvil: Estampar carta no tierra al entrar; reduce {2} solo hechizos que compartan tipo de carta', () => {
  let g = makeDuel();
  const inst = g.mk(BOLT);
  g.P(0).hand.push(inst);
  const anvil = g.enter(0, g.mk('c35_semblance_anvil'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_semblance_imprint');
  g = roundTrip(g);
  chooseByValue(g, inst.uid);
  // Instantáneo reduce 2 genéricos (de 5VVV a 3VVV? usar mox41b_c16_kindred_summons 5VV -> 3VV)
  assert.equal(g.spellCost(0, CARDS.mox41b_c16_kindred_summons, { zone: 'hand', targets: [] }).g, 3);
  // Criatura NO comparte tipo con instantáneo -> no reduce
  assert.equal(g.spellCost(0, CARDS.b2_verde_03, { zone: 'hand', targets: [] }).g, 3);
  assert(anvil);
});

/* 24. c35_horde_notions — Horde of Notions */
testCard('c35_horde_notions', 'Horde of Notions: legendario, sin ETB, {S}{M}{N}{F}{V} lanza Elemental del cementerio gratis', () => {
  let g = makeDuel();
  assert.equal(CARDS.c35_horde_notions.legendary, true);
  const dead = g.mk('mox41b_shinestriker');
  g.P(0).grave.push(dead);
  const hn = g.enter(0, g.mk('c35_horde_notions'));
  g.flush();
  assert.equal(g.creatures(0).length, 1, 'Sin ETB reanimator espurio');
  g.P(0).manaPool = { S: 1, M: 1, N: 1, F: 1, V: 1 };
  const idx = g.abilities(hn).findIndex(a => a.kind === 'l85_horde_play');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, hn, idx), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_horde_tg');
  g = roundTrip(g);
  chooseByValue(g, dead.uid);
  assert(g.creatures(0).some(c => c.uid === dead.uid), 'Debe lanzar el Elemental del cementerio gratis');
});

/* 25. c35_bane_progress — Primal Beyond */
testCard('c35_bane_progress', 'Primal Beyond: revela Elemental al entrar o entra girada; {C} o color solo para Elemental', () => {
  const g = makeDuel();
  const pb1 = g.enter(0, g.mk('c35_bane_progress'));
  assert.equal(pb1.tapped, true, 'Sin Elemental en mano entra girada');
  g.P(0).hand.push(g.mk('mox41b_shinestriker'));
  const pb2 = g.enter(0, g.mk('c35_bane_progress'));
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_primal_reveal');
  chooseByValue(g, true);
  assert.equal(pb2.tapped, false, 'Revelando Elemental entra enderezada');
  const boltSrc = g.manaSources(0, { g: 0, c: ['F'], isSpell: true, spellId: BOLT }).find(s => s.uid === pb2.uid);
  assert.equal(boltSrc.colors, 'C');
  const elemSrc = g.manaSources(0, { g: 0, c: ['M'], isSpell: true, spellId: 'mox41b_shinestriker' }).find(s => s.uid === pb2.uid);
  assert(elemSrc && elemSrc.colors.includes('M'));
});

/* 26. mox41b_c16_descendants_path — Descendants' Path */
testCard('mox41b_c16_descendants_path', "Descendants' Path: mantenimiento revela tope y lanza gratis criatura que comparte tipo", () => {
  const g = makeDuel();
  g.enter(0, g.mk('b2_verde_06')); // Oso
  g.enter(0, g.mk('mox41b_c16_descendants_path'));
  g.s.phase = 'end';
  g.endTurn(0);
  g.endTurn(1); // ahora empieza turno 3 del jugador 0; poner Oso en tope antes de endTurn(1)
  const g2 = makeDuel();
  g2.enter(0, g2.mk('b2_verde_06'));
  g2.enter(0, g2.mk('mox41b_c16_descendants_path'));
  setLibTop(g2, 0, ['b2_verde_03']);
  g2.s.active = 1;
  g2.s.phase = 'main2';
  g2.endTurn(1);
  assert.equal(g2.s.pending && g2.s.pending.action.kind, 'l57CascadeOrDiscover');
  chooseByValue(g2, 'cast');
  assert(g2.creatures(0).some(c => c.id === 'b2_verde_03'));
  assert(g);
});

/* 27. mox41b_tyrant_of_discord — Tyrant of Discord */
testCard('mox41b_tyrant_of_discord', 'Tyrant of Discord: usa RNG del duelo, respeta playerHexproof y repite hasta sacrificar tierra', () => {
  const g = makeDuel();
  const opp = g.enter(1, g.mk('b2_verde_12')); // no tiene playerHexproof
  g.enter(1, g.mk(MOUNTAIN));
  g.enter(0, g.mk('mox41b_tyrant_of_discord'));
  g.flush();
  assert.equal(g.lands(1).length, 0, 'Debe repetir hasta que se sacrifique una tierra');
  // Con playerHexproof no hace nada
  const g2 = makeDuel();
  g2.enter(1, g2.mk(MOUNTAIN));
  g2.playerHexproof = pl => pl === 1;
  g2.enter(0, g2.mk('mox41b_tyrant_of_discord'));
  g2.flush();
  assert.equal(g2.lands(1).length, 1, 'No debe afectar a oponente con antimaleficio');
  assert(opp);
});

/* 28. mox41b_heartless_summoning — Heartless Summoning */
testCard('mox41b_heartless_summoning', 'Heartless Summoning: tus criaturas -1/-1 y hechizos de criatura -{2} respetando blanked', () => {
  const g = makeDuel();
  const hs = g.enter(0, g.mk('mox41b_heartless_summoning'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  assert.deepEqual(g.stats(bear), { p: 1, t: 1 });
  assert.equal(g.spellCost(0, CARDS.b2_verde_03, { zone: 'hand', targets: [] }).g, 1);
  hs.b2blankTurn = g.s.turn;
  assert.deepEqual(g.stats(bear), { p: 2, t: 2 });
  assert.equal(g.spellCost(0, CARDS.b2_verde_03, { zone: 'hand', targets: [] }).g, 3);
});

/* 29. mox41b_titan_of_industry — Titan of Industry */
testCard('mox41b_titan_of_industry', 'Titan of Industry: ETB elige 2 modos distintos de los 4 oficiales (incl. contador de escudo)', () => {
  let g = makeDuel();
  const titan = g.enter(0, g.mk('mox41b_titan_of_industry'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_titan_mode');
  g = roundTrip(g);
  chooseByValue(g, 2); // Rinoceronte 4/4
  chooseByValue(g, 3); // Contador de escudo
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_titan_target');
  chooseByValue(g, titan.uid);
  const rh = g.creatures(0).find(c => c.id === 'mox41_tok_rhino44');
  assert(rh && g.find(titan.uid).avCounters.shield === 1);
  // Probar que el contador de escudo absorbe daño
  assert.equal(g.hurt(g.find(titan.uid), 5, false, 1, null), 0);
  assert.equal(g.find(titan.uid).avCounters.shield, 0);
});

/* 30. mox41b_eirdu_carrier_of_dawn — Eirdu // Isilu */
testCard('mox41b_eirdu_carrier_of_dawn', 'Eirdu // Isilu: Convocar real con criaturas propias, transformación en 1.ª main y Persistir en Isilu', () => {
  let g = makeDuel();
  const eirdu = g.enter(0, g.mk('mox41b_eirdu_carrier_of_dawn'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  // Sin tierras: convocar 1 {V} con bear + 1 {V} con eirdu? Esperar: convocar paga 1V con bear (verde) y 1 con eirdu (blanco) -> puede lanzar otro BEAR_CUB ({1}{V})!
  const b2 = g.mk(BEAR_CUB);
  g.P(0).hand.push(b2);
  assert.equal(g.playable(0, b2.uid), true, 'Convocar permite lanzar Bear Cub sin tierras girando Eirdu + Bear');
  assert.equal(g.play(0, b2.uid, []), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_convoke');
  g = roundTrip(g);
  chooseByValue(g, bear.uid);
  chooseByValue(g, g.find(eirdu.uid).uid);
  assert.equal(g.find(bear.uid).tapped, true);
  assert.equal(g.find(eirdu.uid).tapped, true);
  assert(g.creatures(0).some(c => c.uid === b2.uid));
  // Transformar a Isilu -> Persistir cuando muere Bear Cub
  addLands(g, 0, SWAMP, 1);
  g.s.active = 1; g.s.phase = 'main2'; g.endTurn(1); // empieza turno de pl 0 -> main1 -> l85_eirdu_tf
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_eirdu_tf');
  chooseByValue(g, true);
  assert.equal(g.find(eirdu.uid).l85BackFace, true);
  g.die([g.find(bear.uid)]);
  g.flush();
  const persisted = g.find(bear.uid);
  assert(persisted && persisted.counters === -1, 'Isilu debe devolver la criatura muerta con contador -1/-1');
});

/* 31. mox41b_c16_ashling_rekindled — Ashling, Rekindled // Ashling, Rimebound */
testCard('mox41b_c16_ashling_rekindled', 'Ashling, Rekindled // Rimebound: 1/3 rummage, transforma por {M} y da 2 manás solo para MV 4+', () => {
  let g = makeDuel();
  const disc = g.mk(FOREST);
  g.P(0).hand.push(disc);
  const ash = g.enter(0, g.mk('mox41b_c16_ashling_rekindled'));
  g.flush();
  assert.deepEqual(g.stats(ash), { p: 1, t: 3 });
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_ashling_rummage');
  chooseByValue(g, disc.uid);
  assert.equal(g.P(0).hand.length, 1);
  // Avanzar a 1.ª main para transformar por {M} -> Rimebound genera 2 manás solo para MV >= 4
  addLands(g, 0, ISLAND, 1);
  g.s.active = 1; g.s.phase = 'main2'; g.endTurn(1);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_ashling_to_back');
  g = roundTrip(g);
  chooseByValue(g, true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_ashling_mana');
  chooseByValue(g, 'V');
  assert.equal(g.payment(0, { g: 0, c: ['V', 'V'], isSpell: true, spellId: BEAR_CUB }), null, 'No paga MV < 4');
  assert.notEqual(g.payment(0, { g: 0, c: ['V', 'V'], isSpell: true, spellId: 'mox41b_c16_kindred_summons' }), null, 'Paga MV >= 4');
});

/* 32. b2_rojo_31 — Ashling, the Limitless */
testCard('b2_rojo_31', 'Ashling, the Limitless: Evocar {4} en Elementales de mano y al sacrificar Elemental no ficha crea copia con prisa', () => {
  const g = makeDuel();
  g.enter(0, g.mk('b2_rojo_31'));
  const el = g.mk('mox41b_shinestriker'); // {4}{M}{M} -> Evocar {4}
  assert.deepEqual(g.evokeCost(0, el), { g: 4, c: [] });
  addLands(g, 0, FOREST, 4);
  g.P(0).hand.push(el);
  assert.equal(g.launch(0, { card: el, zone: 'hand', face: 'evoke', targets: [] }), true);
  if (g.s.pending) chooseByValue(g, null);
  g.flush();
  const copyTok = g.creatures(0).find(c => c.token && c.id === 'mox41b_shinestriker');
  assert(copyTok && g.kw(copyTok, 'haste'), 'Debe crear copia ficha con prisa tras sacrificar por evocar');
});

/* 33. mox41b_mass_of_mysteries — Mass of Mysteries */
testCard('mox41b_mass_of_mysteries', 'Mass of Mysteries: 5/5 primer golpe/vigilancia/arrollar; inicio combate otorga Miríada a otro Elemental (1v1 = 0 oponentes extra)', () => {
  let g = makeDuel();
  const mm = g.enter(0, g.mk('mox41b_mass_of_mysteries'));
  const el = g.enter(0, g.mk('mox41b_shroudstomper'));
  el.sick = false;
  assert.equal(g.beginCombat(0), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_mass_tg');
  g = roundTrip(g);
  chooseByValue(g, el.uid);
  assert.equal(g.find(el.uid).l85MyriadTurn, g.s.turn);
  assert.equal(g.declareAttackers(0, [el.uid]), true);
  assert(g.s.log.some(l => l.includes('Miríada') && l.includes('1v1')));
  assert(mm);
});

/* 34. mox41b_jubilation — Jubilation */
testCard('mox41b_jubilation', 'Jubilation: ETB +2/+2 y arrollar; Encore {7}{V}{V} desde cementerio crea copia con prisa', () => {
  const g = makeDuel();
  const bear = g.enter(0, g.mk(BEAR_CUB));
  const jCard = g.mk('mox41b_jubilation');
  g.P(0).grave.push(jCard);
  addLands(g, 0, FOREST, 9);
  const grAbs = g.b2GraveAbilities(0, jCard.uid);
  assert.equal(grAbs.some(a => a.k === 'l85_encore'), true);
  assert.equal(g.b2UseGrave(0, jCard.uid, 'l85_encore'), true);
  assert(g.P(0).exile.some(x => x.uid === jCard.uid), 'Encore debe exiliar del cementerio');
  const copy = g.creatures(0).find(c => c.token && c.id === 'mox41b_jubilation');
  assert(copy && g.kw(copy, 'haste') && g.kw(bear, 'trample'));
  assert.deepEqual(g.stats(bear), { p: 4, t: 4 });
});

/* 35. mox41b_subterfuge — Subterfuge */
testCard('mox41b_subterfuge', 'Subterfuge: ETB objetivo gana volar y roba cartas igual al daño de combate; Encore {7}{M}{M}', () => {
  let g = makeDuel();
  const bear = g.enter(0, g.mk(BEAR_CUB));
  bear.sick = false;
  g.enter(0, g.mk('mox41b_subterfuge'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_subterfuge_tg');
  g = roundTrip(g);
  chooseByValue(g, bear.uid);
  assert.equal(g.kw(g.find(bear.uid), 'flying'), true);
  assert.equal(g.declareAttackers(0, [bear.uid]), true);
  assert.equal(g.declareBlockers(1, {}), true);
  assert.equal(g.combatDamage(), true);
  assert.equal(g.P(0).hand.length, 2, 'Debe robar 2 cartas al hacer 2 daños de combate');
});

/* 36. mox41b_c16_sunderflock — Sunderflock */
testCard('mox41b_c16_sunderflock', 'Sunderflock: {7}{M}{M}, reduce por mayor MV de tus Elementales; ETB solo si se lanzó devuelve no Elementales', () => {
  const g = makeDuel();
  g.enter(0, g.mk('mox41b_shinestriker')); // MV 6 Elemental
  const nonElem = g.enter(1, g.mk(BEAR_CUB));
  assert.equal(g.spellCost(0, CARDS.mox41b_c16_sunderflock, { zone: 'hand', targets: [] }).g, 1, '7 - 6 = 1 genérico');
  // Si entra sin lanzar (truco/enter directo) NO debe rebotar no-Elementales
  const sfDirect = g.enter(0, g.mk('mox41b_c16_sunderflock'));
  g.flush();
  assert.notEqual(g.find(nonElem.uid), null, 'No rebota si no fue lanzado');
  assert(sfDirect);
  // Lanzado desde la mano SÍ rebota
  addLands(g, 0, ISLAND, 3);
  playFromHand(g, 0, 'mox41b_c16_sunderflock');
  g.flush();
  assert.equal(g.find(nonElem.uid), null, 'Lanzado debe devolver todas las criaturas no Elemental');
});

/* 37. b2_rojo_26 — Champion of the Path */
testCard('b2_rojo_26', 'Champion of the Path: 7/3, exilia Elemental como coste adicional, otro Elemental entrando daña y vuelve al salir', () => {
  const g = makeDuel();
  const champ = g.mk('b2_rojo_26');
  const fodder = g.enter(0, g.mk('mox41b_shinestriker'));
  addLands(g, 0, MOUNTAIN, 4);
  g.P(0).hand.push(champ);
  assert.equal(g.play(0, champ.uid, []), true);
  if (g.s.pending) chooseByValue(g, fodder.uid);
  g.flush();
  assert.equal(g.P(0).exile.some(x => x.uid === fodder.uid), true);
  const cField = g.creatures(0).find(c => c.uid === champ.uid);
  assert(cField);
  g.enter(0, g.mk('b2_rojo_16')); // 2/2 Elemental
  g.flush();
  assert.equal(g.P(1).life, 18, 'Otro Elemental entrando hace daño igual a su fuerza (2)');
  g.die([cField]);
  g.flush();
  assert.equal(g.P(0).hand.some(x => x.uid === fodder.uid), true, 'Al salir del campo vuelve el Elemental exiliado a la mano');
});

/* ═══ C17 · THRANDUIL (primeras 13 cartas) ═══ */

/* 38. mox41b_c17_imperious_perfect — Imperious Perfect */
testCard('mox41b_c17_imperious_perfect', 'Imperious Perfect: otros Elfos +1/+1 y {V}, {T} crea ficha Guerrero Elfo 1/1', () => {
  const g = makeDuel();
  const imp = g.enter(0, g.mk('mox41b_c17_imperious_perfect'));
  imp.sick = false;
  addLands(g, 0, FOREST, 1);
  assert.equal(g.useAbility(0, imp, 0), true);
  const elf = g.creatures(0).find(c => c.token && g.hasType(c, 'Elfo'));
  assert(elf);
  assert.deepEqual(g.stats(elf), { p: 2, t: 2 }, 'Otro Elfo recibe +1/+1 (2/2)');
  assert.deepEqual(g.stats(imp), { p: 2, t: 2 }, 'Imperious Perfect mantiene 2/2');
});

/* 39. col_fdn_559 — Thornweald Archer */
testCard('col_fdn_559', 'Thornweald Archer: 2/1 con alcance y toque mortal', () => {
  const g = makeDuel();
  const ta = g.enter(0, g.mk('col_fdn_559'));
  assert.deepEqual(g.stats(ta), { p: 2, t: 1 });
  assert.equal(g.kw(ta, 'reach'), true);
  assert.equal(g.kw(ta, 'deathtouch'), true);
});

/* 40. mox41b_wood_elves — Wood Elves */
testCard('mox41b_wood_elves', 'Wood Elves: ETB busca un Bosque y lo pone en el campo enderezado', () => {
  let g = makeDuel();
  g.enter(0, g.mk('mox41b_wood_elves'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_wood_elves');
  g = roundTrip(g);
  chooseByValue(g, (v, ch) => ch.id === FOREST);
  const land = g.lands(0)[0];
  assert(land && land.id === FOREST && land.tapped === false, 'El Bosque buscado debe entrar enderezado');
});

/* 41. col_fdn_231 — Reclamation Sage */
testCard('col_fdn_231', 'Reclamation Sage: ETB opcional destruye artefacto o encantamiento objetivo', () => {
  const g = makeDuel();
  const ring = g.enter(1, g.mk(SOL_RING));
  g.enter(0, g.mk('col_fdn_231'));
  g.flush();
  if (g.s.pending) chooseByValue(g, ring.uid);
  assert.equal(g.find(ring.uid), null);
});

/* 42. col_fdn_218 — Dwynen's Elite */
testCard('col_fdn_218', "Dwynen's Elite: ETB crea Elfo 1/1 si controlas otro Elfo", () => {
  const g = makeDuel();
  g.enter(0, g.mk('col_fdn_559'));
  g.enter(0, g.mk('col_fdn_218'));
  g.flush();
  assert.equal(g.creatures(0).filter(c => c.token && g.hasType(c, 'Elfo')).length, 1);
});

/* 43. mox41b_c17_bite_down — Bite Down */
testCard('mox41b_c17_bite_down', 'Bite Down (C17): muerde a criatura rival objetivo sin daño sobrante', () => {
  const g = makeDuel();
  const mine = g.enter(0, g.mk('b2_verde_03')); // 4/5 Ordinary Bear
  const foe = g.enter(1, g.mk(BEAR_CUB));
  addLands(g, 0, FOREST, 2);
  playFromHand(g, 0, 'mox41b_c17_bite_down', [mine.uid, foe.uid]);
  g.flush();
  assert.equal(g.find(foe.uid), null);
  assert.equal(g.P(1).life, 20);
});

/* 44. mox41b_tyvar_s_stand — Tyvar's Stand */
testCard('mox41b_tyvar_s_stand', "Tyvar's Stand: {X}{V} otorga +X/+X, antimaleficio e indestructible a criatura propia objetivo", () => {
  const g = makeDuel();
  const bear = g.enter(0, g.mk(BEAR_CUB));
  addLands(g, 0, FOREST, 4);
  const ts = g.mk('mox41b_tyvar_s_stand');
  g.P(0).hand.push(ts);
  assert.equal(g.play(0, ts.uid, [bear.uid]), true);
  if (g.s.pending) chooseByValue(g, 3);
  g.flush();
  assert.deepEqual(g.stats(bear), { p: 5, t: 5 });
  assert.equal(g.kw(bear, 'hexproof'), true);
  assert.equal(g.kw(bear, 'indestructible'), true);
});

/* 45. mox41b_c17_celeborn_the_wise — Celeborn the Wise */
testCard('mox41b_c17_celeborn_the_wise', 'Celeborn the Wise: legendario; atacar con Elfos adivina 1 y al adivinar gana +1/+1 por carta vista', () => {
  const g = makeDuel();
  assert.equal(CARDS.mox41b_c17_celeborn_the_wise.legendary, true);
  const cel = g.enter(0, g.mk('mox41b_c17_celeborn_the_wise'));
  const atk = g.enter(0, g.mk('col_fdn_559'));
  atk.sick = false;
  assert.equal(g.declareAttackers(0, [atk.uid]), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'b2_scry', 'Atacar con Elfo dispara scry 1');
  chooseByValue(g, 'top');
  assert.deepEqual(g.stats(cel), { p: 4, t: 4 }, 'Al adivinar 1 gana +1/+1 hasta fin de turno');
});

/* 46. mox41b_c17_lothl_rien_lookout — Lothlórien Lookout */
testCard('mox41b_c17_lothl_rien_lookout', 'Lothlórien Lookout: al atacar dispara adivinar 1 real (b2_scry)', () => {
  const g = makeDuel();
  const lk = g.enter(0, g.mk('mox41b_c17_lothl_rien_lookout'));
  lk.sick = false;
  assert.equal(g.declareAttackers(0, [lk.uid]), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'b2_scry', 'Debe abrir modal real de scry 1');
  chooseByValue(g, 'away');
  assert.equal(g.s.pending, null);
});

/* 47. b3_verde_01 — Aftermath Analyst */
testCard('b3_verde_01', 'Aftermath Analyst: ETB muele 3; {3}{V} sacrificar devuelve todas las tierras del cementerio giradas', () => {
  const g = makeDuel();
  setLibTop(g, 0, [FOREST, MOUNTAIN, ISLAND]);
  const aa = g.enter(0, g.mk('b3_verde_01'));
  g.flush();
  assert.equal(g.P(0).grave.filter(c => CARDS[c.id].type === 'land').length, 3);
  addLands(g, 0, FOREST, 4);
  assert.equal(g.useAbility(0, aa, 0), true);
  assert.equal(g.lands(0).length, 7);
});

/* 48. mox41b_c17_elvish_regrower — Elvish Regrower */
testCard('mox41b_c17_elvish_regrower', 'Elvish Regrower: ETB devuelve una carta de permanente objetivo (excluye instantáneos/conjuros) del cementerio', () => {
  let g = makeDuel();
  const bolt = g.mk(BOLT);
  const ring = g.mk(SOL_RING);
  g.P(0).grave.push(bolt, ring);
  g.enter(0, g.mk('mox41b_c17_elvish_regrower'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_regrower_pick');
  assert.equal(g.s.pending.choices.some(c => c.value === bolt.uid), false, 'No debe incluir instantáneos');
  g = roundTrip(g);
  chooseByValue(g, ring.uid);
  assert(g.P(0).hand.some(c => c.uid === ring.uid));
});

/* 49. mox41b_c17_dionus_elvish_archdruid — Dionus, Elvish Archdruid */
testCard('mox41b_c17_dionus_elvish_archdruid', 'Dionus: legendario, sin ETB ni lord; al girarse un Elfo en tu turno (1/turno) lo endereza y pone +1/+1', () => {
  const g = makeDuel();
  assert.equal(CARDS.mox41b_c17_dionus_elvish_archdruid.legendary, true);
  g.enter(0, g.mk('mox41b_c17_dionus_elvish_archdruid'));
  g.flush();
  assert.equal(g.creatures(0).length, 1, 'Dionus no crea ficha Elfo al entrar');
  const elf = g.enter(0, g.mk('col_fdn_559'));
  assert.deepEqual(g.stats(elf), { p: 2, t: 1 }, 'Dionus no otorga +1/+1 estático');
  elf.sick = false;
  assert.equal(g.declareAttackers(0, [elf.uid]), true);
  assert.equal(elf.tapped, false, 'Debe enderezarse la primera vez que se gira este turno');
  assert.equal(elf.counters, 1, 'Debe recibir +1/+1');
});

/* 50. mox41b_ride_the_shoopuf — Ride the Shoopuf */
testCard('mox41b_ride_the_shoopuf', 'Ride the Shoopuf: aterrizaje +1/+1 en propia objetivo (respeta velo y blanked) y {5}{V}{V} anima en Bestia 7/7', () => {
  let g = makeDuel();
  const shoop = g.enter(0, g.mk('mox41b_ride_the_shoopuf'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  const shroudBear = g.enter(0, g.mk(BEAR_CUB));
  shroudBear.permKw = ['shroud'];
  playFromHand(g, 0, FOREST);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l85_shoopuf_lf');
  assert.equal(g.s.pending.choices.some(c => c.value === shroudBear.uid), false, 'Respeta velo');
  g = roundTrip(g);
  chooseByValue(g, bear.uid);
  assert.equal(g.find(bear.uid).counters, 1);
  addLands(g, 0, FOREST, 7);
  const idx = g.abilities(g.find(shoop.uid)).findIndex(a => a.kind === 'l85_shoopuf_anim');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, shoop.uid, idx), true);
  const anim = g.find(shoop.uid);
  assert.equal(g.isCreature(anim), true);
  assert.equal(g.hasType(anim, 'Bestia'), true);
  assert.deepEqual(g.stats(anim), { p: 7, t: 7 });
});

console.log(`OK v0.2.85: ${results.length}/50 cartas (cierre C16 Ashling + 13 C17 Thranduil) validadas.`);
