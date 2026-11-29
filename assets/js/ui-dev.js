/* Mana Rogue · Entrega 1 (1.2): Simulador de duelos completos por interfaz/motor (ui-dev.js)
 * Solo se auto-activa con ?dev=1 o invocando MR.dev.drive / MR.dev.batch explícitamente. */
(function (MR) {
  'use strict';

  function stateSig(g) {
    const s = g && g.s;
    if (!s) return 'null';
    return `${s.turn}|${s.active}|${s.phase}|${s.step}|${s.players[0].life}|${s.players[1].life}|${s.players[0].hand.length}|${s.players[1].hand.length}|${s.stack ? s.stack.length : 0}|${s.pending ? s.pending.pl : '-'}`;
  }

  function expandDeck(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const item of raw) {
      if (Array.isArray(item)) {
        const [id, n] = item;
        for (let k = 0; k < (n || 1); k++) if (MR.CARDS[id]) out.push(id);
      } else if (typeof item === 'string' && MR.CARDS[item]) {
        out.push(item);
      }
    }
    return out;
  }

  function buildDeckForStarter(starterId) {
    const ch = (MR.STARTERS && MR.STARTERS[starterId]) || (MR.CHARACTERS && MR.CHARACTERS[starterId]);
    const foeKey = Object.keys(MR.FOES || {}).find(k => k !== starterId) || Object.keys(MR.STARTERS || {})[0];
    const foe = (MR.FOES && MR.FOES[foeKey]) || (MR.STARTERS && MR.STARTERS[foeKey]) || ch;
    const d0 = expandDeck(ch && ch.deck);
    const d1 = expandDeck(foe && foe.deck);
    const lands0 = (MR.Run && typeof MR.Run.practiceLands === 'function') ? MR.Run.practiceLands(ch) : [];
    const lands1 = (MR.Run && typeof MR.Run.practiceLands === 'function') ? MR.Run.practiceLands(foe) : [];
    const p0 = { name: (ch && ch.name) || starterId, deck: d0.length ? d0 : Object.keys(MR.CARDS).slice(0, 20) };
    const p1 = { name: (foe && foe.name) || 'Rival', deck: d1.length ? d1 : p0.deck.slice() };
    if (Array.isArray(lands0) && lands0.length) p0.landDeck = lands0.slice();
    if (Array.isArray(lands1) && lands1.length) p1.landDeck = lands1.slice();
    return { players: [p0, p1] };
  }

  async function drive(starterId, opts) {
    const options = Object.assign({ profile: 'Normal', speed: 1, maxSteps: 900, stallMs: 10000, seed: 20263 }, opts || {});
    const errors = [];
    const onErr = e => errors.push(String(e && (e.message || e.reason || e)));
    const origConsoleErr = console.error;
    console.error = (...args) => { errors.push(args.map(String).join(' ')); origConsoleErr.apply(console, args); };
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('error', onErr);
      window.addEventListener('unhandledrejection', onErr);
    }

    const t0 = Date.now();
    let busyMs = 0;
    let aiTurnDurations = [];
    let aiTurnStart = null;
    let lastSig = '';
    let sigSince = Date.now();
    let stalled = false;
    let winner = null;
    let turns = 0;

    try {
      const cfg = buildDeckForStarter(starterId);
      const g = new MR.Duel({
        seed: options.seed,
        first: 0,
        players: cfg.players
      });
      g.keep();
      for (let k = 0; k < 20 && g.s.pending; k++) g.autoChoose();

      const pace = MR.UI && MR.UI.present ? MR.UI.present : null;
      let steps = 0;
      let curAiMs = 0;

      while (g.s.winner === null && steps < options.maxSteps) {
        steps++;
        const s = g.s;
        turns = Math.max(turns, s.turn || 0);

        const sig = stateSig(g);
        if (sig !== lastSig) {
          lastSig = sig;
          sigSince = Date.now();
        } else if (Date.now() - sigSince > options.stallMs) {
          stalled = true;
          errors.push('Atasco detectado (>10s en firma ' + sig + ')');
          break;
        }

        if (s.active === 1 && aiTurnStart === null) { aiTurnStart = steps; curAiMs = 0; }
        if (s.active === 0 && aiTurnStart !== null) { aiTurnDurations.push(curAiMs); aiTurnStart = null; }

        if (s.pending) {
          g.autoChoose();
          const w = pace ? pace.paceMs('aiPending') : 350;
          busyMs += w;
          if (s.active === 1) curAiMs += w;
          continue;
        }
        if (s.phase === 'begin') {
          g.finishStartTurn(s.active);
          const w = pace ? pace.paceMs('begin') : 180;
          busyMs += w;
          if (s.active === 1) curAiMs += w;
          continue;
        }
        if (s.phase === 'end') {
          if (s.endStep) g.advanceEndStep(); else g.cleanup(s.active);
          const w = pace ? pace.paceMs('end') : 180;
          busyMs += w;
          if (s.active === 1) curAiMs += w;
          continue;
        }
        if (s.phase === 'discard') {
          const h = g.P(s.active).hand;
          if (h.length) g.discard(s.active, h[h.length - 1].uid);
          else g.cleanup(s.active);
          const w = pace ? pace.paceMs('discard') : 220;
          busyMs += w;
          if (s.active === 1) curAiMs += w;
          continue;
        }
        if (s.phase === 'combat') {
          if (s.step === 'attack') {
            g.declareAttackers(s.active, MR.AI.chooseAttack(g, s.active));
            const w = pace ? pace.paceMs('aiAttack') : 500;
            busyMs += w;
            if (s.active === 1) curAiMs += w;
            continue;
          }
          if (s.step === 'block') {
            const def = 1 - s.active;
            g.declareBlockers(def, MR.AI.chooseBlocks(g, def));
            const w = pace ? pace.paceMs('aiBlocks') : 500;
            busyMs += w;
            if (s.active === 1) curAiMs += w;
            continue;
          }
          if (s.step === 'tricks') {
            const t = MR.AI.trick(g, 1);
            if (t) {
              g.play(1, t.uid, t.targets);
              const w = pace ? pace.paceMs('trick') : 550;
              busyMs += w;
              if (s.active === 1) curAiMs += w;
            } else {
              g.combatDamage();
              const w = pace ? pace.paceMs('damage') : 380;
              busyMs += w;
              if (s.active === 1) curAiMs += w;
            }
            continue;
          }
          if (s.step === 'second') {
            g.combatDamage();
            const w = pace ? pace.paceMs('secondStrike') : 320;
            busyMs += w;
            if (s.active === 1) curAiMs += w;
            continue;
          }
        }
        // Main1 / Main2
        if (s.active === 0 && typeof g.canPlayRushLand === 'function' && g.canPlayRushLand(0)) {
          g.playRushLand(0);
          busyMs += pace ? pace.paceMs('aiPlay', { trivial: true }) : 520;
          continue;
        }
        const a = MR.AI.next(g, s.active);
        if (!a) {
          g.endTurn(s.active);
          const w = pace ? pace.paceMs('aiEnd', { trivial: true }) : 320;
          busyMs += w;
          if (s.active === 1) curAiMs += w;
        } else {
          const trivial = a.type === 'land' || a.type === 'mana' || (a.type === 'play' && MR.CARDS[a.id]?.type === 'land');
          MR.AI.apply(g, s.active, a);
          const w = pace ? pace.paceMs(a.type === 'play' ? 'aiPlay' : 'aiOther', { trivial }) : (a.type === 'play' ? 520 : 420);
          busyMs += w;
          if (s.active === 1) curAiMs += w;
        }
        g.takeFx();
      }
      if (aiTurnStart !== null) aiTurnDurations.push(curAiMs);
      winner = g.s.winner;
    } catch (e) {
      errors.push(String(e && e.message || e));
    } finally {
      console.error = origConsoleErr;
      if (typeof window !== 'undefined' && window.removeEventListener) {
        window.removeEventListener('error', onErr);
        window.removeEventListener('unhandledrejection', onErr);
      }
    }

    const fxLeft = (typeof document !== 'undefined' && document.getElementById('fx'))
      ? document.getElementById('fx').children.length
      : 0;
    const elapsedMs = Math.max(1, Date.now() - t0);
    // Estimar duración interactiva simulada (decisiones activas ~450ms por turno propio + esperas medidas)
    const activePlayerMs = Math.max(1, turns * 1800);
    const simulatedTotalMs = busyMs + activePlayerMs;
    const busyPct = Math.round((busyMs / simulatedTotalMs) * 100);
    const aiAvgMs = aiTurnDurations.length ? Math.round(aiTurnDurations.reduce((a, b) => a + b, 0) / aiTurnDurations.length) : 0;
    const aiMaxMs = aiTurnDurations.length ? Math.max(...aiTurnDurations) : 0;

    return {
      starterId,
      winner,
      turns,
      elapsedMs,
      busyMs,
      busyPct,
      aiAvgMs,
      aiMaxMs,
      fxLeft,
      stalled,
      errors
    };
  }

  async function batch(ids, opts) {
    const list = Array.isArray(ids) && ids.length ? ids : Object.keys(MR.STARTERS || {});
    const results = [];
    for (let i = 0; i < list.length; i++) {
      results.push(await drive(list[i], Object.assign({}, opts, { seed: (opts && opts.seed || 20263) + i })));
    }
    const report = {
      total: results.length,
      errors: results.reduce((n, r) => n + r.errors.length, 0),
      stalled: results.filter(r => r.stalled).length,
      fxLeftMax: Math.max(0, ...results.map(r => r.fxLeft)),
      avgBusyPct: results.length ? Math.round(results.reduce((a, r) => a + r.busyPct, 0) / results.length) : 0,
      avgAiTurnMs: results.length ? Math.round(results.reduce((a, r) => a + r.aiAvgMs, 0) / results.length) : 0,
      maxAiTurnMs: Math.max(0, ...results.map(r => r.aiMaxMs)),
      results
    };
    MR.dev.report = report;
    return report;
  }

  /* driveUI: juega un Duelo libre COMPLETO por la interfaz real (UI.actions.begin → UI.duelAct → pump), con
   * todas las animaciones, y mide tiempos reales. drive()/batch() de arriba solo recorren el motor y suman los
   * tiempos nominales de la tabla de ritmo: sirven para detectar errores o atascos rápido (también en Node),
   * pero NO miden el ritmo real. Para métricas de ritmo usa driveUI/batchUI en el navegador. */
  async function driveUI(starterId, opts) {
    const UI = MR.UI, AI = MR.AI;
    if (!UI || !UI.actions || !UI.actions.begin || !UI.duelAct) throw new Error('driveUI necesita la interfaz cargada (navegador)');
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const errors = [];
    const onErr = e => errors.push(String(e && (e.message || (e.reason && e.reason.message) || e.reason) || e));
    window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onErr);
    const go = UI.go; UI.go = () => {}; UI.actions.begin(starterId, 1); UI.go = go; UI.go();
    let D = UI.duelState(), g = D.g, idle = 0, last = '', tk = null, t0 = performance.now(), b0 = null, busy = 0;
    const start = performance.now(), turns = [], maxIdle = ((opts && opts.stallMs) || 10000) / 40;
    let stalled = null;
    try {
      while (g.s.winner === null) {
        await sleep(40); D = UI.duelState(); if (D.g !== g) break;
        const now = performance.now();
        if (D.busy && b0 === null) b0 = now; if (!D.busy && b0 !== null) { busy += now - b0; b0 = null; }
        const key = g.s.turn + '|' + g.s.active; if (key !== tk) { if (tk) turns.push({ a: +tk.split('|')[1], ms: now - t0 }); tk = key; t0 = now; }
        const s = g.s, sig = stateSig(g) + '|' + D.busy;
        if (sig === last) { if (++idle > maxIdle) { stalled = sig; break; } } else { idle = 0; last = sig; }
        if (D.busy) continue;
        if (s.phase === 'mulligan') { document.querySelector('[data-a="keep"]')?.click(); continue; }
        if (D.tg) { UI.actions.cancelTarget(); continue; }
        if (s.pending && s.pending.pl === 0) { UI.closeModal(); UI.onModalClose = null; await UI.duelAct(() => g.autoChoose()); continue; }
        if (!document.querySelector('#overlay').hidden) { UI.closeModal(); continue; }
        if (s.active === 0 && (s.phase === 'main1' || s.phase === 'main2')) {
          if (g.canPlayRushLand && g.canPlayRushLand(0)) { await UI.duelAct(() => g.playRushLand(0)); continue; }
          let a = null; try { a = AI.next(g, 0); } catch (e) { errors.push('AI ' + e.message); }
          if (a) { await UI.duelAct(() => AI.apply(g, 0, a)); continue; }
          if (s.phase === 'main1' && g.attackersAvail(0).length) { await UI.duelAct(() => g.beginCombat(0)); continue; }
          await UI.duelAct(() => g.endTurn(0)); continue;
        }
        if (s.active === 0 && s.phase === 'combat' && s.step === 'attack') { const at = AI.chooseAttack(g, 0); await UI.duelAct(() => g.declareAttackers(0, at)); continue; }
        if (s.active === 1 && s.phase === 'combat' && s.step === 'block') { g.s.blockPriorityPassed = true; const b = AI.chooseBlocks(g, 0); await UI.duelAct(() => g.declareBlockers(0, b)); continue; }
        if (D.mode === 'tricks') { UI.actions.step('main2'); continue; }
        if (s.phase === 'discard' && s.active === 0) { const h = g.P(0).hand; await UI.duelAct(() => g.discard(0, h[h.length - 1].uid)); continue; }
      }
    } finally { window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onErr); }
    if (D.lastSyncErr) errors.push('sync: ' + D.lastSyncErr);
    const ai = turns.filter(t => t.a === 1).map(t => t.ms), total = performance.now() - start;
    await sleep(1500);   // deja terminar las animaciones antes de contar nodos en #fx
    return {
      starterId, winner: g.s.winner, turns: g.s.turn, totalMs: Math.round(total), busyPct: Math.round(busy / total * 100),
      aiAvgMs: ai.length ? Math.round(ai.reduce((x, y) => x + y, 0) / ai.length) : 0, aiMaxMs: Math.round(Math.max(0, ...ai)),
      fxLeft: document.querySelectorAll('#fx > *').length, stalled, errors
    };
  }
  async function batchUI(ids, opts) {
    const list = Array.isArray(ids) && ids.length ? ids : Object.keys(MR.STARTERS || {});
    const results = [];
    for (const id of list) { results.push(await driveUI(id, opts)); MR.UI.closeModal && MR.UI.closeModal(); }
    const avg = k => results.length ? Math.round(results.reduce((a, r) => a + r[k], 0) / results.length) : 0;
    const report = { total: results.length, errors: results.reduce((n, r) => n + r.errors.length, 0), stalled: results.filter(r => r.stalled).length,
      fxLeftMax: Math.max(0, ...results.map(r => r.fxLeft)), avgBusyPct: avg('busyPct'), avgAiTurnMs: avg('aiAvgMs'), maxAiTurnMs: Math.max(0, ...results.map(r => r.aiMaxMs)), results };
    MR.dev.reportUI = report;
    return report;
  }

  MR.dev = { drive, batch, driveUI, batchUI, report: null, reportUI: null };
})(window.MR = window.MR || {});
