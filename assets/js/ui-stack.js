/* Mana Rogue · Entrega 2 (2.1 y 2.2): Ventana de respuesta de la pila e información pública del rival (ui-stack.js)
 * 100% offline. Nunca lee ni filtra información oculta de la mano del rival. */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function ensureEl(duel, id, cls) {
    let el = duel.querySelector('#' + id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      if (cls) el.className = cls;
      duel.appendChild(el);
    }
    return el;
  }

  /* 2.2 Información pública del rival (solo tierras sin girar en campo + cantidad de cartas en mano) */
  function getPublicFoeInfo(g) {
    if (!g || !g.P) return { openLands: 0, colors: [], canRespond: false };
    const foe = g.P(1);
    const C = MR.CARDS || {};
    const open = (foe.field || []).filter(c => !c.tapped && C[c.id] && C[c.id].type === 'land');
    const colorSet = new Set();
    for (const land of open) {
      const d = C[land.id];
      const produces = d.produces || d.el || '';
      if (Array.isArray(produces)) {
        for (const col of produces) if (col) colorSet.add(String(col)[0]);
      } else if (typeof produces === 'string' && produces) {
        for (const ch of produces) if (/[WUBRGCSMN FV]/i.test(ch) && ch !== ' ') colorSet.add(ch);
      }
    }
    const handCount = Array.isArray(foe.hand) ? foe.hand.length : 0;
    return {
      openLands: open.length,
      colors: [...colorSet],
      canRespond: open.length > 0 && handCount > 0
    };
  }

  function syncFoePublic(g) {
    const duel = document.getElementById('duel');
    if (!duel || !g) return null;
    const info = getPublicFoeInfo(g);
    const box = ensureEl(duel, 'foe-open-mana');
    if (info.openLands === 0) {
      box.hidden = true;
      box.innerHTML = '';
    } else {
      box.hidden = false;
      const pips = info.colors.map(col => (typeof UI.pip === 'function' ? UI.pip(col) : `<span>${esc(col)}</span>`)).join('');
      box.innerHTML = `<span>⛰ ${info.openLands}</span>${pips}${info.canRespond ? '<span class="foe-can-respond">puede responder</span>' : ''}`;
    }

    // Intención breve antes de atacar, junto al bocadillo «pensando» del HUD (#av1.hud-thinking).
    // El rival está en el paso de ataque mientras pump() espera PACE.aiAttack antes de declarar.
    const s = g.s;
    const intent = ensureEl(duel, 'foe-intent-e2');
    const attacking = s.winner === null && s.active === 1 && s.phase === 'combat' && s.step === 'attack';
    intent.textContent = attacking ? '⚔ Prepara un ataque' : '';
    if (attacking) intent.classList.add('on'); else intent.classList.remove('on');
    return info;
  }

  /* 2.1 Carril de la pila (#stack-rail) sustituyendo a #stack-pill-063 */
  function syncRail(g) {
    const duel = document.getElementById('duel');
    if (!duel || !g) return;
    const oldPill = document.getElementById('stack-pill-063');
    if (oldPill) oldPill.hidden = true;

    const rail = ensureEl(duel, 'stack-rail');
    const stack = (g.s && Array.isArray(g.s.stack)) ? g.s.stack : [];
    if (!stack.length) {
      rail.innerHTML = '';
      return;
    }
    const C = MR.CARDS || {};
    rail.innerHTML = stack.slice().reverse().map((item, idx) => {
      const id = item.id || (item.card && item.card.id) || '';
      const name = item.name || (C[id] && C[id].name) || 'Efecto';
      const mine = item.pl === 0;
      const uid = item.uid != null ? item.uid : idx;
      return `<button type="button" class="stack-item-e2 ${mine ? 'mine' : 'foe'}" data-stack-idx="${idx}" data-stack-uid="${uid}" data-card-id="${esc(id)}">${mine ? '✦' : '⚡'} ${esc(name)}</button>`;
    }).join('');

    for (const btn of rail.querySelectorAll('.stack-item-e2')) {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.cardId;
        const uid = btn.dataset.stackUid ? Number(btn.dataset.stackUid) : null;
        if (cid && typeof UI.detail === 'function') UI.detail(cid, null, g, uid);
      });
    }
  }

  function clearResponseBar() {
    const duel = document.getElementById('duel');
    if (!duel) return;
    const bar = duel.querySelector('#stack-response-bar');
    if (bar) bar.remove();
    for (const n of duel.querySelectorAll('.stack-resp-highlight')) {
      n.classList.remove('stack-resp-highlight');
      delete n.dataset.stackChoiceIdx;
    }
  }

  /* 2.1 Ventana de respuesta inline para col_counter_response (sin modal genérico) */
  function handleResponse(g, D, actFn) {
    const q = g && g.s && g.s.pending;
    if (!q || q.pl !== 0 || !q.action || q.action.kind !== 'col_counter_response') {
      clearResponseBar();
      return false;
    }
    const duel = document.getElementById('duel');
    if (!duel) return false;
    clearResponseBar();

    const bar = ensureEl(duel, 'stack-response-bar');
    const choices = Array.isArray(q.choices) ? q.choices : [];
    const title = q.title || 'Responder a la pila';

    const chooseIdx = (idx) => {
      clearResponseBar();
      if (typeof actFn === 'function') actFn(() => g.choose(idx));
      else g.choose(idx);
    };

    const buttons = [];
    choices.forEach((ch, idx) => {
      if (ch.disabled) return;
      const val = ch.value;
      if (val && typeof val === 'object' && val.uid != null) {
        const node = duel.querySelector(`[data-k="c${val.uid}"]`);
        if (node) {
          node.classList.add('stack-resp-highlight');
          node.dataset.stackChoiceIdx = String(idx);
        }
        buttons.push(`<button type="button" class="btn gold" data-resp-idx="${idx}" data-resp-kind="${esc(val.kind || 'spell')}">${esc(ch.label || 'Responder')}</button>`);
      } else {
        buttons.push(`<button type="button" class="btn" data-resp-idx="${idx}" data-resp-kind="pass">${esc(ch.label || 'Dejar resolver')}</button>`);
      }
    });

    bar.innerHTML = `<span class="stack-resp-title">⚡ ${esc(title)}</span>${buttons.join('')}`;
    for (const btn of bar.querySelectorAll('[data-resp-idx]')) {
      btn.addEventListener('click', () => chooseIdx(Number(btn.dataset.respIdx)));
    }
    return true;
  }

  function onEvent(e) {
    const duel = document.getElementById('duel');
    if (!duel || !e) return;
    if (e.t === 'counter') {
      const top = duel.querySelector('#stack-rail .stack-item-e2');
      if (top) top.classList.add('countered');
    }
  }

  function sync(g, D, actFn) {
    if (!g) return;
    syncRail(g);
    syncFoePublic(g);
    if (!g.s.pending || !g.s.pending.action || g.s.pending.action.kind !== 'col_counter_response') {
      clearResponseBar();
    } else if (g.s.pending.pl === 0) {
      handleResponse(g, D, actFn);
    }
  }

  UI.stack = {
    sync,
    handleResponse,
    clearResponseBar,
    getPublicFoeInfo,
    onEvent
  };
})(window.MR = window.MR || {});
