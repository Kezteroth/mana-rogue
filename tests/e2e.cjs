/* Recorrido de extremo a extremo en Chromium (Playwright): un jugador automático completa una
 * expedición entera pulsando la interfaz real. Comprueba que ninguna pantalla se atasca ni lanza errores.
 *   node tests/e2e.cjs [senda] [capturas_dir]
 */
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP e2e: Playwright no está instalado.'); process.exit(0); }
const starter = process.argv[2] || 'pantlaza', shots = process.argv[3] || null;
const SLOW = !!process.env.E2E_SLOW, LABELS = (process.env.E2E_SHOTS || 'node,card,buy,treasure,rest,act').split(','), MAXSHOTS = +(process.env.E2E_MAXSHOTS || 40), DELAY = +(process.env.E2E_SHOT_DELAY || 0);

(async () => {
  const executablePath = process.env.CHROMIUM_PATH || (require('fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({ executablePath });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../assets/index.html') + (SLOW ? '' : '?fast=1'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('[data-a="newRun"]');
  await page.click('[data-a="slotNew:0"]');
  await page.click(`[data-a^="starter:${starter}"]`, { force: true });
  await page.click(`[data-a^="begin:${starter}"]`, { force: true });

  /* Una decisión del jugador automático; devuelve una etiqueta de lo que hizo. */
  const step = () => page.evaluate(() => {
    const q = s => document.querySelector(s), click = s => { const n = typeof s === 'string' ? q(s) : s; if (n && !n.disabled) { n.click(); return true; } return false; };
    const { UI, App, Run } = MR, D = UI.duelState(), ov = q('#overlay');
    if (q('.home')) return 'home';
    if (!ov.hidden) {
      for (const s of ['[data-a="duelDone"]', '[data-a^="pick:"]', '[data-a^="tgt:"]', '[data-a^="alivioSmaug:"]', '[data-a^="fight:"]', '#overlay [data-a="openDeck"]', '[data-a^="route:"]', '[data-a="closeModal"]']) if (click(s)) return 'modal ' + s;
      return 'modal?';
    }
    if (q('#roulette')) { const b = q('#rl-go'); if (b) { const was = b.dataset.a; b.click(); return was === 'rlDone' ? 'spindone' : 'spin'; } return 'wait'; }
    if (q('#theatre')) { const b = q('#th-go'); if (b && !b.hidden) { b.click(); return 'packnext'; } const open = q('#th-open'); if (open && !open.hidden) open.click(); return 'pack'; }
    if (q('#deck')) { click('[data-a="deckFill"]'); click('[data-a="deckDone"]'); return 'deck'; }
    if (q('#duel') && D.g) {
      const g = D.g, s = g.s;
      if (D.busy) return 'busy';
      if (q('#mullbar')) return click('[data-a="keep"]') ? 'keep' : 'mull?';
      if (s.winner !== null || s.pending) return 'wait';
      if (D.tg) { window.__tg = { card: D.tg.d && D.tg.d.id, legal: D.tg.legal.slice(0, 6), chosen: (D.tg.chosen || []).slice(), log: g.s.log.slice(-4), phase: s.phase }; const t = D.tg.legal[0]; return click(typeof t === 'string' ? '#av' + t[1] : `#duel [data-k="c${t}"]`) ? 'target' : 'target?'; }
      if (s.phase === 'discard' && s.active === 0) return click('#hand .card') ? 'discard' : 'discard?';
      if (s.phase === 'combat' && s.step === 'block' && s.active === 1) {
        const b = q('.perm.can-blk'); if (b && Math.random() < 0.6) { b.click(); const a = D.sel.blocker && q('.side.enemy .perm.attacking'); if (a) a.click(); return 'block'; }
        return click('#primary') ? 'blocks' : 'wait';
      }
      if (s.active === 0 && (s.phase === 'main1' || s.phase === 'main2')) {
        if (click('#hand .card.playable')) return 'play';
        if (s.phase === 'main1' && !D.sel.atk.length && q('.perm.can-atk')) { document.querySelectorAll('.perm.can-atk').forEach(n => n.click()); return 'select'; }
        return click('#primary') ? 'primary' : 'wait';
      }
      if (s.phase === 'combat' && s.step === 'attack' && s.active === 0) { if (!D.sel.atk.length && q('.perm.can-atk')) { document.querySelectorAll('.perm.can-atk').forEach(n => n.click()); return 'select'; } return click('#primary') ? 'attack' : 'wait'; }
      if (s.phase === 'combat' && D.mode === 'tricks') return click('#hand .card.playable') ? 'trick' : click('#primary') ? 'resolve' : 'wait';
      return 'wait';
    }
    if (q('.actintro')) return click('[data-a="go"]') ? 'act' : click('[data-a="abandon"]') ? 'END:' + App.run_state : 'actintro?';
    const run = App.run; if (!run) return 'norun';
    if (run.state === 'map') { if (!Run.deckValid(run)) return click('[data-a="openDeck"]') ? 'opendeck' : '?'; const ns = document.querySelectorAll('.node.can'); ns[Math.floor(Math.random() * ns.length)].click(); return 'node'; }
    if (run.state === 'reward') { if (click('[data-a^="rwCard:"]:not(.in)') && click('[data-a="rwTakeCard"]')) return 'card'; if (click('[data-a^="rwRelic:"]:not(.in)') && click('[data-a="rwTakeRelic"]')) return 'relic'; if (click('button[data-a="rwPack"]')) return 'loot'; return click('[data-a="rwDone"]') ? 'rwdone' : '?'; }
    if (run.state === 'treasure') { click('[data-a^="rwRelic:"]'); return click('[data-a="rwTakeRelic"]') ? 'treasure' : '?'; }
    if (run.state === 'shop') { if (!window.__rr && run.gold >= 10) { window.__rr = 1; click('[data-a^="shopLock"]'); click('[data-a="shopReroll"]'); return 'reroll'; } if (q('.shopitem.toss')) return 'wait'; const b = q('.shopitem .btn.gold'); if (b) { b.click(); return 'buy'; } return click('[data-a="leaveNode"]') ? 'leave' : '?'; }
    if (run.state === 'rest') return click('[data-a="rest:heal"]') || click('[data-a="rest:study"]') ? 'rest' : '?';
    return 'idle:' + run.state;
  });

  const seen = {}, log = []; let same = 0, last = '', result = null, shotN = 0;
  for (let i = 0; i < (+process.env.E2E_STEPS || 60000); i++) {
    const r = await step(); seen[r] = (seen[r] || 0) + 1; log.push(r); if (log.length > 40) log.shift();
    if (r === 'busy' || r === 'wait') { await page.waitForTimeout(SLOW ? 60 : 8); } else await page.waitForTimeout(SLOW ? 260 : 2);
    same = r === last ? same + 1 : 0; last = r;
    if (same > (SLOW ? 400 : 1500)) { console.log('ATASCADO en', r, log.join(',')); console.log(await page.evaluate(() => { const D = MR.UI.duelState(), g = D.g, s = g && g.s; return JSON.stringify({ phase: s && s.phase, step: s && s.step, active: s && s.active, pending: s && s.pending && s.pending.type, stack: s && (s.stack || []).length, prio: s && s.priority, busy: D.busy, mode: D.mode, tg: !!D.tg, primary: document.querySelector('#primary') && [document.querySelector('#primary').textContent, document.querySelector('#primary').disabled], hint: (document.querySelector('#hint') || {}).textContent, overlay: !document.querySelector('#overlay').hidden && document.querySelector('#overlay').textContent.slice(0, 200) }); })); if (shots) await page.screenshot({ path: path.join(shots, 'stuck.png') }); result = 'stuck'; break; }
    if (shots && LABELS.some(l => r.startsWith(l)) && shotN < MAXSHOTS) { if (DELAY) await page.waitForTimeout(DELAY); await page.screenshot({ path: path.join(shots, `e2e-${String(shotN++).padStart(2, '0')}-${r.replace(/[^a-z]/gi, '').slice(0, 12)}.png`) }); if (shotN >= MAXSHOTS && SLOW) { result = 'lost'; break; } }
    const st = await page.evaluate(() => MR.App.run && MR.App.run.state);
    if ((st === 'won' || st === 'lost') && !result) { result = st; const info = await page.evaluate(() => JSON.stringify({ act: MR.App.run.map.act, deck: MR.App.run.deckSize, relics: MR.App.run.relics, stats: MR.App.run.stats, col: MR.App.run.col.length })); console.log('Expedición', st, info); await page.waitForTimeout(50); await page.click('[data-a="abandon"]', { force: true }); break; }
    if (errors.length) break;
  }
  if ((seen.target || 0) > 500) console.log('BUCLE de objetivos', await page.evaluate(() => JSON.stringify(window.__tg)));
  console.log('acciones', JSON.stringify(seen));
  await browser.close();
  if (errors.length) { console.log('ERRORES:\n' + errors.join('\n')); process.exit(1); }
  if (result !== 'won' && result !== 'lost') { console.log('FALLO: la expedición no terminó'); process.exit(1); }
  console.log('PASS e2e expedición completa (' + result + ')');
})();
