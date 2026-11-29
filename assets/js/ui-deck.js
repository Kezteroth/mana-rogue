/* Mana Rogue — editor de mazos.
 * Tocar una carta la mete en el mazo (brilla); tocarla otra vez la saca. Mantener pulsada = verla.
 * Orden: tipo, coste, ataque, defensa o recién obtenidas; opción «mazo primero»; filtro por color.
 */
(function (MR) {
  'use strict';
  const { CARDS, ELEMENTS, ELS, BASIC, Run, UI, parseCost } = MR;
  const $ = UI.$, esc = UI.esc, sfx = UI.sfx;
  const SORTS = [['type', 'Tipo'], ['cost', 'Coste'], ['atk', 'Ataque'], ['def', 'Defensa'], ['new', 'Recientes']];
  const TORDER = { creature: 0, instant: 1, sorcery: 2, enchantment: 3, artifact: 4, land: 5 };
  const B = { run: null, sort: 'type', dir: 1, deckFirst: true, colors: new Set(), order: [], done: null };

  UI.deckBuilder = function (run, done) {
    const basicId = e => (run.basicIds || {})[e] || BASIC[e];
    Object.assign(B, { run, done, colors: new Set(), order: [] });
    UI.stopDuel();
    $('#app').innerHTML = `<main id="deck" class="screen">
      <header class="bar"><button class="btn gold" data-a="deckDone">‹ Listo</button><h2>Tu mazo</h2><div id="dk-count" class="count"></div></header>
      <div class="filters">
        <div class="f-row" id="dk-colors">${ELS.split('').map(e => `<button class="fpip" data-a="deckColor:${e}" aria-label="${ELEMENTS[e].name}">${UI.pip(e)}</button>`).join('')}<button class="chipbtn" data-a="deckFirst" id="dk-first">Mazo primero</button></div>
        <div class="f-row" id="dk-sorts">${SORTS.map(([k, n]) => `<button class="chipbtn" data-a="deckSort:${k}" data-sort="${k}">${n}<i></i></button>`).join('')}</div>
      </div>
      <div class="grid" id="dk-grid"></div>
      <footer class="dk-foot"><div id="dk-stats"></div>
        ${run.rush ? `<div class="rush-land-hdr"><span id="dk-rush-lbl">⚡ Mazo de tierras aparte</span><b id="dk-rush-count">0/10</b></div>` : ''}
        <div class="basics">${ELS.split('').map(e => `<div class="basic"><button data-a="deckBasic:${e}:-1" aria-label="Quitar ${CARDS[basicId(e)].name}">−</button><span class="b-pip" data-card="${basicId(e)}">${UI.pip(e)}<b id="dk-b${e}">0</b></span><button data-a="deckBasic:${e}:1" aria-label="Añadir ${CARDS[basicId(e)].name}">+</button></div>`).join('')}</div>
        <div class="bar"><span class="mute" id="dk-msg"></span><button class="btn" data-a="deckFill" id="dk-fill">${run.rush ? 'Completar mazo de tierras' : 'Completar con tierras'}</button></div></footer>
    </main>`;
    resort(); refresh();
  };

  function sorted() {
    const run = B.run, d = e => CARDS[e.id], mvv = e => parseCost(d(e).cost).mv;
    const stat = (e, k) => d(e).type === 'creature' ? d(e)[k] : -99;
    const cmp = {
      type: (a, b) => TORDER[d(a).type] - TORDER[d(b).type] || mvv(a) - mvv(b),
      cost: (a, b) => mvv(b) - mvv(a),
      atk: (a, b) => stat(b, 'p') - stat(a, 'p'),
      def: (a, b) => stat(b, 't') - stat(a, 't'),
      new: (a, b) => b.k - a.k
    }[B.sort];
    let list = run.col.filter(e => !B.colors.size || d(e).el.split('').some(x => B.colors.has(x)));
    list = list.slice().sort((a, b) => B.dir * cmp(a, b) || d(a).name.localeCompare(d(b).name) || a.k - b.k);
    if (B.deckFirst) list = list.filter(e => run.deck.includes(e.k)).concat(list.filter(e => !run.deck.includes(e.k)));
    return list;
  }
  /* Reordenar solo cuando cambia el criterio: al tocar una carta no salta de sitio. */
  function resort() {
    const run = B.run; B.order = sorted();
    $('#dk-grid').innerHTML = B.order.map(e => UI.cardHTML(e.id, { k: 'k' + e.k, lazy: true, attrs: ` data-a="deckToggle:${e.k}"`, extra: e.k > run.seen ? '<span class="new">NUEVA</span>' : '' })).join('') || '<p class="mute pad">No tienes cartas de ese color.</p>';
    $('#dk-grid').scrollTop = 0;
  }
  function refresh() {
    const run = B.run, n = Run.deckCount(run), ids = Run.deckIds(run);
    for (const node of $('#dk-grid').children) {
      const k = +(node.dataset.k || '').slice(1); if (!k) continue;
      const e = run.col.find(x => x.k === k), on = run.deck.includes(k);
      node.classList.toggle('in', on);
      node.classList.toggle('capped', !on && (Run.inDeck(run, e.id) >= (Run.maxCopies ? Run.maxCopies(run) : Run.COPIES) || n >= run.deckSize));
    }
    const c = $('#dk-count'); c.textContent = `${n}/${run.deckSize}`; c.className = 'count ' + (n === run.deckSize ? 'ok' : 'bad');
    for (const e of ELS) $('#dk-b' + e).textContent = run.basics[e];
    document.querySelectorAll('#dk-colors .fpip').forEach(b => b.classList.toggle('on', B.colors.has(b.dataset.a.split(':')[1])));
    $('#dk-first').classList.toggle('on', B.deckFirst);
    document.querySelectorAll('#dk-sorts .chipbtn').forEach(b => { const on = b.dataset.sort === B.sort; b.classList.toggle('on', on); b.querySelector('i').textContent = on ? (B.dir > 0 ? ' ▾' : ' ▴') : ''; });
    const cnt = t => ids.filter(id => CARDS[id].type === t).length, lands = cnt('land');
    const curve = [0, 0, 0, 0, 0, 0, 0]; for (const id of ids) if (CARDS[id].type !== 'land') curve[Math.min(6, parseCost(CARDS[id].cost).mv)]++;
    const mx = Math.max(1, ...curve);
    $('#dk-stats').innerHTML = `<div class="curve">${curve.map((v, i) => `<div><i style="height:${Math.round(v / mx * 100)}%"></i><span>${i === 6 ? '6+' : i}</span></div>`).join('')}</div><div class="tally"><span>${UI.artIcon('deck_creatures', '🐾')} ${cnt('creature')} criaturas</span><span>${UI.artIcon('deck_spells', '✨')} ${ids.length - lands - cnt('creature')} hechizos</span><span>${UI.artIcon('deck_lands', '⛰️')} ${run.rush ? `${lands} esp. · ⚡${Run.basicsCount(run)}/${Run.rushLandMax(run)}` : `${lands} tierras`}</span></div>`;
    const diff = run.deckSize - n;
    if (run.rush) {
      const bc = Run.basicsCount(run), cap = Run.rushLandMax(run);
      const rc = $('#dk-rush-count');
      if (rc) { rc.textContent = `${bc}/${cap}`; rc.className = bc >= 1 && bc <= cap ? 'ok' : 'bad'; }
      $('#dk-msg').textContent = diff > 0 ? `Faltan ${diff} carta${diff > 1 ? 's' : ''} en el mazo` : diff < 0 ? `Sobran ${-diff} carta${diff < -1 ? 's' : ''}` : bc < 1 ? 'Añade al menos 1 tierra básica' : `Listo · ${bc}/${cap} tierras aparte`;
      $('#dk-fill').disabled = bc >= cap;
    } else {
      $('#dk-msg').textContent = diff > 0 ? `Faltan ${diff} carta${diff > 1 ? 's' : ''}` : diff < 0 ? `Sobran ${-diff} carta${diff < -1 ? 's' : ''}` : 'Mazo completo';
      $('#dk-fill').disabled = diff <= 0;
    }
  }

  UI.actions.deckToggle = (k, node) => {
    const run = B.run, was = run.deck.includes(+k), msg = Run.toggle(run, +k);
    if (msg) { sfx.play('nope'); node.classList.remove('nope'); void node.offsetWidth; node.classList.add('nope'); return UI.toast(msg); }
    sfx.play(was ? 'tap' : 'buff'); node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump');
    refresh();
  };
  UI.actions.deckBasic = (e, delta) => { const msg = Run.setBasic(B.run, e, +delta); if (msg) { sfx.play('nope'); return UI.toast(msg); } sfx.play('tap'); refresh(); };
  UI.actions.deckColor = e => { if (B.colors.has(e)) B.colors.delete(e); else B.colors.add(e); sfx.play('tap'); resort(); refresh(); };
  UI.actions.deckSort = k => { if (B.sort === k) B.dir = -B.dir; else { B.sort = k; B.dir = 1; } sfx.play('tap'); resort(); refresh(); };
  UI.actions.deckFirst = () => { B.deckFirst = !B.deckFirst; sfx.play('tap'); resort(); refresh(); };
  UI.actions.deckFill = () => { const n = Run.autoFill(B.run); if (n) { sfx.play('land'); UI.toast(`Añadidas ${n} tierra${n > 1 ? 's' : ''} básica${n > 1 ? 's' : ''}.`); } refresh(); };
  UI.actions.deckDone = () => {
    const run = B.run;
    if (!Run.deckValid(run)) UI.toast(run.rush ? `Ojo: el mazo debe tener ${run.deckSize} cartas y entre 1 y ${Run.rushLandMax(run)} tierras básicas.` : `Ojo: el mazo debe tener ${run.deckSize} cartas para entrar a un duelo.`);
    run.seen = run.seq; const f = B.done; B.done = null; if (f) f();
  };
})(window.MR);
