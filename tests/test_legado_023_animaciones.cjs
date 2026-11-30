/* Sucesora de test_animaciones_023 (v0.2.73). Adaptado: shatter usa 6 esquirlas desde la optimización móvil, el
 * sobre pk_coleccion ya no existe (se usa c1) y los efectos se prueban dentro de un duelo, que es donde se limpian. */
/* 0.2.23 · causa de cada salida del campo (motor) y efectos visuales de quiebre, explosión, ceniza y agujero negro (DOM).
 * Motor: cartas reales del catálogo, sin piezas sintéticas. DOM: linkedom (MANAROGUE_DOM_MODULE si no está instalado). */
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const M = require('./load.cjs'), { CARDS: C, Duel } = M;
let tests = 0, failed = 0;
async function test(name, fn) { tests++; try { await fn(); console.log('PASS L023 ' + name); } catch (e) { failed++; console.log('FAIL L023 ' + name + '\n' + e.stack); } }
const LAND = Object.values(C).find(d => d.type === 'land' && d.name === 'Mountain').id;
const VANILLA = 'mtg_archghoul_of_thraben';
function lab() { const g = new Duel({ seed: 5, first: 0, players: [{ name: 'A', deck: Array(30).fill(LAND) }, { name: 'B', deck: Array(30).fill(LAND) }] }); g.keep(); for (let k = 0; k < 20 && g.s.pending; k++) g.autoChoose(); g.takeFx(); return g; }
const put = (g, pl, id) => { const c = g.enter(pl, g.mk(id), {}); c.sick = false; c.tapped = false; g.flush(); g.takeFx(); return c; };
const deaths = g => g.takeFx().filter(e => e.t === 'die').map(e => e.cause);

(async () => {
  await test('la capa de causas se carga la última y no cambia las reglas', () => {
    const files = M.loadedFiles; assert(files.includes('js/engine-causas.js')); assert(files.indexOf('js/engine-causas.js') > files.indexOf('js/engine-cartas-022.js')); assert(M.CAUSAS);
  });
  await test('combate: las criaturas que se matan entre sí mueren por «creature» (se quiebran)', () => {
    const g = lab(), a = put(g, 0, VANILLA), b = put(g, 1, VANILLA); assert(C[VANILLA].p >= C[VANILLA].t);
    assert(g.declareAttackers(0, [a.uid])); assert(g.declareBlockers(1, { [a.uid]: [b.uid] })); for (let k = 0; k < 5 && g.s.phase === 'combat'; k++) g.combatDamage();
    assert.deepEqual(deaths(g), ['creature', 'creature']);
  });
  await test('lucha: también es daño de criatura', () => {
    const g = lab(), a = put(g, 0, VANILLA), b = put(g, 1, VANILLA);
    g.op({ k: 'fight' }, { pl: 0, targets: [a.uid, b.uid], src: null }); g.flush(); assert.deepEqual(deaths(g), ['creature', 'creature']);
  });
  await test('daño que no es de combate: «damage» (explota)', () => {
    const g = lab(), x = put(g, 1, VANILLA); g.hurt(x, 9, false, 0, null); g.flush(); assert.deepEqual(deaths(g), ['damage']);
    const y = put(g, 1, VANILLA); g.op({ k: 'dmg', n: 9, w: 't' }, { pl: 0, targets: [y.uid], src: null }); g.flush(); assert.deepEqual(deaths(g), ['damage']);
  });
  await test('destrucción sin daño letal o sacrificio: «destroy» (se desintegra)', () => {
    const g = lab(), x = put(g, 1, VANILLA); g.die([x]); g.flush(); assert.deepEqual(deaths(g), ['destroy']);
    const y = put(g, 1, VANILLA); g.hurt(y, 1, false, 0, null); g.flush(); g.takeFx(); g.die([y]); g.flush(); assert.deepEqual(deaths(g), ['destroy'], 'un daño no letal no convierte la destrucción en explosión');
  });
  await test('el exilio emite su evento con la carta (agujero negro) y nada de esto altera el guardado', () => {
    const g = lab(), x = put(g, 1, VANILLA); g.exileFromPlay(x); g.flush(); assert(g.takeFx().some(e => e.t === 'exile' && e.uid === x.uid));
    const h = Duel.restore(JSON.parse(JSON.stringify(g.s))); assert.deepEqual(JSON.parse(JSON.stringify(h.s)), JSON.parse(JSON.stringify(g.s)));
  });
  await test('una muerte en un turno posterior no hereda el golpe de antes', () => {
    const g = lab(), x = put(g, 1, VANILLA); g.hurt(x, 1, false, 0, null); g.flush(); g.endTurn(0); for (let k = 0; k < 20 && g.s.pending; k++) g.autoChoose(); g.takeFx();
    const y = g.find(x.uid); if (y) { g.die([y]); g.flush(); assert.deepEqual(deaths(g), ['destroy']); }
  });

  /* DOM */
  let parseHTML; try { ({ parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom')); } catch (e) { console.log('SKIP 023 DOM: linkedom no está disponible'); }
  if (parseHTML) {
    const { window } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
    const { document } = window; window.MR = M; window.innerWidth = 393; window.innerHeight = 852; window.scrollTo = () => {};
    window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 10, top: 20, width: 80, height: 100 });
    const saved = new Map(), localStorage = { getItem: k => saved.get(k) || null, setItem: (k, v) => saved.set(k, String(v)), removeItem: k => saved.delete(k) };
    const context = vm.createContext({ window, document, localStorage, setTimeout, clearTimeout, getComputedStyle: () => ({ position: 'static' }), console });
    for (const f of ['ui-core.js', 'ui-duel.js', 'ui-packs.js', 'ui-run.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', f), 'utf8'), context);
    const { UI } = M; UI.sfx.on = false;
    await test('DOM: los cuatro efectos montan sus capas en #fx y se limpian solos', async () => {
      /* Desde 0.2.62 la limpieza (fxLater) solo corre dentro del duelo que la lanzó; fuera, la hace UI.fx070.clear(). */
      const g = new M.Duel({ seed: 23, players: [{ deck: Array(40).fill('mtg_island') }, { deck: Array(40).fill('mtg_island') }] }); g.keep();
      UI.fast = true; UI.startDuel(g, {}); await new Promise(r => setTimeout(r, 300)); document.querySelector('#fx').innerHTML = '';
      const kinds = { shatter: '.fxbox.shatter', explode: '.fireball', dissolve: '.fxbox.dissolve', void: '.blackhole' };
      for (const [k, sel] of Object.entries(kinds)) {
        UI.fast = false; const n = document.createElement('div'); n.className = 'perm'; n.innerHTML = '<div class="p-in"></div>';
        UI.leaveFx({ r: { left: 10, top: 20, width: 80, height: 100 }, w: 80, h: 100, n }, k);
        assert(document.querySelector('#fx ' + sel), k + ' no montó ' + sel);
        if (k === 'shatter') assert(document.querySelectorAll('#fx .fxbox.shatter .ghost').length >= 6, 'esquirlas (6 desde la optimización móvil de shatter)');
      }
      await new Promise(r => setTimeout(r, 3000)); assert.equal(document.querySelector('#fx').children.length, 0, 'cada efecto retira sus capas al terminar: ' + [...document.querySelector('#fx').children].map(c => c.className).join(' | ')); UI.stopDuel();
    });
    await test('DOM: menú principal con versión, sobres ilustrados y botones de siempre', () => {
      UI.fast = true; UI.home(); const home = document.querySelector('.home');
      assert(home.textContent.includes(require('../package.json').version)); assert.equal(M.VERSION, require('../package.json').version);
      for (const a of ['newRun', 'practice', 'howTo', 'packInfo:c1']) assert(document.querySelector(`[data-a="${a}"]`), a);
      assert(document.querySelectorAll('.packrow .packtile img').length >= 4, 'sobres con su ilustración'); assert(document.querySelector('.home-bg'));
    });
  }
  console.log(JSON.stringify({ anim023Tests: tests, failed }));
  if (failed) process.exitCode = 1;
})();
