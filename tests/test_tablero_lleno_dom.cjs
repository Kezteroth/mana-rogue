// Prueba de regresión de tablero lleno en Chromium real, con index.html y CSS de producción.
// NODE_REPL_NODE_MODULE_DIRS=/ruta/node_modules CHROMIUM_PATH=/usr/bin/chromium node tests/test_tablero_lleno_dom.cjs
// MR_RENDER_BENCH_ONLY=1 permite medir también el index de la versión anterior (primer argumento).
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.NODE_REPL_NODE_MODULE_DIRS
  ? path.join(process.env.NODE_REPL_NODE_MODULE_DIRS, 'playwright') : 'playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../assets/index.html')));
(async () => {
  const executablePath = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && m.text().startsWith('sync:')) errors.push(m.text()); });
    await page.goto(url.href);
    await page.evaluate(() => {
      const { Duel, UI, CARDS } = MR;
      const deck = Array(40).fill('mtg_swamp');
      const g = new Duel({ seed: 51, players: [{ name: 'De prueba', deck }, { name: 'Rival', deck, ai: true }] });
      g.keep(); Object.assign(g.s, { active: 0, phase: 'main1', step: null });
      const creatures = Object.values(CARDS).filter(d => d.type === 'creature' && !d.token && d.p >= 1 && d.t >= 1
        && !(d.kw || []).length).slice(0, 24);
      const token = Object.values(CARDS).find(d => d.type === 'creature' && d.token && d.p === 1 && d.t === 1);
      for (const i of [0, 1]) {
        for (const d of [...creatures, token, token, token, token]) {
          const c = g.mk(d.id); Object.assign(c, { pl: i, sick: false, damage: 0, token: !!d.token }); g.P(i).field.push(c);
        }
      }
      UI.startDuel(g, {}); UI.toast = () => {};
      window.stressBoard = g;
    });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
    const before = await metrics();
    const result = await page.evaluate(async () => {
      const { UI } = MR, g = window.stressBoard;
      const first = document.querySelector('#crea0 .perm');
      const atk = first.querySelector('.c-atk'), old = Number(atk.textContent);
      const pile = [...document.querySelectorAll('#crea0 .perm')].find(n => n.querySelector('.p-count').textContent === '×4');
      const controls = ['hint', 'primary', 'allatk'].map(id => document.getElementById(id));
      let controlWrites = 0;
      const observer = new MutationObserver(entries => { controlWrites += entries.length; });
      for (const n of controls) observer.observe(n, { childList: true });
      const property = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
      let reads = 0, timing = [];
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { ...property, get() {
        if (this.matches('#duel, .p-pt span, .p-count')) reads++;
        return property.get.call(this);
      } });
      let changed, animated, restarted, firstPop, abilityCalls = 0, keywordCalls = 0;
      const originalActivate = g.canActivate, originalKws = g.kws;
      try {
        g.canActivate = function (uid) { abilityCalls++; return originalActivate.call(this, uid); };
        g.kws = function (card) { keywordCalls++; return originalKws.call(this, card); };
        for (let i = 0; i < 20; i++) {
          for (const p of g.s.players) for (const c of p.field) c.counters = i % 2 ? 0 : 1;
          const start = performance.now();
          UI.actions.cycleHandSort();
          void document.querySelector('#duel').clientWidth;
          timing.push(performance.now() - start);
          if (i === 0) {
            changed = Number(atk.textContent) === old + 1;
            firstPop = atk.getAnimations().find(a => a.animationName === 'pop');
            animated = !!firstPop;
          }
          if (i === 1) restarted = atk.getAnimations().some(a => a.animationName === 'pop' && a !== firstPop);
          await new Promise(r => requestAnimationFrame(r));
        }
      } finally {
        g.canActivate = originalActivate;
        g.kws = originalKws;
        Object.defineProperty(HTMLElement.prototype, 'offsetWidth', property);
        observer.disconnect();
      }
      timing.sort((a,b) => a-b);
      const renderState = {
        creatures: document.querySelectorAll('#crea0 .perm, #crea1 .perm').length,
        intact: first === document.querySelector('#crea0 .perm'),
        pile: pile?.querySelector('.p-count').textContent,
        changed, animated, restarted, reads, controlWrites, abilityCalls, keywordCalls,
        medianMs: +timing[Math.floor(timing.length / 2)].toFixed(2),
        lastStat: Number(atk.textContent), old
      };
      // Las dos variantes de flecha deben conservarse, incluso cuando el bloqueador sea
      // una ficha agrupada cuyo UID corresponde a un miembro no representativo.
      const [lead, second] = g.P(1).field;
      const ally = g.P(0).field[0], member = g.P(0).field.at(-1);
      g.s.blocks = { [lead.uid]: [member.uid] };
      UI.duelState().sel.blocks = { [second.uid]: [ally.uid] };
      UI.actions.cycleHandSort();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const paths = document.querySelectorAll('#lines line');
      return { ...renderState, paths: [...paths].map(n => n.getAttribute('class')) };
    });
    const after = await metrics();
    const layout = Math.round(after.LayoutCount - before.LayoutCount);
    const style = Math.round(after.RecalcStyleCount - before.RecalcStyleCount);
    console.log(JSON.stringify({ ...result, layout, style }, null, 2));
    assert.deepEqual(errors, []);
    assert.equal(result.creatures, 50);
    assert.equal(result.intact, true);
    assert.equal(result.pile, '×4');
    assert.equal(result.lastStat, result.old);
    assert.equal(result.changed, true);
    assert.equal(result.animated, true);
    assert.equal(result.restarted, true);
    assert.deepEqual(result.paths, ['set', 'pending']);
    if (!process.env.MR_RENDER_BENCH_ONLY) {
      assert.equal(result.reads, 20, 'Un reinicio de animación por render, no uno por estadística cambiada');
      assert.equal(result.controlWrites, 0, 'Los controles idénticos conservan sus hijos');
      assert.equal(result.keywordCalls, 20 * 56, 'Un cálculo de habilidades por criatura real, incluidas las fichas agrupadas');
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
