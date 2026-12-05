'use strict';
/* Mana Rogue v0.2.96 — habilidades y dados en primer plano (assets/js/ui-habilidades-096.js).
 * DOM simulado (linkedom) con un MR.UI mínimo y las cartas reales:
 * agrupación de eventos por habilidad, resumen legible del resultado, panel en primer plano con la carta y el dado,
 * enganche a UI.fx070.playPreSync sin perder el original, modo rápido, registro en index.html y botón «Equipar». */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'assets/js/ui-habilidades-096.js');
const HTML = fs.readFileSync(path.join(ROOT, 'assets/index.html'), 'utf8');
const CORE = require('./load.cjs');

const results = [];
async function run(name, fn) {
  try { await fn(); results.push([name, true]); }
  catch (e) { results.push([name, false]); console.error('✗ ' + name + '\n  ' + (e && e.stack || e)); }
}

function boot(opt = {}) {
  const { window } = parseHTML('<html><body><div id="duel"></div><div id="fx"></div></body></html>');
  const { document } = window;
  const calls = { pre: 0, waits: [] };
  const UI = {
    fast: !!opt.fast,
    tf: () => 0,
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    cardHTML: (id, o) => `<div class="card ${(o && o.cls) || ''}" data-id="${id}">${CORE.CARDS[id] ? CORE.CARDS[id].name : id}</div>`,
    relicIcon: r => `<span>${r.g || '✦'}</span>`,
    present: { wait: (ms, o) => { calls.waits.push({ ms, nodes: (o && o.nodes || []).length }); return Promise.resolve(); } },
    fx070: { playPreSync: async () => { calls.pre++; } }
  };
  const MR = { UI, CARDS: CORE.CARDS, RELICS: CORE.RELICS };
  window.MR = MR;
  const ctx = { window, document, console, setTimeout, clearTimeout, Promise, Date, Math, JSON, Map, Set, Array, Object, String, Number };
  vm.createContext(ctx);
  if (!fs.existsSync(FILE)) throw new Error('falta assets/js/ui-habilidades-096.js');
  vm.runInContext(fs.readFileSync(FILE, 'utf8'), ctx, { filename: FILE });
  return { window, document, UI, MR, calls };
}

/* Un duelo real para resolver nombres a partir de uid. */
function realGame() {
  const MT = Object.keys(CORE.CARDS).find(id => CORE.CARDS[id].name === 'Mountain' && CORE.CARDS[id].basic);
  const g = new CORE.Duel({ seed: 3, first: 0, players: [{ name: 'A', deck: Array(40).fill(MT) }, { name: 'Smaug', deck: Array(40).fill(MT), ai: true }] });
  return g;
}

(async () => {
  await run('Agrupa cada habilidad con sus resultados (y la tirada con su habilidad)', async () => {
    const { UI } = boot();
    const segs = UI.abilityFx096.segments([
      { t: 'cast', pl: 0, uid: 1, id: 'x' },
      { t: 'enter', uid: 1, pl: 0, id: 'mox41b_earth_cult_elemental' },
      { t: 'trig', uid: 1, pl: 0, name: 'Earth-Cult Elemental' },
      { t: 'roll', pl: 0, sides: 20, n: 12, outcome: 'Cada rival sacrifica un permanente' },
      { t: 'die', uid: 7, pl: 1, id: 'mtg_mountain' },
      { t: 'ability', pl: 1, uid: 9, id: 'mox41_well_worn_spatula', name: 'Equipar', kind: 'equip' },
      { t: 'tap', uid: 30 },                                  // la tierra con la que se paga
      { t: 'trig', uid: 9, pl: 1, name: 'Well-Worn Spatula' },
      { t: 'attach', pl: 1, uid: 9, id: 'mox41_well_worn_spatula', to: 8, toId: 'ct_elf' },
      { t: 'turn', pl: 1, n: 2 },
      { t: 'dmg', uid: 3, n: 2 }
    ]);
    assert.equal(segs.length, 2, 'dos habilidades');
    assert.equal(segs[0].head.t, 'trig');
    assert.equal(segs[0].roll.n, 12, 'la tirada va con su habilidad');
    assert.equal(JSON.stringify(segs[0].results.map(e => e.t)), '["die"]');
    assert.equal(segs[1].head.t, 'ability');
    assert.equal(JSON.stringify(segs[1].results.map(e => e.t)), '["tap","attach"]', 'el disparo de la misma carta no abre otro panel');
  });

  await run('Resume el resultado en frases', async () => {
    const { UI } = boot();
    const g = realGame();
    const elf = g.enter(0, g.mk('ct_elf'));
    const [seg] = UI.abilityFx096.segments([
      { t: 'trig', uid: elf.uid, pl: 0, name: 'Prueba' },
      { t: 'dmg', uid: elf.uid, n: 1 }, { t: 'dmg', uid: elf.uid, n: 2 },
      { t: 'life', pl: 1, n: -3 }, { t: 'life', pl: 0, n: 2 },
      { t: 'draw', pl: 0, uid: 50, id: 'mtg_mountain' }, { t: 'draw', pl: 0, uid: 51, id: 'mtg_mountain' },
      { t: 'enter', uid: 60, pl: 0, id: 'ct_elf', token: true },
      { t: 'die', uid: 61, pl: 1, id: 'mtg_mountain' }
    ]);
    const lines = UI.abilityFx096.summarize(seg, g).map(l => l.s);
    assert.ok(lines.some(s => /3 de daño a /.test(s)), 'daño sumado: ' + lines);
    assert.ok(lines.some(s => /Smaug: -3 vidas/.test(s)), 'vida del rival: ' + lines);
    assert.ok(lines.length <= 4, 'como mucho 4 líneas');
    assert.ok(lines.some(s => /más/.test(s)), 'avisa de que hay más efectos');
    const [seg2] = UI.abilityFx096.segments([{ t: 'trig', pl: 0, name: 'X' }, { t: 'draw', pl: 0, uid: 1, id: 'mtg_mountain' }, { t: 'enter', uid: 60, pl: 0, id: 'ct_elf', token: true }]);
    const l2 = UI.abilityFx096.summarize(seg2, g).map(l => l.s);
    assert.ok(l2.includes('Robas 1 carta'), String(l2));
    assert.ok(l2.some(s => s.startsWith('Crea la ficha ')), String(l2));
  });

  await run('Panel en primer plano con la carta, el dado y el resultado; luego desaparece', async () => {
    const { UI, document, calls } = boot();
    const g = realGame();
    const seen = [];
    const fx = document.getElementById('fx');
    const orig = fx.appendChild.bind(fx);
    fx.appendChild = n => { if (n.classList && n.classList.contains('hab96')) seen.push(n.outerHTML); return orig(n); };
    await UI.fx070.playPreSync([
      { t: 'trig', uid: null, pl: 0, name: 'Earth-Cult Elemental' },
      { t: 'roll', pl: 0, sides: 20, n: 17, name: 'Earth-Cult Elemental', id: 'mox41b_earth_cult_elemental', outcome: 'Cada rival sacrifica un permanente', ranges: ['1–9', '10–19', '20'] },
      { t: 'die', uid: 99, pl: 1, id: 'mtg_mountain' }
    ], g, {});
    assert.equal(seen.length, 1, 'un panel');
    const html = seen[0];
    assert.match(html, /data-id="mox41b_earth_cult_elemental"/, 'muestra la carta');
    assert.match(html, /Earth-Cult Elemental/);
    assert.match(html, /Habilidad disparada · Tú/);
    assert.match(html, /hab96-die/, 'dado');
    assert.match(html, /Cada rival sacrifica un permanente/, 'qué significa la tirada');
    assert.match(html, /Mountain muere/, 'resultado');
    assert.equal(calls.pre, 1, 'se sigue llamando al playPreSync original');
    assert.ok(calls.waits.some(w => w.nodes >= 2), 'la pausa se puede saltar tocando');
    assert.equal(document.querySelectorAll('#fx .hab96, #fx .hab96-dim').length, 0, 'se retira al acabar');
  });

  await run('El dado termina mostrando el número real', async () => {
    const { UI, document } = boot();
    const g = realGame();
    let face = null;
    // Lee la cara justo antes de retirarse el panel
    UI.present.wait = () => { const b = document.querySelector('#fx .hab96-die b'); if (b) face = b.textContent; return Promise.resolve(); };
    await UI.fx070.playPreSync([{ t: 'roll', pl: 1, sides: 20, n: 7, name: 'Delina, Wild Mage', id: 'c89_delina_wild_mage', outcome: 'Copia de Elfo' }], g, {});
    assert.equal(face, '7');
  });

  await run('Muchas habilidades: tres paneles y una lista con el resto', async () => {
    const { UI, document } = boot();
    const g = realGame();
    let panels = 0, lists = 0;
    const fx = document.getElementById('fx');
    const orig = fx.appendChild.bind(fx);
    fx.appendChild = n => { if (n.classList && n.classList.contains('hab96')) { if (n.classList.contains('hab96-list')) lists++; else panels++; } return orig(n); };
    const ev = [];
    for (let k = 0; k < 6; k++) ev.push({ t: 'trig', pl: 1, name: 'Llanowar Elves' }, { t: 'life', pl: 0, n: -1 });
    await UI.fx070.playPreSync(ev, g, {});
    assert.equal(panels, 3);
    assert.equal(lists, 1);
  });

  await run('Decisión pendiente: lo dice en vez de «Se resuelve»', async () => {
    const { UI, document } = boot();
    const g = realGame();
    g.s.pending = { type: 'choice', pl: 0, text: 'Elige 1 permanente(s) propio(s) para sacrificar.', choices: [] };
    let html = '';
    const fx = document.getElementById('fx');
    const orig = fx.appendChild.bind(fx);
    fx.appendChild = n => { if (n.classList && n.classList.contains('hab96')) html = n.outerHTML; return orig(n); };
    await UI.fx070.playPreSync([{ t: 'trig', pl: 0, name: 'Earth-Cult Elemental' }], g, {});
    assert.match(html, /Elige 1 permanente/);
    assert.doesNotMatch(html, /Se resuelve/);
  });

  await run('Modo rápido y lotes sin habilidades: no se muestra nada', async () => {
    const a = boot({ fast: true });
    await a.UI.fx070.playPreSync([{ t: 'trig', pl: 0, name: 'X' }], realGame(), {});
    assert.equal(a.calls.waits.length, 0);
    assert.equal(a.calls.pre, 1);
    const b = boot();
    await b.UI.fx070.playPreSync([{ t: 'dmg', uid: 1, n: 2 }, { t: 'cast', pl: 0, uid: 2, id: 'ct_elf' }], realGame(), {});
    assert.equal(b.calls.waits.length, 0);
  });

  await run('Registrado en index.html (script antes de main.js y estilos antes del tema)', async () => {
    const js = HTML.indexOf('js/ui-habilidades-096.js'), main = HTML.indexOf('js/main.js'), fx70 = HTML.indexOf('js/ui-fx-070.js');
    assert.ok(js > 0 && js < main && js > fx70);
    const css = HTML.indexOf('css/habilidades-096.css'), theme = HTML.indexOf('css/themes-070.css');
    assert.ok(css > 0 && css < theme);
    assert.ok(fs.existsSync(path.join(ROOT, 'assets/css/habilidades-096.css')));
  });

  await run('El botón de la ficha de equipo dice «Equipar» y va directo a elegir criatura', async () => {
    const src = fs.readFileSync(path.join(ROOT, 'assets/js/ui-duel.js'), 'utf8');
    assert.match(src, /onlyEquip \? 'Equipar'/);
    assert.match(src, /abs\.length === 1 && \(abs\[0\]\.mechEquip/, 'con solo «Equipar» va directo a elegir criatura');
  });

  const ok = results.filter(r => r[1]).length;
  console.log(`test_habilidades_096_dom: ${ok}/${results.length}`);
  if (ok !== results.length) process.exitCode = 1;
})();
