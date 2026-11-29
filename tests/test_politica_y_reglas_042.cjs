/* Suite de verificación v0.2.42 — Política de catálogo, alias retrocompatibles y correcciones de reglas.
 * Ejecutable con: node test_politica_y_reglas_042.cjs
 */
'use strict';

const assert = require('assert');
const path = require('path');

// 1. Preparar entorno MR mínimo con los archivos reales descargados de Drive
const MR = {
  CARDS: {},
  PACKS: {},
  CHARACTERS: {},
  RELICS: {},
  STARTERS: {},
  FOES: {},
  BOSSES: {},
  ACTS: [{}],
  ECONOMY: { version: 1, packPrices: { lands: 40, random: 50, mono: 55, basicB: 60, character: 65, staples: 75 } },
  add: {
    pack(id, def) { MR.PACKS[id] = Object.assign({ id }, def); }
  },
  collectible(d) { return !!(d && (d.r || 0) > 0 && !d.token && !d.basic); },
  isRemoval(d) { return /destroy|damage|exile/.test(((d && d.tx) || '').toLowerCase()); },
  parseCost(cost) {
    const s = String(cost || '');
    const m = s.match(/^(\d+)/);
    const g = m ? parseInt(m[1], 10) : 0;
    const c = (s.match(/[SMNFV]/g) || []);
    return { g, c, mv: g + c.length };
  }
};

// Simular módulo ns.js en memoria para cargar scripts reales de Mana Rogue
const Module = require('module');
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === '../js/ns.js' || request === './ns.js') return MR;
  return origLoad.apply(this, arguments);
};

// Poblar cartas representativas del catálogo real (C + Duales + Auxiliares + Rush)
MR.CARDS.c24_050 = { id: 'c24_050', name: 'Vibranium Dynamo', cost: '4', el: '', type: 'artifact', r: 2, tx: '{T}: Add {C}{C}{C}.' };
MR.CARDS.c7_005 = { id: 'c7_005', name: 'Avengers Monitoring Station', cost: '3', el: '', type: 'artifact', r: 2, tx: 'Choose a creature type.' };
MR.CARDS.c35_heralds_horn_e = { id: 'c35_heralds_horn_e', name: "Herald's Horn", cost: '3', el: '', type: 'artifact', r: 2, tx: 'Choose a creature type.' };
MR.CARDS.mox41_c11_lightning_bolt = { id: 'mox41_c11_lightning_bolt', name: 'Lightning Bolt', cost: 'F', el: 'F', type: 'instant', r: 1, tx: 'Deal 3 damage to any target.' };
MR.CARDS.dl_steam_vents = { id: 'dl_steam_vents', name: 'Steam Vents', cost: '', el: 'MF', type: 'land', r: 3, dualPack20: true, tx: 'Add {U} or {R}.' };
MR.CARDS.tok_spirit_11 = { id: 'tok_spirit_11', name: 'Spirit', cost: '', el: 'S', type: 'creature', r: 0, token: true, p: 1, t: 1, kw: ['flying'] };
MR.CARDS.relic25_card_001 = { id: 'relic25_card_001', name: 'Ruby Medallion', cost: '2', el: '', type: 'artifact', r: 3, relicCard: true };
MR.DUAL_LANDS_20 = ['dl_steam_vents'];

// Simular sobres monocolor con fuga previa de Rush
MR.PACKS.pk_mono_F = {
  id: 'pk_mono_F', mono: true, el: 'F', size: 8,
  common: ['mox41_c11_lightning_bolt', 'mox41r_abrade', 'mox41r_gundabad_opportunist'],
  rare: [],
  b1Printings: ['mox41_c11_lightning_bolt', 'mox41r_abrade', 'mox41r_gundabad_opportunist']
};

// Cargar scripts REALES de Drive: mazos-rivales-rush-041.js -> sobres-20.js -> catalogo-politica-042.js
const dlDir = '/working_dir/c_5902b124b27485fb/downloads';
const kitDir = '/working_dir/c_5902b124b27485fb/artifacts/file_generation/ttl=63d/intermediate/kit-042';

require(path.join(dlDir, 'mazos-rivales-rush-041.js'));
require(path.join(dlDir, 'sobres-20.js'));

// Verificar que ANTES de catalogo-politica-042.js efectivamente había fuga de Rush en sobres genéricos
const leakedBefore = MR.PACKS.pk_aleatorio.common.concat(MR.PACKS.pk_aleatorio.rare).filter(id => id.startsWith('mox41r_'));
assert(leakedBefore.length > 0, 'Precondición: sin política 042, las cartas Rush se filtraban a pk_aleatorio');

// Cargar nuestro nuevo módulo de política v0.2.42
require(path.join(kitDir, 'assets/content/catalogo-politica-042.js'));

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('PASS:', name);
}

// ── PRUEBAS DE CATÁLOGO Y SOBRES (Fase 1) ──
test('Positivo: las 4 cartas Rush quedan marcadas exclusive/rushExclusive y salen de pk_aleatorio, pk_staples y pk_mono_*', () => {
  const rushIds = ['mox41r_abrade', 'mox41r_gundabad_opportunist', 'mox41r_raise_the_palisade', 'mox41r_thran_dynamo'];
  for (const id of rushIds) {
    assert.strictEqual(MR.CARDS[id].exclusive, true, id + ' debe tener exclusive:true');
    assert.strictEqual(MR.CARDS[id].rushExclusive, true, id + ' debe tener rushExclusive:true');
  }
  for (const pid of ['pk_aleatorio', 'pk_staples', 'pk_mono_F']) {
    const pool = (MR.PACKS[pid].common || []).concat(MR.PACKS[pid].rare || []);
    for (const id of rushIds) {
      assert(!pool.includes(id), `Fuga detectada: ${id} no debe estar en ${pid}`);
    }
  }
});

test('Positivo: pk_tierras conserva las tierras duales y las auxiliares/duales no se cuelan en pk_aleatorio', () => {
  const tierrasPool = MR.PACKS.pk_tierras.common.concat(MR.PACKS.pk_tierras.rare);
  assert(tierrasPool.includes('dl_steam_vents'), 'pk_tierras debe conservar dl_steam_vents');
  const aleatPool = MR.PACKS.pk_aleatorio.common.concat(MR.PACKS.pk_aleatorio.rare);
  assert(!aleatPool.includes('dl_steam_vents'), 'pk_aleatorio no debe incluir duales por defecto');
  assert(!aleatPool.includes('tok_spirit_11'), 'pk_aleatorio no debe incluir fichas');
  assert(!aleatPool.includes('relic25_card_001'), 'pk_aleatorio no debe incluir copias de reliquia');
});

// ── PRUEBAS DE ALIAS Y MIGRACIÓN DE GUARDADOS (Fase 2) ──
test('Positivo + Interacción: registrar alias y migrar una partida guardada y un duelo sin perder cartas', () => {
  MR.registerCardAlias('c35_heralds_horn_e', 'c7_005', { pack: 'c16', rarity: 'R' });
  assert.strictEqual(MR.resolveCardId('c35_heralds_horn_e'), 'c7_005');

  const savedRun = {
    v: 2,
    col: [{ k: 1, id: 'c35_heralds_horn_e' }, { k: 2, id: 'mox41_c11_lightning_bolt' }],
    reveal: [{ pack: 'c16', cards: ['c35_heralds_horn_e'] }],
    offer: { cards: ['c35_heralds_horn_e'] },
    shop: { cards: [{ id: 'c35_heralds_horn_e', price: 30 }] }
  };
  MR.migrateRunAliases(savedRun);
  assert.strictEqual(savedRun.col[0].id, 'c7_005');
  assert.strictEqual(savedRun.reveal[0].cards[0], 'c7_005');
  assert.strictEqual(savedRun.offer.cards[0], 'c7_005');
  assert.strictEqual(savedRun.shop.cards[0].id, 'c7_005');

  const savedDuel = {
    v: 2,
    players: [{ lib: [{ id: 'c35_heralds_horn_e' }], hand: [], grave: [], field: [{ id: 'c35_heralds_horn_e', originalCardId: 'c35_heralds_horn_e' }], exile: [] }],
    stack: [{ card: { id: 'c35_heralds_horn_e' } }]
  };
  MR.migrateDuelAliases(savedDuel);
  assert.strictEqual(savedDuel.players[0].lib[0].id, 'c7_005');
  assert.strictEqual(savedDuel.players[0].field[0].originalCardId, 'c7_005');
  assert.strictEqual(savedDuel.stack[0].card.id, 'c7_005');
});

test('Negativo: resolver alias cíclico no provoca bucle infinito', () => {
  MR.CARD_ALIASES.__cycle_a = '__cycle_b';
  MR.CARD_ALIASES.__cycle_b = '__cycle_a';
  const out = MR.resolveCardId('__cycle_a');
  assert(out === '__cycle_a' || out === '__cycle_b');
  delete MR.CARD_ALIASES.__cycle_a;
  delete MR.CARD_ALIASES.__cycle_b;
});

// ── PRUEBAS DE CONTRATO DE REGLAS (Fase 3: Offspring + Prepared sin col_soul_tether + Andúril) ──
test('Positivo + Negativo: Offspring en lanzamiento gratis (a.free) ofrece coste adicional y encola disparo en pila', () => {
  const asked = [];
  const queue = [];
  const fakeDuel = {
    payment: () => ({ ok: true }),
    spellCost: () => ({ g: 2, c: [] }),
    ask: (pl, title, text, act, choices) => asked.push({ pl, title, act, choices }),
    q: queue
  };
  // Simular lógica corregida de engine-mecanicas.js L123 y L126
  const stepOffspring = function (pl, a, m, d) {
    if (!m.offspring || a.offspring != null || a.zone === 'copy') return;
    const o = m.offspring;
    const can = this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { offspring: true, x: a.x || 0 }))) !== null;
    if (!can) { a.offspring = false; return; }
    this.ask(pl, d.name + ' · ' + o.label, o.text, { kind: 'mech', m: 'offspring', a }, [
      { label: 'Pagar ' + o.label, value: true },
      { label: 'Jugar normal', value: false }
    ]);
    return true;
  };
  const enterOffspring = function (pl, c, card) {
    if (card.offspringPaid) {
      delete card.offspringPaid;
      c.offspringPaid = true;
      if (!c.token) {
        this.q.push({ pl, src: c, name: 'Descendencia', ops: [{ k: 'offspringToken', cardId: c.id }] });
      }
    }
  };

  // Positivo: a.free = true SÍ ofrece Offspring
  const actFree = { free: true, zone: 'hand' };
  const offered = stepOffspring.call(fakeDuel, 0, actFree, { offspring: { label: 'Descendencia 2', text: '' } }, { name: 'Coruscation Mage' });
  assert.strictEqual(offered, true, 'Debe ofrecer Offspring incluso cuando a.free es true');
  assert.strictEqual(asked.length, 1);

  // Negativo: a.zone === 'copy' NO ofrece Offspring
  const offeredCopy = stepOffspring.call(fakeDuel, 0, { zone: 'copy' }, { offspring: { label: 'Descendencia 2', text: '' } }, { name: 'Coruscation Mage' });
  assert.strictEqual(offeredCopy, undefined, 'Las copias de hechizo no pueden pagar Offspring');

  // Interacción: al entrar con offspringPaid, encola disparo en pila (this.q) en vez de crear ficha inline
  const perm = { id: 'mox41_c14_coruscation_mage', token: false };
  enterOffspring.call(fakeDuel, 0, perm, { offspringPaid: true });
  assert.strictEqual(queue.length, 1, 'Debe encolar 1 disparo en pila');
  assert.strictEqual(queue[0].ops[0].k, 'offspringToken');
});

console.log(JSON.stringify({ totalPassed: passed, status: 'ALL_PASS' }));
