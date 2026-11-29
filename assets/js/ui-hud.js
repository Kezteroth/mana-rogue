/* Mana Rogue — capa de HUD y animaciones de lectura del duelo (v0.2.62).
 *
 * Solo lee el estado del motor: nunca cambia reglas ni partidas guardadas. ui-duel.js la llama con
 * UI.hud?.x(), así que si este archivo falta el duelo funciona igual que antes.
 *
 *  · Contador de vida que rueda hasta el valor nuevo.
 *  · Previsión de daño de combate sobre la insignia de vida y aviso de daño letal.
 *  · Pista contextual bajo la barra de fases (fija mientras el jugador debe decidir algo).
 *  · Viñeta de vida baja y destellos de pantalla al recibir daño o curarse.
 *  · Contadores de zonas que rebotan al cambiar y biblioteca en peligro.
 *  · Barra de maná libre, indicador de «rival pensando» y destello al cambiar de fase.
 *  · Cierre del duelo: confeti dorado en la victoria, tablero apagado en la derrota.
 *
 * Arte opcional: las imágenes de assets/art/hud/ se activan al añadir su clave a HUD_ART_READY.
 * Hasta entonces todo se dibuja con CSS y no se pide ningún archivo inexistente.
 */
(function (MR) {
  'use strict';
  const UI = MR.UI;
  if (!UI) return;
  const $ = UI.$, esc = UI.esc;

  /* ── arte opcional (ver docs/PROMPTS-HUD-v0.2.62.md) ── */
  const HUD_ART = {
    mana_bar: 'art/hud/mana_bar.webp',
    hint_plate: 'art/hud/hint_plate.webp',
    lethal_icon: 'art/hud/lethal_icon.webp',
    incoming_icon: 'art/hud/incoming_icon.webp',
    thinking_bubble: 'art/hud/thinking_bubble.webp',
    vignette_low: 'art/hud/vignette_low.webp',
    phase_flash: 'art/hud/phase_flash.webp'
  };
  // Añade aquí cada clave cuando su imagen ya esté en assets/art/hud/.
  const HUD_ART_READY = ['mana_bar', 'hint_plate', 'lethal_icon', 'incoming_icon', 'thinking_bubble', 'vignette_low', 'phase_flash'];
  for (const key of HUD_ART_READY) {
    if (!HUD_ART[key]) continue;
    // URL absoluta: un url() relativo dentro de una variable se resolvería contra css/hud.css.
    const artUrl = new URL(HUD_ART[key], document.baseURI).href;
    document.documentElement.style.setProperty('--hud-art-' + key.replace(/_/g, '-'), `url("${artUrl}")`);
    document.documentElement.classList.add('hud-art-' + key.replace(/_/g, '-'));
  }
  if (UI.art && MR.ART) for (const key of HUD_ART_READY) if (HUD_ART[key]) MR.ART['hud.' + key] = HUD_ART[key];

  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const light = () => reduced() || (UI.fxProfile && UI.fxProfile().particles === 0);
  const tf = () => (UI.tf ? UI.tf() : 1);

  const H = { session: 0, zones: {}, phaseKey: '', hint: '', hintUrgent: false, hintT: 0, mana: null, rolls: new Map(), rollTo: new Map(), libTitle: {} };

  function restart(node, cls) {
    if (!node) return;
    node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls);
  }

  /* ── montaje: piezas fijas que ui-duel no conoce ── */
  function mount(g) {
    H.session++;
    Object.assign(H, { zones: {}, phaseKey: '', hint: '', mana: null });
    clearTimeout(H.hintT);
    for (const r of H.rolls.values()) cancelAnimationFrame(r);
    H.rolls.clear(); H.rollTo.clear(); H.libTitle = {}; H.hintUrgent = false;
    const duel = $('#duel'); if (!duel) return;
    for (const i of [0, 1]) {
      const life = $('#life' + i);
      if (life && !life.querySelector('.hud-incoming')) life.insertAdjacentHTML('beforeend', '<span class="hud-incoming" hidden></span>');
    }
    if (!$('#hud-hint')) $('#mid')?.insertAdjacentHTML('beforeend', '<div id="hud-hint" role="status" aria-live="polite"></div>');
    if (!duel.querySelector('.hud-vig-low')) duel.insertAdjacentHTML('beforeend', '<div class="hud-vig hud-vig-low" aria-hidden="true"></div><div class="hud-vig hud-vig-flash" aria-hidden="true"></div>');
  }

  /* ── vida: el número rueda hasta el valor nuevo ── */
  function life(i, el, value) {
    if (!el) return;
    const target = Number(value), shown = parseInt(el.textContent, 10);
    if (el.textContent === '' || !Number.isFinite(shown) || light() || UI.fast) {
      if (el.textContent !== String(target)) el.textContent = String(target);
      return;
    }
    if (H.rolls.has(el) && H.rollTo.get(el) === target) return;   // ya rueda hacia ese valor
    if (shown === target && !H.rolls.has(el)) return;
    const prev = H.rolls.get(el); if (prev) cancelAnimationFrame(prev);
    H.rollTo.set(el, target);
    const from = shown, dur = Math.min(900, 260 + Math.abs(target - from) * 45) * tf(), t0 = performance.now();
    const box = el.closest('.life');
    if (box && target !== from) restart(box, target < from ? 'hud-life-down' : 'hud-life-up');
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      const v = Math.round(from + (target - from) * e);
      if (el.textContent !== String(v)) el.textContent = String(v);
      if (k < 1) H.rolls.set(el, requestAnimationFrame(step));
      else { H.rolls.delete(el); H.rollTo.delete(el); restart(el, 'pop'); }
    };
    H.rolls.set(el, requestAnimationFrame(step));
  }

  /* ── previsión de daño de combate ── */
  function attackPower(g, uids, blocked) {
    let dmg = 0, n = 0;
    for (const u of uids) {
      if (blocked.has(String(u))) continue;
      const c = g.find(u); if (!c) continue;
      let p = 0; try { p = Math.max(0, g.stats(c).p); } catch (e) { p = 0; }
      let dbl = false; try { dbl = !!(g.kw && g.kw(c, 'double')); } catch (e) { dbl = false; }
      // c.struck: ya hizo daño en el paso de primer golpe (el doble golpe aún pega una vez más).
      dmg += c.struck ? (dbl ? p : 0) : (dbl ? p * 2 : p); n++;
    }
    return { dmg, n };
  }
  function incoming(g, D) {
    const s = g.s;
    if (s.winner !== null || s.pending) return null;
    const exact = UI.combatPreview?.incomingForHud ? UI.combatPreview.incomingForHud(g, D) : null;
    if (exact) return exact;
    const blocked = new Set();
    for (const map of [s.blocks || {}, (D.sel && D.sel.blocks) || {}]) for (const [k, v] of Object.entries(map)) if (v && v.length) blocked.add(String(k));
    if (s.phase === 'combat' && s.attackers.length) {
      const r = attackPower(g, s.attackers, blocked);
      return { def: 1 - s.active, ...r, preview: false };
    }
    const sel = (D.sel && D.sel.atk) || [];
    if (s.active === 0 && sel.length && (s.phase === 'main1' || (s.phase === 'combat' && s.step === 'attack'))) {
      return { def: 1, ...attackPower(g, sel, new Set()), preview: true };
    }
    return null;
  }
  function syncIncoming(g, D) {
    const inc = incoming(g, D);
    for (const i of [0, 1]) {
      const box = $('#life' + i), tag = box && box.querySelector('.hud-incoming'); if (!tag) continue;
      const on = !!inc && inc.def === i && inc.dmg > 0;
      const lethal = on && inc.dmg >= g.P(i).life;
      box.classList.toggle('hud-lethal', lethal);
      tag.hidden = !on;
      if (!on) { tag.dataset.v = ''; continue; }
      const html = lethal
        ? `<b class="hud-lethal-ico" aria-hidden="true"></b>LETAL`
        : `${inc.preview ? '⚔' : '−'}${inc.dmg}`;
      tag.classList.toggle('lethal', lethal);
      tag.classList.toggle('preview', inc.preview);
      if (tag.dataset.v !== html) { tag.dataset.v = html; tag.innerHTML = html; restart(tag, 'hud-tag-in'); }
      tag.title = lethal
        ? (i === 0 ? 'Si no bloqueas, este ataque te deja sin vidas' : 'Este ataque puede ganar la partida')
        : (inc.preview ? `Daño si nadie bloquea: ${inc.dmg}` : `Daño de combate sin bloquear: ${inc.dmg}`);
    }
  }

  /* ── pista contextual ── */
  function urgentHint(g, D) {
    const s = g.s;
    if (s.winner !== null) return false;
    if (D.tg) return true;
    if (s.pending && s.pending.pl === 0) return true;
    if (s.phase === 'discard' && s.active === 0) return true;
    if (s.phase === 'combat' && s.active === 1 && s.step === 'block') return true;
    if (s.phase === 'combat' && s.active === 0 && s.step === 'attack') return true;
    return false;
  }
  function syncHint(g, D) {
    const el = $('#hud-hint'); if (!el) return;
    const text = D.hint || '';
    const urgent = urgentHint(g, D);
    el.classList.toggle('urgent', urgent);
    el.classList.toggle('foe', g.s.active === 1 && !urgent);
    const fade = () => {
      const session = H.session;
      clearTimeout(H.hintT);
      H.hintT = setTimeout(() => { if (session === H.session) el.classList.remove('on'); }, 3800 * Math.max(1, tf()));
    };
    if (text === H.hint) {
      if (urgent && !H.hintUrgent) { clearTimeout(H.hintT); if (text && text !== '…') el.classList.add('on'); }
      else if (!urgent && H.hintUrgent && el.classList.contains('on')) fade();   // deja de ser urgente: se desvanece
      H.hintUrgent = urgent;
      return;
    }
    H.hint = text; H.hintUrgent = urgent;
    clearTimeout(H.hintT);
    if (!text || text === '…') { el.classList.remove('on'); return; }
    el.innerHTML = `<span>${text}</span>`;
    el.classList.add('on'); restart(el, 'swap');
    if (!urgent) fade();
  }

  /* ── zonas, maná, fase y rival ── */
  function syncZones(g) {
    for (const i of [0, 1]) for (const z of ['hc', 'lib', 'gr', 'ex']) {
      const node = $('#' + z + i), b = node && node.querySelector('b'); if (!b) continue;
      const v = b.textContent, k = z + i;
      if (H.zones[k] !== undefined && H.zones[k] !== v) restart(node, 'hud-bump');
      H.zones[k] = v;
    }
    for (const i of [0, 1]) {
      const lib = $('#lib' + i); if (!lib) continue;
      const n = g.P(i).lib.length, danger = n <= 3;
      if (!lib.classList.contains('hud-danger')) H.libTitle[i] = lib.title;
      lib.classList.toggle('hud-danger', danger);
      if (danger) lib.title = n ? `¡Solo quedan ${n} cartas en la biblioteca!` : 'Biblioteca vacía: perderás al robar';
      else if (H.libTitle[i] && /biblioteca!|Biblioteca vacía/.test(lib.title)) lib.title = H.libTitle[i];
    }
  }
  function syncMana(g) {
    const el = $('#mana0'); if (!el) return;
    let mi; try { mi = g.manaInfo(0); } catch (e) { return; }
    const free = mi.free.length, total = mi.total;
    el.style.setProperty('--mana-pct', total ? Math.round((free / total) * 100) + '%' : '0%');
    el.classList.add('hud-mana');
    if (H.mana && free < H.mana.free && H.mana.total === total) restart(el, 'hud-mana-spend');
    if (H.mana && total > H.mana.total) restart(el, 'hud-mana-gain');
    H.mana = { free, total };
  }
  function syncPhase(g, D) {
    const s = g.s, key = `${s.turn}|${s.active}|${D.step || s.phase}|${s.step || ''}`;
    if (key === H.phaseKey) return;
    const turnChanged = H.phaseKey.split('|')[0] !== String(s.turn);
    H.phaseKey = key;
    const on = $('#steps button.on');
    if (on && !light()) restart(on, 'hud-phase-in');
    const steps = $('#steps');
    if (steps && turnChanged) steps.dataset.turn = 'Turno ' + s.turn;
  }
  function syncThinking(g, D) {
    const s = g.s, av = $('#av1'); if (!av) return;
    const thinking = s.winner === null && s.phase !== 'mulligan' && ((s.active === 1 && !(s.pending && s.pending.pl === 0) && !(s.phase === 'combat' && s.step === 'block')) || (s.pending && s.pending.pl === 1));
    av.classList.toggle('hud-thinking', !!thinking);
  }
  function syncVignette(g) {
    const duel = $('#duel'), p = g.P(0);
    if (!duel) return;
    duel.classList.toggle('hud-low-life', g.s.winner === null && p.life > 0 && p.life <= 5);
    duel.classList.toggle('hud-crit-life', g.s.winner === null && p.life > 0 && p.life <= 2);
  }

  function sync(g, D) {
    if (!g || !$('#duel')) return;
    if (!$('#hud-hint')) mount(g);
    syncIncoming(g, D);
    syncHint(g, D);
    syncZones(g);
    syncMana(g);
    syncPhase(g, D);
    syncThinking(g, D);
    syncVignette(g);
  }

  /* ── reacciones a los eventos del motor (después de las animaciones de ui-duel) ── */
  function flash(kind, strength) {
    const v = $('#duel .hud-vig-flash'); if (!v || reduced()) return;
    v.style.setProperty('--flash-a', String(Math.min(1, 0.45 + strength * 0.08)));
    v.dataset.kind = kind;
    restart(v, 'go');
  }
  function events(fx, g) {
    if (!fx || !fx.length || !g) return;
    let hurt = 0, heal = 0, foeHurt = 0;
    for (const e of fx) {
      if (e.t !== 'life') continue;
      if (e.pl === 0) { if (e.n < 0) hurt -= e.n; else heal += e.n; }
      else if (e.n < 0) foeHurt -= e.n;
    }
    if (hurt) flash('hurt', hurt);
    else if (heal) flash('heal', heal);
    if (foeHurt >= 5 && !light()) {
      const av = $('#av1');
      if (av) { const r = av.getBoundingClientRect(); critText(r, foeHurt); }
    }
  }
  function critText(r, n) {
    const fx = $('#fx'); if (!fx || !r.width) return;
    const e = document.createElement('div');
    e.className = 'hud-crit';
    e.innerHTML = `<b>¡Golpe brutal!</b>`;
    e.title = `${n} de daño`;
    e.style.left = (r.left + r.width / 2) + 'px';
    e.style.top = (r.bottom + 26) + 'px';
    fx.appendChild(e);
    setTimeout(() => e.remove(), 1500 * tf());
  }

  /* ── final del duelo ── */
  function end(winner) {
    const duel = $('#duel'); if (!duel) return;
    duel.classList.remove('hud-low-life', 'hud-crit-life');
    duel.classList.add(winner === 0 ? 'hud-end-won' : winner === 1 ? 'hud-end-lost' : 'hud-end-draw');
    if (winner !== 0 || light()) return;
    const box = document.createElement('div'); box.className = 'hud-confetti'; box.setAttribute('aria-hidden', 'true');
    const colors = ['#f6d98f', '#ffe9b0', '#c9952f', '#fff', '#7fe6ff', '#ff8a6c', '#8fe07a'];
    const n = UI.fxProfile && UI.fxProfile().particles >= 70 ? 90 : 54;
    for (let k = 0; k < n; k++) {
      const i = document.createElement('i');
      i.style.cssText = `left:${Math.random() * 100}%;background:${colors[k % colors.length]};--dx:${(Math.random() * 2 - 1) * 90}px;--rot:${Math.round(Math.random() * 900 - 450)}deg;animation-delay:${Math.round(Math.random() * 700)}ms;animation-duration:${Math.round(1900 + Math.random() * 1300)}ms;width:${5 + Math.random() * 6}px;height:${8 + Math.random() * 8}px`;
      box.appendChild(i);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 4200 * Math.max(1, tf()));
  }
  function stop() {
    H.session++;
    clearTimeout(H.hintT);
    for (const r of H.rolls.values()) cancelAnimationFrame(r);
    H.rolls.clear(); H.rollTo.clear();
  }

  /* ── mano en abanico: cada carta recibe su posición relativa (−1 … 1) ── */
  function fan(hand) {
    if (!hand) return;
    const cards = Array.from(hand.children), n = cards.length;
    const on = n >= 3;   // disposición estática: también con movimiento reducido
    hand.classList.toggle('hud-fan', on);
    hand.style.setProperty('--fan-max', on ? Math.min(9, 2 + n * 0.9).toFixed(1) + 'deg' : '0deg');
    const mid = (n - 1) / 2 || 1;
    cards.forEach((c, k) => {
      const f = on ? (k - (n - 1) / 2) / mid : 0, v = f.toFixed(3), v2 = (f * f).toFixed(3);
      if (c.style.getPropertyValue('--fan') !== v) c.style.setProperty('--fan', v);
      if (c.style.getPropertyValue('--fan2') !== v2) c.style.setProperty('--fan2', v2);
    });
  }

  UI.hud = { mount, sync, life, events, end, stop, fan, art: HUD_ART, artReady: HUD_ART_READY };
})(window.MR);
