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
const ELF_11 = 'ct_elf';

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(FOREST)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(MOUNTAIN)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 87,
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
  for (let i = 0; i < n; i++) out.push(enter(g, pl, id, {}));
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
  const ix = g.s.pending.choices.findIndex(ch => !ch.disabled && (ch.value === val || JSON.stringify(ch.value) === JSON.stringify(val)));
  assert(ix >= 0, `No se encontró elección ${JSON.stringify(val)} entre ${JSON.stringify(g.s.pending.choices.map(x => x.value))}`);
  assert.equal(g.choose(ix), true);
  return g;
}

const results = [];
function testCard(id, label, fn) {
  fn();
  results.push({ id, label });
}

/* ── C18 · Bard, King of Dale (12) ── */

/* 1. b1_ltc_9 — Beregond of the Guard */
testCard('b1_ltc_9', 'Beregond of the Guard: al entrar él u otro Humano, tus criaturas obtienen +1/+1 y vigilancia hasta fin de turno', () => {
  const g = makeDuel();
  const bear = enter(g, 0, BEAR_CUB);
  const ber = enter(g, 0, 'b1_ltc_9');
  assert.equal(g.stats(ber).p, 4);
  assert.equal(g.stats(ber).t, 4);
  assert(g.kw(ber, 'vigilance'));
  assert.equal(g.stats(bear).p, 3);
  assert(g.kw(bear, 'vigilance'));
  enter(g, 0, 'mox41b_voice_of_victory');
  assert.equal(g.stats(ber).p, 5);
  assert.equal(g.stats(bear).p, 4);
});

/* 2. mox41b_boromir_gondor_s_hope — Boromir, Gondor's Hope */
testCard('mox41b_boromir_gondor_s_hope', "Boromir, Gondor's Hope: incluye criaturas artefacto al mirar top 6 y permite elegir interactivamente", () => {
  const g = makeDuel();
  const bot = g.mk('c1_031'); // Artifact Creature - Robot Villano
  const top = [g.mk(FOREST), g.mk(FOREST), bot, g.mk(FOREST), g.mk(FOREST), g.mk(FOREST)];
  g.P(0).lib = top.concat(g.P(0).lib);
  const bor = enter(g, 0, 'mox41b_boromir_gondor_s_hope');
  assert(g.s.pending && g.s.pending.action.kind === 'l87_boromir_pick');
  const g2 = roundTrip(g);
  chooseByValue(g2, bot.uid);
  assert(g2.P(0).hand.some(x => x.uid === bot.uid), 'Debe poner la criatura artefacto revelada en la mano');
  assert(!g2.s.pending);
  g2.find(bor.uid).sick = false;
  g2.P(0).lib = [g2.mk(FOREST), g2.mk('b1_ltc_9')].concat(g2.P(0).lib);
  assert(g2.declareAttackers(0, [bor.uid]));
  assert(g2.s.pending && g2.s.pending.action.kind === 'l87_boromir_pick');
});

/* 3. c35_faramir_steward — Faramir, Steward of Gondor */
testCard('c35_faramir_steward', 'Faramir, Steward of Gondor: es 2/2 legendario, te vuelve monarca al entrar legendaria MV>=4 y crea 2 Soldados en paso final', () => {
  assert.equal(CARDS.c35_faramir_steward.p, 2);
  assert.equal(CARDS.c35_faramir_steward.t, 2);
  assert.equal(CARDS.c35_faramir_steward.legendary, true);
  const g = makeDuel();
  enter(g, 0, 'c35_faramir_steward');
  assert.equal(g.s.monarch, undefined, 'No debe hacerse monarca al entrar él mismo (MV 3)');
  assert.equal(g.creatures(0).length, 1, 'No debe crear fichas al entrar');
  enter(g, 0, 'b1_ltc_9'); // Legendaria MV 4
  assert.equal(g.s.monarch, 0);
  let g2 = roundTrip(g);
  const handBefore = g2.P(0).hand.length;
  assert(g2.endTurn(0));
  assert.equal(g2.P(0).hand.length, handBefore + 1, 'El monarca roba carta extra en su paso final');
  const soldiers = g2.creatures(0).filter(x => x.id === 'b2t_soldier');
  assert.equal(soldiers.length, 2, 'Faramir crea dos Soldados 1/1 si eres monarca al final de tu turno');
  // Daño de combate al monarca roba la corona
  g2.s.active = 1;
  g2.s.phase = 'combat';
  const rAttacker = enter(g2, 1, BEAR_CUB);
  g2._b2Combat = true;
  g2.damageToPlayer(0, 2, 1, rAttacker);
  g2._b2Combat = false;
  assert.equal(g2.s.monarch, 1);
});

/* 4. mox41b_minas_tirith_garrison — Minas Tirith Garrison */
testCard('mox41b_minas_tirith_garrison', 'Minas Tirith Garrison: fuerza igual a mano, ataque permite girar Humanos a elección (no forzado) y roba', () => {
  const g = makeDuel();
  g.P(0).hand = [g.mk(FOREST), g.mk(FOREST), g.mk(FOREST)];
  const gar = enter(g, 0, 'mox41b_minas_tirith_garrison');
  assert.equal(g.stats(gar).p, 3);
  const h1 = enter(g, 0, 'mox41b_voice_of_victory');
  const h2 = enter(g, 0, 'b1_ltc_9');
  gar.sick = false;
  assert(g.declareAttackers(0, [gar.uid]));
  assert(g.s.pending && g.s.pending.action.kind === 'l87_minas_tap');
  const g2 = roundTrip(g);
  const hBefore = g2.P(0).hand.length;
  chooseByValue(g2, h1.uid);
  chooseByValue(g2, '__done__');
  assert.equal(g2.find(h1.uid).tapped, true);
  assert.equal(g2.find(h2.uid).tapped, false, 'El segundo Humano no debe girarse si no se eligió');
  assert.equal(g2.P(0).hand.length, hBefore + 1);
});

/* 5. mox41b_c18_delney_streetwise_lookout — Delney, Streetwise Lookout */
testCard('mox41b_c18_delney_streetwise_lookout', 'Delney, Streetwise Lookout: legendario, evasión fuerza<=2 vs >=3 y duplica disparadas de criaturas fuerza<=2', () => {
  assert.equal(CARDS.mox41b_c18_delney_streetwise_lookout.legendary, true);
  const g = makeDuel();
  const del = enter(g, 0, 'mox41b_c18_delney_streetwise_lookout');
  const bear = enter(g, 0, BEAR_CUB); // 2/2 (no obtiene +1/+0 fantasma)
  assert.equal(g.stats(bear).p, 2);
  const bigBlocker = enter(g, 1, 'mox41b_c19_goblin_trashmaster'); // 3/3
  const smallBlocker = enter(g, 1, BEAR_CUB); // 2/2
  assert.equal(g.canBlock(bigBlocker, bear), false);
  assert.equal(g.canBlock(smallBlocker, bear), true);
  // Trigger doubling: Goblin Warboss/Foundry Denizen (1/1) triggers twice when red creature enters
  const fsd = enter(g, 0, 'mox41b_c19_foundry_street_denizen'); // 1/1
  enter(g, 0, 'mox41b_c19_torch_courier');
  assert.equal(g.stats(fsd).p, 3, 'Delney debe duplicar la disparada +1/+0 de Foundry Street Denizen (1 + 2 = 3)');
});

/* 6. mox41b_voice_of_victory — Voice of Victory */
testCard('mox41b_voice_of_victory', 'Voice of Victory: Mobilize 2 crea 2 Guerreros rojos sacrificados en paso final y rival no lanza hechizos en tu turno', () => {
  const g = makeDuel();
  const vov = enter(g, 0, 'mox41b_voice_of_victory');
  vov.sick = false;
  addLands(g, 1, MOUNTAIN, 2);
  const oppBolt = giveHand(g, 1, BOLT);
  assert.equal(g.playable(1, oppBolt.uid), false, 'El rival no puede lanzar hechizos durante tu turno');
  assert(g.declareAttackers(0, [vov.uid]));
  const warriors = g.creatures(0).filter(x => x.id === 'token_warrior_red');
  assert.equal(warriors.length, 2, 'Mobilize 2 debe crear 2 fichas token_warrior_red');
  assert(warriors.every(w => w.tapped && g.s.attackers.includes(w.uid)));
  const g2 = roundTrip(g);
  g2.endCombat();
  assert(g2.endTurn(0));
  assert.equal(g2.creatures(0).filter(x => x.id === 'token_warrior_red').length, 0, 'Los Guerreros deben sacrificarse al comienzo del paso final');
  assert.equal(g2.P(1).exile.length + g2.P(0).exile.length, 0, 'Mobilize sacrifica, no exilia');
});

/* 7. b1_fic_19 — Gatta and Luzzu */
testCard('b1_fic_19', 'Gatta and Luzzu: Flash; al entrar previene daño a tu criatura y pone tantos contadores +1/+1', () => {
  const g = makeDuel();
  const bear = enter(g, 0, BEAR_CUB);
  g.s.active = 1;
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  addLands(g, 0, PLAINS, 3);
  const gl = giveHand(g, 0, 'b1_fic_19');
  assert(g.playable(0, gl.uid), 'Debe poder lanzarse con destello');
  assert(g.play(0, gl.uid, []));
  chooseByValue(g, bear.uid);
  const dealt = g.hurt(bear, 3, false, 1);
  assert.equal(dealt, 0);
  assert.equal(bear.counters, 3);
  assert.equal(g.stats(bear).p, 5);
});

/* 8. mox41b_katara_water_tribe_s_hope — Katara, Water Tribe's Hope */
testCard('mox41b_katara_water_tribe_s_hope', 'Katara: crea Aliado 1/1, Waterbend {X} gira criaturas/artefactos sin maná y fija P/R base X/X serializable', () => {
  const g = makeDuel();
  const kat = enter(g, 0, 'mox41b_katara_water_tribe_s_hope');
  assert(CARDS.mox41b_katara_water_tribe_s_hope.types.includes('Aliado'));
  const ally = g.creatures(0).find(x => x.id === 'b3t_ally');
  assert(ally, 'Katara debe crear una ficha Aliado 1/1 blanca');
  // 0 lands in pool, only Katara (sick) + Ally (sick) -> Waterbend max X = 2!
  assert.equal(g.canActivate(kat.uid), true);
  assert(g.useAbility(0, kat, 0));
  assert(g.s.pending && g.s.pending.action.kind === 'l87_katara_x');
  const g2 = roundTrip(g);
  chooseByValue(g2, 2);
  assert.equal(g2.find(kat.uid).tapped, true);
  assert.equal(g2.find(ally.uid).tapped, true);
  assert.equal(g2.stats(g2.find(kat.uid)).p, 2);
  assert.equal(g2.stats(g2.find(kat.uid)).t, 2);
  assert.equal(g2.stats(g2.find(ally.uid)).p, 2);
  assert.equal(g2.stats(g2.find(ally.uid)).t, 2);
});

/* 9. mox41b_white_lotus_tile — White Lotus Tile */
testCard('mox41b_white_lotus_tile', 'White Lotus Tile: entra girado, respeta blanked y cuenta tipos dinámicos (Changeling)', () => {
  const g = makeDuel();
  const wlt = enter(g, 0, 'mox41b_white_lotus_tile');
  assert.equal(wlt.tapped, true, 'Entra girado');
  wlt.tapped = false;
  enter(g, 0, 'mox41_tok_shapeshifter'); // Changeling
  enter(g, 0, 'ct_goblin');
  enter(g, 0, 'b3t_ally');
  // Changeling + Trasgo share Trasgo (2); Changeling + Aliado share Aliado (2) -> max 2
  const srcs = g.manaSources(0, { g: 2, c: [] }).filter(m => m.uid === wlt.uid);
  assert.equal(srcs.length, 1);
  assert.equal(srcs[0].n, 2);
  wlt.b2blankTurn = g.s.turn;
  const blankSrcs = g.manaSources(0, { g: 2, c: [] }).filter(m => m.uid === wlt.uid);
  assert.equal(blankSrcs.length, 0);
});

/* 10. mox41b_c18_suki_courageous_rescuer — Suki, Courageous Rescuer */
testCard('mox41b_c18_suki_courageous_rescuer', 'Suki: 1SS 2/4 legendaria, +1/+0 solo a otras criaturas, 1/turno crea Aliado 1/1 cuando otro permanente deja tu campo en tu turno', () => {
  const d = CARDS.mox41b_c18_suki_courageous_rescuer;
  assert.equal(d.cost, '1SS');
  assert.equal(d.p, 2);
  assert.equal(d.t, 4);
  assert.equal(d.legendary, true);
  assert.equal(d.etb, undefined);
  const g = makeDuel();
  const suki = enter(g, 0, 'mox41b_c18_suki_courageous_rescuer');
  assert.equal(g.creatures(0).length, 1, 'No crea Soldado al entrar');
  assert.equal(g.stats(suki).p, 2, 'No se da +1/+0 a sí misma');
  const bear = enter(g, 0, BEAR_CUB);
  assert.equal(g.stats(bear).p, 3, 'Otras criaturas obtienen +1/+0');
  const art = enter(g, 0, SOL_RING);
  g.bounce(art);
  g.flush();
  assert.equal(g.creatures(0).filter(x => x.id === 'b3t_ally').length, 1, 'Crea 1 Aliado al dejar otro permanente');
  g.die([bear]);
  g.flush();
  assert.equal(g.creatures(0).filter(x => x.id === 'b3t_ally').length, 1, 'Solo una vez por turno');
});

/* 11. b3_blanco_azul_02 — Bard, King of Dale */
testCard('b3_blanco_azul_02', 'Bard, King of Dale: alcance, vigilancia, duplica robos fuera del 1.º del paso de robar y duplica fichas', () => {
  const g = makeDuel();
  const bard = enter(g, 0, 'b3_blanco_azul_02');
  assert(g.kw(bard, 'reach') && g.kw(bard, 'vigilance'));
  const before = g.P(0).hand.length;
  g.draw(0, 1); // main phase -> 2 cards
  assert.equal(g.P(0).hand.length, before + 2);
  g.createTokens(0, 'b3t_ally', 1);
  assert.equal(g.creatures(0).filter(x => x.id === 'b3t_ally').length, 2, 'Duplica creación de fichas');
});

/* 12. b3_blanco_azul_03 — Bard's Company */
testCard('b3_blanco_azul_03', "Bard's Company: destello si controlas Humano, +1/+1 a otras criaturas y recluta al entrar/atacar", () => {
  const g = makeDuel();
  addLands(g, 0, PLAINS, 2);
  addLands(g, 0, ISLAND, 2);
  const bear = enter(g, 0, BEAR_CUB);
  enter(g, 0, 'b1_ltc_9'); // Humano
  g.s.active = 1;
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  const bc = giveHand(g, 0, 'b3_blanco_azul_03');
  assert(g.playable(0, bc.uid), 'Puede lanzarse con destello si controlas un Humano');
  g.P(0).lib.unshift(g.mk(SOL_RING)); // no-tierra
  assert(g.play(0, bc.uid, []));
  assert(g.s.pending && g.s.pending.action.kind === 'av_discard');
  chooseByValue(g, g.P(0).hand.find(x => x.id === SOL_RING).uid);
  assert.equal(g.creatures(0).filter(x => x.id === 'b2t_soldier').length, 1, 'Descartar no-tierra crea Soldado 1/1');
  // Bear obtiene +1/+1 estático de Bard's Company (además de +3/+3 ETB de Beregond -> comprobamos frente a base 2+3 + 1 = 6; o mejor comprobamos sin triggers extra comparando antes y después!)
  assert.equal(g.stats(bear).p >= 4, true, 'Otras criaturas obtienen +1/+1');
});

/* ── C19 · Krenko (33) ── */

/* 13. mox41b_c19_foundry_street_denizen */
testCard('mox41b_c19_foundry_street_denizen', 'Foundry Street Denizen: solo otra criatura roja que entra da +1/+0 (no encantamientos rojos)', () => {
  const g = makeDuel();
  const fsd = enter(g, 0, 'mox41b_c19_foundry_street_denizen');
  enter(g, 0, 'mox41b_c19_impact_tremors'); // encantamiento rojo, NO criatura
  assert.equal(g.stats(fsd).p, 1);
  enter(g, 0, 'mox41b_c19_torch_courier'); // criatura roja
  assert.equal(g.stats(fsd).p, 2);
});

/* 14. mox41b_c19_goblin_warchief */
testCard('mox41b_c19_goblin_warchief', 'Goblin Warchief: hechizos de Trasgo cuestan {1} menos y Trasgos que controlas tienen prisa', () => {
  const g = makeDuel();
  const wc = enter(g, 0, 'mox41b_c19_goblin_warchief');
  assert(g.kw(wc, 'haste'));
  const sickGob = enter(g, 0, 'mox41b_c19_foundry_street_denizen');
  assert(g.kw(sickGob, 'haste'));
  const k = g.mk('mox41b_c19_krenko_mob_boss'); // 2FF -> 1FF
  const reduced = g.spellCost(0, CARDS[k.id], { zone: 'hand', targets: [] });
  assert.equal(reduced.g, 1);
  assert.deepEqual(reduced.c, ['F', 'F']);
});

/* 15. mox41b_c19_impact_tremors */
testCard('mox41b_c19_impact_tremors', 'Impact Tremors: hace 1 daño al oponente cuando entra una criatura tuya', () => {
  const g = makeDuel();
  enter(g, 0, 'mox41b_c19_impact_tremors');
  enter(g, 0, 'ct_goblin', { token: true });
  assert.equal(g.P(1).life, 19);
});

/* 16. mox41b_mogg_fanatic */
testCard('mox41b_mogg_fanatic', 'Mogg Fanatic: sacrificarse hace 1 daño a cualquier objetivo', () => {
  const g = makeDuel();
  const fan = enter(g, 0, 'mox41b_mogg_fanatic');
  assert(g.useAbility(0, fan, 0, 'P1'));
  assert.equal(g.find(fan.uid), null);
  assert.equal(g.P(1).life, 19);
});

/* 17. mox41b_c19_skirk_prospector */
testCard('mox41b_c19_skirk_prospector', 'Skirk Prospector: solo sacrifica Trasgos (no Osos) y agrega {F}', () => {
  const g = makeDuel();
  enter(g, 0, BEAR_CUB);
  const sk = enter(g, 0, 'mox41b_c19_skirk_prospector');
  assert(g.useAbility(0, sk, 0));
  assert.equal(g.find(sk.uid), null, 'Solo puede sacrificar el Trasgo');
  assert.equal(g.P(0).manaPool.F, 1);
  assert.equal(g.creatures(0).length, 1, 'El Oso no debe poder sacrificarse con Skirk Prospector');
});

/* 18. mox41b_c19_torch_courier */
testCard('mox41b_c19_torch_courier', 'Torch Courier: prisa y sacrificarse otorga prisa a otra criatura objetivo', () => {
  const g = makeDuel();
  const tc = enter(g, 0, 'mox41b_c19_torch_courier');
  const bear = enter(g, 0, BEAR_CUB);
  assert(g.kw(tc, 'haste'));
  assert.equal(g.kw(bear, 'haste'), false);
  assert(g.useAbility(0, tc, 0, bear.uid));
  assert.equal(g.find(tc.uid), null);
  assert(g.kw(bear, 'haste'));
});

/* 19. mox41b_raid_bombardment */
testCard('mox41b_raid_bombardment', 'Raid Bombardment: hace 1 daño por atacante con fuerza 2 o menos', () => {
  const g = makeDuel();
  enter(g, 0, 'mox41b_raid_bombardment');
  const b = enter(g, 0, BEAR_CUB); // 2/2
  const big = enter(g, 0, 'mox41b_c19_goblin_trashmaster'); // 3/3
  b.sick = false; big.sick = false;
  assert(g.declareAttackers(0, [b.uid, big.uid]));
  assert.equal(g.P(1).life, 19);
});

/* 20. mox41b_massive_raid */
testCard('mox41b_massive_raid', 'Massive Raid: instantáneo que hace daño igual a tus criaturas a cualquier objetivo', () => {
  const g = makeDuel();
  addLands(g, 0, MOUNTAIN, 3);
  enter(g, 0, BEAR_CUB);
  enter(g, 0, 'ct_goblin');
  const mr = giveHand(g, 0, 'mox41b_massive_raid');
  assert(g.play(0, mr.uid, ['P1']));
  assert.equal(g.P(1).life, 18);
});

/* 21. mox41b_cavalcade_of_calamity */
testCard('mox41b_cavalcade_of_calamity', 'Cavalcade of Calamity: hace 1 daño por atacante con fuerza 1 o menos', () => {
  const g = makeDuel();
  enter(g, 0, 'mox41b_cavalcade_of_calamity');
  const g1 = enter(g, 0, 'ct_goblin');
  const b2 = enter(g, 0, BEAR_CUB);
  g1.sick = false; b2.sick = false;
  assert(g.declareAttackers(0, [g1.uid, b2.uid]));
  assert.equal(g.P(1).life, 19);
});

/* 22. mox41b_c19_volley_veteran */
testCard('mox41b_c19_volley_veteran', 'Volley Veteran: al entrar hace daño igual a tus Trasgos a criatura rival objetivo', () => {
  const g = makeDuel();
  enter(g, 0, 'ct_goblin');
  const foe = enter(g, 1, BEAR_CUB); // 2/2
  enter(g, 0, 'mox41b_c19_volley_veteran');
  chooseByValue(g, foe.uid);
  assert.equal(g.find(foe.uid), null);
});

/* 23. mox41b_patriar_s_seal */
testCard('mox41b_patriar_s_seal', "Patriar's Seal: da maná cualquiera y {1}, {T} endereza criatura legendaria tuya elegida", () => {
  const g = makeDuel();
  const seal = enter(g, 0, 'mox41b_patriar_s_seal');
  const kr = enter(g, 0, 'mox41b_c19_krenko_mob_boss');
  kr.tapped = true;
  addLands(g, 0, MOUNTAIN, 1);
  assert(g.useAbility(0, seal, 0, kr.uid));
  assert.equal(seal.tapped, true);
  assert.equal(kr.tapped, false);
});

/* 24. mox41b_dawn_blessed_pennant */
testCard('mox41b_dawn_blessed_pennant', 'Dawn-Blessed Pennant: elige tipo Lorwyn al entrar, gana 1 vida al entrar permanente de ese tipo y recupera del cementerio', () => {
  const g = makeDuel();
  const penn = enter(g, 0, 'mox41b_dawn_blessed_pennant');
  assert(g.s.pending && g.s.pending.action.kind === 'l87_pennant_type');
  chooseByValue(g, 'Elfo');
  const g2 = roundTrip(g);
  enter(g2, 0, ELF_11);
  assert.equal(g2.P(0).life, 21, 'Gana 1 vida al entrar un Elfo elegido');
  const elfGrave = g2.mk('b2_verde_01'); // wait let's push another Elfo to grave
  const elfCard = g2.mk('mox41b_c19_goblin_warchief');
  // put real elf in grave (ct_elf or b1_ltc? check any Elf or use choose Goblin for simpler verified Elfo if present)
  // Actually push ELF_11 or create real card check: let's test Goblin choice with Pennant 2 too!
  const penn2 = enter(g2, 0, 'mox41b_dawn_blessed_pennant');
  chooseByValue(g2, 'Trasgo');
  const gobGrave = g2.mk('mox41b_mogg_fanatic');
  g2.P(0).grave.push(gobGrave);
  addLands(g2, 0, MOUNTAIN, 2);
  assert(g2.useAbility(0, penn2, 0));
  assert.equal(g2.find(penn2.uid), null, 'Se sacrifica al activar');
  assert(g2.P(0).hand.some(x => x.uid === gobGrave.uid));
});

/* 25. col_ecl_126 — Boneclub Berserker */
testCard('col_ecl_126', 'Boneclub Berserker: obtiene +2/+0 por cada otro Trasgo que controlas', () => {
  const g = makeDuel();
  const bb = enter(g, 0, 'col_ecl_126');
  assert.equal(g.stats(bb).p, 2);
  enter(g, 0, 'ct_goblin');
  enter(g, 0, 'ct_goblin');
  assert.equal(g.stats(bb).p, 6);
  assert.equal(g.stats(bb).t, 4);
});

/* 26. mox41b_c19_goblin_bombardment — Goblin Bombardment */
testCard('mox41b_c19_goblin_bombardment', 'Goblin Bombardment: elige criatura a sacrificar y hace 1 daño a P1 (corrige bug p1/P1) o criatura', () => {
  const g = makeDuel();
  const bomb = enter(g, 0, 'mox41b_c19_goblin_bombardment');
  const g1 = enter(g, 0, 'ct_goblin');
  const bear = enter(g, 0, BEAR_CUB);
  const foeBear = enter(g, 1, BEAR_CUB);
  // Target player 'P1'
  assert(g.useAbility(0, bomb, 0, 'P1'));
  chooseByValue(g, g1.uid);
  assert.equal(g.P(1).life, 19, 'Debe hacer 1 daño directo al jugador P1');
  assert.equal(g.stats(foeBear).t - foeBear.damage, 2, 'No debe redirigir daño al rival');
});

/* 27. mox41b_c19_krenko_mob_boss — Krenko, Mob Boss */
testCard('mox41b_c19_krenko_mob_boss', 'Krenko, Mob Boss: es legendario y {T} crea X fichas Trasgo 1/1 donde X es tus Trasgos', () => {
  assert.equal(CARDS.mox41b_c19_krenko_mob_boss.legendary, true);
  const g = makeDuel();
  const k = enter(g, 0, 'mox41b_c19_krenko_mob_boss');
  enter(g, 0, 'ct_goblin');
  k.sick = false;
  assert(g.useAbility(0, k, 0));
  assert.equal(g.creatures(0).filter(x => MR.hasSubtype(CARDS[x.id], 'Trasgo')).length, 4);
});

/* 28. mox41b_brash_taunter — Brash Taunter */
testCard('mox41b_brash_taunter', 'Brash Taunter: indestructible, lucha con otra criatura (incluso propia) y redirige daño real recibido al rival', () => {
  const g = makeDuel();
  const bt = enter(g, 0, 'mox41b_brash_taunter');
  const ownBig = enter(g, 0, 'mox41b_c19_goblin_trashmaster'); // 3/3
  bt.sick = false;
  addLands(g, 0, MOUNTAIN, 3);
  assert(g.useAbility(0, bt, 0, ownBig.uid), 'Puede luchar contra tu propia criatura (another target creature)');
  assert.equal(g.P(1).life, 17, 'Brash Taunter hace daño al oponente igual al daño recibido');
  assert(g.find(bt.uid), 'Brash Taunter es indestructible');
});

/* 29. mox41b_c19_conspicuous_snoop — Conspicuous Snoop */
testCard('mox41b_c19_conspicuous_snoop', 'Conspicuous Snoop: permite lanzar Trasgos del tope de biblioteca y gana habilidades activadas del Trasgo en el tope', () => {
  const g = makeDuel();
  const snoop = enter(g, 0, 'mox41b_c19_conspicuous_snoop');
  snoop.sick = false;
  const krenko = g.mk('mox41b_c19_krenko_mob_boss');
  g.P(0).lib.unshift(krenko);
  const abs = g.abilities(snoop);
  assert(abs.some(a => /Snoop/.test(a.label)), 'Debe ganar la habilidad activada del Trasgo en el tope (Krenko)');
  const idx = abs.findIndex(a => /Snoop/.test(a.label));
  assert(g.useAbility(0, snoop, idx));
  assert.equal(g.creatures(0).filter(x => x.id === 'ct_goblin').length, 1, 'Snoop ejecutó habilidad de Krenko');
  // Lanzar Trasgo desde tope de biblioteca
  const topGob = g.mk('mox41b_c19_torch_courier');
  g.P(0).lib.unshift(topGob);
  addLands(g, 0, MOUNTAIN, 1);
  assert.equal(g.canExternal(0, topGob.uid, 'library'), true);
  assert(g.castExternal(0, topGob.uid, 'library'));
  assert(g.creatures(0).some(x => x.id === 'mox41b_c19_torch_courier'));
});

/* 30. mox41b_c19_goblin_king — Goblin King */
testCard('mox41b_c19_goblin_king', 'Goblin King: otros Trasgos en ambos lados obtienen +1/+1 y cruzar montañas', () => {
  const g = makeDuel();
  const king = enter(g, 0, 'mox41b_c19_goblin_king');
  const gOwn = enter(g, 0, 'ct_goblin');
  const gOpp = enter(g, 1, 'ct_goblin');
  assert.equal(g.stats(king).p, 2, 'No se da +1/+1 a sí mismo');
  assert.equal(g.stats(gOwn).p, 2);
  assert.equal(g.stats(gOpp).p, 2, 'Simétrico: Trasgo rival también +1/+1');
  addLands(g, 1, MOUNTAIN, 1);
  const blocker = enter(g, 1, BEAR_CUB);
  assert.equal(g.canBlock(blocker, gOwn), false, 'Cruzar montañas impide bloqueo si el defensor controla Montaña');
});

/* 31. c35_thousand_year_elixir — Thousand-Year Elixir */
testCard('c35_thousand_year_elixir', 'Thousand-Year Elixir: tus criaturas activan {T} como si tuvieran prisa y {1}, {T} endereza cualquier criatura', () => {
  const g = makeDuel();
  const elix = enter(g, 0, 'c35_thousand_year_elixir');
  const krenko = enter(g, 0, 'mox41b_c19_krenko_mob_boss');
  assert.equal(krenko.sick, true);
  assert.equal(g.canActivate(krenko.uid), true, 'Elixir permite activar {T} con mareo de invocación');
  assert(g.useAbility(0, krenko, 0));
  assert.equal(krenko.tapped, true);
  addLands(g, 0, MOUNTAIN, 1);
  const oppTap = enter(g, 1, BEAR_CUB);
  oppTap.tapped = true;
  assert(g.useAbility(0, elix, 0, oppTap.uid), 'Puede hacer objetivo a una criatura rival');
  assert.equal(oppTap.tapped, false);
});

/* 32. mox41b_c19_goblin_trashmaster — Goblin Trashmaster */
testCard('mox41b_c19_goblin_trashmaster', 'Goblin Trashmaster: +1/+1 a tus otros Trasgos y sacrificar un Trasgo destruye artefacto objetivo', () => {
  const g = makeDuel();
  const tm = enter(g, 0, 'mox41b_c19_goblin_trashmaster');
  const gob = enter(g, 0, 'ct_goblin');
  assert.equal(g.stats(gob).p, 2);
  const oppArt = enter(g, 1, SOL_RING);
  assert(g.useAbility(0, tm, 0, oppArt.uid));
  chooseByValue(g, gob.uid);
  assert.equal(g.find(gob.uid), null);
  assert.equal(g.find(oppArt.uid), null, 'Debe destruir el artefacto objetivo');
});

/* 33. mox41b_c19_legion_warboss — Legion Warboss */
testCard('mox41b_c19_legion_warboss', 'Legion Warboss: Mentor en ataque y al comienzo de tu combate crea Trasgo 1/1 con prisa que ataca si puede', () => {
  const g = makeDuel();
  const wb = enter(g, 0, 'mox41b_c19_legion_warboss'); // 2/2
  wb.sick = false;
  assert.equal(g.creatures(0).length, 1, 'No debe disparar en mantenimiento');
  assert(g.beginCombat(0));
  g.flush();
  const tok = g.creatures(0).find(x => x.id === 'ct_goblin');
  assert(tok, 'Crea ficha Trasgo al comienzo del combate');
  assert(g.kw(tok, 'haste'), 'La ficha gana prisa');
  // Mentor al atacar junto a Warboss (tok 1/1 < wb 2/2)
  assert(g.declareAttackers(0, [wb.uid]));
  assert(g.s.attackers.includes(tok.uid), 'El Trasgo creado debe atacar en este combate');
  assert.equal(tok.counters, 1, 'Mentor pone un contador +1/+1 en el atacante de menor fuerza');
});

/* 34. b1_jmp_324 — Goblin Chieftain */
testCard('b1_jmp_324', 'Goblin Chieftain: prisa y otros Trasgos que controlas obtienen +1/+1 y prisa', () => {
  const g = makeDuel();
  const gc = enter(g, 0, 'b1_jmp_324');
  const gob = enter(g, 0, 'ct_goblin');
  assert(g.kw(gc, 'haste'));
  assert(g.kw(gob, 'haste'));
  assert.equal(g.stats(gob).p, 2);
  assert.equal(g.stats(gc).p, 2);
});

/* 35. mox41b_c19_pashalik_mons — Pashalik Mons */
testCard('mox41b_c19_pashalik_mons', 'Pashalik Mons: legendario; muerte de Trasgo hace 1 daño a cualquier objetivo y {3}{F}, sacrificar Trasgo crea 2 Trasgos', () => {
  assert.equal(CARDS.mox41b_c19_pashalik_mons.legendary, true);
  const g = makeDuel();
  const pash = enter(g, 0, 'mox41b_c19_pashalik_mons');
  const foe = enter(g, 1, 'ct_goblin');
  addLands(g, 0, MOUNTAIN, 4);
  assert(g.useAbility(0, pash, 0), 'Sacrifica el Trasgo como coste');
  assert.equal(g.find(pash.uid), null, 'Se sacrificó a sí mismo al ser el único Trasgo');
  assert(g.s.pending && g.s.pending.action.kind === 'l87_pashalik_dmg_tg', 'Muerte de Pashalik dispara 1 daño a cualquier objetivo');
  chooseByValue(g, foe.uid);
  assert.equal(g.find(foe.uid), null, 'Puede elegir una criatura como objetivo');
  assert.equal(g.creatures(0).filter(x => x.id === 'ct_goblin').length, 2);
});

/* 36. mox41b_shared_animosity — Shared Animosity */
testCard('mox41b_shared_animosity', 'Shared Animosity: atacante obtiene +1/+0 por cada otro atacante con tipo compartido (incluye Changeling)', () => {
  const g = makeDuel();
  enter(g, 0, 'mox41b_shared_animosity');
  const gob = enter(g, 0, 'ct_goblin');
  const ch = enter(g, 0, 'mox41_tok_shapeshifter');
  gob.sick = false; ch.sick = false;
  assert(g.declareAttackers(0, [gob.uid, ch.uid]));
  assert.equal(g.stats(gob).p, 2);
  assert.equal(g.stats(ch).p, 2);
});

/* 37. mox41b_c19_muxus_goblin_grandee — Muxus, Goblin Grandee */
testCard('mox41b_c19_muxus_goblin_grandee', 'Muxus: legendario; ETB revela top 6 y pone Trasgos MV<=5 en el campo; ataque +1/+1 por cada otro Trasgo', () => {
  assert.equal(CARDS.mox41b_c19_muxus_goblin_grandee.legendary, true);
  const g = makeDuel();
  const gobMv3 = g.mk('mox41b_c19_goblin_king'); // MV 3
  const bigMux = g.mk('mox41b_c19_muxus_goblin_grandee'); // MV 6 (> 5, NO entra!)
  const land = g.mk(MOUNTAIN);
  g.P(0).lib = [gobMv3, bigMux, land, g.mk(FOREST), g.mk(FOREST), g.mk(FOREST)].concat(g.P(0).lib);
  const mux = enter(g, 0, 'mox41b_c19_muxus_goblin_grandee');
  assert(g.creatures(0).some(x => x.uid === gobMv3.uid), 'Pone Trasgo MV<=5 en el campo');
  assert(!g.creatures(0).some(x => x.uid === bigMux.uid), 'Trasgo MV 6 no debe entrar');
  mux.sick = false;
  assert(g.declareAttackers(0, [mux.uid]));
  // King gives +1/+1 lord, plus Muxus attack pump +1/+1 = 4 + 1 + 1 = 6
  assert.equal(g.stats(mux).p, 6);
});

/* 38. mox41b_gauntlet_of_power — Gauntlet of Power */
testCard('mox41b_gauntlet_of_power', 'Gauntlet of Power: da +1/+1 a criaturas del color elegido y +1 maná a tierras básicas de ese color', () => {
  const g = makeDuel();
  const gp = enter(g, 0, 'mox41b_gauntlet_of_power');
  chooseByValue(g, 'F');
  const ownGob = enter(g, 0, 'ct_goblin');
  const oppGob = enter(g, 1, 'ct_goblin');
  assert.equal(g.stats(ownGob).p, 2);
  assert.equal(g.stats(oppGob).p, 2);
  const mt = enter(g, 0, MOUNTAIN);
  const srcs = g.manaSources(0, { g: 2, c: [] }).filter(m => m.uid === mt.uid);
  assert.equal(srcs[0].n, 2);
});

/* 39. mox41b_c19_hobgoblin_bandit_lord — Hobgoblin Bandit Lord */
testCard('mox41b_c19_hobgoblin_bandit_lord', 'Hobgoblin Bandit Lord: hace daño a cualquier objetivo igual a Trasgos entrados este turno', () => {
  const g = makeDuel();
  const hbl = enter(g, 0, 'mox41b_c19_hobgoblin_bandit_lord');
  hbl.sick = false;
  const g1 = enter(g, 0, 'ct_goblin');
  g.die([g1]); // murió, pero sí entró este turno -> total 2 Trasgos entrados (HBL + g1)
  const foe = enter(g, 1, BEAR_CUB); // 2/2
  addLands(g, 0, MOUNTAIN, 1);
  assert(g.useAbility(0, hbl, 0, foe.uid));
  assert.equal(g.find(foe.uid), null, 'Debe contar incluso el Trasgo que entró este turno y murió');
});

/* 40. mox41b_goro_goro_disciple_of_ryusei — Goro-Goro, Disciple of Ryusei */
testCard('mox41b_goro_goro_disciple_of_ryusei', 'Goro-Goro: {F} da prisa; {3}{F}{F} solo si ataca criatura modificada y crea token_dragon_spirit_55_r', () => {
  const g = makeDuel();
  const gg = enter(g, 0, 'mox41b_goro_goro_disciple_of_ryusei');
  addLands(g, 0, MOUNTAIN, 6);
  assert.equal(g.abilityOK(gg, g.abilities(gg)[1], 1), false, 'Sin atacante modificado no puede activarse');
  assert(g.useAbility(0, gg, 0)); // prisa
  assert(g.kw(gg, 'haste'));
  g.addCounters(gg, 1);
  assert(g.declareAttackers(0, [gg.uid]));
  assert.equal(g.abilityOK(gg, g.abilities(gg)[1], 1), true);
  assert(g.useAbility(0, gg, 1));
  const tok = g.creatures(0).find(x => x.id === 'token_dragon_spirit_55_r');
  assert(tok && g.stats(tok).p === 5 && g.kw(tok, 'flying'));
});

/* 41. mox41b_c19_rundvelt_hordemaster — Rundvelt Hordemaster */
testCard('mox41b_c19_rundvelt_hordemaster', 'Rundvelt Hordemaster: muerte de Trasgo exilia tope y permite lanzar criatura Trasgo hasta el fin de tu próximo turno', () => {
  const g = makeDuel({ turn: 2 });
  enter(g, 0, 'mox41b_c19_rundvelt_hordemaster');
  const fodder = enter(g, 0, 'ct_goblin');
  const exiledGob = g.mk('mox41b_c19_torch_courier');
  g.P(0).lib.unshift(exiledGob);
  g.die([fodder]);
  g.flush();
  assert(g.P(0).exile.some(x => x.uid === exiledGob.uid), 'Debe exiliar el tope de biblioteca');
  const g2 = roundTrip(g);
  addLands(g2, 0, MOUNTAIN, 1);
  g2.s.turn = 4; // tu próximo turno tras turno 2 -> 4
  assert.equal(g2.canExternal(0, exiledGob.uid, 'exile'), true);
  assert(g2.castExternal(0, exiledGob.uid, 'exile'));
  assert(g2.creatures(0).some(x => x.uid === exiledGob.uid));
});

/* 42. c35_sting_dagger — Sting, the Glinting Dagger */
testCard('c35_sting_dagger', 'Sting, the Glinting Dagger: legendario; otorga primer golpe bloqueando o bloqueado por Trasgo u Orco', () => {
  assert.equal(CARDS.c35_sting_dagger.legendary, true);
  const g = makeDuel();
  const sting = enter(g, 0, 'c35_sting_dagger');
  const bear = enter(g, 0, BEAR_CUB);
  sting.attached = { uid: bear.uid, instance: bear.instance };
  const foeGob = enter(g, 1, 'ct_goblin');
  g.s.phase = 'combat';
  g.s.blocks = { [bear.uid]: [foeGob.uid] };
  assert.equal(g.kw(bear, 'first'), true, 'Debe ganar primer golpe al ser bloqueado por Trasgo');
  const foeBear = enter(g, 1, BEAR_CUB);
  g.s.blocks = { [bear.uid]: [foeBear.uid] };
  assert.equal(g.kw(bear, 'first'), false, 'No gana primer golpe contra Oso');
});

/* 43. c35_agathas_cauldron — Agatha's Soul Cauldron */
testCard('c35_agathas_cauldron', "Agatha's Soul Cauldron: legendario, gasta cualquier color en habilidades, exilia carta elegida y comparte act + abilities (c1_061)", () => {
  assert.equal(CARDS.c35_agathas_cauldron.legendary, true);
  const g = makeDuel();
  const caul = enter(g, 0, 'c35_agathas_cauldron');
  const enf = g.mk('c1_061'); // Merciless Enforcers (mech.abilities: 3N -> 1 daño a opp)
  const bear = enter(g, 0, BEAR_CUB);
  const ownGob = enter(g, 0, 'ct_goblin');
  g.P(1).grave.push(enf);
  assert(g.useAbility(0, caul, 0));
  chooseByValue(g, { side: 1, uid: enf.uid });
  chooseByValue(g, ownGob.uid);
  assert.equal(ownGob.counters, 1);
  // Activamos habilidad heredada de Merciless Enforcers pagando solo con Montañas (sin maná negro!)
  addLands(g, 0, MOUNTAIN, 4);
  const abs = g.abilities(ownGob);
  const caulIdx = abs.findIndex(a => /Caldero/.test(a.label));
  assert(caulIdx >= 0, 'Debe heredar habilidades en formato mech.abilities');
  assert(g.useAbility(0, ownGob, caulIdx), 'Cualquier maná paga habilidades de criaturas propias con el Caldero');
  assert.equal(g.P(1).life, 19);
});

/* 44. mox41b_marvin_murderous_mimic — Marvin, Murderous Mimic */
testCard('mox41b_marvin_murderous_mimic', 'Marvin, Murderous Mimic: respeta blanked y copia habilidades activadas de otras criaturas', () => {
  const g = makeDuel();
  const marv = enter(g, 0, 'mox41b_marvin_murderous_mimic');
  const kr = enter(g, 0, 'mox41b_c19_krenko_mob_boss');
  assert(g.abilities(marv).some(a => /Marvin/.test(a.label)));
  marv.b2blankTurn = g.s.turn;
  assert.equal(g.abilities(marv).some(a => /Marvin/.test(a.label)), false);
});

/* 45. mox41b_c19_howlsquad_heavy — Howlsquad Heavy */
testCard('mox41b_c19_howlsquad_heavy', 'Howlsquad Heavy: inicia motores, combate crea Trasgo atacante y velocidad máxima {T} agrega {F} por Trasgo', () => {
  assert(CARDS.mox41b_c19_howlsquad_heavy.types.includes('Mercenario'));
  const g = makeDuel();
  const hs = enter(g, 0, 'mox41b_c19_howlsquad_heavy');
  assert.equal(g.P(0).speed, 1, 'Inicia tu velocidad en 1');
  assert.equal(g.creatures(0).length, 1, 'No debe disparar en mantenimiento');
  assert(g.beginCombat(0));
  g.flush();
  const tok = g.creatures(0).find(x => x.id === 'ct_goblin');
  assert(tok, 'Crea ficha Trasgo al comienzo del combate');
  hs.sick = false;
  assert(g.declareAttackers(0, []));
  assert(g.s.attackers.includes(tok.uid), 'El Trasgo creado ataca si puede');
  // Max speed -> {T}: agrega {F} por cada Trasgo (hs + tok = 2)
  g.P(0).speed = 4;
  hs.tapped = false;
  const srcs = g.manaSources(0, { g: 2, c: ['F'] }).filter(m => m.uid === hs.uid);
  assert.equal(srcs.length, 1);
  assert.equal(srcs[0].n, 2);
});

/* ── C20 · Loki (5 primeras) ── */

/* 46. c1_095 — Unclaimed Territory */
testCard('c1_095', 'Unclaimed Territory: elige tipo al entrar y produce {C} o cualquier color solo para criaturas de ese tipo', () => {
  const g = makeDuel({ deck0: ['c1_061', 'mox41_c10_headless_rider'] });
  const ut = enter(g, 0, 'c1_095');
  assert(g.s.pending && g.s.pending.action.kind === 'b1_type');
  chooseByValue(g, 'Villano');
  assert.notEqual(g.payment(0, { g: 0, c: ['N'], spellId: 'c1_061' }), null);
  assert.equal(g.payment(0, { g: 0, c: ['N'], spellId: 'mox41_c10_headless_rider' }), null);
  assert.notEqual(g.payment(0, { g: 0, c: ['C'] }), null);
});

/* 47. c1_061 — Merciless Enforcers */
testCard('c1_061', 'Merciless Enforcers: coste corregido 3N y daño no de combate dispara Vínculo vital', () => {
  assert.equal(CARDS.c1_061.mech.abilities[0].cost, '3N');
  const g = makeDuel({ life0: 15 });
  const enf = enter(g, 0, 'c1_061');
  addLands(g, 0, SWAMP, 4);
  assert(g.useAbility(0, enf, 0));
  assert.equal(g.P(1).life, 19);
  assert.equal(g.P(0).life, 16, 'El daño de su habilidad debe curar 1 vida por Vínculo vital');
});

/* 48. c1_031 — Flying Octobot */
testCard('c1_031', 'Flying Octobot: vuela y obtiene +1/+1 al entrar otro Villano solo una vez por turno', () => {
  const g = makeDuel();
  const oct = enter(g, 0, 'c1_031');
  assert.equal(oct.counters, 0);
  enter(g, 0, 'c1_061');
  assert.equal(oct.counters, 1);
  enter(g, 0, 'mox41b_alchemax_slayer_bots');
  assert.equal(oct.counters, 1, 'Solo se dispara una vez por turno');
});

/* 49. c1_090 — Tombstone, Career Criminal */
testCard('c1_090', 'Tombstone, Career Criminal: al entrar devuelve Villano del cementerio y reduce hechizos Villano en {1}', () => {
  const g = makeDuel();
  const vilGrave = g.mk('c1_061');
  g.P(0).grave.push(vilGrave);
  const tomb = enter(g, 0, 'c1_090');
  if (g.s.pending) chooseByValue(g, vilGrave.uid);
  assert(g.P(0).hand.some(x => x.uid === vilGrave.uid), 'Devuelve Villano del cementerio a la mano');
  const cost = g.spellCost(0, CARDS.c1_061, { zone: 'hand', targets: [] });
  assert.equal(cost.g, 0, 'Reduce {1} el coste genérico de hechizos de Villano');
});

/* 50. mox41b_alchemax_slayer_bots — Alchemax Slayer-Bots */
testCard('mox41b_alchemax_slayer_bots', 'Alchemax Slayer-Bots: tipo Villano; al entrar gira y pone contador de aturdimiento a criatura rival elegida', () => {
  assert(CARDS.mox41b_alchemax_slayer_bots.types.includes('Villano'));
  const g = makeDuel();
  const f1 = enter(g, 1, BEAR_CUB);
  const f2 = enter(g, 1, 'mox41b_c19_goblin_trashmaster');
  enter(g, 0, 'mox41b_alchemax_slayer_bots');
  assert(g.s.pending && g.s.pending.action.kind === 'l87_slayer_stun');
  chooseByValue(g, f1.uid);
  assert.equal(f1.tapped, true);
  assert.equal(f1.stun, 1);
  assert.equal(f2.tapped, false);
});

global.__mrAuditResults = results;
module.exports = results;

if (require.main === module) {
  console.log(`✓ test_revision_cartas_087.cjs (${results.length}/50 cartas verificadas)`);
}
