/* Mana Rogue · Entrega 3: Bus de presentación y animaciones con peso (ui-fx-bus.js)
 * 3.1 Bus de presentación (evento -> { anim, sfx, buzz, duration, skippable })
 * 3.2 Impacto en combate (anticipación, hit-stop, sacudida proporcional, polvo, arrollar, toque mortal, vínculo vital)
 * 3.3 Golpe final (0.35x + viñeta + zoom <= 900ms, saltable)
 * 3.4 Orbes de maná (máx. 8; destello en Ligero)
 * 3.5 Robo con giro escalonado (60 ms)
 * 3.6 Contadores, materialización de fichas y aura de pump
 * 100% offline. No muta nunca el estado del motor (g.s). */
(function (MR) {
  'use strict';
  const UI = MR.UI = MR.UI || {};

  const MANA_COLOR = {
    W: '#fff4c8', S: '#fff4c8',
    U: '#6ec6ff', M: '#6ec6ff',
    B: '#b97aff', N: '#b97aff',
    R: '#ff7854', F: '#ff7854',
    G: '#6de38b', V: '#6de38b',
    C: '#d5dde8'
  };

  /* 3.1 Tabla única de presentación para los 27 eventos del motor */
  const EVENT_TABLE = {
    cast:        { anim: 'showcase',    sfx: 'spell',   buzz: 10, duration: 750,  skippable: true },
    enter:       { anim: 'tokenMat',    sfx: 'summon',  buzz: 8,  duration: 650,  skippable: true },
    die:         { anim: 'leave',       sfx: 'shatter', buzz: 18, duration: 1100, skippable: true },
    dmg:         { anim: 'vfxSprite',   sfx: 'hit',     buzz: 14, duration: 550,  skippable: true },
    life:        { anim: 'lifelink',    sfx: 'heal',    buzz: 6,  duration: 480,  skippable: true },
    ctr:         { anim: 'counterOrb',  sfx: 'buff',    buzz: 6,  duration: 450,  skippable: true },
    pump:        { anim: 'pumpAura',    sfx: 'buff',    buzz: 6,  duration: 520,  skippable: true },
    trig:        { anim: 'trigPulse',   sfx: 'tap',     buzz: 5,  duration: 420,  skippable: true },
    counter:     { anim: 'cntBreak',    sfx: 'nope',    buzz: 16, duration: 680,  skippable: true },
    transform:   { anim: 'transform',   sfx: 'summon',  buzz: 12, duration: 700,  skippable: true },
    draw:        { anim: 'drawFlip',    sfx: 'draw',    buzz: 4,  duration: 420,  skippable: true },
    discard:     { anim: 'discardBurn', sfx: 'tap',     buzz: 4,  duration: 520,  skippable: true },
    mill:        { anim: 'millFan',     sfx: 'draw',    buzz: 0,  duration: 480,  skippable: true },
    exile:       { anim: 'leave',       sfx: 'void',    buzz: 12, duration: 1050, skippable: true },
    bounce:      { anim: 'fly',         sfx: 'draw',    buzz: 6,  duration: 580,  skippable: true },
    tap:         { anim: 'none',        sfx: 'tap',     buzz: 0,  duration: 180,  skippable: true },
    untap:       { anim: 'none',        sfx: 'none',    buzz: 0,  duration: 180,  skippable: true },
    strikes:     { anim: 'combatHit',   sfx: 'hit',     buzz: 20, duration: 650,  skippable: true },
    attack:      { anim: 'none',        sfx: 'attack',  buzz: 10, duration: 260,  skippable: true },
    blocks:      { anim: 'none',        sfx: 'tap',     buzz: 8,  duration: 260,  skippable: true },
    turn:        { anim: 'banner',      sfx: 'turn',    buzz: 8,  duration: 700,  skippable: true },
    phase:       { anim: 'none',        sfx: 'none',    buzz: 0,  duration: 140,  skippable: true },
    pts:         { anim: 'none',        sfx: 'buff',    buzz: 6,  duration: 300,  skippable: true },
    mana:        { anim: 'manaOrb',     sfx: 'tap',     buzz: 0,  duration: 360,  skippable: true },
    reveal:      { anim: 'none',        sfx: 'draw',    buzz: 0,  duration: 380,  skippable: true },
    tobottom:    { anim: 'toBottom',    sfx: 'draw',    buzz: 4,  duration: 450,  skippable: true },
    combatEnd:   { anim: 'none',        sfx: 'none',    buzz: 0,  duration: 140,  skippable: true },
    storm:       { anim: 'storm070',    sfx: 'spell',   buzz: 14, duration: 950,  skippable: true },
    copy:        { anim: 'copy070',     sfx: 'summon',  buzz: 12, duration: 1050, skippable: true },
    landfall:    { anim: 'landfall070', sfx: 'land',    buzz: 14, duration: 850,  skippable: true },
    proliferate: { anim: 'prolif070',   sfx: 'buff',    buzz: 10, duration: 700,  skippable: true },
    reanimate:   { anim: 'reanim070',   sfx: 'summon',  buzz: 14, duration: 900,  skippable: true }
  };

  function tf() { return typeof UI.tf === 'function' ? UI.tf() : 1; }
  function reduced() {
    try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }
  function isLight() {
    if (reduced()) return true;
    const p = typeof UI.fxProfile === 'function' ? UI.fxProfile() : null;
    return !!(p && (p.name === 'Ligero' || p.particles === 0));
  }
  function fxLayer() { return document.getElementById('fx'); }

  function buzzFor(eventType, scale) {
    const spec = EVENT_TABLE[eventType];
    if (!spec || !spec.buzz) return 0;
    const ms = Math.round(spec.buzz * (scale || 1));
    if (ms > 0 && typeof UI.buzz === 'function') UI.buzz(ms);
    return ms;
  }

  function sfxFor(eventType) {
    const spec = EVENT_TABLE[eventType];
    if (!spec || !spec.sfx || spec.sfx === 'none') return;
    if (UI.sfx && UI.sfx.on && !UI.fast && typeof UI.sfx.play === 'function') {
      UI.sfx.play(spec.sfx);
    }
  }

  function scheduleRemove(el, ms) {
    const wait = Math.max(20, Math.round(ms * tf()));
    setTimeout(() => { if (el && el.parentNode) el.remove(); }, wait);
  }

  function flyParticle(el, x1, y1, x2, y2, durMs, delayMs) {
    const layer = fxLayer();
    if (!layer) return;
    el.style.left = x1 + 'px';
    el.style.top = y1 + 'px';
    layer.appendChild(el);
    const dur = Math.max(30, Math.round(durMs * tf()));
    const del = Math.max(0, Math.round((delayMs || 0) * tf()));
    if (typeof el.animate === 'function') {
      try {
        const a = el.animate(
          [
            { transform: 'translate(-50%,-50%) scale(0.75)', opacity: 0.95 },
            { transform: `translate(calc(-50% + ${Math.round(x2 - x1)}px), calc(-50% + ${Math.round(y2 - y1)}px)) scale(1.05)`, opacity: 0.15 }
          ],
          { duration: dur, delay: del, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' }
        );
        Promise.resolve(a.finished).finally(() => { if (el.parentNode) el.remove(); });
      } catch (e) {
        scheduleRemove(el, durMs + (delayMs || 0));
      }
    }
    // Red de seguridad garantizada para cero fugas en #fx
    scheduleRemove(el, durMs + (delayMs || 0) + 80);
  }

  function rectCenter(r) {
    if (!r) return { x: 180, y: 300 };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /* 3.2 Impacto en combate: polvo, hit-stop (60-90ms), arrollar, toque mortal, vínculo vital */
  async function combatHit(hits, g, rectOfUid, rectOfAvatar) {
    const layer = fxLayer();
    if (!layer || !Array.isArray(hits) || !hits.length) return;
    const light = isLight();
    let maxDmg = 0;

    const CONTACT = 190 * (UI.present && UI.present.lungeScale ? UI.present.lungeScale() : 1);   // ms en que lunges() llega al objetivo
    for (const h of hits) {
      const dmg = Math.max(1, Number(h.n || h.dmg || 1));
      if (dmg > maxDmg) maxDmg = dmg;
      const fromRect = rectOfUid ? rectOfUid(h.from) : null;
      const toRect = h.to != null ? (rectOfUid ? rectOfUid(h.to) : null) : (rectOfAvatar ? rectOfAvatar(h.pl) : null);
      const fromPt = rectCenter(fromRect);
      const toPt = rectCenter(toRect);

      // Polvo al arrancar (salvo Ligero)
      if (!light && fromRect) {
        const dust = document.createElement('div');
        dust.className = 'fx-dust-e3';
        dust.style.left = fromPt.x + 'px';
        dust.style.top = fromPt.y + 'px';
        layer.appendChild(dust);
        scheduleRemove(dust, 340);
      }

      const src = g && typeof g.find === 'function' ? g.find(h.from) : null;
      const hasKw = kw => !!(src && g && typeof g.kw === 'function' && g.kw(src, kw));

      // Toque mortal: calavera breve
      if (!light && (h.dt || h.deathtouch || hasKw('deathtouch')) && toRect) {
        setTimeout(() => {
          const sk = document.createElement('div');
          sk.className = 'fx-deathtouch-e3';
          sk.textContent = '☠';
          sk.style.left = toPt.x + 'px';
          sk.style.top = toPt.y + 'px';
          layer.appendChild(sk);
          scheduleRemove(sk, 480);
        }, Math.round(CONTACT * tf()));
      }

      // Arrollar: chispas del exceso hacia el jugador defensor
      if (!light && (h.trample || hasKw('trample'))) {
        const defPl = src ? 1 - src.pl : (h.pl != null ? h.pl : 1);
        const defPt = rectCenter(rectOfAvatar ? rectOfAvatar(defPl) : null);
        for (let k = 0; k < 3; k++) {
          const sp = document.createElement('div');
          sp.className = 'fx-trample-e3';
          flyParticle(sp, toPt.x + (k - 1) * 10, toPt.y, defPt.x, defPt.y, 280, CONTACT + k * 35);
        }
      }

      // Vínculo vital: corazones al avatar propio
      if (!light && (h.lifelink || hasKw('lifelink'))) {
        const atkPl = src ? src.pl : 0;
        const atkPt = rectCenter(rectOfAvatar ? rectOfAvatar(atkPl) : null);
        for (let k = 0; k < 2; k++) {
          const ht = document.createElement('div');
          ht.className = 'fx-lifelink-e3';
          ht.textContent = '♥';
          flyParticle(ht, toPt.x, toPt.y, atkPt.x, atkPt.y, 320, CONTACT + k * 55);
        }
      }
    }

    // Vibración proporcional al daño (el congelado lo hace hitStop() en el contacto, desde lunges)
    buzzFor('strikes', Math.min(2, 0.7 + maxDmg * 0.18));
  }

  /* 3.2 Hit-stop real: en el instante del choque congela 60-90 ms todas las animaciones de #fx (la criatura que
   * embiste, cortes, impactos) y las reanuda. Omitido en Ligero/movimiento reducido y con daño < 2. */
  function hitStop(dmg) {
    const n = Number(dmg) || 0;
    if (isLight() || UI.fast || n < 2) return 0;
    const layer = fxLayer();
    if (!layer || typeof layer.getAnimations !== 'function') return 0;
    const ms = Math.min(90, 60 + n * 5);
    let anims = [];
    try { anims = layer.getAnimations({ subtree: true }).filter(a => a.playState === 'running'); } catch (e) { return 0; }
    for (const a of anims) { try { a.pause(); } catch (e) { /* ya terminada */ } }
    setTimeout(() => { for (const a of anims) { try { if (a.playState === 'paused') a.play(); } catch (e) { /* ya terminada */ } } }, ms);
    return ms;
  }

  /* 3.3 Golpe final: animate() reproduce el último lote a ~0,45× (UI.present.setSlow) y aquí se cierra con
   * viñeta y zoom suave (<= 900 ms, saltable). */
  async function finishingBlow(g) {
    if (!g || !g.s || g.s.winner === null) return false;
    const layer = fxLayer();
    const duel = document.getElementById('duel');
    if (isLight() || !layer) return false;

    const vig = document.createElement('div');
    vig.className = 'fx-finisher-vignette';
    layer.appendChild(vig);
    if (duel) duel.classList.add('finishing-blow-e3');
    buzzFor('die', 1.6);

    const durMs = 760;
    scheduleRemove(vig, durMs + 60);
    if (UI.present && typeof UI.present.wait === 'function') {
      await UI.present.wait(durMs);
    }
    if (duel) duel.classList.remove('finishing-blow-e3');
    if (vig.parentNode) vig.remove();
    return true;
  }

  /* 3.4 Captura de fuentes de maná sin girar antes de act() y disparo de orbes (máx. 8) */
  function captureMana(g) {
    if (!g || !g.P) return null;
    const untapped = [];
    for (const pl of [0, 1]) {
      for (const c of g.P(pl).field || []) {
        if (!c.tapped) untapped.push({ uid: c.uid, pl, id: c.id });
      }
    }
    const pool0 = Object.values(g.P(0).manaPool || {}).reduce((a, b) => a + b, 0);
    return { untapped, pool0 };
  }

  function spawnManaOrbs(beforeMana, g, rectOfUid, targetRect) {
    if (!beforeMana || !g || !fxLayer()) return 0;
    const C = MR.CARDS || {};
    const newlyTapped = [];
    for (const item of beforeMana.untapped) {
      const now = typeof g.find === 'function' ? g.find(item.uid) : null;
      if (now && now.tapped) newlyTapped.push(item);
    }
    if (!newlyTapped.length) return 0;

    const light = isLight();
    const layer = fxLayer();
    // Destino: la carta jugada (permanentes: su carta en la mano o la mano del rival) o el centro (hechizos).
    const targetX = targetRect ? targetRect.left + targetRect.width / 2 : (typeof window !== 'undefined' && window.innerWidth ? window.innerWidth / 2 : 188);
    const targetY = targetRect ? targetRect.top + targetRect.height / 2 : (typeof window !== 'undefined' && window.innerHeight ? window.innerHeight * 0.45 : 340);

    const capped = newlyTapped.slice(0, 8);
    let count = 0;
    for (let i = 0; i < capped.length; i++) {
      const item = capped[i];
      const d = C[item.id];
      const colKey = ((d && d.el) || 'C')[0];
      const color = MANA_COLOR[colKey] || '#ffd35a';
      const pt = rectCenter(rectOfUid ? rectOfUid(item.uid) : null);

      if (light) {
        const fl = document.createElement('div');
        fl.className = 'fx-mana-flash-e3';
        fl.style.setProperty('--orb-c', color);
        fl.style.left = pt.x + 'px';
        fl.style.top = pt.y + 'px';
        layer.appendChild(fl);
        scheduleRemove(fl, 250);
      } else {
        const orb = document.createElement('div');
        orb.className = 'fx-mana-orb-e3';
        orb.style.setProperty('--orb-c', color);
        flyParticle(orb, pt.x, pt.y, targetX, targetY, 260, i * 30);
        count++;
      }
    }
    return count;
  }

  /* 3.5 Robo con giro: la carta real de la mano vuela desde la biblioteca (flyFrom en ui-duel) mostrando su
   * reverso y gira a su cara a mitad del vuelo. Se llama para cada carta nueva de la mano. */
  let flipIndex = 0, flipReset = 0;
  function flipIn(node) {
    if (!node || isLight() || UI.fast || typeof node.animate !== 'function') return false;
    clearTimeout(flipReset);
    flipReset = setTimeout(() => { flipIndex = 0; }, 120);
    const delay = Math.round(flipIndex++ * 60 * tf());
    const back = document.createElement('div');
    back.className = 'fx-draw-back-e3';
    back.innerHTML = typeof UI.backHTML === 'function' ? UI.backHTML('') : '';
    node.appendChild(back);
    const dur = Math.max(60, Math.round(380 * tf()));
    try {
      node.animate([{ scale: '1 1' }, { scale: '0.02 1', offset: 0.5 }, { scale: '1 1' }], { duration: dur, delay, easing: 'ease-in-out' });
      back.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.501 }, { opacity: 0 }], { duration: dur, delay, fill: 'forwards' });
    } catch (e) { /* sin WAAPI */ }
    setTimeout(() => { if (back.parentNode) back.remove(); }, dur + delay + 40);
    return true;
  }

  /* Antiguo robo como partícula: ya no se usa (lo sustituye flipIn); se conserva para compatibilidad. */
  function animateDraws(fx, libRect, handRect) {
    if (isLight() || !fxLayer() || !Array.isArray(fx)) return 0;
    const draws = fx.filter(e => e.t === 'draw' && (e.pl === 0 || e.pl == null)).slice(0, 6);
    if (!draws.length) return 0;
    const from = rectCenter(libRect);
    const to = rectCenter(handRect);
    const backHtml = typeof UI.backHTML === 'function' ? UI.backHTML('small') : '';

    draws.forEach((_, idx) => {
      const card = document.createElement('div');
      card.className = 'fx-draw-flip-e3';
      card.innerHTML = backHtml;
      flyParticle(card, from.x, from.y, to.x + (idx - draws.length / 2) * 18, to.y, 320, idx * 60);
    });
    return draws.length;
  }

  /* 3.6 Contadores, materialización de fichas y aura de pump */
  function playBatch(fx, g, ctx) {
    if (!Array.isArray(fx) || !fx.length) return;
    const { beforeMana, rectOfUid, libRect, handRect, castTarget } = ctx || {};
    const layer = fxLayer();
    const light = isLight();

    if (beforeMana && fx.some(e => e.t === 'cast')) {
      spawnManaOrbs(beforeMana, g, rectOfUid, castTarget);
    }
    // El robo lo anima flipIn() sobre la carta real (ver ui-duel.js → animate).
    if (!layer) return;

    for (const e of fx) {
      if (e.t === 'ctr' && !light && !UI.fx070) {
        const tgt = rectCenter(rectOfUid ? rectOfUid(e.uid) : null);
        const src = e.src != null ? rectCenter(rectOfUid ? rectOfUid(e.src) : null) : { x: tgt.x, y: tgt.y - 42 };
        const orb = document.createElement('div');
        const n = Number(e.n || 1), neg = n < 0 || String(e.k || '').startsWith('-'), k = Math.abs(n) || 1;
        orb.className = 'fx-ctr-orb-e3' + (neg ? ' neg' : '');
        orb.textContent = neg ? `−${k}/−${k}` : `+${k}/+${k}`;
        flyParticle(orb, src.x, src.y, tgt.x, tgt.y, 300, 0);
        buzzFor('ctr');
      } else if (e.t === 'enter' && e.token && !light) {
        const pt = rectCenter(rectOfUid ? rectOfUid(e.uid) : null);
        const burst = document.createElement('div');
        burst.className = 'fx-token-mat-e3';
        burst.style.left = pt.x + 'px';
        burst.style.top = pt.y + 'px';
        layer.appendChild(burst);
        scheduleRemove(burst, 380);
      } else if (e.t === 'pump' && !light) {
        const r = rectOfUid ? rectOfUid(e.uid) : null;
        if (r) {
          const aura = document.createElement('div');
          aura.className = 'fx-pump-aura-e3';
          aura.style.left = r.left + 'px';
          aura.style.top = r.top + 'px';
          aura.style.width = r.width + 'px';
          aura.style.height = r.height + 'px';
          layer.appendChild(aura);
          scheduleRemove(aura, 400);
        }
      }
    }
  }

  UI.fxBus = {
    EVENT_TABLE,
    buzzFor,
    sfxFor,
    captureMana,
    spawnManaOrbs,
    combatHit,
    hitStop,
    flipIn,
    finishingBlow,
    animateDraws,
    playBatch
  };
})(window.MR = window.MR || {});
