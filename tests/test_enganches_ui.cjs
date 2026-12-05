'use strict';
/**
 * 1.1 · Test de enganches UI (registrado en tools/validar.cjs).
 * Verifica que ui-duel.js e index.html conservan intactos todos los enganches del HUD,
 * v0.2.63 y Entrega 1, y que los módulos se cargan en el orden correcto.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const duelPath = path.join(ROOT, 'assets', 'js', 'ui-duel.js');
const indexPath = path.join(ROOT, 'assets', 'index.html');

const duel = fs.readFileSync(duelPath, 'utf8');
const html = fs.readFileSync(indexPath, 'utf8');

// 1. Exactamente 7 líneas con UI.hud en ui-duel.js
const hudLines = duel.split(/\r?\n/).filter(l => l.includes('UI.hud')).length;
assert.equal(
  hudLines,
  7,
  `Enganche roto en ui-duel.js: se esperaban exactamente 7 líneas con UI.hud (encontradas: ${hudLines})`
);

// 2. Llamadas obligatorias en ui-duel.js (v0.2.63 + Entrega 1)
const anim063Calls = (duel.match(/UI\.anim063\?\./g) || []).length;
assert.ok(
  anim063Calls >= 5,
  `Enganche roto en ui-duel.js: faltan llamadas a UI.anim063?. (se esperaban >= 5, encontradas: ${anim063Calls})`
);

const REQUIRED_DUEL_HOOKS = [
  'UI.audio?.renderMixerHTML',
  'UI.present?.mount',
  'UI.present?.wait',
  'UI.present?.paceMs',
  'UI.present?.showcaseHold',
  'UI.present?.enqueue',
  'UI.present?.flushQueue',
  'UI.present?.showReason',
  'UI.present?.confirmGuard',
  'UI.present?.sortHand',
  'UI.stack?.sync',
  'UI.stack?.handleResponse',
  'UI.stack?.onEvent',
  'UI.combatPreview?.scheduleSync',
  'UI.drag?.mount',
  'UI.fxBus?.captureMana',
  'UI.fxBus?.playBatch',
  'UI.fxBus?.combatHit',
  'UI.fxBus?.finishingBlow',
  'UI.audio?.setTension',
  'UI.audio?.playFanfare',
  'UI.drag?.sync',
  'UI.fxBus?.hitStop',
  'UI.fxBus?.flipIn',
  'UI.present?.setSlow',
  // v0.2.93: banners por tema (ui-banners-093.js)
  "UI.themeBanners?.src?.(e.pl === 0 ? 'your_turn' : 'foe_turn')",
  'UI.themeBanners.guard(b, rib)',
  'AI.legalBlocks(g, 1, {})',
  'UI.themeBanners?.combat?.(e, g)',
  '<div class="mull-plate"><h2>Tu mano inicial</h2></div>'
];

for (const hook of REQUIRED_DUEL_HOOKS) {
  assert.ok(
    duel.includes(hook),
    `Enganche faltante en assets/js/ui-duel.js: no se encontró "${hook}"`
  );
}

// 3. Orden de carga en assets/index.html
const REQUIRED_CSS = ['css/hud.css', 'css/pulido-063.css', 'css/pulido-e1.css', 'css/pulido-e2.css', 'css/pulido-e3.css', 'css/pulido-e4.css'];
let prevCssPos = -1;
for (const css of REQUIRED_CSS) {
  const pos = html.indexOf(css);
  assert.ok(pos !== -1, `Falta hoja de estilos en assets/index.html: "${css}"`);
  assert.ok(pos > prevCssPos, `Orden CSS incorrecto en assets/index.html: "${css}" debe ir después del anterior`);
  prevCssPos = pos;
}

const duelJsPos = html.indexOf('js/ui-duel.js');
assert.ok(duelJsPos !== -1, 'Falta js/ui-duel.js en assets/index.html');

const REQUIRED_JS_AFTER_DUEL = [
  'js/ui-hud.js',
  'js/ui-audio.js',
  'js/ui-anim-063.js',
  'js/ui-present.js',
  'js/ui-dev.js',
  'js/ui-stack.js',
  'js/ui-combat-preview.js',
  'js/ui-drag.js',
  'js/ui-fx-bus.js',
  'js/ui-banners-093.js',
  'js/ui-expedition-fx.js'
];
let prevJsPos = duelJsPos;
for (const js of REQUIRED_JS_AFTER_DUEL) {
  const pos = html.indexOf(js);
  assert.ok(pos !== -1, `Falta script en assets/index.html: "${js}"`);
  assert.ok(pos > prevJsPos, `Orden de scripts incorrecto en assets/index.html: "${js}" debe cargarse después de ui-duel.js y del módulo anterior`);
  prevJsPos = pos;
}

// 3b. v0.2.93: banners por tema. CSS antes de themes-070.css; ui-run.js marca «Guardar y salir» como btn-exit.
assert.ok(html.indexOf('css/banners-093.css') !== -1 && html.indexOf('css/banners-093.css') < html.indexOf('css/themes-070.css'), 'css/banners-093.css debe cargarse antes de css/themes-070.css');
assert.ok(html.indexOf('js/ui-banners-093.js') > html.indexOf('js/ui-themes-070.js'), 'js/ui-banners-093.js debe cargarse después de js/ui-themes-070.js');
assert.ok(fs.readFileSync(path.join(ROOT, 'assets', 'js', 'ui-run.js'), 'utf8').includes('class="btn btn-exit" data-a="saveExit"'), 'ui-run.js: «Guardar y salir» debe llevar la clase btn-exit (placa banner_exit del tema)');

// 4. Todos los scripts de index.html deben compilar (un error de sintaxis deja el juego en la pantalla de carga).
const vm = require('node:vm');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
for (const rel of scripts) {
  const file = path.join(ROOT, 'assets', rel);
  assert.ok(fs.existsSync(file), `index.html carga un script que no existe: ${rel}`);
  try { new vm.Script(fs.readFileSync(file, 'utf8'), { filename: rel }); }
  catch (e) { assert.fail(`Error de sintaxis en assets/${rel}: ${e.message}`); }
}

// 5. Regresiones de la revisión de las 5 entregas
const read = rel => fs.readFileSync(path.join(ROOT, 'assets', rel), 'utf8');
for (const rel of ['js/ui-duel.js', 'js/ui-drag.js', 'js/ui-present.js', 'js/ui-fx-bus.js', 'js/ui-stack.js']) {
  assert.ok(!/#row[01]/.test(read(rel)), `${rel} usa #row0/#row1, pero las filas de criaturas son #crea0/#crea1`);
}
assert.ok(!/flushQueue\([\s\S]{0,400}?\)\)\s*return ok;/.test(duel), 'act() no debe salir sin pump() tras ejecutar el toque guardado (congela el turno rival)');
assert.ok(duel.includes('id="crea0"') && duel.includes('id="crea1"'), 'ui-duel.js debe montar #crea0/#crea1');

console.log(`OK enganches UI: 7 líneas UI.hud, ${anim063Calls} UI.anim063?., ${REQUIRED_DUEL_HOOKS.length} enganches verificados y orden de index.html correcto.`);
