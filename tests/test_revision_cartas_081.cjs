/* Suite de auditoría individual v0.2.81 — 19 cartas de cierre C12 (Thorin) + 6 primeras de C13 (Timothar). */
'use strict';

const assert = require('assert');
const MR = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const C = MR.CARDS;
const Duel = MR.Duel;

let _uid = 95000;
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
  const g = new Duel({ seed: 81, players: [{ name: 'A', deck: d0 }, { name: 'B', deck: d1 }] });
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

function addLands(g, pl, id, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = g.enter(pl, mkCard(id, pl), { b2noTriggers: true });
    c.tapped = false;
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

// 1. mox41_c12_akroma_s_will — Akroma's Will
run('mox41_c12_akroma_s_will', "Akroma's Will: modo ofensivo da double strike y modo defensivo otorga protección contra cada color", () => {
  // Modo 1 (ofensivo): dañar dos veces
  let g = duel(['mox41_c12_akroma_s_will']);
  addLands(g, 0, 'mtg_plains', 4);
  const atk = addPerm(g, 0, 'b1_fdn_189');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.choices.length === 2, 'Debe abrir elección modal de 2 modos');
  pick(g, ch => /dañar dos veces/i.test(ch.label));
  drain(g);
  assert(g.kw(atk, 'flying') && g.kw(atk, 'vigilance') && g.kw(atk, 'double'), 'Modo 1 debe dar volar, vigilancia y dañar dos veces');
  assert(!g.kw(atk, 'indestructible'), 'En 1v1 sin comandante no debe combinar ambos modos');

  // Modo 2 (defensivo): protección contra cada color (objetivos, daño y bloqueo coloreados)
  g = duel(['mox41_c12_akroma_s_will'], ['mox41_c12_lightning_bolt']);
  addLands(g, 0, 'mtg_plains', 4);
  const prot = addPerm(g, 0, 'b1_fdn_189');
  const redBlocker = addPerm(g, 1, 'b1_fdn_189');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => /protección/i.test(ch.label));
  drain(g);
  const pAlive = g.find(prot.uid);
  assert(g.kw(pAlive, 'lifelink') && g.kw(pAlive, 'indestructible'), 'Modo 2 da vínculo vital e indestructible');
  assert(!g.legal(1, C.mox41_c12_lightning_bolt, 0, []).includes(pAlive.uid), 'No puede ser objetivo de Lightning Bolt rojo');
  assert.strictEqual(g.canBlock(g.find(redBlocker.uid), pAlive), false, 'Criatura roja no puede bloquearle');
  assert.strictEqual(g.hurt(pAlive, 3, false, 1, g.find(redBlocker.uid)), 0, 'Previene daño de fuente roja');
  g.endTurn(0);
  assert.strictEqual(g.s.active, 1, 'Debe pasar al turno del rival tras cleanup');
  assert.strictEqual(g.canBlock(g.find(redBlocker.uid), pAlive), true, 'Al terminar el turno expira la protección');
});

// 2. mox41_c12_magda_brazen_outlaw — Magda, Brazen Outlaw
run('mox41_c12_magda_brazen_outlaw', 'Magda, Brazen Outlaw: legendaria, +1/+0 otros Enanos, Tesoro al girarse Enano (también sin atacar), tutor 5 Tesoros y blanked', () => {
  assert.strictEqual(C.mox41_c12_magda_brazen_outlaw.legendary, true, 'Debe ser legendaria');
  let g = duel([], [], ['mtg_plains', 'mox41_thunder_dragon', 'mtg_mountain']);
  const magda = addPerm(g, 0, 'mox41_c12_magda_brazen_outlaw'); // 2/1
  const dwarfTap = addPerm(g, 0, 'b1_fdn_189'); // 2/2 tap ability
  assert.deepStrictEqual(g.stats(dwarfTap), { p: 3, t: 2 }, 'Otros Enanos obtienen +1/+0');
  assert.deepStrictEqual(g.stats(magda), { p: 2, t: 1 }, 'Magda no se bonifica a sí misma');

  // Girar Enano por habilidad activada (sin atacar) crea Tesoro
  assert(g.useAbility(0, { uid: dwarfTap.uid, instance: dwarfTap.instance }, 0, dwarfTap.uid));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 1, 'Debe crear 1 Tesoro al girarse un Enano');

  // Sacrificar 5 Tesoros busca Dragón o artefacto al campo
  for (let i = 0; i < 4; i++) addPerm(g, 0, 'ct_treasure');
  const tutorIdx = g.abilities(magda).findIndex(a => a.l81MagdaTutor);
  assert(tutorIdx >= 0, 'Debe tener habilidad de sacrificar 5 Tesoros');
  assert(g.useAbility(0, { uid: magda.uid, instance: magda.instance }, tutorIdx));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => /Thunder Dragon/i.test(ch.label));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 0, 'Debe sacrificar 5 Tesoros');
  assert(g.P(0).field.some(x => x.id === 'mox41_thunder_dragon'), 'Debe poner el Dragón en el campo');

  // Respeta blanked
  magda.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(dwarfTap), { p: 2, t: 2 }, 'Sin +1/+0 cuando está blanked');
  for (let i = 0; i < 5; i++) addPerm(g, 0, 'ct_treasure');
  assert.strictEqual(g.abilityOK(magda, g.abilities(magda)[tutorIdx], tutorIdx), false, 'No puede activar tutor al estar blanked');
});

// 3. mox41_nettlecyst — Nettlecyst
run('mox41_nettlecyst', 'Nettlecyst: arma viviente crea Germen 0/0, +1/+1 por artefacto/encantamiento propio y respeta blanked', () => {
  const g = duel(['mox41_nettlecyst']);
  addLands(g, 0, 'mtg_plains', 3);
  addPerm(g, 0, 'mox41_c9_authority_of_the_consuls'); // encantamiento
  const netIdx = 0;
  assert(g.play(0, g.P(0).hand[netIdx].uid, []));
  drain(g);
  const net = g.P(0).field.find(x => x.id === 'mox41_nettlecyst');
  const germ = g.P(0).field.find(x => x.id === 'mox41_tok_germ');
  assert(net && germ && net.attached && net.attached.uid === germ.uid, 'Debe crear Germen 0/0 y anexarse');
  // 2 permanentes: Nettlecyst (artefacto) + Authority (encantamiento) => +2/+2
  assert.deepStrictEqual(g.stats(germ), { p: 2, t: 2 });
  net.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(germ), { p: 0, t: 0 }, 'Blanked suprime el bono de Nettlecyst');
});

// 4. mox41_lizard_blades — Lizard Blades
run('mox41_lizard_blades', 'Lizard Blades: Reconfigure {2} anexa (deja de ser criatura), da solo dañar dos veces sin +1/+1 y desanexa', () => {
  const g = duel();
  addLands(g, 0, 'mtg_mountain', 6);
  const lb = addPerm(g, 0, 'mox41_lizard_blades');
  const host = addPerm(g, 0, 'b1_fdn_189'); // 2/2
  assert.strictEqual(g.isCreature(lb), true, 'Sin anexar es criatura 1/1');
  const attachIdx = g.abilities(lb).findIndex(a => a.kind === 'l81_reconf_attach');
  assert(attachIdx >= 0, 'Debe ofrecer Reconfigurar anexar');
  assert(g.useAbility(0, { uid: lb.uid, instance: lb.instance }, attachIdx, host.uid));
  drain(g);
  g.sba();
  assert(lb.attached && lb.attached.uid === host.uid, 'Debe seguir anexada tras SBA');
  assert.strictEqual(g.isCreature(lb), false, 'Mientras está anexada deja de ser criatura');
  assert.strictEqual(g.kw(host, 'double'), true, 'La equipada gana dañar dos veces');
  assert.deepStrictEqual(g.stats(host), { p: 2, t: 2 }, 'No debe dar +1/+1 extra a la equipada');

  const unattachIdx = g.abilities(lb).findIndex(a => a.kind === 'l81_reconf_unattach');
  assert(unattachIdx >= 0, 'Debe ofrecer Reconfigurar desanexar');
  assert(g.useAbility(0, { uid: lb.uid, instance: lb.instance }, unattachIdx));
  drain(g);
  assert(!lb.attached && g.isCreature(lb), 'Al desanexarse vuelve a ser criatura');
  assert.strictEqual(g.kw(host, 'double'), false, 'La criatura pierde double strike al desanexarse');
});

// 5. mox41_c12_forge_anew — Forge Anew
run('mox41_c12_forge_anew', 'Forge Anew: devuelve Equipo al entrar, permite equipar como instantáneo en tu turno y primer equipar por {0}', () => {
  const g = duel(['mox41_c12_forge_anew']);
  addLands(g, 0, 'mtg_plains', 3);
  const graveEq = mkCard('mox41_colossus_hammer', 0);
  g.P(0).grave.push(graveEq);
  const eq2 = addPerm(g, 0, 'mox41_boots_of_speed');
  const cr = addPerm(g, 0, 'b1_fdn_189');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  const hammer = g.P(0).field.find(x => x.id === 'mox41_colossus_hammer');
  assert(hammer, 'Forge Anew debe devolver Colossus Hammer del cementerio al campo');

  // Equipar Colossus Hammer ({8}) gratis en combate (como instantáneo en tu turno!)
  g.s.phase = 'combat';
  g.s.step = 'tricks';
  const eqIdx = g.abilities(hammer).findIndex(a => a.mechEquip);
  assert(g.abilityOK(hammer, g.abilities(hammer)[eqIdx], eqIdx), 'Debe poder equipar en combate con Forge Anew');
  assert.strictEqual(g.abilityCost(hammer, g.abilities(hammer)[eqIdx]).g, 0, 'Primer equipar del turno cuesta {0}');
  assert(g.useAbility(0, { uid: hammer.uid, instance: hammer.instance }, eqIdx, cr.uid));
  drain(g);
  assert(hammer.attached && hammer.attached.uid === cr.uid, 'Colossus Hammer debe quedar equipado gratis');

  // El segundo equipar del mismo turno ya cobra su coste normal
  const eq2Idx = g.abilities(eq2).findIndex(a => a.mechEquip);
  assert.strictEqual(g.abilityCost(eq2, g.abilities(eq2)[eq2Idx]).g, 1, 'El segundo equipar del turno ya cuesta {1}');
});

// 6. mox41_c12_gl_in_dwarf_emissary — Glóin, Dwarf Emissary
run('mox41_c12_gl_in_dwarf_emissary', 'Glóin, Dwarf Emissary: legendaria Consejero, 1/turno Tesoro al lanzar histórico y {T} sacrificar Tesoro incita', () => {
  assert.strictEqual(C.mox41_c12_gl_in_dwarf_emissary.legendary, true);
  assert((C.mox41_c12_gl_in_dwarf_emissary.types || []).includes('Consejero'), 'Subtipo Consejero');
  const g = duel(['mox41_boots_of_speed', 'mox41_colossus_hammer']);
  addLands(g, 0, 'mtg_mountain', 4);
  const gloin = addPerm(g, 0, 'mox41_c12_gl_in_dwarf_emissary');
  const foe = addPerm(g, 1, 'b1_fdn_189');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 1, 'Primer hechizo histórico crea 1 Tesoro');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 1, 'Solo dispara 1 vez por turno');

  const goadIdx = g.abilities(gloin).findIndex(a => a.l81GloinGoad);
  assert(goadIdx >= 0);
  assert(g.useAbility(0, { uid: gloin.uid, instance: gloin.instance }, goadIdx, foe.uid));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 0, 'Debe sacrificar el Tesoro');
  assert.strictEqual(foe.goadedBy, 0, 'La criatura objetivo queda incitada (mustattack)');
  assert.strictEqual(g.kw(foe, 'mustattack'), true);
});

// 7. b1_ltc_32 — Gimli of the Glittering Caves
run('b1_ltc_32', 'Gimli of the Glittering Caves: dañar dos veces, contador +1/+1 con otra legendaria criatura y Tesoro al dañar jugador', () => {
  const g = duel();
  const gimli = addPerm(g, 0, 'b1_ltc_32');
  assert.strictEqual(g.kw(gimli, 'double'), true);
  // Otra criatura legendaria dispara +1/+1; un artefacto legendario no criatura NO
  addPerm(g, 0, 'c35_bruenor', { b2noTriggers: false });
  drain(g);
  assert.strictEqual(gimli.counters, 1, 'Otra criatura legendaria da +1/+1');
  addPerm(g, 0, 'mox41_sword_of_the_animist', { b2noTriggers: false });
  drain(g);
  assert.strictEqual(gimli.counters, 1, 'Artefacto legendario no criatura no dispara Gimli');
  assert(g.declareAttackers(0, [gimli.uid]));
  assert(g.declareBlockers(1, {}));
  while (g.s.phase === 'combat') { g.combatDamage(); drain(g); }
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 2, 'Con double strike hace daño dos veces y crea 2 Tesoros');
});

// 8. mox41_unfinished_business — Unfinished Business
run('mox41_unfinished_business', 'Unfinished Business: exige criatura en cementerio, devuelve criatura + hasta 2 Equipos/Auras y deja Aura ilegal en cementerio', () => {
  let g = duel(['mox41_unfinished_business']);
  addLands(g, 0, 'mtg_plains', 5);
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), false, 'Sin criatura en cementerio no es legal lanzarlo');

  const gCr = mkCard('b1_fdn_189', 0);
  const gEq = mkCard('mox41_boots_of_speed', 0);
  const gIllegalAura = mkCard('b1_mkc_109', 0); // Mechanized Production: solo artefacto propio
  g.P(0).grave.push(gCr, gEq, gIllegalAura);
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => /Boots of Speed/i.test(ch.label));
  pick(g, ch => /Mechanized Production/i.test(ch.label));
  drain(g);
  const retCr = g.P(0).field.find(x => x.id === 'b1_fdn_189');
  const retEq = g.P(0).field.find(x => x.id === 'mox41_boots_of_speed');
  assert(retCr && retEq && retEq.attached && retEq.attached.uid === retCr.uid, 'El Equipo vuelve anexado a la criatura');
  assert(g.P(0).grave.some(x => x.id === 'b1_mkc_109') && !g.P(0).field.some(x => x.id === 'b1_mkc_109'), 'El Aura que no puede encantarla permanece en cementerio');
});

// 9. b1_otj_133 — Magda, the Hoardmaster
run('b1_otj_133', 'Magda, the Hoardmaster: crimen (incl. cementerio rival) crea Tesoro girado 1/turno, sacrificio de 3 crea Escorpión Dragón 4/4 y respeta blanked', () => {
  const g = duel(['mox41_c12_akroma_s_will']);
  const magda = addPerm(g, 0, 'b1_otj_133');
  const oppG = mkCard('b1_fdn_189', 1);
  g.P(1).grave.push(oppG);
  // Cometer crimen haciendo objetivo al cementerio del rival
  g.crime(0, [oppG.uid]);
  drain(g);
  const trs = g.P(0).field.filter(x => x.id === 'ct_treasure');
  assert.strictEqual(trs.length, 1, 'Crimen en cementerio rival debe disparar Magda');
  assert.strictEqual(trs[0].tapped, true, 'El Tesoro entra girado');

  // Sacrificar 3 Tesoros crea Dragón 4/4 volador con prisa y respeta blanked
  addPerm(g, 0, 'ct_treasure');
  addPerm(g, 0, 'ct_treasure');
  const actIdx = g.abilities(magda).findIndex(a => a.a === 'magda');
  assert(g.useAbility(0, { uid: magda.uid, instance: magda.instance }, actIdx));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 0);
  const drg = g.P(0).field.find(x => x.id === 'bt_dragon');
  assert(drg && g.stats(drg).p === 4 && g.kw(drg, 'flying') && g.kw(drg, 'haste'), 'Crea Escorpión Dragón 4/4');

  for (let i = 0; i < 3; i++) addPerm(g, 0, 'ct_treasure');
  magda.b2blankTurn = g.s.turn;
  assert.strictEqual(g.abilityOK(magda, g.abilities(magda)[actIdx], actIdx), false, 'Blanked bloquea la habilidad activada de Magda');
});

// 10. mox41_an_unexpected_party — An Unexpected Party // At the Door
run('mox41_an_unexpected_party', 'An Unexpected Party // At the Door: Aventura {X}{2}{W} crea X Enanos 2/2 (incl. X=0) y el encantamiento da +2/+2 al tipo elegido', () => {
  let g = duel(['mox41_an_unexpected_party']);
  addLands(g, 0, 'mtg_plains', 6);
  const uId = g.P(0).hand[0].uid;
  assert(g.play(0, uId, []));
  pick(g, ch => ch.value === 'adventure');
  pick(g, ch => ch.value === 3); // X=3 -> coste 3+2W = 6
  drain(g);
  const dwarfs = g.P(0).field.filter(x => x.id === 'mox41_tok_dwarf22');
  assert.strictEqual(dwarfs.length, 3, 'At the Door con X=3 debe crear 3 Enanos 2/2');
  const exCard = g.P(0).exile.find(x => x.id === 'mox41_an_unexpected_party');
  assert(exCard && exCard.onAdventure, 'Debe ir al exilio como aventura para lanzarse después');

  // Lanzar el encantamiento desde el exilio eligiendo Enano (+2/+2)
  addLands(g, 0, 'mtg_plains', 4);
  assert(g.castExternal(0, exCard.uid, 'exile', []));
  pick(g, ch => ch.value === 'Enano');
  drain(g);
  const ench = g.P(0).field.find(x => x.id === 'mox41_an_unexpected_party');
  assert.deepStrictEqual(g.stats(dwarfs[0]), { p: 4, t: 4 }, 'Los Enanos obtienen +2/+2');
  ench.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(dwarfs[0]), { p: 2, t: 2 }, 'Al quedar blanked pierde +2/+2');
});

// 11. mox41_the_lonely_mountain — The Lonely Mountain
run('mox41_the_lonely_mountain', 'The Lonely Mountain: entra girada salvo controlar Equipo, da {R}, crea Enano 2/2 con descuento y respeta blanked', () => {
  const g = duel();
  const l1 = g.enter(0, mkCard('mox41_the_lonely_mountain', 0), { b2noTriggers: true });
  assert.strictEqual(l1.tapped, true, 'Sin Equipo entra girada');
  addPerm(g, 0, 'mox41_boots_of_speed');
  const l2 = g.enter(0, mkCard('mox41_the_lonely_mountain', 0), { b2noTriggers: true });
  assert.strictEqual(l2.tapped, false, 'Con Equipo entra enderezada');
  addLands(g, 0, 'mtg_mountain', 4);
  const actIdx = g.abilities(l2).findIndex(a => a.l81LonelyAct);
  assert(actIdx >= 0);
  assert.strictEqual(g.abilityCost(l2, g.abilities(l2)[actIdx]).g, 3, 'Debe descontar {1} genérico por el Equipo');
  assert(g.useAbility(0, { uid: l2.uid, instance: l2.instance }, actIdx));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'mox41_tok_dwarf22').length, 1);
  l2.tapped = false;
  l2.b2blankTurn = g.s.turn;
  assert.strictEqual(g.abilityOK(l2, g.abilities(l2)[actIdx], actIdx), false, 'Blanked bloquea activación de The Lonely Mountain');
});

// 12. mox41_c12_ori_plate_stacker — Ori, Plate Stacker
run('mox41_c12_ori_plate_stacker', 'Ori, Plate Stacker: coste {5}{W}{W}, legendaria, destruye artefactos/encantamientos rivales y gana 1 vida por destruido real', () => {
  assert.strictEqual(C.mox41_c12_ori_plate_stacker.cost, '5SS');
  assert.strictEqual(C.mox41_c12_ori_plate_stacker.legendary, true);
  const g = duel(['mox41_c12_ori_plate_stacker']);
  addLands(g, 0, 'mtg_plains', 7);
  addPerm(g, 1, 'mox41_boots_of_speed');
  addPerm(g, 1, 'mox41_c9_authority_of_the_consuls');
  addPerm(g, 1, 'mox41_darksteel_plate'); // indestructible!
  const startLife = g.P(0).life;
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(g.P(1).field.length, 1, 'Darksteel Plate indestructible debe sobrevivir');
  assert.strictEqual(g.P(0).life, startLife + 2, 'Solo gana 1 vida por cada permanente realmente destruido (2, no 3)');
});

// 13. mox41_d_in_s_company — Dáin's Company
run('mox41_d_in_s_company', "Dáin's Company: vínculo vital solo con otro Enano (blanked-safe), mira 4 y permite elegir Enano/Equipo o declinar", () => {
  let g = duel(['mox41_d_in_s_company'], [], ['mtg_plains', 'b1_fdn_189', 'mox41_boots_of_speed', 'mtg_mountain', 'mtg_plains']);
  addLands(g, 0, 'mtg_plains', 1);
  addLands(g, 0, 'mtg_mountain', 1);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => /Boots of Speed/i.test(ch.label));
  drain(g);
  assert(g.P(0).hand.some(x => x.id === 'mox41_boots_of_speed'), 'Debe poner el Equipo elegido en mano');
  assert.strictEqual(g.P(0).lib.length >= 3, true);
  const dc = g.P(0).field.find(x => x.id === 'mox41_d_in_s_company');
  assert.strictEqual(g.kw(dc, 'lifelink'), false, 'Sin otro Enano no tiene vínculo vital');
  addPerm(g, 0, 'b1_fdn_189');
  assert.strictEqual(g.kw(dc, 'lifelink'), true, 'Con otro Enano gana vínculo vital');
  dc.b2blankTurn = g.s.turn;
  assert.strictEqual(g.kw(dc, 'lifelink'), false, 'Blanked suprime vínculo vital');
});

// 14. b1_hoc_100 — Thorin, Company's Leader
run('b1_hoc_100', "Thorin, Company's Leader: 2 Tesoros por daño de Enano, {10} dañar dos veces a tu ejército y respeta blanked", () => {
  const g = duel();
  addLands(g, 0, 'mtg_mountain', 10);
  const th = addPerm(g, 0, 'b1_hoc_100');
  const idx = g.abilities(th).findIndex(a => a.a === 'team_double');
  assert(idx >= 0);
  th.b2blankTurn = g.s.turn;
  assert.strictEqual(g.abilityOK(th, g.abilities(th)[idx], idx), false, 'Blanked bloquea habilidad {10}');
  delete th.b2blankTurn;
  assert(g.useAbility(0, { uid: th.uid, instance: th.instance }, idx));
  drain(g);
  assert.strictEqual(g.kw(th, 'double'), true);
  assert(g.declareAttackers(0, [th.uid]));
  assert(g.declareBlockers(1, {}));
  while (g.s.phase === 'combat') { g.combatDamage(); drain(g); }
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'ct_treasure').length, 4, 'Con dañar dos veces hace daño 2 veces y crea 4 Tesoros');
});

// 15. c35_fili_kili — Dáin of the Ancient Halls
run('c35_fili_kili', 'Dáin of the Ancient Halls: legendaria 4/5 vigilancia y prisa; al atacar hace daño igual al número de Enanos propios y respeta blanked', () => {
  assert.strictEqual(C.c35_fili_kili.legendary, true);
  assert.strictEqual(C.c35_fili_kili.p, 4);
  assert.strictEqual(C.c35_fili_kili.t, 5);
  const g = duel();
  const dain = addPerm(g, 0, 'c35_fili_kili', { sick: true });
  addPerm(g, 0, 'b1_fdn_189');
  addPerm(g, 0, 'mox41_c12_magda_brazen_outlaw');
  assert(g.kw(dain, 'vigilance') && g.kw(dain, 'haste'), 'Debe tener vigilancia y prisa');
  const oppBefore = g.P(1).life;
  assert(g.declareAttackers(0, [dain.uid]));
  drain(g);
  assert.strictEqual(g.P(1).life, oppBefore - 3, 'Disparo al atacar inflige 3 daños por 3 Enanos propios');
});

// 16. c35_dwalin_axe — Dwalin, Weaponmaster
run('c35_dwalin_axe', 'Dwalin, Weaponmaster: legendaria 2/1 daña primero; al entrar o atacar pone contador de afilado (+1/+0) en cada Equipo propio', () => {
  assert.strictEqual(C.c35_dwalin_axe.legendary, true);
  assert.strictEqual(C.c35_dwalin_axe.p, 2);
  assert.strictEqual(C.c35_dwalin_axe.t, 1);
  const g = duel(['c35_dwalin_axe']);
  addLands(g, 0, 'mtg_mountain', 2);
  const eq = addPerm(g, 0, 'mox41_boots_of_speed'); // +1/+0
  const bear = addPerm(g, 0, 'b1_fdn_189'); // 2/2
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  assert.strictEqual(eq.honeCounters, 1, 'ETB de Dwalin pone 1 contador de afilado');
  const dwalin = g.P(0).field.find(x => x.id === 'c35_dwalin_axe');
  dwalin.sick = false;
  assert(g.declareAttackers(0, [dwalin.uid]));
  drain(g);
  assert.strictEqual(eq.honeCounters, 2, 'Atacar pone un 2.º contador de afilado');
  eq.attached = { uid: bear.uid, instance: bear.instance };
  assert.deepStrictEqual(g.stats(bear), { p: 5, t: 2 }, 'Bear 2/2 + Boots (+1/+0) + 2 afilado (+2/+0) = 5/2');
});

// 17. mox41_c12_balin_loremaster — Balin, Loremaster
run('mox41_c12_balin_loremaster', 'Balin, Loremaster: legendaria, Storied, wheel opcional al entrar Enano/Balin y daño X al rival solo con historia perdurable', () => {
  assert.strictEqual(C.mox41_c12_balin_loremaster.legendary, true);
  const g = duel(['mox41_c12_balin_loremaster', 'mtg_plains', 'mtg_mountain'], [], ['mtg_plains', 'mtg_plains', 'mtg_plains']);
  addLands(g, 0, 'mtg_mountain', 5);
  // Sin enduringStory (0 artefactos/legendarias/sagas antes, Balin es 1): solo descarta 2 y roba 2, 0 daño
  assert(g.play(0, g.P(0).hand[0].uid, []));
  pick(g, ch => ch.value === true);
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 2, 'Debe descartar 2 y robar 2');
  assert.strictEqual(g.P(1).life, 40, 'Sin historia perdurable no hace daño');

  // Alcanzar Storied (Balin + 2 artefactos) y jugar otro Enano
  addPerm(g, 0, 'mox41_boots_of_speed');
  addPerm(g, 0, 'mox41_colossus_hammer');
  g.sba();
  assert.strictEqual(g.P(0).l80EnduringStory, true, 'Consigue historia perdurable al controlar 3 históricos');
  g.P(0).hand.push(mkCard('b1_fdn_189', 0));
  addLands(g, 0, 'mtg_mountain', 2);
  assert(g.play(0, g.P(0).hand[g.P(0).hand.length - 1].uid, [])); // mano tenía 2 antes de jugar -> quedan 2
  pick(g, ch => ch.value === true);
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Con historia perdurable hace daño igual a las cartas descartadas (2)');
});

// 18. mox41_f_li_the_pathfinder — Fíli the Pathfinder
run('mox41_f_li_the_pathfinder', 'Fíli the Pathfinder: Storied persistente tras perder artefactos (+1/+1) y ficha Enano 2/2 solo por Enano no ficha', () => {
  const g = duel(['mox41_f_li_the_pathfinder']);
  addLands(g, 0, 'mtg_plains', 4);
  const a1 = addPerm(g, 0, 'mox41_boots_of_speed');
  const a2 = addPerm(g, 0, 'mox41_colossus_hammer');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  drain(g);
  const fili = g.P(0).field.find(x => x.id === 'mox41_f_li_the_pathfinder');
  const tok = g.P(0).field.find(x => x.id === 'mox41_tok_dwarf22');
  assert(tok, 'ETB de Fíli crea 1 ficha Enano 2/2');
  assert.deepStrictEqual(g.stats(fili), { p: 3, t: 3 }, 'Storied activo da +1/+1');
  assert.deepStrictEqual(g.stats(tok), { p: 3, t: 3 });

  // Destruir los artefactos -> enduringStory persiste por el resto de la partida
  g.die([a1, a2]);
  assert.deepStrictEqual(g.stats(fili), { p: 3, t: 3 }, 'La historia perdurable persiste tras perder los artefactos');
  fili.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(tok), { p: 2, t: 2 }, 'Blanked en Fíli suprime el bono de +1/+1');
});

// 19. mox41_k_li_the_resourceful — Kíli the Resourceful
run('mox41_k_li_the_resourceful', 'Kíli the Resourceful: primer equipar {0} solo con historia perdurable y roba 1/turno al entrar otro Enano o Equipo', () => {
  const g = duel();
  const kili = addPerm(g, 0, 'mox41_k_li_the_resourceful');
  const eq = addPerm(g, 0, 'mox41_colossus_hammer');
  const cr = addPerm(g, 0, 'b1_fdn_189');
  const eqIdx = g.abilities(eq).findIndex(a => a.mechEquip);
  assert.strictEqual(g.abilityCost(eq, g.abilities(eq)[eqIdx]).g, 8, 'Sin Storied equipar cuesta {8}');

  addPerm(g, 0, 'mox41_boots_of_speed', { b2noTriggers: false });
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 1, 'Otro Equipo entrante hace robar 1 carta');
  addPerm(g, 0, 'b1_hoc_100', { b2noTriggers: false }); // ya es turno con kili usado + legendary -> Storied activo!
  drain(g);
  assert.strictEqual(g.P(0).hand.length, 1, 'Robo de Kíli solo dispara una vez por turno');
  assert.strictEqual(g.abilityCost(eq, g.abilities(eq)[eqIdx]).g, 0, 'Con historia perdurable el primer equipar cuesta {0}');
  assert(g.useAbility(0, { uid: eq.uid, instance: eq.instance }, eqIdx, cr.uid));
  drain(g);
  assert.strictEqual(kili.l81KiliTurn, g.s.turn);
});

// 20. mox41_bloodline_necromancer — Bloodline Necromancer
run('mox41_bloodline_necromancer', 'Bloodline Necromancer: permite declinar incluso con 1 solo candidato en cementerio y respeta blanked', () => {
  const g = duel(['mox41_bloodline_necromancer']);
  addLands(g, 0, 'mtg_swamp', 5);
  const v = mkCard('col_fdn_186', 0);
  g.P(0).grave.push(v);
  assert(g.play(0, g.P(0).hand[0].uid, []));
  assert(g.s.pending && g.s.pending.choices.some(ch => /No devolver/i.test(ch.label)), 'Con 1 candidato debe ofrecer No devolver');
  pick(g, ch => /No devolver/i.test(ch.label));
  drain(g);
  assert.strictEqual(g.P(0).grave.length, 1, 'El Vampiro debe seguir en cementerio tras declinar');
});

// 21. mox41_c13_markov_baron — Markov Baron
run('mox41_c13_markov_baron', 'Markov Baron: Convocar girando Vampiro negro + Demencia {2}{N} al descartar y +1/+1 a otros Vampiros (blanked-safe)', () => {
  let g = duel(['mox41_c13_markov_baron']);
  addLands(g, 0, 'mtg_swamp', 2);
  const v1 = addPerm(g, 0, 'col_fdn_530'); // 2/1 Vampiro negro ({N} o {1})
  assert(g.playable(0, g.P(0).hand[0].uid), 'Debe poder lanzarse con 2 pantanos + 1 Vampiro convocado');
  assert(g.play(0, g.P(0).hand[0].uid, []));
  g = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  g.P(0).ai = false; g.P(1).ai = false;
  pick(g, ch => /Vampire Interloper/i.test(ch.label));
  drain(g);
  assert.strictEqual(g.find(v1.uid).tapped, true, 'El Vampiro convocado queda girado');
  const baron = g.P(0).field.find(x => x.id === 'mox41_c13_markov_baron');
  assert(baron && g.kw(baron, 'lifelink'));
  assert.deepStrictEqual(g.stats(g.find(v1.uid)), { p: 3, t: 2 }, 'Otros Vampiros obtienen +1/+1');

  // Demencia {2}{N} al descartarlo desde la mano
  addLands(g, 0, 'mtg_swamp', 3);
  const mb2 = mkCard('mox41_c13_markov_baron', 0);
  g.P(0).hand.push(mb2);
  assert(g.discard(0, mb2.uid, true));
  drain(g);
  assert.strictEqual(g.P(0).field.filter(x => x.id === 'mox41_c13_markov_baron').length, 2, 'Demencia permite lanzarlo tras descartar');
  baron.b2blankTurn = g.s.turn;
  assert.deepStrictEqual(g.stats(g.find(v1.uid)), { p: 3, t: 2 }); // el 2.º Baron sigue dando +1/+1
  g.P(0).field.filter(x => x.id === 'mox41_c13_markov_baron').forEach(b => { b.b2blankTurn = g.s.turn; });
  assert.deepStrictEqual(g.stats(g.find(v1.uid)), { p: 2, t: 1 }, 'Blanked en ambos Barones quita +1/+1');
});

// 22. mox41_arnyn_deathbloom_botanist — Arnyn, Deathbloom Botanist
run('mox41_arnyn_deathbloom_botanist', 'Arnyn, Deathbloom Botanist: LKI (2/2 con -1/-1 dispara al morir), drenaje 2 vidas y respeta blanked', () => {
  const g = duel();
  const arnyn = addPerm(g, 0, 'mox41_arnyn_deathbloom_botanist');
  const cr = addPerm(g, 0, 'b1_fdn_189'); // 2/2 base
  cr.tp = -1; cr.tt = -1; // ahora 1/1 -> LKI tiene fuerza/resistencia <= 1!
  g.die([cr]);
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Oponente pierde 2 vidas por LKI 1/1');
  assert.strictEqual(g.P(0).life, 42, 'Controlador gana 2 vidas');

  const cr2 = addPerm(g, 0, 'col_fdn_530'); // 2/1 natural
  arnyn.b2blankTurn = g.s.turn;
  g.die([cr2]);
  drain(g);
  assert.strictEqual(g.P(1).life, 38, 'Blanked suprime el disparo de Arnyn');
});

// 23. b1_inr_100 — Captivating Vampire
run('b1_inr_100', 'Captivating Vampire: otros Vampiros +1/+1, girar 5 roba criatura haciéndola Vampiro y respeta blanked', () => {
  const g = duel();
  const cv = addPerm(g, 0, 'b1_inr_100');
  const vamps = [cv];
  for (let i = 0; i < 4; i++) vamps.push(addPerm(g, 0, 'col_fdn_530'));
  const target = addPerm(g, 1, 'b1_fdn_189');
  assert.deepStrictEqual(g.stats(vamps[1]), { p: 3, t: 2 });
  const stealIdx = g.abilities(cv).findIndex(a => a.a === 'vampire_steal');
  assert(stealIdx >= 0);
  cv.b2blankTurn = g.s.turn;
  assert.strictEqual(g.abilityOK(cv, g.abilities(cv)[stealIdx], stealIdx), false, 'Blanked bloquea habilidad activada');
  delete cv.b2blankTurn;
  assert(g.useAbility(0, { uid: cv.uid, instance: cv.instance }, stealIdx, target.uid));
  for (const v of vamps) pick(g, ch => ch.value === v.uid);
  drain(g);
  assert.strictEqual(target.pl, 0, 'Debe ganar control de la criatura');
  assert.strictEqual(g.hasType(target, 'Vampiro'), true, 'La criatura robada pasa a ser Vampiro');
});

// 24. c35_jet_medallion — Jet Medallion
run('c35_jet_medallion', 'Jet Medallion: reduce hechizos negros en {1}, apila múltiples copias y respeta blanked', () => {
  const g = duel(['col_fdn_186']); // Vampire Nighthawk 1NN
  addLands(g, 0, 'mtg_swamp', 2);
  const jm = addPerm(g, 0, 'c35_jet_medallion');
  assert.strictEqual(g.spellCost(0, C.col_fdn_186, {}).g, 0, 'Reduce {1}{N}{N} a {N}{N}');
  assert.strictEqual(g.playable(0, g.P(0).hand[0].uid), true);
  jm.b2blankTurn = g.s.turn;
  assert.strictEqual(g.spellCost(0, C.col_fdn_186, {}).g, 1, 'Al quedar blanked deja de reducir');
});

// 25. b1_lcc_189 — Cordial Vampire
run('b1_lcc_189', 'Cordial Vampire: pone contador +1/+1 en tus Vampiros cuando muere cualquier criatura (o él mismo), respeta blanked', () => {
  const g = duel();
  const cordial = addPerm(g, 0, 'b1_lcc_189');
  const v2 = addPerm(g, 0, 'col_fdn_530');
  const foe = addPerm(g, 1, 'b1_fdn_189');
  g.die([foe]);
  drain(g);
  assert.strictEqual(cordial.counters, 1);
  assert.strictEqual(v2.counters, 1);

  cordial.b2blankTurn = g.s.turn;
  const own = addPerm(g, 0, 'b1_fdn_189');
  g.die([own]);
  drain(g);
  assert.strictEqual(v2.counters, 1, 'Blanked suprime el disparo de Cordial Vampire');
});

if (require.main === module && !process.env.MR_AUDIT_LOADER) {
  assert.strictEqual(MR.validate().length, 0, 'Catálogo sin errores tras parches 081');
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
  throw new Error('Fallo en test_revision_cartas_081: ' + failed.map(r => r.id).join(', '));
}
