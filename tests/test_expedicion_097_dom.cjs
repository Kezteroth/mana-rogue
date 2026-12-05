/* Mana Rogue v0.2.97 — una sola expedición.
 * La antigua «Expedición Rush» se llama ahora solo «Expedición» y es la única que se puede empezar.
 * Las expediciones clásicas guardadas antes siguen apareciendo en sus ranuras y se pueden terminar.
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

test('Una expedición clásica guardada antes se ve y se puede continuar', () => {
  resetSaves(); UI.home();
  App.slot = 2; App.run = Run.create('doom', 9701); App.duel = null; App.practice = null;
  assert.ok(!App.run.rush, 'partida clásica de prueba');
  assert.ok(App.save(), 'se guarda');
  App.run = null; App.slot = null;
  UI.actions.savedRuns();
  assert.match(text('#app'), /modo clásico/, 'se distingue en su ranura');
  UI.actions.resume(2);
  assert.ok(App.run && !App.run.rush, 'se reanuda tal cual');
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
