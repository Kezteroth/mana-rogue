const A = require('node:assert/strict');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const { Duel, CARDS: C } = MR, cases = new Map();

const NECRO = 'mox41b_c21_necrogoyf', DISA = 'c21_disa', CORAM = 'c21_coram';
const BLOOD = 'c21_bloodbraid', FAN = 'mox41b_c21_fanatic_of_rhonas', NAN = 'mox41b_c21_springheart_nantuko';
const BARROW = 'mox41b_c21_barrowgoyf', PYRO = 'mox41b_c21_pyrogoyf', POLY = 'mox41b_c21_polygoyf';
const NEST = 'mox41b_c21_tarmogoyf_nest', SOUL = 'mox41b_c21_the_soul_stone', MUT = 'mox41b_c21_mutable_explorer';
const SMASH = 'c6_025', VORTEX = 'mox41_c8_monstrous_vortex', RISHKAR = 'mox41_c8_rishkar_s_expertise';
const WARSTORM = 'mox41_warstorm_surge', VIGOR = 'mox41b_vigor', AUTO = 'c22_universal_automaton';
const MOON = 'c22_moonmist', PATH = 'c22_descendants_path', COLL = 'c22_colossal_collision';
const ESCAPE = 'c22_escape_to_the_wilds', GERM = 'c22_germination_practicum';
const BRUCE_HULK = 'c22_hulk_bruce_banner', GAMMA_HULK = 'c22_hulk_gamma_goliath';

const S = 'mtg_swamp', F = 'mtg_forest', M = 'mtg_mountain', I = 'mtg_island';
const E = 'col_fdn_227', Z = 'bt_zombie', GRIM = 'mtg_grimgrin_corpse_born';
const BOLT = 'mox41_c11_lightning_bolt', CS = 'mox41_c10_counterspell', ART = 'c21_maskwood_nexus';
const BRUCE_DFC = 'c22_bruce_banner';
const HEX = 'audit57_hex', WOLF = 'audit57_wolf', IND_ART = 'audit57_ind_art';
const fixtures = [HEX, WOLF, IND_ART];
C[HEX] = { ...C[E], id: HEX, name: 'Elfo Antimaleficio', kw: ['hexproof'] };
C[WOLF] = { ...C[E], id: WOLF, name: 'Lobo de Prueba', types: ['Lobo'], sub: 'Lobo', p: 3, t: 3 };
C[IND_ART] = { ...C[ART], id: IND_ART, name: 'Artefacto Indestructible', kw: ['indestructible'] };

function check(id, fn) { A.ok(C[id] && !cases.has(id), id); cases.set(id, fn); }
function duel() {
  const g = new Duel({ seed: 57, players: [{ name: 'A', deck: Array(50).fill(F) }, { name: 'B', deck: Array(50).fill(I) }] });
  g.keep(); g.s.active = 0; g.s.phase = 'main1'; g.P(0).hand = []; g.P(1).hand = [];
  return g;
}
const put = (g, id, pl = 0, options = {}) => g.enter(pl, g.mk(id), options);
const lands = (g, ids, pl = 0) => ids.map(id => put(g, id, pl));
const add = (g, zone, ids, pl = 0) => ids.map(id => { const c = g.mk(id); g.P(pl)[zone].push(c); return c; });
const setTop = (g, ids, pl = 0) => { g.P(pl).lib = []; return add(g, 'lib', ids.concat(Array(25).fill(pl === 0 ? F : I)), pl); };
const flush = g => { g.flush(); return g; };
const cast = (g, id, pl = 0, tt = []) => { const [c] = add(g, 'hand', [id], pl); A.ok(g.play(pl, c.uid, tt)); return c; };
const use = (g, c, k = 0) => g.useAbility(c.pl, c, k);
function pick(g, want) {
  const q = g.s.pending;
  A.ok(q, 'Debe haber una elección pendiente');
  const pred = typeof want === 'function' ? want : x => x.value === want;
  const i = q.choices.findIndex(c => !c.disabled && pred(c));
  A.ok(i >= 0, 'Opción no encontrada: ' + JSON.stringify(q.choices));
  A.ok(g.choose(i));
}
function saveRestore(g) { return Duel.restore(JSON.parse(JSON.stringify(g.s))); }
function end(g) { g.s.phase = 'main2'; A.ok(g.endTurn(g.s.active)); }
function capture(g) {
  const events = [], emit = g.emit;
  g.emit = function (e) { events.push(e); return emit.call(this, e); };
  return events;
}

// 1. Necrogoyf
check(NECRO, id => {
  let g = duel();
  add(g, 'grave', [E, GRIM], 0); add(g, 'grave', [E], 1);
  const n = put(g, id);
  A.equal(g.stats(n).p, 3); A.equal(g.stats(n).t, 4);
  // Upkeep discard for active player
  const [h1, h2] = add(g, 'hand', [F, S], 0);
  g.finishStartTurn(0); flush(g);
  g = saveRestore(g);
  pick(g, h1.uid);
  A.ok(g.P(0).grave.some(x => x.uid === h1.uid) && g.P(0).hand.some(x => x.uid === h2.uid));
  // Madness {1}{B}{B}: discard into exile, cast for {1}{B}{B}
  g = duel(); lands(g, [S, S, F]);
  const [mad] = add(g, 'hand', [id], 0);
  A.ok(g.discard(0, mad.uid, true)); flush(g);
  A.ok(g.P(0).exile.some(x => x.uid === mad.uid), 'Demencia exilia al descartar');
  pick(g, 'cast');
  A.ok(g.find(mad.uid), 'Necrogoyf lanzado por Demencia {1}{B}{B}');
  // Madness declined -> goes to graveyard (and triggers Disa if present)
  g = duel(); put(g, DISA); lands(g, [S, S, F]);
  const [mad2] = add(g, 'hand', [id], 0);
  A.ok(g.discard(0, mad2.uid, true)); flush(g);
  pick(g, 'grave');
  A.ok(g.find(mad2.uid), 'Al declinar Demencia va al cementerio y Disa lo pone en el campo');
});

// 2. Disa the Restless
check(DISA, id => {
  const g = duel();
  put(g, id);
  // Countered Lhurgoyf permanent from stack -> graveyard -> battlefield
  const [goyf] = add(g, 'hand', [POLY], 0);
  g.sendSpellAway({ pl: 0, card: goyf }, true);
  A.ok(g.find(goyf.uid), 'Lhurgoyf contrarrestado entra al campo con Disa');
  // Lhurgoyf dying from battlefield must NOT return via Disa
  const died = g.find(goyf.uid);
  g.die([died]);
  A.ok(!g.find(goyf.uid) && g.P(0).grave.some(x => x.uid === goyf.uid));
  // Combat damage to opponent creates Tarmogoyf token once per combat step
  const a1 = put(g, E), a2 = put(g, E);
  a1.sick = false; a2.sick = false;
  g.avCombatHit(a1, 1, 1); g.avCombatHit(a2, 1, 1);
  A.equal(g.P(0).field.filter(c => c.id === 'c21t_tarmogoyf').length, 1);
});

// 3. Coram, the Undertaker
check(CORAM, id => {
  const g = duel();
  const coram = put(g, id);
  add(g, 'grave', [BRUCE_HULK], 1); // 7/4 in opponent's grave
  // +X/+0 active on BOTH your turn AND opponent's turn
  A.equal(g.stats(coram).p, 7);
  g.s.active = 1;
  A.equal(g.stats(coram).p, 7, 'Coram mantiene +X/+0 en turno rival');
  g.s.active = 0;
  // Discarded card from hand is NOT playable via Coram
  const [disc] = add(g, 'hand', [E], 0);
  g.discard(0, disc.uid, true);
  A.equal(g.gravePermission(0, disc), false);
  // Attacking mills 1 from each player; can play 1 land AND cast 1 spell from milled cards (including opponent's)
  coram.sick = false;
  setTop(g, [F], 0);
  setTop(g, [E], 1);
  g.s.phase = 'main1';
  A.ok(g.declareAttackers(0, [coram.uid]));
  g.s.phase = 'main2';
  const milledLand = g.P(0).grave.find(x => x.id === F);
  const milledOppElf = g.P(1).grave.find(x => x.id === E);
  A.ok(milledLand && milledOppElf);
  A.ok(g.castGrave(0, milledLand.uid), 'Juega tierra molida este turno');
  A.ok(g.find(milledLand.uid));
  lands(g, [F]);
  A.ok(g.canCastGrave(0, milledOppElf.uid), 'Puede lanzar hechizo molido del cementerio rival tras jugar tierra');
  A.ok(g.castGrave(0, milledOppElf.uid));
  A.ok(g.find(milledOppElf.uid));
});

// 4. Bloodbraid Challenger
check(BLOOD, id => {
  // Cascade: exiles until nonland MV < 5, offers cast or bottom
  let g = duel();
  lands(g, [M, M, M, M, F]);
  const [landTop, boltTop] = setTop(g, [F, BOLT], 0);
  cast(g, id); flush(g);
  A.ok(g.s.pending && g.s.pending.action.kind === 'l57CascadeOrDiscover');
  pick(g, 'cast');
  pick(g, 'P1');
  A.equal(g.P(1).life, 17, 'Cascada lanza Lightning Bolt con objetivo');
  A.ok(g.P(0).lib.some(x => x.uid === landTop.uid));
  // Escape: requires exiling 3 other chosen cards + paying {3}{R}{G}, triggers Cascade
  g = duel();
  lands(g, [M, M, M, M, F]);
  const [bb, g1, g2, g3] = add(g, 'grave', [id, F, S, I], 0);
  setTop(g, [E], 0);
  A.ok(g.castGrave(0, bb.uid));
  pick(g, g1.uid); pick(g, g2.uid); pick(g, g3.uid); flush(g);
  pick(g, 'bottom'); // decline cascade
  A.ok(g.find(bb.uid), 'Bloodbraid escapa al campo');
  A.equal(g.P(0).exile.filter(x => [g1.uid, g2.uid, g3.uid].includes(x.uid)).length, 3);
});

// 5. Fanatic of Rhonas
check(FAN, id => {
  const g = duel();
  const fan = put(g, id); fan.sick = false;
  // Without power 4+: adds {G} (1)
  const src1 = g.manaSources(0).find(x => x.uid === fan.uid);
  A.equal(src1.colors, 'V'); A.equal(src1.n, 1);
  A.ok(use(g, fan, 0));
  A.equal(g.P(0).manaPool.V, 1);
  // With power 4+: adds {G}{G}{G}{G} (4)
  fan.tapped = false; g.P(0).manaPool = {};
  put(g, BRUCE_HULK);
  const srcs4 = g.manaSources(0).filter(x => x.uid === fan.uid || String(x.uid).startsWith('cpMana:' + fan.uid + ':'));
  A.equal(srcs4.length, 4); A.ok(srcs4.every(x => x.colors === 'V'));
  A.ok(use(g, fan, 1));
  A.equal(g.P(0).manaPool.V, 4);
  // Eternalize {2}{G}{G} from graveyard -> 4/4 black Zombie Snake Druid token
  g.die([fan]);
  lands(g, [F, F, F, F]);
  const gAb = g.b2GraveAbilities(0, fan.uid).find(x => x.k === 902);
  A.ok(gAb);
  A.ok(g.b2UseGrave(0, fan.uid, 902));
  const tok = g.P(0).field.find(c => c.id === 'c21t_fanatic_rhonas');
  A.ok(tok && tok.token && g.stats(tok).p === 4 && g.stats(tok).t === 4 && g.hasType(tok, 'Zombi'));
  A.ok(g.P(0).exile.some(x => x.uid === fan.uid));
});

// 6. Springheart Nantuko
check(NAN, id => {
  const g = duel();
  const elf = put(g, E);
  lands(g, [F, F, F, F]);
  const [nanCard] = add(g, 'hand', [id], 0);
  A.ok(g.play(0, nanCard.uid, []));
  // Choose Bestow onto elf
  pick(g, elf.uid);
  const nanPerm = g.find(nanCard.uid);
  A.ok(nanPerm && !g.isCreature(nanPerm) && g.permanentType(nanPerm, 'enchantment'));
  A.equal(g.stats(elf).p, 2); A.equal(g.stats(elf).t, 2);
  // Landfall: pay {1}{G} to copy enchanted creature
  put(g, F); flush(g);
  pick(g, 'copy');
  A.ok(g.P(0).field.some(c => c.token && c.id === E), 'Crea ficha copia de la criatura encantada');
  // Landfall declining copy -> 1/1 green Insect token
  put(g, F); flush(g);
  pick(g, 'insect');
  A.ok(g.P(0).field.some(c => c.token && c.id === 'c21t_insect'));
  // If enchanted creature dies, Nantuko becomes a 1/1 creature again
  g.die([elf]);
  A.ok(g.isCreature(nanPerm) && g.stats(nanPerm).p === 1 && g.stats(nanPerm).t === 1);
});

// 7. Barrowgoyf
check(BARROW, id => {
  let g = duel();
  add(g, 'grave', [F, BOLT], 0); // land + instant = 2 types -> 2/3
  const bg = put(g, id);
  A.equal(g.stats(bg).p, 2); A.equal(g.stats(bg).t, 3);
  A.ok(g.kw(bg, 'deathtouch') && g.kw(bg, 'lifelink'));
  // Decline optional mill
  setTop(g, [E, F], 0);
  const libBefore = g.P(0).lib.length;
  g.avCombatHit(bg, 1, 2); flush(g);
  pick(g, null);
  A.equal(g.P(0).lib.length, libBefore, 'Puede declinar moler');
  // Accept mill and pick milled creature to hand
  g.avCombatHit(bg, 1, 2); flush(g);
  pick(g, true);
  const milledElf = g.P(0).grave.find(x => x.id === E);
  A.ok(milledElf);
  pick(g, milledElf.uid);
  A.ok(g.P(0).hand.some(x => x.uid === milledElf.uid));
});

// 8. Pyrogoyf
check(PYRO, id => {
  const g = duel();
  add(g, 'grave', [F, BOLT, E], 0); // 3 types -> 3/4
  const hex = put(g, HEX, 1), ownElf = put(g, E, 0);
  const pyro = put(g, id); flush(g);
  // Any target includes opponent, own creature, own player, and excludes opponent hexproof
  const vals = g.s.pending.choices.map(c => c.value);
  A.ok(vals.includes('P1') && vals.includes('P0') && vals.includes(ownElf.uid) && !vals.includes(hex.uid));
  pick(g, 'P1');
  A.equal(g.P(1).life, 17);
  // Another Lhurgoyf entering triggers Pyrogoyf
  put(g, POLY); flush(g);
  pick(g, ownElf.uid);
  A.ok(!g.find(ownElf.uid));
});

// 9. Polygoyf (Comprobada)
check(POLY, id => {
  const g = duel();
  add(g, 'grave', [F, BOLT, E, ART], 0); // 4 types -> 4/5
  const poly = put(g, id);
  A.equal(g.stats(poly).p, 4); A.equal(g.stats(poly).t, 5);
  A.ok(g.kw(poly, 'trample') && g.hasType(poly, 'Lhurgoyf'));
  // Myriad in 1v1 creates 0 tokens (no other opponents besides defending player)
  poly.sick = false; g.s.phase = 'main1';
  A.ok(g.declareAttackers(0, [poly.uid]));
  A.equal(g.P(0).field.filter(c => c.token).length, 0);
});

// 10. Tarmogoyf Nest
check(NEST, id => {
  let g = duel();
  // Kindred Enchantment — Lhurgoyf Aura
  A.ok(C[id].cardTypes.includes('kindred') && C[id].cardTypes.includes('enchantment'));
  A.ok(C[id].types.includes('Lhurgoyf') && C[id].types.includes('Aura'));
  // Cannot cast with no lands on battlefield
  const [nestHand] = add(g, 'hand', [id], 0);
  A.equal(g.legal(0, C[id], 0, []).length, 0);
  const [l1, l2, l3] = lands(g, [F, F, F]);
  A.ok(g.play(0, nestHand.uid, [l1.uid]));
  const nestPerm = g.find(nestHand.uid);
  A.equal(nestPerm.attachedTo, l1.uid);
  // Untap and activate {1}{G}, tap enchanted land -> creates Tarmogoyf token
  l1.tapped = false; l2.tapped = false; l3.tapped = false;
  A.ok(use(g, nestPerm, 0));
  A.ok(l1.tapped && g.P(0).field.some(c => c.id === 'c21t_tarmogoyf'));
  // Disa puts milled Tarmogoyf Nest onto battlefield because it is a Lhurgoyf permanent
  g = duel(); put(g, DISA); const [host] = lands(g, [F]);
  setTop(g, [id], 0); g.mill(0, 1); flush(g);
  A.ok(g.P(0).field.some(c => c.id === id && c.attachedTo === host.uid));
});

// 11. The Soul Stone
check(SOUL, id => {
  const g = duel();
  const stone = put(g, id);
  // Manual mana floating {B}
  A.deepEqual(g.floatLandColors(0, stone.uid), ['N']);
  A.ok(g.floatLand(0, stone.uid, 'N'));
  A.equal(g.P(0).manaPool.N, 1);
  // Harness: cancel before paying/tapping leaves stone untapped and creature intact
  stone.tapped = false; g.P(0).manaPool = {};
  lands(g, [S, S, S, S, S, S, S]);
  const sac = put(g, E);
  A.ok(use(g, stone, 0));
  pick(g, null);
  A.ok(!stone.tapped && !stone.harnessed && g.find(sac.uid));
  // Harness confirming exile
  A.ok(use(g, stone, 0));
  pick(g, sac.uid);
  A.ok(stone.tapped && stone.harnessed && !g.find(sac.uid) && g.P(0).exile.some(x => x.uid === sac.uid));
  // Upkeep ∞ reanimates target creature from graveyard
  const [dead] = add(g, 'grave', [GRIM], 0);
  g.finishStartTurn(0); flush(g);
  pick(g, dead.uid);
  A.ok(g.find(dead.uid));
});

// 12. Mutable Explorer
check(MUT, id => {
  const g = duel();
  A.ok(g.cardHasType(0, C[id], 'Elfo') && g.cardHasType(0, C[id], 'Lhurgoyf'));
  put(g, id); flush(g);
  const mv = g.P(0).field.find(c => c.id === 'c21t_mutavault');
  A.ok(mv && mv.token && mv.tapped);
  mv.tapped = false; mv.sick = false;
  lands(g, [F]);
  A.ok(use(g, mv, 0));
  A.ok(g.isCreature(mv) && g.permanentType(mv, 'land'));
  A.equal(g.stats(mv).p, 2); A.equal(g.stats(mv).t, 2);
  // Counters do NOT double-count
  g.addCounters(mv, 2);
  A.equal(g.stats(mv).p, 4); A.equal(g.stats(mv).t, 4);
  // Has ALL creature types while animated
  A.ok(g.hasType(mv, 'Elfo') && g.hasType(mv, 'Trasgo') && g.hasType(mv, 'Lhurgoyf'));
});

// 13. HULK SMASH!
check(SMASH, id => {
  // Without teamwork: choose mode 1 (artifact) or mode 2 (bite), respecting indestructible
  let g = duel();
  lands(g, [M, M]);
  const indArt = put(g, IND_ART, 1), normArt = put(g, ART, 1);
  const own = put(g, E, 0), foe = put(g, GRIM, 1);
  cast(g, id); flush(g);
  pick(g, 'art'); pick(g, indArt.uid);
  A.ok(g.find(indArt.uid), 'Artefacto indestructible sobrevive');
  // With teamwork 4: both modes!
  g = duel();
  lands(g, [M, M]);
  const art2 = put(g, ART, 1), big = put(g, BRUCE_HULK, 0), foe2 = put(g, GRIM, 1);
  cast(g, id);
  // Teamwork prompt
  pick(g, true); flush(g);
  pick(g, art2.uid);
  pick(g, big.uid);
  pick(g, foe2.uid);
  A.ok(!g.find(art2.uid) && !g.find(foe2.uid));
});

// 14. Monstrous Vortex
check(VORTEX, id => {
  const g = duel();
  put(g, id);
  lands(g, [M, M, M, M, M, F]);
  // Creature with power < 5 does NOT trigger Discover
  setTop(g, [BOLT], 0);
  cast(g, E); flush(g);
  A.equal(g.s.pending, null);
  // Creature with power >= 5 (7/4, MV 5) triggers Discover 5
  const [landTop, boltTop] = setTop(g, [F, BOLT], 0);
  cast(g, BRUCE_HULK); flush(g);
  A.ok(g.s.pending && g.s.pending.action.kind === 'l57CascadeOrDiscover');
  pick(g, 'hand');
  A.ok(g.P(0).hand.some(x => x.uid === boltTop.uid), 'Descubrir permite poner en mano');
  A.ok(g.P(0).lib.some(x => x.uid === landTop.uid));
});

// 15. Rishkar's Expertise
check(RISHKAR, id => {
  const g = duel();
  put(g, BRUCE_HULK); // power 7 -> draws 7 (no cap at 5!)
  lands(g, [F, F, F, F, F, F]);
  setTop(g, [BOLT, F, F, F, F, F, F], 0);
  cast(g, id); flush(g);
  A.equal(g.P(0).hand.length, 7, 'Roba 7 cartas sin tope de 5');
  const bolt = g.P(0).hand.find(x => x.id === BOLT);
  pick(g, bolt.uid);
  pick(g, 'P1');
  A.equal(g.P(1).life, 17, 'Lanza gratis hechizo MV <= 5 desde la mano');
});

// 16. Warstorm Surge
check(WARSTORM, id => {
  const g = duel();
  put(g, id);
  const foe = put(g, GRIM, 1), hex = put(g, HEX, 1);
  put(g, BRUCE_HULK, 0); flush(g);
  const vals = g.s.pending.choices.map(c => c.value);
  A.ok(vals.includes(foe.uid) && vals.includes('P1') && !vals.includes(hex.uid));
  pick(g, foe.uid);
  A.ok(!g.find(foe.uid), 'Warstorm Surge puede hacer objetivo a criatura');
});

// 17. Vigor
check(VIGOR, id => {
  const g = duel();
  const vig = put(g, id), elf = put(g, E);
  // Prevents damage to OTHER creature and adds +1/+1 counters
  g.hurt(elf, 3, false, 1, null);
  A.equal(elf.damage, 0); A.equal(elf.counters, 3);
  // Does NOT prevent damage to Vigor itself
  g.hurt(vig, 2, false, 1, null);
  A.equal(vig.damage, 2);
  // Put into graveyard from anywhere -> shuffles into owner's library
  g.die([vig]); flush(g);
  A.ok(!g.P(0).grave.some(x => x.uid === vig.uid) && g.P(0).lib.some(x => x.uid === vig.uid));
});

// 18. Universal Automaton
check(AUTO, id => {
  const g = duel();
  A.equal(C[id].changeling, true);
  A.ok(g.cardHasType(0, C[id], 'Lhurgoyf') && g.cardHasType(0, C[id], 'Trasgo') && g.cardHasType(0, C[id], 'Elfo'));
  const a = put(g, id);
  A.ok(g.hasType(a, 'Zombi') && g.hasType(a, 'Gamma') && g.permanentType(a, 'artifact'));
});

// 19. Moonmist
check(MOON, id => {
  const g = duel();
  lands(g, [F, F]);
  const bruce = put(g, BRUCE_DFC, 0);
  const elf = put(g, E, 0), wolf = put(g, WOLF, 0);
  cast(g, id); flush(g);
  A.equal(bruce.id, 'c22_bruce_banner__b', 'Transforma Humano de doble cara');
  // Combat damage prevented for non-Wolf/Werewolf, NOT prevented for Wolf
  g._b2Combat = true;
  try {
    g.damageToPlayer(1, 5, 0, elf);
    A.equal(g.P(1).life, 20, 'Daño de combate de no-Lobo prevenido');
    g.damageToPlayer(1, 3, 0, wolf);
    A.equal(g.P(1).life, 17, 'Daño de combate de Lobo NO prevenido');
  } finally { g._b2Combat = false; }
});

// 20. Descendants' Path
check(PATH, id => {
  const g = duel(), events = capture(g);
  put(g, id); put(g, E); // Elf on field
  const [matchElf] = setTop(g, [E], 0);
  g.finishStartTurn(0); flush(g);
  A.ok(events.some(e => e.t === 'reveal' && e.ids.includes(E)));
  // Can cast for free
  pick(g, 'cast');
  A.ok(g.find(matchElf.uid));
  // Non-matching card goes to bottom
  const [nonMatch] = setTop(g, [BOLT], 0);
  g.finishStartTurn(0); flush(g);
  A.equal(g.P(0).lib[g.P(0).lib.length - 1].uid, nonMatch.uid);
});

// 21. Colossal Collision
check(COLL, id => {
  // Cast with two targets ['own', 'opp']: +1/+1 counter then deals new power to opp creature
  let g = duel();
  lands(g, [F, F, F, F]);
  const own = put(g, E, 0), foe = put(g, WOLF, 1); // 1/1 -> 2/2 deals 2 to 3/3
  A.deepEqual(g.legal(0, C[id], 0, []), [own.uid]);
  A.deepEqual(g.legal(0, C[id], 1, [own.uid]), [foe.uid]);
  cast(g, id, 0, [own.uid, foe.uid]); flush(g);
  A.equal(own.counters, 1); A.equal(foe.damage, 2);
  // Basic landcycling {2}
  g = duel(); lands(g, [F, F]);
  const [topBasic] = setTop(g, [S], 0);
  const [cc] = add(g, 'hand', [id], 0);
  A.ok(g.canCycle(0, cc.uid));
  A.ok(g.cycle(0, cc.uid));
  pick(g, topBasic.uid);
  A.ok(g.P(0).hand.some(x => x.uid === topBasic.uid) && g.P(0).grave.some(x => x.uid === cc.uid));
});

// 22. Escape to the Wilds
check(ESCAPE, id => {
  const g = duel();
  lands(g, [F, F, F, M, M]);
  const top5 = setTop(g, [F, E, S, F, F], 0);
  cast(g, id); flush(g);
  // Exiled 5 cards
  A.equal(g.P(0).exile.filter(x => top5.some(t => t.uid === x.uid)).length, 5);
  // Can play 2 lands this turn (1 normal + 1 additional from Escape)
  const [h1, h2] = add(g, 'hand', [F, F], 0);
  A.ok(g.play(0, h1.uid));
  A.ok(g.play(0, h2.uid), 'Tierra adicional funciona en este turno');
  // Exiled cards remain playable on YOUR next turn (after opponent's turn ends)
  end(g); // -> opponent turn (turn 2)
  end(g); // -> your next turn (turn 3)
  const exElf = g.P(0).exile.find(x => x.id === E);
  A.ok(exElf && exElf.playUntil >= g.s.turn, 'Cartas exiliadas siguen jugables en tu próximo turno');
  end(g); // -> end of your next turn expires them
  A.ok(exElf.playUntil < g.s.turn, 'Expiran al terminar tu próximo turno');
});

// 23. Germination Practicum
check(GERM, id => {
  const g = duel();
  lands(g, [F, F, F, F, F]);
  const elf = put(g, E);
  const sp = cast(g, id); flush(g);
  A.equal(elf.counters, 2);
  A.ok(g.P(0).exile.some(x => x.uid === sp.uid), 'Paradigma exilia el conjuro al resolver');
  // Next turn: Paradigm offers optional free copy
  g.finishStartTurn(0); flush(g);
  pick(g, true);
  A.equal(elf.counters, 4, 'Copia de Paradigma pone otros dos contadores +1/+1');
  // Declining copy works
  g.finishStartTurn(0); flush(g);
  pick(g, null);
  A.equal(elf.counters, 4);
});

// 24. Hulk, Bruce Banner (Comprobada)
check(BRUCE_HULK, id => {
  const g = duel();
  const h = put(g, id);
  A.equal(g.stats(h).p, 7); A.equal(g.stats(h).t, 4);
  A.ok(g.kw(h, 'trample') && C[id].legendary && g.hasType(h, 'Gamma') && g.hasType(h, 'Héroe'));
  // Legend rule when a second enters (asks which to keep)
  put(g, id); flush(g);
  if (g.s.pending) pick(g, x => x.value === h.uid || x.value != null);
  A.equal(g.P(0).field.filter(c => c.id === id).length, 1);
});

// 25. Hulk, Gamma Goliath (Comprobada)
check(GAMMA_HULK, id => {
  const g = duel();
  const h = put(g, id);
  A.ok(g.kw(h, 'reach') && g.kw(h, 'trample') && g.stats(h).p === 6 && g.stats(h).t === 5);
  const ab = g.abilities(h)[0];
  // Cost reduced by {3}{R}{G} on turn entered -> {3}
  const cSame = g.abilityCost(h, ab);
  A.equal(cSame.g, 3); A.deepEqual(cSame.c, []);
  lands(g, [F, F, F]);
  A.ok(use(g, h, 0)); flush(g);
  A.equal(h.counters, 5);
  // Cannot activate a second time
  lands(g, [F, F, F]);
  A.equal(g.abilityOK(h, ab, 0), false);
  // Reduces Power-up cost of OTHER creatures by {3}
  const other = put(g, 'col_msh_136');
  other.enteredTurn = g.s.turn - 1;
  const oab = g.abilities(other).find(a => a.powerup);
  A.equal(g.abilityCost(other, oab).g, 3);
});

let passed = 0;
try {
  for (const [id, fn] of cases) { fn(id); passed++; }
} finally {
  for (const id of fixtures) delete C[id];
}
A.equal(passed, 25);
console.log(`Revisión v0.2.57 · ${passed}/25 cartas superaron sus escenarios`);
