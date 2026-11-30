/* Mana Rogue v0.2.71 — presentación en grande:
 *  1. Mejora de tienda: el emblema antiguo se transforma en el nuevo en el centro y vuela al banner de nivel.
 *  2. Cartas que entran: los efectos especiales se ven sobre la carta grande del escaparate, no sobre la copia del campo.
 *  3. Contadores (y otros efectos) sobre una sola carta: la carta sale en grande al centro y el juego se detiene a mostrarlo.
 *  4. Una decisión que abre una carta al entrar (Herald's Horn…) espera a que termine su presentación.
 * Nunca muta el estado del motor (g.s). Todo se cancela con UI.fx071.clear(). */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || {};
  const $ = s => document.querySelector(s);
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const fast = () => !!UI.fast;
  const T = ms => fast() ? Math.max(1, Math.round(ms * 0.05)) : ms;
  const art = key => (UI.art && UI.art(key)) || null;
  const sfx = n => { try { if (UI.sfx && UI.sfx.play) UI.sfx.play(n); } catch (e) { /* sin audio */ } };
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, T(ms)); timers.add(t); return t; };
  const anim = (n, frames, o) => { try { return n.animate(frames, Object.assign({}, o, { duration: T(o.duration || 300), delay: T(o.delay || 0) })); } catch (e) { return { finished: Promise.resolve(), cancel() {} }; } };
  const layer = () => $('#fx') || document.body;

  /* ── 1. Mejora de tienda ── */
  let lvlStage = null;
  function shopLevelUp(from, to) {
    if (lvlStage) lvlStage.finish();
    const oldArt = art('ui.shop_level_' + from), newArt = art('ui.shop_level_' + to), burst = art('fx.shop_levelup'), coins = art('fx.coins_burst');
    const target = $('.shop-lvl-badge .shop-lvl-emblem');
    const pop = () => { const b = $('.shop-lvl-badge'); if (b) { b.classList.remove('lvl-pop'); void b.offsetWidth; b.classList.add('lvl-pop'); } };
    if (reduced() || fast()) { pop(); return; }
    const st = document.createElement('div'); st.className = 'fx71-lvl-stage'; st.setAttribute('role', 'status');
    const emb = src => src ? `<img src="${src}" alt="">` : '<span class="fx71-lvl-star">★</span>';
    st.innerHTML = `<div class="fx71-lvl-glow"></div>
      ${burst ? `<img class="fx71-lvl-burst" src="${burst}" alt="">` : '<div class="fx71-lvl-burst css"></div>'}
      ${coins ? `<img class="fx71-lvl-coins" src="${coins}" alt="">` : ''}
      <div class="fx71-lvl-emb old">${emb(oldArt)}</div><div class="fx71-lvl-emb new">${emb(newArt)}</div>
      <div class="fx71-lvl-title"><small>Tienda mejorada</small><b>Nivel ${to}</b></div>`;
    document.body.appendChild(st);
    const q = s => st.querySelector(s), oldE = q('.old'), newE = q('.new'), title = q('.fx71-lvl-title');
    let done = false;
    const finish = () => {
      if (done) return; done = true; lvlStage = null;
      st.remove(); pop();
    };
    lvlStage = { finish };
    st.addEventListener('click', finish);
    sfx('buff');
    anim(st, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'forwards' });
    // el emblema antiguo tiembla y se carga de luz
    anim(oldE, [{ transform: 'scale(.6)', opacity: 0, filter: 'brightness(1)' }, { transform: 'scale(1)', opacity: 1, offset: .25 },
      { transform: 'scale(1.02) rotate(-2deg)', filter: 'brightness(1.4)', offset: .5 }, { transform: 'scale(1.04) rotate(2deg)', filter: 'brightness(1.9)', offset: .75 },
      { transform: 'scale(1.1)', opacity: 1, filter: 'brightness(3) blur(1px)' }], { duration: 900, fill: 'forwards', easing: 'ease-in' });
    later(() => {
      // destello: el antiguo estalla y aparece el nuevo
      sfx('coin'); sfx('win'); if (UI.buzz) UI.buzz(30);
      anim(oldE, [{ opacity: 1, transform: 'scale(1.1)' }, { opacity: 0, transform: 'scale(1.6)', filter: 'brightness(4) blur(6px)' }], { duration: 380, fill: 'forwards', easing: 'ease-out' });
      anim(q('.fx71-lvl-burst'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)' }, { opacity: 1, offset: .2 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.7) rotate(40deg)' }], { duration: 1100, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
      const c = q('.fx71-lvl-coins'); if (c) anim(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, offset: .25 }, { opacity: 0, transform: 'translate(-50%,-30%) scale(1.5)' }], { duration: 1200, fill: 'forwards', easing: 'ease-out' });
      anim(newE, [{ opacity: 0, transform: 'scale(.4)', filter: 'brightness(3)' }, { opacity: 1, transform: 'scale(1.16)', filter: 'brightness(1.6)', offset: .55 }, { opacity: 1, transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 760, fill: 'forwards', easing: 'cubic-bezier(.2,1.3,.4,1)' });
      anim(title, [{ opacity: 0, transform: 'translate(-50%, 18px) scale(.8)' }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)' }], { duration: 520, delay: 260, fill: 'forwards', easing: 'cubic-bezier(.2,1.3,.4,1)' });
    }, 900);
    later(() => {
      // el emblema nuevo vuela a su sitio en el banner de nivel
      const t = target && document.contains(target) ? target : $('.shop-lvl-badge .shop-lvl-emblem');
      anim(title, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      anim(q('.fx71-lvl-glow'), [{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
      if (t) {
        const a = newE.getBoundingClientRect(), b = t.getBoundingClientRect();
        const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), k = Math.max(.12, b.width / a.width);
        anim(newE, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: 1 }], { duration: 620, fill: 'forwards', easing: 'cubic-bezier(.55,0,.3,1)' });
      }
      later(finish, 640);
    }, 2300);
  }

  /* ── 2-3. Presentación en grande ──
   * spotlight(cardId, opts) muestra la carta en el centro, por encima del tablero, y devuelve el nodo .fx71-spot-card
   * para colgarle efectos. close() la devuelve a su sitio (o la desvanece). */
  let spot = null;
  function spotlight(id, o) {
    o = o || {};
    if (spot) spot.close(true);
    if (!UI.cardHTML) return null;
    const wrap = document.createElement('div'); wrap.className = 'fx71-spot' + (o.dim === false ? ' nodim' : '');
    wrap.innerHTML = `<div class="fx71-spot-dim"></div><div class="fx71-spot-holder"><div class="fx71-spot-fx back"></div>${UI.cardHTML(id, { cls: 'show fx71-spot-card' })}<div class="fx71-spot-fx front"></div></div>${o.caption ? `<div class="fx71-spot-cap">${o.caption}</div>` : ''}`;
    layer().appendChild(wrap);
    const holder = wrap.querySelector('.fx71-spot-holder'), card = wrap.querySelector('.fx71-spot-card');
    const from = o.from;
    if (from && from.width) {
      const r = holder.getBoundingClientRect();
      const dx = from.left + from.width / 2 - (r.left + r.width / 2), dy = from.top + from.height / 2 - (r.top + r.height / 2), k = Math.max(.15, from.width / r.width);
      anim(holder, [{ transform: `translate(${dx}px,${dy}px) scale(${k})` }, { transform: 'translate(0,0) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'forwards' });
    } else anim(holder, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
    anim(wrap.querySelector('.fx71-spot-dim'), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
    const api = {
      wrap, holder, card, back: wrap.querySelector('.fx71-spot-fx.back'), front: wrap.querySelector('.fx71-spot-fx.front'),
      grow(scale, ms) { return anim(card, [{ transform: `scale(${api.scale})` }, { transform: `scale(${scale})` }], { duration: ms || 320, fill: 'forwards', easing: 'cubic-bezier(.2,1.4,.4,1)' }).finished.then(() => { api.scale = scale; }); },
      scale: 1,
      close(now, to) {
        if (api.closed) return; api.closed = true; if (spot === api) spot = null;
        if (now || reduced()) { wrap.remove(); return Promise.resolve(); }
        const r = holder.getBoundingClientRect();
        anim(wrap.querySelector('.fx71-spot-dim'), [{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
        let a;
        if (to && to.width) {
          const dx = to.left + to.width / 2 - (r.left + r.width / 2), dy = to.top + to.height / 2 - (r.top + r.height / 2), k = Math.max(.15, to.width / r.width);
          a = anim(holder, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: .9 }], { duration: 420, fill: 'forwards', easing: 'cubic-bezier(.55,0,.3,1)' });
        } else a = anim(holder, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.9)' }], { duration: 320, fill: 'forwards' });
        return Promise.resolve(a.finished).then(() => wrap.remove());
      }
    };
    spot = api;
    return api;
  }
  const wait = ms => new Promise(r => later(r, ms));

  /* Contadores sobre una sola carta: la carta crece en grande y absorbe cada contador.
   * n > 0: +1/+1 · n < 0: −1/−1 · 1-4 uno a uno · 5 o más, de golpe y crece más. */
  async function counterSpotlight(id, n, fromRect, toRect) {
    const plus = n > 0, k = Math.abs(n);
    const s = spotlight(id, { from: fromRect, caption: `${plus ? '+' : '−'}${k} contador${k === 1 ? '' : 'es'} ${plus ? '+1/+1' : '−1/−1'}` });
    if (!s) return;
    await wait(440);
    const orbSrc = art(plus ? 'fx.counter_plus' : 'fx.counter_minus'), ringSrc = art(plus ? 'fx.absorb_ring' : 'fx.wither'), burstSrc = art(plus ? 'fx.growth_burst' : 'fx.wither');
    const orb = (delay, big) => {
      const o = document.createElement('div'); o.className = 'fx71-orb ' + (plus ? 'plus' : 'minus') + (big ? ' big' : '');
      o.innerHTML = orbSrc ? `<img src="${orbSrc}" alt="">` : `<b>${plus ? '+1' : '−1'}</b>`;
      s.front.appendChild(o);
      anim(o, [{ transform: 'translate(-50%, -260%) scale(.7)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 1, offset: .8 }, { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 }], { duration: 520, delay, fill: 'forwards', easing: 'cubic-bezier(.5,0,.6,1)' });
      later(() => o.remove(), delay + 560);
    };
    const ring = (delay, big) => {
      const r = document.createElement('div'); r.className = 'fx71-ring' + (big ? ' big' : '');
      r.innerHTML = ringSrc ? `<img src="${ringSrc}" alt="">` : '';
      s.back.appendChild(r);
      anim(r, [{ transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }], { duration: 520, delay, fill: 'forwards', easing: 'ease-in' });
      later(() => r.remove(), delay + 560);
    };
    const flash = () => anim(s.card, [{ filter: 'brightness(1)' }, { filter: plus ? 'brightness(1.7) saturate(1.3)' : 'brightness(.55) saturate(.6) hue-rotate(-20deg)' }, { filter: 'brightness(1)' }], { duration: 360 });
    if (k < 5) {
      for (let i = 0; i < k; i++) {
        orb(0); ring(80);
        later(() => { flash(); sfx('buff'); }, 420);
        await wait(430);
        await s.grow(plus ? 1 + 0.07 * (i + 1) : Math.max(.78, 1 - 0.05 * (i + 1)), 300);
      }
    } else {
      for (let i = 0; i < Math.min(k, 8); i++) orb(i * 35, true);
      ring(120, true);
      await wait(470);
      const b = document.createElement('div'); b.className = 'fx71-burst' + (plus ? '' : ' minus'); b.innerHTML = burstSrc ? `<img src="${burstSrc}" alt="">` : ''; s.back.appendChild(b);
      anim(b, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'translate(-50%,-50%) scale(1.8)', opacity: 0 }], { duration: 900, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
      later(() => b.remove(), 940);
      flash(); sfx('buff'); sfx('coin'); if (UI.buzz) UI.buzz(35);
      const tbl = $('#duel'); if (tbl) anim(tbl, [{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'translate(0,0)' }], { duration: 300 });
      await s.grow(plus ? 1.42 : .7, 520);
    }
    await wait(520);
    await s.close(false, toRect);
  }

  /* Transformación de una sola carta: la nueva cara se presenta en grande con el destello de transformar. */
  async function transformSpotlight(id, fromRect, toRect) {
    const s = spotlight(id, { from: fromRect, caption: 'Se transforma' });
    if (!s) return;
    const fl = document.createElement('div'); fl.className = 'fx71-burst'; const src = art('fx.transform'); fl.innerHTML = src ? `<img src="${src}" alt="">` : ''; s.back.appendChild(fl);
    anim(fl, [{ transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'translate(-50%,-50%) scale(1.5) rotate(120deg)', opacity: 0 }], { duration: 1000, fill: 'forwards', easing: 'ease-out' });
    anim(s.card, [{ transform: 'perspective(700px) rotateY(90deg)' }, { transform: 'perspective(700px) rotateY(0deg)' }], { duration: 520, easing: 'cubic-bezier(.2,1.2,.4,1)' });
    sfx('summon');
    await wait(1250);
    fl.remove();
    await s.close(false, toRect);
  }

  /* Enganche al final del duelo (playPostSync de ui-fx-070): lo que le pasa a UNA sola carta se ve en grande y
   * el juego espera a que termine; el resto sigue con la animación de 0.2.70. */
  function hookPostSync() {
    const fx70 = UI.fx070; if (!fx70 || !fx70.playPostSync || fx70.playPostSync.fx071) return;
    const base = fx70.playPostSync;
    const wrapped = async function (fx, g, ctx) {
      if (!Array.isArray(fx) || !fx.length || reduced() || fast()) return base.call(this, fx, g, ctx);
      let rest = fx;
      const rect = uid => (ctx && ctx.rectOfUid ? ctx.rectOfUid(uid) : null);
      const idOf = uid => { const p = g && g.find ? g.find(uid) : null; return p ? p.id : null; };
      // contadores: agrupar por carta; si es una sola, presentación grande
      const ctrs = fx.filter(e => e.t === 'ctr' && e.uid != null);
      if (ctrs.length) {
        const by = new Map();
        for (const e of ctrs) by.set(e.uid, (by.get(e.uid) || 0) + Number(e.n || 1));
        const items = [...by].filter(([, n]) => n !== 0);
        if (items.length === 1) {
          const [uid, n] = items[0], id = idOf(uid) || (ctrs.find(e => e.uid === uid) || {}).id;
          if (id) { await counterSpotlight(id, n, rect(uid), rect(uid)); rest = rest.filter(e => e.t !== 'ctr'); }
        }
      }
      const tr = rest.filter(e => e.t === 'transform' && e.uid != null);
      if (tr.length === 1) {
        const e = tr[0], id = e.id || idOf(e.uid);
        if (id) { await transformSpotlight(id, rect(e.uid), rect(e.uid)); rest = rest.filter(x => x !== e); }
      }
      return base.call(this, rest, g, ctx);
    };
    wrapped.fx071 = true;
    fx70.playPostSync = wrapped;
  }
  hookPostSync();

  function clear() {
    for (const t of timers) clearTimeout(t); timers.clear();
    if (spot) spot.close(true);
    if (lvlStage) lvlStage.finish();
    document.querySelectorAll('.fx71-spot, .fx71-lvl-stage').forEach(n => n.remove());
  }

  UI.fx071 = { shopLevelUp, spotlight, counterSpotlight, transformSpotlight, clear, wait, hookPostSync };
})(window.MR);
