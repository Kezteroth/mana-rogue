'use strict';
/**
 * Pruebas DOM Entrega 3 (tests/test_animacion_e3_dom.cjs):
 *  - 3.1 Bus de presentación cubre los 27 tipos de evento del motor con sfx y buzz explícitos.
 *  - 3.2 Impacto en combate (polvo, hit-stop, arrollar, toque mortal, vínculo vital).
 *  - 3.3 Golpe final (viñeta + zoom en #duel + limpieza).
 *  - 3.4 Orbes de maná (tope máximo 8 en Normal; solo destello en Ligero).
 *  - 3.5 Robo con giro escalonado y 3.6 contadores, fichas y aura de pump.
 *  - #fx queda completamente vacío al terminar y g.s permanece inmutable.
 *  - Simulador de los 22 personajes sin errores ni atascos.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const M = require('./load.cjs');
const { CARDS: C, Duel, AI, STARTERS } = M;

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

function createMiniDom() {
  class MiniEl {
    constructor(tag) {
      this.tagName = String(tag || 'div').toUpperCase();
      this.id = '';
      this.className = '';
      this.children = [];
      this.parentNode = null;
      this.style = { _p: {}, setProperty(k, v) { this._p[k] = String(v); } };
      this.textContent = '';
      this.innerHTML = '';
      this.classList = {
        add: (...cls) => {
          const s = new Set((this.className || '').split(/\s+/).filter(Boolean));
          for (const c of cls) s.add(c);
          this.className = [...s].join(' ');
        },
        remove: (...cls) => {
          const s = new Set((this.className || '').split(/\s+/).filter(Boolean));
          for (const c of cls) s.delete(c);
          this.className = [...s].join(' ');
        },
        contains: c => (this.className || '').split(/\s+/).includes(c)
      };
    }
    appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; }
    remove() {
      if (!this.parentNode) return;
      const i = this.parentNode.children.indexOf(this);
      if (i >= 0) this.parentNode.children.splice(i, 1);
      this.parentNode = null;
    }
    animate() {
      let res;
      const finished = new Promise(r => { res = r; });
      setTimeout(res, 5);
      return { finished };
    }
  }
  const duel = new MiniEl('div'); duel.id = 'duel';
  const fx = new MiniEl('div'); fx.id = 'fx';
  duel.appendChild(fx);
  const document = {
    createElement: tag => new MiniEl(tag),
    getElementById: id => (id === 'duel' ? duel : id === 'fx' ? fx : null)
  };
  return { document, duel, fx };
}

async function run() {
  // 0. 100% offline
  for (const rel of ['css/pulido-e3.css', 'js/ui-fx-bus.js']) {
    const txt = fs.readFileSync(path.join(ASSETS, rel), 'utf8');
    assert.ok(!/https?:\/\//i.test(txt), `${rel} no debe contener URLs remotas`);
  }

  const { document, duel, fx } = createMiniDom();
  const buzzes = [];
  const sfxPlayed = [];
  let currentProfile = { name: 'Normal', particles: 12 };

  const sandbox = {
    window: { innerWidth: 375, innerHeight: 812 },
    document,
    matchMedia: () => ({ matches: false }),
    MR: {
      CARDS: C, Duel, AI, STARTERS, FOES: M.FOES, CHARACTERS: M.CHARACTERS, Run: M.Run,
      UI: {
        fast: false,
        tf: () => 0.1, // factor rápido para limpiar en pocos ms
        fxProfile: () => currentProfile,
        sfx: { on: true, play: k => sfxPlayed.push(k) },
        buzz: ms => buzzes.push(ms),
        backHTML: () => '<div class="back"></div>'
      }
    },
    Date, Math, JSON, Object, Array, Map, Set, Number, String, Boolean, Promise, setTimeout, clearTimeout, console
  };
  sandbox.window.MR = sandbox.MR;
  const ctx = vm.createContext(sandbox);
  for (const rel of ['js/ui-present.js', 'js/ui-dev.js', 'js/ui-fx-bus.js']) {
    vm.runInContext(fs.readFileSync(path.join(ASSETS, rel), 'utf8'), ctx, { filename: rel });
  }

  const bus = sandbox.MR.UI.fxBus;
  assert.ok(bus && bus.EVENT_TABLE, 'UI.fxBus.EVENT_TABLE debe existir');

  // 1. Verificar cobertura de los 27 tipos de evento del motor
  const ALL_EVENTS = [
    'cast', 'enter', 'die', 'dmg', 'life', 'ctr', 'pump', 'trig', 'counter', 'transform',
    'draw', 'discard', 'mill', 'exile', 'bounce', 'tap', 'untap', 'strikes', 'attack',
    'blocks', 'turn', 'phase', 'pts', 'mana', 'reveal', 'tobottom', 'combatEnd'
  ];
  for (const ev of ALL_EVENTS) {
    const spec = bus.EVENT_TABLE[ev];
    assert.ok(spec, `Falta evento "${ev}" en EVENT_TABLE`);
    assert.equal(typeof spec.anim, 'string');
    assert.equal(typeof spec.sfx, 'string');
    assert.equal(typeof spec.buzz, 'number');
    assert.equal(typeof spec.duration, 'number');
    assert.equal(typeof spec.skippable, 'boolean');
  }

  // 2. Construir duelo real y verificar inmutabilidad de g.s
  const LAND = Object.values(C).find(d => d.type === 'land' && d.name === 'Mountain').id;
  const g = new Duel({ seed: 20265, first: 0, players: [{ name: 'A', deck: Array(25).fill(LAND) }, { name: 'B', deck: Array(25).fill(LAND) }] });
  g.keep();
  for (let k = 0; k < 15 && g.s.pending; k++) g.autoChoose();
  for (let i = 0; i < 10; i++) g.enter(0, g.mk(LAND), {});
  g.flush();
  g.takeFx();

  const beforeMana = bus.captureMana(g);
  for (const c of g.P(0).field) c.tapped = true;
  const snapBefore = JSON.stringify(g.s);

  const rect = () => ({ left: 100, top: 300, width: 70, height: 96 });
  const avRect = pl => ({ left: 160, top: pl === 1 ? 40 : 680, width: 56, height: 56 });

  // 3.4 Orbes de maná en Normal (tope máximo 8 aunque haya 10 tierras giradas)
  const orbCount = bus.spawnManaOrbs(beforeMana, g, rect);
  assert.equal(orbCount, 8, 'El tope máximo de orbes de maná debe ser 8');

  // 3.4 En perfil Ligero: 0 orbes (solo destello breve)
  currentProfile = { name: 'Ligero', particles: 0 };
  assert.equal(bus.spawnManaOrbs(beforeMana, g, rect), 0, 'En Ligero no debe lanzar orbes voladores');
  currentProfile = { name: 'Normal', particles: 12 };

  // 3.2 Impacto en combate (polvo, hit-stop, arrollar, toque mortal, vínculo vital)
  await bus.combatHit([{ from: 1, to: 2, pl: 1, n: 5, trample: true, deathtouch: true, lifelink: true }], g, rect, avRect);
  assert.ok(buzzes.length > 0, 'combatHit debe disparar vibración unificada vía UI.buzz');

  // 3.5 + 3.6 Robo con giro, contadores, fichas y pump
  bus.playBatch([
    { t: 'draw', pl: 0 },
    { t: 'draw', pl: 0 },
    { t: 'ctr', uid: 1, n: 1 },
    { t: 'enter', uid: 2, token: true },
    { t: 'pump', uid: 1 }
  ], g, { rectOfUid: rect, libRect: rect(), handRect: rect() });

  // 3.3 Golpe final
  const prevWinner = g.s.winner;
  g.s.winner = 0;
  assert.equal(await bus.finishingBlow(g), true, 'finishingBlow debe ejecutarse al haber ganador');
  assert.equal(duel.classList.contains('finishing-blow-e3'), false, 'La clase finishing-blow-e3 debe limpiarse al terminar');
  g.s.winner = prevWinner;

  assert.equal(JSON.stringify(g.s), snapBefore, 'UI.fxBus nunca debe mutar g.s');

  // Esperar limpieza total de nodos en #fx
  await new Promise(r => setTimeout(r, 220));
  assert.equal(fx.children.length, 0, `No deben quedar nodos huérfanos en #fx (quedan: ${fx.children.length})`);

  // Simulador de 22 personajes sin regresiones
  const report = await sandbox.MR.dev.batch(Object.keys(STARTERS), { profile: 'Normal', speed: 1, seed: 20265 });
  assert.equal(report.total, 22);
  assert.equal(report.errors, 0);
  assert.equal(report.stalled, 0);

  console.log(`✓ test_animacion_e3_dom OK (27/27 eventos en bus, orbes máx. 8/0 en Ligero, golpe final, 0 fugas en #fx, g.s inmutable, 22 personajes OK)`);
}

run().catch(err => {
  console.error('✗ test_animacion_e3_dom FALLÓ:', err);
  process.exit(1);
});
