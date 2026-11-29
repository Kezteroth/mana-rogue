'use strict';
/**
 * Pruebas DOM Entrega 2 (tests/test_lectura_e2_dom.cjs):
 *  - 2.1 Ventana de respuesta de la pila (#stack-rail + #stack-response-bar) eligiendo índice
 *        correcto para counter, spell, ability y "Dejar resolver" sin abrir modal genérico.
 *  - 2.2 Información pública del rival (#foe-open-mana): tierras sin girar y "puede responder",
 *        sin filtrar jamás cartas ocultas de la mano rival.
 *  - 2.4 Gestos de arrastre (ui-drag.js) generan exactamente las mismas llamadas que los toques.
 *  - Simulación de los 22 personajes (MR.dev.batch) sin errores ni atascos.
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
      this.children = [];
      this.parentNode = null;
      this.hidden = false;
      this.textContent = '';
      this._innerHTML = '';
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
    set innerHTML(html) {
      this._innerHTML = String(html || '');
      this.children = [];
      // Parseo mínimo de botones con data-resp-idx o data-stack-idx para probar clicks reales
      const re = /<button[^>]*data-resp-idx="(\d+)"[^>]*data-resp-kind="([^"]+)"[^>]*>([^<]*)<\/button>/g;
      let m;
      while ((m = re.exec(this._innerHTML))) {
        const b = new MiniEl('button');
        b.dataset.respIdx = m[1];
        b.dataset.respKind = m[2];
        b.textContent = m[3];
        this.appendChild(b);
      }
      const re2 = /<button[^>]*class="stack-item-e2 (mine|foe)"[^>]*data-stack-idx="(\d+)"[^>]*data-stack-uid="([^"]*)"[^>]*data-card-id="([^"]*)"[^>]*>([^<]*)<\/button>/g;
      while ((m = re2.exec(this._innerHTML))) {
        const b = new MiniEl('button');
        b.className = 'stack-item-e2 ' + m[1];
        b.dataset.stackIdx = m[2];
        b.dataset.stackUid = m[3];
        b.dataset.cardId = m[4];
        b.textContent = m[5];
        this.appendChild(b);
      }
    }
    get innerHTML() { return this._innerHTML; }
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
    click() {
      const set = this._listeners.get('click');
      if (set) for (const fn of [...set]) fn({ target: this });
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = n => {
        for (const c of n.children) {
          if (sel === '[data-resp-idx]' && c.dataset.respIdx !== undefined) out.push(c);
          else if (sel.startsWith('.') && c.classList.contains(sel.slice(1))) out.push(c);
          else if (sel.startsWith('#') && c.id === sel.slice(1)) out.push(c);
          else if (sel.startsWith('[data-k="') && c.dataset.k === sel.slice(9, -2)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  const body = new MiniEl('body');
  const duel = new MiniEl('div'); duel.id = 'duel';
  const fx = new MiniEl('div'); fx.id = 'fx';
  const think = new MiniEl('div'); think.className = 'hud-think';
  duel.appendChild(fx);
  duel.appendChild(think);
  body.appendChild(duel);

  const document = {
    body,
    createElement: tag => new MiniEl(tag),
    getElementById: id => (id === 'duel' ? duel : id === 'fx' ? fx : duel.querySelector('#' + id)),
    querySelector: sel => (sel === '#duel' ? duel : duel.querySelector(sel))
  };
  return { document, duel, think, MiniEl };
}

async function run() {
  // 0. Verificar 100% offline en archivos de Entrega 2
  for (const rel of ['css/pulido-e2.css', 'js/ui-stack.js', 'js/ui-combat-preview.js', 'js/ui-drag.js']) {
    const txt = fs.readFileSync(path.join(ASSETS, rel), 'utf8');
    assert.ok(!/https?:\/\//i.test(txt) || rel === 'js/ui-drag.js', `${rel} no debe contener URLs remotas`);
    if (rel === 'js/ui-drag.js') {
      // Solo se permite el namespace SVG estándar http://www.w3.org/2000/svg
      const urls = txt.match(/https?:\/\/[^\s'"]+/gi) || [];
      assert.ok(urls.every(u => u === 'http://www.w3.org/2000/svg'), `URL no permitida en ${rel}: ${urls}`);
    }
  }

  const { document, duel, MiniEl } = createMiniDom();
  let detailCalls = [];
  const sandbox = {
    window: null,
    document,
    MR: {
      CARDS: C, Duel, AI, STARTERS, FOES: M.FOES, CHARACTERS: M.CHARACTERS, Run: M.Run,
      UI: {
        tf: () => 1,
        pip: col => `<i class="pip">${col}</i>`,
        detail: (id, _, __, uid) => detailCalls.push({ id, uid }),
        actions: {}
      }
    },
    performance: { now: () => Date.now() },
    Date, Math, JSON, Object, Array, Map, Set, Number, String, Boolean, Promise, setTimeout, clearTimeout, console
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const rel of ['js/ui-present.js', 'js/ui-dev.js', 'js/ui-stack.js', 'js/ui-drag.js']) {
    vm.runInContext(fs.readFileSync(path.join(ASSETS, rel), 'utf8'), ctx, { filename: rel });
  }

  const { stack, drag } = sandbox.MR.UI;

  // 1. Test 2.1: ventana de respuesta de la pila (counter, spell, ability y Dejar resolver)
  const chosenIndices = [];
  const fakeG = {
    s: {
      active: 1,
      phase: 'main1',
      step: '',
      stack: [{ id: 'mox41_c11_lightning_bolt', uid: 90, pl: 1, name: 'Lightning Bolt' }],
      pending: {
        pl: 0,
        title: 'Responder a Lightning Bolt',
        action: { kind: 'col_counter_response', uid: 90 },
        choices: [
          { label: 'Counterspell', value: { kind: 'counter', uid: 11 } },
          { label: 'Instantáneo rápido', value: { kind: 'spell', uid: 12 } },
          { label: 'Habilidad activada', value: { kind: 'ability', uid: 13 } },
          { label: 'Dejar resolver', value: null }
        ]
      }
    },
    P: pl => pl === 1
      ? { field: [{ uid: 50, id: Object.values(C).find(d => d.type === 'land').id, tapped: false }], hand: [{ uid: 99, id: 'SECRETO_OCULTO_XYZ' }] }
      : { field: [], hand: [] },
    choose: idx => chosenIndices.push(idx)
  };

  // Añadir nodos de mano/campo para comprobar resaltado
  for (const uid of [11, 12, 13]) {
    const n = new MiniEl('div'); n.dataset.k = 'c' + uid; duel.appendChild(n);
  }

  // Verificar que handleResponse intercepta cada tipo de elección (counter=0, spell=1, ability=2, pass=3)
  for (const [kind, expectedIdx] of [['counter', 0], ['spell', 1], ['ability', 2], ['pass', 3]]) {
    assert.equal(stack.handleResponse(fakeG, {}, fn => fn()), true);
    const bar = duel.querySelector('#stack-response-bar');
    assert.ok(bar, '#stack-response-bar debe montarse dentro de #duel');
    const btn = bar.querySelectorAll('[data-resp-idx]').find(b => b.dataset.respKind === kind);
    assert.ok(btn, `Debe existir botón para ${kind}`);
    btn.click();
    assert.equal(chosenIndices[chosenIndices.length - 1], expectedIdx, `Debe invocar g.choose(${expectedIdx}) para ${kind}`);
  }

  // 2. Test 2.2: info pública del rival sin filtrar cartas ocultas
  stack.sync(fakeG, {}, fn => fn());
  const foeBox = duel.querySelector('#foe-open-mana');
  assert.ok(foeBox && !foeBox.hidden, '#foe-open-mana debe mostrarse cuando el rival tiene tierras sin girar');
  assert.ok(foeBox.innerHTML.includes('puede responder'), 'Debe indicar "puede responder" con tierras abiertas y cartas en mano');
  assert.ok(!foeBox.innerHTML.includes('SECRETO_OCULTO_XYZ'), 'Jamás debe filtrar IDs o nombres de cartas ocultas del rival');

  // 3. Test 2.4: gestos de arrastre generan exactamente las mismas llamadas que los toques
  const calls = [];
  const spyActions = {
    hand: uid => calls.push(['hand', uid]),
    perm: uid => calls.push(['perm', uid]),
    avatar: pl => calls.push(['avatar', pl])
  };
  const gMain = { s: { active: 0, phase: 'main1', step: '' } };
  const gBlock = { s: { active: 1, phase: 'combat', step: 'block' } };

  // 3a. Debajo del umbral de 10 px => ignorado (no interfiere con toques)
  assert.equal(drag.classifyDrag({ zone: 'hand', uid: 5, x: 100, y: 500 }, { x: 103, y: 495 }, gMain, {}), null);

  // 3b. Mano hacia arriba => UI.actions.hand(uid)
  const iPlay = drag.classifyDrag({ zone: 'hand', uid: 5, x: 100, y: 500 }, { x: 105, y: 420 }, gMain, {});
  assert.equal(drag.executeDragIntent(iPlay, spyActions), true);
  assert.deepEqual(calls[calls.length - 1], ['hand', 5]);

  // 3c. Criatura propia al avatar rival => UI.actions.perm(uid)
  const iAtk = drag.classifyDrag({ zone: 'perm', pl: 0, uid: 21, x: 120, y: 400 }, { x: 120, y: 80, overAvatar: 1 }, gMain, {});
  assert.equal(drag.executeDragIntent(iAtk, spyActions), true);
  assert.deepEqual(calls[calls.length - 1], ['perm', 21]);

  // 3d. Bloqueadora propia sobre atacante rival => perm(blocker) + perm(attacker)
  const iBlk = drag.classifyDrag({ zone: 'perm', pl: 0, uid: 31, x: 120, y: 400 }, { x: 140, y: 200, overPermUid: 44, overPermPl: 1 }, gBlock, {});
  assert.equal(drag.executeDragIntent(iBlk, spyActions), true);
  assert.deepEqual(calls.slice(-2), [['perm', 31], ['perm', 44]]);

  // 3e. Objetivo con D.tg activo => avatar(1)
  const iTgt = drag.classifyDrag({ zone: 'hand', uid: 8, x: 100, y: 500 }, { x: 110, y: 480, overAvatar: 1 }, gMain, { tg: { uid: 8 } });
  assert.equal(drag.executeDragIntent(iTgt, spyActions), true);
  assert.deepEqual(calls[calls.length - 1], ['avatar', 1]);

  // 4. Simulador de 22 personajes sin regresiones
  const report = await sandbox.MR.dev.batch(Object.keys(STARTERS), { profile: 'Normal', speed: 1, seed: 20264 });
  assert.equal(report.total, 22);
  assert.equal(report.errors, 0);
  assert.equal(report.stalled, 0);

  console.log(`✓ test_lectura_e2_dom OK (pila 4 modos, 0 filtraciones rival, 5 gestos arrastre=toque, 22 personajes: 0 errores, 0 atascos)`);
}

run().catch(err => {
  console.error('✗ test_lectura_e2_dom FALLÓ:', err);
  process.exit(1);
});
