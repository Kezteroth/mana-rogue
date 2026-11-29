/* Mana Rogue · Entrega 1: Motor de presentación, ritmo, cola de toques, motivo, confirmaciones y mano (ui-present.js)
 * 100% offline. No muta nunca el estado del motor (g.s). */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || {};

  // v2: el ritmo por defecto pasa a Normal (pausado, para apreciar las animaciones). Clave nueva para que el
  // valor Ágil que pudiera haber guardado antes no se mantenga sin que el jugador lo elija de nuevo.
  const PACE_KEY = 'mana-rogue-pace-v2';
  const SORT_KEY = 'mana-rogue-hand-sort';
  const CONFIRM_PREFIX = 'mana-rogue-confirm-';

  const PACE_MODES = [
    { id: 'normal', label: 'Normal', factor: 1.0 },
    { id: 'slow', label: 'Pausado', factor: 1.35 },
    { id: 'agile', label: 'Ágil', factor: 0.8 }
  ];

  /* 1.4 Tabla nombrada de tiempos base (ms) en perfil Ágil */
  const PACE = {
    begin: 120,
    end: 120,
    discard: 150,
    aiAttack: 260,
    aiBlocks: 260,
    blockWindow: 180,
    noBlockers: 260,
    trick: 280,
    damage: 220,
    secondStrike: 190,
    aiPlay: 280,
    aiTrivial: 140,
    aiOther: 210,
    aiEnd: 140,
    autoPass: 240,
    aiPending: 190,
    showEnd: 460
  };

  function readLS(key, def) {
    try { const v = localStorage.getItem(key); return v === null ? def : v; } catch (e) { return def; }
  }
  function writeLS(key, val) {
    try { localStorage.setItem(key, String(val)); } catch (e) { /* sin storage */ }
  }

  try { localStorage.removeItem(PACE_KEY); } catch (e) { /* sin storage */ }
  let paceId = 'normal';

  let sortMode = readLS(SORT_KEY, 'none');
  if (!['none', 'cost', 'type'].includes(sortMode)) sortMode = 'none';

  /* 1.3 Aceleración x3 al mantener pulsado > 250 ms y saltos de espera */
  let ffActive = false;
  let slowActive = false;   // golpe final: ~0,45× (las duraciones se multiplican por 2,2)
  const SLOW_FACTOR = 2.2;
  const activeWaits = new Set();

  // Envolver UI.tf() respetando su contrato (devuelve un factor, no recibe ms)
  const baseTf = typeof UI.tf === 'function' ? UI.tf : () => (UI.fast ? 0.05 : (UI.speed || 1));
  UI.tf = function () {
    let f = baseTf();
    if (slowActive && !UI.fast) f *= SLOW_FACTOR;
    return ffActive ? f / 3 : f;
  };
  function setSlow(on) {
    const reduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
    slowActive = !!on && !reduced;
  }

  function paceObj() {
    return PACE_MODES.find(m => m.id === paceId) || PACE_MODES[0];
  }

  function setPace(id) {
    /* v0.2.70 (D.1): ritmo fijado en Normal calibrado; ignorar overrides antiguos. */
    paceId = 'normal';
    return id === 'normal';
  }

  function cyclePace() {
    paceId = 'normal';
    return paceObj();
  }

  /* Tablas de tiempos (ms) por ritmo. Normal (por defecto) recupera los tiempos originales del juego para que
   * dé tiempo a ver cada jugada; Pausado es aún más lento; Ágil es la opción rápida. */
  const PACE_AGILE = {
    begin: 90, end: 90, discard: 120, aiAttack: 180, aiBlocks: 200, blockWindow: 180, noBlockers: 200, trick: 200,
    damage: 160, secondStrike: 150, aiPlay: 170, aiTrivial: 90, aiOther: 140, aiEnd: 100, autoPass: 240, aiPending: 150, showEnd: 460
  };
  const PACE_NORMAL = {
    begin: 300, end: 280, discard: 340, aiAttack: 780, aiBlocks: 760, blockWindow: 380, noBlockers: 920, trick: 760,
    damage: 720, secondStrike: 560, aiPlay: 820, aiTrivial: 460, aiOther: 660, aiEnd: 480, autoPass: 640, aiPending: 500, showEnd: 920
  };
  const SLOW_K = 1.35;
  function paceTable() { return paceId === 'agile' ? PACE_AGILE : PACE_NORMAL; }

  function paceMs(step, meta) {
    const table = paceTable();
    let base = table[step];
    if (base == null) base = 240;
    if (step === 'aiPlay' && meta && meta.trivial) base = table.aiTrivial;
    if (step === 'aiEnd' && meta && meta.trivial) base = paceId === 'agile' ? 80 : 220;
    return Math.round(base * (paceId === 'slow' ? SLOW_K : 1));
  }

  const k = () => (paceId === 'slow' ? SLOW_K : 1);
  /* Carta grande en el centro (hechizos; las cartas lanzadas por un efecto también). Los permanentes ya no
   * pasan por aquí: vuelan pequeños a su sitio y luego se amplían sobre el campo (fieldZoomMs). */
  let foeTurn = null, foeCasts = 0;
  function showcaseHold(e, opts) {
    const { land, human, free, hold = 1, turn } = opts || {};
    let ms;
    if (paceId === 'agile') {
      if (!human && !free) {
        if (turn !== undefined && turn !== foeTurn) { foeTurn = turn; foeCasts = 0; }
        ms = land ? 140 : (foeCasts++ === 0 ? 240 : 160);
      } else {
        ms = free ? 400 : land ? 160 : 300;
      }
    } else {
      ms = (free ? 1050 : land ? 480 : human ? 920 : 1150) * k();
    }
    return Math.round(ms * Math.max(0.75, hold));
  }
  /* Ampliación breve de un permanente sobre el campo, después de verse su efecto de invocación. */
  function fieldZoomMs(opts) {
    const { land, human } = opts || {};
    const ms = paceId === 'agile' ? (land ? 260 : human ? 420 : 520) : (land ? 620 : human ? 1050 : 1250) * k();
    return Math.round(ms);
  }
  /* Vuelo de la carta hasta el centro, pausa tras un hechizo, cinta de turno y embestida, según el ritmo. */
  function showcaseFlyMs(e, human) { return e && e.free ? 420 : paceId === 'agile' ? (human ? 300 : 220) : Math.round(380 * k()); }
  function afterSpellMs() { return paceId === 'agile' ? 60 : Math.round(220 * k()); }
  function lungeScale() { return paceId === 'agile' ? 0.8 : paceId === 'slow' ? 1.45 : 1.32; }
  function bannerMs(pl, hold) { return Math.round((paceId === 'agile' ? (pl === 0 ? 310 : 170) : (pl === 0 ? 780 : 680) * k()) * (hold || 1)); }

  function setFastForward(on) {
    const want = !!on;
    if (ffActive === want) return;
    ffActive = want;
    const fx = document.getElementById('fx');
    if (fx && typeof fx.getAnimations === 'function') {
      try {
        for (const a of fx.getAnimations({ subtree: true })) {
          a.playbackRate = ffActive ? 3 : 1;
        }
      } catch (e) { /* sin WAAPI */ }
    }
    const badge = document.querySelector('#duel .ff-badge-e1');
    if (badge) badge.classList.toggle('on', ffActive);
  }

  function skip() {
    for (const finish of [...activeWaits]) finish();
    const fx = document.getElementById('fx');
    if (fx && typeof fx.getAnimations === 'function') {
      try {
        for (const a of fx.getAnimations({ subtree: true })) {
          a.finish();
        }
      } catch (e) { /* sin WAAPI */ }
    }
  }

  /* Espera saltable que respeta UI.tf() */
  function wait(ms, opts) {
    const scaled = Math.max(0, Math.round(ms * UI.tf()));
    if (scaled <= 0) return Promise.resolve();
    return new Promise(resolve => {
      let done = false;
      const nodes = (opts && opts.nodes) || [];
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        activeWaits.delete(finish);
        for (const n of nodes) if (n) n.removeEventListener('pointerdown', finish);
        resolve();
      };
      const timer = setTimeout(finish, scaled);
      activeWaits.add(finish);
      for (const n of nodes) {
        if (!n) continue;
        n.classList.add('skippable-063');
        n.addEventListener('pointerdown', finish, { once: true });
      }
    });
  }

  /* 1.5 Cola de toques (máximo 1) durante D.busy */
  let queued = null;
  function enqueue(kind, payload, execFn) {
    if (queued) return false; // guardar solo el primer toque
    queued = { kind, payload, execFn, ts: Date.now() };
    return true;
  }
  function clearQueue() { queued = null; }
  function peekQueue() { return queued; }
  function flushQueue(isLegalFn) {
    if (!queued) return false;
    const item = queued;
    queued = null;
    if (typeof isLegalFn === 'function' && !isLegalFn(item)) {
      if (UI.toast) UI.toast('Acción ya no disponible');
      return false;
    }
    try {
      if (typeof item.execFn === 'function') item.execFn();
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }

  /* 1.6 Burbuja de motivo sobre carta no jugable + sacudida .nope */
  function showReason(node, text) {
    const duel = document.getElementById('duel');
    if (node) {
      node.classList.remove('nope');
      void node.offsetWidth;
      node.classList.add('nope');
      setTimeout(() => node.classList.remove('nope'), 320);
    }
    if (UI.sfx && UI.sfx.play) UI.sfx.play('nope');
    if (!duel || !text) return null;
    const old = duel.querySelector('.card-why-bubble');
    if (old) old.remove();
    const b = document.createElement('div');
    b.className = 'card-why-bubble';
    b.setAttribute('role', 'status');
    b.textContent = text;
    if (node && typeof node.getBoundingClientRect === 'function' && typeof duel.getBoundingClientRect === 'function') {
      const r = node.getBoundingClientRect();
      const dr = duel.getBoundingClientRect();
      const x = Math.max(110, Math.min((dr.width || 375) - 110, (r.left - dr.left) + r.width / 2));
      const y = Math.max(48, (r.top - dr.top) - 8);
      b.style.left = x + 'px';
      b.style.top = y + 'px';
    } else {
      b.style.left = '50%';
      b.style.top = '65%';
    }
    duel.appendChild(b);
    setTimeout(() => { if (b.parentNode) b.remove(); }, Math.round(1650 * Math.max(0.4, UI.tf())));
    return b;
  }

  /* 1.7 Confirmaciones ante errores caros (solo acciones manuales del jugador) */
  function confirmDisabled(key) {
    return readLS(CONFIRM_PREFIX + key, '0') === '1';
  }
  function setConfirmDisabled(key, disabled) {
    writeLS(CONFIRM_PREFIX + key, disabled ? '1' : '0');
  }
  function confirmGuard(key, title, message, onProceed) {
    if (confirmDisabled(key) || typeof UI.modal !== 'function') {
      onProceed();
      return false;
    }
    UI._confirmE1Proceed = () => {
      const chk = document.getElementById('confirm-e1-skip');
      if (chk && chk.checked) setConfirmDisabled(key, true);
      if (typeof UI.closeModal === 'function') UI.closeModal();
      onProceed();
    };
    UI.modal(
      `<div class="eyebrow">Confirmación</div><h2>${title}</h2><p>${message}</p>` +
      `<label class="confirm-e1-opt"><input type="checkbox" id="confirm-e1-skip"> No volver a preguntar</label>` +
      `<div class="menu"><button class="btn gold" data-a="confirmE1Ok">Continuar igualmente</button>` +
      `<button class="btn" data-a="closeModal">Cancelar</button></div>`
    );
    return true;
  }
  UI.actions = UI.actions || {};
  UI.actions.confirmE1Ok = () => { if (typeof UI._confirmE1Proceed === 'function') UI._confirmE1Proceed(); };

  /* 1.8 Ordenar mano (solo visual, no muta g.s) */
  const TYPE_ORDER = { land: 0, creature: 1, instant: 2, sorcery: 3, artifact: 4, enchantment: 5 };
  function sortHand(cards, CARDS) {
    if (!Array.isArray(cards) || sortMode === 'none') return cards;
    const copy = cards.slice();
    // Las cartas guardan el coste como texto ('2G'); el valor de maná se calcula con MR.parseCost.
    const mv = (c) => {
      const d = CARDS && CARDS[c.id];
      if (!d) return 0;
      if (typeof d.mv === 'number') return d.mv;
      try { return MR.parseCost ? (MR.parseCost(d.cost || '').mv || 0) : 0; } catch (e) { return 0; }
    };
    const tp = (c) => {
      const d = CARDS && CARDS[c.id];
      return d && d.type in TYPE_ORDER ? TYPE_ORDER[d.type] : 9;
    };
    if (sortMode === 'cost') copy.sort((a, b) => mv(a) - mv(b) || tp(a) - tp(b));
    else if (sortMode === 'type') copy.sort((a, b) => tp(a) - tp(b) || mv(a) - mv(b));
    return copy;
  }
  function cycleHandSort() {
    const order = ['none', 'cost', 'type'];
    sortMode = order[(order.indexOf(sortMode) + 1) % order.length];
    writeLS(SORT_KEY, sortMode);
    return sortMode;
  }
  function handSortLabel() {
    return sortMode === 'cost' ? 'Orden: Coste' : sortMode === 'type' ? 'Orden: Tipo' : 'Orden: Mano';
  }

  /* Montaje de gestos en #duel (saltar, x3, botón ordenar, vista rápida deslizante y .pressed) */
  let globalBound = false;
  function bindGlobal() {
    if (globalBound || typeof document === 'undefined') return;
    globalBound = true;
    // 1.5 .pressed inmediato en pointerdown
    document.addEventListener('pointerdown', e => {
      const t = e.target && e.target.closest ? e.target.closest('button, .btn, [data-a], .card') : null;
      if (!t) return;
      t.classList.add('pressed');
      const clear = () => {
        t.classList.remove('pressed');
        document.removeEventListener('pointerup', clear);
        document.removeEventListener('pointercancel', clear);
      };
      document.addEventListener('pointerup', clear, { once: true });
      document.addEventListener('pointercancel', clear, { once: true });
    }, { passive: true });
  }

  function mount(D) {
    bindGlobal();
    const duel = document.getElementById('duel');
    if (!duel || duel._e1Mounted) return;
    duel._e1Mounted = true;

    // Indicador x3 dentro de #duel
    const badge = document.createElement('div');
    badge.className = 'ff-badge-e1';
    badge.textContent = '⏩ ×3';
    duel.appendChild(badge);

    // Botón discreto de ordenar mano dentro de #duel
    const sortBtn = document.createElement('button');
    sortBtn.type = 'button';
    sortBtn.className = 'hand-sort-btn';
    sortBtn.dataset.a = 'cycleHandSort';
    sortBtn.textContent = handSortLabel();
    duel.appendChild(sortBtn);

    // 1.3 Tap para saltar / Mantener >250 ms para acelerar x3 durante D.busy
    let holdTimer = null;
    let didHold = false;
    duel.addEventListener('pointerdown', e => {
      if (!D || !D.busy) return;
      const interactive = e.target && e.target.closest ? e.target.closest('button, .btn, .card.playable') : null;
      if (interactive) return;
      didHold = false;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => {
        didHold = true;
        setFastForward(true);
      }, 250);
    }, { passive: true });

    const endGesture = () => {
      clearTimeout(holdTimer);
      holdTimer = null;
      if (ffActive) setFastForward(false);
      else if (D && D.busy && !didHold) skip();
      didHold = false;
    };
    duel.addEventListener('pointerup', endGesture, { passive: true });
    duel.addEventListener('pointercancel', () => {
      clearTimeout(holdTimer);
      holdTimer = null;
      setFastForward(false);
    }, { passive: true });

    // 1.8 Deslizar el dedo por la mano: vista rápida sin modal (umbral horizontal 14px > 12px long-press)
    const hand = document.getElementById('hand');
    if (hand) {
      let startX = 0, startY = 0, scrubbing = false, lastCardId = null, zoomEl = null;
      const clearZoom = () => {
        scrubbing = false;
        lastCardId = null;
        if (zoomEl && zoomEl.parentNode) zoomEl.remove();
        zoomEl = null;
      };
      hand.addEventListener('pointerdown', e => {
        startX = e.clientX; startY = e.clientY; scrubbing = false;
      }, { passive: true });
      hand.addEventListener('pointermove', e => {
        if (!e.buttons) return;
        const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (!scrubbing && dx >= 14 && dx > dy) scrubbing = true;
        if (!scrubbing) return;
        const under = document.elementFromPoint ? document.elementFromPoint(e.clientX, e.clientY) : null;
        const cardNode = under && under.closest ? under.closest('#hand .card') : null;
        const cid = cardNode && cardNode.dataset && (cardNode.dataset.card || cardNode.dataset.id);
        if (!cid || cid === lastCardId) return;
        lastCardId = cid;
        if (!zoomEl) {
          zoomEl = document.createElement('div');
          zoomEl.className = 'hand-zoom-preview';
          duel.appendChild(zoomEl);
        }
        if (typeof UI.cardHTML === 'function') zoomEl.innerHTML = UI.cardHTML(cid, { cls: 'show' });
      }, { passive: true });
      hand.addEventListener('pointerup', clearZoom, { passive: true });
      hand.addEventListener('pointercancel', clearZoom, { passive: true });
    }
  }

  UI.present = {
    PACE,
    PACE_MODES,
    wait,
    skip,
    setFastForward,
    isFastForward: () => ffActive,
    setSlow,
    isSlow: () => slowActive,
    paceMs,
    showcaseHold,
    fieldZoomMs,
    showcaseFlyMs,
    afterSpellMs,
    bannerMs,
    lungeScale,
    getPace: () => paceId,
    setPace,
    cyclePace,
    paceLabel: () => paceObj().label,
    enqueue,
    clearQueue,
    peekQueue,
    flushQueue,
    showReason,
    confirmGuard,
    confirmDisabled,
    setConfirmDisabled,
    sortHand,
    cycleHandSort,
    getHandSort: () => sortMode,
    handSortLabel,
    mount
  };
})(window.MR = window.MR || {});
