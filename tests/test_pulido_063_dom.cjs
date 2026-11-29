'use strict';
/**
 * Pruebas automatizadas de las mejoras de UI (DOM ligero + motor real):
 *  - Existencia de los 4 assets WebP offline en assets/art/vfx/.
 *  - Integridad del HUD (7 líneas con UI.hud en ui-duel.js, hud.css + ui-hud.js en index.html)
 *    y 0 referencias remotas (100% offline).
 *  - Clasificación de sprites VFX de daño (Lightning Bolt, Bite Down, fuego, sombra).
 *  - Limpieza del DOM en #fx (sin nodos huérfanos tras terminar animaciones).
 *  - Mezclador de audio UI.audio (clamping [0,1] y persistencia mana-rogue-vol-*).
 *  - Inmutabilidad del estado del motor (g.s) al pasar lotes por UI.anim063.observeBatch.
 *  - Serialización/restauración JSON (Duel.restore) y duelo real con el motor cargado por load.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const M = require('./load.cjs');
const { CARDS: C, Duel } = M;

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

function createMiniDom() {
  const listeners = new Map();
  class MiniEl {
    constructor(tag) {
      this.tagName = String(tag || 'div').toUpperCase();
      this.id = '';
      this.className = '';
      this.dataset = {};
      this.children = [];
      this.parentNode = null;
      this.style = {
        _props: {},
        cssText: '',
        setProperty(k, v) { this._props[k] = String(v); },
        getPropertyValue(k) { return this._props[k] || ''; }
      };
      this.src = '';
      this.alt = '';
      this.textContent = '';
      this.innerHTML = '';
      this._listeners = new Map();
      this.classList = {
        add: (...cls) => {
          const set = new Set((this.className || '').split(/\s+/).filter(Boolean));
          for (const c of cls) set.add(c);
          this.className = [...set].join(' ');
        },
        remove: (...cls) => {
          const set = new Set((this.className || '').split(/\s+/).filter(Boolean));
          for (const c of cls) set.delete(c);
          this.className = [...set].join(' ');
        },
        contains: (c) => (this.className || '').split(/\s+/).includes(c),
        toggle: (c, force) => {
          const has = this.classList.contains(c);
          const want = force === undefined ? !has : !!force;
          if (want) this.classList.add(c); else this.classList.remove(c);
          return want;
        }
      };
    }
    appendChild(child) {
      if (child.parentNode) child.remove();
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    removeChild(child) {
      if (child && child.parentNode === this) child.remove();
      return child;
    }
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
    removeEventListener(ev, fn) {
      if (this._listeners.has(ev)) this._listeners.get(ev).delete(fn);
    }
    dispatchEvent(ev) {
      const set = this._listeners.get(ev.type);
      if (set) for (const fn of [...set]) fn(ev);
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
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
    animate() {
      let res;
      const finished = new Promise(r => { res = r; });
      setTimeout(res, 1);
      return { finished, cancel() { res(); } };
    }
  }

  const body = new MiniEl('body');
  const fx = new MiniEl('div');
  fx.id = 'fx';
  body.appendChild(fx);
  const byId = { fx };

  const document = {
    body,
    hidden: false,
    createElement: (tag) => new MiniEl(tag),
    getElementById: (id) => byId[id] || body.querySelector('#' + id),
    querySelector: (sel) => {
      if (sel.startsWith('#')) return byId[sel.slice(1)] || body.querySelector(sel);
      return body.querySelector(sel);
    },
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev).add(fn);
    },
    removeEventListener: (ev, fn) => {
      if (listeners.has(ev)) listeners.get(ev).delete(fn);
    }
  };
  return { document, fx };
}

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(String(k), String(v)),
    removeItem: (k) => map.delete(k)
  };
}

async function run() {
  // 1. Verificar existencia física de los 4 sprites VFX offline
  const vfxFiles = [
    'art/vfx/vfx_lightning.webp',
    'art/vfx/vfx_bite.webp',
    'art/vfx/vfx_fire.webp',
    'art/vfx/vfx_shadow.webp'
  ];
  for (const rel of vfxFiles) {
    const full = path.join(ASSETS, rel);
    assert.ok(fs.existsSync(full), `Falta asset VFX: ${rel}`);
    assert.ok(fs.statSync(full).size > 1024, `Asset VFX demasiado pequeño: ${rel}`);
  }

  // 2. Verificar integridad del HUD y ausencia de llamadas externas en assets nuevos
  const indexHtml = fs.readFileSync(path.join(ASSETS, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('css/hud.css'), 'index.html debe seguir cargando css/hud.css');
  assert.ok(indexHtml.includes('js/ui-hud.js'), 'index.html debe seguir cargando js/ui-hud.js');
  assert.ok(indexHtml.includes('css/pulido-063.css'), 'index.html debe cargar css/pulido-063.css');
  assert.ok(indexHtml.includes('js/ui-audio.js'), 'index.html debe cargar js/ui-audio.js');
  assert.ok(indexHtml.includes('js/ui-anim-063.js'), 'index.html debe cargar js/ui-anim-063.js');

  const uiDuelSrc = fs.readFileSync(path.join(ASSETS, 'js/ui-duel.js'), 'utf8');
  const hudCount = uiDuelSrc.split(/\r?\n/).filter(l => l.includes('UI.hud')).length;
  assert.equal(hudCount, 7, `ui-duel.js debe mantener exactamente 7 líneas con UI.hud (encontradas: ${hudCount})`);

  for (const rel of ['css/pulido-063.css', 'js/ui-anim-063.js', 'js/ui-audio.js']) {
    const content = fs.readFileSync(path.join(ASSETS, rel), 'utf8');
    assert.ok(!/https?:\/\//i.test(content), `${rel} no debe contener URLs remotas (100% offline)`);
  }

  // 3. Cargar módulos de las mejoras de UI en sandbox DOM ligero conectados al catálogo real C
  const { document, fx } = createMiniDom();
  const localStorage = makeStorage();
  const sandbox = {
    window: null,
    document,
    localStorage,
    navigator: { vibrate: () => true },
    performance: { now: () => Date.now() },
    matchMedia: () => ({ matches: false }),
    Image: class { set src(v) { this._src = v; } },
    // Igual que en el juego: UI.tf() no recibe argumentos y devuelve el factor de velocidad.
    MR: { CARDS: C, UI: { tf: () => sandbox.__speed } },
    __speed: 1,
    setTimeout,
    clearTimeout,
    console,
    Math,
    JSON,
    Object,
    Array,
    Map,
    Set,
    Number,
    String,
    Boolean,
    Promise,
    Date,
    RegExp,
    Error
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  const ctx = vm.createContext(sandbox);

  for (const rel of ['js/ui-audio.js', 'js/ui-anim-063.js']) {
    vm.runInContext(fs.readFileSync(path.join(ASSETS, rel), 'utf8'), ctx, { filename: rel });
  }

  const { anim063, audio } = sandbox.MR.UI;
  assert.ok(anim063, 'MR.UI.anim063 debe existir');
  assert.ok(audio, 'MR.UI.audio debe existir');

  // 3b. Regresión: las duraciones se escalan con el factor de UI.tf(), no se aplastan a 40 ms.
  assert.equal(anim063.scaleMs(440), 440, 'a velocidad normal un efecto de 440 ms dura 440 ms');
  sandbox.__speed = 1.5;
  assert.equal(anim063.scaleMs(440), 660, 'a velocidad pausada se alarga');
  sandbox.__speed = 0.05;
  assert.equal(anim063.scaleMs(440), 40, 'en pruebas rápidas se queda en el mínimo de 40 ms');
  sandbox.__speed = 1;

  // 4. Clasificación de VFX de daño (hechizos reales y combate)
  assert.equal(anim063.classifyDamageVfx('lightning_bolt', 'Lightning Bolt'), 'lightning');
  assert.equal(anim063.classifyDamageVfx('bite_down', 'Bite Down'), 'bite');
  assert.equal(anim063.classifyDamageVfx('colossal_collision', 'Colossal Collision'), 'bite');
  assert.equal(anim063.classifyDamageVfx('pyrogoyf', 'Pyrogoyf'), 'fire');
  assert.equal(anim063.classifyDamageVfx('syr_konrad', 'Syr Konrad, the Grim'), 'shadow');
  assert.equal(anim063.classifyDamageVfx(null, null, 'combat'), 'bite');

  // 5. Limpieza de DOM en #fx tras spawnDamageVfx y playEventFx
  const rect = { left: 100, top: 120, width: 80, height: 110 };
  assert.equal(anim063.spawnDamageVfx(rect, 'spell', { vfx: 'lightning', layer: fx }), true);
  assert.equal(anim063.spawnDamageVfx(rect, 'clash', { vfx: 'bite', layer: fx }), true);
  assert.ok(fx.children.length >= 2, '#fx debe contener los sprites VFX durante la animación');

  anim063.playEventFx({ t: 'trig', uid: 1, name: 'Test' }, () => rect);
  anim063.playEventFx({ t: 'counter', uid: 1, name: 'Test' }, () => rect);

  // Esperar a que los temporizadores de limpieza remuevan todos los nodos
  await new Promise(r => setTimeout(r, 950));
  assert.equal(fx.querySelectorAll('.fx-vfx-sprite').length, 0, 'No deben quedar .fx-vfx-sprite huérfanos en #fx');
  assert.equal(fx.querySelectorAll('.fx-trig-pulse').length, 0, 'No deben quedar .fx-trig-pulse huérfanos en #fx');
  assert.equal(fx.querySelectorAll('.fx-counter-break').length, 0, 'No deben quedar .fx-counter-break huérfanos en #fx');

  // 6. Mezclador de audio: clamping y persistencia en localStorage con prefijo mana-rogue-vol-*
  audio.setVolume('master', 1.5);
  audio.setVolume('music', -0.2);
  audio.setVolume('sfx', 0.65);
  audio.setVolume('ui', 0.4);
  const vols = audio.getVolumes();
  assert.equal(vols.master, 1);
  assert.equal(vols.music, 0);
  assert.equal(vols.sfx, 0.65);
  assert.equal(vols.ui, 0.4);
  assert.equal(localStorage.getItem('mana-rogue-vol-sfx'), '0.65');
  assert.ok(audio.renderMixerHTML().includes('audio-mixer-063'), 'renderMixerHTML debe devolver el bloque del mezclador');

  // 7. Motor real: inmutabilidad de g.s, Duel.restore y turnos de combate/hechizos
  const LAND = Object.values(C).find(d => d.type === 'land' && d.name === 'Mountain').id;
  const CREA = 'mtg_archghoul_of_thraben';
  const deckA = [...Array(18).fill(LAND), ...Array(12).fill(CREA)];
  const g = new Duel({ seed: 20263, first: 0, players: [{ name: 'IA-A', deck: deckA }, { name: 'IA-B', deck: deckA }] });
  g.keep();
  for (let k = 0; k < 20 && g.s.pending; k++) g.autoChoose();

  const beforeSnap = JSON.stringify(g.s);
  anim063.observeBatch([
    { t: 'cast', id: 'mox41_c11_lightning_bolt', uid: 10, pl: 0 },
    { t: 'dmg', to: 'p1', n: 3 }
  ], g);
  assert.equal(JSON.stringify(g.s), beforeSnap, 'observeBatch nunca debe mutar g.s');
  assert.equal(anim063.getLastContext().vfx, 'lightning');
  anim063.observeBatch([{ t: 'cast', id: 'mox41_c8_bite_down', uid: 11, pl: 0 }], g);
  assert.equal(anim063.getLastContext().vfx, 'bite');

  // Verificar compatibilidad JSON de guardado y restauración
  const restored = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  assert.equal(restored.s.turn, g.s.turn);
  assert.equal(restored.P(0).life, g.P(0).life);

  // Ejecutar pasos de partida real con IA pasando cada lote de FX por observeBatch sin mutar g.s
  let steps = 0;
  while (g.s.winner == null && steps < 80) {
    if (g.s.pending) { g.autoChoose(); steps++; continue; }
    const act = M.AI.next(g, g.s.act);
    if (!act) { g.endTurn(); steps++; continue; }
    M.AI.apply(g, act);
    const fxBatch = g.takeFx();
    const snap = JSON.stringify(g.s);
    anim063.observeBatch(fxBatch, g);
    assert.equal(JSON.stringify(g.s), snap, 'observeBatch no debe mutar g.s durante el duelo IA');
    steps++;
  }
  assert.ok(steps > 0, 'El motor debe avanzar pasos de partida sin errores');

  console.log(`✓ test_pulido_063_dom OK (${vfxFiles.length} sprites VFX, 7 líneas UI.hud, mezclador 4 canales, 0 fugas en #fx, g.s inmutable, Duel.restore OK, ${steps} pasos motor)`);
}

run().catch(err => {
  console.error('✗ test_pulido_063_dom FALLÓ:', err);
  process.exit(1);
});
