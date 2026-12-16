/* Mana Rogue — pantalla de duelo: tablero, barra de fases central, entrada del jugador y animaciones.
 *
 * Flujo: cada acción pasa por act(), que ejecuta la regla en el motor, anima sus eventos y luego
 * llama a pump(). pump() hace avanzar todo lo que no necesita al jugador (turno de la IA, bloqueos
 * sin opciones, daño de combate…), de modo que las fases cambian solas.
 */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, KW, AI, UI } = MR;
  const $ = UI.$, esc = UI.esc, sfx = UI.sfx;
  const icon = UI.artIcon;
  const STEPS = [['begin', 'Inicio'], ['main1', 'Main 1'], ['combat', 'Combate'], ['main2', 'Main 2'], ['end', 'Fin']];
  const D = { g: null, session: 0 };
  const DUEL_PRELOAD = ['ui.card_back', 'ui.ribbon_your_turn', 'ui.ribbon_foe_turn', 'fx.token_puff', 'fx.slash', 'fx.clash', 'fx.face_hit', 'fx.counterspell', 'ui.kw_plate', 'ui.button_danger', 'sys.surrender', 'sys.exit', 'state.storm', 'fx.counter_plus', 'fx.counter_minus', 'fx.absorb_ring', 'fx.growth_burst', 'fx.wither', 'fx.sacrifice', 'fx.reanimate', 'fx.transform', 'fx.proliferate', 'fx.bounce', 'fx.shatter_shard', 'fx.explosion_fireball', 'fx.explosion_ring', 'fx.void_disk', 'fx.void_core', 'fx.burn_edge', 'fx.summon_pillar', 'fx.cast_seal_s', 'fx.cast_seal_m', 'fx.cast_seal_n', 'fx.cast_seal_f', 'fx.cast_seal_v', 'fx.cast_seal_c', 'fx.quake_cracks', 'fx.quake_debris', 'fx.landfall_pulse', 'fx.copy_mirror', 'fx.copy_split', 'fx.copy_sparkles', 'fx.storm_cloud', 'fx.storm_bolt', 'fx.storm_ring'];
  const FX_PROFILES = [
    { name: 'Ligero', particles: 0, departures: 0, tokenPuffs: 0, hold: 0.6, rings: 1, sparks: 0, impactLimit: 3 },
    { name: 'Normal', particles: 28, departures: 2, tokenPuffs: 2, hold: 1, rings: 1, sparks: 7, impactLimit: 4 },
    { name: 'Completo', particles: 70, departures: 4, tokenPuffs: 4, hold: 1.35, rings: 2, sparks: 16, impactLimit: 5 }
  ];
  /* v0.2.70 (D.1): perfil fijo en Completo (Ligero solo si Android pide prefers-reduced-motion). */
  try { localStorage.removeItem('mana-rogue-fx-quality'); } catch (e) { /* Sin almacenamiento. */ }
  let fxQuality = 2;
  const profile = () => FX_PROFILES[RM ? 0 : 2];
  UI.fxProfile = profile;
  const inDuel = session => !!D.g && D.session === session;
  const fxLater = (fn, ms) => {
    const session = D.session;
    return setTimeout(() => { if (inDuel(session)) fn(); }, ms);
  };
  const blockResponse = g => g.s.active === 1 && g.s.phase === 'combat' && g.s.step === 'block' && g.s.attackers.length > 0 && !g.s.blockPriorityPassed;

  /* ───────── montaje ───────── */
  UI.startDuel = function (game, opts) {
    clearTimeout(D.timer); clearTimeout(D.linesT); clearWatchdog(); UI.fx070?.clear?.(); UI.fx071?.clear?.();
    D.session++; D.presented = null;
    Object.assign(D, { g: game, opts: opts || {}, busy: false, relicPause: false, sel: { atk: [], blocks: {}, blocker: null }, tg: null, pass: false, ended: false, step: null, prevKws: new Map(), stormSeen: {} });
    UI.currentGame = () => D.g;
    mount(); sync(); pump();
    const session = D.session;
    fxLater(() => {
      if (UI.preloadArt) UI.preloadArt(DUEL_PRELOAD, () => inDuel(session));
    }, 0);
  };
  UI.stopDuel = function () { UI.hud?.stop(); D.session++; clearTimeout(D.timer); clearTimeout(D.linesT); clearWatchdog(); D.g = null; D.relicPause = false; UI.currentGame = null; const fx = $('#fx'); if (fx) fx.innerHTML = ''; };
  UI.duelState = () => D;
  UI.duelAct = fn => act(fn);   // ejecuta una acción del motor con sus animaciones (pruebas y herramientas)

  function hud(i) {
    const p = D.g.P(i);
    const relicZone = i ? '' : `<button class="z z-relics" id="duel-relics" data-a="duelRelics" title="Reliquias" aria-label="Ver reliquias">${icon('relics', '🏺')}<b>0</b></button>`;
    const zones = `<span class="z" id="hc${i}" title="Mano">${icon('deck', '🃏')}<b></b></span><button class="z" id="lib${i}" data-a="library:${i}" title="Biblioteca">${icon('library', '📚')}<b></b></button><button class="z" id="gr${i}" data-a="grave:${i}" title="Cementerio">${icon('graveyard', '⚰️')}<b></b></button><button class="z" id="ex${i}" data-a="exile:${i}" title="Exilio">${icon('exile', '↗')}<b></b></button>${relicZone}`;
    return `<div class="hud ${i ? 'enemy' : 'me'}" id="hud${i}">
      <button class="avatar has-ring" id="av${i}" data-a="avatar:${i}">${UI.face({ img: p.img, g: p.glyph || (i ? '👤' : '🧙') })}${UI.art && UI.art(i ? 'ui.avatar_ring_foe' : 'ui.avatar_ring_you') ? `<img class="avatar-ring" src="${UI.art(i ? 'ui.avatar_ring_foe' : 'ui.avatar_ring_you')}" alt="">` : ''}</button>
      <div class="life has-badge" id="life${i}">${UI.art && UI.art('ui.life_badge') ? `<img class="life-badge-img" src="${UI.art('ui.life_badge')}" alt="">` : UI.artImage('heart', 'life-art')}<b>${p.life}</b></div>
      <div class="who"><div class="nm">${esc(i ? p.name : 'Tú')}</div><div class="player-states" id="pstates${i}"></div></div>
      ${i ? '' : `<div class="ptsbox" id="pts0" title="Puntos recolectados: se convierten en monedas al terminar el duelo">${icon('points', '✦')}<b>0</b></div>${D.g.s.rush ? '<button class="rush-land" id="rush-land0" data-a="playRushLand" title="Mazo de tierras Rush"></button>' : ''}<div class="mana" id="mana0"></div>`}
      <div class="zones">${zones}</div>
      ${i ? `<button class="iconbtn" data-a="duelMenu" aria-label="Menú">${UI.art && UI.art('sys.menu') ? `<img class="sys-ico" src="${UI.art('sys.menu')}" alt="☰">` : '☰'}</button>` : ''}
    </div>`;
  }
  function mount() {
    $('#app').innerHTML = `<div id="duel" class="screen">
      ${UI.artImage('bg_duel', 'duel-art')}
      ${hud(1)}
      <div class="side enemy"><div class="row lands" id="lands1"></div><div class="row supports" id="supports1"></div><div class="row creatures" id="crea1"></div></div>
      <div id="mid">
        <div class="midrow" id="midrow" hidden><div id="hint"></div><button id="grave-ready" class="btn small gold" data-a="grave:0" hidden></button><button id="allatk" class="btn small red" data-a="allAttack" hidden>⚔ Atacar con todo</button><button id="primary" class="btn" data-a="primary"></button></div>
        <div class="steps" id="steps">${STEPS.map(([k, n]) => { const ic = UI.art && UI.art('ui.phase_' + k); return `<button data-a="step:${k}" data-step="${k}">${ic ? `<img class="phase-ico" src="${ic}" alt="">` : ''}<span>${n}</span></button>`; }).join('<i></i>')}</div>
      </div>
      <div class="side me">
        <div id="mana-float" class="mana-float" aria-label="Maná flotante" hidden></div>
        <div class="row creatures" id="crea0"></div>
        <div class="row supports" id="supports0"></div>
        <div class="row lands" id="lands0"></div>
        <button id="btn-ver-mas" class="ver-mas-btn" data-a="permDrawer:artifact:0" hidden title="Ver y activar tierras, artefactos y encantamientos"><span>📜 Ver más</span><b class="vm-badge">0</b></button>
      </div>
      ${hud(0)}
      <div id="hand"></div>
      <svg id="lines"></svg>
    </div>`;
    $('#fx').innerHTML = '';
    UI.hud?.mount(D.g);
    UI.present?.mount(D);
    UI.drag?.mount(D);
    document.querySelectorAll('#duel .side .row').forEach(r => r.addEventListener('scroll', scheduleDrawLines, { passive: true }));
  }

  /* ───────── render incremental (nodos con clave → animables) ───────── */
  const tpl = document.createElement('template');
  function recon(box, items, html, update) {
    if (!box) return;
    if (box.children.length === items.length && items.every((item, i) => box.children[i].dataset.k === 'c' + item.uid)) {
      items.forEach((item, i) => update(box.children[i], item));
      return;
    }
    const old = new Map(); for (const ch of Array.from(box.children)) old.set(ch.dataset.k, ch);
    let prev = null;
    for (const it of items) {
      const k = 'c' + it.uid; let n = old.get(k);
      if (n) old.delete(k); else { tpl.innerHTML = html(it).trim(); n = tpl.content.firstChild; }
      if (!n) continue;
      update(n, it);
      const want = prev ? prev.nextSibling : box.firstChild;
      if (n !== want) box.insertBefore(n, want);
      prev = n;
    }
    for (const n of old.values()) n.remove();
  }
  /* ── pilas: criaturas idénticas en el mismo estado se dibujan como una sola carta «×N» ──
   * El estado incluye el mareo de invocación, así que salen dos pilas: las recién llegadas y las listas. */
  function pileSig(c, view, st, kws) {
    const g = D.g, s = g.s;
    return [c.id, c.token ? 1 : 0, c.tapped ? 1 : 0, c.sick && !g.kw(c, 'haste') && s.active === c.pl ? 1 : 0, c.stun ? 1 : 0, c.counters || 0, c.damage || 0, st.p, st.t, kws.join('.'),
      view.attackers.has(c.uid) ? 1 : 0, view.blocked.has(c.uid) ? 1 : 0,
      view.pendingBlocks.get(c.uid) || '',
      c.face || '', c.flipped ? 1 : 0, JSON.stringify(c.avCounters || {})].join('|');
  }
  function piles(i, view) {
    const out = [], by = new Map();
    const g = D.g;
    for (const c of g.creatures(i)) {
      // El representante ya calculó estadísticas y habilidades para decidir la pila.
      const stats = g.stats(c), kws = g.kws(c), k = pileSig(c, view, stats, kws), p = by.get(k);
      if (p) p.members.push(c); else { const n = { rep: c, members: [c], stats, kws }; by.set(k, n); out.push(n); }
    }
    return out.map(p => Object.assign(Object.create(p.rep), { uid: p.rep.uid, members: p.members, pileStats: p.stats, pileKws: p.kws }));
  }
  const membersOf = uid => { const n = nodeOf(uid); return n && n.dataset.uids ? n.dataset.uids.trim().split(' ').map(Number) : [uid]; };
  function permHTML(c) {
    const d = CARDS[c.id];
    return `<div class="perm ${UI.elClass(d)}" data-k="c${c.uid}" data-uid="${c.uid}" data-card="${c.id}" data-a="perm:${c.uid}"><div class="p-in">${UI.faceHTML(d)}</div><div class="p-kws" data-a="permIcons:${c.uid}" title="Ver efectos"></div><div class="p-ctr" data-a="permIcons:${c.uid}" title="Ver contadores y efectos"></div><div class="p-pt"><span class="c-atk"></span><span>/</span><span class="c-def"></span></div><div class="p-badge"></div></div>`;
  }
  function queuePop(el, pops) { el.classList.remove('pop'); pops.push(el); }
  function setStat(el, v, base, hurt, pops) {
    const t = String(v);
    if (el.textContent !== t) { const had = el.textContent !== ''; el.textContent = t; if (had) queuePop(el, pops); }
    el.classList.toggle('up', v > base && !hurt); el.classList.toggle('down', !!hurt || v < base);
  }
  function updateAbilityButton(n, members, cls, view) {
    const g = D.g, s = g.s;
    let button = n.querySelector('.' + cls);
    if (D.busy || D.tg || s.pending || s.winner !== null) {
      if (button) button.hidden = true;
      return;
    }
    const options = members.filter(c => c.pl === 0).map(c => {
      const abilities = g.abilities(c);
      const d = CARDS[c.id];
      return { c, abilities, has: abilities.length || d.forage || d.activated };
    }).filter(x => x.has);
    const ready = options.find(x => view.canActivate(x.c.uid));
    const option = ready || options[0];
    if (!option) {
      if (button) button.hidden = true;
      return;
    }
    if (!button) {
      button = document.createElement('button');
      button.className = cls + ' activation';
      n.appendChild(button);
    }
    const { c, abilities } = option;
    const selected = ready ? abilities.filter((a, k) => g.abilityOK(c, a, k)) : abilities;
    let mana = selected.length === 1 ? UI.abilityMana(g, c, selected[0]) : '';
    if (!abilities.length && CARDS[c.id].forage) {
      const choices = g.forageOptions(c.uid);
      mana = choices.length === 1 ? UI.costHTML(choices[0].cost) : UI.pip('g', 'X') + UI.pip('S');
    }
    // v0.2.96: si lo único que se puede hacer es equipar, el botón lo dice (antes ponía «Activar» y no se entendía).
    const onlyEquip = selected.length >= 1 && selected.every(a => a && (a.kind === 'equip' || a.mechEquip));
    const html = UI.activationLabel(onlyEquip ? 'Equipar' : selected.length > 1 ? 'Habilidades' : 'Activar', mana);
    if (button.dataset.label !== html) {
      button.dataset.label = html;
      button.innerHTML = html;
    }
    button.dataset.a = 'ability:' + c.uid;
    button.setAttribute('aria-label', (onlyEquip ? 'Equipar ' : 'Activar habilidad de ') + CARDS[c.id].name);
    button.hidden = false;
    button.disabled = !ready;
  }
  function permUpdate(n, grp, view) {
    const g = D.g, s = g.s, members = grp.members, c = members[0], d = CARDS[c.id], st = grp.pileStats, mine = c.pl === 0;
    if (n.dataset.card !== c.id) {
      n.dataset.card = c.id;
      for (const cl of Array.from(n.classList)) if (cl.startsWith('el-')) n.classList.remove(cl);
      for (const cl of UI.elClass(d).split(/\s+/)) if (cl) n.classList.add(cl);
      const pin = n.querySelector('.p-in');
      if (pin) pin.innerHTML = UI.faceHTML(d);
    }
    const uids = ' ' + members.map(m => m.uid).join(' ') + ' ';
    if (n.dataset.uids !== uids) { n.dataset.uids = uids; }
    n.classList.toggle('pile', members.length > 1);
    n.dataset.token = c.token ? 'true' : 'false';
    let cnt = n.querySelector('.p-count'); if (!cnt) { cnt = document.createElement('div'); cnt.className = 'p-count'; n.appendChild(cnt); }
    const cTxt = members.length > 1 ? '×' + members.length : ''; if (cnt.textContent !== cTxt) { cnt.textContent = cTxt; if (cTxt) queuePop(cnt, view.pops); }
    updateAbilityButton(n, members, 'p-act', view);
    const attacking = view.attackers.has(c.uid);
    n.querySelector('.p-pt').hidden = false;
    setStat(n.querySelector('.c-atk'), st.p, d.p, false, view.pops);
    setStat(n.querySelector('.c-def'), st.t - c.damage, d.t, c.damage > 0, view.pops);
    const KW_PRIO = ['hexproof', 'indestructible', 'ward', 'protection', 'deathtouch', 'lifelink', 'flying', 'trample', 'first', 'double', 'vigilance', 'menace', 'reach', 'haste'];
    const sortedKws = grp.pileKws.filter(k => KW[k]);
    sortedKws.sort((a, b) => {
      const ia = KW_PRIO.indexOf(a), ib = KW_PRIO.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    const prevSet = D.prevKws ? D.prevKws.get(c.uid) : null;
    const newlyGained = prevSet ? sortedKws.filter(k => !prevSet.has(k)) : [];
    if (D.prevKws) D.prevKws.set(c.uid, new Set(sortedKws));
    const shownKws = sortedKws.slice(0, 3);
    const extraKws = sortedKws.length > 3 ? sortedKws.length - 3 : 0;
    const plateSrc = UI.art && UI.art('ui.kw_plate');
    const plateStyle = plateSrc ? ` style="background-image:url('${plateSrc}')"` : '';
    const kws = shownKws.map(k => {
      const isNew = newlyGained.includes(k);
      return `<i class="kw-med kw-k-${esc(k)}${plateSrc ? ' has-plate' : ''}${isNew ? ' kw-gained' : ''}" data-kw="${esc(k)}" title="${esc(KW[k].n)}"${plateStyle}>${icon('kw_' + k, KW[k].i)}</i>`;
    }).join('') + (extraKws > 0 ? `<i class="kw-med kw-more" title="+${extraKws} habilidades más">+${extraKws}</i>` : '');
    const kb = n.querySelector('.p-kws');
    kb.dataset.a = 'permIcons:' + c.uid; if (kb.dataset.v !== kws) { kb.dataset.v = kws; kb.innerHTML = kws; }
    const ctrEl = n.querySelector('.p-ctr'), ctrH = counterHTML(c); ctrEl.dataset.a = 'permIcons:' + c.uid; if (ctrEl.dataset.v !== ctrH) { ctrEl.dataset.v = ctrH; ctrEl.innerHTML = ctrH; }
    const humanMain = s.active === 0 && (s.phase === 'main1' || (s.phase === 'combat' && s.step === 'attack')) && !D.busy && !D.tg && !s.pending;
    const blockMode = s.phase === 'combat' && s.step === 'block' && s.active === 1 && !D.busy && !blockResponse(g);
    const able = members.filter(m => g.canAttack(m)), nSel = members.filter(m => view.selectedAttackers.has(m.uid)).length, selAtk = nSel > 0;
    const isBlk = m => view.blocked.has(m.uid) || view.pendingBlocks.has(m.uid), nBlk = members.filter(isBlk).length, blocking = nBlk > 0;
    const cls = {
      tapped: c.tapped, sick: c.sick && !g.kw(c, 'haste') && s.active === c.pl, attacking, 'atk-sel': selAtk, blocking,
      'can-atk': mine && humanMain && able.length > nSel,
      'can-blk': mine && blockMode && members.some(m => !isBlk(m) && s.attackers.some(a => g.canBlock(m, g.find(a)))),
      'blk-sel': members.some(m => D.sel.blocker === m.uid), stun: !!c.stun,
      target: !!D.tg && members.some(m => view.targets.has(m.uid)), 'has-ability': mine && !D.tg && members.some(m => view.canActivate(m.uid))
    };
    for (const k of Object.keys(cls)) n.classList.toggle(k, !!cls[k]);
    const many = members.length > 1;
    const badgeEl = n.querySelector('.p-badge');
    const isCombatBadge = attacking || selAtk || blocking;
    setMarkup(badgeEl, attacking ? icon('act_attack', '⚔️') : selAtk ? icon('act_attack', '⚔️') + (many ? ` ${nSel}/${able.length}` : '') : blocking ? icon('act_block', '🛡️') + (many ? ` ${nBlk}` : '') : c.token ? 'Ficha' : '');
    if (badgeEl) {
      badgeEl.classList.toggle('edge-top', isCombatBadge && c.pl === 0);
      badgeEl.classList.toggle('edge-bottom', isCombatBadge && c.pl === 1);
      badgeEl.classList.toggle('is-blocking', blocking);
      badgeEl.classList.toggle('is-attacking', attacking || selAtk);
    }
  }
  function stateBadge(key, text, title) {
    const src = UI.art && UI.art('state.' + key);
    return src ? `<span class="st-med" title="${esc(title)}"><img src="${src}" alt="">${text ? `<b>${esc(text)}</b>` : ''}</span>` : '';
  }
  function counterHTML(c) {
    const parts = [];
    if (c.counters) {
      const k = c.counters > 0 ? 'ctr_plus' : 'ctr_minus', txt = (c.counters > 0 ? '+' : '') + c.counters;
      parts.push(stateBadge(k, txt, `Contadores ${txt}/${txt}`) || txt);
    }
    for (const [k, v] of Object.entries(c.avCounters || {})) if (v > 0) {
      const map = { charge: 'ctr_charge', plan: 'ctr_plan', chapter: 'saga' };
      const b = map[k] && stateBadge(map[k], String(v), `${k}: ${v}`);
      parts.push(b || ((({charge:'⚡',film:'◉',fire:'♨',ingenuity:'✦',saurian:'🦖',shield:'🛡️',lore:'📖',plan:'◆',chapter:'📖'})[k]||'◆') + v));
    }
    const d = CARDS[c.id];
    if ((d.col && d.col.ward) || (d.mech && d.mech.ward)) parts.push(stateBadge('ward', '', 'Custodia (Ward)'));
    if (d.b1 && d.b1.crime) parts.push(stateBadge('crime', '', 'Crimen'));
    if (c.classLevel > 1) parts.push(stateBadge('class_level', String(c.classLevel), `Clase nivel ${c.classLevel}`));
    return parts.join('');
  }
  function syncPlayerStates(i, p, g) {
    const el = $('#pstates' + i); if (!el) return;
    const out = [];
    if (g.s.monarch === i) out.push(stateBadge('monarch', '', 'Monarca: robas carta extra al final del turno'));
    if ((p.speed || 0) > 0) out.push(stateBadge('speed', String(p.speed), `Velocidad ${p.speed}/4`));
    if ((p.ringLevel || 0) > 0) out.push(stateBadge('tempt', String(p.ringLevel), `El Anillo te tienta (nivel ${p.ringLevel})`));
    if (i === 0 && g.P(0).grave.some(c => g.canCastGrave(0, c.uid))) out.push(stateBadge('from_grave', '', 'Cartas lanzables desde el cementerio'));
    if ((p.exile || []).some(c => c.playableUntilTurn != null && c.playableUntilTurn >= g.s.turn)) out.push(stateBadge('from_exile', '', 'Cartas lanzables desde el exilio'));
    /* v0.2.70 (Sección E): contador de tormenta visible cuando aplica */
    const stormKey = g.s.turn + ':' + i;
    const stormN = (g.s.c35SpellsTurn && g.s.c35SpellsTurn[stormKey]) || 0;
    const hasStormHand = i === 0 && (p.hand || []).some(c => MR.isStormCard && MR.isStormCard(c.id));
    const hasStormCast = !!(g.s.stormCastTurn && g.s.stormCastTurn[stormKey]);
    const showStorm = g.s.active === i && stormN >= 1 && (hasStormCast || (i === 0 && hasStormHand));
    if (showStorm) {
      const prevN = (D.stormSeen && D.stormSeen[stormKey]) || 0;
      const bumped = stormN > prevN;
      if (D.stormSeen) D.stormSeen[stormKey] = stormN;
      const stSrc = UI.art && UI.art('state.storm');
      out.push(`<span id="storm-hud-${i}" class="st-med storm-hud${bumped ? ' storm-bump' : ''}" data-storm="${stormN}" title="Tormenta: ${stormN} hechizo${stormN === 1 ? '' : 's'} este turno">${stSrc ? `<img src="${stSrc}" alt="">` : '<span class="storm-ico">⚡</span>'}<b>${stormN}</b></span>`);
    }
    const html = out.join('');
    if (el.dataset.v !== html) { el.dataset.v = html; el.innerHTML = html; }
  }
  function chipHTML(c) {
    const d = CARDS[c.id];
    return `<div class="chip image-chip ${d.type === 'land' ? 'land' : 'ench'} ${UI.elClass(d)}" data-k="c${c.uid}" data-uid="${c.uid}" data-card="${c.id}" data-a="perm:${c.uid}" aria-label="${esc(d.name)}">${UI.faceHTML(d)}<div class="p-ctr"></div>${d.type === 'land' ? `<div class="land-mana${d.b1?.chooseType === 'deckLand' ? ' tribal-mana-icons' : ''}">${UI.pips(UI.landMana(d, D.g, c))}</div>` : ''}</div>`;
  }
  function chipUpdate(n,c,view) {
    const d = CARDS[c.id];
    if (d && n.dataset.card !== c.id) {
      n.dataset.card = c.id;
      n.setAttribute('aria-label', d.name);
      for (const cl of Array.from(n.classList)) if (cl.startsWith('el-')) n.classList.remove(cl);
      for (const cl of UI.elClass(d).split(/\s+/)) if (cl) n.classList.add(cl);
      const img = n.querySelector('img');
      if (img && (d.faceImage || d.img)) img.src = d.faceImage || d.img;
    }
    n.classList.toggle('tapped',!!c.tapped);
    const ctrEl = n.querySelector('.p-ctr'), ctrH = counterHTML(c); if (ctrEl && ctrEl.dataset.v !== ctrH) { ctrEl.dataset.v = ctrH; ctrEl.innerHTML = ctrH; }
    updateAbilityButton(n, [c], 'chip-ability', view);
  }
  function handHTML(c) { return UI.cardHTML(c.id, { k: 'c' + c.uid, uid: c.uid, attrs: ` data-a="hand:${c.uid}"` }); }
  function handUpdate(n, c) {
    const g = D.g, s = g.s;
    n.classList.toggle('playable', !D.busy && !D.tg && g.playable(0, c.uid));
    n.classList.toggle('sel', !!D.tg && D.tg.uid === c.uid);
    n.classList.toggle('discardable', s.phase === 'discard' && s.active === 0);
  }
  function setNum(el, v, pops) { const t = String(v); if (el.textContent !== t) { el.textContent = t; queuePop(el, pops); } }

  const markup = new WeakMap();
  function setMarkup(node, html) {
    if (markup.get(node) === html) return;
    node.innerHTML = html;
    markup.set(node, html);
  }
  function setText(node, value) {
    const text = String(value);
    if (node.textContent !== text) node.textContent = text;
  }
  function sync(geometryNow = false) {
    const g = D.g; if (!g || !$('#duel')) return;
    const input = MR.perf?.beginInput() ?? null;
    const render = () => MR.withDuelRead ? MR.withDuelRead(g, () => renderBoard(geometryNow)) : renderBoard(geometryNow);
    if (MR.perf) {
      MR.perf.measure('render', render);
      MR.perf.paint(input);
    } else render();
  }
  function renderBoard(geometryNow) {
    const g = D.g;
    const s = g.s;
    $('#duel').classList.toggle('combat-mode', s.phase === 'combat');
    const relicButton = $('#duel-relics'), relicCount = s.players.reduce((n,p) => n + new Set(p.relics.filter(id => RELICS[id])).size, 0);
    setText(relicButton.querySelector('b'), relicCount);
    relicButton.setAttribute('aria-label', `Ver reliquias (${relicCount})`);
    relicButton.disabled = D.busy || !!D.tg || !!s.pending || s.winner !== null;
    if(s.phase==='combat'&&s.step==='attack'&&s.active===0)D.sel.atk=[...new Set(D.sel.atk.concat(g.attackersAvail(0).filter(c=>g.kw(c,'mustattack')).map(c=>c.uid)))];
    const safeRun = (tag, fn) => { try { fn(); } catch (e) { console.error('sync:' + tag, e); if (!D.lastSyncErr) D.lastSyncErr = tag + ': ' + (e && e.message || e); } };
    D.lastSyncErr = null;
    const pendingBlocks = new Map(), activate = new Map();
    for (const [attacker, blockers] of Object.entries(D.sel.blocks)) {
      // Ante una selección temporal duplicada se conserva el mismo primer atacante que devolvía find().
      for (const uid of blockers) if (!pendingBlocks.has(uid)) pendingBlocks.set(uid, attacker);
    }
    const view = {
      pops: [], attackers: new Set(s.attackers), blocked: new Set(Object.values(s.blocks || {}).flat()),
      selectedAttackers: new Set(D.sel.atk), pendingBlocks, targets: new Set(D.tg?.legal),
      canActivate(uid) {
        if (!activate.has(uid)) activate.set(uid, g.canActivate(uid));
        return activate.get(uid);
      }
    };
    for (const i of [0, 1]) {
      const p = g.P(i);
      safeRun('hud' + i, () => {
        if (UI.hud) UI.hud.life(i, $(`#life${i} b`), p.life); else setNum($(`#life${i} b`), p.life, view.pops);
        $(`#life${i}`).classList.toggle('low', p.life <= 5);
        setText($(`#hc${i} b`), p.hand.length); setText($(`#lib${i} b`), p.lib.length); setText($(`#gr${i} b`), p.grave.length); setText($(`#ex${i} b`), (p.exile || []).length); if (i === 0) { const canPeek = g.sources(0).some(s => (s.d.b1 || {}).mihail || MR.fxData(s.d).topArtifacts24 || MR.fxData(s.d).daredevil34); const lb = $('#lib0'); if (lb) { lb.classList.toggle('can-peek', canPeek); lb.title = canPeek ? 'Toca para mirar la carta superior de tu biblioteca' : 'Biblioteca'; } }
      });
      safeRun('crea' + i, () => recon($('#crea' + i), piles(i, view), permHTML, (n, p) => permUpdate(n, p, view)));
      safeRun('supports' + i, () => recon($('#supports' + i), p.field.filter(c => c && CARDS[c.id] && !g.isCreature(c) && ['enchantment', 'artifact'].includes(CARDS[c.id].type)), chipHTML, (n, c) => chipUpdate(n, c, view)));
      safeRun('lands' + i, () => recon($('#lands' + i), p.field.filter(c => c && CARDS[c.id] && CARDS[c.id].type === 'land' && !c.earthbend52), chipHTML, (n, c) => { chipUpdate(n,c,view); const d = CARDS[c.id]; if (d && d.type === 'land') { const mana = UI.landMana(d, g, c); if (n.dataset.manaOptions !== mana) { const lm = n.querySelector('.land-mana'); if (lm) lm.innerHTML = UI.pips(mana); n.dataset.manaOptions = mana; } } }));
      safeRun('states' + i, () => {
        $('#av' + i).classList.toggle('target', !!D.tg && D.tg.legal.includes('P' + i));
        $('#hud' + i).classList.toggle('active', s.active === i && s.winner === null); syncPlayerStates(i, p, g);
      });
    }
    recon($('#hand'), UI.present?.sortHand ? UI.present.sortHand(g.P(0).hand, CARDS) : g.P(0).hand, handHTML, handUpdate);
    setText($('#pts0 b'), MR.pointsOf((s.tally || [{}])[0], s.runRecords).total);
    safeRun('permRail', () => syncPermRail());
    const mi = g.manaInfo(0);
    setMarkup($('#mana0'), `${UI.pip('g', mi.free.length)}<small>de ${mi.total}</small>`);
    $('#mana0').classList.toggle('empty', !mi.free.length);
    $('#mana0').title = 'Toca una tierra propia para dejar maná flotando';
    const player = g.P(0);
    const rl = $('#rush-land0');
    if (rl && g.s.rush) {
      const ll = player.landLib || [];
      const top = ll[0] ? CARDS[ll[0].id] : null;
      const ready = !!(g.canPlayRushLand && g.canPlayRushLand(0));
      rl.classList.toggle('ready', ready);
      rl.classList.toggle('empty', !top);
      rl.classList.toggle('next', !!top && !ready);
      rl.disabled = !ready;
      setMarkup(rl, top ? `${UI.pip(top.el || 'C')}<b>${ll.length}</b>` : `<span class="rl-empty">⛰️</span><b>0</b>`);
      rl.title = !top
        ? 'Mazo de tierras vacío (no pierdes por esto)'
        : ready
          ? `Jugar ${top.name} del mazo de tierras (${ll.length} restantes)`
          : `Siguiente tierra: ${top.name} (${ll.length} restantes)`;
    }
    const floating = Object.entries(player.manaPool || {}).filter(([, count]) => count > 0);
    const restricted = player.tribalMana || [];
    const pool = $('#mana-float');
    pool.hidden = !floating.length && !restricted.length;
    setMarkup(pool, floating.map(([color, count]) => `<span>${UI.pip(color)}<b>${count}</b></span>`).join('') +
      restricted.map(m => `<span class="restricted-mana" title="Solo para ${esc(m.type)}">${UI.pip(m.color)}<b>${esc(m.type)}</b></span>`).join(''));
    const ready = g.P(0).grave.filter(c => g.canCastGrave(0,c.uid) || (g.b2GraveAbilities && g.b2GraveAbilities(0,c.uid).length));
    const gb = $('#grave-ready'); gb.hidden = !ready.length; gb.disabled = D.busy || !!D.tg || !!s.pending;
    gb.textContent = 'Cementerio · '+ready.length+' jugable'+(ready.length===1?'':'s');
    $('#gr0').classList.toggle('grave-playable',ready.length>0);
    controls();
    safeRun('hud', () => UI.hud?.sync(g, D));
    safeRun('stack', () => UI.stack?.sync(g, D, actLater));
    safeRun('cprev', () => UI.combatPreview?.scheduleSync(g, D));
    safeRun('drag', () => UI.drag?.sync(g, D));
    UI.audio?.setTension(g.s.phase === 'combat' || g.P(0).life <= 5);
    // Reinicio de las animaciones CSS en lote: un único layout entre quitar y reponer
    // las clases, incluso si un efecto simultáneo cambia las estadísticas de toda la fila.
    if (view.pops.length) {
      void $('#duel').offsetWidth;
      for (const node of view.pops) node.classList.add('pop');
    }
    if (geometryNow) layout();
    scheduleLayout();
  }
  const frame = fn => typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 0);
  function scheduleLayout() {
    if (D.layoutSession === D.session) return;
    const session = D.session;
    D.layoutSession = session;
    frame(() => {
      if (!inDuel(session)) return;
      D.layoutSession = null;
      layout(); drawLines();
      clearTimeout(D.linesT);
      D.linesT = fxLater(drawLines, 420);
    });
  }
  function layout() {
    if (!$('#duel')) return;
    const values = [];
    const isCombat = D.g?.s.phase === 'combat';
    // v0.2.95: topes de tamaño ajustables (ui-web-095.js los sube en pantallas de escritorio grandes).
    const LIM = (typeof UI.duelLimits === 'function' ? UI.duelLimits() : null) || {};
    for (const i of [0, 1]) {
      const row = $('#crea' + i);
      const availH = Math.max(isCombat ? 126 : 86, row.clientHeight - (isCombat ? 38 : 30));
      const pw = isCombat
        ? Math.max(94, Math.min(availH / 1.39285714, LIM.permCombat || 152))
        : Math.max(66, Math.min(availH / 1.39285714, LIM.perm || 108));
      values.push([row, '--pw', Math.round(pw)]);
      const support = $('#supports' + i), sn = support.children.length || 1;
      values.push([support, '--lw', Math.max(28, Math.min(42, (support.clientWidth - 12 - (sn - 1) * 4) / sn))]);
      const lands = $('#lands' + i), n = lands.children.length || 1;
      values.push([lands, '--lw', Math.max(16, Math.min(42, (lands.clientWidth - 12 - (n - 1) * 3) / n))]);
    }
    const hand = $('#hand'), n = hand.children.length, width = Math.max(220, hand.clientWidth - 32);
    let hw = Math.max(68, Math.min(LIM.hand || 118, window.innerHeight * (LIM.handVh || 0.135), window.innerWidth * 0.27));
    // v0.2.62: con muchas cartas, primero se solapan más (abanico) y solo después se encogen un poco o se desplaza la mano.
    if (n > 1 && (width - hw) / (n - 1) < hw * 0.36) hw = Math.max(74, Math.min(hw, width / (1 + (n - 1) * 0.36)));
    const overlap = n > 1 ? Math.min(8, (width - n * hw) / (n - 1)) : 0;
    values.push([hand, '--hw', hw], [hand, '--ov', Math.max(-hw * 0.64, overlap)]);
    for (const [node, key, value] of values) {
      const px = value + 'px';
      if (node.style.getPropertyValue(key) !== px) node.style.setProperty(key, px);
    }
    UI.hud?.fan(hand);
  }
  window.addEventListener('resize', () => { if (D.g) scheduleLayout(); });

  function center(n) { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  const nodeOf = uid => $(`#duel [data-k="c${uid}"]`) || $(`#duel [data-uids~="${uid}"]`);
  let linesRaf = 0;
  function scheduleDrawLines() {
    if (linesRaf) return;
    linesRaf = frame(() => { linesRaf = 0; drawLines(); });
  }
  function drawLines() {
    const svg = $('#lines'); if (!svg || !D.g) return;
    const duel = $('#duel'); if (!duel) return;
    const confirmed = Object.entries(D.g.s.blocks || {}), pending = Object.entries(D.sel.blocks || {});
    if (!confirmed.length && !pending.length) { setMarkup(svg, ''); return; }
    const centers = new Map();
    const getCenter = uid => {
      const key = String(uid);
      if (!centers.has(key)) {
        const node = nodeOf(uid);
        centers.set(key, node ? center(node) : null);
      }
      return centers.get(key);
    };
    const o = duel.getBoundingClientRect(); let h = '';
    const add = (map, cls) => {
      for (const [a, bs] of map) {
        for (const b of bs) {
          const p = getCenter(a), q = getCenter(b); if (!p || !q) continue;
          const x1 = q.x - o.left, y1 = q.y - o.top, x2 = p.x - o.left, y2 = p.y - o.top;
          h += `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><circle class="${cls}-dot" cx="${x1}" cy="${y1}" r="5"/><circle class="${cls}-dot" cx="${x2}" cy="${y2}" r="5"/>`;
        }
      }
    };
    add(confirmed, 'set'); add(pending, 'pending');
    setMarkup(svg, h);
  }

  /* ───────── barra de fases, pista y botón principal ───────── */
  function humanTricks() { const g = D.g; return g.P(0).hand.some(c => g.playable(0, c.uid) && (CARDS[c.id].type === 'instant' || (CARDS[c.id].kw||[]).includes('flash') || !g.canAct(0))) || g.P(0).field.some(c => g.canActivate && g.canActivate(c.uid)) || g.P(0).grave.some(c=>g.canCastGrave(0,c.uid)); }
  function humanHasPlay(g) {
    if (!g) return false;
    const p = g.P(0);
    if (g.canPlayRushLand && g.canPlayRushLand(0)) return true;
    if (p.hand.some(c => g.playable(0, c.uid))) return true;
    if (g.canCycle && p.hand.some(c => g.canCycle(0, c.uid))) return true;
    if (g.canActivate && p.field.some(c => g.canActivate(c.uid))) return true;
    if (g.canCastGrave && p.grave.some(c => g.canCastGrave(0, c.uid))) return true;
    if (g.b2GraveAbilities && p.grave.some(c => g.b2GraveAbilities(0, c.uid).length > 0)) return true;
    if (g.canExternal) {
      if ((p.exile || []).some(c => g.canExternal(0, c.uid, 'exile'))) return true;
      if (p.lib.length && g.canExternal(0, p.lib[0].uid, 'library')) return true;
    }
    return false;
  }
  function hasCombatStartTrigger(g) {
    if (!g) return false;
    if (g.combatStartTriggers && g.combatStartTriggers(0)) return true;
    if (g.sources && g.sources(0).some(src => src.d && src.d.col && src.d.col.combat)) return true;
    return false;
  }
  function passToBlocks() {
    const g = D.g;
    if (!g || !blockResponse(g) || g.s.pending) return;
    g.s.blockPriorityPassed = true; D.pass = false;
    if (D.opts.onSave) D.opts.onSave(g);
    sync();
    pump();
  }
  function controls() {
    const g = D.g, s = g.s, mine = s.active === 0;
    let hint = '', label = '', cls = '', off = false, act = null, labelIcon = '';
    D.hint = '';
    const cur = D.step || (s.phase === 'discard' ? 'end' : s.phase);
    const atkStep = mine && s.phase === 'combat' && s.step === 'attack' && !D.tg && !s.pending && s.winner === null;
    const defRespStep = !mine && blockResponse(g) && !D.tg && !s.pending && s.winner === null;
    const defBlkStep = !mine && s.phase === 'combat' && s.step === 'block' && !blockResponse(g) && !D.tg && !s.pending && s.winner === null;
    const tricksStep = s.phase === 'combat' && s.step === 'tricks' && D.mode === 'tricks' && !D.tg && !s.pending && s.winner === null;
    const availAtk = atkStep ? g.attackersAvail(0) : [];
    const selAtkN = D.sel.atk.length;
    const selBlkN = Object.values(D.sel.blocks).reduce((a, b) => a + b.length, 0);
    document.querySelectorAll('#steps button').forEach(b => {
      const k = b.dataset.step, idx = STEPS.findIndex(x => x[0] === k), ci = STEPS.findIndex(x => x[0] === cur);
      b.classList.toggle('on', k === cur); b.classList.toggle('done', idx < ci);
      const sp = b.querySelector('span');
      if (sp) {
        if (atkStep && k === 'combat') {
          sp.textContent = 'Atacar todos';
        } else if (atkStep && k === 'main2') {
          sp.textContent = selAtkN ? `Atacar (${selAtkN})` : 'No atacar';
        } else if (defRespStep && k === 'combat') {
          sp.textContent = 'Elegir bloq.';
        } else if (defRespStep && k === 'main2') {
          sp.textContent = 'No bloquear';
        } else if (defBlkStep && k === 'combat') {
          sp.textContent = selBlkN ? `Bloquear (${selBlkN})` : 'Elegir bloq.';
        } else if (defBlkStep && k === 'main2') {
          sp.textContent = 'No bloquear';
        } else if (tricksStep && k === 'main2') {
          sp.textContent = 'Resolver';
        } else {
          const def = STEPS.find(x => x[0] === k);
          if (def) sp.textContent = def[1];
        }
      }
      b.classList.toggle('step-atk-all', atkStep && k === 'combat' && availAtk.length > 0);
      b.classList.toggle('step-atk-go', atkStep && k === 'main2' && selAtkN > 0);
      b.classList.toggle('step-no-atk', (atkStep && k === 'main2' && selAtkN === 0) || ((defRespStep || defBlkStep) && k === 'main2'));
      b.classList.toggle('step-blk-go', ((defRespStep || (defBlkStep && selBlkN > 0)) && k === 'combat') || (tricksStep && k === 'main2'));
      b.disabled = (atkStep && k === 'combat' && !availAtk.length) || (defBlkStep && k === 'combat' && selBlkN === 0);
    });
    $('#steps').classList.toggle('enemy', !mine);
    if (s.winner !== null) { hint = 'Duelo terminado'; label = '…'; off = true; }
    else if (s.phase === 'mulligan') { hint = 'Mano inicial'; label = '…'; off = true; }
    else if (D.tg) { hint = D.tg.hint; label = 'Cancelar'; cls = 'ghost'; act = cancelTarget; }
    else if (s.pending) {
      if (s.pending.pl === 0) { hint = 'Elige una carta'; label = 'Elegir carta'; cls = 'gold'; act = showPick; off = D.busy; }
      else { hint = 'El rival está eligiendo…'; label = 'Turno rival'; off = true; }
    }
    else if (s.phase === 'combat' && s.step === 'attack' && mine) { const n=D.sel.atk.length; hint='Inicio de combate resuelto · elige tus atacantes'; label=n?`Atacar (${n})`:'No atacar'; labelIcon=n?'act_attack':''; cls='red'; act=confirmAttack; off=D.busy; }
    else if (blockResponse(g)) {
      hint = 'Atacantes declarados · puedes tripular o responder antes de bloquear';
      label = 'Elegir bloqueadores'; act = passToBlocks; off = D.busy;
    }
    else if (s.phase === 'combat' && s.step === 'block' && !mine) {
      const n = Object.values(D.sel.blocks).reduce((a, b) => a + b.length, 0);
      hint = D.sel.blocker ? 'Ahora toca al atacante que quieres bloquear' : 'Toca una criatura tuya para bloquear';
      label = n ? `Bloquear (${n})` : 'No bloquear'; labelIcon = n ? 'act_block' : ''; cls = n ? 'gold' : ''; act = confirmBlocks; off = D.busy;
    }
    else if (s.phase === 'combat' && s.step === 'tricks' && D.mode === 'tricks') { hint = 'Puedes usar instantáneos, destello o habilidades antes del daño'; label = 'Resolver combate'; cls = 'gold'; act = () => { D.pass = true; D.mode = null; pump(); }; off = D.busy; }
    else if (s.phase === 'discard' && mine) { hint = `Descarta hasta tener ${g.handLimit(0)} cartas`; label = '…'; off = true; }
    else if (mine && s.phase === 'main1') {
      const can = g.attackersAvail(0).length, n = D.sel.atk.length;
      if (n) { hint = 'Toca más criaturas o confirma el ataque'; label = `Ir a combate (${n})`; cls = 'red'; act = confirmAttack; }
      else if (can) { hint = 'Juega cartas · toca tus criaturas para atacar'; label = 'Ir a combate'; act = () => actLater(() => g.beginCombat(0)); }
      else { hint = 'Juega tierras y hechizos'; label = 'Fin de turno'; cls = 'gold'; act = endTurn; }
      off = D.busy;
    }
    else if (mine && s.phase === 'main2') { hint = 'Segunda fase principal'; label = 'Fin de turno'; cls = 'gold'; act = endTurn; off = D.busy; }
    else { hint = s.phase === 'combat' ? 'Combate…' : `${esc(g.P(1).name)} está jugando…`; label = 'Turno rival'; off = true; }
    const all = $('#allatk'), canSel = mine && !D.busy && !D.tg && !s.pending && s.winner === null && (s.phase === 'combat' && s.step === 'attack');
    const avail = canSel ? g.attackersAvail(0) : [], allOn = avail.length && avail.every(c => D.sel.atk.includes(c.uid));
    all.hidden = true; setMarkup(all, allOn ? '✕ Ninguno' : icon('act_attack', '⚔') + ' Atacar con todo'); all.classList.toggle('on', !!allOn);
    setMarkup($('#hint'), hint); D.hint = hint;
    const b = $('#primary'); setMarkup(b, (labelIcon ? icon(labelIcon) + ' ' : '') + esc(label)); b.className = 'btn ' + cls; b.disabled = off || !act; D.primary = act;
    const midrow = $('#midrow');
    if (midrow) {
      const needBar = !!D.tg || s.phase === 'discard' || !$('#grave-ready').hidden;
      midrow.hidden = !needBar;
      b.hidden = !needBar || !D.tg;
    }
  }
  /* Seleccionar todos los atacantes posibles (sin atacar todavía); luego se quitan a mano los que no deben atacar. */
  UI.actions.allAttack = () => {
    const g = D.g; if (!g || D.busy) return;
    const avail = g.attackersAvail(0).map(c => c.uid), allOn = avail.every(u => D.sel.atk.includes(u));
    D.sel.atk = allOn ? avail.filter(u => g.kw(g.find(u), 'mustattack')) : avail.slice();
    sfx.play(allOn ? 'tap' : 'attack'); if (!allOn) UI.toast('Todas seleccionadas: toca las que no quieras que ataquen.'); sync();
  };
  UI.actions.primary = () => { if (D.busy) { UI.present?.enqueue('primary', null, () => { if (D.primary) { sfx.play('tap'); D.primary(); } }); return; } if (D.primary) { sfx.play('tap'); D.primary(); } };
  UI.actions.cycleHandSort = () => { UI.present?.cycleHandSort(); const btn = $('#duel .hand-sort-btn'); if (btn) btn.textContent = UI.present.handSortLabel(); sync(); };
  /* ───────── "Ver más" (combate) + Ventana explicativa de iconos de efectos ───────── */
  const RAIL_META = {
    artifact:    { title: 'Artefactos',     ico: '⚙️', match: (g, c, d) => !g.isCreature(c) && d.type === 'artifact' },
    enchantment: { title: 'Encantamientos', ico: '✨', match: (g, c, d) => !g.isCreature(c) && d.type === 'enchantment' },
    land:        { title: 'Tierras',        ico: '⛰️', match: (g, c, d) => d.type === 'land' }
  };
  const CTR_INFO = {
    charge:    { n: 'Contador de carga',    i: '⚡', d: 'Acumula cargas que potencian las habilidades o bonificadores de esta carta.' },
    shield:    { n: 'Contador de escudo',   i: '🛡️', d: 'Si este permanente fuera a recibir daño o ser destruido, en su lugar se retira un contador de escudo.' },
    lore:      { n: 'Contador de sabiduría',i: '📖', d: 'Indica el capítulo actual de la Saga.' },
    chapter:   { n: 'Capítulo de Saga',     i: '📖', d: 'Indica el capítulo actual de la Saga.' },
    plan:      { n: 'Contador de plan',     i: '◆',  d: 'Avanza el plan maligno hasta disparar su efecto final.' },
    saurian:   { n: 'Contador saurio',      i: '🦖', d: 'Contador especial usado por habilidades de Dinosaurios.' },
    ingenuity: { n: 'Contador de ingenio',  i: '✦',  d: 'Contador especial de artefactos e inventos.' },
    fire:      { n: 'Contador de fuego',    i: '♨',  d: 'Contador de energía ígnea.' },
    film:      { n: 'Contador de carrete',  i: '◉',  d: 'Contador especial de cámara/evento.' }
  };
  function permsByCat(pl, cat) {
    const g = D.g, m = RAIL_META[cat];
    if (!g || !m) return [];
    return g.P(pl).field.filter(c => c && CARDS[c.id] && m.match(g, c, CARDS[c.id]));
  }
  function syncPermRail() {
    const g = D.g, btn = $('#btn-ver-mas');
    if (!g || !btn) return;
    const s = g.s, inCombat = s.phase === 'combat';
    btn.hidden = !inCombat;
    if (!inCombat) return;
    const allMine = ['artifact', 'enchantment', 'land'].flatMap(cat => permsByCat(0, cat));
    const allOpp = ['artifact', 'enchantment', 'land'].flatMap(cat => permsByCat(1, cat));
    const ready = !D.busy && !D.tg && !s.pending && s.winner === null && allMine.some(c => g.canActivate(c.uid));
    const hasTgt = !!D.tg && (allMine.some(c => D.tg.legal.includes(c.uid)) || allOpp.some(c => D.tg.legal.includes(c.uid)));
    const b = btn.querySelector('.vm-badge');
    if (b) b.textContent = String(allMine.length);
    btn.classList.toggle('has-ready', ready);
    btn.classList.toggle('has-target', hasTgt);
    btn.disabled = D.busy || !!s.pending || s.winner !== null;
  }
  function openPermDrawer(cat, tab) {
    const g = D.g; if (!g) return;
    cat = RAIL_META[cat] ? cat : 'artifact';
    tab = +(tab || 0);
    const s = g.s;
    if (D.tg) {
      const curList = permsByCat(tab, cat);
      if (!curList.some(c => D.tg.legal.includes(c.uid))) {
        outer: for (const t of [0, 1]) {
          for (const k of ['artifact', 'enchantment', 'land']) {
            if (permsByCat(t, k).some(c => D.tg.legal.includes(c.uid))) { tab = t; cat = k; break outer; }
          }
        }
      }
    }
    const mineAll = ['artifact', 'enchantment', 'land'].reduce((n, k) => n + permsByCat(0, k).length, 0);
    const oppAll = ['artifact', 'enchantment', 'land'].reduce((n, k) => n + permsByCat(1, k).length, 0);
    const list = permsByCat(tab, cat);
    const catTabs = ['artifact', 'enchantment', 'land'].map(k => {
      const m = RAIL_META[k], cnt = permsByCat(tab, k).length;
      return `<button class="btn small ${cat === k ? 'gold' : 'ghost'}" data-a="permDrawer:${k}:${tab}">${m.ico} ${m.title} (${cnt})</button>`;
    }).join('');
    const cardsHTML = list.length ? list.map(c => {
      const d = CARDS[c.id];
      const badges = [];
      if (c.tapped) badges.push('<span class="pd-tag tapped">Girada</span>');
      if (c.chosenType) badges.push(`<span class="pd-tag type">Tipo: ${esc(c.chosenType)}</span>`);
      const kwsList = g.kws(c).filter(k => KW[k]);
      if (kwsList.length) {
        badges.push(`<button class="pd-tag kws" data-a="permIcons:${c.uid}" title="Ver efectos">${kwsList.map(k => icon('kw_' + k, KW[k].i)).join(' ')}</button>`);
      }
      const ctr = counterHTML(c);
      if (ctr) badges.push(`<button class="pd-tag ctr" data-a="permIcons:${c.uid}" title="Ver contadores">${ctr}</button>`);
      if (d.type === 'land') {
        const mana = UI.landMana(d, g, c);
        if (mana) badges.push(`<span class="pd-tag mana">${UI.pips(mana)}</span>`);
      }
      const actions = [];
      if (D.tg && D.tg.legal.includes(c.uid)) {
        actions.push(`<button class="btn gold small" data-a="tgt:${c.uid}">🎯 Elegir objetivo</button>`);
      } else if (tab === 0 && !D.tg && !D.busy && !s.pending && s.winner === null) {
        const abilities = g.abilities(c);
        const hasAb = abilities.length || d.forage || d.activated;
        if (hasAb) {
          const canAct = g.canActivate(c.uid);
          const sel = canAct ? abilities.filter((a, k) => g.abilityOK(c, a, k)) : abilities;
          let mana = sel.length === 1 ? UI.abilityMana(g, c, sel[0]) : '';
          if (!abilities.length && d.forage) {
            const ch = g.forageOptions(c.uid);
            mana = ch.length === 1 ? UI.costHTML(ch[0].cost) : UI.pip('g', 'X') + UI.pip('S');
          }
          actions.push(`<button class="btn small ${canAct ? 'gold' : ''} activation" data-a="drawerAbility:${c.uid}" ${canAct ? '' : 'disabled'}>${UI.activationLabel(sel.length > 1 ? 'Habilidades' : 'Activar', mana)}</button>`);
        }
        if ((d.type === 'land' || d.manualDeviceMana) && !c.tapped && g.floatLandColors && g.floatLandColors(0, c.uid).length) {
          actions.push(`<button class="btn small" data-a="drawerFloat:${c.uid}">💧 Dejar maná</button>`);
        }
      }
      return `<div class="pd-item ${c.tapped ? 'is-tapped' : ''}">
        <div class="pd-card" data-a="drawerDetail:${c.uid}">${UI.cardHTML(c.id, { uid: c.uid })}</div>
        ${badges.length ? `<div class="pd-tags">${badges.join('')}</div>` : ''}
        ${actions.length ? `<div class="pd-acts">${actions.join('')}</div>` : ''}
      </div>`;
    }).join('') : `<p class="mute pd-empty">${tab === 1 ? 'El oponente no controla ' : 'No controlas '} ${RAIL_META[cat].title.toLowerCase()} en el campo.</p>`;

    UI.modal(`<div class="perm-drawer">
      <div class="eyebrow">Campo de batalla · Vista detallada</div>
      <h2>📜 Permanentes</h2>
      <div class="pd-tabs pd-owner-tabs">
        <button class="btn small ${tab === 0 ? 'gold' : 'ghost'}" data-a="permDrawer:${cat}:0">Tus permanentes (${mineAll})</button>
        <button class="btn small ${tab === 1 ? 'gold' : 'ghost'}" data-a="permDrawer:${cat}:1">Rival · ${esc(g.P(1).name)} (${oppAll})</button>
      </div>
      <div class="pd-tabs pd-cat-tabs">${catTabs}</div>
      <div class="pd-grid">${cardsHTML}</div>
      <div class="bar"><button class="btn ghost" data-a="closeModal">Cerrar</button></div>
    </div>`);
  }
  function showPermIcons(uid) {
    const g = D.g; if (!g) return;
    const c = g.find(uid); if (!c) return;
    const d = CARDS[c.id];
    const items = [];
    for (const k of g.kws(c)) {
      if (!KW[k]) continue;
      items.push({ ico: icon('kw_' + k, KW[k].i), name: KW[k].n, desc: KW[k].d });
    }
    if (c.counters) {
      const sign = c.counters > 0 ? '+' : '';
      items.push({
        ico: c.counters > 0 ? '➕' : '➖',
        name: `Contadores ${sign}${c.counters}/${sign}${c.counters}`,
        desc: `Modifica permanentemente la fuerza y resistencia en ${sign}${c.counters}/${sign}${c.counters}.`
      });
    }
    for (const [k, v] of Object.entries(c.avCounters || {})) {
      if (v <= 0) continue;
      const meta = CTR_INFO[k] || { n: 'Contador de ' + k, i: '◆', d: 'Contador especial sobre esta carta.' };
      items.push({ ico: meta.i, name: `${meta.n} (×${v})`, desc: meta.d });
    }
    if ((d.col && d.col.ward) || (d.mech && d.mech.ward)) {
      items.push({ ico: '🛡️', name: 'Custodia (Ward)', desc: 'Los hechizos o habilidades rivales que hagan objetivo a esta carta se contrarrestan salvo que paguen el coste de Custodia.' });
    }
    if (d.b1 && d.b1.crime) {
      items.push({ ico: '🎯', name: 'Crimen', desc: 'Se dispara al hacer objetivo a un oponente o a algo que controla.' });
    }
    if (c.classLevel > 1) {
      items.push({ ico: '⭐', name: `Clase · Nivel ${c.classLevel}`, desc: 'Nivel actual alcanzado por este encantamiento Clase.' });
    }
    if (c.chosenType) {
      items.push({ ico: '🏷️', name: `Tipo elegido: ${c.chosenType}`, desc: `Las habilidades de esta carta aplican al tipo ${c.chosenType}.` });
    }
    if (c.stun) {
      items.push({ ico: '❄️', name: 'Aturdida', desc: 'No se enderezará en su próximo paso de enderezar.' });
    }
    if (c.tapped) {
      items.push({ ico: '↪️', name: 'Girada', desc: 'No puede volver a girarse ni bloquear hasta que se enderece.' });
    }
    if (g.isCreature(c) && c.sick && !g.kw(c, 'haste')) {
      items.push({ ico: '💤', name: 'Mareo de invocación', desc: 'Acaba de entrar este turno: no puede atacar ni usar habilidades de giro hasta tu próximo turno.' });
    }
    const body = items.length
      ? items.map(it => `<div class="ico-row"><span class="ico-sym">${it.ico}</span><div><b>${esc(it.name)}</b><p class="mute">${esc(it.desc)}</p></div></div>`).join('')
      : '<p class="mute">Esta carta no tiene iconos de efectos activos en este momento.</p>';
    UI.modal(`<div class="ico-modal">
      <div class="eyebrow">Iconos y efectos activos</div>
      <h2>${esc(d.name)}</h2>
      <div class="ico-list">${body}</div>
      <div class="bar"><button class="btn small" data-a="drawerDetail:${c.uid}">Ver carta completa</button><button class="btn ghost small" data-a="closeModal">Cerrar</button></div>
    </div>`);
  }
  UI.actions.permDrawer = (cat, tab) => openPermDrawer(cat, +(tab || 0));
  UI.actions.permIcons = uid => showPermIcons(+uid);
  UI.actions.drawerAbility = uid => { UI.closeModal(); UI.actions.ability(uid); };
  UI.actions.drawerFloat = uid => { UI.closeModal(); UI.actions.perm(uid); };
  UI.actions.drawerDetail = uid => { const c = D.g && D.g.find(+uid); if (c) UI.detail(c.id, c, D.g); };

  UI.actions.duelRelics = () => {
    const g = D.g;
    if (!g || D.busy || D.tg || g.s.pending || g.s.winner !== null) return;
    clearTimeout(D.timer); D.relicPause = true;
    UI.showRelics([{ title:'Tus reliquias', ids:g.P(0).relics }, { title:`Rival · ${g.P(1).name}`, ids:g.P(1).relics }], () => {
      if (D.g !== g) return;
      D.relicPause = false; sync(); pump();
    });
  };
  UI.actions.step = k => {
    const g = D.g, s = g.s;
    if (D.busy || D.tg || s.pending || s.winner !== null) return;
    // Respuestas de combate en turno rival o trucos de combate
    if (s.phase === 'combat' && s.step === 'tricks' && D.mode === 'tricks' && k === 'main2') {
      sfx.play('tap'); D.pass = true; D.mode = null; return pump();
    }
    if (s.active === 1 && s.phase === 'combat') {
      if (blockResponse(g)) {
        if (k === 'combat') { sfx.play('tap'); return passToBlocks(); }
        if (k === 'main2') { sfx.play('tap'); g.s.blockPriorityPassed = true; D.sel.blocks = {}; D.sel.blocker = null; D.pass = false; return actLater(() => g.declareBlockers(0, {})); }
      } else if (s.step === 'block') {
        if (k === 'combat') {
          const n = Object.values(D.sel.blocks).reduce((a, b) => a + b.length, 0);
          if (!n) return;
          sfx.play('tap'); return confirmBlocks();
        }
        if (k === 'main2') { sfx.play('tap'); D.sel.blocks = {}; D.sel.blocker = null; D.pass = false; return actLater(() => g.declareBlockers(0, {})); }
      }
      return;
    }
    if (s.active !== 0) return;
    if (s.phase === 'main1') {
      if (k === 'combat') { actLater(()=>g.beginCombat(0)); }
      else if (k === 'main2') { D.sel.atk = []; actLater(() => g.declareAttackers(0, [])); }
      else if (k === 'end') endTurn();
    } else if (s.phase === 'combat' && s.step === 'attack') {
      if (k === 'combat') {
        const allIds = g.attackersAvail(0).map(c => c.uid);
        if (!allIds.length) return;
        D.sel.atk = [];
        sfx.play('attack');
        actLater(() => g.declareAttackers(0, allIds));
      } else if (k === 'main2') {
        const u = D.sel.atk.slice();
        D.sel.atk = [];
        sfx.play(u.length ? 'attack' : 'tap');
        actLater(() => g.declareAttackers(0, u));
      } else if (k === 'end') {
        D.sel.atk = [];
        actLater(() => { g.declareAttackers(0, []); return g.endTurn(0); });
      }
    } else if (s.phase === 'main2' && k === 'end') endTurn();
  };
  function hasOpenMana(g) { return g && g.P(0).field.some(c => !c.tapped && CARDS[c.id]?.type === 'land'); }
  function isLethalOnFoe(g) {
    if (!g) return false;
    if (document.querySelector('#life1.hud-lethal')) return true;
    const avail = g.attackersAvail(0);
    return avail.length > 0 && avail.reduce((sum, c) => sum + g.stats(c).p, 0) >= g.P(1).life;
  }
  function endTurn() {
    const g = D.g;
    const go = () => { D.sel.atk = []; actLater(() => D.g.endTurn(0)); };
    if (g && g.s.active === 0 && hasOpenMana(g) && humanHasPlay(g) && UI.present?.confirmGuard) {
      UI.present.confirmGuard('endWithPlays', '¿Terminar el turno?', 'Aún tienes maná disponible y jugadas posibles en tu mano o campo.', go);
      return;
    }
    go();
  }
  function confirmAttack() {
    const g = D.g;
    if (g.s.phase === 'main1') return actLater(() => g.beginCombat(0));
    const u = D.sel.atk.slice();
    const go = () => { D.sel.atk = []; actLater(() => D.g.declareAttackers(0, u)); };
    if (!u.length && isLethalOnFoe(g) && UI.present?.confirmGuard) {
      UI.present.confirmGuard('passLethal', '¿Pasar sin atacar?', 'La previsión marca daño LETAL disponible contra el rival.', go);
      return;
    }
    go();
  }
  function confirmBlocks() { const m = D.sel.blocks; D.sel.blocks = {}; D.sel.blocker = null; D.pass = false; actLater(() => D.g.declareBlockers(0, m)); }

  /* ───────── entrada del jugador ───────── */
  function why(uid) {
    const g = D.g, s = g.s, d = CARDS[g.P(0).hand.find(c => c.uid === uid).id];
    const fast = d.type === 'instant' || (d.kw || []).includes('flash');
    if(d.col && d.col.counter)return 'Responde a un hechizo compatible cuando se abra la ventana de contrahechizos.';
    if (s.active !== 0 && !fast) return 'Solo puedes jugarla en tu turno.';
    if (s.phase === 'combat' && !fast) return 'Durante el combate solo se pueden lanzar instantáneos.';
    if (d.type === 'land') return g.P(0).landPlayed ? 'Ya jugaste una tierra este turno.' : 'Solo en tu fase principal.';
    if (g.specs(d).length && !g.optionalTargets(d) && !g.legal(0, d, 0, []).length) return 'No hay objetivos válidos.';
    return 'No tienes maná suficiente.';
  }
  UI.actions.hand = uid => {
    uid = +uid; const g = D.g; if (!g) return;
    if (D.busy) { UI.present?.enqueue('hand', uid, () => UI.actions.hand(uid)); return; }
    const s = g.s;
    const card = g.P(0).hand.find(c => c.uid === uid); if (!card) return;
    if (s.phase === 'discard' && s.active === 0) return actLater(() => g.discard(0, uid));
    if (D.tg) { const same = D.tg.uid === uid; cancelTarget(); if (same) return; }
    if (!g.playable(0, uid)) {
      const msg = why(uid); UI.reason = msg;
      if (UI.present?.showReason) { UI.present.showReason(nodeOf(uid), msg); return; }
      sfx.play('nope'); return UI.detail(card.id, null, g, card.uid);
    }
    const d = CARDS[card.id], sp = g.specs(d);
    if (sp.length) {
      const legal = legalFor(d, 0, []);
      if (legal.length) return beginTarget(uid, d, legal);
      if (!g.optionalTargets(d)) return;
    }
    actLater(() => g.play(0, uid, []));
  };
  function legalFor(d, slot, chosen) {
    const g = D.g; let l = g.legal(0, d, slot, chosen);
    if (slot === 0 && d.less) l = l.filter(t => g.payment(0, g.costOf(d, [t])) !== null);
    return l;
  }
  function specKind(d, slot) { const r = D.g.specs(d)[slot]; return typeof r === 'string' ? r : r?.s; }
  function hintFor(d, slot) {
    const k = specKind(d, slot), n = `<b>${esc(d.name)}</b>: `;
    return n + ({ own: 'elige una criatura tuya', opp: 'elige una criatura rival', c: 'elige una criatura', any: 'elige una criatura o un jugador', grave: 'elige una criatura de tu cementerio', graveAny: 'elige una criatura de un cementerio', grave_spell: 'elige una carta del cementerio', grave_permanent: 'elige un permanente de tu cementerio', opp_creature_enchantment: 'elige una criatura o encantamiento rival' }[k] || 'elige objetivo');
  }
  function beginTarget(uid, d, legal) {
    D.tg = { uid, d, chosen: [], legal, hint: hintFor(d, 0) }; sfx.play('tap');
    clearTimeout(D.timer);
    showTargetSelection();
  }
  function cancelTarget() { D.tg = null; UI.closeModal(); sync(); pump(); }
  UI.actions.cancelTarget = cancelTarget;
  function chooseTarget(t) {
    const tg = D.tg, g = D.g; if (!tg) return;
    if (!tg.legal.includes(t)) { sfx.play('nope'); return UI.toast('Ese objetivo no es válido.'); }
    tg.chosen.push(t);
    const next = tg.chosen.length;
    if (g.specs(tg.d)[next]) {
      const legal = legalFor(tg.d, next, tg.chosen);
      if (legal.length) { tg.legal = legal; tg.hint = hintFor(tg.d, next); sfx.play('tap'); return showTargetSelection(); }
      if (!g.optionalTargets(tg.d)) { D.tg = null; sfx.play('nope'); UI.toast(`${tg.d.name}: no hay un objetivo válido para el siguiente paso.`); return sync(); }
    }
    const uid = tg.uid, chosen = tg.chosen; D.tg = null;
    actLater(() => g.play(0, uid, chosen));
  }
  const isGraveTarget = tg => ['grave', 'graveAny', 'grave_spell', 'grave_permanent'].includes(specKind(tg.d, tg.chosen.length));
  function showTargetSelection() {
    sync();
    if (D.tg && isGraveTarget(D.tg)) gravePicker();
  }
  function gravePicker() {
    const g = D.g, tg = D.tg;
    const sections = g.s.players.map((p, i) => {
      const cards = p.grave.filter(c => tg.legal.includes(c.uid));
      if (!cards.length) return '';
      const title = i ? 'Cementerio rival' : 'Tu cementerio';
      return `<section class="grave-targets"><h4>${title}</h4>${choiceGrid(cards.map(c => choiceCard(c.id, 'tgt:' + c.uid)))}</section>`;
    }).join('');
    UI.modal(`<div class="eyebrow">Cementerio</div><h2>${esc(tg.d.name)}</h2><p>Elige un objetivo del cementerio.</p>${sections}<button class="btn ghost" data-a="cancelTarget">Cancelar</button>`, { onClose: cancelTarget });
  }
  UI.actions.tgt = uid => {
    const t = +uid;
    if (!D.tg || !D.tg.legal.includes(t)) return;
    UI.onModalClose = null;
    UI.closeModal();
    chooseTarget(t);
  };
  UI.actions.avatar = i => { if (D.tg && !D.busy) chooseTarget('P' + i); };
  UI.actions.perm = uid => {
    uid = +uid; const g = D.g; if (!g) return;
    if (D.busy) { const c0 = g.find(uid); if (c0 && c0.pl === 0) UI.present?.enqueue('perm', uid, () => UI.actions.perm(uid)); return; }
    const s = g.s; if (!g.find(uid)) return;
    const group = membersOf(uid).map(u => g.find(u)).filter(Boolean);
    if (D.tg) { const t = group.find(m => D.tg.legal.includes(m.uid)); return chooseTarget(t ? t.uid : uid); }
    // pila propia en selección de atacantes: el primer toque marca todas; cada toque siguiente quita una
    if (group.length > 1 && group[0].pl === 0 && s.active === 0 && !s.pending && s.winner === null && (s.phase === 'main1' || (s.phase === 'combat' && s.step === 'attack'))) {
      const able = group.filter(m => g.canAttack(m)), sel = able.filter(m => D.sel.atk.includes(m.uid));
      if (able.length) {
        if (!sel.length) { for (const m of able) D.sel.atk.push(m.uid); sfx.play('attack'); }
        else { const last = sel[sel.length - 1].uid; D.sel.atk.splice(D.sel.atk.indexOf(last), 1); sfx.play('tap'); }
        return sync();
      }
    }
    // pila en defensa: elegir el miembro adecuado
    if (group.length > 1 && s.phase === 'combat' && s.step === 'block' && s.active === 1) {
      const isBlk = m => Object.keys(D.sel.blocks).some(k => D.sel.blocks[k].includes(m.uid));
      if (group[0].pl === 0) { const pickM = group.find(m => D.sel.blocker === m.uid) || group.find(m => !isBlk(m) && s.attackers.some(a => g.canBlock(m, g.find(a)))) || group.slice().reverse().find(isBlk); if (pickM) uid = pickM.uid; }
      else if (D.sel.blocker) { const b = g.find(D.sel.blocker), cand = group.filter(m => s.attackers.includes(m.uid) && g.canBlock(b, m)).sort((x, y) => (D.sel.blocks[x.uid] || []).length - (D.sel.blocks[y.uid] || []).length); if (cand.length) uid = cand[0].uid; }
    }
    const c = g.find(uid);
    const d = CARDS[c.id];
    if (c.pl === 0 && (d.type === 'land' || d.manualDeviceMana)) {
      const colors = g.floatLandColors(0, uid);
      if (colors.length === 1) return actLater(() => g.floatLand(0, uid, colors[0]));
      if (colors.length > 1) {
        clearTimeout(D.timer);
        const tribal = d.b1?.chooseType === 'deckLand' && c.chosenType;
        const hint = tribal && !g.hasLanternMana?.(0) ? `El maná de color queda reservado para ${esc(tribal)}.` : 'Elige el maná que quieres dejar flotando.';
        return UI.modal(`<h2>${esc(d.name)}</h2><p>${hint}</p><div class="bar mana-choices">${colors.map(color => `<button class="btn gold" data-a="floatLand:${uid}:${color}">${UI.pip(color)}</button>`).join('')}</div><button class="btn ghost" data-a="closeModal">Cancelar</button>`, { onClose: pump });
      }
    }
    if (blockResponse(g)) return UI.detail(c.id, c, g);
    if (g.isCreature(c) && s.winner === null && !s.pending) {
      // defensa: tu criatura → atacante (tocar una bloqueadora quita su bloqueo y permite reasignarlo o dejarla sin bloquear)
      if (s.phase === 'combat' && s.step === 'block' && s.active === 1) {
        if (c.pl === 0) {
          const key = Object.keys(D.sel.blocks).find(k => D.sel.blocks[k].includes(uid));
          if (key) {
            D.sel.blocks[key] = D.sel.blocks[key].filter(x => x !== uid);
            if (!D.sel.blocks[key].length) delete D.sel.blocks[key];
            const opts = s.attackers.filter(a => g.canBlock(c, g.find(a)));
            D.sel.blocker = opts.length > 1 ? uid : null;
            sfx.play('tap'); return sync();
          }
          if (D.sel.blocker === uid) {
            D.sel.blocker = null; sfx.play('tap'); return sync();
          }
          const opts = s.attackers.filter(a => g.canBlock(c, g.find(a)));
          if (!opts.length) { sfx.play('nope'); return UI.toast(c.tapped ? 'Está girada: no puede bloquear.' : 'No puede bloquear a ningún atacante.'); }
          if (opts.length === 1) { (D.sel.blocks[opts[0]] = D.sel.blocks[opts[0]] || []).push(uid); D.sel.blocker = null; }
          else D.sel.blocker = uid;
          sfx.play('tap'); return sync();
        }
        if (D.sel.blocker && s.attackers.includes(uid)) {
          if (!g.canBlock(g.find(D.sel.blocker), c)) { sfx.play('nope'); return UI.toast('No puede bloquear a esa criatura.'); }
          (D.sel.blocks[uid] = D.sel.blocks[uid] || []).push(D.sel.blocker); D.sel.blocker = null; sfx.play('tap'); return sync();
        }
      }
      // ataque: tocar tu criatura ya significa «ataca»
      if (c.pl === 0 && s.active === 0 && (s.phase === 'main1' || (s.phase === 'combat' && s.step === 'attack'))) {
        if (g.canAttack(c)) { const k = D.sel.atk.indexOf(uid); if (k >= 0) D.sel.atk.splice(k, 1); else D.sel.atk.push(uid); sfx.play(k >= 0 ? 'tap' : 'attack'); return sync(); }
        UI.reason = d.minCombatLands && g.lands(0).length < d.minCombatLands ? `Necesita ${d.minCombatLands} tierras para atacar o bloquear.` : c.tapped ? 'Está girada.' : g.kw(c, 'defender') ? 'Tiene Defensor: no puede atacar.' : 'Acaba de llegar: podrá atacar el próximo turno.';
      }
    }
    UI.detail(c.id, c, g);
  };
  UI.actions.b2grave = (uid, k) => { UI.closeModal(); actLater(() => D.g.b2UseGrave(0, +uid, +k)); };
  UI.actions.grave = i => {
    if (D.tg && isGraveTarget(D.tg)) return gravePicker();
    const p = D.g.P(+i);
    UI.modal(`<div class="eyebrow">Cementerio</div><h2>${+i ? esc(p.name) : 'Tus cartas'}</h2><div class="cardrow wrap">${p.grave.slice().reverse().map(c => `<div>${UI.cardHTML(c.id, { uid:c.uid, attrs:` data-a="graveDetail:${c.uid}"` })}${D.g.canCastGrave(0,c.uid) ? `<button class="btn" data-a="graveCast:${c.uid}">${UI.graveCastLabel(D.g,c)}</button>` : ''}${!+i && D.g.b2GraveAbilities ? D.g.b2GraveAbilities(0,c.uid).map(x => `<button class="btn gold" data-a="b2grave:${c.uid}:${x.k}">${UI.textHTML(x.a.label)}</button>`).join('') : ''}</div>`).join('') || '<p class="mute">Vacío.</p>'}</div>`);
  };
  UI.actions.graveDetail = uid => { for(const p of D.g.s.players) { const c=p.grave.find(c=>c.uid===+uid); if(c)return UI.detail(c.id,null,D.g,+uid); } };
  UI.actions.foretell52 = uid => { UI.closeModal(); actLater(() => D.g.foretell(0, +uid)); };
  UI.actions.graveCast = uid => { UI.closeModal(); actLater(()=>D.g.castGrave(0,+uid)); };
  UI.actions.cycle = uid => { UI.closeModal(); actLater(()=>D.g.cycle(0,+uid)); };
  UI.actions.exile = i => {
    const p = D.g.P(+i);
    UI.modal(`<div class="eyebrow">Exilio</div><h2>${+i ? esc(p.name) : 'Tus cartas'}</h2><p>Las cartas exiliadas por Foragers o un encantamiento regresan cuando sale su fuente. Las cartas con permiso temporal muestran un botón cuando puedes jugarlas.</p><div class="cardrow wrap">${(p.exile || []).map(c => `<div>${c.faceDown && +i ? UI.backHTML('big') : UI.cardHTML(c.id)}${!+i && D.g.canExternal(0,c.uid,'exile') ? `<button class="btn" data-a="external:exile:${c.uid}">Jugar desde el exilio</button>` : ''}</div>`).join('') || '<p class="mute">Vacío.</p>'}</div>`);
  };
  UI.actions.library = i => {const g=D.g,p=g.P(+i),readers=!+i&&g.sources(0).filter(s=>(s.d.b1||{}).mihail||MR.fxData(s.d).topArtifacts24||MR.fxData(s.d).daredevil34);if(!readers||!readers.length)return UI.modal(`<h2>Biblioteca</h2><p>${p.lib.length} cartas. No puedes mirar la carta superior.</p>`);const c=p.lib[0];UI.modal(`<h2>${esc(readers.map(s=>s.d.name).join(' · '))} · carta superior</h2>${c?UI.cardHTML(c.id):'<p>Biblioteca vacía</p>'}${c&&g.canExternal(0,c.uid,'library')?`<button class="btn" data-a="external:library:${c.uid}">Lanzar desde la biblioteca</button>`:''}`);};
  UI.actions.external = (zone,uid) => {UI.closeModal();actLater(()=>D.g.castExternal(0,+uid,zone));};
  UI.actions.floatLand = (uid, color) => {
    UI.onModalClose = null;
    UI.closeModal();
    actLater(() => D.g.floatLand(0, +uid, color));
  };
  UI.actions.cancelDuelChoice = () => {
    if (!D.g?.canCancelChoice(0) || D.busy) return;
    UI.modalSticky = false;
    UI.closeModal();
    actLater(() => D.g.cancelChoice(0));
  };
  UI.actions.pick = k => { UI.modalSticky = false; UI.closeModal(); actLater(() => D.g.choose(+k)); };
  UI.actions.pickTab = key => { D.pickTab = key; showPick(); };
  UI.actions.abilityUse = (uid,k) => { const c=D.g.find(+uid); if(!c || c.pl!==0 || D.g.blanked(c))return; UI.closeModal(); actLater(()=>D.g.useAbility(0,{uid:c.uid,instance:c.instance},+k)); };
  UI.actions.ability = uid => {
    UI.closeModal();
    // v0.2.96: si la única habilidad es equipar, no se pregunta «Elige una habilidad» con una sola opción:
    // se pasa directo a elegir la criatura (Cancelar sigue ahí).
    const c = D.g.find(+uid), abs = c && c.pl === 0 && !D.g.blanked(c) ? D.g.abilities(c) : [];
    if (abs.length === 1 && (abs[0].mechEquip || abs[0].kind === 'equip') && D.g.abilityOK(c, abs[0], 0)) {
      actLater(() => D.g.useAbility(0, { uid: c.uid, instance: c.instance }, 0));
      return;
    }
    actLater(() => D.g.activate(0, +uid));
  };
  function choiceCard(id, action, label) {
    const attrs = action ? ` data-a="${action}"` : '';
    return `<div class="choice-card">${UI.cardHTML(id, { cls: action ? 'playable' : 'dim', attrs })}${label ? `<button class="btn choice-caption" ${action ? attrs : 'disabled'}>${label}</button>` : ''}</div>`;
  }
  function choiceGrid(cards) {
    return cards.length ? `<div class="pickrow choice-grid">${cards.join('')}</div>` : '';
  }
  function showPick() {
    const g = D.g, q = g && g.s.pending;
    if (!q || q.pl !== 0) return;
    if (UI.stack?.handleResponse && UI.stack.handleResponse(g, D, actLater)) return;
    if (q.type === 'choice') {
      const cancel = g.canCancelChoice(0) && !q.choices.some(c => c.label === 'Cancelar' && c.value === null && !c.disabled)
        ? '<div class="bar"><button class="btn ghost" data-a="cancelDuelChoice">Cancelar elección</button></div>' : '';
      const tribal = q.action.kind === 'b1_type' && CARDS[q.action.source?.id]?.b1?.chooseType === 'deckLand';
      const source = q.action.kind === 'col_ability' ? g.find(q.action.source?.uid) : null;
      const abilities = source ? g.abilities(source) : [];
      const cards = [], buttons = [];
      const tabs = q.action.tabs || null;
      if (D.pickQ !== q) { D.pickQ = q; D.pickTab = null; }
      const activeTab = tabs ? (tabs.find(t => t.key === D.pickTab) || tabs[0]).key : null;
      const tabBar = tabs ? `<div class="pick-tabs">${tabs.map(t => `<button class="btn${t.key === activeTab ? ' gold' : ''}" aria-selected="${t.key === activeTab}" data-a="pickTab:${t.key}">${UI.textHTML(t.label)}</button>`).join('')}</div>` : '';
      q.choices.forEach((c, k) => {
        if (tabs && c.tab !== undefined && c.tab !== activeTab) return;
        const action = c.disabled ? null : 'pick:' + k;
        const label = UI.textHTML(c.label);
        if (c.id) {
          cards.push(choiceCard(c.id, action, label));
          return;
        }
        const ability = abilities[c.value];
        const content = ability ? UI.activationLabel(label, UI.abilityMana(g, source, ability)) : label;
        buttons.push(`<button class="btn ${ability ? 'gold activation' : 'big'}" ${action ? `data-a="${action}"` : 'disabled'}>${content}</button>`);
      });
      UI.modal(`<div class="eyebrow">Decisión de carta</div><h2>${UI.textHTML(q.title)}</h2><p>${UI.textHTML(q.text)}</p>${tabBar}${choiceGrid(cards)}${buttons.length ? `<div class="pick-buttons${tribal ? ' tribal-choices' : ''}">${buttons.join('')}</div>` : ''}${cancel}`, { sticky: true });
      return;
    }
    const any = q.ok.some(Boolean);
    UI.modal(`<div class="eyebrow">Tu biblioteca</div><h2>Elige una carta</h2><p>${q.optional ? 'Puedes llevarte una de las cartas iluminadas.' : 'Llévate una a la mano.'} El resto va al fondo.</p>${choiceGrid(q.cards.map((c, k) => choiceCard(c.id, q.ok[k] ? 'pick:' + k : null)))}${q.optional || !any ? '<button class="btn" data-a="pick:-1">No llevar ninguna</button>' : ''}`, { sticky: true });
  }
  UI.actions.playRushLand = () => { if (D.g && D.g.canPlayRushLand && D.g.canPlayRushLand(0)) act(() => D.g.playRushLand(0)); };
  UI.actions.mull = () => actLater(() => D.g.mulligan(0));
  UI.actions.keep = () => { UI.modalSticky = false; UI.closeModal(); actLater(() => { if (AI.wantsMulligan(D.g, 1)) D.g.mulligan(1); return D.g.keep(); }); };
  function showMulligan() {
    const g = D.g, h = g.P(0).hand, lands = h.filter(c => CARDS[c.id].type === 'land').length;
    setMarkup($('#hint'), `Mano inicial: ${h.length} cartas, ${lands} tierra${lands === 1 ? '' : 's'}`);
    const m = $('#mullbar') || (() => { const e = document.createElement('div'); e.id = 'mullbar'; $('#duel').appendChild(e); return e; })();
    const mb = UI.art && UI.art('ui.banner_mulligan');
    if (mb) { m.classList.add('has-banner'); m.style.backgroundImage = `linear-gradient(180deg, rgba(10,16,23,.74), rgba(10,16,23,.92)), url('${mb}')`; }
    // v0.2.93: .mull-plate recibe la placa banner_mulligan del tema activo vía CSS (html.tb-ok-mulligan).
    m.innerHTML = `<div class="eyebrow">${esc(D.opts.title || 'Duelo')}</div><div class="mull-plate"><h2>Tu mano inicial</h2></div><p>${h.length} cartas${g.s.rush ? ` · ⚡ Mazo de tierras aparte (${(g.P(0).landLib || []).length})` : ` · ${lands} tierra${lands === 1 ? '' : 's'}`}. Puedes cambiarla una vez gratis.</p><div class="bar"><button class="btn" data-a="mull" ${g.s.mull[0] ? 'disabled' : ''}>Mulligan</button><button class="btn gold" data-a="keep">Conservar</button></div>`;
  }

  /* ───────── motor de acciones ───────── */
  function clearWatchdog() { clearTimeout(D.watchdog); D.watchdog = null; }
  function recoverAI(g) {
    const s = g && g.s; if (!s || s.winner !== null) return false;
    if (s.pending && s.pending.pl === 1) {
      if (!g.autoChoose()) { s.pending = null; g.continueAfterChoice(); }
      return true;
    }
    if (s.phase === 'begin' && !s.pending) { try { g.finishStartTurn(s.active); } catch (e) { console.error(e); D.lastErr = e.message; } if (g.s.phase === 'begin') { g.s.pending = null; g.s.phase = 'main1'; } return true; }
    if (s.phase === 'end' && !s.pending) { if (s.endStep) return g.advanceEndStep(); g.cleanup(s.active); return true; }
    if (s.phase === 'discard' && s.active === 1) {
      const h = g.P(1).hand;
      if (h.length) return g.discard(1, h[h.length - 1].uid);
      g.cleanup(1); return true;
    }
    if (s.phase === 'combat') {
      if (s.step === 'attack' && s.active === 1) return g.declareAttackers(1, []);
      // v0.2.93: si «sin bloqueos» es ilegal (Vinebred Brawler debe ser bloqueada), bloqueo legal mínimo.
      if (s.step === 'block' && s.active === 0) return g.declareBlockers(1, {}) || g.declareBlockers(1, AI.legalBlocks ? AI.legalBlocks(g, 1, {}) : {});
      if (s.step === 'tricks' || s.step === 'second') return g.combatDamage();
    }
    if (s.active === 1 && (s.phase === 'main1' || s.phase === 'main2')) {
      const prevPhase = s.phase;
      if (!g.endTurn(1) || (g.s.active === 1 && g.s.phase === prevPhase)) g.cleanup(1);
      return true;
    }
    return false;
  }
  function armWatchdog() {
    clearWatchdog();
    const g = D.g; if (!g || D.relicPause || g.s.winner !== null) return;
    const s = g.s;
    const aiControlled = s.active === 1 || (s.pending && s.pending.pl === 1) || s.phase === 'begin' || s.phase === 'end' || (s.phase === 'combat' && s.step === 'block' && s.active === 0);
    if (!aiControlled) return;
    const sig = `${s.turn}|${s.active}|${s.phase}|${s.step}|${s.pending ? s.pending.pl : ''}`;
    D.watchdog = setTimeout(() => {
      if (D.g !== g || D.relicPause || g.s.winner !== null) return;
      const cur = `${g.s.turn}|${g.s.active}|${g.s.phase}|${g.s.step}|${g.s.pending ? g.s.pending.pl : ''}`;
      if (cur !== sig) return;
      console.warn('ManaRogue watchdog: destrabando turno/fase', cur, D.lastErr || '');
      if (D.lastErr) UI.toast('Error IA: ' + D.lastErr);
      D.lastErr = null; D.busy = false; D.step = null;
      if (recoverAI(g)) { try { sync(); } catch (e) { console.error(e); } }
      pump();
    }, Math.max(400, Math.round(4500 * UI.tf())));
  }
  function actLater(fn) { act(fn); }
  async function act(fn) {
    const g = D.g; if (!g || D.busy || D.relicPause) return false;
    D.busy = true; clearTimeout(D.timer); clearWatchdog();
    const session = D.session, geometry = geometryKey(g), input = MR.perf?.beginInput() ?? null;
    D._beforeMana = UI.fxBus?.captureMana ? UI.fxBus.captureMana(g) : null;
    let ok = false; let threw = false;
    try { ok = fn(); } catch (e) {
      threw = true;
      const loc = (e && e.stack || '').split('\n').slice(1, 3).map(s => s.replace(/.*\/([^/)]+:\d+:\d+).*/, '$1').trim()).filter(Boolean).join(' <- ');
      D.lastErr = (e && e.message || String(e)) + (loc ? ' @ ' + loc : '');
      console.error(e);
    }
    const fx = g.takeFx();
    const aiTurn = g.s.active === 1 || (g.s.pending && g.s.pending.pl === 1) || g.s.phase === 'begin' || g.s.phase === 'end';
    if (threw && !aiTurn && UI.toast) UI.toast('Error: ' + D.lastErr);
    if (ok === false && (!fx.length || aiTurn)) {
      D.busy = false; D.step = null;
      if (aiTurn || threw) {
        D.aiFails = (D.aiFails || 0) + 1;
        if (D.aiFails >= 2) { D.aiFails = 0; recoverAI(g); }
        try { sync(); } catch (e) { console.error(e); }
        pump();
        return false;
      }
      sfx.play('nope'); try { sync(); } catch (e) { console.error(e); } return false;
    }
    D.aiFails = 0;
    if (D.opts.onSave) try { D.opts.onSave(g); } catch (e) { console.error(e); }
    try {
      await animate(fx, captureMotion(fx, geometry !== geometryKey(g)), session);
    } catch (e) {
      console.error(e);
      if (inDuel(session) && D.busy) {
        D.busy = false; D.step = null;
        try { sync(); } catch (err) { console.error(err); }
      }
    }
    if (!inDuel(session)) return ok;
    MR.perf?.paint(input);
    if (D.lastSyncErr && UI.toast) { UI.toast('Error UI: ' + D.lastSyncErr); D.lastSyncErr = null; }
    // El toque guardado se ejecuta y, pase lo que pase, el juego vuelve a avanzar: pump() no hace nada si
    // ese toque ya lanzó otra acción (D.busy), y si solo mostró un aviso evita que el turno rival se congele.
    UI.present?.flushQueue?.(item => {
      if (!D.g || D.busy || D.g.s.winner !== null) return false;
      if (item.kind === 'hand') return !!D.g.P(0).hand.find(c => c.uid === item.payload);
      if (item.kind === 'perm') return !!D.g.find(item.payload);
      return item.kind === 'primary' && !!D.primary;
    });
    pump();
    return ok;
  }
  function later(ms, fn) { clearTimeout(D.timer); D.timer = setTimeout(fn, ms * UI.tf()); }
  function pace(step, fallback, meta) { return UI.present?.paceMs ? UI.present.paceMs(step, meta) : fallback; }
  /* Todo lo que avanza sin intervención del jugador. */
  function pump() {
    const g = D.g; if (!g || D.busy || D.relicPause) return;
    const s = g.s;
    const mb = $('#mullbar');
    if (s.phase !== 'mulligan' && mb) mb.remove();
    if (s.winner !== null) { clearWatchdog(); if (!D.ended) { D.ended = true; later(pace('showEnd', 650), showEnd); } return; }
    if (s.phase === 'mulligan') { clearWatchdog(); return showMulligan(); }
    if (s.pending) {
      // Activated abilities can ask the AI to choose directly, outside engine.flush().
      // Resolve by decision owner: a human choice can also happen during the AI turn.
      if (s.pending.pl === 1) { armWatchdog(); return later(pace('aiPending', 350), () => act(() => g.autoChoose())); }
      clearWatchdog();
      if ($('#overlay').hidden) showPick();
      return;
    }
    if (s.phase === 'begin') {
      armWatchdog();
      return later(pace('begin', 180), () => act(() => { if (g.s.phase === 'begin' && !g.s.pending) { g.finishStartTurn(g.s.active); return true; } return false; }));
    }
    if (s.phase === 'end') {
      armWatchdog();
      return later(pace('end', 180), () => act(() => { if (g.s.endStep) return g.advanceEndStep(); g.cleanup(g.s.active); return true; }));
    }
    if (s.phase === 'discard' && s.active === 1) {
      armWatchdog();
      return later(pace('discard', 220), () => act(() => { const h = g.P(1).hand; return h.length ? g.discard(1, h[h.length - 1].uid) : (g.cleanup(1), true); }));
    }
    if (s.phase !== 'combat') { D.pass = false; D.mode = null; }
    const modalOpen = !$('#overlay')?.hidden;
    if (s.phase === 'combat') {
      if (s.step === 'attack') {
        if (s.active === 1) { armWatchdog(); return later(pace('aiAttack', 500), () => act(() => g.declareAttackers(1, AI.chooseAttack(g, 1)))); }
        clearWatchdog();
        if (!D.tg && !modalOpen && !g.attackersAvail(0).length && !humanHasPlay(g)) {
          return later(pace('autoPass', 420), () => {
            if (D.g !== g || D.busy || D.tg || D.relicPause || !$('#overlay')?.hidden) return;
            if (g.s.active === 0 && g.s.phase === 'combat' && g.s.step === 'attack' && !g.attackersAvail(0).length && !humanHasPlay(g)) {
              act(() => g.declareAttackers(0, []));
            }
          });
        }
        return;
      }
      if (s.step === 'block') {
        if (s.active === 0) { armWatchdog(); return later(pace('aiBlocks', 500), () => act(() => g.declareBlockers(1, AI.chooseBlocks(g, 1)))); }
        if (blockResponse(g)) {
          clearWatchdog();
          if (!D.tg && !modalOpen && !humanHasPlay(g)) {
            return later(pace('blockWindow', 280), () => {
              if (D.g !== g || D.busy || D.tg || D.relicPause || !$('#overlay')?.hidden) return;
              if (blockResponse(g) && !humanHasPlay(g)) passToBlocks();
            });
          }
          return sync();
        }
        if (!g.blockersAvail(0).length) { armWatchdog(); return later(pace('noBlockers', 700), () => act(() => g.declareBlockers(0, {}))); }
        clearWatchdog(); return;                     // el jugador elige bloqueadores
      }
      if (s.step === 'tricks') {
        const t = AI.trick(g, 1);
        if (t) { armWatchdog(); return later(pace('trick', 550), () => act(() => g.play(1, t.uid, t.targets))); }
        if (!D.pass && humanTricks()) { clearWatchdog(); D.mode = 'tricks'; return sync(); }
        D.mode = null;
        armWatchdog();
        return later(pace('damage', 380), () => act(() => g.combatDamage()));
      }
      if (s.step === 'second') { armWatchdog(); return later(pace('secondStrike', 320), () => act(() => g.combatDamage())); }
    }
    if (s.active === 1 && (s.phase === 'main1' || s.phase === 'main2')) {
      armWatchdog();
      const pSig = `${s.turn}|${s.phase}`;
      if (D.aiPhaseSig !== pSig) { D.aiPhaseSig = pSig; D.aiPhaseSteps = 0; }
      if (++D.aiPhaseSteps > 25) {
        D.aiPhaseSteps = 0;
        return later(250, () => act(() => recoverAI(g)));
      }
      let a = null;
      try { a = AI.next(g, 1); } catch (e) { console.error(e); a = null; }
      if (!a) return later(pace('aiEnd', 320, { trivial: !g.P(1).field.length }), () => act(() => g.endTurn(1)));
      const trivial = a.type === 'land' || a.type === 'mana' || (a.type === 'play' && CARDS[a.id]?.type === 'land');
      return later(pace(a.type === 'play' ? 'aiPlay' : 'aiOther', a.type === 'play' ? 520 : 420, { trivial }), () => act(() => AI.apply(g, 1, a)));
    }
    // Auto-pase de fases cuando el jugador no tiene jugadas posibles en su turno
    if (s.active === 0 && !D.tg && !modalOpen && (s.phase === 'main1' || s.phase === 'main2')) {
      clearWatchdog();
      if (s.phase === 'main1' && !D.sel.atk.length && !humanHasPlay(g)) {
        const canFight = g.attackersAvail(0).length > 0 || hasCombatStartTrigger(g);
        return later(pace('autoPass', 520), () => {
          if (D.g !== g || D.busy || D.tg || D.relicPause || !$('#overlay')?.hidden) return;
          if (g.s.active !== 0 || g.s.phase !== 'main1' || D.sel.atk.length || humanHasPlay(g)) return;
          if (g.attackersAvail(0).length > 0 || hasCombatStartTrigger(g)) act(() => g.beginCombat(0));
          else act(() => g.endTurn(0));
        });
      }
      if (s.phase === 'main2' && !humanHasPlay(g)) {
        return later(pace('autoPass', 520), () => {
          if (D.g !== g || D.busy || D.tg || D.relicPause || !$('#overlay')?.hidden) return;
          if (g.s.active !== 0 || g.s.phase !== 'main2' || humanHasPlay(g)) return;
          act(() => g.endTurn(0));
        });
      }
    }
    clearWatchdog();
  }

  /* ───────── animaciones ───────── */
  const MOVES = new Set(['cast', 'enter', 'die', 'bounce', 'exile', 'draw', 'discard', 'transform', 'tap', 'ctr', 'pump', 'attack', 'blocks', 'strikes']);
  function geometryKey(g) {
    return [g.s.phase === 'combat', g.P(0).hand.map(c => c.uid).join(','),
      ...g.s.players.map(p => p.field.map(c => `${c.uid}:${c.id}`).join(','))].join('|');
  }
  function captureMotion(fx, changed) {
    if (!changed && !fx.some(event => MOVES.has(event.t))) { MR.perf?.geometry(0); return null; }
    const zones = new Set();
    for (const ev of fx) {
      if (ev.t === 'draw' || ev.t === 'discard' || ev.t === 'bounce' || ev.t === 'tobottom') zones.add('#hand [data-k]');
      // Las filas de criaturas son #crea0/#crea1 (no existen #row0/#row1).
      const board = () => { zones.add('#crea0 [data-k], #crea1 [data-k]'); zones.add('#supports0 [data-k], #supports1 [data-k]'); zones.add('#lands0 [data-k], #lands1 [data-k]'); };
      if (ev.t === 'cast') { zones.add('#hand [data-k]'); board(); }
      if (ev.t === 'enter' || ev.t === 'die' || ev.t === 'exile' || ev.t === 'strikes' || ev.t === 'attack' || ev.t === 'blocks' || ev.t === 'tap' || ev.t === 'untap' || ev.t === 'transform' || ev.t === 'bounce' || ev.t === 'ctr' || ev.t === 'pump') board();
    }
    if (zones.size) zones.add('#hand [data-k]');
    const sel = zones.size ? [...zones].join(', ') : '#duel [data-k]';
    const nodes = document.querySelectorAll(sel);
    const poses = new Map();
    // Agrupar todas las lecturas de geometría antes de cualquier escritura
    for (const node of nodes) poses.set(node.dataset.k, { n: node, r: node.getBoundingClientRect(), w: node.offsetWidth, h: node.offsetHeight });
    MR.perf?.geometry(nodes.length);
    return poses;
  }
  const EASE = 'cubic-bezier(.2,.85,.25,1)';
  function anim(n, frames, o) {
    try {
      const k = UI.tf();
      if (o && k !== 1) { o = Object.assign({}, o); if (o.duration) o.duration *= k; if (o.delay) o.delay *= k; }
      const a = n.animate(frames, o);
      const maxMs = Math.max(400, ((o && o.duration) || 350) + ((o && o.delay) || 0) + 450);
      const finished = new Promise(resolve => {
        const fallback = setTimeout(resolve, maxMs);
        const done = () => { clearTimeout(fallback); resolve(); };
        Promise.resolve(a.finished).then(done, done);
      });
      return { finished };
    } catch (e) { return { finished: Promise.resolve() }; }
  }
  function flyFrom(n, from, dur, to = n.getBoundingClientRect()) {
    if (!to.width) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2), sc = Math.max(0.2, Math.min(3, from.width / to.width));
    if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5 && Math.abs(sc - 1) < 0.03) return;
    anim(n, [{ transform: `translate(${dx}px,${dy}px) scale(${sc})` }, { transform: 'translate(0,0) scale(1)' }], { duration: dur || 320, easing: EASE, composite: 'add' });
  }
  function ghost(b, cls, ms) {
    const n = b.n, c = { x: b.r.left + b.r.width / 2, y: b.r.top + b.r.height / 2 };
    n.removeAttribute('data-k'); n.removeAttribute('data-a'); n.className += ' ghost ' + cls;
    n.style.cssText = `position:fixed;left:${c.x - b.w / 2}px;top:${c.y - b.h / 2}px;width:${b.w}px;height:${b.h}px;margin:0;--pw:${b.w}px;--cw:${b.w}px;--lw:${b.w}px`;
    $('#fx').appendChild(n); fxLater(() => n.remove(), ms * UI.tf());
  }
  /* ── salidas del campo con causa (0.2.23) ──
   * shatter: la mató una criatura → se quiebra en esquirlas de cristal
   * explode: daño que no es de combate → estalla en fuego
   * dissolve: destrucción sin daño, sacrificio… → se desintegra en ceniza
   * void: exiliada → la absorbe un agujero negro */
  const RM = (() => { try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const T = ms => ms * UI.tf(), rnd = (a, b) => a + Math.random() * (b - a);
  function fxLayer(c, w, h, cls) {
    const box = document.createElement('div'); box.className = 'fxbox ' + (cls || '');
    box.style.cssText = `left:${c.x - w / 2}px;top:${c.y - h / 2}px;width:${w}px;height:${h}px`;
    $('#fx').appendChild(box); return box;
  }
  function useFxTexture(node, key) {
    const texture = UI.art?.(key);
    if (!texture) return;
    node.style.backgroundImage = `url('${texture}')`;
    node.classList.add('has-fx-texture');
  }
  function cardCopy(b) {
    const n = b.n.cloneNode(true); n.removeAttribute('data-k'); n.removeAttribute('data-a'); n.removeAttribute('id');
    n.classList.remove('attacking', 'tapped', 'sel', 'pop-in', 'slam'); n.classList.add('ghost');
    n.style.cssText = `position:absolute;left:0;top:0;width:${b.w}px;height:${b.h}px;margin:0;--pw:${b.w}px;--cw:${b.w}px;--lw:${b.w}px`;
    return n;
  }
  function particles(c, n, o, layer = $('#fx')) {
    const remaining = profile().particles - (layer?.querySelectorAll('.fxparts > i').length || 0);
    n = Math.min(n, remaining);
    if (!layer || n <= 0) return;
    const box = document.createElement('div'); box.className = 'fxparts'; box.style.left = c.x + 'px'; box.style.top = c.y + 'px';
    for (let k = 0; k < n; k++) {
      const i = document.createElement('i'), a = o.angle ? o.angle(k) : rnd(0, Math.PI * 2), d = rnd(o.min, o.max), sz = rnd(o.s0, o.s1);
      i.style.cssText = `width:${sz}px;height:${sz}px;margin:${-sz / 2}px;background:${o.colors[k % o.colors.length]};box-shadow:0 0 ${sz * 1.6}px ${o.glow || o.colors[0]}`;
      box.appendChild(i);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d + (o.fall || 0), from = o.inward ? `translate(${dx}px,${dy}px)` : 'translate(0,0)', to = o.inward ? 'translate(0,0)' : `translate(${dx}px,${dy}px)`;
      anim(i, [{ transform: from + ' scale(1)', opacity: 1 }, { transform: to + ` scale(${o.end == null ? 0.2 : o.end})`, opacity: 0 }], { duration: rnd(o.t0, o.t1), delay: o.delay ? rnd(0, o.delay) : 0, easing: o.ease || 'cubic-bezier(.15,.7,.3,1)', fill: 'both' });
    }
    layer.appendChild(box); setTimeout(() => box.remove(), T((o.t1 || 900) + (o.delay || 0) + 80));
  }
  const IMPACTS = {
    summon: { art: 'fx.summon_circle', color: '#ffd477' },
    spell: { art: 'fx.explosion_embers', color: '#ffa064' },
    clash: { art: 'fx.clash', color: '#ffd1a0' },
    face: { art: 'fx.face_hit', color: '#ff7e68' },
    heal: { art: 'fx.heal', color: '#a3ffc6' }
  };
  function impactFx(r, kind, color, layer = $('#fx'), elCode = null) {
    if (RM || !r.width || !layer) return;
    if ((kind === 'spell' || kind === 'face' || kind === 'combat' || kind === 'clash') && UI.anim063?.spawnDamageVfx(r, kind, { color, layer })) return;
    const { rings, sparks, impactLimit } = profile();
    if (layer.querySelectorAll('.fx-impact').length >= impactLimit) return;
    const effect = IMPACTS[kind], size = kind === 'summon' ? Math.max(88, Math.min(190, Math.max(r.width, r.height) * 1.58)) : Math.max(66, Math.min(156, Math.max(r.width, r.height) * 1.3));
    const point = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const effectColor = color || effect.color;
    const n = document.createElement('div');
    n.className = 'fx-impact';
    n.dataset.kind = kind;
    n.dataset.detail = rings === 2 ? 'full' : sparks ? 'normal' : 'light';
    n.style.cssText = 'left:' + point.x + 'px;top:' + point.y + 'px;width:' + size + 'px;height:' + size + 'px';
    n.style.setProperty('--impact-color', effectColor);
    layer.appendChild(n);

    const effects = [];
    for (let i = 0; i < rings; i++) {
      const ring = document.createElement('i');
      ring.className = 'fx-impact-ring';
      n.appendChild(ring);
      effects.push(anim(ring, [
        { transform: 'scale(.47)', opacity: 0 },
        { transform: 'scale(.82)', opacity: .95, offset: .22 },
        { transform: 'scale(1.44)', opacity: 0 }
      ], { duration: sparks ? 480 : 320, delay: i * 130, easing: 'ease-out', fill: 'both' }).finished);
    }
    const sealMap = { w: 's', u: 'm', b: 'n', r: 'f', g: 'v', s: 's', m: 'm', n: 'n', f: 'f', v: 'v', c: 'c' };
    const sealCol = elCode ? (sealMap[String(elCode)[0].toLowerCase()] || 'c') : null;
    const summonArtKey = (kind === 'summon' && sealCol && UI.art?.('fx.cast_seal_' + sealCol)) ? ('fx.cast_seal_' + sealCol) : effect.art;
    const art = sparks && UI.art?.(summonArtKey);
    if (art) {
      const img = document.createElement('img');
      img.src = art; img.alt = ''; img.className = 'fx-impact-art';
      n.appendChild(img);
      effects.push(anim(img, [
        { transform: 'scale(.48) rotate(-14deg)', opacity: 0 },
        { transform: 'scale(1.06) rotate(2deg)', opacity: 1, offset: .22 },
        { transform: 'scale(1.16) rotate(10deg)', opacity: .96, offset: .64 },
        { transform: 'scale(1.38) rotate(22deg)', opacity: 0 }
      ], { duration: kind === 'summon' ? 980 : (rings === 2 ? 840 : 620), easing: 'ease-out', fill: 'both' }).finished);
    }
    if (sparks) particles(point, sparks, {
      colors: [effectColor, '#fff1cc', '#fff'], min: size * .44, max: size * .9,
      s0: 2, s1: rings === 2 ? 6 : 4, t0: 280, t1: rings === 2 ? 620 : 430, delay: 70
    }, layer);
    if (kind === 'summon' && sealCol === 's' && sparks) {
      const pilSrc = UI.art?.('fx.summon_pillar');
      if (pilSrc) {
        const pil = document.createElement('img');
        pil.src = pilSrc; pil.alt = ''; pil.className = 'fx-summon fx-screen';
        const pw = Math.max(54, r.width * 1.15), ph = Math.max(120, r.height * 1.9);
        pil.style.cssText = `left:${point.x - pw / 2}px;top:${point.y - ph / 2 - r.height * 0.34}px;width:${pw}px;height:${ph}px;filter:brightness(1.25) drop-shadow(0 0 14px #fff2b2);`;
        layer.appendChild(pil);
        anim(pil, [
          { transform: 'scaleY(0.1) scaleX(0.6)', opacity: 0 },
          { transform: 'scaleY(1.05) scaleX(1)', opacity: 1, offset: 0.2 },
          { transform: 'scaleY(1) scaleX(0.92)', opacity: 0.85, offset: 0.58 },
          { transform: 'scaleY(1.08) scaleX(0.7)', opacity: 0 }
        ], { duration: 760, easing: 'ease-out', fill: 'both' }).finished.then(() => pil.remove());
      }
    }
    Promise.all(effects).then(() => n.remove());
  }
  /* esquirlas optimizadas (6 fragmentos ligeros en GPU + grietas visibles antes de estallar) */
  function shatter(b) {
    const c = { x: b.r.left + b.r.width / 2, y: b.r.top + b.r.height / 2 }, box = fxLayer(c, b.w, b.h, 'shatter');
    const ix = rnd(38, 62), iy = rnd(36, 58);
    // Dividir en 6 triángulos/cuadriláteros exactos desde el centro de impacto (sin solapes ni huecos)
    const ring6 = [[0, 0], [52 + rnd(-10, 10), 0], [100, 0], [100, 100], [48 + rnd(-10, 10), 100], [0, 100]];
    const crack = document.createElement('div');
    crack.className = 'crackflash';
    crack.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${ring6.map(p => `<line x1="${ix}" y1="${iy}" x2="${p[0]}" y2="${p[1]}"/>`).join('')}</svg>`;
    const baseCopy = cardCopy(b);
    for (const sel of ['.p-badge', '.p-kws', '.p-ctr', '.perm-acts']) {
      const junk = baseCopy.querySelector(sel);
      if (junk) junk.remove();
    }
    ring6.forEach((p, k) => {
      const q = ring6[(k + 1) % ring6.length];
      const sh = k === 0 ? baseCopy : baseCopy.cloneNode(true);
      sh.style.clipPath = `polygon(${ix}% ${iy}%, ${p[0]}% ${p[1]}%, ${q[0]}% ${q[1]}%)`;
      sh.style.willChange = 'transform, opacity';
      box.appendChild(sh);
      const mx = (ix + p[0] + q[0]) / 3 - ix, my = (iy + p[1] + q[1]) / 3 - iy;
      const len = Math.hypot(mx, my) || 1, f = rnd(0.85, 1.45) * b.w * 0.58;
      const dx = mx / len * f, dy = my / len * f, r = rnd(-95, 95);
      anim(sh, [
        { transform: 'translate3d(0,0,0) rotate(0deg) scale(1)', opacity: 1, offset: 0 },
        { transform: `translate3d(${(dx * 0.06).toFixed(1)}px,${(dy * 0.06).toFixed(1)}px,0) rotate(0deg) scale(1.03)`, opacity: 1, offset: 0.24 },
        { transform: `translate3d(${(dx * 0.72).toFixed(1)}px,${(dy * 0.72 - 12).toFixed(1)}px,0) rotate(${(r * 0.55).toFixed(1)}deg) scale(.96)`, opacity: 0.96, offset: 0.62 },
        { transform: `translate3d(${dx.toFixed(1)}px,${(dy + rnd(58, 115)).toFixed(1)}px,0) rotate(${r.toFixed(1)}deg) scale(.82)`, opacity: 0, offset: 1 }
      ], { duration: rnd(1080, 1280), easing: 'cubic-bezier(.25,.5,.55,1)', fill: 'both' });
    });
    const crkTex = UI.art && UI.art('fx.shatter_cracks');
    if (crkTex) {
      const crImg = document.createElement('img'); crImg.className = 'fx-cracks'; crImg.src = crkTex; crImg.alt = '';
      crImg.style.willChange = 'transform, opacity';
      box.appendChild(crImg);
      anim(crImg, [
        { opacity: 0, transform: 'scale(.72)' },
        { opacity: 1, transform: 'scale(1.06)', offset: 0.18 },
        { opacity: 0.95, transform: 'scale(1.12)', offset: 0.52 },
        { opacity: 0, transform: 'scale(1.26)', offset: 1 }
      ], { duration: 760, fill: 'both' });
    }
    box.appendChild(crack);
    anim(crack, [{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 0.92, offset: 0.34 }, { opacity: 0 }], { duration: 720, fill: 'both' });
    const shardTex = UI.art && UI.art('fx.shatter_shard');
    if (shardTex && !RM) {
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + rnd(-0.35, 0.35);
        const dist = rnd(b.w * 0.55, b.w * 1.25);
        const sdx = Math.cos(ang) * dist, sdy = Math.sin(ang) * dist;
        const ssz = Math.round(rnd(20, 34));
        const si = document.createElement('img');
        si.className = 'fx-combat fx-normal';
        si.src = shardTex; si.alt = '';
        si.style.cssText = `left:${c.x - ssz / 2}px;top:${c.y - ssz / 2}px;width:${ssz}px;height:${ssz}px;will-change:transform,opacity;`;
        $('#fx').appendChild(si);
        anim(si, [
          { transform: 'translate3d(0,0,0) rotate(0deg) scale(0.4)', opacity: 0 },
          { transform: `translate3d(${(sdx * 0.25).toFixed(1)}px,${(sdy * 0.25).toFixed(1)}px,0) rotate(${Math.round(rnd(-60, 60))}deg) scale(1)`, opacity: 1, offset: 0.22 },
          { transform: `translate3d(${sdx.toFixed(1)}px,${(sdy + rnd(36, 82)).toFixed(1)}px,0) rotate(${Math.round(rnd(-220, 220))}deg) scale(0.7)`, opacity: 0 }
        ], { duration: Math.round(rnd(760, 1020)), delay: 180, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).finished.then(() => si.remove());
      }
    }
    particles(c, 8, { colors: ['#ffffff', '#d8f2ff', '#a8dcff'], glow: '#bfe8ff', min: b.w * 0.35, max: b.w * 1.15, s0: 2.5, s1: 5, t0: 520, t1: 860, fall: 44, delay: 220 });
    sfx.play('shatter'); fxLater(() => box.remove(), T(1380));
  }
  /* explosión: la carta se calienta, estalla en una bola de fuego con onda y brasas */
  function explode(b) {
    const c = { x: b.r.left + b.r.width / 2, y: b.r.top + b.r.height / 2 }, box = fxLayer(c, b.w, b.h, 'explode'), card = cardCopy(b);
    box.appendChild(card);
    anim(card, [{ transform: 'scale(1) translate(0,0)', filter: 'none', opacity: 1 }, { transform: 'scale(1.04) translate(-2px,1px)', filter: 'brightness(1.6) sepia(.8) saturate(3) hue-rotate(-20deg)', offset: 0.18 }, { transform: 'scale(1.06) translate(2px,-1px)', filter: 'brightness(2.2) sepia(1) saturate(4) hue-rotate(-25deg)', offset: 0.32 }, { transform: 'scale(1.35)', filter: 'brightness(4) blur(6px)', opacity: 0 }], { duration: 560, easing: 'ease-in', fill: 'both' });
    const s = Math.max(b.w, b.h);
    const ball = document.createElement('div'); ball.className = 'fireball'; ball.style.cssText = `left:${c.x}px;top:${c.y}px;width:${s}px;height:${s}px;margin:${-s / 2}px`;
    const wave = document.createElement('div'); wave.className = 'shockwave'; wave.style.cssText = `left:${c.x}px;top:${c.y}px;width:${s}px;height:${s}px;margin:${-s / 2}px`;
    useFxTexture(ball, 'fx.explosion_fireball');
    useFxTexture(wave, 'fx.explosion_ring');
    $('#fx').append(ball, wave);
    anim(ball, [{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(.15)', opacity: 0, offset: 0.25 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.45 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 820, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
    anim(wave, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.3)', opacity: 0.9, offset: 0.3 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 760, easing: 'ease-out', fill: 'both' });
    fxLater(() => {
      particles(c, 12, { colors: ['#fff2b0', '#ffc24a', '#ff7a2a', '#ff4a1a'], glow: '#ff9a3a', min: s * 0.5, max: s * 1.45, s0: 3, s1: 6.5, t0: 580, t1: 960, fall: 30 });
      particles(c, 4, { colors: ['#4a3f3a99', '#2e2826aa', '#6a5b5266'], glow: '#0000', min: s * 0.15, max: s * 0.5, s0: s * 0.25, s1: s * 0.45, t0: 920, t1: 1300, fall: -60, end: 1.6, ease: 'ease-out' });
      const embTex = UI.art && UI.art('fx.explosion_embers'), smkTex = UI.art && UI.art('fx.explosion_smoke');
      if (embTex) {
        const emb = document.createElement('img'); emb.className = 'fx-embers'; emb.src = embTex; emb.alt = '';
        emb.style.cssText = `left:${c.x}px;top:${c.y}px;width:${s * 1.6}px;height:${s * 1.6}px;margin:${-s * 0.8}px`;
        $('#fx').appendChild(emb);
        anim(emb, [{ transform: 'scale(.42) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.12) rotate(8deg)', opacity: 1, offset: 0.22 }, { transform: 'scale(1.38) rotate(16deg)', opacity: 0.9, offset: 0.6 }, { transform: 'scale(1.62) rotate(24deg)', opacity: 0 }], { duration: 980, easing: 'ease-out', fill: 'both' });
        fxLater(() => emb.remove(), T(1020));
      }
      if (smkTex) {
        const smk = document.createElement('img'); smk.className = 'fx-smoke'; smk.src = smkTex; smk.alt = '';
        smk.style.cssText = `left:${c.x}px;top:${c.y}px;width:${s * 1.2}px;height:${s * 1.2}px;margin:${-s * 0.6}px`;
        $('#fx').appendChild(smk);
        anim(smk, [{ transform: 'translateY(8px) scale(.55)', opacity: .88 }, { transform: 'translateY(-44px) scale(1.45)', opacity: 0 }], { duration: 1100, easing: 'ease-out', fill: 'both' });
        fxLater(() => smk.remove(), T(1150));
      }
      shake($('#duel'), 'quake'); sfx.play('boom'); UI.buzz(35);
    }, T(200));
    fxLater(() => { box.remove(); ball.remove(); wave.remove(); }, T(1000));
  }
  /* desintegración: la carta pierde el color y se deshace en ceniza que sube */
  function dissolve(b) {
    const c = { x: b.r.left + b.r.width / 2, y: b.r.top + b.r.height / 2 }, box = fxLayer(c, b.w, b.h, 'dissolve'), card = cardCopy(b);
    card.classList.add('burnmask'); box.appendChild(card);
    const edge = document.createElement('div'); edge.className = 'burnedge';
    useFxTexture(edge, 'fx.burn_edge');
    box.appendChild(edge);
    anim(card, [{ filter: 'none', maskPosition: '0 100%', WebkitMaskPosition: '0 100%' }, { filter: 'grayscale(.9) brightness(.8) contrast(1.15)', maskPosition: '0 100%', WebkitMaskPosition: '0 100%', offset: 0.22 }, { filter: 'grayscale(1) brightness(.55) sepia(.4)', maskPosition: '0 0%', WebkitMaskPosition: '0 0%' }], { duration: 1050, easing: 'ease-in-out', fill: 'both' });
    anim(edge, [{ top: '-8%', opacity: 0 }, { top: '-8%', opacity: 1, offset: 0.22 }, { top: '100%', opacity: 1, offset: 0.95 }, { top: '100%', opacity: 0 }], { duration: 1050, easing: 'ease-in-out', fill: 'both' });
    for (let k = 0; k < 4; k++) fxLater(() => particles({ x: c.x, y: b.r.top + b.h * (0.15 + k * 0.24) }, 9, { colors: ['#d8c8b4', '#8f857c', '#ffb36a', '#5e5650'], glow: '#ff9a4a55', angle: () => rnd(-Math.PI * 0.95, -Math.PI * 0.05), min: b.h * 0.25, max: b.h * 0.7, s0: 2.5, s1: 5, t0: 700, t1: 1100, ease: 'ease-out', end: 0.4 }), T(260 + k * 190));
    const ashTex = UI.art && UI.art('fx.ash');
    if (ashTex) {
      const ashImg = document.createElement('img'); ashImg.className = 'fx-ash'; ashImg.src = ashTex; ashImg.alt = '';
      box.appendChild(ashImg);
      anim(ashImg, [{ transform: 'translateY(10%) scale(.85)', opacity: 0 }, { transform: 'translateY(-10%) scale(1.05)', opacity: .9, offset: 0.35 }, { transform: 'translateY(-48%) scale(1.2)', opacity: 0 }], { duration: 1080, easing: 'ease-out', fill: 'both' });
    }
    sfx.play('ash'); fxLater(() => box.remove(), T(1150));
  }
  /* agujero negro: se abre, la carta gira en espiral hacia el centro y el agujero se cierra con un destello */
  function blackhole(b, small) {
    const c = { x: b.r.left + b.r.width / 2, y: b.r.top + b.r.height / 2 }, s = Math.max(b.w, b.h) * (small ? 0.9 : 1.7);
    const hole = document.createElement('div'); hole.className = 'blackhole'; hole.style.cssText = `left:${c.x}px;top:${c.y}px;width:${s}px;height:${s}px;margin:${-s / 2}px`;
    hole.innerHTML = '<i class="bh-disk"></i><i class="bh-core"></i>';
    useFxTexture(hole.querySelector('.bh-disk'), 'fx.void_disk');
    useFxTexture(hole.querySelector('.bh-core'), 'fx.void_core');
    $('#fx').appendChild(hole);
    anim(hole, [{ transform: 'scale(0) rotate(0)', opacity: 0 }, { transform: 'scale(1) rotate(-40deg)', opacity: 1, offset: 0.18 }, { transform: 'scale(1.06) rotate(-160deg)', opacity: 1, offset: 0.86 }, { transform: 'scale(0) rotate(-220deg)', opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.3,.2,.2,1)', fill: 'both' });
    if (b.n) {
      const box = fxLayer(c, b.w, b.h, 'void'), card = cardCopy(b); box.appendChild(card);
      anim(card, [{ transform: 'rotate(0) scale(1)', filter: 'none', opacity: 1 }, { transform: 'rotate(90deg) scale(.5) skewX(-8deg)', filter: 'brightness(.85) hue-rotate(20deg)', opacity: 1, offset: 0.25 }, { transform: 'rotate(330deg) scale(.17) skewX(-16deg)', filter: 'brightness(.5) hue-rotate(60deg) blur(1px)', opacity: 0.9, offset: 0.6 }, { transform: 'rotate(720deg) scale(.01)', filter: 'brightness(.1) blur(3px)', opacity: 0 }], { duration: 980, delay: 160, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'both' });
      fxLater(() => box.remove(), T(1250));
    }
    particles(c, small ? 10 : 18, { inward: true, colors: ['#c9a8ff', '#7fd4ff', '#ffffff'], glow: '#9b6bff', min: s * 0.6, max: s * 1.3, s0: 2, s1: 4, t0: 600, t1: 950, delay: 300, end: 0.1, ease: 'cubic-bezier(.6,0,.9,.6)' });
    fxLater(() => { const f = document.createElement('div'); f.className = 'bh-flash'; f.style.cssText = `left:${c.x}px;top:${c.y}px;width:${s}px;height:${s}px;margin:${-s / 2}px`; $('#fx').appendChild(f); anim(f, [{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'both' }); fxLater(() => f.remove(), T(420)); }, T(1130));
    sfx.play('void'); fxLater(() => hole.remove(), T(1350));
  }
  const LEAVE = { shatter, explode, dissolve, void: blackhole };
  function isBossCard(d) {
    if (!d || d.type === 'land') return false;
    const mv = (MR.parseCost && MR.parseCost(d.cost || '').mv) || 0;
    return !!(d.mythic || d.r >= 3 || d.legendary || mv >= 5);
  }
  function summonBoss(n, d) {
    if (RM || !profile().sparks || !n || !d || !UI.art) return;
    if (!isBossCard(d)) return;
    const r = n.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, s = Math.max(r.width, r.height) * 1.45;
    const addLayer = (key, cls, w, h, topOffset, frames, dur) => {
      const src = UI.art(key); if (!src) return;
      const img = document.createElement('img'); img.className = 'fx-summon ' + cls; img.src = src; img.alt = '';
      img.style.cssText = `left:${cx - w / 2}px;top:${cy - h / 2 + topOffset}px;width:${w}px;height:${h}px`;
      $('#fx').appendChild(img);
      anim(img, frames, { duration: dur, easing: 'ease-out', fill: 'both' });
      fxLater(() => img.remove(), T(dur + 80));
    };
    const bCol = ({ w: 's', u: 'm', b: 'n', r: 'f', g: 'v', s: 's', m: 'm', n: 'n', f: 'f', v: 'v', c: 'c' })[((d.el || 'C')[0] || 'c').toLowerCase()] || 'c';
    const bCircleKey = UI.art('fx.cast_seal_' + bCol) ? ('fx.cast_seal_' + bCol) : 'fx.summon_circle';
    addLayer(bCircleKey, 'fx-screen', s * 1.15, s * 1.15, 0, [
      { transform: 'scale(.3) rotate(0deg)', opacity: 0 },
      { transform: 'scale(1) rotate(35deg)', opacity: 1, offset: 0.25 },
      { transform: 'scale(1.12) rotate(95deg)', opacity: 0 }
    ], 1150);
    addLayer('fx.summon_pillar', 'fx-screen', r.width * 1.35, r.height * 2.1, -r.height * 0.42, [
      { transform: 'scaleY(0) scaleX(.7)', opacity: 0 },
      { transform: 'scaleY(1) scaleX(1)', opacity: 1, offset: 0.22 },
      { transform: 'scaleY(1.05) scaleX(.85)', opacity: 0 }
    ], 850);
    addLayer('fx.impact_ground', 'fx-normal', r.width * 1.5, r.width * 1.5, r.height * 0.22, [
      { transform: 'scale(.35)', opacity: 0 },
      { transform: 'scale(1.05)', opacity: .95, offset: 0.2 },
      { transform: 'scale(1.25)', opacity: 0 }
    ], 950);
    if (d.legendary) {
      addLayer('fx.legend_crown', 'fx-screen', s * 1.05, s * 1.05, -r.height * 0.24, [
        { transform: 'scale(.5)', opacity: 0 },
        { transform: 'scale(1.05)', opacity: 1, offset: 0.28 },
        { transform: 'scale(1.18)', opacity: 0 }
      ], 1050);
    }
    if (d.mythic || d.r >= 4) {
      addLayer('fx.mythic_rays', 'fx-screen', s * 1.35, s * 1.35, 0, [
        { transform: 'scale(.25) rotate(0deg)', opacity: 0 },
        { transform: 'scale(1.15) rotate(24deg)', opacity: 1, offset: 0.3 },
        { transform: 'scale(1.35) rotate(48deg)', opacity: 0 }
      ], 1150);
    }
    shake($('#duel'), 'quake');
  }
  function leave(b, kind) {
    if (kind === 'sacrifice' && !RM && UI.fx070 && UI.fx070.playSacrifice) { UI.fx070.playSacrifice(b); return; }
    if (RM || !b.n || !LEAVE[kind]) { sfx.play('die'); return ghost(b, kind === 'void' ? 'fading' : 'dying', kind === 'void' ? 300 : 620); }
    LEAVE[kind](b);
  }
  UI.leaveFx = leave;

  function floater(r, text, cls, delay) {
    const e = document.createElement('div'); e.className = 'floater ' + (cls || ''); e.textContent = text;
    e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = (r.top + r.height / 2) + 'px'; e.style.animationDelay = Math.round(T(delay || 0)) + 'ms';
    $('#fx').appendChild(e); fxLater(() => e.remove(), T(1300 + (delay || 0)));
  }
  function burst(r, color) {
    const e = document.createElement('div'); e.className = 'burst'; e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = (r.top + r.height / 2) + 'px'; e.style.setProperty('--c', color || '#ffd35a');
    $('#fx').appendChild(e); fxLater(() => e.remove(), T(520));
  }
  function shake(n, cls) { if (!n) return; n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); fxLater(() => n.classList.remove(cls), T(420)); }
  const ELC = { S: '#ffe08a', M: '#7cc4ff', N: '#b99cff', F: '#ff8a5c', V: '#8fe07a' };
  function rectOf(t, before) {
    if (typeof t === 'string') return $('#av' + t[1]).getBoundingClientRect();
    const n = nodeOf(t); if (n) return n.getBoundingClientRect();
    const b = before && before.get('c' + t); return b ? b.r : null;
  }

  async function banner(e) {
    D.step = 'begin'; controls(); sfx.play('turn');
    const rib = (UI.themes && typeof UI.themes.plate === 'function' && UI.themes.plate('phase_ribbon')) || (UI.art && UI.art(e.pl === 0 ? 'ui.ribbon_your_turn' : 'ui.ribbon_foe_turn'));
    // v0.2.93: placa de turno del tema activo (ui-banners-093.js); si falla al cargar, guard() vuelve a la cinta anterior.
    const tplate = UI.themeBanners?.src?.(e.pl === 0 ? 'your_turn' : 'foe_turn');
    const b = document.createElement('div'); b.className = 'banner ' + (e.pl === 0 ? 'you' : 'foe') + (rib || tplate ? ' has-ribbon' : '') + (tplate ? ' theme-plate' : '');
    const who = D.g && D.g.P(e.pl), face = who && who.img ? `<img class="banner-face" src="${esc(who.img)}" alt="" draggable="false">` : '';
    const btitle = e.pl === 0 ? 'Tu turno' : 'Turno rival', bsub = `Turno ${e.n}${who && e.pl === 1 ? ' · ' + who.name : ''}`;
    if (tplate) { b.innerHTML = UI.themeBanners.plateHTML(tplate, btitle, bsub, face); UI.themeBanners.guard(b, rib); }
    else b.innerHTML = `${rib ? `<img class="banner-ribbon" src="${rib}" alt="">` : ''}${face}<span>${btitle}</span><small>${esc(bsub)}</small><i class="banner-sweep" aria-hidden="true"></i>`;
    $('#fx').appendChild(b); await (UI.present?.wait ? UI.present.wait(UI.present.bannerMs ? UI.present.bannerMs(e.pl, profile().hold) : (e.pl === 0 ? 310 : 240) * profile().hold) : UI.wait((e.pl === 0 ? 310 : 240) * profile().hold));
    // v0.2.62: la cinta termina su salida sin retener la partida.
    b.classList.add('leaving'); fxLater(() => b.remove(), T(460));
  }
  /* v0.2.62: toda carta jugada (tuya o del rival, también las tierras) se muestra en grande en el centro
   * durante un instante; después vuela a su sitio (permanentes) o se desvanece (hechizos). */
  async function showcase(e, before, session) {
    const d = CARDS[e.id]; if (!d) return;
    const human = e.pl === 0, land = !!e.land, permanent = land || d.type === 'creature' || d.type === 'enchantment' || d.type === 'artifact';
    const src = !e.free && !e.rushLand ? before.get('c' + e.uid) : null;
    const zone = e.rushLand ? ($('#rush-land' + e.pl) || $('#lib' + e.pl)) : e.free ? $('#lib' + e.pl) : $('#hc' + e.pl);
    const from = src ? src.r : zone.getBoundingClientRect();
    // Permanentes (y tierras): la carta vuela EN PEQUEÑO a su sitio en el campo (flyFrom en animate) para que se
    // vea el efecto de invocación sin taparlo; después fieldZoom() la amplía un momento sobre el propio campo.
    // Las cartas lanzadas por un efecto (e.free) siguen anunciándose en el centro porque van a la pila.
    // v0.2.71: solo las TIERRAS vuelan en pequeño. Criaturas, artefactos y encantamientos se presentan en grande en el
    // centro y sus efectos de invocación se ven sobre esa carta grande; después bajan a su sitio en el campo.
    if (land && !e.free) {
      before.set('c' + e.uid, { r: from, n: null });
      if (src && src.n) src.n.style.visibility = 'hidden';
      if (!land) sfx.play('summon');
      D.zoomAfter = { uid: e.uid, id: e.id, land, human };
      return;
    }
    const W = Math.round(Math.min(300, window.innerWidth * 0.7, (window.innerHeight * 0.56) / 1.393) * (land ? 0.8 : 1));
    const cx = window.innerWidth / 2, cy = window.innerHeight * 0.45;
    tpl.innerHTML = UI.cardHTML(e.id, { cls: 'show cast-big ' + (human ? 'you' : 'foe') }); const n = tpl.content.firstChild;
    n.style.cssText = `position:fixed;left:${cx - W / 2}px;top:${cy - W * 0.6965}px;--cw:${W}px;z-index:60`;
    if (src && src.n) src.n.style.visibility = 'hidden';
    const dim = document.createElement('div'); dim.className = 'cast-dim ' + (human ? 'you' : 'foe');
    $('#fx').appendChild(dim);
    anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'forwards' });
    let seal = null;
    const bigSummon = permanent && !land && !RM;
    const bossSummon = bigSummon && isBossCard(d);
    if (!land && !RM && !bossSummon) {
      const rawEl = ((d.el || 'C')[0] || 'c').toLowerCase();
      const sealCol = ({ w: 's', u: 'm', b: 'n', r: 'f', g: 'v', s: 's', m: 'm', n: 'n', f: 'f', v: 'v', c: 'c' })[rawEl] || 'c';
      const sealTex = UI.art && UI.art('fx.cast_seal_' + sealCol);
      if (sealTex) {
        const sw = W * 1.95;
        seal = document.createElement('img'); seal.className = 'fx-cast-seal'; seal.src = sealTex; seal.alt = '';
        seal.style.cssText = `left:${cx - sw / 2}px;top:${cy - sw / 2}px;width:${sw}px;height:${sw}px;`;
        $('#fx').appendChild(seal);
        anim(seal, [
          { transform: 'scale(.42) rotate(-32deg)', opacity: 0 },
          { transform: 'scale(1.04) rotate(8deg)', opacity: .92, offset: 0.28 },
          { transform: 'scale(1.1) rotate(36deg)', opacity: .85 }
        ], { duration: e.free ? 1720 : human ? 510 : 890, easing: 'ease-out', fill: 'both' });
      }
    }
    $('#fx').appendChild(n);
    const dx = from.left + from.width / 2 - cx, dy = from.top + from.height / 2 - cy;
    if (!land) sfx.play(permanent ? 'summon' : 'spell');   // la tierra suena al entrar en el campo
    let ribbon = null;
    if (e.free) {   // lanzada por un efecto: anuncio claro, en la pila, para que se pueda responder
      ribbon = document.createElement('div'); ribbon.className = 'castnote ' + (human ? 'you' : 'foe');
      ribbon.innerHTML = `<small>${human ? 'Lanzas' : esc(D.g.P(1).name) + ' lanza'} sin pagar su coste</small><b>⚡ ${esc(d.name)}</b><span>por ${esc(e.via || 'un efecto')} · en la pila</span>`;
      $('#fx').appendChild(ribbon); n.classList.add('onstack'); sfx.play('spell');
    }
    const fromScale = Math.max(0.12, from.width / W);
    await anim(n, [{ transform: `translate(${dx}px,${dy}px) scale(${fromScale})`, opacity: 0.5 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.78 }, { transform: 'none', opacity: 1 }], { duration: UI.present?.showcaseFlyMs ? UI.present.showcaseFlyMs(e, human) : (e.free ? 420 : 300), easing: EASE }).finished;
    const clearDim = () => anim(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(() => dim.remove());
    if (!inDuel(session)) { dim.remove(); return; }
    let summonMs = 0;
    if (bigSummon) {
      (D.presented ||= new Set()).add(e.uid);
      const nr = n.getBoundingClientRect();
      if (nr.width) impactFx(nr, 'summon', ELC[(d.el || '')[0]], $('#fx'), d.el || 'C');
      if (bossSummon) summonBoss(n, d);
      summonMs = bossSummon ? 1250 : 650;
    }
    // Pausa para apreciar la carta: breve en las tierras, algo más larga en lo que juega el rival.
    const holdMs = UI.present?.showcaseHold ? UI.present.showcaseHold(e, { land, human, free: e.free, hold: profile().hold, turn: D.g && D.g.s.turn }) : (e.free ? 620 : land ? 240 : human ? 480 : 640) * Math.max(0.75, profile().hold);
    const holdAll = Math.max(holdMs, summonMs);
    if (UI.present?.wait) await UI.present.wait(holdAll, { nodes: [n, dim] });
    else await new Promise(res => { const done = UI.anim063?.makeSkippable([n, dim], res); UI.wait(holdAll).then(() => { if (done) done(); else res(); }); });
    if (!inDuel(session)) { dim.remove(); return; }
    if (ribbon) anim(ribbon, [{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%, -12px)' }], { duration: 260, fill: 'forwards' }).finished.then(() => ribbon.remove());
    const col = ELC[(d.el || '')[0]] || '#ffd35a', a = n.getBoundingClientRect();
    await Promise.all((e.targets || []).map(async t => {
      const r = rectOf(t, before); if (!r) return;
      const dot = document.createElement('div'); dot.className = 'bolt'; dot.style.setProperty('--c', col);
      dot.style.left = (a.left + a.width / 2) + 'px'; dot.style.top = (a.top + a.height / 2) + 'px';
      $('#fx').appendChild(dot);
      await anim(dot, [{ transform: 'translate(-50%,-50%) scale(.6)' }, { transform: `translate(calc(-50% + ${r.left + r.width / 2 - a.left - a.width / 2}px), calc(-50% + ${r.top + r.height / 2 - a.top - a.height / 2}px)) scale(1.3)` }], { duration: 230, easing: 'ease-in' }).finished;
      dot.remove(); if (inDuel(session)) burst(r, col);
    }));
    if (!inDuel(session)) return;
    const fadeSeal = () => { if (seal) anim(seal, [{ opacity: .85, transform: 'scale(1.1) rotate(36deg)' }, { opacity: 0, transform: 'scale(1.28) rotate(56deg)' }], { duration: 240, fill: 'forwards' }).finished.then(() => seal.remove()); };
    clearDim();
    if (permanent) { fadeSeal(); before.set('c' + e.uid, { r: n.getBoundingClientRect(), n: null }); n.remove(); return; }
    fadeSeal();
    anim(n, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.7) translateY(-30px)' }], { duration: 220, easing: 'ease-in' }).finished.then(() => n.remove());
    await (UI.present?.wait ? UI.present.wait(UI.present.afterSpellMs ? UI.present.afterSpellMs() : 120) : UI.wait(120));
  }
  /* Carta que va al fondo de la biblioteca: se muestra, se voltea y vuela hasta el mazo de su dueño. */
  async function toBottom(e, session) {
    const W = Math.min(170, window.innerWidth * 0.42), cx = window.innerWidth / 2, cy = window.innerHeight * 0.42;
    const box = document.createElement('div'); box.className = 'tobottom'; box.style.cssText = `left:${cx - W / 2}px;top:${cy - W * 0.7}px;--cw:${W}px`;
    box.innerHTML = `<div class="tb-in"><div class="tb-front">${UI.cardHTML(e.id)}</div><div class="tb-back">${UI.backHTML('big')}</div></div><span class="tb-tag">Al fondo de la biblioteca</span>`;
    $('#fx').appendChild(box);
    await anim(box, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: EASE }).finished;
    if (!inDuel(session)) return;
    await (UI.present?.wait ? UI.present.wait((e.pl === 0 ? 125 : 260) * profile().hold) : UI.wait((e.pl === 0 ? 125 : 260) * profile().hold));
    if (!inDuel(session)) return;
    box.classList.add('flip'); sfx.play('draw'); await (UI.present?.wait ? UI.present.wait(175) : UI.wait(175));
    if (!inDuel(session)) return;
    const to = $('#lib' + e.pl).getBoundingClientRect(), a = box.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (a.left + a.width / 2), dy = to.top + to.height / 2 - (a.top + a.height / 2);
    await anim(box, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 30}px) scale(.55) rotate(-8deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(4deg)`, opacity: 0.2 }], { duration: 620, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'forwards' }).finished;
    box.remove();
    if (inDuel(session)) { shake($('#lib' + e.pl), 'ping'); sfx.play('tap'); }
  }
  async function lunges(hits) {
    const atk = Array.from(document.querySelectorAll('#duel .perm.attacking')).map(n => +n.dataset.uid), first = new Map(), ps = [];
    for (const h of hits) if (!first.has(h.from)) first.set(h.from, h);
    const done = new Set();
    for (const [uid, h] of first) {
      const n = nodeOf(uid), tn = h.to != null ? nodeOf(h.to) : $('#av' + h.pl); if (!n || !tn || done.has(n)) continue; done.add(n);
      const isAtk = atk.includes(uid) || !atk.length, idx = Math.max(0, atk.indexOf(isAtk ? uid : h.to));
      const LK = UI.present?.lungeScale ? UI.present.lungeScale() : 1;   // Ágil: embestida un 20 % más corta
      const a = center(n), b = center(tn), k = isAtk ? 0.72 : 0.3, delayRaw = Math.min(idx * 90, 250) * LK, delay = delayRaw * UI.tf();
      const nr = n.getBoundingClientRect(), cs = getComputedStyle(n);
      const fly = n.cloneNode(true);
      fly.classList.add('lunge-fly');
      fly.removeAttribute('data-uid');
      fly.style.cssText = `position:fixed;left:${nr.left}px;top:${nr.top}px;width:${nr.width}px;height:${nr.height}px;margin:0;z-index:82;pointer-events:none;transition:none;transform:none;font-size:${cs.fontSize};`;
      fly.style.setProperty('--pw', nr.width + 'px');
      const flyActs = fly.querySelector('.perm-acts'); if (flyActs) flyActs.remove();
      $('#fx').appendChild(fly);
      n.style.visibility = 'hidden';
      const an = anim(fly, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${(b.x - a.x) * -0.08}px,${(b.y - a.y) * -0.08}px) scale(1.04)`, offset: 0.22 }, { transform: `translate(${(b.x - a.x) * k}px,${(b.y - a.y) * k}px) scale(1.14)`, offset: 0.5 }, { transform: 'translate(0,0) scale(1)' }], { duration: 400 * LK, delay: delayRaw, easing: 'cubic-bezier(.45,0,.3,1)' });
      ps.push(Promise.resolve(an.finished).finally(() => { fly.remove(); n.style.visibility = ''; }));
      const slTex = UI.art && UI.art('fx.slash');
      if (slTex && !RM && profile().sparks && idx < profile().impactLimit) {
        const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        const mx = a.x + (b.x - a.x) * 0.52, my = a.y + (b.y - a.y) * 0.52, sz = Math.max(76, Math.min(132, Math.hypot(b.x - a.x, b.y - a.y) * 0.65));
        const sl = document.createElement('img'); sl.className = 'fx-combat fx-screen'; sl.src = slTex; sl.alt = '';
        sl.style.cssText = `left:${mx - sz / 2}px;top:${my - sz / 2}px;width:${sz}px;height:${sz}px;`;
        $('#fx').appendChild(sl);
        anim(sl, [{ transform: `rotate(${ang - 18}deg) scale(.4)`, opacity: 0 }, { transform: `rotate(${ang}deg) scale(1.12)`, opacity: 1, offset: 0.35 }, { transform: `rotate(${ang + 16}deg) scale(1.28)`, opacity: 0 }], { duration: 320, delay: delayRaw + 90, easing: 'ease-out', fill: 'both' }).finished.then(() => sl.remove());
      }
      fxLater(() => {
        shake(tn, 'hit'); UI.fxBus?.hitStop?.(h.n);   // congelado breve en el contacto
        impactFx(tn.getBoundingClientRect(), h.to != null ? 'clash' : 'face');
        sfx.play(h.to != null ? 'hit' : 'face'); if (h.to == null) UI.buzz(30);
      }, delay + (UI.fast ? 5 : 195 * LK * UI.tf()));
    }
    await Promise.all(ps);
  }

  async function animate(fx, before, session) {
    const g = D.g, has = t => fx.some(e => e.t === t), motion = before !== null;
    const finale = g.s.winner !== null && fx.some(e => e.t === 'strikes' || e.t === 'dmg' || e.t === 'life');
    if (finale) UI.present?.setSlow?.(true);   // el último golpe se reproduce más lento
    UI.anim063?.observeBatch(fx, g);
    // Los orbes de maná van hacia la carta jugada: la de la mano (o la mano del rival) si es un permanente, el centro si es un hechizo.
    const castEv = fx.find(e => e.t === 'cast'), castD = castEv && CARDS[castEv.id];
    const castPerm = castEv && !castEv.free && castD && (castEv.land || ['creature', 'enchantment', 'artifact'].includes(castD.type));
    const castTarget = castPerm ? ((before && before.get('c' + castEv.uid)) ? before.get('c' + castEv.uid).r : $('#hc' + castEv.pl)?.getBoundingClientRect()) : null;
    UI.fxBus?.playBatch(fx, g, { beforeMana: D._beforeMana, castTarget, rectOfUid: uid => nodeOf(uid)?.getBoundingClientRect(), libRect: $('#lib0')?.getBoundingClientRect(), handRect: $('#hand')?.getBoundingClientRect() });
    before ||= new Map();
    {   // v0.2.71: también cuando la jugada deja una decisión tuya pendiente (Herald's Horn…): el selector espera
      const cast = fx.find(e => e.t === 'cast');
      if (cast) await showcase(cast, before, session);
      if (!inDuel(session)) return;
      for (const e of fx) {
        if (e.t === 'tobottom') await toBottom(e, session);
        if (e.t === 'strikes') { UI.fxBus?.combatHit(e.hits, g, uid => nodeOf(uid)?.getBoundingClientRect(), pl => $('#av' + pl)?.getBoundingClientRect()); await lunges(e.hits); }
        if (!inDuel(session)) return;
      }
      if (UI.fx070?.playPreSync) {
        await UI.fx070.playPreSync(fx, g, { rectOfUid: uid => rectOf(uid, before), nodeOf });
      }
      if (!inDuel(session)) return;
      const turn = fx.find(e => e.t === 'turn');
      if (turn) await banner(turn);
    }
    if (!inDuel(session)) return;
    if (finale) UI.present?.setSlow?.(false);
    if (g.s.winner !== null) await UI.fxBus?.finishingBlow(g);
    D.step = null;
    D.busy = false;

    // el DOM pasa al estado final; lo que cambió de sitio vuela, lo nuevo entra, lo que salió deja un fantasma
    sync(motion);
    const gone = new Map(before);
    if (motion) {
      const nodes = [...document.querySelectorAll('#duel [data-k]')];
      const after = nodes.map(n => n.getBoundingClientRect());
      const library = $('#lib0').getBoundingClientRect();
      nodes.forEach((n, i) => {
        const b = before.get(n.dataset.k); gone.delete(n.dataset.k);
        if (b) { flyFrom(n, b.r, b.n === n ? 260 : 360, after[i]); if (b.n !== n && n.classList.contains('perm')) n.classList.add('slam'); }
        else if (n.parentNode.id === 'hand') { if (fx.some(e => e.t === 'draw' && (e.pl === 0 || e.pl == null))) { flyFrom(n, library, 420, after[i]); UI.fxBus?.flipIn?.(n); } }
        else n.classList.add('pop-in');
      });
    }
    const why = new Map(), KIND = { creature: 'shatter', damage: 'explode', destroy: 'dissolve', sacrifice: 'sacrifice' };
    for (const e of fx) { if (e.t === 'die') why.set('c' + e.uid, KIND[e.cause] || 'dissolve'); else if (e.t === 'exile' && e.uid != null) why.set('c' + e.uid, 'void'); }
    let detailedLeaves = 0;
    for (const [key, entry] of gone) {
      if (!entry.n || entry.n.style.visibility === 'hidden') continue;
      const kind = why.get(key);
      if (kind && detailedLeaves < profile().departures) {
        leave(entry, kind);
        detailedLeaves++;
      } else {
        ghost(entry, kind && kind !== 'void' ? 'dying' : 'fading', kind ? 420 : 300);
      }
    }
    const exileZones = new Set();
    for (const e of fx) {
      if (e.t !== 'exile' || e.uid == null || before.has('c' + e.uid) || exileZones.has(e.pl)) continue;
      if (detailedLeaves >= profile().departures) break;
      const zone = $('#ex' + e.pl) || $('#gr' + e.pl);
      if (!zone) continue;
      exileZones.add(e.pl);
      blackhole({ r: zone.getBoundingClientRect(), w: zone.offsetWidth || 40, h: zone.offsetHeight || 40, n: null }, true);
      detailedLeaves++;
    }

    if (UI.fx070?.playPostSync) {
      await UI.fx070.playPostSync(fx, g, { rectOfUid: uid => rectOf(uid, before), nodeOf });
      if (!inDuel(session)) return;
    }
    const earned = fx.filter(e => e.t === 'pts' && e.pl === 0).reduce((n, e) => n + e.n, 0);
    if (earned > 0) {
      floater($('#pts0').getBoundingClientRect(), '+' + earned, 'note', 0);
      shake($('#pts0'), 'ping');
      sfx.play('coin');
    }
    // números flotantes, sacudidas y sonido
    const stack = new Map(), slot = k => { const n = stack.get(k) || 0; stack.set(k, n + 1); return n * 170; };
    const tokenPiles = new Set(), damageImpacts = new Set();
    const combat = has('strikes');
    let tokenSoundPlayed = false;
    for (const e of fx) {
      const r = e.uid != null ? rectOf(e.uid, before) : null;
      switch (e.t) {
        case 'dmg':
          if (r) {
            floater(r, '-' + e.n, 'dmg', slot(e.uid));
            shake(nodeOf(e.uid), 'hit');
            if (!combat && !damageImpacts.has(e.uid)) { damageImpacts.add(e.uid); impactFx(r, 'spell'); }
          }
          break;
        case 'ctr': if (r) { floater(r, (e.n > 0 ? '+' : '') + e.n + '/' + (e.n > 0 ? '+' : '') + e.n, 'buff', slot(e.uid)); sfx.play('buff'); } break;
        case 'pump': if (r) { const f = v => (v >= 0 ? '+' : '') + v; floater(r, f(e.p) + '/' + f(e.tt), e.p < 0 || e.tt < 0 ? 'dmg' : 'buff', slot(e.uid)); sfx.play('buff'); } break;
        case 'life': {
          const av = $('#av' + e.pl), ar = av.getBoundingClientRect();
          floater(ar, (e.n > 0 ? '+' : '') + e.n, e.n > 0 ? 'heal big' : 'dmg big', slot('P' + e.pl));
          if (e.n < 0) {
            shake(av, 'hit');
            if (e.pl === 0) { shake($('#duel'), 'quake'); UI.buzz(40); }
            if (!combat) {
              sfx.play('face');
              if (!damageImpacts.has(av)) { damageImpacts.add(av); impactFx(ar, 'face'); }
            }
          } else {
            sfx.play('heal');
            if (!damageImpacts.has(av)) { damageImpacts.add(av); impactFx(ar, 'heal'); }
          }
          break;
        }
        case 'enter': {
          const n = nodeOf(e.uid), cd = CARDS[e.id];
          if (n && cd?.type === 'land' && !e.token) {
            sfx.play('land'); const nr = n.getBoundingClientRect(); burst(nr, ELC[cd.el[0]]);
            const ld = UI.art && UI.art('fx.land_dust');
            if (ld && !RM) {
              const ds = nr.width * 1.7;
              const im = document.createElement('img'); im.className = 'fx-combat fx-normal'; im.src = ld; im.alt = '';
              im.style.cssText = `left:${nr.left + nr.width / 2 - ds / 2}px;top:${nr.bottom - ds * 0.62}px;width:${ds}px;height:${ds}px;`;
              $('#fx').appendChild(im);
              anim(im, [{ transform: 'scale(.55)', opacity: .9 }, { transform: 'scale(1.18)', opacity: 0 }], { duration: 560, easing: 'ease-out', fill: 'both' }).finished.then(() => im.remove());
            }
          } else if (n) {
            if (e.token && !tokenPiles.has(n)) {
              tokenPiles.add(n);
              if (!tokenSoundPlayed) { sfx.play('summon'); tokenSoundPlayed = true; }
              const tp = UI.art && UI.art('fx.token_puff');
              if (tp && tokenPiles.size <= profile().tokenPuffs) {
                const nr = n.getBoundingClientRect(), ps = Math.max(nr.width, nr.height) * 1.45;
                const im = document.createElement('img'); im.className = 'fx-combat fx-screen'; im.src = tp; im.alt = '';
                im.style.cssText = `left:${nr.left + nr.width / 2 - ps / 2}px;top:${nr.top + nr.height / 2 - ps / 2}px;width:${ps}px;height:${ps}px;`;
                $('#fx').appendChild(im);
                anim(im, [{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(1.22)', opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'both' }).finished.then(() => im.remove());
              }
            }
            if (!e.token && D.presented && D.presented.has(e.uid)) {
              D.presented.delete(e.uid);
              fxLater(() => { if (!n.isConnected) return; const nr = n.getBoundingClientRect(); if (nr.width) { burst(nr, ELC[(cd?.el || '')[0]] || '#ffd35a'); shake(n, 'ping'); } }, T(320));
            } else if (!e.token) {
              const runSummon = () => {
                if (!n.isConnected) return;
                const nr = n.getBoundingClientRect();
                if (nr.width) impactFx(nr, 'summon', ELC[(cd?.el || '')[0]], $('#fx'), cd?.el || 'C');
                summonBoss(n, cd);
              };
              if (UI.fast) runSummon();
              else fxLater(runSummon, T(210));
            }
          }
          break;
        }
        case 'counter': {
          UI.anim063?.playEventFx(e, uid => nodeOf(uid)?.getBoundingClientRect()); UI.stack?.onEvent(e);   // mejoras de UI: anillo de ruptura, además del arte clásico
          sfx.play('shatter');
          const cs = UI.art && UI.art('fx.counterspell');
          if (cs && !RM) {
            const sw = Math.min(240, window.innerWidth * 0.56);
            const im = document.createElement('img'); im.className = 'fx-combat fx-screen'; im.src = cs; im.alt = '';
            im.style.cssText = `left:${window.innerWidth / 2 - sw / 2}px;top:${window.innerHeight * 0.42 - sw / 2}px;width:${sw}px;height:${sw}px;`;
            $('#fx').appendChild(im);
            anim(im, [{ transform: 'scale(.5) rotate(-10deg)', opacity: 0 }, { transform: 'scale(1.06) rotate(4deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.26) rotate(12deg)', opacity: 0 }], { duration: 620, easing: 'ease-out', fill: 'both' }).finished.then(() => im.remove());
          }
          break;
        }
        case 'trig': { UI.anim063?.playEventFx(e, uid => nodeOf(uid)?.getBoundingClientRect()); if (e.relic) { const rl = $('#duel-relics'); shake(rl, 'ping'); floater($('#av' + e.pl).getBoundingClientRect(), '✦ ' + e.name, 'note', slot('N' + e.pl)); } else shake(nodeOf(e.uid), 'ping'); break; }
        case 'ancestry_miss': if (e.pl === 1) UI.toast(`${g.P(1).name}: Descendants' Path revela ${CARDS[e.id].name} y va al fondo.`); break;
        case 'mill': { const ids = e.ids || (e.id ? [e.id] : []); floater($('#lib' + e.pl).getBoundingClientRect(), '−' + ids.length, 'note', 0); if (e.pl === 0) UI.toast('Al cementerio: ' + ids.map(id => CARDS[id].name).join(', ')); break; }
        case 'reveal': {
          const name = { goblinMatron: 'Goblin Matron', goblinRecruiter: 'Goblin Recruiter', chaosWarp: 'Chaos Warp', grief: 'Grief',
            worldlyTutor: 'Worldly Tutor', library: 'Biblioteca' }[e.reason];
          if (name && (e.pl === 1 || ['chaosWarp', 'grief', 'worldlyTutor', 'library'].includes(e.reason))) UI.toast(name + ' muestra: ' + e.ids.map(id => CARDS[id].name).join(', '));
          break;
        }
        case 'discard': if (e.pl === 1) UI.toast(`${g.P(1).name} descarta ${CARDS[e.id].name}.`); break;
        case 'draw': if (UI.fxBus?.sfxFor) UI.fxBus.sfxFor('draw'); else sfx.play('draw'); break;
        case 'attack': if (UI.fxBus?.sfxFor) UI.fxBus.sfxFor('attack'); else sfx.play('attack'); UI.themeBanners?.combat?.(e, g); break;
        case 'blocks': if (UI.fxBus?.sfxFor) UI.fxBus.sfxFor('blocks'); else sfx.play('tap'); break;
        case 'bounce': if (r) floater(r, '↩', 'note', 0); break;
        case 'transform': {
          const tn = nodeOf(e.uid), td = CARDS[e.id];
          sfx.play('buff');
          if (tn && !RM) {   // el giro 3D es este; ui-anim-063 no lo repite
            const tr = tn.getBoundingClientRect();
            anim(tn, [
              { transform: 'perspective(500px) rotateY(0deg) scale(1)' },
              { transform: 'perspective(500px) rotateY(90deg) scale(1.12)', offset: 0.45 },
              { transform: 'perspective(500px) rotateY(0deg) scale(1.06)', offset: 0.8 },
              { transform: 'perspective(500px) rotateY(0deg) scale(1)' }
            ], { duration: 560, easing: 'ease-out', composite: 'add' });
            if (tr.width) burst(tr, (td && ELC[(td.el || '')[0]]) || '#b99cff');
          }
          break;
        }
        case 'tap': shake(nodeOf(e.uid), 'ping'); break;
      }
    }
    UI.hud?.events(fx, g);
    const zoom = D.zoomAfter; D.zoomAfter = null;
    if (zoom && inDuel(session) && g.s.winner === null) {
      D.busy = true;   // mientras se muestra la carta no se encolan otras acciones a la vez
      try { await fieldZoom(zoom, session); } finally { if (inDuel(session)) D.busy = false; }
    }
  }
  /* La carta recién llegada al campo se amplía un momento EN SU SITIO (sin tapar el centro) tras verse su
   * efecto de invocación. Se salta con un toque. */
  async function fieldZoom(z, session) {
    const P = UI.present;
    await (P?.wait ? P.wait(z.land ? 260 : 460) : UI.wait(z.land ? 260 : 460));   // vuelo + círculo de invocación
    if (!inDuel(session)) return;
    const node = nodeOf(z.uid); if (!node) return;
    const r = node.getBoundingClientRect(); if (!r.width) return;
    const W = Math.round(Math.min(z.land ? 190 : 250, window.innerWidth * 0.6, (window.innerHeight * 0.48) / 1.393)), H = W * 1.393;
    const cx = Math.max(W / 2 + 8, Math.min(window.innerWidth - W / 2 - 8, r.left + r.width / 2));
    const cy = Math.max(H / 2 + 8, Math.min(window.innerHeight - H / 2 - 8, r.top + r.height / 2));
    tpl.innerHTML = UI.cardHTML(z.id, { cls: 'show cast-big field-zoom ' + (z.human ? 'you' : 'foe') }); const n = tpl.content.firstChild;
    n.style.cssText = `position:fixed;left:${cx - W / 2}px;top:${cy - H / 2}px;--cw:${W}px;z-index:60`;
    $('#fx').appendChild(n);
    const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, sc = Math.max(0.12, r.width / W);
    await anim(n, [{ transform: `translate(${dx}px,${dy}px) scale(${sc})`, opacity: .6 }, { transform: 'scale(1.05)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE }).finished;
    if (!inDuel(session)) { n.remove(); return; }
    const hold = P?.fieldZoomMs ? P.fieldZoomMs(z) : (z.land ? 480 : 900);
    await (P?.wait ? P.wait(hold, { nodes: [n] }) : UI.wait(hold));
    if (!inDuel(session)) { n.remove(); return; }
    await anim(n, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${sc})`, opacity: .2 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
    n.remove();
  }

  /* ───────── final, menú, registro ───────── */
  function showEnd() {
    const g = D.g, s = g.s, won = s.winner === 0;
    if (g.observeRunBoard) g.observeRunBoard();
    sfx.play(won ? 'win' : 'lose');
    UI.hud?.end(s.winner);
    UI.audio?.playFanfare(s.winner === 0 ? 'victory' : 'defeat');
    const P = MR.pointsOf(s.tally[0], s.runRecords);
    const q = D.opts && D.opts.quoteReward
      ? D.opts.quoteReward(won, s.turn, s.tally[0], g.P(0).life, s.runRecords)
      : { lines: won ? [['🏆 Victoria (base)', 50]].concat(P.lines) : P.lines, total: (won ? 50 : 0) + P.total };
    const rows = (q.lines || []).map(([lbl, val, , epic]) =>
      `<li class="${epic || val >= 20 ? 'epic' : ''}"><span>${esc(lbl)}</span><b>+${val}</b></li>`
    ).join('');
    const bonusExtras = [];
    if (won && q.bonusPacks && q.bonusPacks.length) {
      const names = q.bonusPacks.map(id => (MR.PACKS[id] && MR.PACKS[id].name) || id).join(', ');
      bonusExtras.push(`<p class="end-bonus-line">🎁 Sobres obtenidos: <b>${esc(names)}</b></p>`);
    }
    if (won && q.consistencyCopies && q.consistencyCopies.length) {
      const names = q.consistencyCopies.map(id => (CARDS[id] && CARDS[id].name) || id).join(', ');
      bonusExtras.push(`<p class="end-bonus-line">📐 Gana consistencia (+1 copia): <b>${esc(names)}</b></p>`);
    }
    const breakdown = (rows
      ? `<ul class="paylist end-breakdown">${rows}<li class="pay-total"><span>Total ganado (1 pto = 1 moneda)</span><b>${icon('coin', '🪙')} +${q.total}</b></li></ul>`
      : `<p class="endpts">${icon('points', '✦')} ${q.total} puntos recolectados</p>`) + bonusExtras.join('');
    UI.modal(`<div class="endcard ${won ? 'won' : 'lost'}">${s.winner === 2 && UI.art && UI.art('ui.banner_draw') ? `<div class="end-banner" style="background-image:linear-gradient(180deg,rgba(10,16,23,.38),rgba(10,16,23,.94)),url('${UI.art('ui.banner_draw')}')"><div class="eyebrow">${esc(D.opts.title || 'Duelo')}</div><h1>Empate</h1></div>` : UI.scene(won ? 'victory' : 'defeat', `<div class="eyebrow">${esc(D.opts.title || 'Duelo')}</div><h1>${won ? 'Victoria' : s.winner === 2 ? 'Empate' : 'Derrota'}</h1>`)}<p>${esc(s.why)}</p><p class="mute">Turno ${s.turn} · tú ${g.P(0).life} vidas · rival ${g.P(1).life}</p>${breakdown}<button class="btn gold" data-a="duelDone">Continuar</button></div>`, { sticky: true });
  }
  UI.actions.duelDone = () => { UI.fx070?.clear?.(); UI.fx071?.clear?.(); const g = D.g, cb = D.opts.onEnd; UI.modalSticky = false; UI.closeModal(); if (cb) cb(g.s.winner === 0, g.s.turn, g); };
  UI.actions.duelMenu = () => {
    const exitArt = UI.art && UI.art('sys.exit');
    const surrArt = UI.art && UI.art('sys.surrender');
    const stoneBg = UI.art && UI.art('ui.button_stone');
    const dangerBg = UI.art && UI.art('ui.button_danger');
    const exitStyle = stoneBg ? ` style="--stone-plate:url('${stoneBg}')"` : '';
    const surrStyle = dangerBg ? ` style="--danger-plate:url('${dangerBg}')"` : '';
    UI.modal(`<div class="eyebrow">Pausa</div><h2>${esc(D.opts.title || 'Duelo')}</h2><p class="mute">La partida se guarda sola después de cada jugada.</p><div class="menu"><button class="btn gold" data-a="closeModal">Seguir jugando</button><button class="btn" data-a="duelLog">Registro de la partida</button><button class="btn" data-a="howTo">Cómo se juega</button><button class="btn" data-a="toggleSound">Sonido: ${sfx.on ? 'activado' : 'silenciado'}</button>${MR.perf ? '<button class="btn" data-a="duelPerf">Rendimiento</button>' : ''}<button class="btn btn-exit${stoneBg ? ' has-plate' : ''}" data-a="duelExit"${exitStyle}>${exitArt ? `<img class="btn-ico" src="${exitArt}" alt="">` : '<span class="btn-ico" aria-hidden="true">🚪</span>'}<span>Salir</span></button><button class="btn danger btn-surrender${dangerBg ? ' has-plate' : ''}" data-a="confirmConcede"${surrStyle}>${surrArt ? `<img class="btn-ico" src="${surrArt}" alt="">` : '<span class="btn-ico" aria-hidden="true">🏳️</span>'}<span>Rendirse</span></button></div>${UI.audio?.renderMixerHTML ? UI.audio.renderMixerHTML() : ''}`);
  };
  UI.actions.confirmConcede = () => {
    if (!D.g || D.busy || D.g.s.winner !== null) return;
    const surrArt = UI.art && UI.art('sys.surrender');
    const dangerBg = UI.art && UI.art('ui.button_danger');
    const surrStyle = dangerBg ? ` style="--danger-plate:url('${dangerBg}')"` : '';
    UI.modal(`<div class="eyebrow">Confirmar</div><h2>¿Seguro que quieres rendirte?</h2><p class="mute">Perderás este duelo inmediatamente.</p><div class="menu"><button class="btn danger btn-surrender${dangerBg ? ' has-plate' : ''}" data-a="concede"${surrStyle}>${surrArt ? `<img class="btn-ico" src="${surrArt}" alt="">` : '<span class="btn-ico" aria-hidden="true">🏳️</span>'}<span>Sí, rendirse</span></button><button class="btn gold" data-a="duelMenu">Cancelar</button></div>`);
  };
  UI.actions.duelPerf = () => {
    const perf = MR.perf;
    if (!perf) return;
    const report = perf.report();
    const inGame = !!D.g;
    const names = { frames: 'Intervalo de fotogramas', ia: 'Decisión de la IA', render: 'Actualización del tablero', input: 'Toque a fotograma', geometry: 'Cartas medidas por jugada' };
    const metrics = Object.entries(names).map(([key, name]) => {
      const { n, p95 } = report[key];
      return `<li>${name} · ${p95 == null ? 'Sin muestras' : `${p95}${key === 'geometry' ? '' : ' ms'} p95 (${n})`}</li>`;
    }).join('');
    const heap = report.heapMiB == null ? '' : `<p class="mute">Heap JS aproximado · ${report.heapMiB} MiB</p>`;
    UI.modal(`<div class="eyebrow">Mana Rogue ${esc(MR.VERSION)}</div><h2>Fluidez y rendimiento</h2>
      <p class="mute">${RM ? 'Android solicita movimiento reducido. Se usa el perfil Ligero.' : 'Perfil visual fijo en Completo para disfrutar todas las animaciones.'}</p>
      ${RM ? '' : '<div class="fx-preview" aria-hidden="true"><div class="fx-preview-layer"></div></div><button class="btn" data-a="previewDuelFx">Probar un impacto</button>'}
      <h3>Medición del duelo</h3><p>Registro local ${perf.enabled ? 'activo' : 'en pausa'}. Juega un duelo y vuelve a esta pantalla para ver los datos.</p><ul>${metrics}</ul>${heap}
      <div class="menu"><button class="btn" data-a="duelPerfToggle">${perf.enabled ? 'Detener medición' : 'Iniciar medición'}</button><button class="btn" data-a="duelPerfReset">Reiniciar muestras</button><button class="btn gold" data-a="${inGame ? 'duelMenu' : 'closeModal'}">Volver</button></div>`);
  };
  UI.actions.duelPerfToggle = () => { MR.perf.toggle(); UI.actions.duelPerf(); };
  UI.actions.duelPerfReset = () => { MR.perf.reset(); UI.actions.duelPerf(); };
  UI.actions.duelLog = () => UI.modal(`<h2>Registro</h2><div class="log">${D.g.s.log.slice().reverse().map(l => `<p>${esc(l)}</p>`).join('')}</div>`);
  UI.actions.concede = () => { if (!D.g || D.busy || D.g.s.winner !== null) return; UI.closeModal(); act(() => { D.g.finish(1, 'Te rendiste.'); return true; }); };
  UI.actions.duelExit = () => { UI.fx070?.clear?.(); UI.fx071?.clear?.(); UI.closeModal(); const cb = D.opts.onExit; if (cb) cb(); };
  UI.actions.toggleSound = () => { sfx.on = !sfx.on; try { localStorage.setItem('mana-rogue-sound', sfx.on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } UI.actions.duelMenu(); };
  UI.actions.previewDuelFx = () => {
    const layer = $('.fx-preview-layer');
    if (!layer) return;
    layer.replaceChildren();
    const size = 56;
    impactFx({ left: (layer.clientWidth - size) / 2, top: (layer.clientHeight - size) / 2, width: size, height: size }, 'clash', null, layer);
  };
})(window.MR);
