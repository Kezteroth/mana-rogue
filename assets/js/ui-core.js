/* Mana Rogue — base de la interfaz: símbolos de maná, cartas, modales, sonido y gestos. */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, ELEMENTS, KW, parseCost } = MR;
  const UI = MR.UI = { actions: {} };
  const $ = UI.$ = (s, r) => (r || document).querySelector(s);
  const esc = UI.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  // Catálogo de recursos disponibles; los iconos pendientes conservan el glifo anterior.
  const artKeys = new Set(`
    act_activate act_attack act_block
    banner_act1 banner_act2 banner_act3 banner_boss banner_challenges banner_defeat banner_elite banner_loot banner_rest banner_run_lost banner_run_won banner_shop banner_treasure banner_victory banner_wheel
    bg_duel bg_home bg_map_act1 bg_map_act2 bg_map_act3
    deck_creatures deck_spells
    event_rest_heal event_rest_study
    focus_aceleracion focus_cementerio focus_colosos focus_conjuros focus_dinosaurios focus_dragones focus_elfos focus_fichas focus_gatos focus_guerreros focus_magos focus_respuestas focus_robo focus_soldados focus_tierras focus_trasgos focus_vampiros focus_voladoras focus_zombis
    kw_afflict kw_cantblock kw_deathtouch kw_decay kw_defender kw_double kw_evolve kw_first kw_flash kw_flying kw_haste kw_hexproof kw_indestructible kw_lifelink kw_menace kw_mustattack kw_reach kw_trample kw_unblockable kw_undying kw_vigilance
    menu_continue menu_howto menu_new menu_practice
    mono_f mono_m mono_n mono_s mono_v
    node_boss node_duel node_elite node_rest node_shop node_treasure
    coin deck emblem exile gift graveyard grimgrin heart library lock_closed lock_open pantlaza points relics reroll shop splash wheel
  `.trim().split(/\s+/));
  UI.mtrArt = key => artKeys.has(key) ? `art/mtrogue/${key}.webp` : '';
  UI.artImage = (key, cls = 'art-icon') => {
    const src = UI.mtrArt(key);
    return src ? `<img class="${cls}" src="${src}" alt="" aria-hidden="true" draggable="false" decoding="async">` : '';
  };
  UI.artIcon = (key, fallback = '') => UI.artImage(key) || esc(fallback);
  UI.focusIcon = id => UI.artIcon('focus_' + id, MR.FOCUS[id]?.g);
  UI.scene = (key, content) => `<div class="scene-head">${UI.artImage('banner_' + key, 'scene-art')}<div class="scene-copy">${content}</div></div>`;
  UI.speed = 1; UI.tf = () => (UI.fast ? 0.05 : UI.speed);
  try { localStorage.removeItem('mana-rogue-speed'); } catch (e) { /* sin almacenamiento */ }
  UI.SPEEDS = [[1, 'Normal (1×)'], [1.5, 'Pausada (1.5×)'], [2, 'Lenta (2×)'], [0.7, 'Rápida (0.7×)']];
  UI.speedLabel = () => { const f = UI.SPEEDS.find(([v]) => Math.abs(v - UI.speed) < 0.05); return f ? f[1] : UI.speed + '×'; };
  UI.cycleSpeed = () => {
    const i = UI.SPEEDS.findIndex(([v]) => Math.abs(v - UI.speed) < 0.05);
    UI.speed = UI.SPEEDS[(i + 1) % UI.SPEEDS.length][0];
    try { localStorage.setItem('mana-rogue-speed', String(UI.speed)); } catch (e) { /* sin almacenamiento */ }
    if (UI.syncCssSpeed) UI.syncCssSpeed();
    return UI.speed;
  };
  UI.wait = ms => new Promise(r => setTimeout(r, ms * UI.tf()));

  /* Símbolos reales de Magic, con las esferas 3D aprobadas. El motor conserva sus IDs de color.
   * El atlas se utiliza intacto: SVG viewBox encuadra cada esfera sin generar glifos alternativos. */
  const MANA_ATLAS = 'art/mana/mana-atlas.png';
  const MANA_RECTS = {"S": [37, 33, 371, 379], "M": [479, 33, 372, 379], "N": [923, 33, 372, 379], "F": [1366, 33, 372, 379], "V": [37, 476, 371, 379], "C": [479, 476, 372, 378], "g": [923, 476, 372, 379]};
  const MANA_ALIAS = { W: 'S', U: 'M', B: 'N', R: 'F', G: 'V' };
  const MANA_LABELS = { S: 'Maná blanco', M: 'Maná azul', N: 'Maná negro', F: 'Maná rojo', V: 'Maná verde', C: 'Maná incoloro' };
  UI.pip = function (e, n) {
    e = MANA_ALIAS[e] || e;
    const generic = e === 'g';
    if (!MANA_RECTS[e]) return esc(n == null ? e : n);
    const rect = MANA_RECTS[e], value = generic && n != null ? String(n) : '';
    const label = generic ? 'Maná genérico' + (value ? ': ' + value : '') : MANA_LABELS[e];
    return `<span class="pip mana-sphere${generic ? ' mana-generic' : ''}" data-mana="${e}" role="img" aria-label="${esc(label)}" title="${esc(label)}"><svg class="pip-art" viewBox="${rect.join(' ')}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><image href="${MANA_ATLAS}" x="0" y="0" width="1774" height="887"/></svg>${value ? `<span class="pip-value${value.length > 1 ? ' multi-digit' : ''}" aria-hidden="true">${esc(value)}</span>` : ''}</span>`;
  };
  UI.costHTML = function (cost) {
    const pc = typeof cost === 'string' || !cost ? parseCost(cost) : cost;
    let h = '';
    if (pc.g > 0 || (!pc.c.length && typeof cost === 'string' && cost !== '')) h += UI.pip('g', pc.g);
    for (const e of pc.c) h += Array.isArray(e) ? `<span class="pip-hybrid" title="Híbrido: ${e.map(x => esc(MANA_LABELS[MANA_ALIAS[x] || x] || x)).join(' o ')}">${e.map(x => UI.pip(x)).join('')}</span>` : e === 'X' ? UI.pip('g', 'X') : UI.pip(e);
    return h;
  };
  UI.pips = els => (els || '').split('').map(e => UI.pip(e)).join('');
  UI.textHTML = t => esc(t || '').replace(/\{([A-Za-z]|\d+)\}/g, (m, x) => {
    if (/^\d+$/.test(x) || x === 'X') return UI.pip('g', x);
    if (x === 'T') return '<span class="tap-symbol" role="img" aria-label="Girar" title="Girar">↷</span>';
    return MANA_RECTS[MANA_ALIAS[x] || x] ? UI.pip(x) : m;
  });
  /* Una painland/Tainted Isle también puede producir incoloro. En campo, Tainted consulta el Pantano. */
  UI.landMana = function (d, game, perm) {
    if (d.b1?.chooseType === 'deckLand') return !perm || perm.chosenType ? 'CSMNFV' : 'C';
    if (d.tainted && game && perm) return 'C' + game.manaColors(perm);
    return (d.painland || d.tainted ? 'C' : '') + d.el;
  };

  /* ── cartas ── */
  const ART = { S: ['#fff3c4', '#e2ac3c', '#6e4a10'], M: ['#d4ecff', '#3a86d8', '#10294f'], N: ['#dccbff', '#6a45c2', '#1a0f33'], F: ['#ffdcae', '#ec5529', '#45100a'], V: ['#e0f8be', '#3c9a48', '#0d2f16'], '': ['#eef0f3', '#8c95a2', '#272c34'] };
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  UI.artStyle = function (d) {
    const h = hash(d.id), x = 28 + h % 45, y = 22 + (h >> 4) % 26, els = d.el || '';
    const a = ART[els[0] || ''], b = ART[els[1] || els[0] || ''], c = ART[els[2] || els[1] || els[0] || ''];
    const base = els.length > 1 ? `linear-gradient(${100 + h % 50}deg, ${a[1]} 0%, ${b[1]} ${els.length > 2 ? 50 : 100}%${els.length > 2 ? ', ' + c[1] + ' 100%' : ''})` : `linear-gradient(${150 + h % 60}deg, ${a[1]}, ${a[2]})`;
    return `background:radial-gradient(circle at ${x}% ${y}%, ${a[0]} 0%, ${a[0]}00 46%), radial-gradient(circle at 50% 120%, ${c[2]} 0%, ${c[2]}00 70%), ${base}`;
  };
  /* Ilustración: la imagen img si existe; si no, fondo generado + glifo. */
  UI.artHTML = (d, cls) => `<div class="${cls || 'c-art'}" style="${UI.artStyle(d)}">${d.img ? `<img class="c-img" src="${esc(d.img)}" alt="" draggable="false">` : `<span class="c-glyph">${d.g || ''}</span>`}</div>`;
  /* Retrato de personaje (o cualquier cosa con img/g). */
  UI.face = o => o.manaIcon ? UI.pip(o.manaIcon) : o.img ? `<img class="face-img" src="${esc(o.img)}" alt="" draggable="false">` : `<span>${o.g || o.glyph || '👤'}</span>`;
  UI.elClass = d => { const e = d.el || ''; return e.length > 1 ? 'el-multi' : e.length === 1 ? 'el-' + e : 'el-none'; };
  const TYPE = { land: 'Tierra', creature: 'Criatura', sorcery: 'Conjuro', instant: 'Instantáneo', enchantment: 'Encantamiento', artifact: 'Artefacto' };
  UI.typeLine = d => (d.token ? 'Ficha · ' : '') + [...new Set([d.type, ...(d.cardTypes || [])])].map(t => TYPE[t] || t).join(' · ') + (d.basic ? ' básica' : '') + (d.sub ? ' · ' + d.sub : '');
  UI.rulesText = function (d, full) {
    const kws = (d.kw || []).map(k => KW[k].n).join(', ');
    let t = '';
    if (kws) t += `<b>${kws}</b>${d.tx || (full && d.kw.length) ? '<br>' : ''}`;
    if (d.type === 'land') t += `<span class="c-prod">${UI.pips(UI.landMana(d))}</span>${d.tx ? '<br>' : ''}`;
    t += UI.textHTML(d.tx);
    return t;
  };
  /* Una sola imagen para todas las zonas. El contenedor mantiene claves, gestos y animaciones.
   * El marco, nombre, texto, coste y estadísticas impresos pertenecen a la imagen, no al DOM. */
  UI.faceHTML = (d, lazy) => ['token-summary', 'card-summary'].includes(d.faceKind)
    ? `<div class="card-face token-summary"><span>${d.token ? 'Ficha' : 'Reverso'}</span><strong>${esc(d.name)}</strong>${d.type === 'creature' ? `<b>${d.p}/${d.t}</b>` : ''}</div>`
    : `<img class="card-face" src="${esc(d.faceImage)}" alt="${esc(d.name)}" draggable="false" decoding="async" loading="${lazy ? 'lazy' : 'eager'}" width="672" height="936">`;
  UI.rarityGem = function (rarity) {
    const key = rarity && rarity.mythic ? 'mythic' : ({ 1: 'common', 2: 'uncommon', 3: 'rare', 4: 'mythic' })[rarity && rarity.r] || 'common';
    const src = UI.art && UI.art('ui.rarity_' + key);
    return src ? `<img class="rarity-gem" src="${src}" alt="" title="${key}">` : '';
  };
  UI.cardHTML = function (id, o) {
    o = o || {}; const d = CARDS[id]; if (!d) return '';
    const rarity = o.rarity || d;
    return `<div class="card image-card ${UI.elClass(d)} r${rarity.r}${rarity.mythic ? ' myth' : ''} t-${d.type} ${o.cls || ''}" data-card="${id}" aria-label="${esc(d.name)}"${o.k ? ` data-k="${o.k}"` : ''}${o.uid ? ` data-uid="${o.uid}"` : ''}${o.attrs || ''}>${UI.faceHTML(d, o.lazy)}${o.extra || ''}</div>`;
  };
  UI.backHTML = cls => { const src = UI.art ? UI.art('ui.card_back') : 'art/fx/card_back.webp'; return src ? `<div class="cardback has-art ${cls || ''}"><img class="cardback-img" src="${src}" alt="" aria-hidden="true" draggable="false" decoding="async"></div>` : `<div class="cardback ${cls || ''}"><i></i></div>`; };

  UI.graveCastLabel = (game,c) => {
    const d = c && CARDS[c.id], dc = d && ((d.mech || {}).discardCast || (d.b2 || {}).discardCast);
    return dc && game.avDiscardedThisTurn(0,c.uid) ? 'Mayhem · ' + UI.costHTML(dc.cost) : 'Lanzar desde cementerio';
  };

  UI.abilityMana = (game, card, ability) => {
    const cost = game.abilityCost(card, ability);
    return (ability.x ? UI.pip('g', 'X') : '') + UI.costHTML(cost);
  };
  UI.activationLabel = (label, mana) => `<span class="activation-label">${UI.artIcon('act_activate', '✦')} <span>${label}</span></span>${mana ? `<span class="activation-cost">${mana}</span>` : ''}`;

  /* ── detalle de carta ── */
  UI.detail = function (id, perm, game, cardUid) {
    game = game || (UI.currentGame && UI.currentGame());
    const d = CARDS[id]; if (!d) return;
    let extra = '';
    if (perm && game) {
      const s = game.stats(perm), bits = [];
      if (perm.token && perm.cpCopiable24?.el) {
        const copy = game.copiableDefinition(perm, d);
        const colors = [...copy.el].map(el => MR.ELEMENTS[el].name).join(', ');
        bits.push('Ficha copia · ' + esc(game.creatureTypes(perm).join(' · ')) + ' · ' + esc(colors)
          + (perm.cpCopiable24.cost === '' ? ' · Sin coste de maná' : ''));
      }
      if (game.isCreature ? game.isCreature(perm) : d.type === 'creature') bits.push(`Ahora: <b>${s.p}/${s.t}</b>${perm.damage ? ` · daño ${perm.damage}` : ''}${perm.counters ? ` · ${Math.abs(perm.counters)} contador${Math.abs(perm.counters) > 1 ? 'es' : ''} ${perm.counters>0?'+1/+1':'−1/−1'}` : ''}`);
      if (perm.tapped) bits.push('Girada'); if (perm.sick && d.type === 'creature' && !game.kw(perm, 'haste')) bits.push('Recién llegada: no puede atacar aún');
      if (perm.avCounters && perm.avCounters.plan) bits.push('Contadores de plan: ' + perm.avCounters.plan);
      for (const [kind,n] of Object.entries(perm.avCounters || {})) if (kind !== 'plan' && n > 0) bits.push('Contadores de ' + esc(({charge:'carga',film:'película',fire:'fuego',ingenuity:'ingenio',saurian:'saurio'})[kind] || kind) + ': ' + n);
      if (perm.cpChosenType) bits.push('Tribu elegida: ' + esc(perm.cpChosenType));
      if (perm.invasionCounters) bits.push('Contadores de invasión: ' + perm.invasionCounters);
      if (perm.chosenType) bits.push('Tribu elegida: '+esc(perm.chosenType));
      if (perm.chosenColor) bits.push('Color elegido: '+esc(MR.ELEMENTS[perm.chosenColor].name));
      if (perm.chosenAbilities) bits.push('Habilidades elegidas: '+perm.chosenAbilities.map(k=>KW[k].n).join(', '));
      if (perm.prepared) bits.push('Preparado: puede lanzar una copia de Soul Tether.');
      if (perm.stun) bits.push('No se enderezará en su próximo turno');
      extra += bits.map(b => `<p class="d-line">${b}</p>`).join('');
    }
    const kws = perm && game ? game.kws(perm) : (d.kw || []);
    const help = kws.map(k => `<p class="d-kw"><span>${UI.artIcon('kw_' + k, KW[k].i)}</span><b>${KW[k].n}.</b> ${KW[k].d}</p>`).join('');
    const printing = d.printing ? `<p class="d-line">${esc(d.printing.set)} · ${esc(d.printing.number)}${d.printing.foil ? ' · Foil' : ''}${d.artist ? ' · '+esc(d.artist) : ''}</p>` : '';
    extra += `<h3>${esc(d.name)}</h3><p class="d-line">${UI.typeLine(d)}</p><div class="d-rules">${UI.rulesText(d, true)}</div>`;
    if (d.faceKind === 'demo') extra += '<p class="mute">Carta del prototipo: imagen de demostración.</p>';
    if (d.reverseFace) {
      extra += `<details class="d-reverse"><summary>Ver reverso</summary>${UI.faceHTML(d.reverseFace, true)}${d.reverseFace.faceKind === 'card-summary' ? `<p>${UI.rulesText(d.reverseFace, true)}</p>` : ''}</details>`;
    }
    const handCard = game && game.P(0).hand.find(c => cardUid ? c.uid===cardUid : c.id===id);
    const cycle = handCard && (d.typeCycle || (d.col && d.col.landcycle)||(d.b1 && d.b1.cycling)) ? `<button class="btn" ${game.canCycle(0,handCard.uid) ? `data-a="cycle:${handCard.uid}"` : 'disabled'}>${d.typeCycle ? esc(d.typeCycle.label) + ' · ' + UI.costHTML(d.typeCycle.cost) : d.b1&&d.b1.cycling?'Ciclo · '+UI.costHTML(String(d.b1.cycling.g||'')+(d.b1.cycling.c||[]).join('')):d.b1&&d.b1.cycleForest?'Ciclo de Bosque · '+UI.pip('g',2):'Ciclo de tierra básica · '+UI.pip('g',2)}</button>` : '';
    const foretell = handCard && d.foretell52 ? `<button class="btn" ${game.canForetell(0, handCard.uid) ? `data-a="foretell52:${handCard.uid}"` : 'disabled'}>Profetizar · ${UI.pip('g',2)}</button>` : '';
    const graveCast = game && cardUid && game.canCastGrave(0,cardUid) ? `<button class="btn gold" data-a="graveCast:${cardUid}">${UI.graveCastLabel(game,game.P(0).grave.find(c=>c.uid===cardUid))}</button>` : '';
    const abilities = perm && game && perm.pl === 0 && game.abilities ? game.abilities(perm) : [];
    const activated = abilities.length ? `<div class="ability-list" aria-label="Habilidades activadas">${abilities.map((a,k) => `<button class="btn gold activation" ${!game.blanked(perm) && game.abilityOK(perm,a,k) ? `data-a="abilityUse:${perm.uid}:${k}"` : 'disabled'}>${UI.activationLabel(UI.textHTML(a.label || 'Activar habilidad'), UI.abilityMana(game, perm, a))}</button>`).join('')}</div>` : perm && game && (d.forage || d.activated) && perm.pl === 0 ? `<button class="btn gold activation" ${game.canActivate(perm.uid) ? `data-a="ability:${perm.uid}"` : 'disabled'}>${UI.activationLabel(UI.textHTML(d.activatedLabel || 'Activar habilidad'), d.forage ? UI.pip('g', 'X') + UI.pip('S') : '')}</button>` : '';
    const actions = activated || cycle || graveCast || foretell ? `<div class="d-actions">${activated}${cycle}${foretell}${graveCast}</div>` : '';
    UI.modal(`<div class="detail">${actions}<div class="d-scroll"><div class="d-card"><div class="d-card-stage"><div class="d-card-3d" data-tilt3d="1">${UI.cardHTML(id)}<i class="d-card-glare" aria-hidden="true"></i></div><small class="d-card-hint">Desliza el dedo sobre la carta para verla en 3D</small></div></div><div class="d-info">${extra}${help}${printing}${UI.reason ? `<p class="d-reason">${esc(UI.reason)}</p>` : ''}</div></div></div>`, { cls: 'bare card-detail' });
    if (UI.bindCard3D) UI.bindCard3D($('#overlay .d-card-3d'));
    UI.reason = '';
  };
  UI.bindCard3D = function (el) {
    if (!el || el.dataset.tiltBound) return;
    el.dataset.tiltBound = '1';
    el.style.touchAction = 'none';
    let active = false;
    const update = (cx, cy) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = Math.max(-1, Math.min(1, ((cx - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((cy - r.top) / r.height) * 2 - 1));
      el.style.setProperty('--ry', (nx * 22).toFixed(1) + 'deg');
      el.style.setProperty('--rx', (-ny * 18).toFixed(1) + 'deg');
      el.style.setProperty('--gx', (((nx + 1) * 50)).toFixed(1) + '%');
      el.style.setProperty('--gy', (((ny + 1) * 50)).toFixed(1) + '%');
      el.style.setProperty('--glare', '0.92');
    };
    const reset = () => {
      active = false;
      el.classList.remove('dragging');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--gx', '50%');
      el.style.setProperty('--gy', '50%');
      el.style.setProperty('--glare', '0');
    };
    el.addEventListener('pointerdown', e => {
      active = true;
      el.classList.add('dragging');
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      update(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', e => {
      if (!active && e.pointerType === 'touch') return;
      if (active || e.pointerType === 'mouse') update(e.clientX, e.clientY);
    });
    el.addEventListener('pointerup', reset);
    el.addEventListener('pointercancel', reset);
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') reset(); });
    el.addEventListener('touchstart', e => {
      if (!e.touches || !e.touches[0]) return;
      active = true;
      el.classList.add('dragging');
      update(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (!active || !e.touches || !e.touches[0]) return;
      e.preventDefault();
      update(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    el.addEventListener('touchend', reset);
    el.addEventListener('touchcancel', reset);
  };
  UI.relicIcon = r => r.img ? `<img class="relic-art" src="${esc(r.img)}" alt="${esc(r.name)}" draggable="false" decoding="async">` : `<span>${r.g}</span>`;
  UI.relicHTML = (id, o) => { const r = RELICS[id]; o = o || {}; return `<button class="relic ${o.cls || ''}" ${o.a ? `data-a="${o.a}"` : `data-a="relicInfo:${id}"`} title="${esc(r.name)}">${UI.relicIcon(r)}</button>`; };
  /* Carta auxiliar que concede una reliquia: código provisional, coste, tipo, zona inicial y habilidades. */
  const TYPE_ES = { creature: 'Criatura', artifact: 'Artefacto', enchantment: 'Encantamiento', instant: 'Instantáneo', sorcery: 'Conjuro', land: 'Tierra' };
  UI.relicGrantHTML = id => { const r = RELICS[id], gr = r && r.grants, d = gr && MR.CARDS[gr.card]; if (!d) return '';
    const types = (d.cardTypes || [d.type]).map(t => TYPE_ES[t] || t).join(' '), sub = d.sub ? ' — ' + (d.types || [d.sub]).join(' ') : '', pt = d.type === 'creature' ? ` · ${d.p}/${d.t}` : '';
    return `<div class="relic-grant"><div class="relic-grant-card">${UI.cardHTML(gr.card, { lazy: true })}</div><div><small>Carta concedida ${gr.zone === 'hand' ? 'en la mano' : 'en el campo'} cada combate</small><b>${esc(d.name)}</b><span>${d.cost ? UI.costHTML(d.cost) : "0"} · ${esc(types + sub)}${pt}</span><p>${esc(d.tx || '')}</p></div></div>`; };
  UI.actions.relicInfo = id => { const r = RELICS[id]; UI.modal(`<div class="relic-info"><div class="relic big">${UI.relicIcon(r)}</div><div class="eyebrow">Reliquia${r.rarity ? ' ' + esc(r.rarity) : ''}</div><h2>${esc(r.name)}</h2><p>${esc(r.tx)}</p>${UI.relicGrantHTML(id)}<button class="btn" data-a="closeModal">Entendido</button></div>`); };

  // Inventory is shown only in this menu, never as a growing row in the duel HUD.
  let relicMenu = null;
  const finishRelicMenu = () => { const state = relicMenu; relicMenu = null; if (state && state.onClose) state.onClose(); };
  function renderRelicMenu() {
    if (!relicMenu) return;
    UI.modal(`<div class="relic-menu"><div class="eyebrow">Inventario</div><h2>Reliquias</h2><p class="mute">Toca una reliquia para leer su efecto.</p>${relicMenu.groups.map(group => {
      const ids = [...new Set(group.ids || [])].filter(id => RELICS[id]);
      return `<section class="relic-menu-group"><h3>${esc(group.title)} <small>(${ids.length})</small></h3>${ids.length ? `<div class="relic-menu-list">${ids.map(id => {
        const r = RELICS[id]; return `<button class="relic-menu-item" data-a="relicMenuInfo:${esc(id)}"><span class="relic-menu-icon">${UI.relicIcon(r)}</span><span><b>${esc(r.name)}</b><small>${esc(r.rarity || 'Reliquia')}</small></span><span aria-hidden="true">›</span></button>`;
      }).join('')}</div>` : '<p class="mute">Sin reliquias.</p>'}</section>`;
    }).join('')}<button class="btn gold" data-a="closeModal">Volver al juego</button></div>`, { onClose: finishRelicMenu });
  }
  UI.showRelics = function (groups, onClose) { relicMenu = { groups, onClose }; renderRelicMenu(); };
  UI.actions.relicMenuBack = () => renderRelicMenu();
  UI.actions.relicMenuInfo = id => {
    if (!relicMenu || !RELICS[id]) return;
    UI.actions.relicInfo(id);
    $('#overlay .sheet').insertAdjacentHTML('afterbegin', '<button class="btn ghost small relic-menu-back" data-a="relicMenuBack">‹ Todas las reliquias</button>');
    UI.onModalClose = finishRelicMenu;
  };

  /* ── modales y avisos ── */
  UI.modal = function (html, o) {
    o = o || {};
    const ov = $('#overlay');
    const closeBtn = o.sticky ? '' : `<button class="x" data-a="closeModal" aria-label="Cerrar">${UI.art && UI.art('sys.close') ? `<img class="sys-ico" src="${UI.art('sys.close')}" alt="✕">` : '✕'}</button>`; ov.innerHTML = `<div class="backdrop" ${o.sticky ? '' : 'data-a="closeModal"'}></div><section class="sheet ${o.cls || ''}">${closeBtn}${html}</section>`;
    ov.hidden = false; UI.modalSticky = !!o.sticky; UI.onModalClose = o.onClose || null;
  };
  UI.closeModal = function () { const ov = $('#overlay'); if (ov.hidden) return; ov.hidden = true; ov.innerHTML = ''; const f = UI.onModalClose; UI.onModalClose = null; UI.modalSticky = false; if (f) f(); };
  UI.actions.closeModal = () => UI.closeModal();
  UI.toast = function (t) {
    const e = $('#toast'); e.textContent = t; e.classList.add('on');
    clearTimeout(UI.toastT); UI.toastT = setTimeout(() => e.classList.remove('on'), 2200);
  };

  /* ── sonido sintetizado (sin archivos) ── */
  /* Mejoras de UI: si está cargado ui-audio.js, los sonidos salen por su mezclador (canal Efectos o Interfaz). */
  const UI_SOUNDS = new Set(['tap', 'nope', 'turn', 'coin']);
  const sfxOut = () => {
    const out = UI.audio && UI.audio.output ? UI.audio.output(sfx.chan) : null;
    if (out) return out;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    const ctx = sfx.ctx || (sfx.ctx = new C());
    return { ctx, node: ctx.destination };
  };
  const sfx = UI.sfx = {
    on: true, ctx: null, chan: 'sfx',
    tone(f0, f1, dur, type, vol, delay) {
      if (!sfx.on || UI.fast) return;
      try {
        const out = sfxOut(); if (!out) return;
        const ctx = out.ctx; if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(out.node); o.start(t); o.stop(t + dur + 0.02);
      } catch (e) { /* sin audio */ }
    },
    /* ruido filtrado: cristal, fuego, ceniza */
    noise(dur, vol, freq, q, type, delay, sweep) {
      if (!sfx.on || UI.fast) return;
      try {
        const out = sfxOut(); if (!out) return;
        const ctx = out.ctx; if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime + (delay || 0), len = Math.max(1, Math.floor(ctx.sampleRate * dur)), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buf;
        f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur); f.Q.value = q || 1;
        g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f); f.connect(g); g.connect(out.node); src.start(t); src.stop(t + dur + 0.02);
      } catch (e) { /* sin audio */ }
    },
    play(n) {
      const T = sfx.tone, Nz = sfx.noise;
      sfx.chan = UI_SOUNDS.has(n) ? 'ui' : 'sfx';
      switch (n) {
        case 'tap': T(520, 420, 0.06, 'triangle', 0.06); break;
        case 'draw': T(700, 1100, 0.08, 'triangle', 0.05); break;
        case 'land': T(180, 120, 0.16, 'sine', 0.16); T(360, 300, 0.1, 'triangle', 0.05, 0.02); break;
        case 'summon': T(140, 70, 0.22, 'sine', 0.2); T(420, 640, 0.14, 'triangle', 0.06, 0.03); break;
        case 'spell': T(500, 1400, 0.25, 'sine', 0.09); T(750, 2100, 0.25, 'sine', 0.05, 0.04); break;
        case 'attack': T(900, 200, 0.14, 'sawtooth', 0.05); break;
        case 'hit': T(160, 50, 0.16, 'square', 0.12); break;
        case 'face': T(120, 40, 0.28, 'sawtooth', 0.16); break;
        case 'die': T(300, 60, 0.3, 'sawtooth', 0.07); break;
        case 'shatter': Nz(0.35, 0.16, 5200, 2, 'highpass'); [2600, 3400, 4100, 2900].forEach((f, k) => T(f, f * 0.98, 0.09, 'square', 0.025, 0.03 + k * 0.05)); T(1700, 900, 0.2, 'triangle', 0.04, 0.02); break;
        case 'boom': Nz(0.7, 0.32, 900, 0.7, 'lowpass', 0, 80); T(110, 32, 0.55, 'sine', 0.3); T(60, 30, 0.6, 'square', 0.06, 0.02); break;
        case 'ash': Nz(0.6, 0.06, 2400, 0.8, 'bandpass', 0.12, 600); T(260, 90, 0.4, 'sine', 0.05); break;
        case 'void': T(420, 40, 1.0, 'sine', 0.14); T(630, 55, 1.0, 'triangle', 0.05, 0.05); Nz(1.0, 0.07, 300, 2, 'bandpass', 0.05, 60); T(1800, 2600, 0.12, 'sine', 0.06, 0.98); break;
        case 'buff': T(520, 780, 0.12, 'triangle', 0.07); T(780, 1040, 0.12, 'triangle', 0.06, 0.08); break;
        case 'heal': T(660, 990, 0.2, 'sine', 0.08); break;
        case 'turn': T(392, 392, 0.12, 'triangle', 0.08); T(523, 523, 0.18, 'triangle', 0.08, 0.1); break;
        case 'win': [523, 659, 784, 1047].forEach((f, k) => T(f, f, 0.22, 'triangle', 0.1, k * 0.13)); break;
        case 'lose': [392, 330, 262, 196].forEach((f, k) => T(f, f * 0.97, 0.3, 'sine', 0.1, k * 0.18)); break;
        case 'coin': T(1200, 1600, 0.07, 'square', 0.04); T(1600, 2000, 0.1, 'square', 0.04, 0.07); break;
        case 'nope': T(200, 150, 0.12, 'square', 0.05); break;
      }
    }
  };
  UI.buzz = ms => { try { if (sfx.on && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no disponible */ } };

  /* ── gestos: clic = acción (data-a="fn:arg"), pulsación larga o clic derecho = ver la carta ── */
  let hold = null, swallow = false;
  function cardOf(t) { return t && t.closest ? t.closest('[data-card]') : null; }
  function showCard(n) { const g = UI.currentGame && UI.currentGame(); const uid = +n.dataset.uid; UI.detail(n.dataset.card, g && uid ? g.find(uid) : null, g, uid); }
  function initGestures() {
    document.addEventListener('pointerdown', e => {
      const n = cardOf(e.target); clearTimeout(hold && hold.t); hold = null; swallow = false;
      if (!n) return;
      hold = { x: e.clientX, y: e.clientY, t: setTimeout(() => { swallow = true; hold = null; showCard(n); }, 430) };
    }, true);
    const cancel = () => { if (hold) { clearTimeout(hold.t); hold = null; } };
    document.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 12) cancel(); }, true);
    document.addEventListener('pointerup', cancel, true);
    document.addEventListener('pointercancel', cancel, true);
    document.addEventListener('contextmenu', e => { const n = cardOf(e.target); if (n) { e.preventDefault(); cancel(); if (!swallow) showCard(n); swallow = false; } });
    document.addEventListener('click', e => {
      if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); return; }
      const n = e.target.closest('[data-a]'); if (!n || n.disabled) return;
      const [fn, ...args] = n.dataset.a.split(':');
      if (UI.actions[fn]) { e.stopPropagation(); UI.actions[fn](...args, n); }
    }, true);
  }

  /* ── respuesta táctil (0.2.23): onda de luz en botones y fichas, y una vibración breve en los principales ── */
  function initTouchFx() {
    document.addEventListener('pointerdown', e => {
      const n = e.target.closest && e.target.closest('.btn, .packtile, .path, .reliccard');
      if (!n || n.disabled || UI.fast) return;
      const r = n.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, w = document.createElement('span');
      w.className = 'ripple'; w.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      if (getComputedStyle(n).position === 'static') n.style.position = 'relative';
      n.classList.add('rippling'); n.appendChild(w); setTimeout(() => { w.remove(); if (!n.querySelector('.ripple')) n.classList.remove('rippling'); }, 650);
      if (n.classList.contains('gold') || n.classList.contains('big')) UI.buzz(8);
    }, { passive: true, capture: true });
  }
  UI.init = function () { initGestures(); initTouchFx(); };
  UI.hash = hash;
})(window.MR);
