/* Mana Rogue v0.2.93 — Banners ilustrados por tema (Obsidiana, Grimorio, Cristal y Basalto Rúnico).
 *
 * Seis placas por tema en art/fx/themes/<tema>/ (claves theme.<tema>.banner_<tipo> en arte.js):
 *   surrender (Rendirse) · exit (Salir del duelo / Guardar y salir de la expedición) · combat (anuncio de combate)
 *   your_turn / foe_turn (cambio de turno) · mulligan (aviso de mano inicial).
 * Cada placa tiene un emblema a la izquierda (≈20 % del ancho): el texto va en la zona limpia (padding-left 22 %).
 *
 * Fallback seguro:
 *   - Botones y Mulligan usan CSS: la clase html.tb-ok-<tipo> y la variable --theme-banner-<tipo> solo se ponen
 *     cuando la imagen del tema activo cargó bien. Si falla, se queda el recurso anterior (button_danger, banner_mulligan…).
 *   - Cintas de turno y combate usan <img>: si la imagen falla, guard() vuelve a la cinta anterior (o al texto sin placa).
 *   - Bronce y Clásico no tienen placas propias: src() devuelve null y todo queda como antes.
 * Se actualiza al cambiar de tema (observa data-ui-theme en <html>). Enganches en ui-duel.js y ui-run.js
 * (comprobados por tests/test_enganches_ui.cjs).
 */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || { actions: {} };
  const esc = UI.esc || (s => String(s == null ? '' : s).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x])));
  const KINDS = ['surrender', 'exit', 'combat', 'your_turn', 'foe_turn', 'mulligan'];
  const THEMED = new Set(['obsidian', 'grimoire', 'crystal', 'runic']);
  const hasDoc = typeof document !== 'undefined' && !!document.documentElement;

  function themeId() {
    if (UI.themes && typeof UI.themes.get === 'function') return UI.themes.get();
    return hasDoc ? document.documentElement.getAttribute('data-ui-theme') : null;
  }

  /* Ruta de la placa del tema (activo o el indicado); null si el tema no tiene placas o el tipo no existe. */
  function src(kind, id) {
    const tid = id || themeId();
    if (!THEMED.has(tid) || !KINDS.includes(kind)) return null;
    const fromArt = typeof UI.art === 'function' ? UI.art(`theme.${tid}.banner_${kind}`) : null;
    return fromArt || `art/fx/themes/${tid}/banner_${kind}.webp`;
  }

  /* ── variables CSS y clases html.tb-ok-<tipo> (solo tras cargar la imagen) ── */
  let applied = null, token = 0;
  function apply() {
    if (!hasDoc) return;
    const tid = themeId();
    if (tid === applied) return;
    applied = tid;
    const root = document.documentElement, my = ++token;
    for (const k of KINDS) {
      root.classList.remove('tb-ok-' + k);
      root.style.removeProperty('--theme-banner-' + k.replace('_', '-'));
      const url = src(k, tid);
      if (!url) continue;
      const ok = () => {
        if (my !== token) return;
        // url() dentro de una variable CSS se resuelve respecto a la hoja que la usa (css/): de ahí el '../'.
        const cssUrl = /^(?:[a-z]+:|\/)/i.test(url) ? url : '../' + url;
        root.style.setProperty('--theme-banner-' + k.replace('_', '-'), `url('${cssUrl}')`);
        root.classList.add('tb-ok-' + k);
      };
      if (typeof Image === 'undefined') { ok(); continue; }
      const im = new Image();
      im.onload = ok;
      im.onerror = () => { /* fallback: sin clase, se conserva el estilo anterior */ };
      im.src = url;
    }
  }

  /* HTML de una cinta con placa: la imagen fija la proporción y el texto va en la zona limpia. */
  function plateHTML(url, title, sub, extra) {
    return `<img class="banner-ribbon tb-plate" src="${esc(url)}" alt="" draggable="false">${extra || ''}` +
      `<div class="tb-text"><span>${esc(title)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div><i class="banner-sweep" aria-hidden="true"></i>`;
  }

  /* Si la placa no carga: vuelve a la cinta anterior (fallback) o al texto sin placa. */
  function guard(el, fallback) {
    const img = el && el.querySelector && el.querySelector('img.tb-plate');
    if (!img) return el;
    const fail = () => {
      el.classList.remove('theme-plate');
      img.classList.remove('tb-plate');
      if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
      else { img.remove(); el.classList.remove('has-ribbon'); }
    };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
    else img.addEventListener('error', fail, { once: true });
    return el;
  }

  /* Anuncio de combate (no retiene la partida): solo con temas que tienen placa de combate. */
  function combat(e, g) {
    if (!hasDoc || !e || !(e.uids && e.uids.length)) return null;
    const url = src('combat');
    const fx = document.getElementById('fx');
    if (!url || !fx) return null;
    const n = e.uids.length, foe = e.pl === 1;
    const who = foe && g && g.P ? g.P(1).name : '';
    const sub = foe ? `${who || 'El rival'} ataca con ${n}` : `Atacas con ${n} criatura${n === 1 ? '' : 's'}`;
    const b = document.createElement('div');
    b.className = 'banner combat has-ribbon theme-plate ' + (foe ? 'foe' : 'you');
    b.innerHTML = plateHTML(url, 'Combate', sub);
    guard(b, null);
    fx.appendChild(b);
    const ms = UI.present && typeof UI.present.bannerMs === 'function' ? Math.max(700, UI.present.bannerMs(e.pl, 1) + 420) : 900;
    setTimeout(() => { b.classList.add('leaving'); setTimeout(() => b.remove(), 460); }, ms);
    return b;
  }

  function preload(id) {
    if (typeof UI.preloadArt !== 'function') return;
    const tid = id || themeId();
    if (THEMED.has(tid)) UI.preloadArt(KINDS.map(k => `theme.${tid}.banner_${k}`));
  }

  UI.themeBanners = { KINDS, src, apply, plateHTML, guard, combat, preload };

  if (hasDoc) {
    apply();
    preload();
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => { apply(); preload(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-ui-theme'] });
    }
  }
})(typeof window !== 'undefined' ? (window.MR = window.MR || {}) : require('./ns.js'));
