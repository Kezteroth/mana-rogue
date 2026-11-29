'use strict';
/**
 * Pruebas automatizadas Entrega 1 (tests/test_ritmo_e1_dom.cjs):
 *  - Determinismo de g.s al saltar, acelerar x3 o no tocar nada (3 semillas).
 *  - Tabla PACE, ritmo del rival (Ágil/Normal/Pausado), showcaseHold y persistencia mana-rogue-pace.
 *  - Cola de toques (máx. 1, ejecución si legal, descarte con aviso si ilegal).
 *  - Burbuja de motivo en #duel (no en document.body), clase .nope y sin abrir detalle.
 *  - Confirmaciones ante errores caros (mana-rogue-confirm-*).
 *  - Orden visual de mano (g.s inmutable, mana-rogue-hand-sort).
 *  - Recuperación ante fallo de IA y simulación de los 22 personajes (MR.dev.batch).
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
      this.dataset = {};
      this.attrs = {};
      this.children = [];
      this.parentNode = null;
      this.style = { _p: {}, setProperty(k, v) { this._p[k] = String(v); }, getPropertyValue(k) { return this._p[k] || ''; } };
      this.textContent = '';
      this.innerHTML = '';
      this.offsetWidth = 80;
      this.offsetHeight = 110;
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
        contains: c => (this.className || '').split(/\s+/).includes(c),
        toggle: (c, force) => {
          const has = this.classList.contains(c);
          const want = force === undefined ? !has : !!force;
          if (want) this.classList.add(c); else this.classList.remove(c);
          return want;
        }
      };
    }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k] || null; }
    getBoundingClientRect() { return { left: 100, top: 400, width: 80, height: 110 }; }
    appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; }
    removeChild(c) { if (c && c.parentNode === this) c.remove(); return c; }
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
      const parts = sel.split(/\s+/);
      const last = parts[parts.length - 1];
      const walk = n => {
        for (const c of n.children) {
          if (last.startsWith('.') && c.classList.contains(last.slice(1))) out.push(c);
          else if (last.startsWith('#') && c.id === last.slice(1)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    getAnimations() { return []; }
  }

  const body = new MiniEl('body');
  const duel = new MiniEl('div'); duel.id = 'duel';
  const hand = new MiniEl('div'); hand.id = 'hand';
  const fx = new MiniEl('div'); fx.id = 'fx';
  duel.appendChild(hand);
  duel.appendChild(fx);
  body.appendChild(duel);
  const byId = { duel, hand, fx };

  const document = {
    body,
    createElement: tag => new MiniEl(tag),
    getElementById: id => byId[id] || body.querySelector('#' + id),
    querySelector: sel => {
      if (sel === '#duel') return duel;
      if (sel === '#hand') return hand;
      if (sel === '#fx') return fx;
      if (sel.startsWith('#duel ')) return duel.querySelector(sel.slice(6));
      return body.querySelector(sel);
    },
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  return { document, body, duel, hand, fx, MiniEl };
}

function makeStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(String(k), String(v)),
    removeItem: k => map.delete(k)
  };
}

async function run() {
  // 0. Verificar cero URLs remotas en los archivos nuevos de Entrega 1
  for (const rel of ['css/pulido-e1.css', 'js/ui-present.js', 'js/ui-dev.js']) {
    const txt = fs.readFileSync(path.join(ASSETS, rel), 'utf8');
    assert.ok(!/https?:\/\//i.test(txt), `${rel} no debe contener URLs remotas (100% offline)`);
  }

  // 1. Montar sandbox con ui-present.js y ui-dev.js (respetando regla C.1: UI.tf devuelve factor)
  const { document, body, duel, fx, MiniEl } = createMiniDom();
  const localStorage = makeStorage();
  const playedSfx = [];
  const toasts = [];
  let modalOpened = 0;
  let detailOpened = 0;

  const sandbox = {
    window: null,
    document,
    localStorage,
    MR: {
      CARDS: C,
      Duel,
      AI,
      STARTERS,
      FOES: M.FOES,
      CHARACTERS: M.CHARACTERS,
      Run: M.Run,
      UI: {
        speed: 1,
        fast: false,
        tf: () => 1, // C.1: siempre devuelve factor
        sfx: { on: true, play: name => playedSfx.push(name) },
        toast: msg => toasts.push(msg),
        modal: () => { modalOpened++; },
        closeModal: () => {},
        detail: () => { detailOpened++; },
        cardHTML: id => `<div class="card" data-id="${id}"></div>`
      }
    },
    setTimeout,
    clearTimeout,
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Map,
    Set,
    Number,
    String,
    Boolean,
    Promise
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  for (const rel of ['js/ui-present.js', 'js/ui-dev.js']) {
    vm.runInContext(fs.readFileSync(path.join(ASSETS, rel), 'utf8'), ctx, { filename: rel });
  }

  const present = sandbox.MR.UI.present;
  const dev = sandbox.MR.dev;
  assert.ok(present, 'UI.present debe existir');
  assert.ok(dev, 'MR.dev debe existir');

  // 2. Verificar UI.tf() + fastForward x3 + wait saltable
  assert.equal(sandbox.MR.UI.tf(), 1);
  present.setFastForward(true);
  assert.ok(Math.abs(sandbox.MR.UI.tf() - 1 / 3) < 0.001, 'Fast-forward x3 debe dividir UI.tf() por 3');
  present.setFastForward(false);
  assert.equal(sandbox.MR.UI.tf(), 1);

  const tSkip0 = Date.now();
  const pWait = present.wait(500);
  setTimeout(() => present.skip(), 15);
  await pWait;
  assert.ok(Date.now() - tSkip0 < 250, 'present.wait debe resolverse de inmediato al llamar skip()');

  // 3. Verificar tabla PACE, ritmo del rival y showcaseHold
  // Por decisión de David el ritmo por defecto es Normal (más pausado, para apreciar las animaciones).
  assert.equal(present.getPace(), 'normal', 'El ritmo por defecto debe ser Normal');
  assert.ok(present.paceMs('aiPlay') >= 500, 'En Normal la jugada de la IA deja tiempo para verla');
  assert.ok(present.fieldZoomMs({ human: false }) >= 900, 'En Normal la carta del rival se amplía ~1 s sobre el campo');
  present.setPace('agile');
  assert.ok(present.paceMs('aiPlay', { trivial: true }) <= 180, 'Acción trivial de IA debe ser <= 180 ms en Ágil');
  assert.ok(present.paceMs('aiEnd', { trivial: true }) <= 180, 'Fin de turno trivial de IA debe ser <= 180 ms en Ágil');
  // Ágil acortado tras medir turnos reales: 1.ª carta del rival en el turno 240 ms, siguientes 160 ms, tierras 140 ms.
  assert.equal(present.showcaseHold({}, { land: false, human: false, free: false, hold: 1, turn: 7 }), 240);
  assert.equal(present.showcaseHold({}, { land: false, human: false, free: false, hold: 1, turn: 7 }), 160);
  assert.equal(present.showcaseHold({}, { land: false, human: false, free: false, hold: 1, turn: 8 }), 240);
  assert.equal(present.showcaseHold({}, { land: true, human: false, free: false, hold: 1, turn: 8 }), 140);
  assert.equal(present.showcaseHold({}, { land: false, human: true, free: false, hold: 1 }), 300);

  present.setPace('slow');
  assert.equal(localStorage.getItem('mana-rogue-pace-v2'), 'slow');
  assert.ok(present.paceMs('aiPlay') > 700, 'Pausado es más lento que Normal');
  present.setPace('normal');

  // 4. Determinismo con 3 semillas (sin tocar vs saltando vs acelerando x3)
  const LAND = Object.values(C).find(d => d.type === 'land' && d.name === 'Mountain').id;
  const CREA = 'mtg_archghoul_of_thraben';
  const deck = [...Array(16).fill(LAND), ...Array(14).fill(CREA)];

  async function runSeed(seed, mode) {
    const g = new Duel({ seed, first: 0, players: [{ name: 'A', deck }, { name: 'B', deck }] });
    g.keep();
    for (let k = 0; k < 20 && g.s.pending; k++) g.autoChoose();
    if (mode === 'ff') present.setFastForward(true);
    for (let step = 0; step < 30 && g.s.winner === null; step++) {
      if (g.s.pending) { g.autoChoose(); continue; }
      const act = AI.next(g, g.s.active);
      if (!act) g.endTurn(g.s.active);
      else AI.apply(g, g.s.active, act);
      const w = present.wait(10);
      if (mode === 'skip') present.skip();
      await w;
    }
    present.setFastForward(false);
    return JSON.stringify(g.s);
  }

  for (const seed of [101, 202, 303]) {
    const sNormal = await runSeed(seed, 'normal');
    const sSkip = await runSeed(seed, 'skip');
    const sFf = await runSeed(seed, 'ff');
    assert.equal(sSkip, sNormal, `Determinismo roto al saltar con semilla ${seed}`);
    assert.equal(sFf, sNormal, `Determinismo roto al acelerar x3 con semilla ${seed}`);
  }

  // 5. Cola de toques (1.5): máximo 1 toque, ejecuta si legal, descarta con toast si ilegal
  let ranQueued = 0;
  assert.equal(present.enqueue('hand', 42, () => { ranQueued++; }), true);
  assert.equal(present.enqueue('hand', 99, () => { ranQueued += 10; }), false, 'Solo debe guardarse el primer toque');
  assert.equal(present.flushQueue(item => item.payload === 42), true);
  assert.equal(ranQueued, 1);

  present.enqueue('hand', 77, () => { ranQueued += 100; });
  assert.equal(present.flushQueue(() => false), false);
  assert.equal(ranQueued, 1, 'No debe ejecutarse si dejó de ser legal');
  assert.ok(toasts.length >= 1, 'Debe mostrar aviso breve al descartar toque ilegal');

  // 6. Burbuja de motivo en carta no jugable (1.6)
  const cardNode = new MiniEl('div');
  cardNode.className = 'card';
  duel.appendChild(cardNode);
  const bubble = present.showReason(cardNode, 'No tienes maná suficiente.');
  assert.ok(bubble, 'showReason debe crear burbuja');
  assert.equal(bubble.parentNode, duel, 'La burbuja debe montarse dentro de #duel (no en document.body)');
  assert.equal(body.children.includes(bubble), false);
  assert.ok(cardNode.classList.contains('nope'), 'La carta debe recibir clase .nope');
  assert.ok(playedSfx.includes('nope'), 'Debe sonar nope');
  assert.equal(detailOpened, 0, 'No debe abrir UI.detail al tocar una carta no jugable');

  // 7. Confirmaciones (1.7)
  let proceeded = 0;
  assert.equal(present.confirmGuard('endWithPlays', '¿Terminar?', 'Tienes maná', () => { proceeded++; }), true);
  assert.equal(modalOpened, 1);
  assert.equal(proceeded, 0);
  present.setConfirmDisabled('endWithPlays', true);
  assert.equal(localStorage.getItem('mana-rogue-confirm-endWithPlays'), '1');
  assert.equal(present.confirmGuard('endWithPlays', '¿Terminar?', 'Tienes maná', () => { proceeded++; }), false);
  assert.equal(proceeded, 1);

  // 8. Ordenar mano solo visual (1.8) sin mutar g.s
  const sampleHand = [
    { uid: 1, id: CREA },
    { uid: 2, id: LAND }
  ];
  const beforeHandJson = JSON.stringify(sampleHand);
  present.cycleHandSort(); // 'cost'
  assert.equal(present.getHandSort(), 'cost');
  const sorted = present.sortHand(sampleHand, C);
  assert.equal(sorted[0].id, LAND, 'Al ordenar por coste, la tierra (coste 0) debe ir primero');
  assert.equal(JSON.stringify(sampleHand), beforeHandJson, 'sortHand nunca debe mutar el array original de g.s');
  assert.equal(localStorage.getItem('mana-rogue-hand-sort'), 'cost');

  // 9. Simulador de 22 personajes (1.2 + 1.4): 0 errores, 0 atascos, turno IA <= 2.5s, % bloqueado <= 45%
  const starterIds = Object.keys(STARTERS || {});
  assert.equal(starterIds.length, 22, `Se esperaban 22 personajes en MR.STARTERS (encontrados: ${starterIds.length})`);
  const report = await dev.batch(starterIds, { profile: 'Normal', speed: 1, seed: 20263 });
  assert.equal(report.total, 22);
  assert.equal(report.errors, 0, `El simulador reportó ${report.errors} errores`);
  assert.equal(report.stalled, 0, `El simulador reportó ${report.stalled} atascos`);
  assert.equal(report.fxLeftMax, 0, 'No deben quedar nodos en #fx');
  assert.ok(report.avgAiTurnMs <= 2500, `Turno IA medio (${report.avgAiTurnMs} ms) supera 2500 ms`);
  assert.ok(report.avgBusyPct <= 45, `% tiempo bloqueado (${report.avgBusyPct}%) supera 45%`);

  console.log(
    `✓ test_ritmo_e1_dom OK (3 semillas deterministas, 22 personajes: 0 errores, 0 atascos, turno IA medio ${report.avgAiTurnMs} ms, máx ${report.maxAiTurnMs} ms, bloqueado ${report.avgBusyPct}%)`
  );
}

run().catch(err => {
  console.error('✗ test_ritmo_e1_dom FALLÓ:', err);
  process.exit(1);
});
