/* Mana Rogue v0.2.97 — una sola expedición.
 * La antigua «Expedición Rush» se llama ahora solo «Expedición» y es la única que se puede empezar.
 * Desde v0.2.98 los guardados clásicos se retiran al cargar; el modo actual sigue siendo reanudable.
 * DOM simulado (linkedom) con los módulos reales de interfaz. */
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');
const M = require(process.env.MR_AUDIT_LOADER || './load.cjs');
const ROOT = process.env.MR_AUDIT_LOADER ? path.resolve(path.dirname(process.env.MR_AUDIT_LOADER), '..') : path.join(__dirname, '..');

const { window } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const { document } = window;
window.MR = M; window.innerWidth = 393; window.innerHeight = 852; window.scrollTo = () => {};
window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 90, height: 120 });
const saved = new Map(), errors = [];
const context = vm.createContext({
  window, document,
  localStorage: { getItem: k => saved.get(k) || null, setItem: (k, v) => saved.set(k, String(v)), removeItem: k => saved.delete(k), key: i => Array.from(saved.keys())[i] ?? null, get length() { return saved.size; } },
  setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout, console: { log: console.log, warn: () => {}, error: e => errors.push(String(e)) }
});
for (const f of ['ui-core.js', 'ui-duel.js', 'ui-packs.js', 'ui-deck.js', 'ui-run.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js', f), 'utf8'), context);
const { UI, Run, CARDS } = M;
const App = M.App;
UI.fast = true; UI.sfx.on = false; UI.init();

let tests = 0, failed = 0;
function test(name, fn) {
  tests++;
  try { fn(); console.log('PASS 097 ' + name); }
  catch (e) { failed++; console.error('FAIL 097 ' + name + '\n' + (e && e.stack || e)); }
  finally { try { UI.closeModal(); } catch (e) { /* sin ventana */ } }
}
const text = sel => (document.querySelector(sel) || {}).textContent || '';
const hasRush = s => /\bRush\b/.test(s);
function resetSaves() { for (const k of Array.from(saved.keys())) saved.delete(k); App.run = null; App.duel = null; App.practice = null; App.slot = null; }

test('El menú principal tiene una sola «Nueva expedición» y no nombra «Rush»', () => {
  resetSaves(); UI.home();
  assert.equal(document.querySelectorAll('.home [data-a="newRun"]').length, 1);
  assert.equal(document.querySelectorAll('.home [data-a="newRunRush"]').length, 0, 'sin botón aparte de Expedición Rush');
  assert.ok(!hasRush(text('.home')), 'el menú no dice «Rush»');
});

test('«Nueva expedición» empieza la expedición con mazo de tierras aparte (la antigua Rush)', () => {
  resetSaves(); UI.home();
  UI.actions.newRun();
  assert.ok(!hasRush(text('#app')), 'pantalla de ranuras sin «Rush»');
  assert.match(text('#app'), /Nueva expedición/);
  UI.actions.slotNew(0);
  assert.ok(!hasRush(text('#app')), 'selección de senda sin «Rush»');
  assert.match(text('#app'), /mazo aparte/);
  UI.actions.begin('doom', 0);
  assert.ok(App.run, 'hay expedición');
  assert.equal(App.run.rush, true, 'la expedición nueva es la de mazo de tierras aparte');
  assert.ok(Run.rushLandMax(App.run) >= 10);
});

test('El enlace antiguo newRunRush lleva a lo mismo', () => {
  resetSaves(); UI.home();
  assert.equal(typeof UI.actions.newRunRush, 'function');
  UI.actions.newRunRush(); UI.actions.slotNew(1); UI.actions.begin('doom', 0);
  assert.equal(App.run.rush, true);
});

const prefix = 'mana-rogue-expediciones-v2:';
const oldBook = 'mana-rogue-expediciones-v1';
const oldSlot = 'mana-rogue-v3';
const saveRun = (rush, seed) => ({ contentVersion: M.CONTENT_VERSION, run: Run.create('doom', seed, { rush }), practice: null, duel: null });
const savePractice = { contentVersion: M.CONTENT_VERSION, run: null, practice: { starter: 'doom' }, duel: null };
const hall = [{ id: 'victoria-de-prueba' }];
const slotKey = i => prefix + 'slot:' + i;
const seedStorage = (key, value) => saved.set(key, JSON.stringify(value));
const stored = key => JSON.parse(saved.get(key) || 'null');
function reloadBook() {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/ui-run.js'), 'utf8'), context);
  return M.App;
}
test('La actualización quita solo lo clásico de las ranuras y rectifica la última ranura', () => {
  saved.clear();
  const keep = saveRun(true, 9801);
  seedStorage(slotKey(0), saveRun(false, 9800));
  seedStorage(slotKey(1), keep);
  seedStorage(prefix + 'practice', savePractice);
  seedStorage(prefix + 'meta', { version: 2, lastSlot: 0, hall });
  const app = reloadBook();
  assert.equal(app.load(0), null);
  assert.deepEqual(JSON.parse(JSON.stringify(app.load())), keep);
  assert.deepEqual(stored(slotKey(1)), keep);
  assert.deepEqual(stored(prefix + 'practice'), savePractice);
  assert.deepEqual(stored(prefix + 'meta'), { version: 2, lastSlot: null, hall });
  assert.equal(stored(slotKey(0)), null);
  assert.ok(!saved.has(prefix + 'journal'));
  UI.actions.savedRuns();
  assert.equal(document.querySelector('[data-a="resume:0"]'), null);
  assert.ok(document.querySelector('[data-a="resume:1"]'));
  assert.ok(document.querySelector('[data-a="slotNew:0"]'));
});
test('Un libro antiguo importado conserva Rush, duelo libre e historial', () => {
  saved.clear();
  const unmarked = saveRun(false, 9802);
  delete unmarked.run.rush;
  const current = saveRun(true, 9803);
  seedStorage(oldBook, { slots: [current, unmarked, null], lastSlot: 1, practice: savePractice, hall });
  const app = reloadBook();
  assert.equal(app.load(1), null);
  assert.deepEqual(JSON.parse(JSON.stringify(app.load(0))), current);
  assert.deepEqual(stored(prefix + 'practice'), savePractice);
  assert.deepEqual(stored(prefix + 'meta').hall, hall);
  assert.ok(!saved.has(oldBook));
});
test('La clave más antigua tampoco puede restaurar una expedición clásica', () => {
  saved.clear(); seedStorage(oldSlot, saveRun(false, 9804));
  const app = reloadBook();
  assert.equal(app.load(0), null);
  assert.ok(!saved.has(oldSlot));
  assert.equal(stored(slotKey(0)), null);
});
test('El diario pendiente no vuelve a introducir la expedición clásica', () => {
  saved.clear();
  seedStorage(prefix + 'meta', { version: 2, lastSlot: null, hall });
  seedStorage(prefix + 'journal', [['slot:0', JSON.stringify(saveRun(false, 9805))]]);
  const app = reloadBook();
  assert.equal(app.load(0), null);
  assert.equal(stored(slotKey(0)), null);
  assert.ok(!saved.has(prefix + 'journal'));
});
test('El selector de Pantlaza explica las tierras separadas en vez de ilimitadas', () => {
  UI.actions.newRun();
  UI.actions.starter('pantlaza', 0);
  assert.match(text('#overlay'), /mazo aparte/);
  assert.doesNotMatch(text('#overlay'), /ilimitadas/);
});

test('«Cómo se juega» explica el mazo de tierras aparte sin hablar de «Rush»', () => {
  UI.actions.howTo();
  const t = text('#overlay');
  assert.match(t, /mazo de tierras aparte/);
  assert.ok(!hasRush(t));
});

test('Ninguna carta nombra «Rush» como modo de juego', () => {
  const bad = Object.values(CARDS).filter(d => d && /\b1v1 Rush\b/.test((d.tx || '') + ' ' + (d.text || ''))).map(d => d.id);
  assert.deepEqual(bad, []);
});

test('Sin errores de interfaz', () => {
  assert.deepEqual(errors, []);
});

console.log(JSON.stringify({ expedicion097Tests: tests, failed }));
process.exitCode = failed ? 1 : 0;
