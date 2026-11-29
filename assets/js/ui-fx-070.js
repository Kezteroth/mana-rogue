/* Mana Rogue v0.2.70 — Animaciones de duelo ampliadas (ui-fx-070.js).
 * Cubre secciones D.3, E (Tormenta), F (Contadores +1/+1 y -1/-1), G (Copia),
 * H (Aterrizaje/Landfall) e I (Sacrificio, Reanimar, Transformar, Proliferar,
 * Devolver a la mano, Moler, Descartar, Drenar vida, Estados, Cascada).
 * Funciona con imágenes de arte.js (UI.art(key)) o respaldo CSS/emoji cuando devuelven null.
 * Nunca muta el estado del motor (g.s) y limpia todas sus capas de #fx.
 */
(function (MR) {
  'use strict';
  const UI = MR.UI || (MR.UI = { actions: {} });
  const C = MR.CARDS || {};

  function fxLayer() { return typeof document !== 'undefined' ? document.getElementById('fx') : null; }
  function tf() {
    if (UI.fast) return 0.05;
    return typeof UI.tf === 'function' ? Number(UI.tf()) || 1 : 1;
  }
  function reduced() {
    try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }
  function isLight() {
    if (reduced()) return true;
    const p = typeof UI.fxProfile === 'function' ? UI.fxProfile() : null;
    return !!(p && (p.name === 'Ligero' || p.particles === 0));
  }
  function artSrc(key) {
    return typeof UI.art === 'function' ? UI.art(key) : null;
  }
  function playSfx(name) {
    if (UI.sfx && UI.sfx.on && !UI.fast && typeof UI.sfx.play === 'function') UI.sfx.play(name);
  }
  function wait(ms) {
    const scaled = Math.max(0, Math.round(ms * tf()));
    if (scaled <= 0) return Promise.resolve();
    if (UI.present && typeof UI.present.wait === 'function') return UI.present.wait(ms);
    return new Promise(r => setTimeout(r, scaled));
  }
  const activeTimers = new Set();
  const activeNodes = new Set();
  function trackTimer(fn, ms) {
    const id = setTimeout(() => { activeTimers.delete(id); fn(); }, ms);
    activeTimers.add(id);
    return id;
  }
  function scheduleRemove(el, ms) {
    if (el) activeNodes.add(el);
    const waitMs = Math.max(15, Math.round(ms * tf()));
    trackTimer(() => {
      activeNodes.delete(el);
      if (el && el.parentNode) el.remove();
    }, waitMs);
  }
  function clear() {
    for (const id of [...activeTimers]) { clearTimeout(id); activeTimers.delete(id); }
    for (const el of [...activeNodes]) { if (el && el.parentNode) el.remove(); activeNodes.delete(el); }
    const layer = fxLayer();
    if (layer) {
      for (const el of [...layer.querySelectorAll('[class*="fx70-"]')]) el.remove();
    }
  }
  function centerOf(r) {
    if (!r || (!r.width && !r.height && !r.left && !r.top)) {
      const vw = (typeof window !== 'undefined' && window.innerWidth) || 390;
      const vh = (typeof window !== 'undefined' && window.innerHeight) || 844;
      return { x: vw / 2, y: vh * 0.45, w: 90, h: 126 };
    }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width || 80, h: r.height || 110 };
  }
  function viewportCenter() {
    const vw = (typeof window !== 'undefined' && window.innerWidth) || 390;
    const vh = (typeof window !== 'undefined' && window.innerHeight) || 844;
    return { x: vw / 2, y: vh * 0.46, vw, vh };
  }
  function makeArtOrCss(cls, artKey, fallbackHtml) {
    const el = document.createElement('div');
    el.className = cls + (isLight() ? ' fx-light' : ' fx-full');
    const src = artSrc(artKey);
    if (src) {
      el.classList.add('has-art');
      el.innerHTML = `<img class="fx-img-screen" src="${src}" alt="">`;
    } else if (fallbackHtml) {
      el.innerHTML = fallbackHtml;
    }
    return el;
  }
  function cardPreviewHTML(cardId) {
    if (typeof UI.cardHTML === 'function' && cardId && C[cardId]) return UI.cardHTML(cardId);
    const d = cardId && C[cardId];
    return `<div class="fx70-card-fallback"><b>${(d && d.name) || cardId || ''}</b></div>`;
  }

  /* ── E. ANIMACIÓN DE TORMENTA ── */
  async function playStorm(ev, g, ctx) {
    const layer = fxLayer();
    if (!layer || !ev) return;
    const count = Math.max(1, Number(ev.count) || 1);
    const vc = viewportCenter();
    const wrap = document.createElement('div');
    wrap.className = 'fx70-storm-stage';
    wrap.dataset.stormCount = String(count);

    const cloud = makeArtOrCss('fx70-storm-cloud', 'fx.storm_cloud', '<span class="fx70-cloud-css">⛈️</span>');
    const ring = makeArtOrCss('fx70-storm-ring', 'fx.storm_ring', '');
    const numEl = document.createElement('div');
    numEl.className = 'fx70-storm-num';
    numEl.textContent = '1';
    ring.appendChild(numEl);
    wrap.appendChild(cloud);
    wrap.appendChild(ring);
    layer.appendChild(wrap);

    // Anticipación
    await wait(120);

    for (let i = 1; i <= count; i++) {
      numEl.textContent = String(i);
      numEl.classList.remove('strike');
      void numEl.offsetWidth;
      numEl.classList.add('strike');
      const bolt = makeArtOrCss('fx70-storm-bolt', 'fx.storm_bolt', '<span class="fx70-bolt-css">⚡</span>');
      wrap.appendChild(bolt);
      playSfx('hit');
      if (typeof UI.fxBus?.hitStop === 'function' && i === count) UI.fxBus.hitStop(3);
      const stepMs = count > 8 && i > 6 ? 170 : 340;
      scheduleRemove(bolt, stepMs + 160);
      await wait(stepMs);
    }

    // Volar al contador de tormenta del HUD
    const hudTarget = document.getElementById('storm-hud-' + (ev.pl || 0)) || document.getElementById('av' + (ev.pl || 0));
    const dst = hudTarget ? centerOf(hudTarget.getBoundingClientRect()) : { x: vc.x, y: ev.pl === 1 ? 60 : vc.vh - 90 };
    const fly = document.createElement('div');
    fly.className = 'fx70-storm-fly';
    fly.textContent = `⚡ ${count}`;
    fly.style.left = vc.x + 'px';
    fly.style.top = vc.y + 'px';
    layer.appendChild(fly);
    if (typeof fly.animate === 'function') {
      try {
        fly.animate(
          [
            { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.round(dst.x - vc.x)}px), calc(-50% + ${Math.round(dst.y - vc.y)}px)) scale(0.75)`, opacity: 0.2 }
          ],
          { duration: Math.max(40, Math.round(320 * tf())), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }
        );
      } catch (e) { /* sin WAAPI */ }
    }
    scheduleRemove(fly, 360);
    await wait(460);
    if (fly.parentNode) fly.remove();
    if (wrap.parentNode) wrap.remove();
  }

  /* ── F. CONTADORES +1/+1 y −1/−1 (agrupados por lote) ── */
  async function playCounters(ctrEvents, g, ctx) {
    const layer = fxLayer();
    if (!layer || !ctrEvents.length) return;
    const rectOfUid = ctx && ctx.rectOfUid;

    // Agrupar por uid dentro del mismo lote
    const byUid = new Map();
    for (const e of ctrEvents) {
      if (e.uid == null) continue;
      const cur = byUid.get(e.uid) || { uid: e.uid, n: 0, id: e.id };
      cur.n += Number(e.n || 1);
      if (!cur.id && g && typeof g.find === 'function') {
        const perm = g.find(e.uid);
        if (perm) cur.id = perm.id;
      }
      byUid.set(e.uid, cur);
    }
    const items = [...byUid.values()].filter(x => x.n !== 0);
    if (!items.length) return;

    // Caso 1: Varias cartas reciben contadores a la vez -> todas animan a la vez en su sitio
    if (items.length > 1) {
      const nodes = [];
      for (const it of items) {
        const neg = it.n < 0;
        const r = rectOfUid ? rectOfUid(it.uid) : null;
        const pt = centerOf(r);
        const size = Math.max(88, Math.round(Math.max(pt.w, pt.h) * 1.25));
        const orb = makeArtOrCss(
          'fx70-ctr-multi' + (neg ? ' neg' : ' pos'),
          neg ? 'fx.counter_minus' : 'fx.counter_plus',
          `<span>${neg ? '' : '+'}${it.n}/${neg ? '' : '+'}${it.n}</span>`
        );
        orb.style.left = pt.x + 'px';
        orb.style.top = pt.y + 'px';
        orb.style.width = size + 'px';
        orb.style.height = size + 'px';
        layer.appendChild(orb);
        nodes.push(orb);
        const domCard = ctx && ctx.nodeOf ? ctx.nodeOf(it.uid) : null;
        if (domCard) {
          domCard.classList.remove('fx70-card-pulse', 'fx70-card-wither');
          void domCard.offsetWidth;
          domCard.classList.add(neg ? 'fx70-card-wither' : 'fx70-card-pulse');
          setTimeout(() => domCard.classList.remove('fx70-card-pulse', 'fx70-card-wither'), Math.max(60, Math.round(520 * tf())));
        }
      }
      playSfx(items.some(x => x.n < 0) ? 'hit' : 'buff');
      await wait(820);
      for (const n of nodes) if (n.parentNode) n.remove();
      return;
    }

    // Caso 2 y 3: Una sola carta (1–4 absorciones individuales vs ≥5 golpe masivo)
    const it = items[0];
    const neg = it.n < 0;
    const absN = Math.abs(it.n);
    const stage = document.createElement('div');
    stage.className = 'fx70-ctr-stage' + (neg ? ' neg' : ' pos') + (absN >= 5 ? ' mega' : ' single');
    stage.dataset.count = String(it.n);

    const cardWrap = document.createElement('div');
    cardWrap.className = 'fx70-ctr-card';
    cardWrap.innerHTML = cardPreviewHTML(it.id);
    stage.appendChild(cardWrap);
    layer.appendChild(stage);

    // Anticipación
    await wait(120);

    if (absN >= 5) {
      // Todos los orbes caen de golpe + growth_burst / wither + sacudida suave de la mesa
      const orbsCount = Math.min(8, absN);
      for (let k = 0; k < orbsCount; k++) {
        const orb = makeArtOrCss('fx70-ctr-orb-burst' + (neg ? ' neg' : ''), neg ? 'fx.counter_minus' : 'fx.counter_plus', neg ? '−' : '+');
        orb.style.setProperty('--ang', `${Math.round((360 / orbsCount) * k)}deg`);
        stage.appendChild(orb);
      }
      const burst = makeArtOrCss(
        'fx70-ctr-mega-burst' + (neg ? ' neg' : ''),
        neg ? 'fx.wither' : 'fx.growth_burst',
        `<span>${neg ? '' : '+'}${it.n}/${neg ? '' : '+'}${it.n}</span>`
      );
      stage.appendChild(burst);
      cardWrap.classList.add(neg ? 'wither-mega' : 'grow-mega');
      const duel = document.getElementById('duel');
      if (duel) {
        duel.classList.add('fx70-table-shake');
        setTimeout(() => duel.classList.remove('fx70-table-shake'), Math.max(50, Math.round(450 * tf())));
      }
      playSfx(neg ? 'hit' : 'buff');
      if (typeof UI.fxBus?.hitStop === 'function') UI.fxBus.hitStop(4);
      await wait(1100);
    } else {
      // 1 a 4 contadores: absorción escalonada paso a paso (~450 ms por absorción)
      for (let step = 1; step <= absN; step++) {
        const orb = makeArtOrCss('fx70-ctr-orb-drop' + (neg ? ' neg' : ''), neg ? 'fx.counter_minus' : 'fx.counter_plus', neg ? '−1' : '+1');
        const ring = makeArtOrCss('fx70-absorb-ring' + (neg ? ' neg' : ''), neg ? 'fx.wither' : 'fx.absorb_ring', '');
        stage.appendChild(orb);
        stage.appendChild(ring);
        const scale = neg ? Math.max(0.84, 1 - step * 0.04) : (1 + step * 0.055);
        cardWrap.style.setProperty('--ctr-scale', String(scale));
        cardWrap.classList.remove('absorb-flash');
        void cardWrap.offsetWidth;
        cardWrap.classList.add('absorb-flash');
        playSfx(neg ? 'hit' : 'buff');
        scheduleRemove(orb, 420);
        scheduleRemove(ring, 420);
        await wait(450);
      }
    }

    // Resolución suave
    stage.classList.add('fade-out');
    await wait(140);
    if (stage.parentNode) stage.remove();
  }

  /* ── G. COPIA ── */
  async function playCopy(ev, g, ctx) {
    const layer = fxLayer();
    if (!layer || !ev) return;
    const made = Array.isArray(ev.made) ? ev.made : [];
    const animCount = Math.max(1, Math.min(5, made.length || 1));
    const cardId = ev.srcId || (made[0] != null && g && g.find && g.find(made[0])?.id) || null;

    const stage = document.createElement('div');
    stage.className = 'fx70-copy-stage' + (ev.spell ? ' is-spell' : '');
    stage.dataset.copies = String(animCount);

    const origEl = document.createElement('div');
    origEl.className = 'fx70-copy-orig';
    origEl.innerHTML = cardPreviewHTML(cardId);

    const mirror = makeArtOrCss('fx70-copy-mirror', 'fx.copy_mirror', '');
    const splitFx = makeArtOrCss('fx70-copy-split', 'fx.copy_split', '');
    const sparks = makeArtOrCss('fx70-copy-sparkles', 'fx.copy_sparkles', '');

    stage.appendChild(origEl);
    stage.appendChild(mirror);
    stage.appendChild(splitFx);
    stage.appendChild(sparks);

    for (let k = 0; k < animCount; k++) {
      const ghost = document.createElement('div');
      ghost.className = 'fx70-copy-clone';
      ghost.style.setProperty('--idx', String(k));
      ghost.style.setProperty('--fan', String((k - (animCount - 1) / 2) * 14));
      ghost.innerHTML = cardPreviewHTML(cardId);
      stage.appendChild(ghost);
    }

    layer.appendChild(stage);
    playSfx('summon');
    await wait(140);
    stage.classList.add('split-open');
    await wait(520);
    stage.classList.add('land-drop');
    playSfx('tap');
    await wait(340);
    if (stage.parentNode) stage.remove();
  }

  /* ── H. ATERRIZAJE (LANDFALL) ── */
  async function playLandfall(ev, g, ctx) {
    const layer = fxLayer();
    if (!layer || !ev) return;
    const rectOfUid = ctx && ctx.rectOfUid;
    const nodeOf = ctx && ctx.nodeOf;
    const landPt = centerOf(rectOfUid ? rectOfUid(ev.land) : null);
    const sources = Array.isArray(ev.sources) && ev.sources.length ? ev.sources : (ev.src != null ? [ev.src] : []);
    if (!sources.length) return;

    const created = [];
    for (const uid of sources) {
      const dstRect = rectOfUid ? rectOfUid(uid) : null;
      const dst = centerOf(dstRect);
      const size = Math.max(96, Math.round(Math.max(dst.w, dst.h) * 1.3));

      // Pulso de tierra viajando desde la tierra hasta la carta con aterrizaje
      const pulse = makeArtOrCss('fx70-landfall-pulse', 'fx.landfall_pulse', '');
      pulse.style.left = landPt.x + 'px';
      pulse.style.top = landPt.y + 'px';
      layer.appendChild(pulse);
      created.push(pulse);
      if (typeof pulse.animate === 'function') {
        try {
          pulse.animate(
            [
              { transform: 'translate(-50%,-50%) scale(0.7)', opacity: 0.95 },
              { transform: `translate(calc(-50% + ${Math.round(dst.x - landPt.x)}px), calc(-50% + ${Math.round(dst.y - landPt.y)}px)) scale(1.2)`, opacity: 0.85 }
            ],
            { duration: Math.max(40, Math.round(280 * tf())), easing: 'ease-out', fill: 'forwards' }
          );
        } catch (e) { /* sin WAAPI */ }
      }
      scheduleRemove(pulse, 340);

      // Grietas + escombros + temblor horizontal 500 ms
      const cracks = makeArtOrCss('fx70-quake-cracks', 'fx.quake_cracks', '');
      cracks.style.left = dst.x + 'px';
      cracks.style.top = dst.y + 'px';
      cracks.style.width = size + 'px';
      cracks.style.height = size + 'px';
      const debris = makeArtOrCss('fx70-quake-debris', 'fx.quake_debris', '<i></i><i></i><i></i><i></i>');
      debris.style.left = dst.x + 'px';
      debris.style.top = dst.y + 'px';
      debris.style.width = size + 'px';
      debris.style.height = size + 'px';
      layer.appendChild(cracks);
      layer.appendChild(debris);
      created.push(cracks, debris);
      scheduleRemove(cracks, 700);
      scheduleRemove(debris, 650);

      const cardNode = nodeOf ? nodeOf(uid) : null;
      if (cardNode) {
        cardNode.classList.remove('fx70-landfall-quake');
        void cardNode.offsetWidth;
        cardNode.classList.add('fx70-landfall-quake');
        setTimeout(() => cardNode.classList.remove('fx70-landfall-quake'), Math.max(60, Math.round(520 * tf())));
      }
    }

    const duel = document.getElementById('duel');
    if (duel) {
      duel.classList.add('fx70-micro-quake');
      setTimeout(() => duel.classList.remove('fx70-micro-quake'), Math.max(40, Math.round(280 * tf())));
    }
    playSfx('land');
    await wait(520);
    for (const el of created) if (el.parentNode) el.remove();
  }

  /* ── I. MECÁNICAS ADICIONALES ── */
  function playSacrifice(entry) {
    const layer = fxLayer();
    if (!layer || !entry || !entry.r) return false;
    const pt = centerOf(entry.r);
    const size = Math.max(108, Math.round(Math.max(pt.w, pt.h) * 1.35));
    const sigil = makeArtOrCss('fx70-sacrifice-sigil', 'fx.sacrifice', '<span>🩸</span>');
    sigil.style.left = pt.x + 'px';
    sigil.style.top = pt.y + 'px';
    sigil.style.width = size + 'px';
    sigil.style.height = size + 'px';
    layer.appendChild(sigil);

    if (entry.n) {
      const sink = entry.n.cloneNode(true);
      sink.classList.add('fx70-sacrifice-sink');
      sink.style.position = 'fixed';
      sink.style.left = entry.r.left + 'px';
      sink.style.top = entry.r.top + 'px';
      sink.style.width = entry.r.width + 'px';
      sink.style.height = entry.r.height + 'px';
      sink.style.margin = '0';
      layer.appendChild(sink);
      scheduleRemove(sink, 1050);
    }
    playSfx('shatter');
    scheduleRemove(sigil, 1100);
    return true;
  }

  function playReanimate(ev, ctx) {
    const layer = fxLayer();
    if (!layer) return;
    const dstRect = (ctx && ctx.rectOfUid && ev.uid != null ? ctx.rectOfUid(ev.uid) : null)
      || document.getElementById('gr' + (ev.pl || 0))?.getBoundingClientRect();
    const pt = centerOf(dstRect);
    const pillar = makeArtOrCss('fx70-reanimate-pillar', 'fx.reanimate', '');
    pillar.style.left = pt.x + 'px';
    pillar.style.top = pt.y + 'px';
    layer.appendChild(pillar);
    playSfx('summon');
    scheduleRemove(pillar, 1120);
  }

  function playTransform(ev, ctx) {
    const layer = fxLayer();
    if (!layer) return;
    const r = ctx && ctx.rectOfUid ? ctx.rectOfUid(ev.uid) : null;
    const pt = centerOf(r);
    const size = Math.max(100, Math.round(Math.max(pt.w, pt.h) * 1.35));
    const fl = makeArtOrCss('fx70-transform-flash', 'fx.transform', '<span>✦</span>');
    fl.style.left = pt.x + 'px';
    fl.style.top = pt.y + 'px';
    fl.style.width = size + 'px';
    fl.style.height = size + 'px';
    layer.appendChild(fl);
    const node = ctx && ctx.nodeOf ? ctx.nodeOf(ev.uid) : null;
    if (node) {
      node.classList.remove('fx70-flip-3d');
      void node.offsetWidth;
      node.classList.add('fx70-flip-3d');
      setTimeout(() => node.classList.remove('fx70-flip-3d'), Math.max(60, Math.round(700 * tf())));
    }
    playSfx('summon');
    scheduleRemove(fl, 1000);
  }

  function playProliferate(ev, ctx) {
    const layer = fxLayer();
    if (!layer || !Array.isArray(ev.targets) || !ev.targets.length) return;
    const vc = viewportCenter();
    for (const uid of ev.targets) {
      const dst = centerOf(ctx && ctx.rectOfUid ? ctx.rectOfUid(uid) : null);
      const vine = makeArtOrCss('fx70-proliferate-vine', 'fx.proliferate', '');
      vine.style.left = vc.x + 'px';
      vine.style.top = vc.y + 'px';
      const dx = dst.x - vc.x, dy = dst.y - vc.y;
      const len = Math.max(40, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx) * (180 / Math.PI);
      vine.style.width = len + 'px';
      vine.style.transform = `rotate(${ang}deg)`;
      layer.appendChild(vine);
      scheduleRemove(vine, 960);
    }
    playSfx('buff');
  }

  function playBounce(ev, ctx) {
    const layer = fxLayer();
    if (!layer) return;
    const r = ctx && ctx.rectOfUid ? ctx.rectOfUid(ev.uid) : null;
    const pt = centerOf(r);
    const pl = ev.pl != null ? ev.pl : 0;
    const handEl = pl === 0 ? document.getElementById('hand') : document.getElementById('hc1');
    const dst = centerOf(handEl ? handEl.getBoundingClientRect() : { left: pt.x, top: pl === 0 ? pt.y + 180 : pt.y - 180, width: 60, height: 60 });
    const size = Math.max(96, Math.round(Math.max(pt.w, pt.h) * 1.3));
    const swirl = makeArtOrCss('fx70-bounce-swirl', 'fx.bounce', '<span>🌪️</span>');
    swirl.style.left = pt.x + 'px';
    swirl.style.top = pt.y + 'px';
    swirl.style.width = size + 'px';
    swirl.style.height = size + 'px';
    layer.appendChild(swirl);
    if (typeof swirl.animate === 'function') {
      try {
        swirl.animate(
          [
            { transform: 'translate(-50%,-50%) scale(0.75) rotate(0deg)', opacity: 0.95 },
            { transform: `translate(calc(-50% + ${Math.round((dst.x - pt.x) * 0.65)}px), calc(-50% + ${Math.round((dst.y - pt.y) * 0.65)}px)) scale(1.1) rotate(220deg)`, opacity: 0 }
          ],
          { duration: Math.max(50, Math.round(740 * tf())), easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' }
        );
      } catch (e) { /* sin WAAPI */ }
    }
    playSfx('draw');
    scheduleRemove(swirl, 800);
  }

  function playMill(ev) {
    const layer = fxLayer();
    if (!layer) return;
    const pl = ev.pl || 0;
    const lib = document.getElementById('lib' + pl);
    const gr = document.getElementById('gr' + pl);
    const src = centerOf(lib ? lib.getBoundingClientRect() : null);
    const dst = centerOf(gr ? gr.getBoundingClientRect() : null);
    const n = Math.max(1, Math.min(5, Number(ev.n || 1)));
    for (let k = 0; k < n; k++) {
      const card = document.createElement('div');
      card.className = 'fx70-mill-card';
      card.style.left = src.x + 'px';
      card.style.top = src.y + 'px';
      layer.appendChild(card);
      if (typeof card.animate === 'function') {
        try {
          card.animate(
            [
              { transform: `translate(-50%,-50%) rotate(${(k - 2) * 8}deg) scale(0.9)`, opacity: 0.95 },
              { transform: `translate(calc(-50% + ${Math.round(dst.x - src.x)}px), calc(-50% + ${Math.round(dst.y - src.y)}px)) rotateY(180deg) scale(0.65)`, opacity: 0.1 }
            ],
            { duration: Math.max(50, Math.round(460 * tf())), delay: Math.round(k * 55 * tf()), easing: 'ease-in-out', fill: 'forwards' }
          );
        } catch (e) { /* sin WAAPI */ }
      }
      scheduleRemove(card, 520 + k * 60);
    }
    playSfx('draw');
  }

  function playDiscard(ev, ctx) {
    const layer = fxLayer();
    if (!layer) return;
    const r = (ctx && ctx.rectOfUid ? ctx.rectOfUid(ev.uid) : null) || document.getElementById('hand')?.getBoundingClientRect();
    const pt = centerOf(r);
    const burn = makeArtOrCss('fx70-discard-burn', 'fx.burn_edge', '');
    burn.style.left = pt.x + 'px';
    burn.style.top = pt.y + 'px';
    burn.style.width = Math.max(96, Math.round(pt.w * 1.25)) + 'px';
    burn.style.height = Math.max(120, Math.round(pt.h * 1.25)) + 'px';
    layer.appendChild(burn);
    scheduleRemove(burn, 940);
  }

  function playLifeDrain(lifeEvents) {
    const layer = fxLayer();
    if (!layer || lifeEvents.length < 2) return;
    const loser = lifeEvents.find(e => e.n < 0);
    const gainer = lifeEvents.find(e => e.n > 0 && e.pl !== (loser && loser.pl));
    if (!loser || !gainer) return;
    const a1 = document.getElementById('av' + loser.pl);
    const a2 = document.getElementById('av' + gainer.pl);
    const p1 = centerOf(a1 ? a1.getBoundingClientRect() : null);
    const p2 = centerOf(a2 ? a2.getBoundingClientRect() : null);
    const beam = document.createElement('div');
    beam.className = 'fx70-drain-beam';
    beam.style.left = p1.x + 'px';
    beam.style.top = p1.y + 'px';
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    beam.style.width = Math.max(40, Math.hypot(dx, dy)) + 'px';
    beam.style.transform = `rotate(${Math.atan2(dy, dx) * (180 / Math.PI)}deg)`;
    layer.appendChild(beam);
    scheduleRemove(beam, 960);
  }

  /* ── Orquestadores de lote llamados desde ui-duel.js → animate() ── */
  async function playPreSync(fx, g, ctx) {
    if (!Array.isArray(fx) || !fx.length) return;
    for (const e of fx) {
      if (e.t === 'storm') await playStorm(e, g, ctx);
    }
    const copies = fx.filter(e => e.t === 'copy');
    for (const e of copies) await playCopy(e, g, ctx);
  }

  async function playPostSync(fx, g, ctx) {
    if (!Array.isArray(fx) || !fx.length) return;
    // F. Contadores agrupados por lote
    const ctrs = fx.filter(e => e.t === 'ctr');
    if (ctrs.length) await playCounters(ctrs, g, ctx);

    // H. Aterrizaje / landfall
    const landfalls = fx.filter(e => e.t === 'landfall');
    for (const e of landfalls) await playLandfall(e, g, ctx);

    // I. Otras mecánicas
    let playedExtra = false;
    for (const e of fx) {
      if (e.t === 'reanimate') { playReanimate(e, ctx); playedExtra = true; }
      else if (e.t === 'transform') { playTransform(e, ctx); playedExtra = true; }
      else if (e.t === 'proliferate') { playProliferate(e, ctx); playedExtra = true; }
      else if (e.t === 'bounce') { playBounce(e, ctx); playedExtra = true; }
      else if (e.t === 'mill') { playMill(e); playedExtra = true; }
      else if (e.t === 'discard') { playDiscard(e, ctx); playedExtra = true; }
    }

    // Drenar vida (ambos jugadores en el mismo lote)
    const lifes = fx.filter(e => e.t === 'life');
    if (lifes.length >= 2) { playLifeDrain(lifes); playedExtra = true; }
    if (playedExtra) await wait(540);
  }

  UI.fx070 = {
    playStorm,
    playCounters,
    playCopy,
    playLandfall,
    playSacrifice,
    playReanimate,
    playTransform,
    playProliferate,
    playBounce,
    playMill,
    playDiscard,
    playLifeDrain,
    playPreSync,
    playPostSync,
    clear
  };
})(typeof window !== 'undefined' ? (window.MR = window.MR || {}) : require('./ns.js'));
