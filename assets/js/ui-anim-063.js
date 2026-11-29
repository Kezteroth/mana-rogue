/* Mana Rogue (mejoras de UI sobre la v0.2.62) — VFX ilustrados de daño (rayo, mordida/zarpazo, fuego, sombra),
 * hit-stop de combate, salto de showcase, pulso de disparos, transformación 3D y pila visible.
 * Regla estricta: solo lee eventos del motor (g.takeFx()); nunca modifica g.s. */
(function (MR) {
  'use strict';
  const UI = MR.UI || (MR.UI = {});
  const C = MR.CARDS || {};

  const VFX_ART = {
    lightning: 'art/vfx/vfx_lightning.webp',
    bite: 'art/vfx/vfx_bite.webp',
    fire: 'art/vfx/vfx_fire.webp',
    shadow: 'art/vfx/vfx_shadow.webp'
  };

  const LIGHTNING_RE = /\b(lightning|bolt|shock|spark|chain|thunder|storm|static|electro|rayo|relámpago|descarga)\b/i;
  const BITE_RE = /\b(bite|fight|punch|collision|might|bushwhack|clash|claw|fang|ram|stomp|smash|mordida|lucha|zarpazo|garra|colisión)\b/i;
  const SHADOW_RE = /\b(drain|blood|soul|grasp|doom|death|konrad|artist|cutthroat|curse|sign in blood|feed|night|necro|shadow|sombra|sangre|alma)\b/i;
  const FIRE_RE = /\b(fire|flame|pyro|burn|warstorm|ignition|fury|blaze|inferno|meteor|volcanic|tremor|fuego|llama|ceniza)\b/i;

  let lastContext = { vfx: 'fire', color: 'F', cardId: null };
  let preloaded = false;

  function reducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // UI.tf() no recibe la duración: devuelve el factor de velocidad (1 normal, 1.5 pausada, 0.05 en pruebas rápidas).
  function scaleMs(ms) {
    const k = typeof UI.tf === 'function' ? Number(UI.tf()) : 1;
    return Math.max(40, Math.round(ms * (Number.isFinite(k) && k > 0 ? k : 1)));
  }

  function fxTier() {
    if (reducedMotion()) return 'light';
    if (typeof UI.fxProfile === 'function') {
      // UI.fxProfile() devuelve el objeto del perfil ({ name, particles, … }), no un texto.
      const p = UI.fxProfile(), name = typeof p === 'string' ? p : p && p.name;
      if (name === 'light' || name === 'Ligero' || (p && p.particles === 0)) return 'light';
      if (name === 'full' || name === 'Completo') return 'full';
    }
    return 'normal';
  }

  function preloadSprites() {
    if (preloaded || typeof Image === 'undefined') return;
    preloaded = true;
    for (const src of Object.values(VFX_ART)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    }
  }

  /**
   * Clasifica el estilo visual de un daño a partir de la carta, evento o color.
   * Devuelve 'lightning' | 'bite' | 'fire' | 'shadow'.
   */
  function classifyDamageVfx(cardId, nameHint, cause) {
    const d = cardId && C[cardId];
    const label = [d?.name, d?.id, nameHint].filter(Boolean).join(' ');
    if (LIGHTNING_RE.test(label)) return 'lightning';
    if (BITE_RE.test(label) || cause === 'fight' || cause === 'bite') return 'bite';
    if (SHADOW_RE.test(label) || cause === 'lose') return 'shadow';
    if (FIRE_RE.test(label)) return 'fire';
    const el = (d && d.el) || '';
    if (el.includes('V')) return 'bite';
    if (el.includes('N')) return 'shadow';
    if (el.includes('M')) return 'lightning';
    if (el.includes('F')) return 'fire';
    return cause === 'combat' ? 'bite' : 'fire';
  }

  /**
   * Registra el contexto del lote actual de eventos (sin mutar g.s).
   */
  function observeBatch(fx, g) {
    preloadSprites();
    if (!Array.isArray(fx)) return;
    for (const e of fx) {
      if (e.t === 'cast' && e.id) {
        lastContext = { vfx: classifyDamageVfx(e.id, C[e.id]?.name, null), color: C[e.id]?.el || '', cardId: e.id };
      } else if (e.t === 'trig' && (e.name || e.uid)) {
        const perm = g && e.uid != null && typeof g.find === 'function' ? g.find(e.uid) : null;
        const cid = perm ? perm.id : null;
        lastContext = { vfx: classifyDamageVfx(cid, e.name, null), color: (cid && C[cid]?.el) || '', cardId: cid };
      } else if (e.t === 'strikes') {
        lastContext = { vfx: 'bite', color: 'V', cardId: null };
      }
    }
    updateStackPill(g);
  }

  /**
   * Muestra el sprite VFX ilustrado sobre el rectángulo objetivo y limpia el nodo al terminar.
   * Devuelve true si se renderizó el sprite (reemplazando la bolita de luces).
   */
  function spawnDamageVfx(rect, kind, opts) {
    if (typeof document === 'undefined' || !rect || !rect.width) return false;
    const layer = (opts && opts.layer) || document.getElementById('fx');
    if (!layer) return false;

    const tier = fxTier();
    if (layer.querySelectorAll('.fx-vfx-sprite').length >= (tier === 'full' ? 6 : 4)) return false;

    const vfx = (opts && opts.vfx) ||
      (kind === 'combat' ? 'bite' : (kind === 'face' && lastContext.vfx) || lastContext.vfx || 'fire');
    const src = VFX_ART[vfx] || VFX_ART.fire;

    const baseSize = Math.max(92, Math.min(210, Math.max(rect.width, rect.height) * (vfx === 'lightning' ? 1.55 : 1.4)));
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const wrap = document.createElement('div');
    wrap.className = 'fx-vfx-sprite';
    wrap.dataset.vfx = vfx;
    wrap.dataset.kind = kind || 'spell';
    wrap.style.left = cx + 'px';
    wrap.style.top = cy + 'px';
    wrap.style.width = baseSize + 'px';
    wrap.style.height = baseSize + 'px';

    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.decoding = 'async';
    wrap.appendChild(img);
    layer.appendChild(wrap);

    const dur = scaleMs(tier === 'light' ? 240 : vfx === 'lightning' ? 380 : 440);

    // Reproducir SFX temático si el mezclador 063 está activo
    if (UI.audio && typeof UI.audio.playVfx === 'function') {
      UI.audio.playVfx(vfx, opts && opts.amount);
    }

    const keyframes = vfx === 'lightning'
      ? [
          { opacity: 0, transform: 'translate(-50%, -62%) scale(0.75) rotate(-6deg)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1.12) rotate(0deg)', offset: 0.22 },
          { opacity: 0.92, transform: 'translate(-50%, -50%) scale(1.04) rotate(2deg)', offset: 0.55 },
          { opacity: 0, transform: 'translate(-50%, -46%) scale(1.18) rotate(3deg)' }
        ]
      : vfx === 'bite'
      ? [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.28) rotate(-4deg)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(0.94) rotate(0deg)', offset: 0.24 },
          { opacity: 0.95, transform: 'translate(-50%, -50%) scale(1.05) rotate(2deg)', offset: 0.58 },
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.14) rotate(4deg)' }
        ]
      : vfx === 'shadow'
      ? [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(0.55) rotate(-25deg)' },
          { opacity: 0.96, transform: 'translate(-50%, -50%) scale(1.06) rotate(8deg)', offset: 0.35 },
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.22) rotate(28deg)' }
        ]
      : [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(0.45)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1.12)', offset: 0.28 },
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.3)' }
        ];

    const cleanup = () => { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); };

    if (typeof wrap.animate === 'function' && !reducedMotion()) {
      const a = wrap.animate(keyframes, { duration: dur, easing: 'cubic-bezier(.18,.86,.24,1)', fill: 'forwards' });
      a.onfinish = cleanup;
      a.oncancel = cleanup;
      setTimeout(cleanup, dur + 120);
    } else {
      setTimeout(cleanup, Math.min(dur, 180));
    }
    return true;
  }

  /**
   * Pulso visual sobre la carta fuente de un disparo o transformación 3D o ruptura de contrahechizo.
   */
  function playEventFx(e, rectOf) {
    if (typeof document === 'undefined' || reducedMotion()) return;
    const layer = document.getElementById('fx');
    if (!layer || typeof rectOf !== 'function') return;

    if (e.t === 'trig' && e.uid != null) {
      const r = rectOf(e.uid);
      if (!r || !r.width) return;
      const p = document.createElement('div');
      p.className = 'fx-trig-pulse';
      p.style.left = r.left + 'px';
      p.style.top = r.top + 'px';
      p.style.width = r.width + 'px';
      p.style.height = r.height + 'px';
      layer.appendChild(p);
      const dur = scaleMs(320);
      const rm = () => { if (p.parentNode) p.parentNode.removeChild(p); };
      if (typeof p.animate === 'function') {
        const a = p.animate([
          { opacity: 0.9, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(1.16)' }
        ], { duration: dur, easing: 'ease-out', fill: 'forwards' });
        a.onfinish = rm;
        setTimeout(rm, dur + 80);
      } else setTimeout(rm, 150);
    } else if (e.t === 'counter') {
      const cx = (typeof window !== 'undefined' ? window.innerWidth : 375) / 2;
      const cy = (typeof window !== 'undefined' ? window.innerHeight : 812) * 0.44;
      const b = document.createElement('div');
      b.className = 'fx-counter-break';
      b.style.left = cx + 'px';
      b.style.top = cy + 'px';
      layer.appendChild(b);
      const dur = scaleMs(360);
      const rm = () => { if (b.parentNode) b.parentNode.removeChild(b); };
      if (typeof b.animate === 'function') {
        const a = b.animate([
          { opacity: 1, transform: 'translate(-50%, -50%) scale(0.5)' },
          { opacity: 0.9, transform: 'translate(-50%, -50%) scale(1.15)', offset: 0.45 },
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.55)' }
        ], { duration: dur, easing: 'ease-out', fill: 'forwards' });
        a.onfinish = rm;
        setTimeout(rm, dur + 80);
      } else setTimeout(rm, 150);
      UI.audio?.playEvent?.('counter');
    } else if (e.t === 'transform' && e.uid != null) {
      const node = document.querySelector(`[data-k="c${e.uid}"]`);
      if (node && typeof node.animate === 'function') {
        node.animate([
          { transform: 'perspective(520px) rotateY(0deg) scale(1)' },
          { transform: 'perspective(520px) rotateY(90deg) scale(1.08)', offset: 0.5 },
          { transform: 'perspective(520px) rotateY(0deg) scale(1)' }
        ], { duration: scaleMs(380), easing: 'ease-in-out' });
      }
      UI.audio?.playEvent?.('transform');
    }
  }

  /**
   * Indicador no intrusivo de la pila cuando hay hechizos pendientes de resolver.
   */
  function updateStackPill(g) {
    if (typeof document === 'undefined' || !g || !g.s) return;
    let pill = document.getElementById('stack-pill-063');
    const stack = Array.isArray(g.s.stack) ? g.s.stack : [];
    if (!stack.length) {
      if (pill) pill.hidden = true;
      return;
    }
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'stack-pill-063';
      // Dentro de #duel: desaparece con la pantalla del duelo al salir (no queda sobre el mapa o el menú).
      (document.getElementById('duel') || document.body).appendChild(pill);
    }
    const top = stack[stack.length - 1];
    const topName = (top?.card?.id && C[top.card.id]?.name) || 'Hechizo';
    pill.textContent = `Pila (${stack.length}): ${topName}`;
    pill.hidden = false;
  }

  /**
   * Permite tocar el showcase grande para saltarlo al instante.
   */
  function makeSkippable(nodes, onSkip) {
    let done = false;
    const trigger = () => {
      if (done) return;
      done = true;
      // Al terminar (por toque o por tiempo) deja de capturar toques mientras se desvanece.
      for (const n of nodes) if (n) { n.removeEventListener('pointerdown', trigger); n.classList.remove('skippable-063'); }
      if (typeof onSkip === 'function') onSkip();
    };
    for (const n of nodes) {
      if (!n) continue;
      n.classList.add('skippable-063');
      n.addEventListener('pointerdown', trigger, { once: true });
    }
    return trigger;
  }

  UI.anim063 = {
    VFX_ART,
    classifyDamageVfx,
    observeBatch,
    spawnDamageVfx,
    playEventFx,
    updateStackPill,
    makeSkippable,
    scaleMs,
    getLastContext: () => ({ ...lastContext })
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
