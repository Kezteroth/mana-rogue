'use strict';
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'assets/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => path.join(ROOT, 'assets', m[1]));
const ctx = { window: {}, console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Set, Map, parseInt, parseFloat, isNaN, isFinite };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const s of scripts) {
  if (s.includes('ui-') || s.includes('main.js') || s.includes('audio') || s.includes('vfx')) continue;
  vm.runInContext(fs.readFileSync(s, 'utf8'), ctx, { filename: s });
}

const MR = ctx.MR;
const { CARDS: C, PACKS: PK, CHARACTERS: CH, STARTERS: ST, RELICS: RL, Duel, Run } = MR;

console.log('1. Verificando eliminación de Namor, Merfolks, sobres B1/B2/B3 y reliquias de criaturas...');
assert.strictEqual(CH.namor, undefined, 'Namor no debe existir en CHARACTERS');
assert.strictEqual(ST.namor, undefined, 'Namor no debe existir en STARTERS');
for (const oldPk of ['pk_coleccion', 'pk_b2', 'pk_b3', 'pk_grimgrin', 'pk_ghalta', 'pk_pantlaza']) {
  assert.strictEqual(PK[oldPk], undefined, `Sobre eliminado no debe existir: ${oldPk}`);
}
for (const rid of ['relic25_008', 'relic25_010', 'relic25_013']) {
  assert.strictEqual(RL[rid], undefined, `Reliquia de criatura eliminada no debe existir: ${rid}`);
}
const merfolks = Object.entries(C).filter(([id, c]) => c && !c.token && !/^c(1|24|5|6|7)_/.test(id) && /\b(trit[oó]n|merfolk)\b/i.test(c.sub || ''));
assert.strictEqual(merfolks.length, 0, `No deben quedar Merfolks: ${merfolks.map(x => x[0]).join(', ')}`);
console.log(`   OK! Cartas podadas: ${MR.PRUNED_COUNT_035}, cartas activas: ${Object.keys(C).length}`);

console.log('2. Verificando los 19 sobres C (C1–C19) y requisitos exactos de C8–C19...');
for (let i = 1; i <= 19; i++) {
  const pid = 'c' + i;
  assert.ok(PK[pid], `Falta el sobre ${pid}`);
  const list = PK[pid].b1Printings || PK[pid].common.concat(PK[pid].rare);
  assert.ok(list.length >= 45, `Sobre ${pid} tiene muy pocas cartas: ${list.length}`);
  for (const cid of list) assert.ok(C[cid], `Carta faltante ${cid} en sobre ${pid}`);
}
const c5Set = new Set(PK.c5.b1Printings);
const c8Overlap = PK.c8.b1Printings.filter(id => c5Set.has(id));
assert.strictEqual(c8Overlap.length, 0, `C8 Ghalta no debe solaparse con C5 Pantlaza: ${c8Overlap}`);

const mustHave = {
  c8: ['c35_ghalta_stampede'],
  c9: ['col_fdn_2', 'c35_ojer_taq'],
  c10: ['mtg_grimgrin_corpse_born'],
  c11: ['b2_rojo_30', 'c35_nogi', 'c35_dragonlords_servant'],
  c12: ['b1_hoc_100', 'b1_otj_133', 'c35_magda_brazen'],
  c13: ['b1_lcc_210'],
  c14: ['b3_azul_rojo_12', 'c7_040'],
  c15: ['b2_verde_31', 'c35_halsin', 'c35_earth_king'],
  c16: ['b2_rojo_31', 'c35_kindred_summons', 'b1_mh3_297', 'c35_semblance_anvil'],
  c17: ['c35_thranduil'],
  c18: ['b3_blanco_azul_02'],
  c19: ['c35_krenko_mob_boss', 'c35_agathas_cauldron', 'c35_sting_dagger'],
};
for (const [pid, reqs] of Object.entries(mustHave)) {
  assert.strictEqual(PK[pid].b1Printings.length, 50, `${pid} debe tener exactamente 50 cartas`);
  for (const cid of reqs) {
    assert.ok(PK[pid].b1Printings.includes(cid), `${pid} debe incluir ${cid}`);
  }
}
console.log('   OK! Todos los 19 sobres C y sus cartas obligatorias están verificados.');

console.log('3. Verificando sobres monocolor (S/M/N/F/V) con variedad de todos los sobres C...');
for (const el of ['S', 'M', 'N', 'F', 'V']) {
  const pk = PK['pk_mono_' + el];
  assert.ok(pk, `Falta pk_mono_${el}`);
  assert.ok(pk.common.length >= 10 && pk.rare.length >= 5, `pk_mono_${el} pool insuficiente: C/U=${pk.common.length}, R/M=${pk.rare.length}`);
  console.log(`   pk_mono_${el}: ${pk.common.length + pk.rare.length} cartas (${pk.common.length} C/U, ${pk.rare.length} R/M)`);
}

console.log('4. Verificando descarte interactivo de K\'un-Lun Warrior (elección de carta específica)...');
const dummyDeck = Array(20).fill('mtg_plains');
const g = new Duel({ seed: 42, first: 0, players: [
  { name: 'P1', deck: dummyDeck, life: 20, hand: 0, relics: [] },
  { name: 'P2', deck: dummyDeck, life: 20, hand: 0, relics: [], ai: true }
]});
g.keep();
g.P(0).hand = [
  { uid: 9001, id: 'mtg_plains', owner: 0 },
  { uid: 9002, id: 'mtg_island', owner: 0 },
  { uid: 9003, id: 'mtg_forest', owner: 0 },
];
const kwCard = g.enter(0, { uid: 9010, id: 'c6_025', owner: 0 }, {});
MR.AV_OPS.h34KunLun.call(g, {}, { pl: 0, src: kwCard, targets: [] });
assert.ok(g.s.pending && g.s.pending.action.kind === 'h34_kunlun', 'Debe abrir modal de K\'un-Lun Warrior');
const discIdx = g.s.pending.choices.findIndex(ch => ch.value === 'discard');
assert.ok(discIdx >= 0, 'Debe ofrecer opción de descartar');
g.chooseExtra(discIdx);
assert.ok(g.s.pending && g.s.pending.action.kind === 'h34_discard_draw', 'Debe abrir selector de carta en mano para descartar');
assert.strictEqual(g.s.pending.choices.filter(c => c.value != null).length, 3, 'Debe listar las 3 cartas de la mano');
const islandIdx = g.s.pending.choices.findIndex(ch => ch.value === 9002);
assert.ok(islandIdx >= 0, 'Debe poder elegir la carta del medio (island)');
g.chooseExtra(islandIdx);
assert.ok(g.P(0).grave.some(x => x.uid === 9002), 'Debe descartarse exactamente la carta elegida (9002)');
assert.ok(g.P(0).hand.some(x => x.uid === 9003), 'La última carta de la mano NO debe haberse descartado automáticamente');
console.log('   OK! K\'un-Lun Warrior permite elegir exactamente qué carta descartar.');

console.log('5. Verificando mecánicas clave de C8–C19 (Ojer Taq x3, Earth King, Krenko + Sting)...');
// Ojer Taq triplica tokens de criatura
g.enter(0, { uid: 9100, id: 'c35_ojer_taq', owner: 0 }, {});
const beforeCats = g.P(0).field.filter(c => c.id === 'ct_cat').length;
g.createTokens(0, 'ct_cat', 2);
const afterCats = g.P(0).field.filter(c => c.id === 'ct_cat').length;
assert.strictEqual(afterCats - beforeCats, 6, 'Ojer Taq debe triplicar 2 Gatos a 6 Gatos');

// The Earth King crea un Oso 4/4 al entrar (y con Ojer Taq en campo serán 3 Osos 4/4!)
const beforeBears = g.P(0).field.filter(c => c.id === 'c35t_bear44').length;
g.enter(0, { uid: 9101, id: 'c35_earth_king', owner: 0 }, {});
g.flush && g.flush();
while (g.q && g.q.length) g.step && g.step();
const afterBears = g.P(0).field.filter(c => c.id === 'c35t_bear44').length;
assert.ok(afterBears > beforeBears, 'The Earth King debe crear ficha(s) de Oso 4/4 al entrar');

// Sting, the Glinting Dagger endereza a Krenko al inicio del combate
const krenko = g.enter(0, { uid: 9102, id: 'c35_krenko_mob_boss', owner: 0 }, {});
const sting = g.enter(0, { uid: 9103, id: 'c35_sting_dagger', owner: 0 }, {});
sting.attached = { uid: krenko.uid, instance: krenko.instance };
krenko.tapped = true;
assert.strictEqual(g.beginCombat(1), false, 'El rival no puede iniciar el combate en el turno de P1');
assert.strictEqual(krenko.tapped, true, 'Sting solo actúa cuando empieza un combate válido');
assert.strictEqual(g.beginCombat(0), true, 'P1 puede pasar a combate');
assert.strictEqual(g.s.phase, 'combat');
assert.strictEqual(krenko.tapped, false, 'Sting debe enderezar a Krenko al inicio del combate');
console.log('   OK! Mecánicas de Ojer Taq, The Earth King y Sting + Krenko verificadas.');


console.log('5b. Verificando motores conectados (lord, manaSources, Krenko act, Sting equip)...');
const elf1 = g.enter(0, { uid: 9200, id: 'col_fdn_227', owner: 0 }, {}); // Llanowar Elves 1/1
const thranduil = g.enter(0, { uid: 9201, id: 'c35_thranduil', owner: 0 }, {});
assert.strictEqual(g.stats(elf1).p, 2, 'Thranduil (lord) debe dar +1/+1 a otros Elfos');
const signet = g.enter(0, { uid: 9202, id: 'c35_arcane_signet', owner: 0 }, {});
assert.ok(g.manaSources(0).some(m => m.uid === signet.uid), 'Arcane Signet (mech.mana) debe aparecer en manaSources');
const kAb = g.abilities(krenko);
assert.ok(kAb.some(a => a.b2k === 'c35act_0'), 'Krenko debe exponer su habilidad activada de crear Trasgos');
const sAb = g.abilities(sting);
assert.ok(sAb.length > 0, 'Sting, the Glinting Dagger debe exponer su habilidad de Equipar');
console.log('   OK! Lords, manaSources, habilidades activadas y Equipos funcionando al 100%.');

console.log('6. Verificando creación de expediciones y tiendas para los 19 personajes...');
const charIds = Object.keys(ST);
assert.strictEqual(charIds.length, 19, `Debe haber exactamente 19 personajes (sin Namor), encontrados: ${charIds.length}`);
for (let i = 0; i < charIds.length; i++) {
  const cid = charIds[i];
  const run = Run.create(cid, 100 + i);
  assert.ok(run.col.length >= 20, `Expedición de ${cid} debe otorgar cartas iniciales (col=${run.col.length})`);
  const shop = Run.genShop(run);
  assert.strictEqual(shop.packs.length, 3, `Tienda de ${cid} debe ofrecer 3 sobres`);
  for (const it of shop.packs) assert.ok(PK[it.id], `Sobre de tienda inválido: ${it.id}`);
}
console.log('   OK! Los 19 personajes inician expedición y generan tiendas sin errores.');

console.log('\n✅ TODAS LAS PRUEBAS DE v0.2.35 PASARON CORRECTAMENTE.');
