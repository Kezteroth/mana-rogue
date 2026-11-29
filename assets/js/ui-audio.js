/* Mana Rogue (mejoras de UI sobre la v0.2.62) — Mezclador de audio (Master/Música/Efectos/Interfaz),
 * síntesis WebAudio mejorada (ADSR, reverb generada, variación ±3%, ducking, límite de voces),
 * silencio al perder foco y reproductor adaptativo listo para pistas .ogg offline. */
(function (MR) {
  'use strict';
  const UI = MR.UI || (MR.UI = {});

  const PREFIX = 'mana-rogue-vol-';
  const DEFAULTS = { master: 0.85, music: 0.55, sfx: 0.9, ui: 0.75 };
  const MAX_VOICES = 8;

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let uiGain = null;
  let reverbNode = null;
  let activeVoices = 0;
  let mutedByFocus = false;
  let currentScene = null;
  let musicSource = null;
  const musicBuffers = new Map();

  function readStorage(key, fallback) {
    try {
      if (typeof localStorage === 'undefined') return fallback;
      const v = localStorage.getItem(PREFIX + key);
      if (v == null) return fallback;
      const n = parseFloat(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(PREFIX + key, String(val));
    } catch (_) {}
  }

  const vols = {
    master: readStorage('master', DEFAULTS.master),
    music: readStorage('music', DEFAULTS.music),
    sfx: readStorage('sfx', DEFAULTS.sfx),
    ui: readStorage('ui', DEFAULTS.ui)
  };

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended' && !mutedByFocus) ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      uiGain = ctx.createGain();

      // Reverb ligera por convolución con impulso procedural (cero archivos externos)
      try {
        const len = Math.floor(ctx.sampleRate * 0.45);
        const buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * 0.22;
          }
        }
        reverbNode = ctx.createConvolver();
        reverbNode.buffer = buf;
        const wet = ctx.createGain();
        wet.gain.value = 0.22;
        sfxGain.connect(reverbNode);
        reverbNode.connect(wet);
        wet.connect(masterGain);
      } catch (_) {}

      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      uiGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      applyGains();
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function applyGains() {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const m = (mutedByFocus || (UI.sfx && UI.sfx.on === false)) ? 0 : vols.master;
    masterGain.gain.setTargetAtTime(m, now, 0.02);
    musicGain.gain.setTargetAtTime(vols.music, now, 0.04);
    sfxGain.gain.setTargetAtTime(vols.sfx, now, 0.02);
    uiGain.gain.setTargetAtTime(vols.ui, now, 0.02);
  }

  function setVolume(channel, value) {
    if (!(channel in vols)) return;
    const clamped = Math.max(0, Math.min(1, Number(value)));
    vols[channel] = Number.isFinite(clamped) ? clamped : DEFAULTS[channel];
    writeStorage(channel, vols[channel]);
    applyGains();
  }

  function getVolumes() {
    return { ...vols };
  }

  function duckMusic(ms = 320) {
    if (!ctx || !musicGain || mutedByFocus) return;
    const now = ctx.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setTargetAtTime(vols.music * 0.42, now, 0.02);
    musicGain.gain.setTargetAtTime(vols.music, now + ms / 1000, 0.14);
  }

  function jitter(freq) {
    return freq * (0.97 + Math.random() * 0.06); // ±3% anti-fatiga
  }

  function playTone(ac, dest, type, f0, f1, dur, gainPeak, delay = 0) {
    if (activeVoices >= MAX_VOICES) return;
    activeVoices++;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(jitter(f0), t0);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(24, jitter(f1)), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest);
    osc.onended = () => { activeVoices = Math.max(0, activeVoices - 1); };
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playNoise(ac, dest, filterType, freq, dur, gainPeak, delay = 0) {
    if (activeVoices >= MAX_VOICES) return;
    activeVoices++;
    const t0 = ac.currentTime + delay;
    const len = Math.max(128, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(jitter(freq), t0);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.onended = () => { activeVoices = Math.max(0, activeVoices - 1); };
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // El interruptor «Sonido» del juego (UI.sfx.on) y el modo de pruebas rápidas mandan sobre todo el audio.
  const soundOff = () => !!(UI.fast || (UI.sfx && UI.sfx.on === false));

  /* Salida compartida para los sonidos de siempre (UI.sfx de ui-core.js): así el mezclador y el
   * silencio al perder el foco también les afectan y solo hay un AudioContext. */
  function output(channel) {
    const ac = ensureContext();
    if (!ac) return null;
    return { ctx: ac, node: channel === 'ui' ? uiGain : sfxGain };
  }

  function playVfx(vfx, amount) {
    if (soundOff()) return;
    const ac = ensureContext();
    if (!ac || mutedByFocus || vols.master <= 0 || vols.sfx <= 0) return;
    const heavy = (amount || 0) >= 4;
    if (heavy) duckMusic(360);

    if (vfx === 'lightning') {
      playNoise(ac, sfxGain, 'bandpass', 2800, 0.14, 0.34, 0);
      playTone(ac, sfxGain, 'sawtooth', 980, 140, 0.16, 0.24, 0.01);
      playNoise(ac, sfxGain, 'highpass', 4200, 0.18, 0.18, 0.05);
      UI.buzz?.(heavy ? 35 : 20);
    } else if (vfx === 'bite') {
      playTone(ac, sfxGain, 'triangle', 220, 62, 0.14, 0.36, 0);
      playNoise(ac, sfxGain, 'bandpass', 1200, 0.12, 0.32, 0.02);
      playTone(ac, sfxGain, 'sawtooth', 160, 48, 0.13, 0.22, 0.04);
      UI.buzz?.(heavy ? 40 : 25);
    } else if (vfx === 'shadow') {
      playTone(ac, sfxGain, 'sine', 310, 95, 0.28, 0.28, 0);
      playTone(ac, sfxGain, 'triangle', 155, 72, 0.32, 0.22, 0.03);
      playNoise(ac, sfxGain, 'lowpass', 700, 0.25, 0.18, 0);
      UI.buzz?.(22);
    } else {
      // fire / default arcane blast
      playNoise(ac, sfxGain, 'lowpass', 1400, 0.22, 0.34, 0);
      playTone(ac, sfxGain, 'sawtooth', 260, 58, 0.2, 0.26, 0);
      UI.buzz?.(heavy ? 38 : 22);
    }
  }

  function playEvent(kind) {
    if (soundOff()) return;
    const ac = ensureContext();
    if (!ac || mutedByFocus || vols.master <= 0 || vols.sfx <= 0) return;
    if (kind === 'counter') {
      playTone(ac, sfxGain, 'triangle', 880, 320, 0.18, 0.24, 0);
      playNoise(ac, sfxGain, 'highpass', 3200, 0.14, 0.22, 0.02);
    } else if (kind === 'transform') {
      playTone(ac, sfxGain, 'sine', 240, 640, 0.28, 0.22, 0);
      playTone(ac, sfxGain, 'triangle', 360, 960, 0.26, 0.14, 0.05);
    }
  }

  /**
   * Reproductor adaptativo opcional para pistas .ogg locales en assets/audio/music/.
   * Si la pista aún no existe en disco, falla silenciosamente sin errores de consola.
   */
  let unlocked = false;
  let activeDeck = null; // { src, gain, scene }
  let tensionGain = null;
  let tensionOn = false;
  let lastCrossfade = null;

  function unlock() {
    unlocked = true;
    const ac = ensureContext();
    if (ac && ac.state === 'suspended' && typeof ac.resume === 'function') {
      try { ac.resume(); } catch (_) {}
    }
    if (currentScene && (!activeDeck || activeDeck.scene !== currentScene)) {
      const sc = currentScene;
      currentScene = null;
      setScene(sc);
    }
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    const onFirst = () => { unlock(); };
    document.addEventListener('pointerdown', onFirst, { once: true, passive: true });
    document.addEventListener('keydown', onFirst, { once: true, passive: true });
  }

  /* Manifiesto de pistas (assets/audio/music/manifest.json): solo se piden archivos que existen, así no hay
   * errores 404 en la consola por cada cambio de pantalla. Si no hay manifiesto, se intenta cargar como antes. */
  let manifest;   // undefined = sin leer · null = no disponible · Set = pistas declaradas
  async function trackAvailable(name) {
    if (manifest === undefined) {
      manifest = null;
      try {
        const res = typeof fetch === 'function' ? await fetch('audio/music/manifest.json') : null;
        if (res && res.ok) { const j = JSON.parse(typeof res.text === 'function' ? await res.text() : new TextDecoder().decode(await res.arrayBuffer())); manifest = new Set(Array.isArray(j.tracks) ? j.tracks : []); }
      } catch (_) { manifest = null; }
    }
    return manifest === null || manifest.has(name);
  }
  async function loadBuffer(ac, name) {
    const url = 'audio/music/' + name + '.ogg';
    let buf = musicBuffers.get(url);
    if (buf) return buf;
    const res = await fetch(url);
    if (!res.ok) return null;
    buf = await ac.decodeAudioData(await res.arrayBuffer());
    musicBuffers.set(url, buf);
    return buf;
  }
  let tensionSrc = null;
  function stopTension() {
    if (tensionSrc) { try { tensionSrc.stop(); } catch (_) {} tensionSrc = null; }
    tensionGain = null;
  }
  /* Capa de tensión de los duelos: «<escena>_tension» o «duel_tension», mismo tempo y duración que la base,
   * arrancada a la vez para que vaya sincronizada; setTension() solo sube o baja su volumen. */
  async function startTension(ac, sceneName, startAt) {
    stopTension();
    if (!/^(duel|elite|boss)/.test(sceneName)) return;
    const name = (await trackAvailable(sceneName + '_tension')) && manifest ? sceneName + '_tension' : 'duel_tension';
    if (!(await trackAvailable(name))) return;
    try {
      const buf = await loadBuffer(ac, name);
      if (!buf || currentScene !== sceneName) return;
      const g = ac.createGain();
      g.gain.setValueAtTime(tensionOn ? 0.85 : 0.0001, ac.currentTime || 0);
      g.connect(musicGain);
      const src = ac.createBufferSource();
      src.buffer = buf; src.loop = true; src.connect(g);
      const offset = activeDeck && activeDeck.src && activeDeck.src.buffer ? Math.max(0, ((ac.currentTime || 0) - startAt) % activeDeck.src.buffer.duration) : 0;
      src.start(0, offset);
      tensionSrc = src; tensionGain = g;
    } catch (_) { stopTension(); }
  }

  async function setScene(sceneName, opts) {
    if (!sceneName) return false;
    if (currentScene === sceneName && activeDeck && activeDeck.scene === sceneName) return true;
    currentScene = sceneName;
    if (!unlocked) return false; // 4.6: nunca suena antes del primer toque del usuario
    if (UI.sfx && UI.sfx.on === false) return false;
    const ac = ensureContext();
    if (!ac || typeof fetch !== 'function') return false;
    const fadeSec = Math.max(0.2, Math.min(2.0, (opts && opts.fadeSec) || 1.2));
    try {
      if (!(await trackAvailable(sceneName))) return false;
      const buf = await loadBuffer(ac, sceneName);
      if (!buf) return false;
      if (currentScene !== sceneName) return false;
      const now = ac.currentTime || 0;
      const inGain = ac.createGain();
      inGain.gain.setValueAtTime(0.0001, now);
      inGain.gain.linearRampToValueAtTime(1, now + fadeSec);
      inGain.connect(musicGain);

      const srcNode = ac.createBufferSource();
      srcNode.buffer = buf;
      srcNode.loop = true;
      srcNode.connect(inGain);
      srcNode.start(0);

      const prev = activeDeck;
      activeDeck = { src: srcNode, gain: inGain, scene: sceneName };
      lastCrossfade = { from: prev ? prev.scene : null, to: sceneName, fadeSec };

      if (prev && prev.gain) {
        try {
          prev.gain.gain.setValueAtTime(prev.gain.gain.value || 1, now);
          prev.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
          setTimeout(() => { try { prev.src.stop(); } catch (_) {} }, Math.round(fadeSec * 1000) + 60);
        } catch (_) {}
      }
      musicSource = srcNode;
      startTension(ac, sceneName, now);
      return true;
    } catch (_) {
      return false;
    }
  }

  function setTension(on) {
    tensionOn = !!on;
    if (!unlocked || (UI.sfx && UI.sfx.on === false)) return false;
    const ac = ensureContext();
    if (!ac || !tensionGain) return tensionOn;
    const now = ac.currentTime || 0;
    try {
      tensionGain.gain.setValueAtTime(tensionGain.gain.value || 0.0001, now);
      tensionGain.gain.linearRampToValueAtTime(tensionOn ? 0.85 : 0.0001, now + 0.6);
    } catch (_) {}
    return tensionOn;
  }

  function playFanfare(kind) {
    if (!unlocked || (UI.sfx && UI.sfx.on === false) || UI.fast) return false;
    const ac = ensureContext();
    if (!ac) return false;
    duckMusic(900);
    const notes = kind === 'victory' ? [392, 493.88, 587.33, 783.99] : [329.63, 293.66, 246.94, 196];
    notes.forEach((freq, i) => {
      playTone(ac, musicGain || ac.destination, 'triangle', freq, freq * 1.005, 0.24, 0.14, i * 0.11);
    });
    return true;
  }

  function renderMixerHTML() {
    const row = (k, label, off) => {
      const pct = Math.round(vols[k] * 100);
      return `<label${off ? ' class="off" title="Todavía no hay pistas de música en assets/audio/music/"' : ''}><span>${label}</span><input type="range" min="0" max="100" value="${pct}" data-vol063="${k}"${off ? ' disabled' : ''}><span data-vol063-lbl="${k}">${off ? '—' : pct + '%'}</span></label>`;
    };
    const musicReady = musicBuffers.size > 0;
    return `<div class="audio-mixer-063">${row('master', 'General')}${row('music', 'Música', !musicReady)}${row('sfx', 'Efectos')}${row('ui', 'Interfaz')}</div>`;
  }

  // Silencio automático al perder el foco (visibilitychange / pausa de Android WebView)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      mutedByFocus = !!document.hidden;
      applyGains();
      if (ctx) {
        if (mutedByFocus && ctx.state === 'running') ctx.suspend().catch(() => {});
        else if (!mutedByFocus && ctx.state === 'suspended') ctx.resume().catch(() => {});
      }
    });
    document.addEventListener('input', ev => {
      const el = ev.target;
      if (!el || !el.dataset || !el.dataset.vol063) return;
      const ch = el.dataset.vol063;
      const pct = Math.max(0, Math.min(100, parseInt(el.value, 10) || 0));
      setVolume(ch, pct / 100);
      const lbl = el.parentElement && el.parentElement.querySelector(`[data-vol063-lbl="${ch}"]`);
      if (lbl) lbl.textContent = pct + '%';
    });
  }

  // El interruptor «Sonido» (UI.sfx.on) también apaga la música y los sonidos en curso: se reaplican las ganancias.
  if (UI.sfx && !Object.getOwnPropertyDescriptor(UI.sfx, 'on')?.set) {
    let on = UI.sfx.on !== false;
    Object.defineProperty(UI.sfx, 'on', { configurable: true, enumerable: true, get: () => on, set: v => { on = !!v; applyGains(); } });
  }

  UI.audio = {
    setVolume,
    getVolumes,
    playVfx,
    playEvent,
    output,
    setScene,
    duckMusic,
    renderMixerHTML,
    unlock,
    isUnlocked: () => unlocked,
    setTension,
    isTensionOn: () => tensionOn,
    playFanfare,
    getLastCrossfade: () => lastCrossfade,
    isMutedByFocus: () => mutedByFocus
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
