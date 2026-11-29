/* Suite de verificación v0.2.43 — Personaje Bruce Banner / Hulk y Sobre C22.
 * Verifica catálogo, rarezas, artes, perfil en Expedición/Rush, ausencia en rivales y reglas clave.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');

const dl = '/working_dir/c_5902b124b27485fb/downloads';
const c22Dir = '/working_dir/c_5902b124b27485fb/artifacts/file_generation/ttl=63d/intermediate/c22-hulk';

const MR = {
  CARDS: {}, PACKS: {}, CHARACTERS: {}, RELICS: {}, STARTERS: {}, FOES: {}, BOSSES: {}, ACTS: [{ foes: [], elites: [] }],
  CARD_FACES: {}, ECONOMY: { version: 1, packPrice: 28 }, CHAR_LAND_SETS: {}
};
const origLoad = Module._load;
Module._load = (req, p, m) => (req === '../js/ns.js' || req === './ns.js') ? MR : origLoad(req, p, m);

require(path.join(dl, 'cards.js'));
for (const fn of ['c1.js', 'c5.js', 'c6-c7-heroes.js', 'c8-c19-packs.js', 'c21-disa.js', 'moxfield-c1-c15-041.js', 'moxfield-c15-c21-041.js', 'perfiles-personajes-041.js', 'sobres-20.js']) {
  try { require(path.join(dl, fn)); } catch (e) {}
}

// Cargar C22 y luego política 042 + fase 2
require(path.join(c22Dir, 'assets/content/c22-hulk.js'));
require(path.join(dl, 'verify_catalogo-politica-042.js'));

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('PASS C22:', name); }

test('Sobre C22 tiene exactamente 50 cartas válidas con distribución 16 C / 20 U / 10 R / 4 M', () => {
  const pk = MR.PACKS.c22;
  assert(pk, 'MR.PACKS.c22 debe existir');
  assert.strictEqual(pk.b1Printings.length, 50, 'C22 debe tener 50 cartas');
  assert.strictEqual(new Set(pk.b1Printings).size, 50, 'Sin IDs duplicados en C22');
  const counts = { C: 0, U: 0, R: 0, M: 0 };
  for (const id of pk.b1Printings) {
    assert(MR.CARDS[id], 'Carta faltante en MR.CARDS: ' + id);
    counts[pk.rarities[id]]++;
  }
  assert.deepStrictEqual(counts, { C: 16, U: 20, R: 10, M: 4 });
});

test('Personaje Hulk registrado en Expedición y Rush (CHARACTERS, STARTERS, CHAR_PROFILES, CHAR_LAND_SETS) y NO en rivales (FOES/ACTS)', () => {
  assert(MR.CHARACTERS.hulk && MR.CHARACTERS.hulk.playable === true);
  assert(MR.STARTERS.hulk && MR.STARTERS.hulk.pack === 'c22');
  assert.strictEqual(MR.CHAR_LAND_SETS.hulk, 'msh');
  assert.strictEqual(MR.getCharProfiles('hulk').length, 1);
  assert.strictEqual(MR.FOES.hulk, undefined, 'Hulk NO debe estar en MR.FOES');
  assert((MR.ACTS || []).every(a => !(a && a.foes && a.foes.includes('hulk'))), 'Hulk NO debe estar en MR.ACTS');
});

test('Todos los artes locales de C22 (perfil, sobre y 51 caras de Scryfall) existen en disco', () => {
  assert(fs.existsSync(path.join(c22Dir, 'art/portraits/hulk.webp')));
  assert(fs.existsSync(path.join(c22Dir, 'art/packs/c22.webp')));
  for (const id of MR.PACKS.c22.b1Printings) {
    if (id.startsWith('c22_')) {
      const img = MR.CARDS[id].faceImage;
      assert(fs.existsSync(path.join(c22Dir, img)), 'Falta arte: ' + img);
    }
  }
  const backImg = MR.CARDS.c22_bruce_banner__b.faceImage;
  assert(fs.existsSync(path.join(c22Dir, backImg)), 'Falta arte trasero de Hulk: ' + backImg);
});

test('Auxiliares de C22 (cara trasera __b y ficha Ciudadano) no se filtran a sobres genéricos', () => {
  const pool = (MR.PACKS.pk_aleatorio.common || []).concat(MR.PACKS.pk_aleatorio.rare || []);
  assert(!pool.includes('c22_bruce_banner__b'));
  assert(!pool.includes('c22_tok_citizen'));
});

test('Motor engine-hulk-043.js: reemplazo de contadores (Hardened Scales + Branching Evolution) y transformación DFC', () => {
  // Duel stub mínimo para probar hooks reales de engine-hulk-043.js
  function FakeDuel() {
    this.s = { turn: 1, phase: 'main1', attackers: [] };
    this.q = [];
    this.players = [
      { field: [], hand: [], grave: [], lib: [], exile: [], manaPool: {} },
      { field: [], hand: [], grave: [], lib: [], exile: [], manaPool: {} }
    ];
  }
  FakeDuel.prototype.P = function (i) { return this.players[i]; };
  FakeDuel.prototype.blanked = () => false;
  FakeDuel.prototype.isCreature = c => MR.CARDS[c.id] && MR.CARDS[c.id].type === 'creature';
  FakeDuel.prototype.creatures = function (i) { return this.players[i].field.filter(c => this.isCreature(c)); };
  FakeDuel.prototype.find = function (uid) { return this.players[0].field.concat(this.players[1].field).find(c => c.uid === uid) || null; };
  FakeDuel.prototype.current = function (c) { return !!this.find(c.uid); };
  FakeDuel.prototype.hasType = function (c, sub) { return (MR.CARDS[c.id].types || []).includes(sub); };
  FakeDuel.prototype.addCounters = function (c, n) { c.counters = (c.counters || 0) + n; };
  FakeDuel.prototype.hurt = function (c, n) { c.dmg = (c.dmg || 0) + n; };
  FakeDuel.prototype.log = () => {};
  FakeDuel.prototype.emit = () => {};
  MR.Duel = FakeDuel;

  require(path.join(c22Dir, 'assets/js/engine-hulk-043.js'));

  const g = new FakeDuel();
  const bruce = { uid: 1, id: 'c22_bruce_banner', pl: 0, counters: 0 };
  const scales = { uid: 2, id: 'c22_hardened_scales', pl: 0 };
  const branch = { uid: 3, id: 'c22_branching_evolution', pl: 0 };
  g.players[0].field.push(bruce, scales, branch);

  // Positivo: (1 + 1) * 2 = 4 contadores
  g.addCounters(bruce, 1);
  assert.strictEqual(bruce.counters, 4, 'Hardened Scales (+1) + Branching Evolution (x2) deben dar 4 contadores');

  // Positivo: Transformación DFC Bruce Banner -> The Incredible Hulk conserva contadores
  MR.AV_OPS.c22TransformSelf.call(g, { to: 'c22_bruce_banner__b' }, { pl: 0, src: bruce });
  assert.strictEqual(bruce.id, 'c22_bruce_banner__b');
  assert.strictEqual(bruce.counters, 4);

  // Positivo + Interacción: Enrage en The Incredible Hulk encola disparo en pila
  g.hurt(bruce, 2, false, 1, null);
  assert.strictEqual(g.q.length, 1);
  assert.strictEqual(g.q[0].ops[0].a, 'c22HulkEnrageResolve');
});

console.log(JSON.stringify({ totalPassed: passed, status: 'ALL_C22_PASS' }));
