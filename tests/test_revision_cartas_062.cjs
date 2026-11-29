const A = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, CARDS: C } = MR;

const NECRO = 'mox41b_c21_necrogoyf', DISA = 'c21_disa', CORAM = 'c21_coram';
const BLOOD = 'c21_bloodbraid', FAN = 'mox41b_c21_fanatic_of_rhonas', NAN = 'mox41b_c21_springheart_nantuko';
const BARROW = 'mox41b_c21_barrowgoyf', PYRO = 'mox41b_c21_pyrogoyf', POLY = 'mox41b_c21_polygoyf';
const NEST = 'mox41b_c21_tarmogoyf_nest', SOUL = 'mox41b_c21_the_soul_stone', MUT = 'mox41b_c21_mutable_explorer';
const SMASH = 'c6_025', VORTEX = 'mox41_c8_monstrous_vortex', RISHKAR = 'mox41_c8_rishkar_s_expertise';
const WARSTORM = 'mox41_warstorm_surge', VIGOR = 'mox41b_vigor', AUTO = 'c22_universal_automaton';
const MOON = 'c22_moonmist', PATH = 'c22_descendants_path', COLL = 'c22_colossal_collision';

const S = 'mtg_swamp', F = 'mtg_forest', M = 'mtg_mountain', I = 'mtg_island';
const E = 'col_fdn_227', Z = 'bt_zombie', BOLT = 'mox41_c11_lightning_bolt', CS = 'mox41_c10_counterspell';
const BURIED = 'mox41b_c21_buried_alive', SALVAGE = 'c21_grisly_salvage', LAZ = 'mox41_c10_lazotep_plating';
const GISA = 'mox41_c10_gisa_the_hellraiser', SCARAB = 'c35_scarab_god';
const BRUCE_DFC = 'c22_bruce_banner', BRUCE_HULK = 'c22_hulk_bruce_banner';
const DS_FIX = 'audit62_ds', XCREA_FIX = 'audit62_xcrea';
C[DS_FIX] = { ...C[E], id: DS_FIX, name: 'Atacante Doble', p: 2, t: 2, kw: ['double'] };
C[XCREA_FIX] = { ...C[BRUCE_HULK], id: XCREA_FIX, name: 'Coloso X', cost: 'VV', p: 5, t: 5, mech: { x: true } };

function duel() {
  const g = new Duel({ seed: 62, players: [{ name: 'A', deck: Array(50).fill(F) }, { name: 'B', deck: Array(50).fill(I) }] });
  g.keep(); g.s.active = 0; g.s.phase = 'main1'; g.P(0).hand = []; g.P(1).hand = [];
  return g;
}
const put = (g, id, pl = 0, options = {}) => g.enter(pl, g.mk(id), options);
const lands = (g, ids, pl = 0) => ids.map(id => put(g, id, pl));
const add = (g, zone, ids, pl = 0) => ids.map(id => { const c = g.mk(id); g.P(pl)[zone].push(c); return c; });
const setTop = (g, ids, pl = 0) => { g.P(pl).lib = []; return add(g, 'lib', ids.concat(Array(25).fill(pl === 0 ? F : I)), pl); };
const flush = g => { g.flush(); return g; };
function pick(g, want) {
  const q = g.s.pending;
  A.ok(q, 'Debe haber elección pendiente');
  const pred = typeof want === 'function' ? want : x => x.value === want;
  const i = q.choices.findIndex(c => !c.disabled && pred(c));
  A.ok(i >= 0, 'Opción no encontrada: ' + JSON.stringify(q.choices));
  A.ok(g.choose(i));
}

try {
  // 1. Necrogoyf: mantenimiento ANTES de robar (mano vacía no descarta la carta recién robada) + evento discard con Demencia
  {
    let g = duel(); put(g, NECRO); setTop(g, [BOLT], 0);
    g.startTurn(0); flush(g);
    A.equal(g.s.pending, null, 'Con mano vacía Necrogoyf no hace descartar la carta robada después');
    A.equal(g.P(0).hand.length, 1);
    g = duel(); lands(g, [S, S, F]);
    const events = [], emit = g.emit; g.emit = function (e) { events.push(e); return emit.call(this, e); };
    const [mad] = add(g, 'hand', [NECRO], 0);
    A.ok(g.discard(0, mad.uid, true));
    A.ok(events.some(e => e.t === 'exile' && e.uid === mad.uid) && events.some(e => e.t === 'discard' && e.uid === mad.uid));
  }

  // 2 & 7. Disa + Barrowgoyf: Disa encolada (Barrowgoyf elige Polygoyf antes) + 2 Tarmogoyf con Double Strike
  {
    let g = duel(); put(g, DISA); const bg = put(g, BARROW);
    setTop(g, [POLY], 0);
    g.avCombatHit(bg, 1, 1); flush(g);
    pick(g, true);
    A.ok(g.s.pending && g.s.pending.action.kind === 'l57BarrowPick', 'Barrowgoyf ofrece Polygoyf antes de que Disa lo retire');
    pick(g, x => x.id === POLY);
    A.ok(g.P(0).hand.some(c => c.id === POLY));
    // Double Strike: 2 pasos de daño de combate -> 2 fichas Tarmogoyf
    g = duel(); put(g, DISA); const ds = put(g, DS_FIX); ds.sick = false;
    A.ok(g.declareAttackers(0, [ds.uid]));
    g.s.step = 'tricks'; A.ok(g.combatDamage()); flush(g);
    A.equal(g.P(0).field.filter(c => c.id === 'c21t_tarmogoyf').length, 1);
    A.ok(g.combatDamage()); flush(g);
    A.equal(g.P(0).field.filter(c => c.id === 'c21t_tarmogoyf').length, 2);
  }

  // 3. Coram + Buried Alive (biblioteca -> cementerio permite lanzar)
  {
    const g = duel(); put(g, CORAM); lands(g, [S, S, S]);
    const [elf] = setTop(g, [E, E], 0);
    const [ba] = add(g, 'hand', [BURIED], 0);
    A.ok(g.play(0, ba.uid, []));
    pick(g, elf.uid); pick(g, null); flush(g);
    A.ok(g.gravePermission(0, elf), 'Coram permite lanzar criatura puesta en cementerio por Buried Alive');
  }

  // 4. Bloodbraid Challenger: carta rechazada se baraja junto con saltadas
  {
    const g = duel(); lands(g, [M, M, M, M, F]);
    const top = setTop(g, [F, F, F, BOLT], 0);
    const [bb] = add(g, 'hand', [BLOOD], 0);
    A.ok(g.play(0, bb.uid, [])); flush(g);
    A.equal(g.s.pending.action.kind, 'l57CascadeOrDiscover');
    A.equal(g.s.pending.action.skipped.length, 3);
    pick(g, 'bottom');
    A.ok(g.P(0).lib.some(x => x.uid === top[3].uid));
  }

  // 5. Fanatic of Rhonas: pago automático de {G}{G}{G}{G} con una sola fuente + dos habilidades de maná
  {
    const g = duel(); const fan = put(g, FAN); fan.sick = false;
    A.equal(g.abilities(fan).length, 2);
    A.equal(g.abilityOK(fan, g.abilities(fan)[1], 1), false);
    put(g, BRUCE_HULK);
    A.equal(g.abilityOK(fan, g.abilities(fan)[1], 1), true);
    A.ok(g.payment(0, MR.parseCost('VVVV')) !== null, 'Pago automático acepta 4 verdes de Fanatic con Feroz');
  }

  // 6. Springheart Nantuko Conceder: pasa por pila y abre ventana de Counterspell
  {
    const g = duel(); const elf = put(g, E); lands(g, [F, F]); lands(g, [I, I], 1);
    const [cs] = add(g, 'hand', [CS], 1);
    const [nan] = add(g, 'hand', [NAN], 0);
    A.ok(g.play(0, nan.uid, []));
    pick(g, elf.uid);
    A.ok(g.s.pending && g.s.pending.action.kind === 'col_counter_response', 'Conceder abre ventana de Counterspell');
    pick(g, x => x.value?.uid === cs.uid);
    A.ok(!g.find(nan.uid) && g.P(0).grave.some(x => x.uid === nan.uid));
  }

  // 8 & 16. Pyrogoyf y Warstorm Surge respetan playerHexproof (Lazotep Plating)
  {
    const g = duel(); add(g, 'grave', [F, BOLT], 0);
    lands(g, [I, I], 1); const [laz] = add(g, 'hand', [LAZ], 1);
    g.s.active = 1; A.ok(g.play(1, laz.uid, [])); flush(g); g.s.active = 0;
    put(g, PYRO); flush(g);
    A.ok(!g.s.pending.choices.some(c => c.value === 'P1'), 'Pyrogoyf excluye rival con antimaleficio');
    pick(g, 'P0');
    put(g, WARSTORM); put(g, BRUCE_HULK); flush(g);
    A.ok(!g.s.pending.choices.some(c => c.value === 'P1'), 'Warstorm Surge excluye rival con antimaleficio');
    pick(g, 'P0');
  }

  // 10. Tarmogoyf Nest en tierra rival: el rival obtiene y activa la habilidad
  {
    const g = duel(); const [oppLand] = lands(g, [F], 1); lands(g, [F, F], 1); g.s.active = 0;
    lands(g, [F, F, F], 0); const [nest] = add(g, 'hand', [NEST], 0);
    A.ok(g.play(0, nest.uid, [oppLand.uid])); flush(g);
    const ab = g.abilities(oppLand).find(a => a.l62NestHost);
    A.ok(ab, 'La tierra rival encantada recibe la habilidad');
    const idx = g.abilities(oppLand).findIndex(a => a.l62NestHost);
    A.ok(g.useAbility(1, oppLand, idx));
    A.ok(g.P(1).field.some(c => c.id === 'c21t_tarmogoyf'));
  }

  // 11. The Soul Stone: mantenimiento antes de robar + ficha exiliada desaparece del exilio
  {
    const g = duel(); const stone = put(g, SOUL); lands(g, [S, S, S, S, S, S, S]);
    const tok = put(g, Z, 0, { token: true });
    A.ok(g.useAbility(0, stone, 0)); pick(g, tok.uid);
    A.ok(stone.harnessed && !g.P(0).exile.some(x => x.uid === tok.uid), 'Ficha exiliada no queda almacenada en exile');
    const [dead] = add(g, 'grave', [E], 0);
    g.startTurn(0); flush(g);
    A.equal(g.P(0).hand.length, 0, 'Mantenimiento de Soul Stone ocurre antes de robar');
    pick(g, dead.uid);
    A.ok(g.find(dead.uid) && g.P(0).hand.length === 1);
  }

  // 12. Mutable Explorer (Mutavault) + Gisa (+1/+1 a Zombis) = 3/3
  {
    const g = duel(); put(g, GISA); put(g, MUT); flush(g);
    const mv = g.P(0).field.find(c => c.id === 'c21t_mutavault');
    mv.tapped = false; mv.sick = false; lands(g, [F]);
    A.ok(g.useAbility(0, mv, 0));
    A.equal(g.stats(mv).p, 3); A.equal(g.stats(mv).t, 3);
  }

  // 13. HULK SMASH! no es lanzable con el campo vacío
  {
    const g = duel(); lands(g, [M, M]);
    const [hs] = add(g, 'hand', [SMASH], 0);
    A.equal(g.playable(0, hs.uid), false);
  }

  // 14. Monstrous Vortex: lee MV con X en pila
  {
    const g = duel(); put(g, VORTEX);
    const [hit5] = setTop(g, [BRUCE_HULK], 0); // MV 5
    const [xCard] = add(g, 'hand', [XCREA_FIX], 0);
    g.afterCast(0, { card: xCard, x: 3 }); flush(g);
    A.ok(g.s.pending && g.s.pending.action.card.uid === hit5.uid, 'Descubrir usa MV 2+3=5 incluyendo X');
  }

  // 15. Rishkar's Expertise: no ofrece Counterspell con pila vacía y no pierde la carta
  {
    const g = duel(); put(g, BRUCE_HULK); lands(g, [F, F, F, F, F, F]);
    const [cs] = add(g, 'hand', [CS], 0);
    setTop(g, [F, F, F, F, F, F, F], 0);
    const [rk] = add(g, 'hand', [RISHKAR], 0);
    A.ok(g.play(0, rk.uid, [])); flush(g);
    A.equal(g.s.pending, null, 'No ofrece Counterspell con pila vacía');
    A.ok(g.P(0).hand.some(x => x.uid === cs.uid), 'Counterspell permanece en la mano');
  }

  // 17. Vigor: se baraja desde Grisly Salvage
  {
    const g = duel(); lands(g, [S, F]);
    const [vig, elf] = setTop(g, [VIGOR, E, F, F, F], 0);
    const [sal] = add(g, 'hand', [SALVAGE], 0);
    A.ok(g.play(0, sal.uid, [])); flush(g);
    pick(g, elf.uid); flush(g);
    A.ok(!g.P(0).grave.some(x => x.uid === vig.uid) && g.P(0).lib.some(x => x.uid === vig.uid));
  }

  // 18. Universal Automaton: copia 4/4 Zombi de The Scarab God no es Elfo
  {
    const g = duel();
    const copy = g.cpMake(0, AUTO, 1, { base: { p: 4, t: 4 }, replaceTypes: ['Zombi'], creature: true, el: 'N', copiable: true }, true)[0];
    A.equal(g.hasType(copy, 'Zombi'), true);
    A.equal(g.hasType(copy, 'Elfo'), false);
  }

  // 19. Moonmist: Bruce Banner transformado vuelve a su cara frontal al morir
  {
    const g = duel(); lands(g, [F, F]);
    const bruce = put(g, BRUCE_DFC, 0);
    const [mm] = add(g, 'hand', [MOON], 0);
    A.ok(g.play(0, mm.uid, [])); flush(g);
    A.equal(bruce.id, 'c22_bruce_banner__b');
    g.die([bruce]);
    A.equal(g.P(0).grave.find(x => x.uid === bruce.uid)?.id, BRUCE_DFC);
  }

  // 20. Descendants' Path: dispara en mantenimiento ANTES de robar
  {
    const g = duel(); put(g, PATH); put(g, E);
    const [topElf, secondBolt] = setTop(g, [E, BOLT], 0);
    g.startTurn(0); flush(g);
    A.equal(g.P(0).hand.length, 0, 'Revela antes de robar');
    A.equal(g.s.pending.action.card.uid, topElf.uid);
    pick(g, 'cast');
    A.ok(g.find(topElf.uid) && g.P(0).hand.some(x => x.uid === secondBolt.uid));
  }

  // 21. Colossal Collision: CR 608.2b si la criatura rival sale antes de resolver, la propia igual gana +1/+1
  {
    const g = duel(); lands(g, [F, F, F, F]);
    const own = put(g, E, 0), foe = put(g, E, 1);
    const [cc] = add(g, 'hand', [COLL], 0);
    // Poner en pila y matar foe antes de resolver
    g.s.stack = g.s.stack || [];
    g.s.stack.push({ pl: 0, card: cc, zone: 'hand', targets: [own.uid, foe.uid], priorityPassed: true });
    g.P(0).hand = g.P(0).hand.filter(x => x.uid !== cc.uid);
    g.die([foe]);
    g.runStack();
    A.equal(own.counters, 1, 'La criatura propia sigue recibiendo +1/+1 si la rival dejó de ser legal');
  }
} finally {
  delete C[DS_FIX];
  delete C[XCREA_FIX];
}
console.log('Revisión v0.2.62 (saneamiento 057) · 20/20 discrepancias superaron sus pruebas de regresión');
