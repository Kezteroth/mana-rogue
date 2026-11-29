/* Mana Rogue · Entrega 4 (4.1–4.5): Expedición viva (ui-expedition-fx.js)
 * Viaje por mapa SVG, pantalla VS saltable, transiciones <=250ms, recompensas con giro/halos y barra viva.
 * 100% offline. Nunca muta App.run. */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function waitSkippable(ms, nodes) {
    if (UI.present && typeof UI.present.wait === 'function') return UI.present.wait(ms, { nodes });
    const f = typeof UI.tf === 'function' ? UI.tf() : 1;
    return new Promise(r => setTimeout(r, Math.max(0, Math.round(ms * f))));
  }

  /* 4.1 Viaje por el mapa (350-500 ms, saltable con un toque, nunca muta run).
   * Las aristas llevan data-from/data-to (mapScreen). El SVG usa viewBox 0..100 con preserveAspectRatio="none",
   * así que cada punto de la curva equivale a un porcentaje del ancho y del alto de .map. */
  async function travelMap(run, targetNodeId, onArrive) {
    const done = () => { if (typeof onArrive === 'function') onArrive(); };
    if (typeof document === 'undefined' || UI.fast || !run) return done();
    const map = document.querySelector('#app .map');
    if (!map) return done();
    const target = map.querySelector(`.node[data-a="node:${targetNodeId}"]`);
    if (target) target.classList.add('map-target-e4');
    const edge = run.pos != null ? map.querySelector(`svg path[data-from="${run.pos}"][data-to="${targetNodeId}"]`) : null;
    if (!edge || typeof edge.getPointAtLength !== 'function') {
      await waitSkippable(220, [document.getElementById('app')]);
      return done();
    }
    edge.classList.add('map-path-lit');
    const len = edge.getTotalLength(), mr = map.getBoundingClientRect();
    const traveler = document.createElement('div');
    traveler.className = 'map-traveler-e4';
    const pin = UI.art && UI.art('map.player');
    traveler.innerHTML = pin ? `<img src="${pin}" alt="">` : '●';
    map.appendChild(traveler);
    const frames = [];
    for (let i = 0; i <= 10; i++) {
      const pt = edge.getPointAtLength((len * i) / 10);
      frames.push({ transform: `translate(${(pt.x / 100) * mr.width}px, ${(pt.y / 100) * mr.height}px) translate(-50%, -70%)` });
    }
    const dur = Math.round(440 * (typeof UI.tf === 'function' ? UI.tf() : 1));
    let anim = null;
    try { anim = traveler.animate(frames, { duration: Math.max(40, dur), easing: 'ease-in-out', fill: 'forwards' }); } catch (e) { /* sin WAAPI */ }
    await waitSkippable(460, [document.getElementById('app')]);
    try { if (anim) anim.finish(); } catch (e) { /* ya terminada */ }
    traveler.remove();
    done();
  }

  /* 4.2 Pantalla VS (<= 900 ms, saltable con un toque, nunca muta run) */
  async function showVs(run, node, foeInfo, onDone) {
    const app = typeof document !== 'undefined' ? document.getElementById('app') : null;
    if (!app || UI.fast || !foeInfo) {
      if (typeof onDone === 'function') onDone();
      return false;
    }
    const old = app.querySelector('#vs-screen-e4');
    if (old) old.remove();

    // El personaje de la expedición está en run.starter (con su perfil, si lo tiene).
    const hero = (MR.activeStarter && MR.activeStarter(run)) || (MR.STARTERS && run && MR.STARTERS[run.starter]) || { name: 'Jugador' };
    const relicsN = Array.isArray(foeInfo.relics) ? foeInfo.relics.length : 0;
    const deckN = Array.isArray(foeInfo.deck) ? foeInfo.deck.length : (foeInfo.deckSize || 0);
    const tier = foeInfo.tier != null ? foeInfo.tier + 1 : 1;
    const face = (o, cls) => o && o.img ? `<img class="vs-face ${cls}" src="${esc(o.img)}" alt="" draggable="false">` : `<span class="vs-face ${cls}">${esc((o && (o.g || o.glyph)) || '👤')}</span>`;

    const el = document.createElement('div');
    el.id = 'vs-screen-e4';
    el.innerHTML =
      `<div class="vs-row">` +
        `<div class="vs-side you">${face(hero, 'you')}<b>${esc(hero.name)}</b><span class="vs-meta">Mazo ${run && MR.Run ? MR.Run.deckCount(run) : '—'} · ♥ ${run ? run.hearts : '—'}</span></div>` +
        `<div class="vs-badge">VS</div>` +
        `<div class="vs-side foe">${face(foeInfo, 'foe')}<b>${esc(foeInfo.name || 'Rival')}</b>` +
        `<span class="vs-meta">Nv.${tier} · ${foeInfo.life || 20} vidas · Mazo ${deckN}${relicsN ? ` · ✦ ${relicsN} rel.` : ''}</span></div>` +
      `</div>` +
      `<small class="vs-meta">Toca para continuar</small>`;
    app.appendChild(el);

    await waitSkippable(820, [el]);
    if (el.parentNode) el.remove();
    if (typeof onDone === 'function') onDone();
    return true;
  }

  /* 4.3 Transición suave entre pantallas (<= 250 ms) */
  function transitionScreen(appEl) {
    if (!appEl || !appEl.firstElementChild || UI.fast) return;
    appEl.firstElementChild.classList.add('scr-fade-e4');
  }

  /* 4.4 Recompensas: las cartas se giran una a una con halo por rareza. Solo la primera vez que se muestra
   * cada botín (key = objeto de la oferta): al elegir una carta la pantalla se redibuja y no debe repetirse.
   * La ruleta ya tiene su propio destello (fx.prize_flash / fx.coins_burst en ui-run.js). */
  const animatedOffers = new WeakSet();
  function animateRewards(root, key) {
    if (!root || UI.fast) return 0;
    if (key && typeof key === 'object') { if (animatedOffers.has(key)) return 0; animatedOffers.add(key); }
    const cards = root.querySelectorAll ? [...root.querySelectorAll('.card')] : [];
    cards.forEach((c, idx) => {
      c.classList.add('reward-flip-e4');
      c.style.animationDelay = (idx * 85) + 'ms';
      const cid = c.dataset && (c.dataset.card || c.dataset.id);
      const d = cid && MR.CARDS && MR.CARDS[cid];
      if (d && (d.mythic || d.r >= 4)) c.classList.add('reward-halo-mythic');
      else if (d && d.r === 3) c.classList.add('reward-halo-rare');
    });
    return cards.length;
  }

  /* 4.5 Barra de expedición viva (compara con último snapshot sin mutar run) */
  let lastBar = null;
  function syncRunBar(run) {
    if (!run || typeof document === 'undefined') return null;
    const snap = {
      gold: Number(run.gold || 0),
      hearts: Number(run.hearts || 0),
      deck: MR.Run && typeof MR.Run.deckCount === 'function' ? MR.Run.deckCount(run) : 0,
      relics: Array.isArray(run.relics) ? run.relics.length : 0
    };
    const prev = lastBar;
    lastBar = snap;
    if (!prev) return { changed: false, heartLost: false };

    const bar = document.querySelector('.runbar');
    const heartLost = snap.hearts < prev.hearts;
    if (bar && !UI.fast) {
      if (snap.gold !== prev.gold) {
        const gEl = bar.querySelector('.gold');
        if (gEl) gEl.classList.add('rb-pulse-e4');
      }
      if (heartLost) {
        const hEl = bar.querySelector('.hearts');
        if (hEl) hEl.classList.add('rb-heart-lost-e4');
      }
      if (snap.deck !== prev.deck) {
        const dEl = bar.querySelector('.deckbtn');
        if (dEl) dEl.classList.add('rb-pulse-e4');
      }
      if (snap.relics !== prev.relics) {
        const rEl = bar.querySelector('.run-relic-button');
        if (rEl) rEl.classList.add('rb-pulse-e4');
      }
    }
    return {
      changed: snap.gold !== prev.gold || snap.hearts !== prev.hearts || snap.deck !== prev.deck || snap.relics !== prev.relics,
      heartLost
    };
  }

  function resetRunBarSnapshot() { lastBar = null; }

  UI.expFx = {
    travelMap,
    showVs,
    transitionScreen,
    animateRewards,
    syncRunBar,
    resetRunBarSnapshot
  };
})(window.MR = window.MR || {});
