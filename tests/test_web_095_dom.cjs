'use strict';
/* Mana Rogue v0.2.95 — jugar en el navegador (assets/js/ui-web-095.js).
 * Se carga el módulo en un DOM simulado (linkedom) con un MR.UI mínimo y se comprueba:
 * copia de seguridad (exportar / validar / importar), topes del duelo en escritorio, botones del menú,
 * botón Atrás del navegador, atajos de teclado y que en la app Android no se active el modo navegador. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');

const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'assets/js/ui-web-095.js'), 'utf8');

function boot(opt = {}) {
  const { window } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
  const { document } = window;
  const store = new Map(Object.entries(opt.storage || {}));
  const localStorage = {
    get length() { return store.size; },
    key: i => Array.from(store.keys())[i] ?? null,
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  const log = { back: 0, push: 0, replace: 0, reload: 0, mrBack: 0, saves: 0, modal: [], toast: [], clicks: [] };
  const history = {
    back: () => { log.back++; },
    pushState: () => { log.push++; },
    replaceState: () => { log.replace++; }
  };
  window.history = history;
  const location = { protocol: opt.protocol || 'https:', reload: () => { log.reload++; } };
  const navigator = { userAgent: opt.ua || 'Mozilla/5.0 (Windows NT 10.0) Chrome/130', clipboard: null };
  const fine = !!opt.fine;
  window.innerWidth = opt.w || 393;
  window.innerHeight = opt.h || 852;
  window.matchMedia = q => ({ matches: /pointer: fine/.test(q) ? fine : false });
  document.fullscreenEnabled = opt.fullscreen !== false;
  const listeners = {};
  const addWin = window.addEventListener.bind(window);
  window.addEventListener = (ev, fn, o) => { (listeners[ev] = listeners[ev] || []).push(fn); addWin(ev, fn, o); };

  const UI = {
    actions: {},
    esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    modal: html => { log.modal.push(html); const ov = document.getElementById('overlay'); ov.innerHTML = html; ov.hidden = false; },
    toast: t => log.toast.push(t),
    home: () => {
      document.getElementById('app').innerHTML = '<div class="home"><button class="btn" style="--i:6" data-a="uiThemeMenu">Tema</button><button class="btn" style="--i:7" data-a="duelPerf">Fluidez y rendimiento</button></div>';
    }
  };
  const MR = { UI, VERSION: '0.2.95', CARDS: {}, App: { save: () => { log.saves++; } } };
  window.MR = MR;
  window.MRBack = () => { log.mrBack++; };
  const ctx = {
    window, document, navigator, location, history, localStorage, screen: {},
    setTimeout, clearTimeout, console, JSON, Promise, Event: window.Event, Blob, URL, alert: () => {}
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'ui-web-095.js' });
  return { window, document, MR, UI, log, store, listeners };
}

const results = [];
function test(name, fn) {
  try { fn(); results.push(true); console.log('✓ ' + name); }
  catch (e) { results.push(false); console.log('✗ ' + name + '\n  ' + (e && e.stack || e).toString().split('\n').slice(0, 3).join('\n  ')); }
}

test('La copia de seguridad recoge solo las claves de Mana Rogue y guarda antes', () => {
  const t = boot({ storage: { 'mana-rogue-v3': '{"a":1}', 'mana-rogue-expediciones-v2:slot:0': '{"run":1}', 'otro-juego': 'x' } });
  const c = t.MR.web095.collectSave();
  assert.equal(t.log.saves, 1, 'App.save antes de exportar');
  assert.equal(c.app, 'mana-rogue');
  assert.equal(c.kind, 'backup');
  assert.deepEqual(Object.keys(c.keys).sort(), ['mana-rogue-expediciones-v2:slot:0', 'mana-rogue-v3']);
});

test('Validación de la copia: rechaza texto roto, otra app, claves ajenas y copias vacías', () => {
  const { parseSave } = boot().MR.web095;
  assert.ok(parseSave('no es json').error);
  assert.ok(parseSave(JSON.stringify({ app: 'otra', kind: 'backup', keys: { 'mana-rogue-v3': '1' } })).error);
  assert.ok(parseSave(JSON.stringify({ app: 'mana-rogue', kind: 'backup', keys: { 'evil': '1' } })).error);
  assert.ok(parseSave(JSON.stringify({ app: 'mana-rogue', kind: 'backup', keys: { 'mana-rogue-v3': 5 } })).error);
  assert.ok(parseSave(JSON.stringify({ app: 'mana-rogue', kind: 'backup', keys: {} })).error);
  const ok = parseSave(JSON.stringify({ app: 'mana-rogue', kind: 'backup', v: 1, keys: { 'mana-rogue-v3': '{}' } }));
  assert.equal(ok.error, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(ok.keys)), { 'mana-rogue-v3': '{}' });
});

test('Importar reemplaza todas las claves, bloquea App.save y recarga', () => {
  const t = boot({ storage: { 'mana-rogue-v3': 'viejo', 'mana-rogue-ui-theme': 'bronce', 'otro-juego': 'x' } });
  const text = JSON.stringify({ app: 'mana-rogue', kind: 'backup', v: 1, version: '0.2.94', keys: { 'mana-rogue-v3': 'nuevo' } });
  t.document.body.insertAdjacentHTML('beforeend', '<textarea id="web-backup-paste"></textarea>');
  t.document.getElementById('web-backup-paste').value = text;
  t.UI.actions.webImportText();
  assert.match(t.log.modal.at(-1), /Importar y reiniciar/);
  assert.equal(t.store.get('mana-rogue-v3'), 'viejo', 'no cambia nada hasta confirmar');
  t.UI.actions.webBackupApply();
  assert.equal(t.store.get('mana-rogue-v3'), 'nuevo');
  assert.equal(t.store.has('mana-rogue-ui-theme'), false, 'las claves que no están en la copia se borran');
  assert.equal(t.store.get('otro-juego'), 'x', 'lo que no es de Mana Rogue no se toca');
  assert.equal(t.log.reload, 1);
  const before = t.log.saves;
  t.MR.App.save();
  assert.equal(t.log.saves, before, 'App.save ya no escribe encima de la copia importada');
});

test('Duelo: topes normales en el móvil y más grandes en escritorio', () => {
  const phone = boot({ fine: false, w: 393, h: 852 });
  assert.equal(phone.UI.duelLimits(), null);
  assert.equal(phone.document.documentElement.classList.contains('mr-desk'), false);
  const small = boot({ fine: true, w: 900, h: 700 });
  assert.equal(small.UI.duelLimits(), null, 'ventana estrecha: diseño de móvil');
  const desk = boot({ fine: true, w: 1280, h: 800 });
  assert.ok(desk.document.documentElement.classList.contains('mr-desk'));
  assert.deepEqual(JSON.parse(JSON.stringify(desk.UI.duelLimits())), { hand: 136, handVh: 0.17, perm: 120, permCombat: 168 });
  const big = boot({ fine: true, w: 1920, h: 1080 });
  const L = big.UI.duelLimits();
  assert.ok(L.hand <= 168 && L.perm <= 150 && L.permCombat <= 210 && L.hand > 118 && L.perm > 108);
});

test('ui-duel.js usa los topes ajustables y index.html carga el módulo antes de main.js', () => {
  const duel = fs.readFileSync(path.join(ROOT, 'assets/js/ui-duel.js'), 'utf8');
  assert.match(duel, /UI\.duelLimits\(\)/);
  assert.match(duel, /LIM\.permCombat \|\| 152/);
  assert.match(duel, /LIM\.perm \|\| 108/);
  assert.match(duel, /LIM\.hand \|\| 118/);
  const html = fs.readFileSync(path.join(ROOT, 'assets/index.html'), 'utf8');
  const a = html.indexOf('js/ui-web-095.js'), b = html.indexOf('js/main.js'), c = html.indexOf('js/ui-fx-071.js');
  assert.ok(a > c && a < b, 'ui-web-095.js va entre ui-fx-071.js y main.js');
  assert.ok(html.includes('css/web-095.css'));
});

test('Menú principal: pantalla completa y copia de seguridad tras «Fluidez y rendimiento»', () => {
  const t = boot();
  t.UI.home();
  const btns = Array.from(t.document.querySelectorAll('.home [data-a]')).map(b => b.dataset.a);
  assert.deepEqual(btns, ['uiThemeMenu', 'duelPerf', 'webFullscreen', 'webBackup']);
  t.UI.home();
  assert.equal(t.document.querySelectorAll('.home [data-a="webBackup"]').length, 1, 'sin duplicados');
  const noFs = boot({ fullscreen: false });
  noFs.UI.home();
  assert.equal(noFs.document.querySelector('[data-a="webFullscreen"]'), null);
});

test('App Android (WebView): sin pantalla completa, sin guardia de historial, copia solo por texto', () => {
  const t = boot({ ua: 'Mozilla/5.0 (Linux; Android 14; Pixel; wv) Chrome/130', protocol: 'file:' });
  assert.equal(t.MR.web095.inApp, true);
  assert.equal(t.log.push, 0, 'el Atrás lo gestiona MainActivity.java');
  t.UI.home();
  assert.equal(t.document.querySelector('[data-a="webFullscreen"]'), null);
  t.UI.actions.webBackup();
  const html = t.log.modal.at(-1);
  assert.doesNotMatch(html, /webExportFile|webImportFile/);
  assert.match(html, /webCopyText/);
});

test('Botón Atrás del navegador: igual que en la app; en el menú principal deja salir', () => {
  const t = boot();
  assert.equal(t.log.replace, 1);
  assert.equal(t.log.push, 1, 'entrada de guardia');
  const pop = () => t.listeners.popstate.forEach(fn => fn({}));
  t.document.getElementById('app').innerHTML = '<div id="duel"></div>';
  pop();
  assert.equal(t.log.mrBack, 1);
  assert.equal(t.log.push, 2, 'se repone la guardia');
  t.UI.home();
  pop();
  assert.equal(t.log.back, 1, 'en el menú principal el Atrás sale de la página');
  assert.equal(t.log.mrBack, 1);
  t.UI.modal('<p>hola</p>');
  pop();
  assert.equal(t.log.mrBack, 2, 'con una ventana abierta en el menú, primero se cierra');
});

test('Atajos: Esc = atrás, 1–5 = fases del duelo (no con una ventana abierta ni escribiendo)', () => {
  const t = boot({ fine: true, w: 1280, h: 800 });
  const key = (k, target) => {
    const e = new t.window.Event('keydown', { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'key', { value: k });
    (target || t.document.body).dispatchEvent(e);
  };
  t.document.getElementById('app').innerHTML = '<div id="duel"><div id="steps">'
    + ['start', 'main1', 'combat', 'main2', 'end'].map(s => `<button data-step="${s}"></button>`).join('') + '</div><input id="txt"></div>';
  const clicked = [];
  t.document.querySelectorAll('#steps button').forEach(b => b.addEventListener('click', () => clicked.push(b.dataset.step)));
  key('3'); key('5');
  assert.deepEqual(clicked, ['combat', 'end']);
  key('Escape');
  assert.equal(t.log.mrBack, 1);
  key('2', t.document.getElementById('txt'));
  assert.deepEqual(clicked, ['combat', 'end'], 'escribiendo en un campo no hay atajos');
  t.UI.modal('<p>x</p>');
  key('1');
  assert.deepEqual(clicked, ['combat', 'end'], 'con una ventana abierta no se cambia de fase');
});

const ok = results.filter(Boolean).length;
console.log(`test_web_095_dom: ${ok}/${results.length} OK`);
if (ok !== results.length) process.exitCode = 1;
