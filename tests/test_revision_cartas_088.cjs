const assert = require('node:assert/strict');
const loaderPath = process.env.MR_AUDIT_LOADER || './load.cjs';
const MR = require(loaderPath);
const { CARDS, Duel } = MR;

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.deepEqual(MR.validate(), [], 'El catálogo debe validar sin errores');
}

const SWAMP = 'mtg_swamp';
const ISLAND = 'mtg_island';
const MOUNTAIN = 'mtg_mountain';
const FOREST = 'mtg_forest';
const BEAR_CUB = 'b2_verde_06';
const SOL_RING = 'c24_049';
const BOLT = 'mox41_c11_lightning_bolt';

function makeDuel(opts = {}) {
  const deck0 = (opts.deck0 || []).concat(Array(40).fill(SWAMP)).slice(0, 40);
  const deck1 = (opts.deck1 || []).concat(Array(40).fill(MOUNTAIN)).slice(0, 40);
  const g = new Duel({
    seed: opts.seed || 88,
    players: [
      { name: 'A', deck: deck0, life: opts.life0 || 20 },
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
  assert(ix >= 0, `No se encontró elección ${JSON.stringify(val)}`);
  assert.equal(g.choose(ix), true);
  return g;
}

const results = [];
function testCard(id, label, fn) {
  fn();
  results.push({ id, label });
}

/* ── C20 · Loki (41 cartas finales) ── */

/* 1. c1_083 — Symbiote Spawn */
testCard('c1_083', 'Symbiote Spawn: al morir drena 2 vidas', () => {
  const g = makeDuel();
  const s = enter(g, 0, 'c1_083');
  g.die([s]); g.flush();
  assert.equal(g.P(1).life, 18);
  assert.equal(g.P(0).life, 22);
});

/* 2. c1_013 — Common Crook */
testCard('c1_013', 'Common Crook: al morir crea una ficha de Tesoro', () => {
  const g = makeDuel();
  const c = enter(g, 0, 'c1_013');
  g.die([c]); g.flush();
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 1);
});

/* 3. c1_068 — Mysterio's Phantasm */
testCard('c1_068', "Mysterio's Phantasm: vuela, vigilancia y al atacar muele 1", () => {
  const g = makeDuel();
  const mp = enter(g, 0, 'c1_068');
  assert(g.kw(mp, 'flying') && g.kw(mp, 'vigilance'));
  mp.sick = false;
  const gBefore = g.P(0).grave.length;
  assert(g.declareAttackers(0, [mp.uid]));
  assert.equal(mp.tapped, false, 'Vigilancia evita que se gire al atacar');
  assert.equal(g.P(0).grave.length, gBefore + 1);
});

/* 4. c1_058 — Madame Hydra */
testCard('c1_058', 'Madame Hydra: al lanzar hechizo Villano crea ficha Villano 2/1 amenaza', () => {
  const g = makeDuel();
  enter(g, 0, 'c1_058');
  addLands(g, 0, SWAMP, 2);
  const v = giveHand(g, 0, 'c1_002');
  assert(g.play(0, v.uid, []));
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_villain').length, 1);
});

/* 5. c1_087 — The Masters of Evil */
testCard('c1_087', 'The Masters of Evil: otros Villanos +2/+1 y descartarla de la mano busca Plan', () => {
  const g = makeDuel();
  const m = enter(g, 0, 'c1_087');
  const v = enter(g, 0, 'c1_002'); // 1/1
  assert.equal(g.stats(m).p, 5);
  assert.equal(g.stats(v).p, 3);
  assert.equal(g.stats(v).t, 2);
  const plan = g.mk('c1_027');
  g.P(0).lib.unshift(plan);
  addLands(g, 0, SWAMP, 2);
  const inHand = giveHand(g, 0, 'c1_087');
  assert(g.faceOK(0, inHand, 'hand', 'hand'));
  assert(g.play(0, inHand.uid, []));
  if (g.s.pending && g.s.pending.action.kind === 'cast_face') chooseByValue(g, 'hand');
  chooseByValue(g, plan.uid);
  assert(g.P(0).hand.some(x => x.uid === plan.uid));
});

/* 6. c1_018 — Crossbones, Malicious Mercenary */
testCard('c1_018', 'Crossbones: toque mortal; solo 1/turno otro Villano pone +1/+1 y hace 2 daños al oponente', () => {
  const g = makeDuel();
  const cb = enter(g, 0, 'c1_018');
  assert(g.kw(cb, 'deathtouch'));
  enter(g, 0, 'c1_002');
  enter(g, 0, 'c1_013');
  assert.equal(cb.counters, 1, 'Solo se dispara una vez por turno');
  assert.equal(g.P(1).life, 18);
});

/* 7. c1_041 — HYDRA Troopers */
testCard('c1_041', 'HYDRA Troopers: crea Villano girado con >=2 criaturas en cementerio o muele 2 si no', () => {
  const g = makeDuel();
  const lib0 = g.P(0).lib.length;
  enter(g, 0, 'c1_041');
  assert.equal(lib0 - g.P(0).lib.length, 2);
  g.P(0).grave.push(g.mk('c1_002'), g.mk('c1_013'));
  enter(g, 0, 'c1_041');
  const v = g.creatures(0).find(x => x.id === 'c1t_villain');
  assert(v && v.tapped);
});

/* 8. c1_052 — Living Lies of Loki */
testCard('c1_052', 'Living Lies of Loki: +1/+0 por otra Ilusión y al morir roba 1', () => {
  const g = makeDuel();
  const l = enter(g, 0, 'c1_052');
  assert.equal(g.stats(l).p, 1);
  enter(g, 0, 'c1_068');
  assert.equal(g.stats(l).p, 2);
  const h = g.P(0).hand.length;
  g.die([l]); g.flush();
  assert.equal(g.P(0).hand.length, h + 1);
});

/* 9. c1_032 — Ghost, Spectral Saboteur */
testCard('c1_032', 'Ghost, Spectral Saboteur: destello e imbloqueable', () => {
  const g = makeDuel();
  const gh = enter(g, 0, 'c1_032');
  assert(g.kw(gh, 'flash') && g.kw(gh, 'unblockable'));
  const blocker = enter(g, 1, BEAR_CUB);
  assert.equal(g.canBlock(blocker, gh), false);
});

/* 10. c1_062 — Minion Missile */
testCard('c1_062', 'Minion Missile: coste adicional sacrificar/descartar; destruye criatura (incluso ficha) y hace 2 al controlador', () => {
  const g = makeDuel();
  const fodder = enter(g, 0, 'c1_002');
  const foeTok = g.createTokens(1, 'c1t_villain', 1)[0];
  addLands(g, 0, SWAMP, 2);
  const mm = giveHand(g, 0, 'c1_062');
  assert(g.play(0, mm.uid, [foeTok.uid]));
  if (g.s.pending) g.choose(0);
  if (g.s.pending) g.choose(0);
  assert.equal(g.find(foeTok.uid), null);
  assert.equal(g.P(1).life, 18, 'Debe hacer 2 daños al controlador aunque fuese ficha');
});

/* 11. c1_016 — Criminal Enterprise */
testCard('c1_016', 'Criminal Enterprise: crea Villano 2/1 al entrar y drena 1 cuando muere un Villano tuyo', () => {
  const g = makeDuel();
  enter(g, 0, 'c1_016');
  const v = g.creatures(0).find(x => x.id === 'c1t_villain');
  assert(v);
  g.die([v]); g.flush();
  assert.equal(g.P(1).life, 19);
  assert.equal(g.P(0).life, 21);
});

/* 12. c1_098 — Villainous Hideout */
testCard('c1_098', 'Villainous Hideout: confabula solo sobre Villano objetivo que controlas (no Osos)', () => {
  const g = makeDuel();
  const vh = enter(g, 0, 'c1_098');
  enter(g, 0, BEAR_CUB);
  addLands(g, 0, SWAMP, 3);
  assert.deepEqual(g.abilityTargets(vh, g.abilities(vh)[0]), [], 'No debe hacer objetivo a un Oso');
  const vil = enter(g, 0, 'c1_002');
  assert.deepEqual(g.abilityTargets(vh, g.abilities(vh)[0]), [vil.uid]);
  g.P(0).lib.unshift(g.mk(SOL_RING));
  assert(g.useAbility(0, vh, 0, vil.uid));
  chooseByValue(g, g.P(0).hand.find(x => x.id === SOL_RING).uid);
  assert.equal(vil.counters, 1);
});

/* 13. c1_003 — Arnim Zola, Bio-Fanatic */
testCard('c1_003', 'Arnim Zola: {3}, {T} crea Villano girado solo si hay >=2 criaturas en tu cementerio', () => {
  const g = makeDuel();
  const az = enter(g, 0, 'c1_003');
  az.sick = false;
  addLands(g, 0, SWAMP, 3);
  assert.equal(g.canActivate(az.uid), false);
  g.P(0).grave.push(g.mk('c1_002'), g.mk('c1_013'));
  assert(g.useAbility(0, az, 0));
  assert(g.creatures(0).some(x => x.id === 'c1t_villain' && x.tapped));
});

/* 14. c1_040 — HYDRA Assault Robot */
testCard('c1_040', 'HYDRA Assault Robot: al entrar otro Villano o artefacto tuyo hace 1 daño al rival', () => {
  const g = makeDuel();
  enter(g, 0, 'c1_040');
  enter(g, 0, SOL_RING);
  enter(g, 0, 'c1_002');
  assert.equal(g.P(1).life, 18);
});

/* 15. c1_002 — Agents of HYDRA */
testCard('c1_002', 'Agents of HYDRA: al morir crea ficha Villano 2/1 amenaza', () => {
  const g = makeDuel();
  const a = enter(g, 0, 'c1_002');
  g.die([a]); g.flush();
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_villain').length, 1);
});

/* 16. c1_069 — Ninja of the Hand */
testCard('c1_069', 'Ninja of the Hand: toque mortal y Potenciar {2} en el turno de entrada (o {4}{N}), una sola vez', () => {
  const g = makeDuel();
  const nj = enter(g, 0, 'c1_069');
  addLands(g, 0, SWAMP, 2);
  g.P(1).hand.push(g.mk(MOUNTAIN));
  assert(g.useAbility(0, nj, 0));
  assert.equal(nj.counters, 1);
  assert.equal(g.P(1).hand.length, 0);
  addLands(g, 0, SWAMP, 4);
  assert.equal(g.abilityOK(nj, g.abilities(nj)[0], 0), false, 'Potenciar solo una vez');
});

/* 17. c1_048 — Kingpin's Enforcers */
testCard('c1_048', "Kingpin's Enforcers: Vínculo vital y {2}{N}, sacrificar artefacto o criatura (incluso a sí mismo) roba 1", () => {
  const g = makeDuel();
  const ke = enter(g, 0, 'c1_048');
  assert(g.kw(ke, 'lifelink'));
  addLands(g, 0, SWAMP, 3);
  const h0 = g.P(0).hand.length;
  assert.equal(g.canActivate(ke.uid), true, 'Puede sacrificarse a sí mismo');
  assert(g.useAbility(0, ke, 0));
  assert.equal(g.find(ke.uid), null);
  assert.equal(g.P(0).hand.length, h0 + 1);
});

/* 18. mox41b_c20_goblin_bombardment — Goblin Bombardment */
testCard('mox41b_c20_goblin_bombardment', 'Goblin Bombardment (C20): corrige objetivo jugador P1 y elección de sacrificio', () => {
  const g = makeDuel();
  const gb = enter(g, 0, 'mox41b_c20_goblin_bombardment');
  const cr1 = enter(g, 0, 'c1_002');
  const cr2 = enter(g, 0, BEAR_CUB);
  assert(g.useAbility(0, gb, 0, 'P1'));
  chooseByValue(g, cr1.uid);
  assert.equal(g.find(cr1.uid), null);
  assert(g.find(cr2.uid));
  assert.equal(g.P(1).life, 19);
});

/* 19. mox41b_kindred_dominance — Kindred Dominance */
testCard('mox41b_kindred_dominance', 'Kindred Dominance: elige tipo (incl. Changeling), destruye los demás y respeta indestructible', () => {
  const g = makeDuel();
  const ch = enter(g, 0, 'mox41_tok_shapeshifter');
  const ind = enter(g, 1, 'mox41b_brash_taunter'); // indestructible Goblin
  const bear = enter(g, 1, BEAR_CUB);
  addLands(g, 0, SWAMP, 7);
  const kd = giveHand(g, 0, 'mox41b_kindred_dominance');
  assert(g.play(0, kd.uid, []));
  if (g.s.pending) chooseByValue(g, 'Trasgo');
  assert(g.find(ch.uid), 'Changeling sobrevive');
  assert(g.find(ind.uid), 'Indestructible sobrevive');
  assert.equal(g.find(bear.uid), null, 'Oso no elegido es destruido');
});

/* 20. c1_096 — Venom, Eddie Brock */
testCard('c1_096', 'Venom, Eddie Brock: amenaza; al morir otra criatura gana +1/+1 y roba 1 si era Villano', () => {
  const g = makeDuel();
  const vn = enter(g, 0, 'c1_096');
  assert(g.kw(vn, 'menace'));
  const v = enter(g, 1, 'c1_002');
  const h0 = g.P(0).hand.length;
  g.die([v]); g.flush();
  assert.equal(vn.counters, 1);
  assert.equal(g.P(0).hand.length, h0 + 1);
});

/* 21. c1_009 — Carnage, Crimson Chaos */
testCard('c1_009', 'Carnage, Crimson Chaos: arrolla, Mayhem y reanima criatura MV<=3 que debe atacar y se sacrifica al dañar', () => {
  const g = makeDuel();
  const f = g.mk('c1_002');
  g.P(0).grave.push(f);
  enter(g, 0, 'c1_009');
  chooseByValue(g, f.uid);
  const live = g.find(f.uid);
  assert(live && g.kw(live, 'mustattack'));
});

/* 22. c1_066 — Mysterio, Master of Illusion */
testCard('c1_066', 'Mysterio, Master of Illusion: crea Ilusiones 3/3 vinculadas y las exilia al ser devuelto a la mano', () => {
  const g = makeDuel();
  enter(g, 0, 'c1_002'); // nontoken Villain 1
  const m = enter(g, 0, 'c1_066'); // nontoken Villain 2
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_illusion').length, 2);
  const g2 = roundTrip(g);
  g2.bounce(g2.find(m.uid)); g2.flush();
  assert.equal(g2.creatures(0).filter(x => x.id === 'c1t_illusion').length, 0, 'Debe exiliar las Ilusiones al abandonar el campo');
});

/* 23. c1_023 — Doctor Doom */
testCard('c1_023', 'Doctor Doom: crea 2 Doombots 3/3, tiene indestructible con criatura artefacto/Plan y en fin de turno roba y pierde 1 vida', () => {
  const g = makeDuel();
  const dd = enter(g, 0, 'c1_023');
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_robot03').length, 2);
  assert(g.kw(dd, 'indestructible'));
  const h0 = g.P(0).hand.length;
  assert(g.endTurn(0));
  assert.equal(g.P(0).hand.length, h0 + 1);
  assert.equal(g.P(0).life, 19);
});

/* 24. c1_027 — Doom Reigns Supreme */
testCard('c1_027', 'Doom Reigns Supreme: Plan drena 1 al entrar Villano y al 5.º contador se sacrifica para exiliar top 5 rival', () => {
  const g = makeDuel();
  const p = enter(g, 0, 'c1_027');
  const oppBolt = g.mk(BOLT);
  g.P(1).lib.unshift(oppBolt);
  for (let i = 0; i < 5; i++) enter(g, 0, 'c1_002');
  assert.equal(g.find(p.uid), null);
  assert.equal(g.P(1).life, 15);
  assert(g.s.pending && g.s.pending.action.kind === 'av_castfree');
  chooseByValue(g, oppBolt.uid);
  if (g.s.pending) chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 12);
});

/* 25. c1_044 — Kang Prime */
testCard('c1_044', 'Kang Prime: vuela; al entrar suspende carta no-tierra con 2 contadores de tiempo', () => {
  const g = makeDuel();
  const spell = g.mk('c1_002');
  g.P(0).lib.unshift(g.mk(ISLAND), spell);
  enter(g, 0, 'c1_044');
  const ex = g.P(0).exile.find(x => x.uid === spell.uid);
  assert(ex && ex.avTime === 2);
});

/* 26. c1_054 — Loki, the Deceiver */
testCard('c1_054', 'Loki, the Deceiver: al atacar copia Villano atacante no legendaria Ilusión y roba al dañar Villanos', () => {
  const g = makeDuel();
  const loki = enter(g, 0, 'c1_054'); loki.sick = false;
  const kp = enter(g, 0, 'c1_047');
  assert(g.declareAttackers(0, [loki.uid]));
  chooseByValue(g, kp.uid);
  const copy = g.creatures(0).find(x => x.id === 'c1_047' && x.uid !== kp.uid);
  assert(copy && copy.token && copy.notLegendary && g.hasType(copy, 'Ilusión'));
});

/* 27. c1_028 — Elektra, Daughter of the Hand */
testCard('c1_028', 'Elektra: Ninjutsu con atacante no bloqueado y al entrar destruye criatura rival fuerza<=3', () => {
  const g = makeDuel();
  addLands(g, 0, SWAMP, 3);
  const atk = enter(g, 0, 'c1_002'); atk.sick = false;
  const foe = enter(g, 1, BEAR_CUB);
  const el = giveHand(g, 0, 'c1_028');
  assert(g.declareAttackers(0, [atk.uid]));
  if (g.s.step === 'block') assert(g.declareBlockers(1, {}));
  assert(g.faceOK(0, el, 'hand', 'hand'));
  assert(g.play(0, el.uid, []));
  if (g.s.pending && g.s.pending.action.kind === 'cast_face') chooseByValue(g, 'hand');
  chooseByValue(g, atk.uid);
  if (g.s.pending) chooseByValue(g, foe.uid);
  assert.equal(g.find(foe.uid), null);
  assert(g.creatures(0).some(x => x.id === 'c1_028' && x.tapped));
});

/* 28. c1_004 — Avengers: Under Siege */
testCard('c1_004', 'Avengers: Under Siege: Saga I crea 2 Villanos 2/1', () => {
  const g = makeDuel();
  const sg = enter(g, 0, 'c1_004');
  assert.equal(sg.avCounters.chapter, 1);
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_villain').length, 2);
});

/* 29. c1_047 — Kingpin, Wilson Fisk */
testCard('c1_047', 'Kingpin, Wilson Fisk: amenaza y crea 2 Tesoros incluso al sacrificarse a sí mismo (1/turno)', () => {
  const g = makeDuel();
  const kp = enter(g, 0, 'c1_047');
  assert(g.kw(kp, 'menace'));
  g.sacrifice([kp]); g.flush();
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 2, 'Sacrificarse a sí mismo debe disparar sus 2 Tesoros');
});

/* 30. c1_017 — Crimson Cowl, Master of Evil */
testCard('c1_017', 'Crimson Cowl: al atacar con uno o más Villanos no-ficha crea 1 Villano 2/1', () => {
  const g = makeDuel();
  enter(g, 0, 'c1_017');
  const v1 = enter(g, 0, 'c1_002'); v1.sick = false;
  const v2 = enter(g, 0, 'c1_013'); v2.sick = false;
  assert(g.declareAttackers(0, [v1.uid, v2.uid]));
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_villain').length, 1);
});

/* 31. c1_011 — Citizen V, Helmut Zemo */
testCard('c1_011', 'Citizen V: Vínculo vital y al ganar vida pone +1/+1 en cada Villano propio', () => {
  const g = makeDuel();
  const cv = enter(g, 0, 'c1_011');
  const v = enter(g, 0, 'c1_002');
  assert(g.kw(cv, 'lifelink'));
  g.gain(0, 2); g.flush();
  assert.equal(cv.counters, 1);
  assert.equal(v.counters, 1);
});

/* 32. c1_067 — Mysterio's Mirage */
testCard('c1_067', "Mysterio's Mirage: en tu paso final crea Ilusión 3/3 si descartaste este turno", () => {
  const g = makeDuel();
  enter(g, 0, 'c1_067');
  const card = giveHand(g, 0, MOUNTAIN);
  g.discard(0, card.uid, true);
  assert(g.endTurn(0));
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_illusion').length, 1);
});

/* 33. c1_086 — Taskmaster, Mercenary Mimic */
testCard('c1_086', 'Taskmaster, Mercenary Mimic: en main1 copia cualquier criatura del campo o cementerio hasta tu próximo turno', () => {
  const g = makeDuel();
  const tm = enter(g, 0, 'c1_086');
  const target = enter(g, 1, 'c1_096'); // 6/4 menace
  g.s.avFirstMain = null;
  g.finishStartTurn(0);
  assert(g.s.pending && g.s.pending.action.kind === 'l88_taskmaster_pick');
  const g2 = roundTrip(g);
  chooseByValue(g2, 'c1_096');
  const live = g2.find(tm.uid);
  assert.equal(g2.stats(live).p, 6);
  assert.equal(g2.stats(live).t, 4);
  assert(g2.kw(live, 'menace'));
  assert(g2.hasType(live, 'Mercenario'), 'Conserva sus tipos de Humano Mercenario Villano');
});

/* 34. c1_063 — Minotaur, Roxxon CEO */
testCard('c1_063', 'Minotaur, Roxxon CEO: al morir él u otra no-ficha crea Villano 2/1', () => {
  const g = makeDuel();
  const mn = enter(g, 0, 'c1_063');
  const bear = enter(g, 1, BEAR_CUB);
  g.die([bear]); g.flush();
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_villain').length, 1);
  g.die([mn]); g.flush();
  assert.equal(g.creatures(0).filter(x => x.id === 'c1t_villain').length, 2);
});

/* 35. c1_055 — Loki's Scepter */
testCard('c1_055', "Loki's Scepter: también endereza, da prisa y convierte en Villano a criatura propia (además de robar rival)", () => {
  const g = makeDuel();
  const ownBear = enter(g, 0, BEAR_CUB);
  ownBear.tapped = true;
  enter(g, 0, 'c1_055');
  chooseByValue(g, ownBear.uid);
  assert.equal(ownBear.tapped, false);
  assert(g.kw(ownBear, 'haste'));
  assert(g.hasType(ownBear, 'Villano'));
  g.cleanup(0);
  assert.equal(g.hasType(ownBear, 'Villano'), false, 'Pierde el tipo Villano en limpieza');
});

/* 36. c1_038 — Helmut Zemo, Mastermind */
testCard('c1_038', 'Helmut Zemo: lanza conjuro/instantáneo objetivo del cementerio con MV<=fuerza, lo exilia al resolver y gana +1/+1 solo tras lanzarlo', () => {
  const g = makeDuel();
  const hz = enter(g, 0, 'c1_038'); hz.sick = false;
  const bolt = g.mk(BOLT);
  g.P(0).grave.push(bolt);
  addLands(g, 0, MOUNTAIN, 1);
  assert(g.declareAttackers(0, [hz.uid]));
  chooseByValue(g, bolt.uid);
  assert.equal(hz.counters, 0, 'No gana +1/+1 antes de finalizar objetivo');
  chooseByValue(g, 'P1');
  assert.equal(g.P(1).life, 17);
  assert.equal(hz.counters, 1);
  assert(g.P(0).exile.some(x => x.uid === bolt.uid));
});

/* 37. c1_001 — Abomination, World Ravager */
testCard('c1_001', 'Abomination, World Ravager: amenaza, arrolla y Mayhem {4}{F}', () => {
  const g = makeDuel();
  const ab = giveHand(g, 0, 'c1_001');
  assert(g.kw(enter(g, 0, 'c1_001'), 'menace'));
  addLands(g, 0, MOUNTAIN, 5);
  g.discard(0, ab.uid, true);
  assert(g.canCastGrave(0, ab.uid));
});

/* 38. c1_088 — The Squadron Sinister */
testCard('c1_088', 'The Squadron Sinister: vuela, prisa, otros Villanos +2/+2 vuela/prisa y Mayhem {3}{M}{F}', () => {
  const g = makeDuel();
  enter(g, 0, 'c1_088');
  const v = enter(g, 0, 'c1_002');
  assert.equal(g.stats(v).p, 3);
  assert(g.kw(v, 'flying') && g.kw(v, 'haste'));
});

/* 39. c1_046 — Killmonger, Ruthless Usurper */
testCard('c1_046', 'Killmonger, Ruthless Usurper: +1/+0 al atacar por artefacto rival y al golpear sacrifica artefacto y crea Tesoro', () => {
  const g = makeDuel();
  const km = enter(g, 0, 'c1_046'); km.sick = false;
  const art = enter(g, 1, SOL_RING);
  assert(g.declareAttackers(0, [km.uid]));
  assert.equal(g.stats(km).p, 4);
  if (g.s.step === 'block') assert(g.declareBlockers(1, {}));
  assert(g.combatDamage());
  g.flush();
  assert.equal(g.find(art.uid), null);
  assert.equal(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 1);
});

/* 40. c1_075 — Red Ghost, Intangible Genius */
testCard('c1_075', 'Red Ghost: rebatir {2}, imbloqueable y 2.º robo del turno crea Simio Villano 3/3 con prisa', () => {
  const g = makeDuel();
  const rg = enter(g, 0, 'c1_075');
  assert(g.kw(rg, 'unblockable'));
  assert(g.wardFor(1, rg.uid));
  g.draw(0, 1); g.draw(0, 1); g.flush();
  const ape = g.creatures(0).find(x => x.id === 'c1t_ape');
  assert(ape && g.stats(ape).p === 3 && g.kw(ape, 'haste'));
});

/* 41. c1_092 — Tri-Sentinel, Act of Vengeance */
testCard('c1_092', 'Tri-Sentinel: ETB 3 daños hasta 1 criatura rival y Desenterrar {7} exilia si intenta volver a la mano', () => {
  const g = makeDuel();
  const foe = enter(g, 1, BEAR_CUB);
  const ts = enter(g, 0, 'c1_092');
  chooseByValue(g, foe.uid);
  assert.equal(g.find(foe.uid), null);
  g.die([ts]); g.flush();
  addLands(g, 0, SWAMP, 7);
  assert(g.b2UseGrave(0, ts.uid, 0));
  const live = g.find(ts.uid);
  assert(live && g.kw(live, 'haste'));
  g.bounce(live); g.flush();
  assert.equal(g.P(0).hand.some(x => x.uid === ts.uid), false, 'Desenterrar no vuelve a la mano');
  assert(g.P(0).exile.some(x => x.uid === ts.uid), 'Desenterrar se exilia al intentar abandonar el campo');
});

global.__mrAuditResults = results;
module.exports = results;

if (require.main === module) {
  console.log(`✓ test_revision_cartas_088.cjs (${results.length}/41 cartas verificadas)`);
}
