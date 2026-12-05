/* v0.2.93 — Fase 1 del plan Rush: errores críticos de pago, IA y motor.
 *
 * 1.1 Lo cobrado al terminar el duelo (Run.duelEnded → Run.payout) es exactamente lo que muestra la pantalla
 *     (Run.quoteReward con los registros del duelo): reliquias acumuladoras y Convergencia incluidas; el Desafío de
 *     única oportunidad perdido no muestra un consuelo que no se cobra.
 * 1.2 Vinebred Brawler («debe ser bloqueada si es posible»): AI.chooseBlocks y el rescate de la interfaz
 *     (AI.legalBlocks(g, 1, {})) producen bloqueos que declareBlockers acepta.
 * 1.3 Run.ownTurns cuenta solo los turnos del jugador; Victoria relámpago («tu 5.º turno o antes») se puede cumplir.
 * 1.4/1.5 Excepciones de duelos IA Rush con semillas fijas (Fanatic of Rhonas + Altar of the Goyf, Electro,
 *     Glóin) y las mismas semillas completas sin excepción. Todo el estado nuevo sobrevive a Duel.restore.
 *
 * En la base v0.2.92 fallan todos los escenarios salvo el de serialización de first.
 */
'use strict';
const assert = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, Run, FOES, CARDS, RELICS, AI, expand } = MR;

const results = [];
function run(name, fn) {
  try { fn(); results.push([name, true]); }
  catch (e) { results.push([name, false]); console.error('✗ ' + name + '\n  ' + (e && e.stack || e)); }
}

const FOREST = 'mtg_forest', MOUNTAIN = 'mtg_mountain', BEAR_CUB = 'b2_verde_06';
function lab(opts = {}) {
  const g = new Duel({
    seed: opts.seed || 93,
    players: [
      { name: 'A', deck: Array(40).fill(FOREST) },
      { name: 'B', deck: Array(40).fill(MOUNTAIN), ai: true }
    ]
  });
  g.keep();
  g.s.active = 0; g.s.phase = 'main1'; g.s.turn = 2;
  g.P(0).hand = []; g.P(1).hand = [];
  return g;
}
const roundTrip = g => Duel.restore(JSON.parse(JSON.stringify(g.s)));

/* ── 1.1 Cobro == pantalla ─────────────────────────────────────────────────────────────── */
run('1.1 Run.duelEnded cobra lo mismo que Run.quoteReward (Abono + Convergencia con registros del duelo)', () => {
  const r = Run.create('doom', 9301);
  r.relics = ['relic25_007', 'rel_convergencia'];
  r.node = r.map.nodes[0].id;
  const n = Run.node(r, r.node);
  const rec = { relicGold: { relic25_007: 30 }, playedColors: ['S', 'M', 'N', 'F', 'V'], first: 0, damage: 12 };
  const tally = { spell: 2 };
  const quote = Run.quoteReward(JSON.parse(JSON.stringify(r)), n, true, 14, tally, 18, rec);
  assert.ok(quote.lines.some(l => /Convergencia/.test(l[0])), 'La pantalla muestra Convergencia');
  assert.ok(quote.lines.some(l => /Abono/.test(l[0])), 'La pantalla muestra Abono pa mi huerto');
  const before = r.gold;
  Run.duelEnded(r, true, 14, tally, 18, rec);
  assert.equal(r.lastPay.total, quote.total, 'El desglose cobrado coincide con el mostrado');
  assert.equal(r.gold - before, quote.total, 'Las monedas ganadas coinciden con la pantalla');
});

run('1.1 Desafío de única oportunidad perdido: la pantalla no promete el consuelo que no se cobra', () => {
  const r = Run.create('doom', 9303);
  r.node = r.map.nodes[0].id;
  r.activeEventDuel = { kind: 'one_shot_challenge', nodeId: r.node, prize: 'free_forge_token' };
  const n = Run.node(r, r.node), tally = { spell: 6, token: 4 };
  const quote = Run.quoteReward(JSON.parse(JSON.stringify(r)), n, false, 9, tally, 0, { first: 0 });
  const before = r.gold;
  Run.duelEnded(r, false, 9, tally, 0, { first: 0 });
  assert.equal(r.gold - before, 0, 'El desafío perdido no paga');
  assert.equal(quote.total, r.lastPay.total, 'La pantalla muestra lo mismo que se cobra');
});

/* ── 1.2 Vinebred Brawler ──────────────────────────────────────────────────────────────── */
function brawlerAttack() {
  const g = lab();
  const vb = g.enter(0, g.mk('mox41b_vinebred_brawler'));
  const bear = g.enter(0, g.mk(BEAR_CUB));
  const blocker = g.enter(1, g.mk('ct_elf'));                     // 1/1: la IA no lo usaría para bloquear por su cuenta
  vb.sick = false; bear.sick = false; blocker.sick = false;
  assert.equal(g.declareAttackers(0, [vb.uid, bear.uid]), true);
  for (let k = 0; k < 10 && g.s.pending; k++) assert.ok(g.autoChoose());
  assert.equal(g.s.step, 'block', 'El combate espera los bloqueos del rival');
  return { g, vb, bear, blocker };
}
run('1.2 AI.chooseBlocks bloquea a Vinebred Brawler y declareBlockers lo acepta', () => {
  const { g, vb, blocker } = brawlerAttack();
  const map = AI.chooseBlocks(g, 1);
  assert.deepEqual(map[vb.uid], [blocker.uid], 'El único bloqueador posible bloquea a Vinebred Brawler');
  assert.equal(g.declareBlockers(1, map), true);
});
run('1.2 Rescate de la interfaz: AI.legalBlocks(g, 1, {}) es un bloqueo legal y sobrevive a Duel.restore', () => {
  const { g, vb, bear, blocker } = brawlerAttack();
  assert.equal(typeof AI.legalBlocks, 'function', 'AI.legalBlocks existe');
  assert.equal(g.declareBlockers(1, {}), false, 'Sin bloquear es ilegal (regla de engine-lote-086)');
  const g2 = roundTrip(g);
  const fixed = AI.legalBlocks(g2, 1, { [bear.uid]: [blocker.uid] });
  assert.deepEqual(fixed, { [vb.uid]: [blocker.uid] }, 'El bloqueador se pasa al atacante obligatorio');
  assert.equal(g2.declareBlockers(1, fixed), true);
});

/* ── 1.3 Turnos propios ────────────────────────────────────────────────────────────────── */
run('1.3 Run.ownTurns: turnos del jugador según quién empezó', () => {
  assert.equal(typeof Run.ownTurns, 'function');
  // Empieza el jugador: turnos globales 1,3,5… son suyos.
  assert.equal(Run.ownTurns(1, 0), 1);
  assert.equal(Run.ownTurns(9, 0), 5);
  assert.equal(Run.ownTurns(10, 0), 5);
  assert.equal(Run.ownTurns(11, 0), 6);
  // Empieza el rival: turnos globales 2,4,6… son del jugador.
  assert.equal(Run.ownTurns(1, 1), 0);
  assert.equal(Run.ownTurns(10, 1), 5);
  assert.equal(Run.ownTurns(11, 1), 5);
  assert.equal(Run.ownTurns(12, 1), 6);
  // Sin dato de quién empezó: como si empezara el jugador.
  assert.equal(Run.ownTurns(9), 5);
  assert.equal(Run.ownTurns(null), 0);
});
run('1.3 Victoria relámpago: se cumple en el 5.º turno propio y no en el 6.º', () => {
  const r = Run.create('doom', 9302);
  r.relics = ['rel_victoria_relampago'];
  r.node = r.map.nodes[0].id;
  const n = Run.node(r, r.node);
  const fast = l => l[0].startsWith('⚡ Victoria relámpago');
  const q5 = Run.quoteReward(r, n, true, 10, {}, 15, { first: 1 });     // rival empieza: 10 globales = 5 propios
  const line = q5.lines.find(fast);
  assert.ok(line, 'Con 5 turnos propios cobra Victoria relámpago');
  assert.equal(line[1], 200);
  assert.match(RELICS.rel_victoria_relampago.tx, /5\.º turno/);
  const q6 = Run.quoteReward(r, n, true, 11, {}, 15, { first: 0 });     // jugador empieza: 11 globales = 6 propios
  assert.ok(!q6.lines.some(fast), 'Con 6 turnos propios ya no');
  assert.ok(q6.lines.some(l => /Bono: Victoria relámpago \(tu 6\.º turno/.test(l[0])), 'El bono base cubre hasta el 6.º turno propio');
});
run('1.3 observeRunBoard guarda quién empezó (s.runRecords.first) y sobrevive a Duel.restore', () => {
  const g = new Duel({ seed: 5, first: 1, players: [{ name: 'A', deck: Array(40).fill(FOREST) }, { name: 'B', deck: Array(40).fill(MOUNTAIN), ai: true }] });
  g.keep();
  g.s.runRecords = {};
  g.observeRunBoard();
  assert.equal(g.s.runRecords.first, g.s.first);
  assert.equal(roundTrip(g).s.runRecords.first, g.s.first);
});

/* ── 1.4 / 1.5 Motor ───────────────────────────────────────────────────────────────────── */
run('1.4 Fanatic of Rhonas (Feroz) + Bosque + Pantano pagan Altar of the Goyf: jugable == se puede lanzar', () => {
  const g = lab();
  const fan = g.enter(0, g.mk('mox41b_c21_fanatic_of_rhonas'));
  const big = g.enter(0, g.mk('mox41b_vinebred_brawler'));          // fuerza 4: Fanatic da {V}{V}{V}{V}
  fan.sick = false; big.sick = false;
  const lands = [g.enter(0, g.mk(FOREST)), g.enter(0, g.mk('mtg_swamp'))];   // semilla Rush 448
  g.flush();
  const altar = g.mk('c21_altar_goyf');
  // Mano de la semilla 448: el pago guarda colores para estos hechizos y toma el maná verde del Fanatic.
  g.P(0).hand.push(altar, g.mk('mox41b_c21_no_one_left_behind'), g.mk('mox41b_c21_lhurgoyf'));
  assert.equal(g.playable(0, altar.uid), true, 'El motor la considera jugable');
  assert.equal(g.play(0, altar.uid, []), true, 'Y se puede lanzar de verdad');
  for (let k = 0; k < 10 && g.s.pending; k++) assert.ok(g.autoChoose());
  assert.ok(g.P(0).field.some(c => c.uid === altar.uid) || g.s.stack.some(x => x.card && x.card.uid === altar.uid), 'El Altar se lanzó');
  assert.equal(g.find(fan.uid).tapped, true, 'Fanatic se gira una sola vez');
  assert.ok(lands.some(l => g.find(l.uid).tapped), 'Las tierras pagan el resto');
});
run("1.5 Daño de Electro sin jugador durante el combate no rompe avCombatHit ('field')", () => {
  const g = lab();
  g._b2Combat = true;
  try {
    const src = { uid: 999, id: 'mox41_electro_assaulting_battery', instance: 1 };
    assert.doesNotThrow(() => g.damageToPlayer(1, 2, 0, src));
  } finally { g._b2Combat = false; }
  assert.equal(g.P(1).life, 18);
});
run('1.5 Glóin: la operación suelta tras pagar Rebatir se envuelve en una habilidad y aplica la incitación', () => {
  assert.ok(MR.lote093 && typeof MR.lote093.wrapQueued === 'function', 'MR.lote093.wrapQueued existe');
  const g = lab();
  const t = g.enter(1, g.mk(BEAR_CUB));
  const [item] = MR.lote093.wrapQueued([{ k: 'mech', a: 'l81GloinApplyGoad', targetUid: t.uid, goadPl: 0 }], 0);
  assert.equal(item.pl, 0);
  assert.ok(Array.isArray(item.ops) && item.ops.length === 1);
  const g2 = roundTrip(g);
  g2.q.unshift(item);
  assert.doesNotThrow(() => g2.flush());
  assert.equal(g2.find(t.uid).goadedBy, 0, 'La criatura queda incitada');
  // Una habilidad sin jugador en la cola ya no rompe la ventana de respuesta.
  const g3 = lab();
  assert.equal(g3.offerAbilityResponse55 ? g3.offerAbilityResponse55({ k: 'mech', a: 'x' }) : false, false);
});

/* ── Semillas Rush que antes lanzaban excepción ────────────────────────────────────────── */
const foes = Object.keys(FOES);
const rush = (id, t, seed) => {
  const f = FOES[id];
  const r = Run.rushEnemyDecks({ seed }, { id, tier: t, el: f.el, pack: f.pack, deck: expand(f.tiers[t]).filter(x => CARDS[x]),
    rushLandDeck: f.rushLandDecks && f.rushLandDecks[t] ? expand(f.rushLandDecks[t]) : null });
  return { deck: r.deck, landDeck: r.landDeck };
};
function seedDuel(s) {
  const a = foes[s % foes.length], b = foes[(s * 7 + 3) % foes.length], t = s % 3;
  return new Duel({ seed: s, first: s % 2, rush: true,
    players: [Object.assign(rush(a, t, s), { name: a, ai: true }), Object.assign(rush(b, t, s * 3), { name: b, ai: true })] });
}
const SEEDS = { 70: 'Vinebred Brawler (bloqueo ilegal)', 448: 'Altar of the Goyf (acción ilegal)', 487: 'Electro (field)', 1586: 'Glóin (field)' };
for (const [s, why] of Object.entries(SEEDS)) {
  run(`Semilla Rush ${s} — ${why}: el duelo IA termina sin excepción`, () => {
    const g = seedDuel(+s);
    AI.simulate(g, 60);
    assert.ok(g.s.winner === 0 || g.s.winner === 1 || g.s.turn >= 60, 'El duelo termina o agota el límite');
    const r = roundTrip(g);
    assert.equal(JSON.stringify(r.s), JSON.stringify(g.s), 'El estado final es serializable');
  });
}

const ok = results.filter(r => r[1]).length;
console.log('test_fase1_093: ' + ok + '/' + results.length + ' OK');
if (ok !== results.length) { process.exitCode = 1; if (require.main !== module) throw new Error('test_fase1_093 falló'); }
