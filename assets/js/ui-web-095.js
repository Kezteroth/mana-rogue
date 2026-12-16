/* Mana Rogue v0.2.95 — jugar en el navegador (móvil y escritorio).
 *
 * Navegador del móvil:
 *   - Botón «Pantalla completa» en el menú principal (oculta la barra de direcciones; en el teléfono intenta fijar
 *     la orientación vertical). Solo si el navegador lo permite (en itch.io, con el botón de pantalla completa activo).
 *   - Botón Atrás del navegador: hace lo mismo que el botón Atrás de la app Android (window.MRBack, main.js):
 *     cierra la ventana abierta, abre el menú del duelo o de la expedición… En el menú principal deja salir.
 *   - Copia de seguridad: exportar e importar todas las partidas y ajustes (claves «mana-rogue*» del almacenamiento),
 *     como archivo o como texto para copiar y pegar (sirve también para pasar la partida de un navegador a otro).
 * Escritorio (ratón y pantalla de al menos 1000 × 640):
 *   - Mesa más ancha y cartas más grandes (UI.duelLimits, que usa layout() de ui-duel.js).
 *   - Al dejar el ratón sobre una carta del duelo se ve ampliada a un lado (el clic derecho sigue abriendo el detalle).
 *   - Atajos: Esc = atrás / menú, 1–5 = fases del turno (Inicio, Principal 1, Combate, Principal 2, Fin),
 *     F = pantalla completa.
 * En la app Android (WebView) no cambia nada salvo la copia de seguridad por texto.
 */
(function (MR) {
  'use strict';
  const UI = MR.UI;
  if (!UI || typeof document === 'undefined') return;
  const esc = UI.esc || (s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const $ = s => document.querySelector(s);

  /* ── entorno ─────────────────────────────────────────────────────────────────────────── */
  const inApp = /; wv\)/.test(navigator.userAgent || '') || location.protocol === 'file:';
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const fsEnabled = () => !inApp && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const finePointer = () => !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const isDesk = () => finePointer() && window.innerWidth >= 1000 && window.innerHeight >= 640;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function syncDesk() {
    const on = isDesk();
    document.documentElement.classList.toggle('mr-desk', on);
    document.documentElement.classList.toggle('mr-web', !inApp);
    return on;
  }
  syncDesk();
  window.addEventListener('resize', syncDesk);

  /* Topes de tamaño del duelo en escritorio (ui-duel.js, layout()). En el móvil, null = los de siempre. */
  UI.duelLimits = function () {
    if (!isDesk()) return null;
    const h = window.innerHeight;
    return {
      hand: Math.round(clamp(h * 0.17, 118, 168)),
      handVh: 0.17,
      perm: Math.round(clamp(h * 0.15, 108, 150)),
      permCombat: Math.round(clamp(h * 0.21, 152, 210))
    };
  };

  /* ── pantalla completa ───────────────────────────────────────────────────────────────── */
  UI.actions.webFullscreen = function () {
    if (!fsEnabled()) return;
    if (fsEl()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      return;
    }
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    Promise.resolve(req && req.call(el, { navigationUI: 'hide' })).then(() => {
      // En el teléfono, vertical como la app (algunos navegadores no lo permiten: se ignora).
      if (!finePointer() && screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {});
    }).catch(() => UI.toast && UI.toast('El navegador no permite la pantalla completa aquí.'));
  };
  const syncFsButton = () => {
    const b = $('.home [data-a="webFullscreen"]');
    if (b) b.firstChild.textContent = fsEl() ? 'Salir de pantalla completa' : 'Pantalla completa';
  };
  document.addEventListener('fullscreenchange', () => { syncFsButton(); window.dispatchEvent(new Event('resize')); });
  document.addEventListener('webkitfullscreenchange', syncFsButton);

  /* ── copia de seguridad de las partidas ──────────────────────────────────────────────── */
  const PREFIX = 'mana-rogue';
  function collectSave() {
    try { MR.App && MR.App.save && MR.App.save(); } catch (e) { /* se exporta lo último guardado */ }
    const keys = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys[k] = localStorage.getItem(k);
    }
    return { app: 'mana-rogue', kind: 'backup', v: 1, version: MR.VERSION, date: new Date().toISOString(), keys };
  }
  function parseSave(text) {
    let d = null;
    try { d = JSON.parse(String(text || '').trim()); } catch (e) { return { error: 'El texto no es una copia de seguridad válida.' }; }
    if (!d || d.app !== 'mana-rogue' || d.kind !== 'backup' || !d.keys || typeof d.keys !== 'object') return { error: 'No es una copia de seguridad de Mana Rogue.' };
    const keys = {};
    for (const [k, v] of Object.entries(d.keys)) {
      if (!k.startsWith(PREFIX) || typeof v !== 'string') return { error: 'La copia tiene datos que no son de Mana Rogue.' };
      keys[k] = v;
    }
    if (!Object.keys(keys).length) return { error: 'La copia está vacía.' };
    return { data: d, keys };
  }
  function applySave(keys) {
    // Que nada vuelva a escribir la partida en memoria encima de la importada (pagehide / visibilitychange).
    if (MR.App) MR.App.save = () => {};
    const old = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIX)) old.push(k); }
    for (const k of old) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v);
    location.reload();
  }
  function confirmImport(text) {
    const r = parseSave(text);
    if (r.error) { UI.toast ? UI.toast(r.error) : alert(r.error); return; }
    const when = r.data.date ? new Date(r.data.date).toLocaleString() : '—';
    UI.modal(`<div class="eyebrow">Copia de seguridad</div><h2>¿Importar esta partida?</h2>
      <p>Copia de la versión ${esc(r.data.version || '?')} · ${esc(when)}.</p>
      <p><b>Reemplaza todas las partidas y ajustes de este navegador.</b> No se puede deshacer (exporta antes la actual si la quieres conservar). Las expediciones clásicas de la copia no se restaurarán.</p>
      <div class="menu"><button class="btn red" data-a="webBackupApply">Importar y reiniciar</button><button class="btn" data-a="webBackup">Cancelar</button></div>`);
    UI.actions.webBackupApply = () => applySave(r.keys);
  }

  UI.actions.webBackup = function () {
    const text = JSON.stringify(collectSave());
    const kb = Math.max(1, Math.round(text.length / 1024));
    UI.modal(`<div class="eyebrow">Mana Rogue ${esc(MR.VERSION || '')}</div><h2>Copia de seguridad</h2>
      <p>Las partidas se guardan en este navegador: si borras sus datos, se pierden. Guarda una copia o pásala a otro dispositivo.</p>
      <div class="menu">
        ${inApp ? '' : '<button class="btn gold" data-a="webExportFile">Descargar copia (archivo)</button><button class="btn" data-a="webImportFile">Importar desde archivo</button>'}
        <button class="btn" data-a="webCopyText">Copiar como texto (${kb} KB)</button>
      </div>
      <details class="web-backup-text"><summary>Pegar una copia en texto</summary>
        <textarea id="web-backup-paste" rows="5" spellcheck="false" placeholder="Pega aquí la copia de seguridad"></textarea>
        <button class="btn small" data-a="webImportText">Importar texto</button>
      </details>`);
  };
  UI.actions.webExportFile = function () {
    const blob = new Blob([JSON.stringify(collectSave())], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mana-rogue-partida-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    UI.toast && UI.toast('Copia descargada.');
  };
  UI.actions.webImportFile = function () {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json,text/plain';
    input.onchange = () => {
      const f = input.files && input.files[0];
      if (!f) return;
      f.text().then(confirmImport).catch(() => UI.toast && UI.toast('No se pudo leer el archivo.'));
    };
    input.click();
  };
  UI.actions.webCopyText = function () {
    const text = JSON.stringify(collectSave());
    const done = () => UI.toast && UI.toast('Copia copiada al portapapeles.');
    const fallback = () => {
      UI.modal(`<div class="eyebrow">Copia de seguridad</div><h2>Copia este texto</h2>
        <textarea id="web-backup-out" rows="8" readonly spellcheck="false"></textarea>
        <div class="menu"><button class="btn" data-a="webBackup">Volver</button></div>`);
      const ta = $('#web-backup-out'); ta.value = text; ta.focus(); ta.select();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  };
  UI.actions.webImportText = function () {
    const ta = $('#web-backup-paste');
    confirmImport(ta ? ta.value : '');
  };

  /* ── botones del menú principal ───────────────────────────────────────────────────────── */
  const prevHome = UI.home;
  if (typeof prevHome === 'function') {
    UI.home = function () {
      const r = prevHome.apply(this, arguments);
      const perf = $('.home [data-a="duelPerf"]');
      if (perf && !$('.home [data-a="webBackup"]')) {
        const style = perf.getAttribute('style') || '';
        const extra = (fsEnabled() ? `<button class="btn" style="${esc(style)}" data-a="webFullscreen">Pantalla completa</button>` : '')
          + `<button class="btn" style="${esc(style)}" data-a="webBackup">Copia de seguridad</button>`;
        perf.insertAdjacentHTML('afterend', extra);
        syncFsButton();
      }
      return r;
    };
  }

  /* ── botón Atrás del navegador ────────────────────────────────────────────────────────── */
  // La app Android llama a MRBack desde Java; en el navegador se guarda una entrada de historial «de guardia»
  // y cada Atrás la consume: se hace lo mismo que en la app y se vuelve a poner. En el menú principal (sin ventana
  // abierta) el Atrás sale de la página.
  if (!inApp && window.history && history.pushState) {
    const guard = () => { try { history.pushState({ mrGuard: 1 }, ''); } catch (e) { /* historial bloqueado */ } };
    try { history.replaceState({ mrBase: 1 }, ''); } catch (e) { /* idem */ }
    guard();
    window.addEventListener('popstate', () => {
      const ov = $('#overlay');
      const atHome = !!$('.home') && (!ov || ov.hidden);
      if (atHome) { history.back(); return; }
      if (typeof window.MRBack === 'function') window.MRBack();
      guard();
    });
  }

  /* ── atajos de teclado ───────────────────────────────────────────────────────────────── */
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === 'Escape') {
      if (typeof window.MRBack === 'function') { e.preventDefault(); window.MRBack(); }
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && fsEnabled()) { e.preventDefault(); UI.actions.webFullscreen(); return; }
    const ov = $('#overlay');
    if (/^[1-5]$/.test(e.key) && $('#duel') && (!ov || ov.hidden)) {
      const b = document.querySelectorAll('#steps button[data-step]')[+e.key - 1];
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  });

  /* ── vista ampliada al pasar el ratón (escritorio) ────────────────────────────────────── */
  let hoverTimer = 0, hoverId = null, peek = null;
  const hidePeek = () => {
    clearTimeout(hoverTimer); hoverTimer = 0; hoverId = null;
    if (peek) { peek.remove(); peek = null; }
  };
  function showPeek(node, id) {
    if (!UI.cardHTML || !$('#duel')) return;
    const r = node.getBoundingClientRect();
    const W = Math.round(Math.min(320, window.innerHeight * 0.62 / 1.393));
    const H = W * 1.393;
    const hand = node.closest('#hand');
    let left, top;
    if (hand) {
      // Carta de la mano: encima de la mano, sin tapar las demás cartas.
      left = clamp(r.left + r.width / 2 - W / 2, 16, window.innerWidth - W - 16);
      top = clamp(hand.getBoundingClientRect().top - H - 10, 12, window.innerHeight - H - 12);
    } else {
      const right = r.left + r.width / 2 < window.innerWidth / 2;   // al lado contrario de la carta
      left = right ? Math.min(window.innerWidth - W - 16, r.right + 24) : Math.max(16, r.left - W - 24);
      top = clamp(r.top + r.height / 2 - H / 2, 12, window.innerHeight - H - 12);
    }
    if (!peek) { peek = document.createElement('div'); peek.className = 'mr-peek'; document.body.appendChild(peek); }
    peek.innerHTML = UI.cardHTML(id, { cls: 'show' });
    peek.style.cssText = `left:${Math.round(left)}px;top:${Math.round(top)}px;width:${W}px`;
    if (peek.firstElementChild) peek.firstElementChild.style.setProperty('--cw', W + 'px');
  }
  document.addEventListener('mouseover', e => {
    if (!isDesk()) return;
    const step = e.target && e.target.closest && e.target.closest('#steps button[data-step]');
    if (step && !step.title) step.title = 'Tecla ' + (Array.prototype.indexOf.call(document.querySelectorAll('#steps button[data-step]'), step) + 1);
    const n = e.target && e.target.closest && e.target.closest('#duel [data-card]');
    if (!n || n.closest('#fx')) { if (hoverId) hidePeek(); return; }
    const id = n.dataset.card;
    if (!id || !MR.CARDS || !MR.CARDS[id] || id === hoverId) return;
    hidePeek();
    hoverId = id;
    hoverTimer = setTimeout(() => { if (hoverId === id && n.isConnected) showPeek(n, id); }, 260);
  }, { passive: true });
  for (const ev of ['pointerdown', 'wheel', 'blur', 'keydown']) window.addEventListener(ev, hidePeek, { passive: true, capture: true });
  document.addEventListener('mouseleave', hidePeek);

  MR.web095 = { inApp, isDesk, parseSave, collectSave };
})(window.MR);
