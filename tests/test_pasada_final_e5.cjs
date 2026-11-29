'use strict';
/**
 * Pasada final Entrega 5 (tests/test_pasada_final_e5.cjs):
 *  - 5.3 Simulador con 30 duelos completos (22 personajes + 8 semillas extra):
 *        0 errores, 0 atascos, 0 nodos huérfanos en #fx, turno IA <= 2.5s, bloqueado <= 45%.
 *  - Consolidación CSS: todos los pulido-063 / pulido-e1..e4 incluyen prefers-reduced-motion
 *        y cero URLs remotas.
 *  - Integridad de versiones: package.json, ns.js y AndroidManifest.xml coinciden (las mejoras de UI no cambian la versión;
 *    los lotes de cartas sí la suben).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const M = require('./load.cjs');
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

async function run() {
  // 1. Verificar archivos de versión intactos (regla de convivencia con Antigravity)
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const ns = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'ns.js'), 'utf8');
  assert.ok(ns.includes(`VERSION: '${pkg.version}'`), `ns.js debe coincidir con package.json (${pkg.version})`);
  const man = fs.readFileSync(path.join(ROOT, 'android/AndroidManifest.xml'), 'utf8');
  assert.ok(man.includes(`android:versionName="${pkg.version}"`) && /android:versionCode="\d+"/.test(man), `AndroidManifest.xml debe coincidir con package.json (${pkg.version})`);

  // 2. Auditoría CSS consolidada
  const cssFiles = [
    'css/pulido-063.css',
    'css/pulido-e1.css',
    'css/pulido-e2.css',
    'css/pulido-e3.css',
    'css/pulido-e4.css'
  ];
  for (const rel of cssFiles) {
    const txt = fs.readFileSync(path.join(ASSETS, rel), 'utf8');
    assert.ok(!/https?:\/\//i.test(txt), `${rel} no debe contener URLs remotas`);
    assert.ok(txt.includes('prefers-reduced-motion'), `${rel} debe incluir @media (prefers-reduced-motion: reduce)`);
  }

  // 3. Simulador con 30 duelos completos (22 personajes + 8 partidas extra con distintas semillas)
  const sandbox = {
    window: null,
    document: { getElementById: () => ({ children: [] }) },
    MR: {
      CARDS: M.CARDS,
      Duel: M.Duel,
      AI: M.AI,
      STARTERS: M.STARTERS,
      FOES: M.FOES,
      CHARACTERS: M.CHARACTERS,
      Run: M.Run,
      UI: { tf: () => 1 }
    },
    Date, Math, JSON, Object, Array, Map, Set, Number, String, Boolean, Promise, setTimeout, clearTimeout, console
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const rel of ['js/ui-present.js', 'js/ui-dev.js']) {
    vm.runInContext(fs.readFileSync(path.join(ASSETS, rel), 'utf8'), ctx, { filename: rel });
  }

  const starters = Object.keys(M.STARTERS);
  const thirty = [...starters, ...starters.slice(0, 8)];
  assert.equal(thirty.length, 30);

  const report = await sandbox.MR.dev.batch(thirty, { profile: 'Normal', speed: 1, seed: 30001 });
  assert.equal(report.total, 30);
  assert.equal(report.errors, 0, `Simulador 30 duelos reportó ${report.errors} errores`);
  assert.equal(report.stalled, 0, `Simulador 30 duelos reportó ${report.stalled} atascos`);
  assert.equal(report.fxLeftMax, 0, 'No deben quedar nodos huérfanos en #fx');
  assert.ok(report.avgAiTurnMs <= 2500, `Turno IA medio (${report.avgAiTurnMs} ms) supera 2500 ms`);
  assert.ok(report.avgBusyPct <= 45, `% bloqueado (${report.avgBusyPct}%) supera 45%`);

  console.log(
    `✓ test_pasada_final_e5 OK (30/30 duelos: 0 errores, 0 atascos, 0 fugas #fx, turno IA medio ${report.avgAiTurnMs} ms, bloqueado ${report.avgBusyPct}%, 5 CSS con reduced-motion, versiones sincronizadas v${pkg.version})`
  );
}

run().catch(err => {
  console.error('✗ test_pasada_final_e5 FALLÓ:', err);
  process.exit(1);
});
