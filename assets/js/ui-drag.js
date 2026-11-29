/* Mana Rogue · Entrega 2 (2.4): Flecha curva SVG de objetivos y arrastrar para jugar, atacar y bloquear (ui-drag.js)
 * 100% offline. Pointer Events con umbral de 10 px; el flujo por toques queda idéntico.
 * Revisión: las filas de criaturas son #crea0/#crea1; el arrastre horizontal de la mano es la vista rápida
 * (ui-present), no un intento de jugar; tras un arrastre se ignora el «click» sintético que lo sigue; y en el
 * modo objetivo (D.tg) hay flecha desde la carta y los permanentes no válidos se atenúan. */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || {};
  const THRESHOLD_PX = 10;
  const ROWS = '#crea0 [data-k^="c"], #crea1 [data-k^="c"], #supports0 [data-k^="c"], #supports1 [data-k^="c"], #lands0 [data-k^="c"], #lands1 [data-k^="c"]';

  /* Función pura comprobable en tests: traduce un gesto de arrastre al mismo llamado de acción que el toque */
  function classifyDrag(start, drop, g, D) {
    if (!start || !drop || !g) return null;
    const dx = drop.x - start.x, dy = drop.y - start.y;
    if (Math.hypot(dx, dy) < THRESHOLD_PX) return null;

    // 1. Carta de la mano arrastrada hacia arriba => jugar
    if (start.zone === 'hand' && dy <= -36 && Math.abs(dy) > Math.abs(dx)) {
      return { action: 'hand', uid: start.uid };
    }
    // 2. Criatura propia arrastrada al avatar rival => declarar atacante
    if (start.zone === 'perm' && start.pl === 0 && drop.overAvatar === 1) {
      const s = g.s;
      if (s.active === 0 && (s.phase === 'main1' || (s.phase === 'combat' && s.step === 'attack'))) {
        return { action: 'attack', uid: start.uid };
      }
    }
    // 3. Bloqueadora propia arrastrada sobre un atacante => asignar bloqueo
    if (start.zone === 'perm' && start.pl === 0 && drop.overPermUid != null && drop.overPermPl === 1) {
      const s = g.s;
      if (s.phase === 'combat' && s.step === 'block' && s.active === 1) {
        return { action: 'block', blockerUid: start.uid, attackerUid: drop.overPermUid };
      }
    }
    // 4. Modo objetivo activo (D.tg) => elegir objetivo
    if (D && D.tg) {
      if (drop.overPermUid != null) return { action: 'targetPerm', uid: drop.overPermUid };
      if (drop.overAvatar != null) return { action: 'targetAvatar', pl: drop.overAvatar };
      return { action: 'cancelTarget' };
    }
    return null;
  }

  function executeDragIntent(intent, actions) {
    if (!intent || !actions) return false;
    if (intent.action === 'hand' && actions.hand) { actions.hand(intent.uid); return true; }
    if (intent.action === 'attack' && actions.perm) { actions.perm(intent.uid); return true; }
    if (intent.action === 'block' && actions.perm) {
      actions.perm(intent.blockerUid);
      actions.perm(intent.attackerUid);
      return true;
    }
    if (intent.action === 'targetPerm' && actions.perm) { actions.perm(intent.uid); return true; }
    if (intent.action === 'targetAvatar' && actions.avatar) { actions.avatar(intent.pl); return true; }
    if (intent.action === 'cancelTarget' && actions.cancelTarget) { actions.cancelTarget(); return true; }
    return false;
  }

  function updateArrow(duel, x1, y1, x2, y2) {
    let svg = duel.querySelector('#drag-arrow-svg');
    if (!svg && typeof document.createElementNS === 'function') {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.id = 'drag-arrow-svg';
      svg.innerHTML = '<defs><marker id="e2-ah" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#ffd35a"/></marker></defs><path id="e2-arrow-path" fill="none" stroke="#ffd35a" stroke-width="3" stroke-linecap="round" marker-end="url(#e2-ah)"/>';
      duel.appendChild(svg);
    }
    if (!svg) return;
    const dr = duel.getBoundingClientRect();
    const sx = x1 - dr.left, sy = y1 - dr.top, ex = x2 - dr.left, ey = y2 - dr.top;
    const cx = (sx + ex) / 2, cy = Math.min(sy, ey) - Math.max(40, Math.abs(ex - sx) * 0.25);
    const path = svg.querySelector('#e2-arrow-path');
    if (path) path.setAttribute('d', `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`);
  }

  function clearArrow(duel) {
    if (!duel) return;
    const svg = duel.querySelector('#drag-arrow-svg');
    if (svg) svg.remove();
  }

  /* Modo objetivo: atenúa lo que no es válido y marca como objetivo también tierras y encantamientos. */
  function sync(g, D) {
    const duel = document.getElementById('duel');
    if (!duel) return;
    const tg = D && D.tg;
    if (tg) duel.classList.add('targeting-e2'); else duel.classList.remove('targeting-e2');
    for (const n of duel.querySelectorAll('#supports0 [data-k], #supports1 [data-k], #lands0 [data-k], #lands1 [data-k]')) {
      const uid = Number(String(n.dataset.k || '').slice(1));
      if (tg && tg.legal.includes(uid)) n.classList.add('target'); else n.classList.remove('target');
    }
    if (!tg) clearArrow(duel);
  }

  function nodeCenter(n) {
    const r = n.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function mount(D) {
    const duel = document.getElementById('duel');
    if (!duel || duel._e2DragMounted) return;
    duel._e2DragMounted = true;

    let drag = null;
    let swallowClickUntil = 0;

    // Un arrastre que termina sobre la carta de origen genera además un «click»: se ignora para no repetir la acción.
    // Se escucha en window (fase de captura) para ir antes que el gestor de toques de ui-core (document).
    window.addEventListener('click', e => {
      if (Date.now() < swallowClickUntil) { swallowClickUntil = 0; e.stopPropagation(); e.preventDefault(); }
    }, true);

    duel.addEventListener('pointerdown', e => {
      if (!D || !D.g || D.busy) return;
      const card = e.target && e.target.closest ? e.target.closest('[data-k^="c"]') : null;
      if (!card) return;
      const uid = Number(String(card.dataset.k || '').slice(1));
      if (!Number.isFinite(uid)) return;
      const inHand = !!card.closest('#hand');
      const perm = !inHand ? D.g.find(uid) : null;
      drag = { uid, node: card, zone: inHand ? 'hand' : 'perm', pl: inHand ? 0 : (perm ? perm.pl : -1), x: e.clientX, y: e.clientY, active: false };
    }, { passive: true });

    duel.addEventListener('pointermove', e => {
      if (!D || !D.g) return;
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.active && Math.hypot(dx, dy) >= THRESHOLD_PX) {
          // En la mano, deslizar en horizontal es la vista rápida: solo cuenta el arrastre hacia arriba.
          if (drag.zone === 'hand' && !(dy < 0 && Math.abs(dy) > Math.abs(dx))) { drag = null; return; }
          drag.active = true;
        }
        if (drag.active) updateArrow(duel, drag.x, drag.y, e.clientX, e.clientY);
        return;
      }
      // Modo objetivo por toques: flecha desde la carta elegida hasta el puntero.
      if (D.tg) {
        const src = duel.querySelector(`#hand [data-k="c${D.tg.uid}"]`);
        if (src) { const c = nodeCenter(src); updateArrow(duel, c.x, c.y, e.clientX, e.clientY); }
      }
    }, { passive: true });

    const finishDrag = e => {
      if (!drag) return;
      const cur = drag;
      drag = null;
      if (!D.tg) clearArrow(duel);
      if (!cur.active || !D || !D.g) return;

      const under = document.elementFromPoint ? document.elementFromPoint(e.clientX, e.clientY) : null;
      const avNode = under && under.closest ? under.closest('#life0, #life1, #av0, #av1, [data-a^="avatar:"]') : null;
      const permNode = under && under.closest ? under.closest(ROWS) : null;
      let overAvatar = null;
      if (avNode) overAvatar = (avNode.id === 'life1' || avNode.id === 'av1' || avNode.dataset.a === 'avatar:1') ? 1 : 0;
      let overPermUid = null, overPermPl = null;
      if (permNode) {
        overPermUid = Number(String(permNode.dataset.k).slice(1));
        const pObj = D.g.find(overPermUid);
        if (pObj) overPermPl = pObj.pl;
      }

      const intent = classifyDrag(cur, { x: e.clientX, y: e.clientY, overAvatar, overPermUid, overPermPl }, D.g, D);
      if (intent) swallowClickUntil = Date.now() + 450;
      executeDragIntent(intent, UI.actions);
    };

    duel.addEventListener('pointerup', finishDrag, { passive: true });
    duel.addEventListener('pointercancel', () => { drag = null; if (!D.tg) clearArrow(duel); }, { passive: true });
  }

  UI.drag = {
    THRESHOLD_PX,
    classifyDrag,
    executeDragIntent,
    sync,
    mount
  };
})(window.MR = window.MR || {});
