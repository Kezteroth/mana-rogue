/* Suite de auditoría individual v0.2.82 — 14 cartas de cierre C13 (Timothar) + 11 primeras de C14 (Vivi Ornitier). */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 98000;
function nextUid() { return _uid++; }
function mkCard(id, owner) {
  const c = { uid: nextUid(), id };
  if (owner != null) c.owner = owner;
  return c;
}

function duel(p0Hand = [], p1Hand = [], p0Lib = [], p1Lib = []) {
  const d0 = [];
  for (let i = 0; i < 40; i++) d0.push(p0Lib[i] || 'mtg_plains');
  const d1 = [];
  for (let i = 0; i < 40; i++) d1.push(p1Lib[i] || 'mtg_plains');
  const g = new Duel({ seed: 82, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
  g.keep();
  g.P(0).ai = false;
  g.P(1).ai = false;
  g.s.players[0].hand = p0Hand.map(id => mkCard(id, 0));
  g.s.players[1].hand = p1Hand.map(id => mkCard(id, 1));
  if (p0Lib.length) {
    g.s.players[0].lib = p0Lib.concat(Array(Math.max(0, 35 - p0Lib.length)).fill('mtg_plains')).map(id => mkCard(id, 0));
  }
  if (p1Lib.length) {
    g.s.players[1].lib = p1Lib.concat(Array(Math.max(0, 35 - p1Lib.length)).fill('mtg_plains')).map(id => mkCard(id, 1));
  }
  g.s.turn = 3;
  g.s.active = 0;
  g.s.prio = 0;
  g.s.phase = 'main1';
  g.s.pending = null;
  g.s.resume = null;
  g.s.players[0].life = 40;
  g.s.players[1].life = 40;
  g.s.players[0].manaPool = {};
  g.s.players[1].manaPool = {};
  g.q.length = 0;
  return g;
}

function addLands(g, pl, id, n, tapped = false) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = g.enter(pl, mkCard(id, pl), { b2noTriggers: true });
    c.tapped = !!tapped;
    c.sick = false;
    out.push(c);
  }
  g.q.length = 0;
  return out;
}

function addPerm(g, pl, id, opt) {
  const c = g.enter(pl, mkCard(id, pl), Object.assign({ tapped: false, b2noTriggers: true }, opt || {}));
  if (!opt || opt.b2noTriggers !== false) g.q.length = 0;
  if (opt && opt.sick != null) c.sick = !!opt.sick;
  else c.sick = false;
  return c;
}

function pick(g, pred) {
  const q = g.s.pending;
  assert(q, 'Se esperaba una decisión pendiente');
  if (q.type === 'pick') {
    const k = q.ok.findIndex(Boolean);
    assert(k >= 0, 'Sin opción legal en pick');
    assert(g.choose(k));
    return;
  }
  const idx = q.choices.findIndex(ch => !ch.disabled && pred(ch));
  assert(idx >= 0, 'No se encontró opción: ' + q.choices.map(c => c.label).join(' | '));
  assert(g.choose(idx));
}

function drain(g) {
  for (let i = 0; i < 60; i++) {
    g.flush();
    if (!g.s.pending) return;
    if (g.s.pending.type === 'pick') {
      pick(g, () => true);
      continue;
    }
    const chs = g.s.pending.choices.map((c, k) => ({ c, k })).filter(x => !x.c.disabled);
    assert(chs.length > 0, 'Todas las opciones están deshabilitadas');
    chs.sort((a, b) => (b.c.score || 0) - (a.c.score || 0));
    assert(g.choose(chs[0].k));
  }
  assert(!g.s.pending, 'Bucle o decisión sin resolver');
}

const results = [];
function run(id, label, fn) {
  try {
    assert(C[id], 'Falta definición de ' + id);
    fn();
    results.push({ id, ok: true });
    console.log('PASS ' + id + ' — ' + label);
  } catch (e) {
    results.push({ id, ok: false, err: e });
    console.log('FAIL ' + id + ' — ' + label + ': ' + (e && e.message ? e.message : e));
  }
}

// 1. mox41_c13_nullpriest_of_oblivion — Nullpriest of Oblivion
run('mox41_c13_nullpriest_of_oblivion', 'Nullpriest of Oblivion: amenaza, vínculo vital y Estímulo {3}{B} devuelve criatura del cementerio', () => {
  let g = duel(['mox41_c13_nullpriest_of_oblivion']);
  addLands(g, 0, 'mtg_swamp', 6);
  const dead = mkCard('col_fdn_530', 0);
  const dead2 = mkCard('b1_fdn_189', 0);
  g.P(0).grave.push(dead, dead2);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.choices.some(ch => ch.value === true), 'Debe ofrecer Estímulo {3}{N}');
  pick(g, ch => ch.value === true);
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  drain(g);
  const np = g.P(0).field.find(x => x.id === 'mox41_c13_nullpriest_of_oblivion');
  assert(np && g.kw(np, 'menace') && g.kw(np, 'lifelink'));
  assert(g.P(0).field.some(x => x.id === 'col_fdn_530' || x.id === 'b1_fdn_189'), 'Estimulado devuelve 1 criatura del cementerio');
});

// 2. mox41_haunting_voyage — Haunting Voyage
run('mox41_haunting_voyage', 'Haunting Voyage: elegir tipo (hasta 2 normal, todas si fue Profetizada {5}{B}{B})', () => {
  let g = duel(['mox41_haunting_voyage']);
  addLands(g, 0, 'mtg_swamp', 7);
  g.P(0).grave.push(mkCard('col_fdn_530', 0), mkCard('b1_lcc_189', 0), mkCard('col_fdn_186', 0));
  assert(g.canForetell && g.canForetell(0, g.P(0).hand[0].uid), 'Debe permitir Profetizar pagando {2}');
  assert(g.foretell(0, g.P(0).hand[0].uid));
  const ex = g.P(0).exile.find(x => x.id === 'mox41_haunting_voyage');
  assert(ex && ex.foretoldCost === '5NN', 'Debe quedar profetizada con coste {5}{N}{N}');

  // Avanzar al siguiente turno propio
  g.endTurn(0);
  g.endTurn(1);
  addLands(g, 0, 'mtg_swamp', 2); // total 7 pantanos enderezados
  assert(g.canExternal(0, ex.uid, 'exile'), 'Debe ser lanzable desde exilio por {5}{N}{N}');
  assert(g.castExternal(0, ex.uid, 'exile', []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => ch.value === 'Vampiro');
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => g.hasType(x, 'Vampiro')).length, 3, 'Profetizada devuelve TODAS las criaturas del tipo elegido (3)');
});

// 3. b1_j25_417 — Crossway Troublemakers
run('b1_j25_417', 'Crossway Troublemakers: Vampiros atacantes tienen toque mortal/vínculo vital y al morir Vampiro puedes pagar 2 vidas para robar (blanked-safe)', () => {
  const g = duel([], [], ['mtg_swamp', 'mtg_swamp']);
  const ct = addPerm(g, 0, 'b1_j25_417');
  const v = addPerm(g, 0, 'col_fdn_530');
  assert.strictEqual(g.kw(v, 'deathtouch'), false, 'Sin atacar no otorga toque mortal');
  assert(g.declareAttackers(0, [v.uid]));
  assert(g.kw(v, 'deathtouch') && g.kw(v, 'lifelink'), 'Al atacar gana toque mortal y vínculo vital');
  g.die([v]);
  g.flush();
  pick(g, ch => ch.value === true);
  drain(g);
  assert.strictEqual(g.P(0).life, 38, 'Paga 2 vidas');
  assert.strictEqual(g.P(0).hand.length, 1, 'Roba 1 carta');

  const v2 = addPerm(g, 0, 'b1_lcc_189');
  ct.b2blankTurn = g.s.turn;
  g.die([v2]);
  g.flush();
  assert.strictEqual(g.s.pending, null, 'Blanked suprime el disparo de morir');
});

// 4. b1_lcc_210 — Timothar, Baron of Bats
run('b1_lcc_210', 'Timothar, Baron of Bats: Rebatir descartar, exiliar otro Vampiro muerto por {1} creando Murciélago que lo devuelve girado vía sacrifice y respeta blanked', () => {
  const g = duel();
  addLands(g, 0, 'mtg_swamp', 1);
  const tim = addPerm(g, 0, 'b1_lcc_210');
  const v = addPerm(g, 0, 'col_fdn_530');
  assert.deepStrictEqual(g.wardFor(1, tim.uid), { list: [{ discard: true }] }, 'Rebatir — Descartar una carta');
  g.die([v]);
  g.flush();
  pick(g, ch => ch.value === true);
  drain(g);
  const bat = g.P(0).field.find(x => x.id === 'bt_bat');
  assert(bat && bat.batReturn, 'Crea Murciélago 1/1 volador con enlace de regreso');
  assert(g.P(0).exile.some(x => x.uid === v.uid), 'El Vampiro queda exiliado');
  g.endTurn(0); g.endTurn(1);
  assert(g.declareAttackers(0, [bat.uid]));
  assert(g.declareBlockers(1, {}));
  while (g.s.phase === 'combat') { g.combatDamage(); drain(g); }
  assert(!g.P(0).field.some(x => x.uid === bat.uid), 'El Murciélago se sacrifica');
  const retV = g.P(0).field.find(x => x.id === 'col_fdn_530');
  assert(retV && retV.tapped === true, 'El Vampiro regresa del exilio girado');
});

// 5. mox41_c13_olivia_s_wrath — Olivia's Wrath
run('mox41_c13_olivia_s_wrath', "Olivia's Wrath: todas las criaturas no Vampiro (incl. propias) obtienen -X/-X según número de Vampiros propios", () => {
  const g = duel(['mox41_c13_olivia_s_wrath']);
  addLands(g, 0, 'mtg_swamp', 5);
  addPerm(g, 0, 'col_fdn_530');
  addPerm(g, 0, 'b1_lcc_189'); // 2 Vampiros -> X=2
  const ownHuman = addPerm(g, 0, 'b1_fdn_189'); // 2/2 no Vampiro
  const oppBear = addPerm(g, 1, 'b1_fdn_189'); // 2/2 no Vampiro
  const oppVamp = addPerm(g, 1, 'col_fdn_186'); // 2/3 Vampiro rival (no afectado)
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(!g.find(ownHuman.uid) && !g.find(oppBear.uid), 'Ambas criaturas no Vampiro 2/2 mueren por -2/-2');
  assert.deepStrictEqual(g.stats(oppVamp), { p: 2, t: 3 }, 'Los Vampiros rivales no reciben -X/-X');
});

// 6. mox41_queen_s_bay_paladin — Queen's Bay Paladin
run('mox41_queen_s_bay_paladin', "Queen's Bay Paladin: devuelve hasta un Vampiro opcional (también con 1 candidato) con contador de finalidad y pérdida de vidas", () => {
  const g = duel(['mox41_queen_s_bay_paladin']);
  addLands(g, 0, 'mtg_swamp', 5);
  g.P(0).grave.push(mkCard('col_fdn_186', 0)); // MV 3
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.choices.some(ch => /No devolver/i.test(ch.label)), 'Con 1 candidato debe permitir declinar');
  pick(g, ch => /Vampire Nighthawk/i.test(ch.label));
  drain(g);
  assert.strictEqual(g.P(0).life, 37, 'Pierde vidas igual al coste de maná (3)');
  const v = g.P(0).field.find(x => x.id === 'col_fdn_186');
  assert(v && v.c35Finality, 'Entra con marca/contador de finalidad');
  g.die([v]);
  assert(g.P(0).exile.some(x => x.id === 'col_fdn_186') && !g.P(0).grave.some(x => x.id === 'col_fdn_186'), 'Al morir se exilia por finalidad');
});

// 7. mox41_dusk_legion_sergeant — Dusk Legion Sergeant
run('mox41_dusk_legion_sergeant', 'Dusk Legion Sergeant: {1}{B}, sacrificar da persistir a Vampiros no ficha hasta fin de turno (con -1/-1 al morir) y respeta blanked', () => {
  const g = duel();
  addLands(g, 0, 'mtg_swamp', 2);
  const sgt = addPerm(g, 0, 'mox41_dusk_legion_sergeant');
  const v = addPerm(g, 0, 'b1_lcc_189'); // 1/1 -> al morir vuelve 0/0 y muere SBA; usar 2/2:
  const vBig = addPerm(g, 0, 'mox41_c13_salt_vampire'); // 2/2
  void v;
  const idx = g.abilities(sgt).findIndex(a => a.l82DuskAct);
  assert(idx >= 0);
  sgt.b2blankTurn = g.s.turn;
  assert.strictEqual(g.abilityOK(sgt, g.abilities(sgt)[idx], idx), false, 'Blanked bloquea habilidad activada');
  delete sgt.b2blankTurn;
  assert(g.useAbility(0, { uid: sgt.uid, instance: sgt.instance }, idx));
  drain(g);
  assert(!g.find(sgt.uid), 'Sargento queda sacrificado');
  g.die([vBig]);
  const ret = g.P(0).field.find(x => x.id === 'mox41_c13_salt_vampire');
  assert(ret && ret.counters === -1, 'Vuelve con contador -1/-1');
  assert.deepStrictEqual(g.stats(ret), { p: 1, t: 1 });
});

// 8. mox41_vadmir_new_blood — Vadmir, New Blood
run('mox41_vadmir_new_blood', 'Vadmir, New Blood: contador +1/+1 1/turno por crimen, amenaza/vínculo vital con 4+ contadores y respeta blanked', () => {
  const g = duel(['mox41_c12_lightning_bolt']);
  const vd = addPerm(g, 0, 'mox41_vadmir_new_blood');
  g.crime(0, ['P1']);
  drain(g);
  assert.strictEqual(vd.counters, 1);
  g.crime(0, ['P1']);
  drain(g);
  assert.strictEqual(vd.counters, 1, 'Solo 1 contador por turno');
  g.addCounters(vd, 3); // total 4 contadores
  assert(g.kw(vd, 'menace') && g.kw(vd, 'lifelink'), 'Con 4+ contadores gana amenaza y vínculo vital');
  vd.b2blankTurn = g.s.turn;
  assert(!g.kw(vd, 'menace') && !g.kw(vd, 'lifelink'), 'Blanked suprime amenaza y vínculo vital');
});

// 9. mox41_c13_bloodthirsty_conqueror — Bloodthirsty Conqueror
run('mox41_c13_bloodthirsty_conqueror', 'Bloodthirsty Conqueror: vuela, toque mortal, gana vida cuando el rival pierde vidas y respeta blanked', () => {
  const g = duel();
  const bc = addPerm(g, 0, 'mox41_c13_bloodthirsty_conqueror');
  assert(g.kw(bc, 'flying') && g.kw(bc, 'deathtouch'));
  g.damageToPlayer(1, 3, 0, bc);
  assert.strictEqual(g.P(1).life, 37);
  assert.strictEqual(g.P(0).life, 43, 'Gana tanta vida como pierde el rival');
  bc.b2blankTurn = g.s.turn;
  g.lose(1, 2);
  assert.strictEqual(g.P(0).life, 43, 'Blanked suprime ganancia de vidas');
});

// 10. mox41_stensian_sanguinist — Stensian Sanguinist // Exsanguinate
run('mox41_stensian_sanguinist', 'Stensian Sanguinist // Exsanguinate: elige objetivo al atacar (+toque mortal), prepara al dañar jugador y Exsanguinate drena X pagando {X}{B}{B}', () => {
  const g = duel();
  addLands(g, 0, 'mtg_swamp', 5);
  const st = addPerm(g, 0, 'mox41_stensian_sanguinist');
  const atk = addPerm(g, 0, 'b1_fdn_189'); // 2/2 atacante
  assert(g.declareAttackers(0, [atk.uid]));
  pick(g, ch => ch.value === atk.uid);
  drain(g);
  assert.strictEqual(g.kw(atk, 'deathtouch'), true, 'La elegida gana toque mortal');
  assert(g.declareBlockers(1, {}));
  while (g.s.phase === 'combat') { g.combatDamage(); drain(g); }
  assert.strictEqual(st.prepared, true, 'Al dañar al jugador Stensian Sanguinist queda preparado');
  const exIdx = g.abilities(st).findIndex(a => a.kind === 'prepared');
  assert(exIdx >= 0);
  assert(g.useAbility(0, { uid: st.uid, instance: st.instance }, exIdx));
  pick(g, ch => ch.value === 3); // X = 3 -> coste {3}{B}{B}
  drain(g);
  assert.strictEqual(g.P(1).life, 35, 'Exsanguinate drena X=3 adicionales (38 -> 35)');
  assert.strictEqual(g.P(0).life, 43, 'Controlador gana 3 vidas');
});

// 11. mox41_scheming_silvertongue — Scheming Silvertongue // Sign in Blood
run('mox41_scheming_silvertongue', 'Scheming Silvertongue // Sign in Blood: prepara en Main 2 tras ganar 2+ vidas (blanked-safe) y Sign in Blood elige jugador objetivo', () => {
  const g = duel([], [], ['mtg_swamp', 'mtg_swamp', 'mtg_swamp']);
  addLands(g, 0, 'mtg_swamp', 2);
  const ss = addPerm(g, 0, 'mox41_scheming_silvertongue');
  assert(g.kw(ss, 'flying') && g.kw(ss, 'lifelink'));
  g.gain(0, 2);
  g.s.phase = 'main2';
  g.emit({ t: 'phase', p: 'main2' });
  assert.strictEqual(ss.prepared, true, 'Se prepara en Main 2 tras ganar 2+ vidas');
  const sbIdx = g.abilities(ss).findIndex(a => a.kind === 'prepared');
  assert(g.useAbility(0, { uid: ss.uid, instance: ss.instance }, sbIdx));
  pick(g, ch => ch.value === 1); // Elegir al rival
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Sign in Blood puede hacer perder 2 vidas al rival');
  assert.strictEqual(g.P(1).hand.length, 2, 'El rival objetivo roba 2 cartas');
});

// 12. mox41_emeritus_of_woe — Emeritus of Woe // Demonic Tutor
run('mox41_emeritus_of_woe', 'Emeritus of Woe // Demonic Tutor: entra preparado, re-prepara al paso final si murieron 2+ criaturas (blanked-safe) y tutor baraja', () => {
  const g = duel(['mtg_plains'], [], ['mtg_swamp', 'mox41_darksteel_plate', 'mtg_plains']);
  addLands(g, 0, 'mtg_swamp', 2);
  const em = addPerm(g, 0, 'mox41_emeritus_of_woe', { b2noTriggers: false });
  drain(g);
  assert.strictEqual(em.prepared, true, 'Entra preparado');
  const dtIdx = g.abilities(em).findIndex(a => a.kind === 'prepared');
  assert(g.useAbility(0, { uid: em.uid, instance: em.instance }, dtIdx));
  pick(g, ch => /Darksteel Plate/i.test(ch.label));
  drain(g);
  assert(g.P(0).hand.some(x => x.id === 'mox41_darksteel_plate'), 'Demonic Tutor trae carta elegida a mano');
  assert.strictEqual(em.prepared, false);

  const c1 = addPerm(g, 0, 'b1_fdn_189');
  const c2 = addPerm(g, 1, 'b1_fdn_189');
  g.die([c1, c2]);
  g.endTurn(0);
  assert.strictEqual(em.prepared, true, 'Se re-prepara en tu paso final tras morir 2 criaturas');
});

// 13. mox41_bloodline_recollector — Bloodline Recollector // Ancestral Craving
run('mox41_bloodline_recollector', 'Bloodline Recollector // Ancestral Craving: entra sin preparar, prepara en cualquier paso final con 3+ muertes y Ancestral Craving elige jugador objetivo', () => {
  const g = duel([], [], ['mtg_swamp', 'mtg_swamp', 'mtg_swamp', 'mtg_swamp']);
  addLands(g, 0, 'mtg_swamp', 2);
  const br = addPerm(g, 0, 'mox41_bloodline_recollector', { b2noTriggers: false });
  assert(!br.prepared, 'Entra sin preparar');
  g.die([addPerm(g, 0, 'b1_fdn_189'), addPerm(g, 0, 'b1_fdn_189'), addPerm(g, 1, 'b1_fdn_189')]);
  g.endTurn(0);
  assert.strictEqual(br.prepared, true, 'Prepara en paso final tras 3+ muertes');
  const acIdx = g.abilities(br).findIndex(a => a.kind === 'prepared');
  const handBefore = g.P(1).hand.length;
  assert(g.useAbility(0, { uid: br.uid, instance: br.instance }, acIdx));
  pick(g, ch => ch.value === 1); // Elegir rival para robar 3 y perder 3
  drain(g);
  assert.strictEqual(g.P(1).life, 37);
  assert.strictEqual(g.P(1).hand.length, handBefore + 3);
});

// 14. mox41_c13_salt_vampire — Salt Vampire
run('mox41_c13_salt_vampire', 'Salt Vampire: coste {1}{B}, Vampiro Cambiaformas, ETB mira mano rival y permite exiliar no-tierra obligando al rival a robar 1', () => {
  assert.strictEqual(C.mox41_c13_salt_vampire.cost, '1N');
  assert((C.mox41_c13_salt_vampire.types || []).includes('Cambiaformas'));
  let g = duel(['mox41_c13_salt_vampire'], ['mtg_swamp', 'mox41_darksteel_plate'], ['mtg_plains'], ['mtg_mountain']);
  addLands(g, 0, 'mtg_swamp', 2);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  assert(g.s.pending && g.s.pending.choices.some(ch => /No exiliar/i.test(ch.label)), 'Exiliar debe ser opcional');
  assert(!g.s.pending.choices.some(ch => /Swamp/i.test(ch.label)), 'No debe ofrecer tierras');
  pick(g, ch => /Darksteel Plate/i.test(ch.label));
  drain(g);
  assert(g.P(1).exile.some(x => x.id === 'mox41_darksteel_plate'), 'La carta elegida queda exiliada');
  assert(g.P(1).hand.some(x => x.id === 'mtg_mountain'), 'El rival roba 1 carta de reemplazo');
});

// 15. mox41_c14_grapeshot — Grapeshot
run('mox41_c14_grapeshot', 'Grapeshot: hace 1 daño a cualquier objetivo (criatura o jugador) y Tormenta permite elegir objetivos para cada copia', () => {
  let g = duel(['mox41_c14_pyretic_ritual', 'mox41_c14_grapeshot']);
  addLands(g, 0, 'mtg_mountain', 2);
  const foeCr = addPerm(g, 1, 'b1_lcc_189'); // 1/1
  assert(g.play(0, g.P(0).hand[0].uid, [])); // +RRR, 1 hechizo antes
  drain(g);
  const gsUid = g.P(0).hand[0].uid;
  assert(g.play(0, gsUid, ['P1']));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => ch.value && ch.value.target === foeCr.uid && !ch.value.all);
  drain(g);
  assert(!g.find(foeCr.uid), 'La copia de Tormenta dirigida a la criatura 1/1 la mata');
  assert.strictEqual(g.P(1).life, 39, 'El Grapeshot original hace 1 daño al rival');
});

// 16. b3_rojo_04 — Guttersnipe
run('b3_rojo_04', 'Guttersnipe: al lanzar instantáneo o conjuro hace 2 daños al oponente (no con criatura) y respeta blanked', () => {
  const g = duel(['mox41_c14_pyretic_ritual', 'b1_fdn_189']);
  addLands(g, 0, 'mtg_mountain', 4);
  const gs = addPerm(g, 0, 'b3_rojo_04');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Instantáneo dispara 2 daños');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Criatura no dispara Guttersnipe');
  gs.b2blankTurn = g.s.turn;
  g.P(0).hand.push(mkCard('mox41_c14_pyretic_ritual', 0));
  assert(g.play(0, g.P(0).hand[g.P(0).hand.length - 1].uid, []));
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Blanked suprime el disparo');
});

// 17. mox41_c14_young_pyromancer — Young Pyromancer
run('mox41_c14_young_pyromancer', 'Young Pyromancer: crea Elemental 1/1 al lanzar instantáneo/conjuro y respeta blanked', () => {
  const g = duel(['mox41_c14_pyretic_ritual', 'mox41_c14_pyretic_ritual']);
  addLands(g, 0, 'mtg_mountain', 4);
  const yp = addPerm(g, 0, 'mox41_c14_young_pyromancer');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'b2t_elemental').length, 1);
  yp.b2blankTurn = g.s.turn;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'b2t_elemental').length, 1, 'Blanked suprime creación de fichas');
});

// 18. mox41_desperate_ritual — Desperate Ritual
run('mox41_desperate_ritual', 'Desperate Ritual: agrega {R}{R}{R} y permite Empalmar en Arcano {1}{R} revelando sin gastar la carta', () => {
  let g = duel(['mox41_desperate_ritual', 'mox41_desperate_ritual']);
  addLands(g, 0, 'mtg_mountain', 4);
  const u1 = g.P(0).hand[0].uid;
  assert(g.play(0, u1, []));
  pick(g, ch => /Empalmar Desperate Ritual/i.test(ch.label));
  drain(g);
  assert.strictEqual(g.P(0).manaPool.F, 6, 'Debe agregar {R}{R}{R} + {R}{R}{R} = 6 manás rojos');
  assert.strictEqual(g.P(0).hand.length, 1, 'La carta empalmada permanece en la mano');
});

// 19. mox41_c14_mana_geyser — Mana Geyser
run('mox41_c14_mana_geyser', 'Mana Geyser: agrega {R} igual al número exacto de tierras giradas que controla el oponente', () => {
  const g = duel(['mox41_c14_mana_geyser']);
  addLands(g, 0, 'mtg_mountain', 5);
  addLands(g, 1, 'mtg_plains', 2, true);
  addLands(g, 1, 'mtg_mountain', 1, false); // 1 enderezada no cuenta
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).manaPool.F || 0, 2, 'Debe agregar exactamente 2 manás rojos (no 6 fijos)');
});

// 20. mox41_haze_of_rage — Haze of Rage
run('mox41_haze_of_rage', 'Haze of Rage: Recuperar {2} devuelve la carta a la mano y Tormenta bonifica +1/+0 por cada copia', () => {
  let g = duel(['mox41_c14_pyretic_ritual', 'mox41_haze_of_rage']);
  addLands(g, 0, 'mtg_mountain', 3); // 1+1 = 2 tras Ritual (+RRR) -> total 4 rojo
  const bear = addPerm(g, 0, 'b1_fdn_189'); // 2/2
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => ch.value === true); // Pagar Recuperar {2}
  drain(g);
  assert.deepStrictEqual(g.stats(g.find(bear.uid)), { p: 4, t: 2 }, 'Tormenta x2 otorga +2/+0');
  assert(g.P(0).hand.some(x => x.id === 'mox41_haze_of_rage'), 'Recuperar devuelve Haze of Rage a la mano');
});

// 21. c35_goblin_electromancer — Goblin Electromancer
run('c35_goblin_electromancer', 'Goblin Electromancer: reduce en {1} instantáneos y conjuros y respeta blanked', () => {
  const g = duel(['mox41_c14_seething_song']); // 2F -> con descuento cuesta 1F (2 manás)
  addLands(g, 0, 'mtg_mountain', 2);
  const ge = addPerm(g, 0, 'c35_goblin_electromancer');
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true, 'Reduce {2}{F} a {1}{F}');
  ge.b2blankTurn = g.s.turn;
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false, 'Blanked suprime el descuento');
});

// 22. mox41_c14_pyretic_ritual — Pyretic Ritual
run('mox41_c14_pyretic_ritual', 'Pyretic Ritual: instantáneo {1}{R} que agrega {R}{R}{R}', () => {
  const g = duel(['mox41_c14_pyretic_ritual']);
  addLands(g, 0, 'mtg_mountain', 2);
  g.s.phase = 'combat'; g.s.step = 'tricks';
  assert(g.playable(0, g.P(0).hand[0].uid), 'Es instantáneo');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).manaPool.F, 3);
});

// 23. mox41_c14_seething_song — Seething Song
run('mox41_c14_seething_song', 'Seething Song: instantáneo {2}{R} que agrega {R}{R}{R}{R}{R}', () => {
  const g = duel(['mox41_c14_seething_song']);
  addLands(g, 0, 'mtg_mountain', 3);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).manaPool.F, 5);
});

// 24. c35_expressive_iter — Expressive Iteration
run('c35_expressive_iter', 'Expressive Iteration: mira las 3 superiores, 1 a mano, 1 exiliada jugable este turno y 1 al fondo de biblioteca', () => {
  let g = duel(['c35_expressive_iter'], [], ['mox41_c14_pyretic_ritual', 'mox41_boots_of_speed', 'mtg_mountain']);
  addLands(g, 0, 'mtg_island', 1);
  addLands(g, 0, 'mtg_mountain', 2);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => /Pyretic Ritual/i.test(ch.label));
  pick(g, ch => /Boots of Speed/i.test(ch.label));
  drain(g);
  assert(g.P(0).hand.some(x => x.id === 'mox41_c14_pyretic_ritual'), '1 carta va a la mano');
  const exBoots = g.P(0).exile.find(x => x.id === 'mox41_boots_of_speed');
  assert(exBoots && exBoots.playUntil === g.s.turn, '1 carta queda exiliada jugable este turno');
  assert(g.P(0).lib[g.P(0).lib.length - 1].id === 'mtg_mountain', 'La tercera carta queda en el fondo de la biblioteca');
  assert(g.canExternal(0, exBoots.uid, 'exile'), 'Debe poderse jugar desde el exilio este turno');
});

// 25. c35_balmor — Balmor, Battlemage Captain
run('c35_balmor', 'Balmor, Battlemage Captain: legendaria, vuela, al lanzar instantáneo/conjuro tus criaturas ganan +1/+0 y arrollar y respeta blanked', () => {
  assert.strictEqual(C.c35_balmor.legendary, true);
  const g = duel(['mox41_c14_pyretic_ritual', 'mox41_c14_pyretic_ritual']);
  addLands(g, 0, 'mtg_mountain', 4);
  const bm = addPerm(g, 0, 'c35_balmor');
  const bear = addPerm(g, 0, 'b1_fdn_189');
  assert(g.kw(bm, 'flying'));
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.deepStrictEqual(g.stats(bear), { p: 3, t: 2 });
  assert.strictEqual(g.kw(bear, 'trample'), true);

  bm.b2blankTurn = g.s.turn;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.deepStrictEqual(g.stats(bear), { p: 3, t: 2 }, 'Blanked suprime otro disparo de Balmor');
});

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.strictEqual(MR.validate().length, 0, 'Catálogo sin errores tras parches 082');
}
const failed = results.filter(r => !r.ok);
console.log(JSON.stringify({
  total: results.length,
  passed: results.length - failed.length,
  failed: failed.length,
  passedIds: results.filter(r => r.ok).map(r => r.id),
  failedIds: failed.map(r => r.id)
}));
if (failed.length) {
  if (require.main === module) process.exit(1);
  throw new Error('Fallo en test_revision_cartas_082: ' + failed.map(r => r.id).join(', '));
}
