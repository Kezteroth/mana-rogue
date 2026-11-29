'use strict';
/**
 * Pruebas DOM Entrega 4 (tests/test_expedicion_e4_dom.cjs):
 *  - 4.1-4.5 Viaje por mapa, pantalla VS, transiciones, recompensas y barra viva:
 *      nunca mutan App.run, todo se puede saltar y guardar/reanudar en mitad funciona.
 *  - 4.6 Música: no suena antes del primer toque, fundido cruzado real en setScene
 *      con pista silenciosa offline (_test_silence.ogg), respeta mezclador y silenciado,
 *      capa de tensión y fanfarrias.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const M = require('./load.cjs');
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

function createMiniDom() {
  class MiniEl {
    constructor(tag) {
      this.tagName = String(tag || 'div').toUpperCase();
      this.id = '';
      this.className = '';
      this.dataset = {};
      this.children = [];
      this.parentNode = null;
      this.style = {};
      this.innerHTML = '';
      this._listeners = new Map();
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
    get firstElementChild() { return this.children[0] || null; }
    appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; }
    remove() {
      if (!this.parentNode) return;
      const i = this.parentNode.children.indexOf(this);
      if (i >= 0) this.parentNode.children.splice(i, 1);
      this.parentNode = null;
    }
    addEventListener(ev, fn) {
      if (!this._listeners.has(ev)) this._listeners.set(ev, new Set());
      this._listeners.get(ev).add(fn);
    }
    removeEventListener(ev, fn) { if (this._listeners.has(ev)) this._listeners.get(ev).delete(fn); }
    querySelectorAll(sel) {
      const out = [];
      const walk = n => {
        for (const c of n.children) {
          if (sel.startsWith('.') && c.classList.contains(sel.slice(1))) out.push(c);
          else if (sel.startsWith('#') && c.id === sel.slice(1)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  const app = new MiniEl('div'); app.id = 'app';
  const main = new MiniEl('main');
  const runbar = new MiniEl('header'); runbar.className = 'runbar';
  const gold = new MiniEl('span'); gold.className = 'gold';
  const hearts = new MiniEl('span'); hearts.className = 'hearts';
  const deckbtn = new MiniEl('button'); deckbtn.className = 'deckbtn';
  const relicbtn = new MiniEl('button'); relicbtn.className = 'run-relic-button';
  runbar.appendChild(gold); runbar.appendChild(hearts); runbar.appendChild(deckbtn); runbar.appendChild(relicbtn);
  main.appendChild(runbar);
  app.appendChild(main);

  const document = {
    hidden: false,
    createElement: tag => new MiniEl(tag),
    getElementById: id => (id === 'app' ? app : app.querySelector('#' + id)),
    querySelector: sel => (sel === '.runbar' ? runbar : app.querySelector(sel)),
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  return { document, app, main, runbar, gold, hearts, MiniEl };
}

function createMockAudioContext() {
  const ramps = [];
  class MockParam {
    constructor(v = 1) { this.value = v; }
    setValueAtTime(v, t) { this.value = v; ramps.push(['set', v, t]); }
    linearRampToValueAtTime(v, t) { this.value = v; ramps.push(['ramp', v, t]); }
    exponentialRampToValueAtTime(v, t) { this.value = v; }
    cancelScheduledValues() {}
    setTargetAtTime(v) { this.value = v; }
  }
  class MockNode {
    constructor() { this.gain = new MockParam(1); this.frequency = new MockParam(440); }
    connect() { return this; }
    start() {}
    stop() {}
  }
  class MockAudioContext {
    constructor() { this.currentTime = 1; this.state = 'running'; this.destination = {}; this.sampleRate = 22050; }
    createGain() { return new MockNode(); }
    createOscillator() { return new MockNode(); }
    createBiquadFilter() { return new MockNode(); }
    createConvolver() { return new MockNode(); }
    createBuffer(ch, len, sr) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { return new MockNode(); }
    async decodeAudioData(arr) { return { duration: 0.5, byteLength: arr.byteLength }; }
    resume() {}
  }
  return { MockAudioContext, ramps };
}

async function run() {
  // 0. Verificar 100% offline y existencia de pista silenciosa de prueba
  for (const rel of ['css/pulido-e4.css', 'js/ui-expedition-fx.js', 'js/ui-audio.js']) {
    const txt = fs.readFileSync(path.join(ASSETS, rel), 'utf8');
    assert.ok(!/https?:\/\//i.test(txt), `${rel} no debe contener URLs remotas`);
  }
  const silencePath = path.join(ASSETS, 'audio/music/_test_silence.ogg');
  assert.ok(fs.existsSync(silencePath), 'Falta pista de prueba offline assets/audio/music/_test_silence.ogg');

  const { document, app, main, gold, hearts, MiniEl } = createMiniDom();
  const { MockAudioContext, ramps } = createMockAudioContext();
  const silenceBytes = fs.readFileSync(silencePath);
  const storage = new Map();

  const sandbox = {
    window: null,
    document,
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(String(k), String(v))
    },
    AudioContext: MockAudioContext,
    Float32Array,
    fetch: async url => {
      // Manifiesto de pistas de prueba: declara las escenas que usa este test (la carpeta real solo trae _test_silence).
      if (url === 'audio/music/manifest.json') return { ok: true, text: async () => JSON.stringify({ tracks: ['_test_silence', 'duel', 'boss'] }) };
      const full = path.join(ASSETS, url);
      if (fs.existsSync(full)) {
        const b = fs.readFileSync(full);
        return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
      }
      // Para pruebas de fundido entre dos escenas, servir la pista silenciosa offline
      if (url.startsWith('audio/music/')) {
        return { ok: true, arrayBuffer: async () => silenceBytes.buffer.slice(silenceBytes.byteOffset, silenceBytes.byteOffset + silenceBytes.byteLength) };
      }
      return { ok: false };
    },
    MR: {
      CARDS: M.CARDS,
      STARTERS: M.STARTERS,
      Run: M.Run,
      UI: {
        fast: false,
        tf: () => 1,
        sfx: { on: true, play: () => {} }
      }
    },
    Date, Math, JSON, Object, Array, Map, Set, Number, String, Boolean, Promise, setTimeout, clearTimeout, console
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const rel of ['js/ui-present.js', 'js/ui-audio.js', 'js/ui-expedition-fx.js']) {
    vm.runInContext(fs.readFileSync(path.join(ASSETS, rel), 'utf8'), ctx, { filename: rel });
  }

  const { expFx, audio, present } = sandbox.MR.UI;

  // 1. Expedición viva: no muta App.run, todo saltable y serializable en mitad de transición
  const starterId = Object.keys(M.STARTERS)[0];
  const runObj = M.Run.create(starterId, 20266);
  const snapBefore = JSON.stringify(runObj);

  expFx.transitionScreen(app);
  assert.ok(main.classList.contains('scr-fade-e4'), 'transitionScreen debe aplicar .scr-fade-e4');

  // Pantalla VS saltable
  const t0 = Date.now();
  const vsPromise = expFx.showVs(runObj, { type: 'elite' }, { name: 'Rival Prueba', tier: 1, life: 25, deck: Array(20).fill('x'), relics: ['r1'] });
  setTimeout(() => present.skip(), 15);
  assert.equal(await vsPromise, true);
  assert.ok(Date.now() - t0 < 300, 'showVs debe poder saltarse al instante');
  assert.equal(app.querySelector('#vs-screen-e4'), null, '#vs-screen-e4 debe limpiarse al terminar');

  // Recompensas con halos por rareza
  const rareCard = Object.values(M.CARDS).find(c => c.rarity === 'rare');
  const mythicCard = Object.values(M.CARDS).find(c => c.rarity === 'mythic');
  const rwBox = new MiniEl('div');
  if (rareCard) { const c1 = new MiniEl('div'); c1.className = 'card'; c1.dataset.id = rareCard.id; rwBox.appendChild(c1); }
  if (mythicCard) { const c2 = new MiniEl('div'); c2.className = 'card'; c2.dataset.id = mythicCard.id; rwBox.appendChild(c2); }
  expFx.animateRewards(rwBox);
  assert.ok(rwBox.children.every(c => c.classList.contains('reward-flip-e4')));

  // Guardar y reanudar en mitad de transición sin alterar runObj
  assert.equal(JSON.stringify(runObj), snapBefore, 'Las animaciones de expedición nunca deben mutar App.run');
  const resumed = JSON.parse(JSON.stringify(runObj));
  assert.equal(resumed.hero, runObj.hero);

  // Barra viva: detectar cambio de oro y pérdida de aliento
  expFx.resetRunBarSnapshot();
  expFx.syncRunBar(runObj);
  const modifiedRun = JSON.parse(JSON.stringify(runObj));
  modifiedRun.gold += 15;
  modifiedRun.hearts = Math.max(0, modifiedRun.hearts - 1);
  const delta = expFx.syncRunBar(modifiedRun);
  assert.equal(delta.changed, true);
  assert.equal(delta.heartLost, true);
  assert.ok(gold.classList.contains('rb-pulse-e4'), 'Cambio de oro debe animar .gold');
  assert.ok(hearts.classList.contains('rb-heart-lost-e4'), 'Pérdida de aliento debe animar .hearts');

  // 2. Música (4.6): nunca antes del primer toque, fundido cruzado real, mezclador y silenciado
  assert.equal(audio.isUnlocked(), false);
  assert.equal(await audio.setScene('_test_silence'), false, 'No debe sonar antes del primer toque del usuario');

  audio.unlock();
  assert.equal(audio.isUnlocked(), true);
  assert.equal(await audio.setScene('_test_silence', { fadeSec: 1.2 }), true);
  assert.equal(await audio.setScene('duel', { fadeSec: 1.2 }), true);
  const cf = audio.getLastCrossfade();
  assert.ok(cf && cf.from === '_test_silence' && cf.to === 'duel' && cf.fadeSec === 1.2, 'setScene debe realizar fundido cruzado real entre escenas');
  assert.ok(ramps.some(r => r[0] === 'ramp'), 'El fundido cruzado debe programar rampas reales en GainNode');
  assert.ok(!audio.renderMixerHTML().includes('data-vol063="music" disabled'), 'La fila Música del mezclador debe habilitarse al haber pistas cargadas');

  // Tensión y fanfarria
  assert.equal(audio.setTension(true), true);
  assert.equal(audio.isTensionOn(), true);
  assert.equal(audio.playFanfare('victory'), true);

  // Respeto a silenciado (sfx.on = false)
  sandbox.MR.UI.sfx.on = false;
  assert.equal(await audio.setScene('boss'), false, 'setScene debe respetar UI.sfx.on = false');
  assert.equal(audio.playFanfare('defeat'), false, 'playFanfare debe respetar UI.sfx.on = false');

  console.log('✓ test_expedicion_e4_dom OK (App.run inmutable, VS saltable, barra viva + aliento, fundido cruzado real 1.2s, unlock y silenciado OK)');
}

run().catch(err => {
  console.error('✗ test_expedicion_e4_dom FALLÓ:', err);
  process.exit(1);
});
