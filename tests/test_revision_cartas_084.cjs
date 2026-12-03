const assert = require('node:assert/strict');
const loaderPath = process.env.MR_AUDIT_LOADER || './load.cjs';
const MR = require(loaderPath);
const { CARDS, Duel } = MR;

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.deepEqual(MR.validate(), [], 'El catálogo debe validar sin errores');
}

const FOREST = 'mtg_forest';
const MOUNTAIN = 'mtg_mountain';
const SWAMP = 'mtg_swamp';
const ISLAND = 'mtg_island';
const PLAINS = 'mtg_plains';
const BEAR_CUB = 'b2_verde_06'; // 2/2 Oso
const HUMAN_11 = 'bt_human';
const FOOD = 'bt_food';
const BOLT = 'mox41_c11_lightning_bolt'; // {F}, 3 daños a cualquier objetivo
const SOL_RING = 'c24_049'; // artefacto {1}
const ELVISH_MYSTIC = 'mox41b_elvish_mystic'; // 1/1 Elfo verde (para no-Humano)

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(FOREST)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(MOUNTAIN)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 84,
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

/* ═══ C15 · BEORN (37 cartas) ═══ */

/* 1. b2_verde_06 — Bear Cub */
testCard('b2_verde_06', 'Bear Cub: 2/2 Oso {1}{V} sin habilidades', () => {
  const g = makeDuel();
  addLands(g, 0, FOREST, 2);
  playFromHand(g, 0, 'b2_verde_06');
  const c = g.creatures(0)[0];
  assert(c && g.hasType(c, 'Oso'));
  assert.deepEqual(g.stats(c), { p: 2, t: 2 });
});

/* 2. mox41_c15_garruk_s_uprising — Garruk's Uprising */
testCard('mox41_c15_garruk_s_uprising', "Garruk's Uprising: arrollar + robar en ETB y al entrar fuerza 4+", () => {
  const g = makeDuel();
  const big = g.enter(0, g.mk('b2_verde_13')); // Goreclaw 4/3
  addLands(g, 0, FOREST, 3);
  playFromHand(g, 0, 'mox41_c15_garruk_s_uprising');
  g.flush();
  assert.equal(g.kw(big, 'trample'), true);
  assert.equal(g.P(0).hand.length, 1, 'Debe robar 1 carta al entrar con fuerza 4+');
  g.enter(0, g.mk('b2_verde_03')); // Ordinary Bear 4/5
  g.flush();
  assert.equal(g.P(0).hand.length, 2, 'Debe robar 1 carta al entrar otro 4+');
});

/* 3. b2_verde_01 — Mother Bear */
testCard('b2_verde_01', 'Mother Bear: {3}{V}{V}, exiliar del cementerio (conjuro) crea dos Osos 2/2', () => {
  const g = makeDuel();
  const mb = g.mk('b2_verde_01');
  g.P(0).grave.push(mb);
  addLands(g, 0, FOREST, 5);
  assert.equal(g.b2GraveAbilities(0, mb.uid).length, 1);
  assert.equal(g.b2UseGrave(0, mb.uid, 0), true);
  assert(g.P(0).exile.some(x => x.uid === mb.uid), 'Debe quedar exiliada');
  const bears = g.creatures(0).filter(c => c.id === 'b2t_bear');
  assert.equal(bears.length, 2);
  assert.deepEqual(g.stats(bears[0]), { p: 2, t: 2 });
});

/* 4. mox41_c15_ram_through — Ram Through */
testCard('mox41_c15_ram_through', 'Ram Through: daño igual a fuerza y sobrante al jugador si tiene arrollar', () => {
  const g = makeDuel();
  const mine = g.enter(0, g.mk('b2_verde_31')); // Beorn 6/6 trample
  const foe = g.enter(1, g.mk(BEAR_CUB)); // 2/2
  addLands(g, 0, FOREST, 2);
  playFromHand(g, 0, 'mox41_c15_ram_through', [mine.uid, foe.uid]);
  g.flush();
  assert.equal(g.find(foe.uid), null);
  assert.equal(g.P(1).life, 16, 'El sobrante de 4 con arrollar debe dañar al oponente');
});

/* 5. b2_verde_13 — Goreclaw, Terror of Qal Sisma */
testCard('b2_verde_13', 'Goreclaw: reduce {2} a criaturas fuerza 4+ y da +1/+1 y arrollar al atacar', () => {
  const g = makeDuel();
  const gore = g.enter(0, g.mk('b2_verde_13'));
  gore.sick = false;
  const ord = g.mk('b2_verde_03'); // {3}{V} 4/5 -> debe costar {1}{V}
  assert.equal(g.spellCost(0, CARDS[ord.id], { zone: 'hand', targets: [] }).g, 1);
  addLands(g, 0, FOREST, 2);
  g.P(0).hand.push(ord);
  assert.equal(g.play(0, ord.uid, []), true);
  const entered = g.creatures(0).find(c => c.id === 'b2_verde_03');
  assert.equal(g.declareAttackers(0, [gore.uid]), true);
  assert.deepEqual(g.stats(entered), { p: 5, t: 6 });
  assert.equal(g.kw(entered, 'trample'), true);
});

/* 6. b1_j25_728 — Tireless Provisioner */
testCard('b1_j25_728', 'Tireless Provisioner: landfall crea Comida o Tesoro a elección', () => {
  const g = makeDuel();
  g.enter(0, g.mk('b1_j25_728'));
  const f = g.mk(FOREST);
  g.P(0).hand.push(f);
  assert.equal(g.play(0, f.uid, []), true);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'b1_provisioner');
  chooseByValue(g, FOOD);
  assert.equal(g.P(0).field.filter(c => c.id === 'bt_food').length, 1);
});

/* 7. b2_verde_12 — Wilson, Refined Grizzly */
testCard('b2_verde_12', 'Wilson: incontrarrestable, alcance, vigilancia, arrollar, rebatir 2', () => {
  const g = makeDuel();
  const wilson = g.enter(0, g.mk('b2_verde_12'));
  assert.equal(g.kw(wilson, 'reach'), true);
  assert.equal(g.kw(wilson, 'vigilance'), true);
  assert.equal(g.kw(wilson, 'trample'), true);
  assert.equal(g.wardFor(1, wilson.uid).mana, 2);
  const cs = g.mk('mox41_c15_night_of_the_sweets_revenge'); // solo comprobar estática
  assert.equal(CARDS.b2_verde_12.b2.static.uncounterable, true);
  assert(cs);
});

/* 8. mox41_c15_bite_down — Bite Down */
testCard('mox41_c15_bite_down', 'Bite Down: muerde a cualquier criatura rival (sin dañar al rival)', () => {
  const g = makeDuel();
  const mine = g.enter(0, g.mk('b2_verde_31')); // 6/6 trample
  const foe = g.enter(1, g.mk(BEAR_CUB)); // 2/2
  addLands(g, 0, FOREST, 2);
  playFromHand(g, 0, 'mox41_c15_bite_down', [mine.uid, foe.uid]);
  g.flush();
  assert.equal(g.find(foe.uid), null);
  assert.equal(g.P(1).life, 20, 'Bite Down no hace daño sobrante al jugador');
});

/* 9. mox41_c15_night_of_the_sweets_revenge — Night of the Sweets' Revenge */
testCard('mox41_c15_night_of_the_sweets_revenge', "Night of the Sweets' Revenge: ETB Comida, Comidas dan {V}, sacrificar {5}{V}{V} para +X/+X", () => {
  const g = makeDuel();
  const night = g.enter(0, g.mk('mox41_c15_night_of_the_sweets_revenge'));
  g.flush();
  const bear = g.enter(0, g.mk(BEAR_CUB));
  // No debe dar +1/+1 estático
  assert.deepEqual(g.stats(bear), { p: 2, t: 2 }, 'No debe dar +1/+1 estático pasivo');
  const food = g.P(0).field.find(c => c.id === FOOD);
  assert(food, 'Al entrar crea 1 ficha de Comida');
  const srcs = g.manaSources(0, { g: 0, c: ['V'] });
  const foodSrc = srcs.find(s => s.uid === food.uid);
  assert(foodSrc && foodSrc.colors.includes('V'), 'La Comida debe poder girar para {V}');
  // Segunda Comida para X=2, activar {5}{V}{V}
  g.createTokens(0, FOOD, 1);
  addLands(g, 0, FOREST, 7);
  const idx = g.abilities(night).findIndex(a => a.kind === 'l84_sweets_pump');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, night.uid, idx), true);
  assert.equal(g.find(night.uid), null, 'Debe sacrificarse como coste');
  assert.deepEqual(g.stats(bear), { p: 4, t: 4 }, 'Tus criaturas reciben +2/+2 (X = 2 Comidas)');
});

/* 10. mox41_c15_welcome_to_sweettooth — Welcome to Sweettooth */
testCard('mox41_c15_welcome_to_sweettooth', 'Welcome to Sweettooth: Saga I Humano 1/1, II Comida, III 1+Comidas contadores y sacrificio', () => {
  let g = makeDuel();
  const saga = g.enter(0, g.mk('mox41_c15_welcome_to_sweettooth'));
  g.flush();
  assert(CARDS.mox41_c15_welcome_to_sweettooth.types.includes('Saga'), 'Debe ser subtipo Saga');
  const human = g.creatures(0).find(c => c.id === HUMAN_11);
  assert(human, 'Capítulo I debe crear Humano 1/1');
  // Capítulo II en turno siguiente
  g.avSagaChapter(saga);
  g.flush();
  assert.equal(g.P(0).field.filter(c => c.id === FOOD).length, 1, 'Capítulo II debe crear Comida');
  // Segunda Comida y Capítulo III
  g.createTokens(0, FOOD, 1);
  g.avSagaChapter(saga);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_sweettooth_ch3');
  g = roundTrip(g);
  chooseByValue(g, human.uid);
  assert.equal(g.find(human.uid).counters, 3, 'Debe poner 1 + 2 = 3 contadores +1/+1');
  assert.equal(g.find(saga.uid), null, 'La Saga se sacrifica al resolver el capítulo III');
});

/* 11. mox41_honored_dreyleader — Honored Dreyleader */
testCard('mox41_honored_dreyleader', 'Honored Dreyleader: +1 solo una vez si es Ardilla y Comida; respeta blanked', () => {
  const g = makeDuel();
  g.createTokens(0, FOOD, 1);
  const changeling = g.createTokens(0, 'mox41_tok_shapeshifter', 1)[0];
  const drey = g.enter(0, g.mk('mox41_honored_dreyleader'));
  g.flush();
  assert.equal(drey.counters, 2, 'ETB: +2 contadores por 1 Comida y 1 Cambiaformas (Ardilla)');
  // Entra un token Ardilla+Comida (Changeling ya es Ardilla)
  g.createTokens(0, 'mox41_tok_shapeshifter', 1);
  g.flush();
  assert.equal(drey.counters, 3, 'Debe ganar exactamente +1 por otra Ardilla');
  // Si está blanked no dispara
  drey.b2blankTurn = g.s.turn;
  g.createTokens(0, FOOD, 1);
  g.flush();
  assert.equal(drey.counters, 3, 'No debe disparar estando blanked');
  assert(changeling);
});

/* 12. mox41_quina_qu_gourmet — Quina, Qu Gourmet */
testCard('mox41_quina_qu_gourmet', 'Quina: reemplaza incluso al crear Ranas; {2} sacrificar Rana como coste; respeta blanked', () => {
  let g = makeDuel();
  const quina = g.enter(0, g.mk('mox41_quina_qu_gourmet'));
  // Crear una ficha de Rana debe disparar el reemplazo y crear OTRA Rana más
  g.createTokens(0, 'mox41_tok_frog11', 1);
  const frogs = g.creatures(0).filter(c => g.hasType(c, 'Rana'));
  assert.equal(frogs.length, 2, 'Debe crear 1 + 1 = 2 Ranas (también cuando se crea una Rana)');
  // Activar {2}, sacrificar Rana -> elige Rana, se sacrifica como coste y luego contador
  addLands(g, 0, FOREST, 2);
  const idx = g.abilities(quina).findIndex(a => a.kind === 'l84_quina_sac');
  assert.equal(g.useAbility(0, quina.uid, idx), true);
  g = roundTrip(g);
  chooseByValue(g, frogs[0].uid);
  assert.equal(g.find(frogs[0].uid), null, 'La Rana elegida debe sacrificarse como coste');
  assert.equal(g.find(quina.uid).counters, 1, 'Quina recibe 1 contador +1/+1');
  // Blanked no reemplaza
  g.find(quina.uid).b2blankTurn = g.s.turn;
  g.createTokens(0, FOOD, 1);
  assert.equal(g.creatures(0).filter(c => g.hasType(c, 'Rana')).length, 1, 'No añade Rana si Quina está blanked');
});

/* 13. mox41_unlucky_cabbage_merchant — Unlucky Cabbage Merchant */
testCard('mox41_unlucky_cabbage_merchant', 'Unlucky Cabbage Merchant: solo al sacrificar (no destruir), opcional, baraja después', () => {
  let g = makeDuel();
  const ucm = g.enter(0, g.mk('mox41_unlucky_cabbage_merchant'));
  const food1 = g.createTokens(0, FOOD, 1)[0];
  // Destruir Comida (no sacrificar) NO dispara
  g.die([food1]);
  g.flush();
  assert.equal(g.s.pending, null, 'Destruir una Comida no debe disparar Unlucky Cabbage Merchant');
  // Sacrificar Comida SÍ dispara (modal opcional)
  const food2 = g.createTokens(0, FOOD, 1)[0];
  setLibTop(g, 0, [MOUNTAIN]);
  g.sacrifice([food2]);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_unlucky_opt');
  g = roundTrip(g);
  chooseByValue(g, true);
  // Si hay más de un tipo básico (Bosque + Montaña), pide elegir básica
  if (g.s.pending && g.s.pending.action.kind === 'l84_unlucky_land') {
    const mt = g.P(0).lib.find(c => c.id === MOUNTAIN);
    chooseByValue(g, mt.uid);
  }
  assert.equal(g.find(ucm.uid), null, 'Debe salir del campo hacia su biblioteca');
  assert(g.P(0).lib.some(c => c.uid === ucm.uid), 'Debe estar en la biblioteca del propietario');
  assert(g.lands(0).some(l => l.id === MOUNTAIN && l.tapped), 'La tierra básica buscada entra girada');
});

/* 14. b2_verde_14 — Bosco, Just a Bear */
testCard('b2_verde_14', 'Bosco: ETB Comida por legendaria propia y habilidad {2}{V} sacrificar Comida -> +2+1/+1 y arrollar', () => {
  const g = makeDuel();
  g.enter(0, g.mk('b2_verde_13')); // legendaria
  const bosco = g.enter(0, g.mk('b2_verde_14'));
  g.flush();
  const foods = g.P(0).field.filter(c => c.id === FOOD);
  assert.equal(foods.length, 2, 'ETB con 2 legendarias (Goreclaw + Bosco) crea 2 Comidas');
  addLands(g, 0, FOREST, 3);
  const idx = g.abilities(bosco).findIndex(a => !a.tap && a.sac);
  assert.equal(g.useAbility(0, bosco, idx), true);
  if (g.s.pending && g.s.pending.action.kind === 'b2_ability_sac') chooseByValue(g, foods[0].uid);
  assert.equal(bosco.counters, 2);
  assert.equal(g.kw(bosco, 'trample'), true);
});

/* 15. mox41_studious_first_year — Studious First-Year // Rampant Growth */
testCard('mox41_studious_first_year', 'Studious First-Year: entra preparado y lanza copia de Rampant Growth por {1}{V}', () => {
  const g = makeDuel();
  const sfy = g.enter(0, g.mk('mox41_studious_first_year'));
  assert.equal(sfy.prepared, true);
  addLands(g, 0, FOREST, 2);
  const idx = g.abilities(sfy).findIndex(a => a.kind === 'prepared');
  assert(idx >= 0);
  const beforeLands = g.lands(0).length;
  assert.equal(g.useAbility(0, sfy, idx), true);
  if (g.s.pending) chooseByValue(g, FOREST);
  g.flush();
  assert.equal(sfy.prepared, false);
  assert.equal(g.lands(0).length, beforeLands + 1, 'Rampant Growth debe buscar 1 tierra básica girada');
});

/* 16. col_hob_120 — Beorn's Hospitality */
testCard('col_hob_120', "Beorn's Hospitality: landfall contador +1/+1 y {5}{V}{V} anima en Oso X/X", () => {
  const g = makeDuel();
  addLands(g, 0, FOREST, 7);
  const bh = g.enter(0, g.mk('col_hob_120'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  const extra = g.mk(FOREST);
  g.P(0).hand.push(extra);
  assert.equal(g.play(0, extra.uid, []), true);
  g.flush();
  if (g.s.pending) chooseByValue(g, bear.uid);
  assert.equal(bear.counters, 1);
  // Animar en Oso (8 tierras)
  g.P(0).manaPool = { V: 7 };
  const idx = g.abilities(bh).findIndex(a => a.kind === 'animate');
  assert.equal(g.useAbility(0, bh, idx), true);
  assert.equal(g.isCreature(bh), true);
  assert.equal(g.hasType(bh, 'Oso'), true);
  assert.deepEqual(g.stats(bh), { p: 8, t: 8 });
});

/* 17. b2_verde_02 — Little Bear */
testCard('b2_verde_02', 'Little Bear: destello; ETB endereza otra criatura propia y si es Oso pone +1/+1', () => {
  const g = makeDuel();
  const bear = g.enter(0, g.mk(BEAR_CUB));
  bear.tapped = true;
  const lb = g.enter(0, g.mk('b2_verde_02'));
  assert.equal(g.kw(lb, 'flash'), true);
  g.flush();
  if (g.s.pending) chooseByValue(g, bear.uid);
  assert.equal(bear.tapped, false);
  assert.equal(bear.counters, 1);
});

/* 18. b2_verde_03 — Ordinary Bear */
testCard('b2_verde_03', 'Ordinary Bear: 4/5 Oso {3}{V} sin habilidades', () => {
  const g = makeDuel();
  addLands(g, 0, FOREST, 4);
  playFromHand(g, 0, 'b2_verde_03');
  const c = g.creatures(0)[0];
  assert(c && g.hasType(c, 'Oso'));
  assert.deepEqual(g.stats(c), { p: 4, t: 5 });
});

/* 19. mox41_c15_beorn_reluctant_host — Beorn, Reluctant Host // Till and Tend */
testCard('mox41_c15_beorn_reluctant_host', 'Beorn // Till and Tend: Aventura da tierra adicional y se puede lanzar Beorn desde el exilio', () => {
  const g = makeDuel();
  const adv = g.mk('mox41_c15_beorn_reluctant_host');
  addLands(g, 0, FOREST, 2);
  g.P(0).hand.push(adv);
  assert.equal(g.launch(0, { card: adv, zone: 'hand', face: 'adventure', targets: [] }), true);
  g.flush();
  assert(g.P(0).exile.some(x => x.uid === adv.uid && x.onAdventure), 'Debe ir al exilio lista para lanzar a Beorn');
  const f1 = g.mk(FOREST), f2 = g.mk(FOREST);
  g.P(0).hand.push(f1, f2);
  assert.equal(g.play(0, f1.uid, []), true);
  assert.equal(g.play(0, f2.uid, []), true, 'Till and Tend permite jugar una tierra adicional');
  addLands(g, 0, FOREST, 5);
  assert.equal(g.canExternal(0, adv.uid, 'exile'), true);
  assert.equal(g.castExternal(0, adv.uid, 'exile'), true);
  g.flush();
  assert.equal(g.creatures(0).some(c => c.id === 'mox41_c15_beorn_reluctant_host'), true);
});

/* 20. mox41_c15_return_of_the_wildspeaker — Return of the Wildspeaker */
testCard('mox41_c15_return_of_the_wildspeaker', 'Return of the Wildspeaker: modal entre robar fuerza >5 de no Humano o +3/+3 a no Humanos', () => {
  const g = makeDuel();
  g.enter(0, g.mk('mox41_gigantic_big_bear')); // 10/7 Oso (no Humano)
  const human = g.enter(0, g.mk(HUMAN_11));
  addLands(g, 0, FOREST, 5);
  const c = g.mk('mox41_c15_return_of_the_wildspeaker');
  g.P(0).hand.push(c);
  assert.equal(g.play(0, c.uid, []), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'col_cast_mode', 'Debe abrir modal de 2 modos');
  chooseByValue(g, 0);
  g.flush();
  assert.equal(g.P(0).hand.length, 10, 'Debe robar 10 cartas (sin tope de 5)');
  // Modo 2: +3/+3 solo a no Humanos
  addLands(g, 0, FOREST, 5);
  const c2 = g.mk('mox41_c15_return_of_the_wildspeaker');
  g.P(0).hand.push(c2);
  assert.equal(g.play(0, c2.uid, []), true);
  chooseByValue(g, 1);
  g.flush();
  assert.deepEqual(g.stats(human), { p: 1, t: 1 }, 'No debe dopar al Humano');
});

/* 21. mox41_birds_of_paradise — Birds of Paradise */
testCard('mox41_birds_of_paradise', 'Birds of Paradise: 0/1 con vuela y maná de cualquier color', () => {
  const g = makeDuel();
  const bop = g.enter(0, g.mk('mox41_birds_of_paradise'));
  bop.sick = false;
  assert.equal(g.kw(bop, 'flying'), true);
  assert.deepEqual(g.stats(bop), { p: 0, t: 1 });
  const src = g.manaSources(0, { g: 0, c: ['M'] }).find(s => String(s.uid).includes(String(bop.uid)));
  assert(src && src.colors === 'SMNFV');
});

/* 22. mox41_c15_craterhoof_behemoth — Craterhoof Behemoth */
testCard('mox41_c15_craterhoof_behemoth', 'Craterhoof Behemoth: prisa y ETB +X/+X y arrollar real (kw array)', () => {
  const g = makeDuel();
  const bear = g.enter(0, g.mk(BEAR_CUB));
  const crate = g.enter(0, g.mk('mox41_c15_craterhoof_behemoth'));
  g.flush();
  assert.equal(g.kw(crate, 'haste'), true);
  assert.equal(g.kw(bear, 'trample'), true, 'Bear Cub debe ganar arrollar real');
  assert.deepEqual(g.stats(bear), { p: 4, t: 4 });
  assert.deepEqual(g.stats(crate), { p: 7, t: 7 });
});

/* 23. b2_verde_23 — Ayula, Queen Among Bears */
testCard('b2_verde_23', 'Ayula: modo 1 puede elegir cualquier Oso (incluso rival), modo 2 hace luchar', () => {
  const g = makeDuel();
  g.enter(0, g.mk('b2_verde_23'));
  const oppBear = g.enter(1, g.mk(BEAR_CUB));
  g.enter(0, g.mk(BEAR_CUB));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'b2_choose');
  chooseByValue(g, 0);
  const canPickOppBear = g.s.pending.choices.some(c => c.value === oppBear.uid);
  assert.equal(canPickOppBear, true, 'Modo 1 debe permitir elegir Oso rival objetivo');
  chooseByValue(g, oppBear.uid);
  assert.equal(oppBear.counters, 2);
});

/* 24. mox41_jaheira_friend_of_the_forest — Jaheira, Friend of the Forest */
testCard('mox41_jaheira_friend_of_the_forest', 'Jaheira: tus fichas tienen {T}: {V}; respeta blanked', () => {
  const g = makeDuel();
  const jah = g.enter(0, g.mk('mox41_jaheira_friend_of_the_forest'));
  const food = g.createTokens(0, FOOD, 1)[0];
  assert(g.manaSources(0, { g: 0, c: ['V'] }).some(s => s.uid === food.uid && s.colors.includes('V')));
  jah.b2blankTurn = g.s.turn;
  assert.equal(g.manaSources(0, { g: 0, c: ['V'] }).some(s => s.uid === food.uid), false, 'Sin Jaheira activa la Comida no da {V}');
});

/* 25. mox41_c15_owlbear_cub — Owlbear Cub */
testCard('mox41_c15_owlbear_cub', "Owlbear Cub: Mama's Coming solo con 8+ tierras defensoras, mira top 8 y pone criatura girada y atacando", () => {
  let g = makeDuel();
  const cub = g.enter(0, g.mk('mox41_c15_owlbear_cub'));
  cub.sick = false;
  addLands(g, 1, MOUNTAIN, 7);
  setLibTop(g, 0, [FOREST, BEAR_CUB, FOREST, FOREST, FOREST, FOREST, FOREST, FOREST]);
  assert.equal(g.declareAttackers(0, [cub.uid]), true);
  assert.equal(g.s.pending, null, 'Con 7 tierras defensoras NO debe disparar');
  // Pasar al turno 3 con 8 tierras defensoras
  g.declareBlockers(1, {});
  g.combatDamage();
  g.endTurn(0);
  g.endTurn(1);
  cub.tapped = false;
  addLands(g, 1, MOUNTAIN, 1); // total 8
  setLibTop(g, 0, [FOREST, 'b2_verde_03', FOREST, FOREST, FOREST, FOREST, FOREST, FOREST]);
  assert.equal(g.declareAttackers(0, [cub.uid]), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_owlbear_cub');
  g = roundTrip(g);
  const ord = g.s.pending.action.cards.find(x => x.id === 'b2_verde_03');
  chooseByValue(g, ord.uid);
  const putCr = g.creatures(0).find(c => c.uid === ord.uid);
  assert(putCr && putCr.tapped, 'Debe entrar girada');
  assert(g.s.attackers.includes(putCr.uid), 'Debe entrar atacando al defensor');
});

/* 26. mox41_c15_delighted_halfling — Delighted Halfling */
testCard('mox41_c15_delighted_halfling', 'Delighted Halfling: da maná de color solo para legendarios y los vuelve incontrarrestables', () => {
  const g = makeDuel();
  const half = g.enter(0, g.mk('mox41_c15_delighted_halfling'));
  half.sick = false;
  const nonLeg = g.manaSources(0, { g: 0, c: ['V'], isSpell: true, spellId: BEAR_CUB }).find(s => s.uid === half.uid);
  assert.equal(nonLeg.colors, 'C', 'Para no legendarios solo da {C}');
  const leg = g.manaSources(0, { g: 0, c: ['V'], isSpell: true, spellId: 'b2_verde_23' }).find(s => String(s.uid).includes(String(half.uid)));
  assert(leg && leg.colors === 'SMNFV');
});

/* 27. mox41_spider_ham_peter_porker — Spider-Ham, Peter Porker */
testCard('mox41_spider_ham_peter_porker', 'Spider-Ham: +1/+1 a animales propios (18 tipos) y respeta blanked', () => {
  const g = makeDuel();
  const sh = g.enter(0, g.mk('mox41_spider_ham_peter_porker'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  const frog = g.createTokens(0, 'mox41_tok_frog11', 1)[0];
  assert.deepEqual(g.stats(bear), { p: 3, t: 3 });
  assert.deepEqual(g.stats(frog), { p: 2, t: 2 });
  sh.b2blankTurn = g.s.turn;
  assert.deepEqual(g.stats(bear), { p: 2, t: 2 }, 'Sin efecto estando blanked');
});

/* 28. mox41_the_cabbage_merchant — The Cabbage Merchant */
testCard('mox41_the_cabbage_merchant', 'The Cabbage Merchant: Comida en no-criatura rival, daño de combate sacrifica 1 Comida, girar 2 Comidas da cualquier color', () => {
  let g = makeDuel();
  const cm = g.enter(0, g.mk('mox41_the_cabbage_merchant'));
  g.s.active = 1;
  addLands(g, 1, MOUNTAIN, 2);
  playFromHand(g, 1, SOL_RING);
  if (g.s.pending && g.s.pending.action.kind === 'col_counter_response') chooseByValue(g, null);
  g.flush();
  assert.equal(g.P(0).field.filter(c => c.id === FOOD).length, 1, 'Hechizo no-criatura rival crea Comida');
  // Segundo hechizo no-criatura para tener 2 Comidas y probar maná de cualquier color
  addLands(g, 1, MOUNTAIN, 2);
  playFromHand(g, 1, SOL_RING);
  if (g.s.pending && g.s.pending.action.kind === 'col_counter_response') chooseByValue(g, null);
  g.flush();
  g.s.active = 0;
  g.s.phase = 'main1';
  const idx = g.abilities(cm).findIndex(a => a.kind === 'l84_cabbage_mana');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, cm.uid, idx), true);
  g = roundTrip(g);
  chooseByValue(g, 'M');
  assert.equal(g.P(0).manaPool.M, 1, 'Debe poder agregar {M} (cualquier color, no solo {V})');
  // Daño de combate al controlador de Cabbage Merchant -> sacrifica 1 Comida
  g.s.active = 1;
  g.s.phase = 'main1';
  const atk = g.enter(1, g.mk(BEAR_CUB));
  atk.sick = false;
  assert.equal(g.declareAttackers(1, [atk.uid]), true);
  assert.equal(g.declareBlockers(0, {}), true);
  assert.equal(g.combatDamage(), true);
  g.flush();
  if (g.s.pending && g.s.pending.action.kind === 'l84_cabbage_sac') {
    chooseByValue(g, g.P(0).field.find(c => c.id === FOOD).uid);
  }
  assert.equal(g.P(0).field.filter(c => c.id === FOOD).length, 1, 'Debe sacrificar exactamente 1 Comida por daño de combate');
});

/* 29. mox41_michelangelo_the_heart — Michelangelo, the Heart */
testCard('mox41_michelangelo_the_heart', 'Michelangelo: dispara al principio de la 2.ª fase principal si atacaste y sobrevivió', () => {
  let g = makeDuel();
  const mike = g.enter(0, g.mk('mox41_michelangelo_the_heart'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  bear.sick = false;
  assert.equal(g.declareAttackers(0, [bear.uid]), true);
  assert.equal(g.s.pending, null, 'No debe disparar al declarar atacantes');
  assert.equal(g.declareBlockers(1, {}), true);
  assert.equal(g.combatDamage(), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_michelangelo_tg', 'Debe disparar al comenzar la 2.ª fase principal');
  g = roundTrip(g);
  chooseByValue(g, mike.uid);
  assert.equal(g.find(mike.uid).counters, 1);
  assert.equal(g.P(0).field.filter(c => c.id === FOOD).length, 1);
});

/* 30. mox41_c15_the_earth_king — The Earth King */
testCard('mox41_c15_the_earth_king', 'The Earth King: legendario; busca hasta X tierras básicas por atacantes fuerza 4+ y respeta blanked', () => {
  let g = makeDuel();
  assert.equal(CARDS.mox41_c15_the_earth_king.legendary, true, 'Debe ser legendario');
  g.enter(0, g.mk('mox41_c15_the_earth_king'));
  g.flush();
  const bear44 = g.creatures(0).find(c => c.id === 'c35t_bear44');
  assert(bear44, 'ETB debe crear Oso 4/4');
  const b2 = g.enter(0, g.mk('b2_verde_03')); // 4/5
  bear44.sick = false;
  b2.sick = false;
  const startLands = g.lands(0).length;
  assert.equal(g.declareAttackers(0, [bear44.uid, b2.uid]), true);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_earth_king');
  g = roundTrip(g);
  chooseByValue(g, (v, ch) => ch.id === FOREST);
  chooseByValue(g, (v, ch) => ch.id === FOREST);
  assert.equal(g.lands(0).length, startLands + 2, 'Debe buscar 2 tierras básicas por 2 atacantes fuerza 4+');
});

/* 31. mox41_springleaf_parade — Springleaf Parade */
testCard('mox41_springleaf_parade', 'Springleaf Parade: fichas Cambiaformas con changeling y maná de cualquier color respetando blanked', () => {
  const g = makeDuel();
  const sp = g.enter(0, g.mk('mox41_springleaf_parade'));
  const tok = g.createTokens(0, 'mox41_tok_shapeshifter', 1)[0];
  tok.sick = false;
  assert.equal(g.hasType(tok, 'Trasgo'), true, 'La ficha Shapeshifter debe tener changeling');
  assert.equal(g.hasType(tok, 'Elfo'), true, 'La ficha Shapeshifter debe tener todos los tipos de criatura');
  assert.equal(g.manaSources(0, { g: 0, c: ['M'] }).some(s => s.uid === tok.uid && s.colors === 'SMNFV'), true);
  sp.b2blankTurn = g.s.turn;
  assert.equal(g.manaSources(0, { g: 0, c: ['M'] }).some(s => s.uid === tok.uid), false, 'Sin efecto si Springleaf Parade está blanked');
});

/* 32. mox41b_mutagen_man_living_ooze — Mutagen Man, Living Ooze */
testCard('mox41b_mutagen_man_living_ooze', 'Mutagen Man: reduce {1} habilidades activadas de fichas artefacto respetando blanked', () => {
  const g = makeDuel();
  const mm = g.enter(0, g.mk('mox41b_mutagen_man_living_ooze'));
  const food = g.createTokens(0, FOOD, 1)[0];
  const ab = g.abilities(food).find(a => !a.tap || a.cost.g === 2);
  assert(ab);
  assert.equal(g.abilityCost(food, ab).g, 1, 'La habilidad {2} de Comida pasa a costar {1}');
  mm.b2blankTurn = g.s.turn;
  assert.equal(g.abilityCost(food, ab).g, 2, 'Sin descuento si Mutagen Man está blanked');
});

/* 33. mox41_ninja_pizza — Ninja Pizza */
testCard('mox41_ninja_pizza', 'Ninja Pizza: Comida al comienzo de main2; sacrificar Comida al usar su maná (no maná infinito)', () => {
  const g = makeDuel();
  const np = g.enter(0, g.mk('mox41_ninja_pizza'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  bear.sick = false;
  assert.equal(g.declareAttackers(0, [bear.uid]), true);
  assert.equal(g.declareBlockers(1, {}), true);
  assert.equal(g.combatDamage(), true);
  g.flush();
  assert.equal(g.s.phase, 'main2');
  const food = g.P(0).field.find(c => c.id === FOOD);
  assert(food, 'Debe crear 1 ficha de Comida al comienzo de main2');
  assert.equal(g.pay(0, { g: 0, c: ['M'] }), true, 'Comida con Ninja Pizza paga {M}');
  assert.equal(g.find(food.uid), null, 'La Comida DEBE sacrificarse al generar el maná');
  assert(np);
});

/* 34. mox41_vastlands_scavenger — Vastlands Scavenger // Bind to Life */
testCard('mox41_vastlands_scavenger', 'Vastlands Scavenger // Bind to Life: preparado, elige qué criatura molida poner en el campo', () => {
  let g = makeDuel();
  const vs = g.enter(0, g.mk('mox41_vastlands_scavenger'));
  assert.equal(vs.prepared, true);
  addLands(g, 0, FOREST, 5);
  setLibTop(g, 0, [ELVISH_MYSTIC, 'b2_verde_03', FOREST, FOREST, FOREST, FOREST, FOREST]);
  const idx = g.abilities(vs).findIndex(a => a.kind === 'prepared');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, vs, idx), true);
  g.flush();
  assert.equal(vs.prepared, false);
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_bind_to_life', 'Debe permitir elegir al jugador qué criatura molida poner en el campo');
  g = roundTrip(g);
  const mystic = g.P(0).grave.find(c => c.id === ELVISH_MYSTIC);
  chooseByValue(g, mystic.uid);
  assert(g.creatures(0).some(c => c.uid === mystic.uid), 'Debe poder elegir la criatura deseada al campo (no solo mayor MV)');
});

/* 35. mox41_heroic_feast — Heroic Feast */
testCard('mox41_heroic_feast', 'Heroic Feast: al ganar vidas permite elegir hasta N criaturas legales propias (respeta velo y blanked)', () => {
  let g = makeDuel();
  const hf = g.enter(0, g.mk('mox41_heroic_feast'));
  const bigBear = g.enter(0, g.mk('mox41_gigantic_big_bear')); // hexproof (legal para propias)
  const b1 = g.enter(0, g.mk(BEAR_CUB));
  b1.permKw = ['shroud']; // velo NO puede ser elegida como objetivo
  g.gain(0, 1);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_heroic_pick');
  assert.equal(g.s.pending.choices.some(c => c.value === b1.uid), false, 'Criatura con velo no es objetivo legal');
  g = roundTrip(g);
  chooseByValue(g, bigBear.uid);
  assert.equal(g.find(bigBear.uid).counters, 1);
  g.find(hf.uid).b2blankTurn = g.s.turn;
  g.gain(0, 1);
  g.flush();
  assert.equal(g.s.pending, null, 'No dispara estando blanked');
});

/* 36. b2_verde_31 — Beorn the Fierce */
testCard('b2_verde_31', 'Beorn the Fierce: otros Osos +2/+2; combate da contador arrollar + Oso y roba 2 si 3+ Osos', () => {
  const g = makeDuel();
  g.enter(0, g.mk('b2_verde_31'));
  const bear1 = g.enter(0, g.mk(BEAR_CUB));
  const mystic = g.enter(0, g.mk(ELVISH_MYSTIC));
  assert.deepEqual(g.stats(bear1), { p: 4, t: 4 });
  assert.equal(g.beginCombat(0), true);
  if (g.s.pending) chooseByValue(g, mystic.uid);
  g.flush();
  assert.equal(g.kw(mystic, 'trample'), true);
  assert.equal(g.hasType(mystic, 'Oso'), true);
  assert.equal(g.P(0).hand.length, 2, 'Con 3 Osos (Beorn + Bear Cub + Mystic Oso) roba 2 cartas');
});

/* 37. mox41_gigantic_big_bear — Gigantic Big Bear */
testCard('mox41_gigantic_big_bear', 'Gigantic Big Bear: 10/7 incontrarrestable, antimaleficio, prisa', () => {
  const g = makeDuel();
  const gbb = g.enter(0, g.mk('mox41_gigantic_big_bear'));
  assert.deepEqual(g.stats(gbb), { p: 10, t: 7 });
  assert.equal(g.kw(gbb, 'hexproof'), true);
  assert.equal(g.kw(gbb, 'haste'), true);
  assert.equal(CARDS.mox41_gigantic_big_bear.b2.static.uncounterable, true);
});

/* ═══ C16 · ASHLING (primeras 13 cartas) ═══ */

/* 38. mox41b_ashnod_s_altar — Ashnod's Altar */
testCard('mox41b_ashnod_s_altar', "Ashnod's Altar: sacrifica como coste incluso criaturas con velo; +CC; respeta blanked", () => {
  let g = makeDuel();
  const altar = g.enter(0, g.mk('mox41b_ashnod_s_altar'));
  const sh = g.enter(0, g.mk(BEAR_CUB));
  sh.permKw = ['shroud'];
  const idx = g.abilities(altar).findIndex(a => a.kind === 'l84_ashnod_sac');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, altar.uid, idx), true);
  g = roundTrip(g);
  chooseByValue(g, sh.uid);
  assert.equal(g.find(sh.uid), null, 'Debe sacrificar incluso criaturas con velo (coste sin objetivo)');
  assert.equal(g.P(0).manaPool.C, 2);
  const b2 = g.enter(0, g.mk(BEAR_CUB));
  const altarNow = g.find(altar.uid);
  altarNow.b2blankTurn = g.s.turn;
  assert.equal(g.abilityOK(altarNow, g.abilities(altarNow)[idx], idx), false, 'No se puede activar si está blanked');
  assert(b2);
});

/* 39. b2_rojo_05 — Generator Servant */
testCard('b2_rojo_05', 'Generator Servant: girar y sacrificar agrega {C}{C} y da prisa a criatura pagada', () => {
  const g = makeDuel();
  const gen = g.enter(0, g.mk('b2_rojo_05'));
  gen.sick = false;
  const bear = g.mk(BEAR_CUB); // {1}{V}
  addLands(g, 0, FOREST, 1);
  g.P(0).hand.push(bear);
  assert.equal(g.play(0, bear.uid, []), true);
  g.flush();
  assert.equal(g.find(gen.uid), null, 'Generator Servant debe sacrificarse al pagar');
  const entered = g.creatures(0).find(c => c.uid === bear.uid);
  assert.equal(g.kw(entered, 'haste'), true, 'La criatura pagada debe ganar prisa');
});

/* 40. mox41b_c16_shriekmaw — Shriekmaw */
testCard('mox41b_c16_shriekmaw', 'Shriekmaw: Inspirar temor (Fear), Evocar {1}{N} y destruye no-artefacto no-negro respetando indestructible', () => {
  let g = makeDuel();
  const sm = g.enter(0, g.mk('mox41b_c16_shriekmaw'));
  const greenBlocker = g.enter(1, g.mk(BEAR_CUB));
  assert.equal(g.kw(sm, 'fear'), true, 'Debe tener Fear');
  assert.equal(g.kw(sm, 'menace'), false, 'No debe tener Menace');
  assert.equal(g.canBlock(greenBlocker, sm), false, 'Criatura verde no artefacto no puede bloquear Fear');
  const blackBlocker = g.enter(1, g.mk('mox41b_c16_shriekmaw'));
  assert.equal(g.canBlock(blackBlocker, sm), true, 'Criatura negra puede bloquear Fear');
  // Probar Evocar {1}{N} sobre criatura verde no artefacto
  const smCard = g.mk('mox41b_c16_shriekmaw');
  assert.deepEqual(g.evokeCost(0, smCard), { g: 1, c: ['N'] }, 'Evoke debe costar {1}{N}');
  addLands(g, 0, SWAMP, 2);
  g.P(0).hand.push(smCard);
  assert.equal(g.launch(0, { card: smCard, zone: 'hand', face: 'evoke', targets: [] }), true);
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_shriekmaw_tg');
  assert.equal(g.s.pending.choices.some(c => c.value === blackBlocker.uid), false, 'No puede hacer objetivo a criatura negra');
  assert.equal(g.s.pending.choices.some(c => c.value === greenBlocker.uid), true);
  g = roundTrip(g);
  chooseByValue(g, greenBlocker.uid);
  assert.equal(g.find(greenBlocker.uid), null, 'Debe destruir criatura objetivo no-artefacto no-negra');
  assert.equal(g.find(smCard.uid), null, 'Al evocar debe sacrificarse');
});

/* 41. mox41b_leafkin_avenger — Leafkin Avenger */
testCard('mox41b_leafkin_avenger', 'Leafkin Avenger: da X manás {V} reales por criaturas fuerza 4+ y {7}{F} daña jugador objetivo', () => {
  let g = makeDuel();
  const av = g.enter(0, g.mk('mox41b_leafkin_avenger')); // 4/3
  av.sick = false;
  g.enter(0, g.mk('b2_verde_03')); // 4/5 -> 2 criaturas 4+
  // Pagar {1}{V} + flotar o {V}{V} con solo Leafkin Avenger!
  assert.equal(g.pay(0, { g: 0, c: ['V', 'V'] }), true, 'Debe aportar 2 manás {V} reales');
  assert.equal(av.tapped, true);
  // Habilidad de daño {7}{F}
  addLands(g, 0, MOUNTAIN, 8);
  const idx = g.abilities(av).findIndex(a => a.kind === 'l84_leafkin_burn');
  assert(idx >= 0);
  assert.equal(g.useAbility(0, av.uid, idx), true);
  g = roundTrip(g);
  chooseByValue(g, 1);
  assert.equal(g.P(1).life, 16, 'Debe infligir 4 daños al rival');
});

/* 42. mox41b_chandra_s_embercat — Chandra's Embercat */
testCard('mox41b_chandra_s_embercat', "Chandra's Embercat: {T}: {F} solo para hechizos Elemental", () => {
  const g = makeDuel();
  const cat = g.enter(0, g.mk('mox41b_chandra_s_embercat'));
  cat.sick = false;
  assert.equal(g.manaSources(0, { g: 0, c: ['F'], isSpell: true, spellId: BOLT }).some(s => String(s.uid).includes(String(cat.uid))), false, 'No puede pagar conjuro/instantáneo no Elemental');
  assert.equal(g.manaSources(0, { g: 0, c: ['F'], isSpell: true, spellId: 'b2_rojo_17' }).some(s => String(s.uid).includes(String(cat.uid))), true, 'Debe pagar hechizos Elemental');
});

/* 43. mox41b_leafkin_druid — Leafkin Druid */
testCard('mox41b_leafkin_druid', 'Leafkin Druid: {V} o {V}{V} reales con 4+ criaturas (y flota excedente); respeta blanked', () => {
  const g = makeDuel();
  const ld = g.enter(0, g.mk('mox41b_leafkin_druid'));
  ld.sick = false;
  g.enter(0, g.mk(BEAR_CUB));
  g.enter(0, g.mk(BEAR_CUB)); // 3 criaturas -> solo 1 mana
  assert.equal(g.payment(0, { g: 0, c: ['V', 'V'] }), null, 'Con 3 criaturas no da 2 manás');
  g.enter(0, g.mk(BEAR_CUB)); // 4 criaturas en total
  assert.equal(g.pay(0, { g: 0, c: ['V'] }), true, 'Con 4 criaturas paga {V} y flota el segundo {V}');
  assert.equal(g.P(0).manaPool.V, 1, 'Debe flotar 1 {V} restante en manaPool');
  ld.tapped = false;
  g.P(0).manaPool = {};
  assert.equal(g.pay(0, { g: 0, c: ['V', 'V'] }), true, 'Con 4 criaturas aporta 2 manás {V} reales');
  ld.tapped = false;
  ld.b2blankTurn = g.s.turn;
  assert.equal(g.manaSources(0, { g: 0, c: ['V'] }).some(s => String(s.uid).includes(String(ld.uid))), false, 'Sin maná estando blanked');
});

/* 44. c35_risen_reef — Risen Reef */
testCard('c35_risen_reef', 'Risen Reef: dispara con sí mismo y otros Elementales; pone tierra girada o carta a la mano sin robar', () => {
  let g = makeDuel();
  setLibTop(g, 0, [FOREST, SOL_RING]);
  const rr = g.enter(0, g.mk('c35_risen_reef'));
  g.flush();
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_risen_reef', 'Debe disparar al entrar el propio Risen Reef');
  g = roundTrip(g);
  chooseByValue(g, 'field');
  assert.equal(g.lands(0).length, 1, 'La tierra top pasa al campo');
  assert.equal(g.lands(0)[0].tapped, true, 'La tierra entra girada');
  // Entra otro Elemental -> tope es SOL_RING (no tierra) -> va a la mano SIN disparar robo / deckeo
  g.enter(0, g.mk('b2_rojo_05'));
  g.flush();
  assert.equal(g.P(0).hand.some(c => c.id === SOL_RING), true);
  assert.equal(g.s.b2Draws && g.s.b2Draws['0:' + g.s.turn], undefined, 'No debe contar como robo (draw)');
  g.find(rr.uid).b2blankTurn = g.s.turn;
  setLibTop(g, 0, [MOUNTAIN]);
  g.enter(0, g.mk('b2_rojo_05'));
  g.flush();
  assert.equal(g.s.pending, null, 'No dispara si Risen Reef está blanked');
});

/* 45. mox41b_c16_spitebellows — Spitebellows */
testCard('mox41b_c16_spitebellows', 'Spitebellows: Evocar {1}{F}{F} y al abandonar el campo (LTB) 6 daños a criatura objetivo', () => {
  let g = makeDuel();
  const target = g.enter(1, g.mk('mox41_gigantic_big_bear')); // 10/7 con hexproof? No: usar b2_verde_03 (4/5 sin hexproof)
  const targetClean = g.enter(1, g.mk('b2_verde_31')); // 6/6 sin hexproof
  const sb = g.mk('mox41b_c16_spitebellows');
  assert.deepEqual(g.evokeCost(0, sb), { g: 1, c: ['F', 'F'] });
  addLands(g, 0, MOUNTAIN, 3);
  g.P(0).hand.push(sb);
  assert.equal(g.launch(0, { card: sb, zone: 'hand', face: 'evoke', targets: [] }), true);
  g.flush();
  assert.equal(g.P(1).life, 20, 'Spitebellows no dispara al entrar ni daña jugadores');
  assert.equal(g.s.pending && g.s.pending.action.kind, 'l84_spitebellows_tg', 'Al sacrificarse por Evocar dispara LTB');
  g = roundTrip(g);
  chooseByValue(g, targetClean.uid);
  assert.equal(g.find(targetClean.uid), null, '6 daños destruyen al 6/6');
  assert(target);
});

/* 46. b2_rojo_17 — Incandescent Soulstoke */
testCard('b2_rojo_17', 'Incandescent Soulstoke: otros Elementales +1/+1 y {1}{F},{T} pone Elemental de la mano con prisa', () => {
  const g = makeDuel();
  const stoke = g.enter(0, g.mk('b2_rojo_17'));
  stoke.sick = false;
  const gen = g.enter(0, g.mk('b2_rojo_05')); // 2/1 Elemental
  assert.deepEqual(g.stats(gen), { p: 3, t: 2 });
  assert.deepEqual(g.stats(stoke), { p: 2, t: 2 });
  const inHand = g.mk('b2_rojo_06');
  g.P(0).hand.push(inHand);
  addLands(g, 0, MOUNTAIN, 2);
  const idx = g.abilities(stoke).findIndex(a => a.tap);
  assert.equal(g.useAbility(0, stoke, idx), true);
  if (g.s.pending) chooseByValue(g, inHand.uid);
  const put = g.creatures(0).find(c => c.uid === inHand.uid);
  assert(put && g.kw(put, 'haste'));
});

/* 47. b2_rojo_06 — Smokebraider */
testCard('b2_rojo_06', 'Smokebraider: {T}: 2 manás de cualquier color solo para Elementales o sus habilidades', () => {
  const g = makeDuel();
  const sm = g.enter(0, g.mk('b2_rojo_06'));
  sm.sick = false;
  assert.equal(g.payment(0, { g: 0, c: ['M', 'S'], isSpell: true, spellId: BOLT }), null, 'No paga instantáneo no Elemental');
  assert.notEqual(g.payment(0, { g: 0, c: ['F', 'M'], isSpell: true, spellId: 'c35_risen_reef' }), null, 'Paga hechizo Elemental');
});

/* 48. b2_rojo_07 — Brighthearth Banneret */
testCard('b2_rojo_07', 'Brighthearth Banneret: Elementales/Guerreros cuestan {1} menos y Reforzar 1 ({1}{F})', () => {
  const g = makeDuel();
  g.enter(0, g.mk('b2_rojo_07'));
  const stoke = g.mk('b2_rojo_17'); // {2}{F} Elemental Chamán
  assert.equal(g.spellCost(0, CARDS[stoke.id], { zone: 'hand', targets: [] }).g, 1);
  // Reforzar desde la mano
  const ban = g.mk('b2_rojo_07');
  const bear = g.enter(0, g.mk(BEAR_CUB));
  g.P(0).hand.push(ban);
  addLands(g, 0, MOUNTAIN, 2);
  assert.equal(g.handAbility(0, { card: ban, zone: 'hand', face: 'hand', targets: [bear.uid] }), true);
  g.flush();
  assert.equal(bear.counters, 1);
});

/* 49. mox41b_catalyst_elemental — Catalyst Elemental */
testCard('mox41b_catalyst_elemental', 'Catalyst Elemental: sacrificar agrega {F}{F} y respeta blanked', () => {
  const g = makeDuel();
  const cat = g.enter(0, g.mk('mox41b_catalyst_elemental'));
  const idx = g.abilities(cat).findIndex(a => a.kind === 'l84_catalyst_sac');
  assert(idx >= 0);
  cat.b2blankTurn = g.s.turn;
  assert.equal(g.abilityOK(cat, g.abilities(cat)[idx], idx), false, 'No se puede activar estando blanked');
  delete cat.b2blankTurn;
  assert.equal(g.useAbility(0, cat.uid, idx), true);
  assert.equal(g.find(cat.uid), null);
  assert.equal(g.P(0).manaPool.F, 2);
});

/* 50. mox41b_earth_cult_elemental — Earth-Cult Elemental */
testCard('mox41b_earth_cult_elemental', 'Earth-Cult Elemental: usa RNG del duelo y permite elegir permanente propio a sacrificar', () => {
  let g = makeDuel({ seed: 1 });
  const a1 = g.enter(0, g.mk(BEAR_CUB));
  const a2 = g.enter(0, g.mk('b2_verde_03'));
  const b1 = g.enter(1, g.mk(BEAR_CUB));
  const b2 = g.enter(1, g.mk('b2_verde_03'));
  let pickedRoll = false;
  for (let s = 1; s < 50; s++) {
    const g2 = makeDuel({ seed: s });
    g2.enter(0, g2.mk(BEAR_CUB));
    g2.enter(0, g2.mk('b2_verde_03'));
    g2.enter(1, g2.mk(BEAR_CUB));
    g2.enter(1, g2.mk('b2_verde_03'));
    g2.enter(0, g2.mk('mox41b_earth_cult_elemental'));
    g2.flush();
    if (g2.s.pending && g2.s.pending.action.kind === 'l84_earth_cult') {
      const g3 = roundTrip(g2);
      const firstPl = g3.s.pending.pl;
      const choiceVal = g3.s.pending.choices[0].value;
      chooseByValue(g3, choiceVal);
      assert.equal(g3.find(choiceVal), null, 'El jugador elige su permanente a sacrificar');
      if (firstPl === 0 && g3.s.pending && g3.s.pending.pl === 1) {
        chooseByValue(g3, g3.s.pending.choices[0].value);
      }
      pickedRoll = true;
      break;
    }
  }
  assert.equal(pickedRoll, true, 'Debe usar l84_earth_cult con elección serializable de permanente');
  assert(a1 && a2 && b1 && b2);
});

console.log(`OK v0.2.84: ${results.length}/50 cartas (cierre C15 Beorn + 13 C16 Ashling) validadas.`);
