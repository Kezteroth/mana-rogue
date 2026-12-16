/* Mana Rogue — pantallas de la expedición: inicio, sendas, mapa de rutas, recompensas, tienda y campamento. */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, PACKS, STARTERS, ACTS, ELEMENTS, Run, Duel, UI, expand } = MR;
  const $ = UI.$, esc = UI.esc, sfx = UI.sfx;
  const App = MR.App = { run: null, duel: null, practice: null, slot: null };
  const KEY = 'mana-rogue-expediciones-v1', LEGACY_KEY = 'mana-rogue-v3';
  const PREFIX = 'mana-rogue-expediciones-v2:';
  const META = 'meta', PRACTICE = 'practice', JOURNAL = 'journal';
  const slots = ['slot:0', 'slot:1', 'slot:2'];
  const keys = [...slots, PRACTICE, META];
  const validSave = d => d && d.contentVersion === MR.CONTENT_VERSION && (d.run ? d.run.v === 2 : !!d.practice);
  const isClassicSave = d => !!d?.run && d.run.rush !== true;
  const isSlot = n => Number.isInteger(n) && n >= 0 && n < 3;
  const freshBook = () => ({ slots: [null, null, null], lastSlot: null, practice: null, hall: [] });
  const validBook = b => b && Array.isArray(b.slots) && b.slots.length === 3 && Array.isArray(b.hall);
  const raw = new Map();
  let savedBook = null, split = false, journal = null;

  const get = key => localStorage.getItem(PREFIX + key);
  const set = (key, text) => localStorage.setItem(PREFIX + key, text);
  const parse = text => { try { return JSON.parse(text); } catch (e) { return null; } };

  function readLegacy() {
    try {
      const book = parse(localStorage.getItem(KEY));
      if (validBook(book)) return book;
      const previous = parse(localStorage.getItem(LEGACY_KEY));
      const fresh = freshBook();
      if (!validSave(previous)) return fresh;
      if (previous.run) { fresh.slots[0] = previous; fresh.lastSlot = 0; }
      else fresh.practice = previous;
      return fresh;
    } catch (e) { return freshBook(); }
  }

  function finishJournal() {
    if (!journal) return;
    // El diario sigue siendo la fuente válida hasta que todas sus escrituras terminan.
    for (const [key, text] of journal) set(key, text);
    localStorage.removeItem(PREFIX + JOURNAL);
    journal = null;
  }

  function loadBook() {
    if (savedBook) return;
    try {
      const pending = parse(get(JOURNAL));
      if (Array.isArray(pending)) {
        const entries = pending.filter(entry => Array.isArray(entry) && keys.includes(entry[0]) && typeof entry[1] === 'string');
        if (entries.length === pending.length) journal = entries;
      }
      const overlay = new Map(journal || []);
      const metaText = overlay.has(META) ? overlay.get(META) : get(META);
      const meta = parse(metaText);
      if (meta && meta.version === 2 && Array.isArray(meta.hall)) {
        raw.set(META, metaText);
        for (const key of [...slots, PRACTICE]) raw.set(key, overlay.has(key) ? overlay.get(key) : get(key));
        savedBook = { slots: slots.map(key => parse(raw.get(key))), practice: parse(raw.get(PRACTICE)), lastSlot: meta.lastSlot, hall: meta.hall };
        split = true;
        try { finishJournal(); } catch (e) { /* El diario permite reanudar incluso tras una escritura parcial. */ }
        pruneClassicSlots();
        return;
      }
    } catch (e) { /* Probar los formatos antiguos. */ }
    savedBook = readLegacy();
    pruneClassicSlots();
  }

  // El modo anterior no se reabre, ni siquiera al importar una copia y recargar.
  // No se tocan las expediciones actuales, el duelo libre ni el salón.
  function pruneClassicSlots() {
    const affected = slots.filter((key, i) => isClassicSave(savedBook.slots[i]));
    if (!affected.length) return;
    const book = { ...savedBook, slots: savedBook.slots.map(d => isClassicSave(d) ? null : d) };
    if (!isSlot(book.lastSlot) || !book.slots[book.lastSlot]) book.lastSlot = null;
    // Si no se puede guardar, tampoco se ofrece el modo clásico en esta sesión.
    if (!writeBook(book, [...affected, META])) savedBook = book;
  }

  function readBook() {
    loadBook();
    return { ...savedBook, slots: savedBook.slots.slice(), hall: savedBook.hall.slice() };
  }

  function writeBook(book, affected) {
    const record = key => key === META ? { version: 2, lastSlot: book.lastSlot, hall: book.hall }
      : key === PRACTICE ? book.practice : book.slots[slots.indexOf(key)];
    try {
      finishJournal();
      const changes = (split ? affected : keys).map(key => [key, JSON.stringify(record(key))]).filter(([key,text]) => raw.get(key) !== text);
      if (!split) {
        // La marca se escribe de última. El guardado anterior sigue intacto si la migración queda a medias.
        for (const [key,text] of changes) set(key, text);
        split = true;
        try { localStorage.removeItem(KEY); localStorage.removeItem(LEGACY_KEY); } catch (e) { /* Los registros nuevos tienen prioridad. */ }
      } else if (changes.length === 1) {
        set(...changes[0]);
      } else if (changes.length > 1) {
        set(JOURNAL, JSON.stringify(changes));
        journal = changes;
        try { finishJournal(); } catch (e) { /* El diario ya contiene la operación completa. */ }
      }
      for (const [key,text] of changes) {
        raw.set(key, text);
        const value = JSON.parse(text);
        if (key === META) { savedBook.lastSlot = value.lastSlot; savedBook.hall = value.hall; }
        else if (key === PRACTICE) savedBook.practice = value;
        else savedBook.slots[slots.indexOf(key)] = value;
      }
      return true;
    } catch (e) {
      UI.toast('No se pudo guardar la partida en este dispositivo.');
      return false;
    }
  }

  function currentSlot(book) {
    return isSlot(book.lastSlot) && book.slots[book.lastSlot]
      ? book.lastSlot : book.slots.findIndex(Boolean);
  }
  function detach() { App.run = null; App.duel = null; App.practice = null; App.slot = null; }
  const finished = run => run && (run.state === 'won' || run.state === 'lost');
  App.save = function () {
    if (!App.run && !App.practice) return true;
    const book = readBook(), run = App.run;
    if (finished(run) && run.savedSummary) return true;
    const saved = { dinosaurRoster26: true, contentVersion: MR.CONTENT_VERSION, run, duel: App.duel?.s || null, practice: App.practice };
    if (App.practice) {
      book.practice = saved;
      return writeBook(book, [PRACTICE]);
    }
    const slot = isSlot(App.slot) ? App.slot : book.slots.findIndex(x => !x);
    if (!isSlot(slot)) { UI.toast('Las tres ranuras están ocupadas.'); return false; }
    run.expeditionId ||= [Date.now(), run.seed, slot].join('-');
    const done = finished(run);
    if (done) {
      const summary = Run.summary(run);
      if (summary.won && !book.hall.some(entry => entry.id === summary.id)) book.hall.unshift(summary);
      book.slots[slot] = null;
      if (book.lastSlot === slot) book.lastSlot = null;
      if (!writeBook(book, [slots[slot], META])) return false;
      run.savedSummary = summary;
      App.slot = null;
      return true;
    }
    const affected = book.lastSlot === slot ? [slots[slot]] : [slots[slot], META];
    book.slots[slot] = saved;
    book.lastSlot = slot;
    if (!writeBook(book, affected)) return false;
    App.slot = slot;
    return true;
  };
  App.load = function (slot) {
    const book = readBook();
    const key = isSlot(slot) ? slot : currentSlot(book);
    const d = slot === 'practice' ? book.practice : isSlot(key) ? book.slots[key] : slot == null ? book.practice : null;
    return validSave(d) ? JSON.parse(JSON.stringify(d)) : null;
  };
  App.clear = function () {
    const book = readBook();
    const affected = [];
    if (App.practice) { book.practice = null; affected.push(PRACTICE); }
    else if (isSlot(App.slot)) {
      book.slots[App.slot] = null;
      affected.push(slots[App.slot]);
      if (book.lastSlot === App.slot) { book.lastSlot = null; affected.push(META); }
    } else { detach(); return true; }
    if (!writeBook(book, affected)) return false;
    detach();
    return true;
  };
  App.deleteSlot = function (slot) {
    const book = readBook();
    const affected = [];
    if (slot === 'practice') {
      if (!book.practice) return false;
      book.practice = null;
      affected.push(PRACTICE);
      if (!writeBook(book, affected)) return false;
      if (App.practice) detach();
      return true;
    }
    const i = +slot;
    if (!isSlot(i) || !book.slots[i]) return false;
    book.slots[i] = null;
    affected.push(slots[i]);
    if (book.lastSlot === i) {
      book.lastSlot = null;
      affected.push(META);
    }
    if (!writeBook(book, affected)) return false;
    if (App.slot === i) detach();
    return true;
  };

  function screen(html, scrollSelector) {
    const previous = scrollSelector && $(scrollSelector);
    const scrollTop = previous && previous.scrollTop;
    UI.stopDuel();
    const app = $('#app');
    app.innerHTML = html;
    if (previous) {
      $(scrollSelector).scrollTop = scrollTop;
    } else {
      window.scrollTo(0, 0);
      app.scrollTop = 0;
      if (app.firstElementChild && !UI.fast) app.firstElementChild.classList.add('scr-in');
      UI.expFx?.transitionScreen(app);
    }
    if (typeof App !== 'undefined' && App.run) UI.expFx?.syncRunBar(App.run);
  }
  const icon = UI.artIcon;
  const scene = (key, eyebrow, title) => UI.scene(key, `<div class="eyebrow">${eyebrow}</div><h1>${title}</h1>`);
  const hearts = r => '<span class="hearts">' + Array.from({ length: r.heartsMax }, (_, i) => `<i class="${i < r.hearts ? 'on' : ''}">${icon('heart', '♥')}</i>`).join('') + '</span>';
  const deckList = list => { const m = new Map(); for (const id of list) m.set(id, (m.get(id) || 0) + 1); return [...m].map(([id, n]) => `<li><b>${n}×</b> ${esc(CARDS[id].name)} <span>${CARDS[id].type === 'land' ? UI.pips(UI.landMana(CARDS[id])) : UI.costHTML(CARDS[id].cost)}</span></li>`).join(''); };

  /* ── inicio ── */
  let homePackFilter = 'c', starterColorFilter = 'all';
  const sortPacks = list => list.slice().sort((a, b) => {
    const na = /^c(\d+)$/i.exec(a.id), nb = /^c(\d+)$/i.exec(b.id);
    if (na && nb) return (+na[1]) - (+nb[1]);
    if (na) return -1; if (nb) return 1;
    return String(a.name).localeCompare(String(b.name));
  });
  UI.actions.homePacks = f => { homePackFilter = f || 'c'; sfx.play('tap'); UI.home(); };
  UI.actions.filterStarter = (f, practice) => { starterColorFilter = f || 'all'; sfx.play('tap'); pickStarter(!!+practice); };
  UI.home = function () {
    UI.audio?.setScene('menu');
    const book = readBook(), count = book.slots.filter(Boolean).length, ver = MR.VERSION || '0.2.35';
    const heroes = Object.values(STARTERS).filter(c => c.img).slice(0, 3);
    const cPacks = sortPacks(Object.values(MR.PACKS).filter(p => p && (p.personal || p.type === 'character')));
    const monoPacks = Object.values(MR.PACKS).filter(p => p && p.mono);
    const specialPacks = Object.values(MR.PACKS).filter(p => p && ['lands', 'staples', 'random'].includes(p.family));
    const packs = homePackFilter === 'mono' ? monoPacks : homePackFilter === 'special' ? specialPacks : homePackFilter === 'all' ? cPacks.concat(monoPacks, specialPacks) : cPacks;
    let i = 0; const st = () => `style="--i:${i++}"`;
    screen(`<main class="home">
      <div class="home-bg" aria-hidden="true">${UI.artImage('bg_home', 'home-art')}
        ${heroes.map((h, k) => `<img class="hero h${k}" src="${esc(h.img)}" alt="">`).join('')}
        ${Array.from({ length: 16 }, (_, k) => `<b class="ember" style="--x:${(k * 37) % 100}%;--d:${(k * 0.73) % 6}s;--t:${6 + (k % 5)}s;--s:${3 + (k % 3)}px"></b>`).join('')}</div>
      <div class="logo">${UI.artImage('emblem', 'title-emblem')}<h1>Mana Rogue</h1><p>Un mazo pequeño. Una ruta por conquistar.</p></div>
      <div class="homepips">${UI.pips('SMNFVC')}</div>
      <div class="menu">
        ${count ? `<button class="btn gold big shine" ${st()} data-a="savedRuns"><span class="bi">${icon('menu_continue', '🗺️')}</span>Continuar expedición<small>${count} de 3 ranuras ocupadas</small></button>` : ''}
        ${book.practice ? `<div class="slot-row"><button class="btn big" ${st()} data-a="resume:practice"><span class="bi">${icon('menu_practice', '⚔️')}</span>Continuar duelo libre</button><button type="button" class="btn danger slot-del-btn" data-a="confirmDeleteSlot:practice:0" aria-label="Borrar duelo libre guardado">🗑️</button></div>` : ''}
        <button class="btn ${count ? '' : 'gold shine'} big" ${st()} data-a="newRun"><span class="bi">${icon('menu_new', '✦')}</span>Nueva expedición<small>3 actos · rutas, reliquias y jefes</small></button>
        <button class="btn big" ${st()} data-a="hallOfFame"><span class="bi">${icon('act_attack', '♛')}</span>Salón de la fama<small>${book.hall.length} expediciones ganadas</small></button>
        <button class="btn big" ${st()} data-a="practice"><span class="bi">${icon('menu_practice', '⚔️')}</span>Duelo libre<small>Una partida rápida contra la IA</small></button>
        <button class="btn" ${st()} data-a="uiThemeMenu">Estilo de interfaz: ${esc(UI.themes ? UI.themes.label() : 'Bronce forjado')}</button>
        <button class="btn" ${st()} data-a="duelPerf">Fluidez y rendimiento</button>
        <div class="home-sec" ${st()}><span>Sobres · toca para explorar cartas</span></div>
        <div class="filter-pills" ${st()}>
          <button class="pill ${homePackFilter === 'c' ? 'on' : ''}" data-a="homePacks:c">Personajes (${cPacks.length})</button>
          <button class="pill ${homePackFilter === 'mono' ? 'on' : ''}" data-a="homePacks:mono">Monocolor (${monoPacks.length})</button>
          ${specialPacks.length ? `<button class="pill ${homePackFilter === 'special' ? 'on' : ''}" data-a="homePacks:special">Especiales (${specialPacks.length})</button>` : ''}
          <button class="pill ${homePackFilter === 'all' ? 'on' : ''}" data-a="homePacks:all">Todos</button>
        </div>
        <div class="packrow" ${st()}>${packs.map(p => `<button class="packtile" data-a="packInfo:${p.id}" aria-label="Sobre ${esc(p.name)} · ver contenido">${UI.packThumb(p)}<b>${esc(p.name)}</b></button>`).join('')}</div>
        <button class="btn" ${st()} data-a="howTo"><span class="bi sm">${icon('menu_howto', '📖')}</span>Cómo se juega</button>
      </div>
      <footer>Alfa ${esc(ver)} · sin conexión · proyecto personal sin ánimo de lucro</footer>
    </main>`);
  };
  UI.actions.resume = slot => {
    const choice = slot === 'practice' ? slot : (typeof slot === 'string' || typeof slot === 'number') && isSlot(+slot) ? +slot : undefined;
    const sv = App.load(choice); if (!sv) return UI.home();
    App.slot = sv.run ? (isSlot(choice) ? choice : currentSlot(readBook())) : null;
    const legacyDinos = !sv.dinosaurRoster26 && sv.run && !sv.run.dinosaurRoster26;
    App.run = sv.run ? Run.migrate(sv.run) : null; App.practice = sv.practice || null;
    if (sv.run && !App.run) { App.clear(); UI.toast('La partida guardada ya no es compatible con el contenido actual.'); return UI.home(); }
    try { App.duel = sv.duel && Run.duelOk(sv.duel) ? Duel.restore(sv.duel) : null; } catch (e) { App.duel = null; }
    if (App.duel) for (const p of App.duel.s.players) {
      if(legacyDinos&&p.name==='Pantlaza')p.name='Ghalta';
      const ch = Object.values(MR.CHARACTERS).find(c => c.name === p.name);
      if (ch && ch.img) p.img = ch.img;
    }
    if (App.practice && !App.duel) { App.clear(); return UI.home(); }
    UI.go();
  };
  let pendingProfileId = null, pendingRandomStarter = false;
  function slotScreen(create) {
    const { slots } = readBook();
    const cFlag = create ? 1 : 0;
    const head = create ? 'Nueva expedición' : 'Expediciones guardadas';
    screen(`<main class="expedition-page"><header class="bar"><button class="btn ghost" data-a="home">‹ Inicio</button><h2>${head}</h2><span></span></header>
      <div class="slot-list">${slots.map((d, i) => {
        const title = `Ranura ${i + 1}`;
        if (!d) return `<button class="btn slot-card" data-a="slotNew:${i}"><div><b>${title}</b><small>Libre · Iniciar expedición</small></div><span aria-hidden="true">＋</span></button>`;
        const run = d.run, hKey = !d.dinosaurRoster26 && !run.dinosaurRoster26 && run.starter === 'pantlaza' ? 'ghalta' : run.starter, hero = (MR.resolveStarter ? MR.resolveStarter(hKey, run.profileId) : null) || STARTERS[hKey];
        // v0.2.97: solo hay un tipo de expedición (la antigua Rush). Las clásicas guardadas antes se pueden terminar.
        return `<div class="slot-row"><button class="btn slot-card" data-a="resume:${i}"><div><b>${title} · ${esc(hero?.name || run.starter)}</b><small>Acto ${run.map.act + 1} · ${run.stats.wins} victorias · ${run.hearts} alientos</small></div><span aria-hidden="true">›</span></button><button type="button" class="btn danger slot-del-btn" data-a="confirmDeleteSlot:${i}:${cFlag}" aria-label="Borrar partida ranura ${i + 1}">🗑️ Borrar</button></div>`;
      }).join('')}</div>${create && slots.every(Boolean) ? '<p class="lead">Las tres ranuras están ocupadas. Puedes continuar cualquiera de ellas o borrar una ranura.</p>' : ''}</main>`);
  }
  // v0.2.97: la expedición clásica ya no se puede empezar; «Nueva expedición» es la antigua Rush.
  UI.actions.newRun = () => slotScreen(true);
  UI.actions.newRunRush = UI.actions.newRun;   // alias para enlaces o pruebas antiguas
  UI.actions.savedRuns = () => slotScreen(false);
  UI.actions.confirmDeleteSlot = (slot, createFlag) => {
    const label = slot === 'practice' ? 'el duelo libre guardado' : `la partida de la Ranura ${(+slot) + 1}`;
    UI.modal(`<div class="eyebrow">Gestión de guardados</div><h2>¿Borrar partida guardada?</h2>
      <p>Se eliminará permanentemente <b>${esc(label)}</b>. Esta acción no se puede deshacer.</p>
      <div class="menu">
        <button class="btn" data-a="closeModal">Cancelar</button>
        <button class="btn danger" data-a="deleteSlot:${esc(slot)}:${+createFlag ? 1 : 0}">Eliminar partida</button>
      </div>`);
  };
  UI.actions.deleteSlot = (slot, createFlag) => {
    const target = slot === 'practice' ? 'practice' : +slot;
    if (App.deleteSlot(target)) {
      UI.closeModal();
      sfx.play('tap');
      UI.toast('Partida guardada eliminada.');
      if ($('.expedition-page')) slotScreen(!!+createFlag);
      else UI.home();
    }
  };
  UI.actions.slotNew = slot => {
    const i = +slot;
    if (!isSlot(i) || readBook().slots[i]) return slotScreen(true);
    App.slot = i;
    pickStarter(false);
  };
  UI.actions.practice = () => { App.slot = null; pickStarter(true); };
  function saveExit() {
    if (!App.save()) return;
    UI.closeModal();
    detach();
    UI.home();
  }
  UI.actions.saveExit = saveExit;
  UI.actions.home = saveExit;

  function pickStarter(practice) {
    const pFlag = practice ? 1 : 0;
    const allEntries = Object.entries(STARTERS);
    const filtered = allEntries.filter(([, s]) => {
      const el = (s.el || '').toUpperCase();
      if (starterColorFilter === 'all') return true;
      if (starterColorFilter === 'multi') return el.length > 1;
      return el.includes(starterColorFilter);
    });
    const pills = [
      ['all', `Todos (${allEntries.length})`],
      ['S', '🤍 Blanco'], ['M', '💧 Azul'], ['N', '💀 Negro'], ['F', '🔥 Rojo'], ['V', '🌳 Verde'], ['multi', '✨ Multi']
    ];
    screen(`<main class="pickpath"><header class="bar sticky-bar"><button class="btn ghost" data-a="home">‹ Volver</button><h2>${practice ? 'Duelo libre' : 'Elige tu senda'}</h2><span class="bar-count">${filtered.length}</span></header>
      <p class="lead">${practice ? 'Elige un mazo inicial para un duelo suelto.' : 'Recibes una carta mítica al azar de tu sobre C, 2 sobres de tu personaje y 1 sobre monocolor. Arma tu mazo de 20 cartas.'}${!practice ? ' Las tierras básicas van en un mazo aparte (10 al inicio, hasta 15 al llegar a 30 cartas).' : ''}</p>
      <div class="filter-pills sticky-pills">${pills.map(([key, label]) => `<button class="pill ${starterColorFilter === key ? 'on' : ''}" data-a="filterStarter:${key}:${pFlag}">${label}</button>`).join('')}</div>
      <div class="paths">${filtered.map(([k, s]) => { const profs = MR.getCharProfiles ? MR.getCharProfiles(k) : []; return `<button class="path ${UI.elClass({ el: s.el })}" data-a="starter:${k}:${pFlag}">
        ${UI.artHTML({ id: k, el: s.el, g: s.g, img: s.img }, 'p-art')}
        <div class="p-body"><div class="eyebrow">${esc(s.sub)} ${UI.pips(s.el)}${profs.length > 1 ? ` <span class="path-badge">${profs.length} perfiles</span>` : ''}</div><h3>${esc(s.name)} <small>${esc(s.path)}</small></h3><p>${esc(s.pitch)}</p>
        ${RELICS[s.relic] ? `<div class="p-relic"><span>${UI.relicIcon(RELICS[s.relic])}</span><div><b>${esc(RELICS[s.relic].name)}</b><br>${esc(RELICS[s.relic].tx)}</div></div>` : ''}</div></button>`; }).join('')}</div></main>`);
  }
  function renderStarterModal(k, practice) {
    const profs = MR.getCharProfiles ? MR.getCharProfiles(k) : [];
    if (profs.length) {
      if (!profs.some(p => p.id === pendingProfileId)) pendingProfileId = profs[0].id;
    } else {
      pendingProfileId = null;
    }
    const s = (MR.resolveStarter ? MR.resolveStarter(k, pendingProfileId) : null) || STARTERS[k];
    const pk = PACKS[s.pack];
    const sigCard = s.signatureCardId && CARDS[s.signatureCardId] ? CARDS[s.signatureCardId] : null;
    const useGuaranteed = !pendingRandomStarter && !!sigCard && profs.length > 0;
    const profPickerHtml = profs.length > 1 ? `<h4>Elige personaje / perfil</h4><div class="profile-picker">${profs.map(p => {
      const on = p.id === pendingProfileId;
      return `<button type="button" class="profile-chip${on ? ' on' : ''}" data-a="starterProfile:${k}:${practice}:${p.id}" aria-pressed="${on}">
        <span class="profile-thumb">${UI.face({ id: p.id, el: s.el, g: s.g, img: p.img, name: p.name })}</span>
        <span class="profile-name">${esc(p.name)}</span>
      </button>`;
    }).join('')}</div>` : '';
    const passiveHtml = s.passiveName ? `<div class="p-relic"><span>✦</span><div><b>Pasiva · ${esc(s.passiveName)}</b><br>${esc(s.passiveText || '')}</div></div>` : '';
    const randomToggleHtml = (!+practice && profs.length > 0) ? `<button type="button" class="starter-random-toggle${pendingRandomStarter ? ' on' : ''}" data-a="toggleRandomStarter:${k}:${practice}" aria-pressed="${pendingRandomStarter}">
      <span class="srt-check">${pendingRandomStarter ? '☑' : '☐'}</span>
      <span class="srt-copy"><b>Sobre inicial al azar</b><small>${pendingRandomStarter ? 'Mantienes este personaje y recibes una mítica aleatoria del sobre.' : `Desactivado: garantiza <b>${esc(sigCard ? sigCard.name : s.name)}</b> en el primer sobre.`}</small></span>
    </button>` : '';
    const packDesc = useGuaranteed
      ? `Garantiza <b>${esc(sigCard.name)}</b> en el primer sobre de 1 carta, abres 2 sobres ${esc(pk.name)} y 1 sobre monocolor de tu color. Después armas tu mazo.`
      : `Recibes una carta ${pk.slots ? 'mítica' : 'destacada'} al azar de este sobre, abres 2 sobres ${esc(pk.name)} y 1 sobre monocolor de tu color. Después armas tu mazo: solo la carta destacada viene seleccionada.`;
    const landDesc = +practice ? 'Las tierras básicas van en un mazo aparte.' : 'Las tierras básicas van en un mazo aparte (10 al inicio, hasta 15 al llegar a 30 cartas).';
    UI.modal(`<div class="avatar big ${UI.elClass(s)}">${UI.face(s)}</div><div class="eyebrow">${esc(s.profileTitle || s.sub)}</div><h2>${esc(s.name)} · ${esc(s.path)}</h2><p>${esc(s.pitch)}</p>
      ${profPickerHtml}
      ${passiveHtml}
      ${RELICS[s.relic] ? `<div class="p-relic"><span>${UI.relicIcon(RELICS[s.relic])}</span><div><b>${esc(RELICS[s.relic].name)}</b><br>${esc(RELICS[s.relic].tx)}</div></div>` : ''}
      ${+practice ? (() => { const ids = expand(s.deck || s.tiers[0]), lands = Run.practiceLands(s, ids, k); return `<h4>Mazo del duelo libre · ${ids.length} cartas${lands ? ` + ${lands.length} tierras aparte` : ''}</h4><p class="mute">Formato Rush: cada turno puedes jugar la tierra superior de tu mazo de tierras.</p><ul class="decklist">${deckList(ids)}</ul>`; })() : `<h4>Inicio de la expedición</h4>${randomToggleHtml}<div class="p-relic" data-a="packInfo:${s.pack}"><span class="starter-pack-icon">${UI.face(pk)}</span><div><b>${esc(pk.name)}</b><br>${packDesc} ${landDesc} Toca para ver el sobre.</div></div>`}
      <button class="btn gold big" data-a="begin:${k}:${practice}">${+practice ? 'Jugar duelo' : 'Comenzar expedición'}</button>`);
  }
  UI.actions.starter = (k, practice) => {
    const profs = MR.getCharProfiles ? MR.getCharProfiles(k) : [];
    pendingProfileId = profs.length ? profs[0].id : null;
    pendingRandomStarter = false;
    renderStarterModal(k, practice);
  };
  UI.actions.starterProfile = (k, practice, profId) => {
    pendingProfileId = profId;
    renderStarterModal(k, practice);
  };
  UI.actions.toggleRandomStarter = (k, practice) => {
    pendingRandomStarter = !pendingRandomStarter;
    renderStarterModal(k, practice);
  };
  UI.actions.begin = (k, practice) => {
    UI.closeModal(); const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    const chosenProfile = pendingProfileId, randomStart = pendingRandomStarter;
    pendingProfileId = null; pendingRandomStarter = false;
    if (+practice) {
      const s = (MR.resolveStarter ? MR.resolveStarter(k, chosenProfile) : null) || STARTERS[k], foes = Object.keys(MR.FOES).filter(id => id !== k), fk = foes[seed % foes.length], f = MR.FOES[fk];
      App.run = null; App.practice = { starter: k, profileId: s.profileId || null, foe: fk };
      // v0.2.62: las listas de personajes son solo hechizos; el Duelo libre usa su mazo de tierras aparte (formato Rush).
      const myDeck = expand(s.deck || s.tiers[0]), foeDeck = expand(f.t[0]);
      App.duel = new Duel({ seed, first: 0, rush: true, players: [{ name: s.name, glyph: s.g, img: s.img, deck: myDeck, landDeck: Run.practiceLands(s, myDeck, k), life: 20, hand: 5, relics: RELICS[s.relic] ? [s.relic] : [], commander: s.characterCardId || null }, { name: f.name, glyph: f.g, img: f.img, deck: foeDeck, landDeck: Run.practiceLands(f, foeDeck, fk), life: f.tierLife[0], hand: 5, relics: [], ai: true }] });
    } else {
      const { slots } = readBook();
      if (!isSlot(App.slot) || slots[App.slot]) return slotScreen(true);
      App.practice = null; App.duel = null; App.run = Run.create(k, seed, { rush: true, profileId: chosenProfile, randomStarterPack: randomStart });
    }
    App.save(); UI.go();
  };

  /* ── enrutador ── */
  UI.go = function () {
    const run = App.run;
    if (App.practice) {
      return UI.startDuel(App.duel, { title: 'Duelo libre', onSave: App.save, onExit: saveExit, onEnd: () => { if (App.clear()) UI.home(); } });
    }
    if (!run) return UI.home();
    // Tras una victoria: primero la ruleta con cartas del rival, luego los sobres ya adjudicados.
    if (run.state === 'reward' && run.offer && run.offer.spin && !run.offer.spin.seen) return rouletteScreen();
    // Sobres ya adjudicados que aún no se han mostrado: primero la apertura, luego se sigue donde se estaba.
    if (run.reveal && run.reveal.length) return UI.openPacks(run.reveal, () => {
      const twins = Array.isArray(run.lastTwins) && run.lastTwins.length ? run.lastTwins.slice() : [];
      run.reveal = []; run.lastTwins = []; App.save(); UI.go();
      if (twins.length && UI.showDuplicateAnim) {
        UI.showDuplicateAnim(twins, {
          title: '¡Salieron gemelas!',
          subtitle: twins.length === 1 && CARDS[twins[0]] ? `Copia adicional de ${CARDS[twins[0]].name} añadida a tu colección.` : `${twins.length} cartas del sobre se duplicaron en tu colección.`
        });
      }
    });
    // Inicio de partida: tras abrir los sobres iniciales se arma el mazo a mano (solo la mítica viene seleccionada).
    if (run.firstDeck) { run.firstDeck = false; App.save(); return UI.deckBuilder(run, () => { App.save(); UI.go(); }); }
    if (run.pendingRelicPick) return relicPickScreen();
    switch (run.state) {
      case 'map': return mapScreen();
      case 'duel': {
        const n = Run.node(run, run.node), foe = Run.foeInfo(run, n);
        if (!App.duel) {
          App.duel = new Duel(Run.duelConfig(run, n));
          if (run.kingImprints && App.duel.s && App.duel.s.players && App.duel.s.players[0]) {
            App.duel.s.players[0].kingImprints = Object.values(run.kingImprints);
          }
        }
        if (!App.duel.s.runRecords) {
          App.duel.s.runRecords = {};
          App.duel.observeRunBoard();
          App.save();
        }
        return UI.startDuel(App.duel, { title: `${foe.title} · ${foe.name}`, quoteReward: (won, turns, tally, life, rec) => Run.quoteReward(run, n, won, turns, tally, life, rec), onSave: App.save, onExit: saveExit, onEnd: (won, turns, g) => { App.duel = null; const evRes = Run.duelEnded(run, won, turns, g ? g.s.tally[0] : null, g ? g.P(0).life : null, g?.s.runRecords); App.save(); UI.go(); if (evRes && evRes.eventChallengeFailed) UI.toast('Desafío perdido. Tu expedición continúa sin pérdida de alientos.'); else if (!won && run.state === 'map') UI.toast(`Pierdes un aliento (te quedan ${run.hearts}). Conservas ${run.lastPay.total} monedas de tus puntos.`); } });
      }
      case 'reward': return rewardScreen();
      case 'shop': return shopScreen();
      case 'rest': return restScreen();
      case 'event': return eventScreen();
      case 'treasure': return treasureScreen();
      default: return endScreen();
    }
  };

  /* ── mapa de rutas ── */
  const ICON = { duel: '⚔️', elite: '💀', boss: '👑', shop: '💰', merchant: '⚖️', rest: '⛺', treasure: '💎', event: '❓', forge: '⚒️', lands: '🗺️', sanctuary: '✨', arena: '🏟️' };
  const NAME = { duel: 'Duelo', elite: 'Élite', boss: 'Jefe', shop: 'Tienda', merchant: 'Buhonero', rest: 'Campamento', treasure: 'Tesoro', event: 'Evento', forge: 'Forja', lands: 'Tierras', sanctuary: 'Santuario', arena: 'Arena' };
  function runBar(run) {
    const ok = Run.deckValid(run), fresh = run.col.some(e => e.k > run.seen);
    const shopLvl = Run.shopLevel ? Run.shopLevel(run) : 1;
    const panelArt = UI.art && UI.art('ui.shop_panel');
    const shopPanelBtn = `<button class="btn small shop-lvl-hud-btn" data-a="shopLevelInfo:current" aria-label="Nivel de tienda">${panelArt ? `<img class="shop-hud-ic" src="${esc(panelArt)}" alt="">` : icon('shop', '🏬')} <b>Nv.${shopLvl}</b></button>`;
    return `<header class="runbar">${run.state === 'map' ? UI.artImage('banner_act' + (run.map.act + 1), 'runbar-art') : ''}<div class="rb-top"><button class="iconbtn" data-a="runMenu" aria-label="Menú">☰</button><div class="rb-act">${esc(ACTS[run.map.act].name)}</div>${hearts(run)}<span class="gold">${icon('coin', '🪙')} ${run.gold}</span></div>
      <div class="rb-bot"><button class="btn small run-relic-button" data-a="runRelics">${icon('relics')} Reliquias <b>${run.relics.filter(id => RELICS[id]).length}</b></button>${shopPanelBtn}${run.state === 'map' ? `<button class="btn gold deckbtn shopbtn" data-a="openShop">${icon('shop', '🛒')} Tienda${run.shop && run.shop.focus ? ' ' + UI.focusIcon(run.shop.focus) : ''}</button>` : ''}<button class="btn ${ok ? '' : 'red'} deckbtn" data-a="openDeck">${icon('deck', '🂠')} Mazo ${Run.deckCount(run)}/${run.deckSize}${fresh ? '<i class="dot"></i>' : ''}</button></div></header>`;
  }
  function mapScreen() {
    const run = App.run, nodes = run.map.nodes, avail = Run.available(run);
    UI.audio?.setScene('map_act' + ((run.map.act || 0) + 1));
    const totalRows = run.map.rows || (run.map.mapVersion === 2 ? 8 : 6);
    const pos = n => {
      const h = UI.hash(n.id);
      if (totalRows >= 8) {
        const x = n.type === 'boss' ? 50 : n.cols === 2 ? 30 + n.col * 40 + (h % 7) - 3 : 18 + n.col * 32 + (h % 9) - 4;
        const y = 93 - n.row * 12.2 + ((h >> 5) % 3) - 1;
        return { x, y };
      }
      return { x: n.type === 'boss' ? 50 : 18 + n.col * 32 + (h % 9) - 4, y: 92 - n.row * 16.5 + ((h >> 5) % 5) - 2 };
    };
    let edges = '';
    for (const n of nodes) for (const id of n.next) {
      const a = pos(n), b = pos(Run.node(run, id));
      const walked = run.path.includes(n.id) && run.path.includes(id), open = run.pos === n.id && avail.includes(id);
      edges += `<path data-from="${n.id}" data-to="${id}" class="${walked ? 'walked' : open ? 'open' : ''}" d="M${a.x} ${a.y} C${a.x} ${(a.y + b.y) / 2}, ${b.x} ${(a.y + b.y) / 2}, ${b.x} ${b.y}"/>`;
    }
    const dots = nodes.map(n => {
      const p = pos(n), done = run.path.includes(n.id), can = avail.includes(n.id), here = run.pos === n.id;
      const g = n.type === 'merchant'
        ? '<img src="art/mtrogue/node_merchant.webp" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">'
        : (n.type === 'event' && n.eventKind === 'shadow_dealer')
          ? '<img src="art/mtrogue/event_shadow.webp" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">'
          : icon('node_' + n.type, ICON[n.type]);
      const pin = here && UI.art && UI.art('map.player') ? `<img class="map-pin" src="${UI.art('map.player')}" alt="">` :
        done && UI.art && UI.art('map.visited') ? `<img class="map-flag" src="${UI.art('map.visited')}" alt="">` :
        (!done && !can && !here && UI.art && UI.art('map.fog')) ? `<img class="map-fog" src="${UI.art('map.fog')}" alt="">` : '';
      return `<button class="node t-${n.type} ${done ? 'done' : ''} ${can ? 'can' : ''} ${here ? 'here' : ''}" style="left:${p.x}%;top:${p.y}%" data-a="node:${n.id}" aria-label="${NAME[n.type]}"><span>${g}</span>${pin}<small>${n.routes && !done ? `${n.routes.length} desafíos` : NAME[n.type]}</small></button>`;
    }).join('');
    screen(`<main class="mapscreen act${run.map.act}">${runBar(run)}
      <div class="mapwrap"><div class="map">${UI.artImage('bg_map_act' + (run.map.act + 1), 'map-art')}<svg viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${dots}</div></div>
      <div class="maphint">${Run.deckValid(run) ? `Elige tu próximo destino · ${icon('shop', '🛒')} la tienda está siempre abierta` : `Tu mazo necesita exactamente ${run.deckSize} cartas — ábrelo para completarlo`}</div></main>`);
    const w = $('.mapwrap'), can = $('.node.can'); if (w && can) w.scrollTop = Math.max(0, can.offsetTop - w.clientHeight * 0.6);
  }
  UI.actions.node = id => {
    const run = App.run, n = Run.node(run, id);
    if (!Run.available(run).includes(id)) return UI.toast(run.path.includes(id) ? 'Ya pasaste por aquí.' : 'Todavía no puedes llegar ahí.');
    if (['shop', 'merchant', 'rest', 'treasure', 'event', 'forge', 'lands', 'sanctuary'].includes(n.type)) { sfx.play('tap'); const goNode = () => { Run.enter(run, id); App.save(); UI.go(); }; if (UI.expFx?.travelMap) { UI.expFx.travelMap(run, id, goNode); return; } return goNode(); }
    if (n.routes && n.routes.length > 1) return challengePicker(n);
    showFoe(n);
  };
  /* Selector de desafíos: rivales ocultos por defecto (paga oro para explorar o usa Orbe del Oráculo). */
  function challengePicker(n) {
    const run = App.run;
    const scouted = Run.isScouted ? Run.isScouted(run, n.id) : true;
    const scCost = Run.scoutCost ? Run.scoutCost(run, n) : 8;
    const scoutBanner = scouted
      ? (Run.hasRunRelic && Run.hasRunRelic(run, 'freeScout') ? '<p class="mute">🔮 Orbe del Oráculo activo: todos los rivales y sus mazos están revelados.</p>' : '<p class="mute">Rivales revelados. Toca uno para ver su mazo completo y estrategia.</p>')
      : `<div style="margin:8px 0 12px"><p class="mute">Los rivales de esta ruta permanecen en las sombras. Paga para descubrir quiénes son y qué mazo juegan, o entra a ciegas.</p>
         <button class="btn gold" data-a="scoutNode:${n.id}:list" ${run.gold < scCost ? 'disabled' : ''}>🔍 Revelar rivales y mazos · ${icon('coin', '🪙')} ${scCost}</button></div>`;
    UI.modal(`${UI.scene('challenges', `<div class="eyebrow">${n.type === 'elite' ? 'Élite' : 'Duelo'} · elige tu desafío</div><h2>${n.routes.length} rivales en esta ruta</h2>`)}${scoutBanner}
      <div class="challenges">${n.routes.map((r, k) => {
        const f = MR.FOES[r.foe], fo = MR.FOCUS[r.focus], life = f.tierLife[n.enemyTier == null ? Run.enemyTier(run) : n.enemyTier];
        if (!scouted) {
          return `<button class="challenge ${n.pick === k ? 'on' : ''}" data-a="route:${n.id}:${k}" style="animation-delay:${k * 60}ms"><div class="avatar" style="background:#111;color:#d6b97b;display:flex;align-items:center;justify-content:center;font-size:1.4rem">❓</div><div class="ch-body"><b>Rival oculto #${k + 1}</b><span>Identidad y mazo desconocidos</span></div>${fo ? `<div class="ch-shop" title="${esc(fo.tx)}"><i>${UI.focusIcon(r.focus)}</i><small>Tienda<br>${esc(fo.name)}</small></div>` : ''}</button>`;
        }
        return `<button class="challenge ${UI.elClass(f)} ${n.pick === k ? 'on' : ''}" data-a="route:${n.id}:${k}" style="animation-delay:${k * 60}ms"><div class="avatar">${UI.face(f)}</div><div class="ch-body"><b>${esc(f.name)}</b><span><span class="challenge-life">${icon('heart', '♥')} ${life}</span> · ${UI.pips(f.el)}</span></div>${fo ? `<div class="ch-shop" title="${esc(fo.tx)}"><i>${UI.focusIcon(r.focus)}</i><small>Tienda<br>${esc(fo.name)}</small></div>` : ''}</button>`;
      }).join('')}</div>`);
  }
  UI.actions.scoutNode = (id, mode) => {
    const run = App.run;
    const res = Run.scoutNode ? Run.scoutNode(run, id) : { ok: true };
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.reason || 'Oro insuficiente.'); }
    sfx.play('coin'); App.save();
    const n = Run.node(run, id);
    if (mode === 'list' && n.routes && n.routes.length > 1) return challengePicker(n);
    showFoe(n, !!(n.routes && n.routes.length > 1));
  };
  UI.actions.route = (id, k) => { const run = App.run; if (!Run.pickRoute(run, id, +k)) return; sfx.play('tap'); App.save(); showFoe(Run.node(run, id), true); };
  function showFoe(n, picked) {
    UI.audio?.setScene(n.type === 'boss' ? 'boss' : n.type === 'elite' ? 'elite' : 'duel');
    const run = App.run, id = n.id;
    const foe = Run.foeInfo(run, n), ok = Run.deckValid(run), fo = n.focus && MR.FOCUS[n.focus];
    const scouted = Run.isScouted ? Run.isScouted(run, id) : true;
    const scCost = Run.scoutCost ? Run.scoutCost(run, n) : 5;
    const foeTitle = scouted
      ? `<div class="avatar big ${UI.elClass(foe)}">${UI.face(foe)}</div><div class="eyebrow">${esc(foe.title)}</div><h2>${esc(foe.name)}</h2>`
      : `<div class="avatar big" style="background:#111;color:#d6b97b;display:flex;align-items:center;justify-content:center;font-size:2.4rem">❓</div><div class="eyebrow">${n.type === 'boss' ? 'Jefe oculto' : n.type === 'elite' ? 'Élite oculto' : 'Rival oculto'}</div><h2>Desconocido</h2>`;
    const charMeta = MR.CHARACTERS && MR.CHARACTERS[foe.id];
    const stratHtml = scouted
      ? `${charMeta && charMeta.pitch ? `<p class="mute" style="margin:4px 0 8px"><b>Estrategia:</b> ${esc(charMeta.pitch)}</p>` : ''}
         <details style="margin:8px 0;text-align:left"><summary class="btn small" style="display:inline-block;cursor:pointer">📜 Inspeccionar mazo completo (${foe.deck.length} cartas)</summary>
           <ul class="decklist" style="margin-top:8px;max-height:220px;overflow:auto">${deckList(foe.deck)}</ul></details>`
      : `<div style="margin:10px 0"><p class="mute">Su identidad, estrategia y mazo están ocultos.</p>
         <button class="btn gold" data-a="scoutNode:${id}:foe" ${run.gold < scCost ? 'disabled' : ''}>🔍 Pagar ${icon('coin', '🪙')} ${scCost} para revelar mazo e identidad</button></div>`;
    UI.modal(`${picked ? `<button class="btn ghost small back" data-a="node:${id}">‹ Otros desafíos</button>` : ''}<div class="foe">${n.type === 'boss' || n.type === 'elite' ? UI.scene(n.type, foeTitle) : foeTitle}
      ${scouted ? `<p class="foe-stats"><span>${icon('heart', '♥')} ${foe.life} vidas</span><span>${icon('deck', '🂠')} ${foe.deck.length} cartas</span><span>${UI.pips(foe.el)}</span></p>` : ''}
      ${stratHtml}
      ${scouted ? foe.relics.filter(r => RELICS[r]).map(r => `<div class="p-relic"><span>${UI.relicIcon(RELICS[r])}</span><div><b>${esc(RELICS[r].name)}</b><br>${esc(RELICS[r].tx.replace(/Tus /g, 'Sus ').replace(/Empiezas/g, 'Empieza').replace(/haces/g, 'hace'))}</div></div>`).join('') : ''}
      <p class="mute">${n.type === 'boss' ? 'Recompensa: oro, carta rara, reliquia y +2 al tamaño de tu mazo.' : n.type === 'elite' ? 'Recompensa: oro, carta poco común o rara, reliquia y +1 al tamaño de tu mazo.' : 'Recompensa: oro, una carta a elegir y +1 al tamaño de tu mazo.'}</p>
      ${fo ? `<div class="p-relic bonus"><span>${UI.focusIcon(n.focus)}</span><div><b>Premio de la ruta: tienda de ${esc(fo.name)}</b><br>${esc(fo.tx)} Además: ruleta con cartas de este rival y un sobre genérico.</div></div>` : ''}
      ${ok ? `<button class="btn red big" data-a="fight:${id}">${icon('act_attack', '⚔️')} Al duelo</button>` : `<p class="warn">Tu mazo tiene ${Run.deckCount(run)} cartas y necesita ${run.deckSize}.</p><button class="btn gold big" data-a="openDeck">Editar mazo</button>`}</div>`);
  }
  UI.actions.openShop = () => {
    if (Run.openShop(App.run)) {
      sfx.play('coin');
      App.save();
      if (App.run.shop && App.run.shop.interestEarned > 0) {
        UI.toast(`💰 Interés compuesto: +${App.run.shop.interestEarned} 🪙`);
      }
      UI.go();
    }
  };
  let fighting = false;
  UI.actions.fight = id => {
    if (fighting) return;
    UI.closeModal();
    const run = App.run, n = Run.node(run, id);
    const start = () => { fighting = false; if (Run.enter(App.run, id)) { App.save(); UI.go(); } };
    if (!n || !UI.expFx) return start();
    fighting = true;
    const foe = Run.foeInfo(run, n);   // antes de Run.enter: solo lectura
    UI.expFx.travelMap(run, id, () => UI.expFx.showVs(run, n, foe, start));
  };
  UI.actions.openDeck = () => { UI.closeModal(); UI.deckBuilder(App.run, () => { App.save(); UI.go(); }); };
  UI.actions.runRelics = () => { if (App.run) UI.showRelics([{title:'Tus reliquias',ids:App.run.relics}]); };
  UI.actions.runMenu = () => {
    const st = (MR.activeStarter ? MR.activeStarter(App.run) : null) || STARTERS[App.run.starter], myPk = st && PACKS[st.pack];
    UI.modal(`<div class="eyebrow">Expedición</div><h2>${esc(st.name)}</h2><p class="mute">Victorias ${App.run.stats.wins} · derrotas ${App.run.stats.losses} · el progreso se guarda solo.</p><div class="menu"><button class="btn gold" data-a="closeModal">Seguir</button>${myPk ? `<button class="btn" data-a="packInfo:${myPk.id}">Sobre ${esc(myPk.name)} · ver cartas</button>` : ''}
        <button class="btn" data-a="howTo">Cómo se juega</button><button class="btn" data-a="toggleSound2">Sonido: ${sfx.on ? 'activado' : 'silenciado'}</button><button class="btn btn-exit" data-a="saveExit"><span>Guardar y salir</span></button><button class="btn danger" data-a="abandon">Abandonar expedición</button></div>`);
  };
  UI.actions.toggleSound2 = () => { sfx.on = !sfx.on; try { localStorage.setItem('mana-rogue-sound', sfx.on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } UI.actions.runMenu(); };
  UI.actions.abandon = () => UI.modal('<h2>¿Abandonar la expedición?</h2><p>Se liberará esta ranura.</p><div class="menu"><button class="btn" data-a="runMenu">Volver</button><button class="btn danger" data-a="confirmAbandon">Abandonar</button></div>');
  UI.actions.confirmAbandon = () => { if (App.clear()) { UI.closeModal(); UI.home(); } };

  function tabStrip(options, selected, action, label) {
    return `<nav class="flow-tabs" aria-label="${label}">${options.map(([key, name, mark]) =>
      `<button class="btn" aria-pressed="${key === selected}" data-a="${action}:${key}">${name}${mark ? ` <span>${mark}</span>` : ''}</button>`).join('')}</nav>`;
  }
  function flowHeading(art, title, extra) {
    return `<div class="flow-heading">${UI.artImage(art, 'flow-art')}<h1>${title}</h1>${extra}</div>`;
  }
  const flowFoot = controls => `<footer class="flow-footer">${controls}</footer>`;
  const scrollPanelTop = () => { const panel = $('.compact-flow .pad'); if (panel) panel.scrollTop = 0; };

  /* ── recompensas ── */
  let pick = { card: null, relic: null }, rewardOffer = null, rewardTab = 'card';
  const rewardOptions = o => [
    ...(o.cards?.length ? [['card', 'Carta', o.tookCard ? '✓' : '']] : []),
    ...(o.relics?.length ? [['relic', 'Reliquia', o.tookRelic ? '✓' : '']] : []),
    ...(o.pack ? [['pack', 'Sobre', o.tookPack ? '✓' : '']] : [])
  ];
  function stepReward(o) {
    const next = rewardOptions(o).find(([, , taken]) => !taken);
    if (next) { rewardTab = next[0]; scrollPanelTop(); }
  }
  function rewardScreen() {
    const run = App.run, o = run.offer, options = rewardOptions(o);
    if (rewardOffer !== o) {
      rewardOffer = o;
      pick = { card: null, relic: null };
      rewardTab = (options.find(([, , taken]) => !taken) || options[0])?.[0];
    }
    const pending = options.some(([, , taken]) => !taken), focus = o.focus && MR.FOCUS[o.focus];
    let content = '', claim = '';
    if (rewardTab === 'card') {
      const selected = o.tookCard ? o.takenCard : pick.card;
      content = `<h2>Elige una carta</h2><div class="cardrow flow-row">${o.cards.map(id => UI.cardHTML(id, {
        cls: selected === id ? 'in' : '', attrs: o.tookCard ? '' : ` data-a="rwCard:${id}"`
      })).join('')}</div>${o.tookCard ? '' : '<p class="mute">Mantén pulsada una carta para verla en grande.</p>'}`;
      claim = `<button class="btn gold" data-a="rwTakeCard" ${o.tookCard || !selected ? 'disabled' : ''}>${o.tookCard ? 'Carta obtenida ✓' : 'Tomar carta'}</button>`;
    } else if (rewardTab === 'relic') {
      const selected = o.tookRelic ? o.takenRelic : pick.relic;
      content = `<h2>Elige una reliquia</h2><div class="relicrow flow-row">${o.relics.map(id =>
        relicCard(id, selected === id, `${o.tookRelic ? 'relicInfo' : 'rwRelic'}:${id}`, true)
      ).join('')}</div>${selected ? `<p class="flow-description">${esc(RELICS[selected].tx)}</p>` : ''}`;
      claim = `<button class="btn gold" data-a="rwTakeRelic" ${o.tookRelic || !selected ? 'disabled' : ''}>${o.tookRelic ? 'Reliquia obtenida ✓' : 'Tomar reliquia'}</button>`;
    } else if (rewardTab === 'pack') {
      content = `<h2>Sobre de botín</h2><div class="packrow flow-row">${UI.packHTML(o.pack, { attrs: o.tookPack ? '' : ' data-a="rwPack"' })}</div>`;
      claim = `<button class="btn gold" data-a="rwPack" ${o.tookPack ? 'disabled' : ''}>${o.tookPack ? 'Sobre abierto ✓' : 'Abrir sobre'}</button>`;
    }
    const next = pending ? 'Omitir lo pendiente' : focus ? 'Ir a la tienda' : 'Continuar';
    const summary = o.study ? '' : `<div class="flow-summary"><span class="gold">${icon('coin', '🪙')} +${o.gold}</span><span>Mazo · ${run.deckSize} cartas</span><button class="btn ghost small" data-a="rewardDetails">Desglose</button></div>`;
    screen(`<main class="reward duel-reward compact-flow">${runBar(run)}
      ${flowHeading(o.study ? 'rest' : 'loot', o.study ? 'Estudias el camino' : 'Botín del duelo', summary)}
      ${options.length > 1 ? tabStrip(options, rewardTab, 'rewardTab', 'Recompensas') : ''}
      <div class="pad flow-panel">${content}</div>
      ${flowFoot((pending ? claim : '') + `<button class="btn ${pending ? 'ghost' : 'gold'}" data-a="rwDone">${next}</button>`)}
    </main>`, '.duel-reward .pad');
    UI.expFx?.animateRewards($('.duel-reward .flow-panel'), o);
  }
  const relicCard = (id, on, a, compact) => { const r = RELICS[id]; return `<button class="reliccard ${on ? 'in' : ''} ${r.rarity ? 'rar-' + r.rarity.replace(' ', '-') : ''}" data-a="${a}"><span class="g">${UI.relicIcon(r)}</span><b>${esc(r.name)}</b>${r.rarity ? `<small class="rar">${esc(r.rarity)}</small>` : ''}${compact ? '' : `<p>${esc(r.tx)}</p>`}</button>`; };
  UI.actions.rewardTab = tab => {
    if (!rewardOptions(App.run.offer).some(([key]) => key === tab)) return;
    rewardTab = tab;
    scrollPanelTop();
    rewardScreen();
  };
  UI.actions.rewardDetails = () => {
    const o = App.run.offer, focus = o.focus && MR.FOCUS[o.focus];
    const list = (o.tally || []).map(([label, value]) => `<li><span>${esc(label)}</span><b>+${value}</b></li>`).join('');
    const spin = o.spin && CARDS[o.spin.cards[o.spin.win]];
    UI.modal(`<h2>Botín del duelo</h2>${list ? `<ul class="paylist">${list}</ul>` : ''}
      ${spin ? `<p><b>Ruleta</b> · ${esc(spin.name)}</p>` : ''}
      ${o.generic ? `<p><b>Sobre abierto</b> · ${esc(PACKS[o.generic].name)}</p>` : ''}
      ${focus ? `<p><b>Siguiente tienda</b> · ${esc(focus.name)}</p>` : ''}
      <button class="btn" data-a="closeModal">Volver al botín</button>`);
  };
  UI.actions.rwCard = id => { pick.card = pick.card === id ? null : id; sfx.play('tap'); rewardScreen(); };
  UI.actions.rwRelic = id => { pick.relic = pick.relic === id ? null : id; sfx.play('tap'); (App.run.state === 'treasure' ? treasureScreen : rewardScreen)(); };
  UI.actions.rwTakeCard = () => { const run = App.run, id = pick.card; if (!id || !Run.takeCard(run, id)) return; pick.card = null; stepReward(run.offer); sfx.play('buff'); App.save(); UI.toast(Run.inDeck(run, id) ? `${CARDS[id].name} entra en tu mazo.` : `${CARDS[id].name} va a tu colección.`); rewardScreen(); };
  UI.actions.rwTakeRelic = () => {
    const run = App.run, id = pick.relic; if (!id) return;
    if (run.state === 'treasure') { Run.gainRelic(run, id); pick.relic = null; sfx.play('coin'); Run.leave(run); App.save(); return UI.go(); }
    if (!Run.takeRelic(run, id)) return; pick.relic = null; stepReward(run.offer); sfx.play('coin'); App.save(); rewardScreen();
  };
  UI.actions.rwDone = () => {
    const run = App.run, act = run.map.act; pick = { card: null, relic: null };
    Run.finishReward(run);
    if (run.lastScrapRejectGold > 0) UI.toast(`⚙️ Chatarra valiosa: +${run.lastScrapRejectGold} 🪙 al rechazar carta`);
    else if (run.state === 'shop' && run.shop && run.shop.interestEarned > 0) UI.toast(`💰 Interés compuesto: +${run.shop.interestEarned} 🪙`);
    App.save();
    if (run.map.act !== act && run.state !== 'won') return actIntro();
    UI.go();
  };
  function actIntro() {
    const run = App.run;
    screen(`<main class="actintro act${run.map.act}">${scene('act' + (run.map.act + 1), 'Jefe derrotado', esc(ACTS[run.map.act].name))}<p>Los rivales traen mazos más grandes y mejores cartas. El tuyo ya admite <b>${run.deckSize}</b>.</p><button class="btn gold big" data-a="go">Seguir la ruta</button></main>`);
  }
  UI.actions.go = () => UI.go();

  let treasureOffer = null;
  function treasureScreen() {
    const run = App.run, o = run.offer;
    if (treasureOffer !== o) { treasureOffer = o; pick.relic = null; }
    const selected = pick.relic && RELICS[pick.relic];
    screen(`<main class="reward duel-reward compact-flow">${runBar(run)}
      ${flowHeading('treasure', 'Un cofre en el camino', '')}
      <div class="pad flow-panel"><h2>Elige una reliquia</h2>
        <div class="relicrow flow-row">${o.relics.map(id => relicCard(id, pick.relic === id, `rwRelic:${id}`, true)).join('')}</div>
        ${selected ? `<p class="flow-description">${esc(selected.tx)}</p>` : ''}
      </div>${flowFoot(`<button class="btn gold" data-a="rwTakeRelic" ${selected ? '' : 'disabled'}>Tomar reliquia</button>`)}
    </main>`, '.duel-reward .pad');
  }

  /* ── mercader y tienda (Niveles 1–6, servicios, tierras especiales y sobres premium) ── */
  let shopFx = false, shopLvlUpFx = false, shopBusy = false, shopTab = 'cards', visibleShop = null;
  function shopScreen() {
    UI.audio?.setScene('shop');
    const run = App.run, sh = run.shop, focus = sh.focus && MR.FOCUS[sh.focus];
    if (visibleShop !== sh) { shopTab = 'cards'; visibleShop = sh; }
    const shopLvl = Run.shopLevel ? Run.shopLevel(run) : 1;
    const shopMaxLvl = (MR.ECONOMY && MR.ECONOMY.shopMaxLevel) || 6;
    const categories = sh.minor
      ? [['challas', 'Vender challas'], ['packs', 'Sobres raros'], ['cards', 'Cartas']]
      : [
          ['cards', 'Cartas'],
          ['packs', 'Sobres'],
          ...(shopLvl >= 5 ? [['lands', 'Tierras']] : []),
          ['relics', 'Reliquias'],
          ['services', 'Servicios']
        ];
    if (!categories.some(([k]) => k === shopTab)) shopTab = sh.minor ? 'challas' : 'cards';
    const challasList = sh.minor && Run.sellableChallas ? Run.sellableChallas(run) : [];
    const tabs = categories.map(([key, title]) => [key, title,
      key === 'services' ? (shopLvl >= 6 ? 4 : shopLvl >= 3 ? 3 : 2)
      : key === 'challas' ? `${sh.buyBudget || 0}🪙`
      : key === 'lands' ? (sh.specialLands || []).filter(it => !it.sold).length
      : key === 'packs' ? (sh.packs || []).filter(it => !it.sold).length + (sh.premiumPacks || []).filter(it => !it.sold).length
      : (sh[key] || []).filter(it => !it.sold).length]);
    const renderPackItem = (it, i, kind) => {
      const label = it.markup ? 'Precio de ruta' : it.premium ? 'Premium' : it.boosterBonus ? 'Boostermania' : it.gift ? 'Regalo del acto' : it.id === Run.personalPack(run) ? 'Tu personaje' : '';
      const item = (label ? `<span class="giftribbon">${label}</span>` : '') + UI.packHTML(it.id, { attrs: ` data-a="packInfo:${it.id}"` });
      const enabled = !shopBusy && !it.sold && run.gold >= it.price;
      const price = it.sold ? 'Vendido' : it.price ? icon('coin', '🪙') + ' ' + it.price : 'Gratis';
      return `<div class="shopitem ${it.sold ? 'sold' : ''}">${item}
        <button class="btn ${enabled ? 'gold' : ''}" data-a="buy:${kind}:${i}" ${enabled ? '' : 'disabled'}>${price}</button></div>`;
    };
    const renderServices = () => {
      const relics = (run.relics || []).filter(id => RELICS[id]);
      const spares = Run.sellableSpareCards ? Run.sellableSpareCards(run) : [];
      const transPrice = Run.transmutePrice ? Run.transmutePrice(run) : 35;
      const hasTransmuter = shopLvl >= 3;
      const hasCloner = shopLvl >= 6;
      const hasScrap = Run.hasRunRelic && Run.hasRunRelic(run, 'scrapBonus');
      return `<div class="choices">
          <button class="choice" data-a="shopSvcModal:transmute" ${!hasTransmuter || (transPrice > 0 && run.gold < transPrice) || !(run.col && run.col.length) ? 'disabled' : ''}>
            <span>🔄</span><b>Transmutador (Nv. 3+) · ${transPrice === 0 ? 'GRATIS' : icon('coin', '🪙') + ' ' + transPrice}</b>
            <p>${hasTransmuter ? 'Cambia 1 carta de tu colección por otra aleatoria de la misma rareza (de cualquier color).' : 'Se desbloquea en Tienda Nivel 3.'}</p>
          </button>
          <button class="choice" data-a="shopSvcModal:clone" ${!hasCloner || !(run.col && run.col.length) ? 'disabled' : ''}>
            <span>⚒️</span><b>Clonador · Forja (Nv. 6)</b>
            <p>${hasCloner ? 'Paga oro según rareza (30/50/85/130 🪙) para duplicar una carta que ya posees.' : 'Se desbloquea en Tienda Nivel 6.'}</p>
          </button>
        </div>
        <div class="shop-svc-section">
          <h4>Vender reliquias (45 % de su valor)</h4>
          <div class="shop-svc-relics">${relics.length ? relics.map(rid => {
            const p = Run.sellRelicPrice ? Run.sellRelicPrice(rid) : 45;
            return `<button class="btn small" data-a="shopSellRelic:${esc(rid)}">${UI.relicIcon(RELICS[rid])} ${esc(RELICS[rid].name)} · +${p} 🪙</button>`;
          }).join('') : '<p class="mute">No llevas reliquias para vender.</p>'}</div>
        </div>
        ${MR.ECONOMY && MR.ECONOMY.shopBuysSpares === false
          ? `<div class="shop-svc-section shop-no-spares"><h4>Venta de cartas</h4><p class="mute">La tienda no compra cartas. Puedes vendérselas al <b>Buhonero</b> de la ruta (pocas y a precio bajo).</p></div>`
          : `<div class="shop-svc-section">
          <h4>Vender cartas sobrantes (fuera del mazo activo)${hasScrap ? ' · <span class="gold">+15 🪙 Chatarra valiosa</span>' : ''}</h4>
          <div class="shop-stock cardrow">${spares.length ? spares.slice(0, 18).map(e => {
            const p = Run.sellSpareCardPrice ? Run.sellSpareCardPrice(run, e.id) : 5;
            return `<div class="shopitem">${UI.cardHTML(e.id)}<button class="btn gold" data-a="shopSellSpare:${e.k}">Vender · +${p} 🪙</button></div>`;
          }).join('') : '<p class="mute">Todas tus cartas están en tu mazo activo o son básicas.</p>'}</div>
        </div>`}`;
    };
    // v0.2.94: el Buhonero compra pocas cartas (Run.merchantCanBuy), a precio según rareza (Run.merchantBuyPrice) y con presupuesto.
    const merchantLeft = Run.merchantCanBuy ? Run.merchantCanBuy(run) : Math.max(0, sh.buyBudget || 0);
    const merchantPrice = id => sh.economy094 && Run.merchantBuyPrice ? Run.merchantBuyPrice(run, id) : { base: 1, scrap: 0, total: 1 };
    const offers = shopTab === 'challas'
      ? `<div style="padding:4px 0 10px"><p class="lead">El Buhonero compra cartas que <b>no estén en tu mazo activo</b>, a precio bajo según su rareza (${sh.economy094 ? '1 / 2 / 5 / 10 🪙; tierras, 1 🪙' : '1 🪙'}). Se pierden por esta expedición.</p>
          <p class="mute">Oro del Buhonero: <b>${sh.buyBudget || 0} / ${sh.buyBudgetMax || 15} 🪙</b> · Cartas que aún compra: <b>${merchantLeft}</b></p></div>
          <div class="shop-stock cardrow">${challasList.length ? challasList.map(e => { const mp = merchantPrice(e.id), can = merchantLeft > 0 && (sh.buyBudget || 0) >= mp.base; return `<div class="shopitem">${UI.cardHTML(e.id)}
            <button class="btn ${can ? 'gold' : ''}" data-a="sellChalla:${e.k}" ${can ? '' : 'disabled'}>Vender · +${mp.total} 🪙</button></div>`; }).join('')
          : '<p class="mute">No tienes cartas sobrantes fuera de tu mazo activo para vender.</p>'}</div>`
      : shopTab === 'services'
      ? renderServices()
      : shopTab === 'lands'
      ? (sh.specialLands || []).map((it, i) => {
          const item = `<span class="giftribbon">Especial</span>` + UI.cardHTML(it.id);
          const enabled = !shopBusy && !it.sold && run.gold >= it.price;
          const price = it.sold ? 'Vendido' : icon('coin', '🪙') + ' ' + it.price;
          return `<div class="shopitem ${it.sold ? 'sold' : ''}">${item}
            <button class="btn ${enabled ? 'gold' : ''}" data-a="buy:specialLands:${i}" ${enabled ? '' : 'disabled'}>${price}</button></div>`;
        }).join('')
      : shopTab === 'packs'
      ? (sh.packs || []).map((it, i) => renderPackItem(it, i, 'packs')).join('') +
        (shopLvl >= 4 && (sh.premiumPacks || []).length
          ? `<h3 class="shop-subsec-title">👑 Sobres Premium (Nivel 4+)</h3>` + sh.premiumPacks.map((it, i) => renderPackItem(it, i, 'premiumPacks')).join('')
          : '')
      : (sh[shopTab] || []).map((it, i) => {
          let item, lock = '';
          let glowCls = '';
          if (shopTab === 'cards') {
            const dCard = CARDS[it.id];
            const isMyth = !!(dCard && (dCard.mythic || dCard.r >= 4));
            const isRare = !!(dCard && !isMyth && dCard.r === 3);
            const isUnc = !!(it.tag === 'uncommon-glow' || (dCard && !isMyth && !isRare && dCard.r === 2));
            const tags = { respuesta: ['r', 'RESPUESTA'], bonus: ['b', 'BONUS'], 'afín': ['a', 'AFÍN'], 'uncommon-glow': ['u', 'POCO COMÚN'] }, tag = tags[it.tag];
            const haloKind = isMyth ? 'mythic' : isRare ? 'rare' : isUnc ? 'uncommon' : '';
            const haloKey = isMyth ? 'fx.halo_mythic' : isRare ? 'fx.halo_rare' : isUnc ? 'fx.halo_uncommon' : null;
            const haloArt = haloKey && UI.art && UI.art(haloKey);
            glowCls = haloKind ? (haloKind === 'uncommon' ? 'uncommon-glow' : haloKind + '-glow') : '';
            const haloCls = haloKind === 'uncommon' ? 'uncommon-halo rarity-halo rarity-halo-uncommon' : `rarity-halo rarity-halo-${haloKind}`;
            const haloEl = haloKind ? `<span class="${haloCls}${haloArt ? ' has-art' : ''}" aria-hidden="true">${haloArt ? `<img src="${haloArt}" alt="">` : ''}</span>` : '';
            const cardHtml = UI.cardHTML(it.id, { extra: tag ? `<span class="new tag-${tag[0]}">${tag[1]}</span>` : '' });
            item = haloKind ? `<div class="shop-card-wrap ${glowCls}">${haloEl}${cardHtml}</div>` : cardHtml;
          } else {
            item = relicCard(it.id, false, 'relicInfo:' + it.id);
            if (!it.sold) lock = `<button class="lock" data-a="shopLock:${i}" aria-label="${it.locked ? 'Desbloquear reliquia' : 'Bloquear reliquia'}">${icon(it.locked ? 'lock_closed' : 'lock_open', it.locked ? '🔒' : '🔓')}</button>`;
          }
          const enabled = !shopBusy && !it.sold && run.gold >= it.price;
          const price = it.sold ? 'Vendido' : it.price ? icon('coin', '🪙') + ' ' + it.price : 'Gratis';
          return `<div class="shopitem ${it.sold ? 'sold' : ''} ${it.locked ? 'locked' : ''} ${glowCls}">${item}${lock}
            <button class="btn ${enabled ? 'gold' : ''}" data-a="buy:${shopTab}:${i}" ${enabled ? '' : 'disabled'}>${price}</button></div>`;
        }).join('');
    const canRr = !shopBusy && (Run.canReroll ? Run.canReroll(run) : run.gold >= Run.rerollPrice(run));
    const rrPrice = Run.rerollPrice(run);
    const reroll = `<button class="btn reroll" data-a="shopReroll" ${canRr ? '' : 'disabled'}>${icon('reroll', '🎲')} Refrescar · ${rrPrice === 0 ? 'GRATIS' : icon('coin', '🪙') + ' ' + rrPrice}</button>`;
    const minorRest = sh.minor
      ? `<button class="btn ${!sh.freeRestUsed && run.hearts < run.heartsMax ? 'gold' : ''}" data-a="merchantRest" ${sh.freeRestUsed || run.hearts >= run.heartsMax ? 'disabled' : ''}>${sh.freeRestUsed ? 'Descanso usado ✓' : run.hearts >= run.heartsMax ? 'Alientos al máx.' : '⛺ Descanso gratis (+1 ♥)'}</button>`
      : '';
    const shopTitle = sh.minor ? 'Buhonero de ruta' : focus ? `Tienda bonus · ${esc(focus.name)}` : 'Tienda principal';
    const upgPrice = Run.shopLevelUpPrice ? Run.shopLevelUpPrice(run) : 100;
    const canUpg = !shopBusy && !!(Run.canUpgradeShop && Run.canUpgradeShop(run));
    const lvlArt = UI.art && UI.art('ui.shop_level_' + shopLvl);
    const upgArt = UI.art && UI.art('ui.shop_levelup');
    const pips = Array.from({ length: shopMaxLvl }, (_, k) => `<i class="${k < shopLvl ? 'on' : ''}"></i>`).join('');
    const levelBar = sh.minor ? '' : `<div class="shop-level-bar lvl-${shopLvl}">
      <button class="shop-lvl-badge" data-a="shopLevelInfo:current" aria-label="Nivel de tienda ${shopLvl} de ${shopMaxLvl}. Toca para ver el siguiente nivel">
        <span class="shop-lvl-emblem">${lvlArt ? `<img class="shop-lvl-img" src="${lvlArt}" alt="">` : '<span class="shop-lvl-crest" aria-hidden="true">★</span>'}</span>
        <span class="shop-lvl-text"><b>Nivel ${shopLvl}</b><small>de ${shopMaxLvl} · ver mejoras</small><span class="shop-lvl-pips" aria-hidden="true">${pips}</span></span>
      </button>
      <button class="btn shop-upgrade-btn ${canUpg ? 'gold' : ''}" data-a="shopUpgrade" ${canUpg ? '' : 'disabled'}>
        ${upgArt ? `<img class="shop-upg-ic" src="${upgArt}" alt="">` : '<span class="shop-upg-ic" aria-hidden="true">⬆️</span>'}
        <span>${shopLvl >= shopMaxLvl ? 'Nivel máx.' : `Mejorar tienda${run.nextShopUpgradeDiscount ? ' (-50%)' : ''}<small>${upgPrice} ${icon('coin', '🪙')}</small>`}</span>
      </button>
    </div>`;
    const emptyMsg = '<p class="mute">Sin ofertas en esta sección.</p>';
    screen(`<main class="reward shop compact-flow">${runBar(run)}
      ${flowHeading('shop', shopTitle, (sh.randomSingles ? '<p class="mute">Stock renovado · reroll escalable</p>' : sh.minor ? '<p class="mute">Compra algunas de tus cartas sobrantes, vende sobres raros y ofrece descanso gratuito</p>' : '') + levelBar)}
      ${tabStrip(tabs, shopTab, 'shopTab', 'Inventario de la tienda')}
      <div class="pad flow-panel">
        <div class="${shopTab === 'services' ? '' : 'shop-stock ' + (shopTab === 'cards' || shopTab === 'lands' ? 'cardrow' : shopTab === 'packs' ? 'packrow' : 'relicrow')}">${offers || emptyMsg}</div>
      </div>
      ${flowFoot(minorRest + reroll + `<button class="btn gold" data-a="leaveNode">${sh.minor ? 'Continuar expedición ›' : 'Volver al mapa'}</button>`)}
    </main>`, '.shop .pad');
    if (shopLvlUpFx) {
      const from = shopLvlUpFx.from, to = shopLvlUpFx.to;
      shopLvlUpFx = false;
      if (UI.fx071 && UI.fx071.shopLevelUp) UI.fx071.shopLevelUp(from, to);
    }
    if (shopFx) {
      shopFx = false;
      document.querySelectorAll('.shopitem').forEach((n, i) => { n.style.animationDelay = (i * 55) + 'ms'; n.classList.add('deal'); });
      const sw = document.createElement('i'); sw.className = 'sweep'; $('.shop').appendChild(sw); setTimeout(() => sw.remove(), 900);
    }
  }
  UI.actions.shopTab = tab => {
    if (shopBusy || !['cards', 'packs', 'lands', 'relics', 'challas', 'services'].includes(tab)) return;
    shopTab = tab;
    scrollPanelTop();
    shopScreen();
  };
  UI.actions.sellChalla = colKey => {
    const run = App.run;
    const res = Run.sellChalla ? Run.sellChalla(run, +colKey) : { ok: false };
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.reason || 'No se pudo vender.'); }
    sfx.play('coin'); App.save();
    UI.toast(`Vendiste ${CARDS[res.cardId].name} por +${res.gold || 1} 🪙 (al Buhonero le quedan ${res.budgetLeft} 🪙).`);
    shopScreen();
  };
  UI.actions.shopSellRelic = relicId => {
    const run = App.run;
    const res = Run.sellRelic ? Run.sellRelic(run, relicId) : { ok: false };
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.reason || 'No se pudo vender.'); }
    sfx.play('coin'); App.save();
    UI.toast(`Vendiste ${RELICS[relicId].name} por +${res.gold} 🪙.`);
    shopScreen();
  };
  UI.actions.shopSellSpare = colKey => {
    const run = App.run;
    const res = Run.sellSpareCard ? Run.sellSpareCard(run, +colKey) : { ok: false };
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.reason || 'No se pudo vender.'); }
    sfx.play('coin'); App.save();
    UI.toast(`Vendiste ${CARDS[res.cardId].name} por +${res.gold} 🪙.`);
    shopScreen();
  };
  UI.actions.shopSvcModal = mode => {
    const run = App.run;
    const isClone = mode === 'clone';
    const list = (run && run.col ? run.col : []).filter(e => CARDS[e.id] && !CARDS[e.id].basic);
    if (!list.length) return UI.toast('No tienes cartas elegibles.');
    UI.modal(`<div class="eyebrow">Servicio de Tienda</div>
      <h2>${isClone ? '⚒️ Clonador · Elige una carta para duplicar' : '🔄 Transmutador · Elige una carta (misma rareza, cualquier color)'}</h2>
      <div class="cardrow flow-row">${list.slice(0, 36).map(e => {
        const p = isClone ? Run.cloneCardPrice(run, e.id) : Run.transmutePrice(run);
        return UI.cardHTML(e.id, { extra: `<span class="new tag-a">${p === 0 ? 'GRATIS' : p + ' 🪙'}</span>`, attrs: ` data-a="shopSvcDo:${mode}:${e.k}"` });
      }).join('')}</div>
      <button class="btn ghost" data-a="closeModal">Cancelar</button>`);
  };
  UI.actions.shopSvcDo = (mode, colKey) => {
    const run = App.run;
    const res = mode === 'clone' ? Run.cloneCard(run, +colKey) : Run.transmuteCard(run, +colKey);
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.reason || 'Error en servicio.'); }
    UI.closeModal(); sfx.play('buff'); App.save();
    UI.toast(mode === 'clone'
      ? `⚒️ Duplicaste ${CARDS[res.cardId].name} por ${res.cost} 🪙.`
      : `🔄 ${CARDS[res.fromId].name} transmutó en ${CARDS[res.toId].name}.`);
    shopScreen();
  };
  UI.actions.merchantRest = () => {
    const run = App.run;
    if (!Run.merchantFreeRest || !Run.merchantFreeRest(run)) return sfx.play('nope');
    sfx.play('heal'); App.save(); UI.toast('Recuperas 1 aliento en el mercader.'); shopScreen();
  };
  UI.actions.shopService = mode => {
    const run = App.run, sh = run && run.shop;
    if (!sh || sh.serviceUsed) return sfx.play('nope');
    const cfgSvc = (MR.BALANCE_CONFIG && MR.BALANCE_CONFIG.services) || { removeCard: 30, transformCard: 40 };
    const cost = mode === 'transform' ? cfgSvc.transformCard : cfgSvc.removeCard;
    if (run.gold < cost) return UI.toast('No tienes oro suficiente.');
    const list = Run.removableCards(run);
    if (!list.length) return UI.toast('No hay cartas elegibles.');
    UI.modal(`<div class="eyebrow">Servicio de tienda · ${icon('coin', '🪙')} ${cost}</div>
      <h2>${mode === 'transform' ? 'Elige una carta para transformar' : 'Elige una carta para eliminar'}</h2>
      <div class="cardrow flow-row">${list.map(e => UI.cardHTML(e.id, { attrs: ` data-a="shopSvcPick:${mode}:${e.k}"` })).join('')}</div>
      <button class="btn ghost" data-a="closeModal">Cancelar</button>`);
  };
  UI.actions.shopSvcPick = (mode, colKey) => {
    const run = App.run, sh = run && run.shop;
    if (!sh || sh.serviceUsed) return;
    const cfgSvc = (MR.BALANCE_CONFIG && MR.BALANCE_CONFIG.services) || { removeCard: 30, transformCard: 40 };
    const cost = mode === 'transform' ? cfgSvc.transformCard : cfgSvc.removeCard;
    const res = mode === 'transform'
      ? Run.transformCardInRun(run, +colKey, cost)
      : Run.removeCardFromRun(run, +colKey, cost);
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.reason || 'No se pudo completar el servicio.'); }
    sh.serviceUsed = true;
    UI.closeModal(); sfx.play('buff'); App.save();
    UI.toast(mode === 'transform'
      ? `${CARDS[res.fromId].name} se transformó en ${CARDS[res.toId].name}.`
      : `${CARDS[res.removedId].name} retirada de tu expedición.`);
    shopScreen();
  };
  /* Refresco animado: el género sale volteado y en cascada, pasa un barrido de luz y entra el nuevo. */
  /* Animación visual de duplicación de carta (Reliquia ¡Salieron gemelas! y El Sujeto de las Sombras). */
  UI.showDuplicateAnim = (cardIds, opts) => {
    const ids = (Array.isArray(cardIds) ? cardIds : [cardIds]).filter(id => id && CARDS[id]);
    if (!ids.length) return;
    opts = opts || {};
    const prev = document.getElementById('dup-anim-overlay');
    if (prev) prev.remove();
    const wrap = document.createElement('div');
    wrap.id = 'dup-anim-overlay';
    wrap.className = 'dup-overlay' + (opts.theme === 'shadow' ? ' theme-shadow' : '');
    const pairs = ids.map((id, idx) => `<div class="dup-pair" style="--d:${idx * 180}ms">
      <div class="dup-flash" aria-hidden="true"></div>
      <div class="dup-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="dup-slot dup-orig">${UI.cardHTML(id, { extra: '<span class="dup-badge orig">ORIGINAL</span>' })}</div>
      <div class="dup-slot dup-copy">${UI.cardHTML(id, { extra: '<span class="dup-badge copy">COPIA +1</span>' })}</div>
    </div>`).join('');
    wrap.innerHTML = `<div class="dup-box" role="dialog" aria-modal="true" aria-label="${esc(opts.title || 'Carta duplicada')}">
      <div class="dup-eyebrow">✦ DUPLICACIÓN ✦</div>
      <h2 class="dup-title">${esc(opts.title || '¡Carta duplicada!')}</h2>
      ${opts.subtitle ? `<p class="dup-sub">${esc(opts.subtitle)}</p>` : ''}
      <div class="dup-stage${ids.length > 1 ? ' multi' : ''}">${pairs}</div>
      <button class="btn gold big dup-close" type="button">Continuar</button>
    </div>`;
    document.body.appendChild(wrap);
    sfx.play('win');
    if (UI.buzz) UI.buzz(35);
    const close = () => {
      if (!wrap.parentNode) return;
      wrap.classList.add('closing');
      setTimeout(() => { wrap.remove(); if (opts.onDone) opts.onDone(); }, UI.fast ? 10 : 200);
    };
    wrap.querySelector('.dup-close').addEventListener('click', close);
    const openedAt = Date.now();
    wrap.addEventListener('click', e => { if (e.target === wrap && Date.now() - openedAt > 450) close(); });
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('split')));
  };

  UI.actions.shopReroll = () => {
    const run = App.run;
    const allowed = Run.canReroll ? Run.canReroll(run) : run.gold >= Run.rerollPrice(run);
    if (shopBusy || !allowed) return sfx.play('nope');
    shopBusy = true; $('.shop [data-a="shopReroll"]').disabled = true; sfx.play('attack');
    document.querySelectorAll('.shopitem:not(.locked)').forEach((n, i) => { n.style.animationDelay = (i * 40) + 'ms'; n.classList.remove('deal'); n.classList.add('toss'); });
    setTimeout(() => { shopBusy = false; if (App.run !== run || run.state !== 'shop') return; if (!Run.reroll(run)) return shopScreen(); sfx.play('coin'); sfx.play('draw'); App.save(); visibleShop = run.shop; shopFx = true; shopScreen(); }, UI.fast ? 10 : 520);
  };
  UI.actions.shopUpgrade = () => {
    const run = App.run;
    if (shopBusy || !Run.canUpgradeShop || !Run.canUpgradeShop(run)) return sfx.play('nope');
    const fromLvl = Run.shopLevel ? Run.shopLevel(run) : 1;
    const res = Run.upgradeShop(run);
    if (!res || !res.ok) { sfx.play('nope'); if (res && res.reason) UI.toast(res.reason); return shopScreen(); }
    sfx.play('coin');
    sfx.play('buff');
    App.save();
    visibleShop = run.shop;
    shopFx = true;
    shopLvlUpFx = { from: fromLvl, to: res.level };
    shopScreen();
  };
  UI.actions.shopLevelInfo = tab => {
    const run = App.run;
    if (!run) return;
    const cur = Run.shopLevel ? Run.shopLevel(run) : 1;
    const maxL = (MR.ECONOMY && MR.ECONOMY.shopMaxLevel) || 6;
    const activeTab = tab === 'next' ? 'next' : 'current';
    const curSpec = Run.shopLevelSpec ? Run.shopLevelSpec(cur) : { summary: '' };
    const next = cur < maxL ? cur + 1 : null;
    const nextSpec = next && Run.shopLevelSpec ? Run.shopLevelSpec(next) : null;
    const cost = next && Run.shopLevelUpPrice ? Run.shopLevelUpPrice(run) : 0;
    const curArt = UI.art && UI.art('ui.shop_level_' + cur);
    const nextArt = next && UI.art && UI.art('ui.shop_level_' + next);
    const curBonuses = Run.shopCumulativeBonuses ? Run.shopCumulativeBonuses(cur) : [curSpec.summary];
    const nextUnlocks = nextSpec && (nextSpec.unlocks || [nextSpec.summary]);

    const body = activeTab === 'next'
      ? (next && nextSpec
          ? `<div class="shop-lvl-preview shop-next-silhouette">${nextArt ? `<img src="${esc(nextArt)}" alt="Silueta tienda nivel ${next}">` : '<span>?</span>'}</div>
             <h2>Próximo nivel: Nv. ${next} · ${esc(nextSpec.title || '')}</h2>
             <p class="lead">Coste de mejora: <b>${cost} ${icon('coin', '🪙')}</b>${run.nextShopUpgradeDiscount ? ' <small class="gold">(-50 % evento)</small>' : ''}</p>
             <ul class="shop-lvl-bonuses">${nextUnlocks.map(x => `<li><b>+</b> ${esc(x)}</li>`).join('')}</ul>`
          : `<div class="shop-lvl-preview">${curArt ? `<img src="${esc(curArt)}" alt="Tienda nivel máximo">` : ''}</div>
             <h2>Nivel máximo alcanzado (Nv. ${maxL})</h2>
             <p class="lead">Ya disfrutaste todas las mejoras y descuentos de la tienda.</p>`)
      : `<div class="shop-lvl-preview">${curArt ? `<img src="${esc(curArt)}" alt="Tienda nivel ${cur}">` : ''}</div>
         <h2>Nivel ${cur} · ${esc(curSpec.title || 'Tienda actual')}</h2>
         <ul class="shop-lvl-bonuses">${curBonuses.map(x => `<li>✓ ${esc(x)}</li>`).join('')}</ul>`;

    UI.modal(`<div class="shop-lvl-modal">
      <div class="eyebrow">Nivel de tienda · Nv. ${cur} / ${maxL}</div>
      <div class="shop-lvl-tabs">
        <button class="pill ${activeTab === 'current' ? 'on' : ''}" data-a="shopLevelInfo:current">Tienda actual</button>
        <button class="pill ${activeTab === 'next' ? 'on' : ''}" data-a="shopLevelInfo:next">Ver bonos de la próxima tienda</button>
      </div>
      ${body}
      <div class="menu">
        ${activeTab === 'next' && next && run.state === 'shop' && Run.canUpgradeShop && Run.canUpgradeShop(run) ? `<button class="btn gold" data-a="shopModalUpgrade">Mejorar tienda ahora (${cost} 🪙)</button>` : ''}
        <button class="btn" data-a="closeModal">Cerrar</button>
      </div>
    </div>`);
  };
  UI.actions.shopModalUpgrade = () => { UI.closeModal(); UI.actions.shopUpgrade(); };
  UI.actions.shopLock = i => { if (!shopBusy && Run.lockRelic(App.run, +i)) { sfx.play('tap'); App.save(); shopScreen(); } };
  UI.actions.buy = (kind, i) => {
    const run = App.run; if (shopBusy) return;
    if (Run.buy(run, kind, +i)) {
      sfx.play('coin'); App.save(); UI.go();
      const it = run.shop && run.shop[kind] && run.shop[kind][+i];
      if (kind === 'cards' && it && it.extra) UI.toast(`2x1: también recibes ${CARDS[it.extra].name}`);
      if (kind === 'cards' && it && it.twinned) {
        UI.toast(`¡Salieron gemelas! Copia adicional de ${CARDS[it.id].name}`);
        if (UI.showDuplicateAnim) UI.showDuplicateAnim([it.id], { title: '¡Salieron gemelas!', subtitle: `Copia adicional de ${CARDS[it.id].name} añadida a tu colección.` });
      }
    } else sfx.play('nope');
  };
  UI.actions.rwPack = () => { const run = App.run; if (Run.takePack(run)) { stepReward(run.offer); App.save(); UI.go(); } };
  UI.actions.leaveNode = () => { Run.closeShop(App.run); App.save(); UI.go(); };
  function restScreen() {
    UI.audio?.setScene('rest');
    const run = App.run, full = run.hearts >= run.heartsMax;
    screen(`<main class="reward rest">${runBar(run)}<div class="pad">${scene('rest', 'Campamento', 'Un alto en el camino')}<p class="lead">Elige cómo aprovechar la noche.</p>
      <div class="choices"><button class="choice" data-a="rest:heal" ${full ? 'disabled' : ''}><span>${icon('event_rest_heal', '❤️')}</span><b>Descansar</b><p>${full ? 'Ya tienes todos tus alientos.' : 'Recuperas un aliento.'}</p></button>
      <button class="choice" data-a="rest:study"><span>${icon('event_rest_study', '📜')}</span><b>Estudiar</b><p>Elige una carta poco común o rara entre tres.</p></button></div></div></main>`);
  }
  UI.actions.rest = c => { const run = App.run; sfx.play(c === 'heal' ? 'heal' : 'tap'); Run.rest(run, c); App.save(); UI.go(); };

  /* ── eventos atómicos y dinámicos de Expediciones (incluye los 4 eventos v0.2.91) ── */
  let evRef = null, evPick = { card: null, col: null, mode: 'remove', multi: [], page: 0 };
  const landscapeEventArt = new Set(['forge', 'altar', 'bonfire', 'wandering', 'pact', 'lost_pack', 'rift', 'sanctuary', 'library']);
  function eventScreen() {
    const run = App.run, ev = run.event;
    if (!ev) { Run.leave(run); App.save(); return UI.go(); }
    if (evRef !== ev) { evRef = ev; evPick = { card: null, col: null, mode: 'remove', multi: [], page: 0 }; }
    const offerCard = id => `<div>${ev.cardRoles?.[id] ? `<small class="mute">${esc(ev.cardRoles[id])}</small>` : ''}
      ${UI.cardHTML(id, { cls: evPick.card === id ? 'in' : '', attrs: ` data-a="evSelectCard:${id}"` })}</div>`;
    const sourceCard = e => UI.cardHTML(e.id, { cls: evPick.col === e.k ? 'in' : '',
      attrs: ` data-a="evSelectCol:${e.k}"`, extra: run.deck.includes(e.k) ? '<span class="dup-badge orig">MAZO</span>' : '' });
    const sourceList = (entries, empty, render = sourceCard) => {
      if (!entries.length) return `<p class="mute">${esc(empty)}</p>`;
      const size = 24, pages = Math.max(1, Math.ceil(entries.length / size));
      const page = Math.max(0, Math.min(pages - 1, evPick.page));
      return `<div class="cardrow flow-row">${entries.slice(page * size, (page + 1) * size).map(render).join('')}</div>
        ${pages > 1 ? `<div class="filter-pills"><button class="btn small" data-a="evPage:${page - 1}" ${page === 0 ? 'disabled' : ''}>Anterior</button>
          <small>${page + 1} de ${pages}</small><button class="btn small" data-a="evPage:${page + 1}" ${page + 1 >= pages ? 'disabled' : ''}>Siguiente</button></div>` : ''}`;
    };
    let body = '', foot = '<button class="btn ghost" data-a="evAct:skip">Continuar sin elegir</button>';

    if (ev.kind === 'relic_ground') {
      const art = UI.art && UI.art('event.relic_ground');
      const freeR = ev.freeRelic && RELICS[ev.freeRelic];
      const riskR = ev.riskRelic && RELICS[ev.riskRelic];
      const canRisk = !!(riskR && run.gold >= (ev.riskCost || 40));
      body = `${art ? `<div class="event-portrait"><img src="${esc(art)}" alt="${esc(ev.title)}"></div>` : ''}
        <p class="lead">${esc(ev.desc)}</p>
        <div class="choices">
          ${freeR ? `<button class="choice" data-a="evAct:takeFree"><span>${UI.relicIcon(freeR)}</span><b>Recoger ${esc(freeR.name)} · Gratis (${esc(freeR.rarity)})</b><p>${esc(freeR.tx)}</p></button>` : ''}
          ${riskR ? `<button class="choice" data-a="evAct:takeRisk" ${canRisk ? '' : 'disabled'}><span>${UI.relicIcon(riskR)}</span><b>Forzar el cofre · ${esc(riskR.name)} (${esc(riskR.rarity)}) · ${icon('coin', '🪙')} ${ev.riskCost || 40}</b><p>${esc(riskR.tx)} <small class="warn">(Coste adicional: −3 vidas iniciales en tu próximo duelo)</small></p></button>` : ''}
        </div>`;
    } else if (ev.kind === 'relic_guardian') {
      const art = UI.art && UI.art('event.relic_guardian');
      const guard = ev.foe && MR.FOES[ev.foe];
      const rel = ev.relic && RELICS[ev.relic];
      const okDeck = Run.deckValid(run);
      body = `${art ? `<div class="event-portrait"><img src="${esc(art)}" alt="${esc(ev.title)}"></div>` : ''}
        <p class="lead">${esc(ev.desc)}</p>
        ${guard ? `<p><b>Guardián:</b> ${esc(guard.name)} · Nv. ${Math.min(3, (run.map?.act || 0) + 2)}</p>` : ''}
        ${rel ? `<div class="relicrow flow-row">${relicCard(rel.id, true, 'relicInfo:' + rel.id)}</div>` : ''}
        ${!okDeck ? `<p class="warn">Tu mazo tiene ${Run.deckCount(run)} cartas y necesita ${run.deckSize}.</p>` : ''}`;
      foot = `<button class="btn red" data-a="evAct:fight" ${okDeck ? '' : 'disabled'}>⚔️ Enfrentar al guardián</button>` + foot;
    } else if (ev.kind === 'one_shot_challenge') {
      const art = UI.art && UI.art('event.one_shot');
      const rival = ev.foe && MR.FOES[ev.foe];
      const okDeck = Run.deckValid(run);
      body = `${art ? `<div class="event-portrait"><img src="${esc(art)}" alt="${esc(ev.title)}"></div>` : ''}
        <p class="lead">${esc(ev.desc)}</p>
        ${rival ? `<p><b>Retador:</b> ${esc(rival.name)} · Nv. ${Math.min(3, (run.map?.act || 0) + 2)}</p>` : ''}
        <div class="p-relic bonus"><span>🏆</span><div><b>Recompensa si ganas:</b><br>${esc(ev.prizeLabel || '')}</div></div>
        <p class="mute">Si pierdes, no ganas oro ni pierdes aliento. Las bendiciones y maldiciones del próximo duelo sí se consumen.</p>
        ${!okDeck ? `<p class="warn">Tu mazo tiene ${Run.deckCount(run)} cartas y necesita ${run.deckSize}.</p>` : ''}`;
      foot = `<button class="btn gold" data-a="evAct:fight" ${okDeck ? '' : 'disabled'}>⚔️ Aceptar desafío</button>` + foot;
    } else if (ev.kind === 'pulverizer_station') {
      const art = UI.art && UI.art('event.pulverizer');
      const elig = Run.pulverizeEligible ? Run.pulverizeEligible(run) : [];
      const selected = Array.isArray(evPick.multi) ? evPick.multi : [];
      const ready = selected.length >= 8 && selected.length <= 10;
      const hasScrap = Run.hasRunRelic && Run.hasRunRelic(run, 'scrapBonus');
      const canForge = ready && Run.pulverizerRewardPool(run, selected.length).length > 0;
      body = `${art ? `<div class="event-portrait"><img src="${esc(art)}" alt="${esc(ev.title)}"></div>` : ''}
        <p class="lead">${esc(ev.desc)}${hasScrap ? ' <b>(Chatarra valiosa: +15 🪙 por carta)</b>' : ''}</p>
        <p class="mute">Seleccionadas: <b>${selected.length} / 8–10</b> · Elegibles: ${elig.length} · Sobrantes de menor a mayor rareza</p>
        ${elig.length >= 8 ? `<div class="filter-pills"><button class="btn small" data-a="evAutoSelect:8">Sugerir 8 sobrantes</button>
          ${elig.length >= 10 ? '<button class="btn small" data-a="evAutoSelect:10">Sugerir 10 sobrantes</button>' : ''}</div>` :
          '<p class="warn">Necesitas al menos 8 cartas fuera de tu mazo activo.</p>'}
        ${run.pulverizeBuff ? '<p class="mute">Ya tienes un bono pendiente: puedes forjar otra carta sin perder ese bono.</p>' : ''}
        ${ready && !canForge ? '<p class="mute">No hay candidatas de esa rareza y colores.</p>' : ''}
        ${sourceList(elig, 'No hay sobrantes.', e => UI.cardHTML(e.id, {
          cls: selected.includes(e.k) ? 'in' : '', attrs: ` data-a="evToggleMulti:${e.k}"`
        }))}`;
      foot = `<button class="btn gold" data-a="evAct:pulverizeBuff" ${ready && !run.pulverizeBuff ? '' : 'disabled'}>⚡ +120 oro y 1 sobre en tu próxima victoria</button>
        <button class="btn" data-a="evAct:pulverizeRarity" ${canForge ? '' : 'disabled'}>💎 ${selected.length === 10 ? 'Mítica garantizada' : 'Rara o mítica compatible'}</button>` + foot;
    } else if (ev.kind === 'shadow_dealer') {
      const portrait = `<div style="max-width:240px;margin:0 auto 12px;border-radius:14px;overflow:hidden;border:2px solid #8c6d3f;box-shadow:0 8px 28px rgba(0,0,0,.85)"><img src="art/mtrogue/event_shadow.webp" alt="El Sujeto de las Sombras" style="width:100%;display:block"></div>`;
      if (ev.resolved && ev.outcome) {
        const o = ev.outcome;
        body = `${portrait}<blockquote style="margin:8px 0 12px;padding:10px 14px;background:rgba(0,0,0,.45);border-left:3px solid ${o.won ? '#e4b85b' : '#c94a4a'};font-style:italic">${esc(o.quote)}</blockquote>
          <p class="lead">${esc(o.detail)}</p>
          ${o.cardId && CARDS[o.cardId] ? `<div class="cardrow flow-row">${o.won ? UI.cardHTML(o.cardId, { extra: '<span class="dup-badge orig">ORIGINAL</span>' }) + UI.cardHTML(o.cardId, { extra: '<span class="dup-badge copy">COPIA +1</span>' }) : UI.cardHTML(o.cardId)}</div>` : ''}`;
        foot = `<button class="btn gold" data-a="evAct:finish">Continuar expedición ›</button>`;
      } else if (ev.accepted) {
        const mythics = Run.mythicColEntries ? Run.mythicColEntries(run) : [];
        body = `${portrait}<p class="lead">Solo se pueden apostar míticas que puedas perder sin dejar un hueco en el mazo. Elige una: <b>50%</b> la duplica, <b>50%</b> la rompe y te arroja 2 monedas de oro.</p>
          ${sourceList(mythics, 'No tienes míticas que puedas apostar sin comprometer el mazo.')}`;
        foot = mythics.length
          ? `<button class="btn red" data-a="evAct:bet" ${evPick.col != null ? '' : 'disabled'}>Apostar carta mítica (50/50)</button><button class="btn ghost" data-a="evAct:skip">Retirarse</button>`
          : `<button class="btn gold" data-a="evAct:skip">Continuar expedición ›</button>`;
      } else {
        body = `${portrait}<p class="lead">${esc(ev.desc)}</p>
          <p class="mute">Tú eliges la mítica y el resultado es al azar: 50% duplicarla / 50% perderla a cambio de 2 oro.</p>`;
        foot = `<button class="btn red" data-a="evAct:accept">Aceptar trato</button><button class="btn ghost" data-a="evAct:skip">Rechazar</button>`;
      }
    } else if (ev.kind === 'forge') {
      const canBuy = run.gold >= ev.upgradeCost, next = Run.basicRebalance(run);
      const changes = Object.keys(next).filter(e => next[e] !== run.basics[e]);
      const manaChange = changes.map(e => `${esc(MR.ELEMENTS[e]?.name || e)} ${run.basics[e]} → ${next[e]}`).join(' · ');
      body = `<p class="lead">${esc(ev.desc)}</p>
        <div class="choices">
          <button class="choice" data-a="evAct:rebalance" ${changes.length ? '' : 'disabled'}><span>⚖️</span><b>Reequilibrar tierras básicas · Gratis</b><p>${changes.length ? manaChange : 'Tus básicas ya están equilibradas.'}</p></button>
        </div>
        ${ev.landOffer && ev.landOffer.length ? `<h4>O añade 1 tierra no-básica · ${icon('coin', '🪙')} ${ev.upgradeCost}</h4>
          <div class="cardrow flow-row">${ev.landOffer.map(id => UI.cardHTML(id, { cls: evPick.card === id ? 'in' : '', attrs: ` data-a="evSelectCard:${id}"` })).join('')}</div>` : ''}`;
      if (ev.landOffer && ev.landOffer.length) {
        foot = `<button class="btn gold" data-a="evAct:upgradeLand:${evPick.card || ''}" ${!evPick.card || !canBuy ? 'disabled' : ''}>Añadir tierra · ${icon('coin', '🪙')} ${ev.upgradeCost}</button>` + foot;
      }
    } else if (ev.kind === 'altar') {
      const sources = Run.eventTradeCards(run, evPick.card);
      body = `<p class="lead">${esc(ev.desc)}</p>
        <h4>1. Carta que recibirás</h4>
        <div class="cardrow flow-row">${ev.cards.map(offerCard).join('') || '<p class="mute">No hay candidatas compatibles.</p>'}</div>
        ${evPick.card ? `<h4>2. Carta que entregarás</h4>
          ${sourceList(sources, 'No puedes intercambiar ninguna carta por esta opción.')}` : ''}`;
      foot = `<button class="btn gold" data-a="evAct:sacrifice" ${sources.some(e => e.k === evPick.col) ? '' : 'disabled'}>Confirmar sacrificio</button>` + foot;
    } else if (ev.kind === 'bonfire') {
      const full = run.hearts >= run.heartsMax, pending = (run.eventBuff?.sources || [run.eventBuff]).some(b => b?.id === 'bonfire_life');
      body = `<p class="lead">${esc(ev.desc)}</p><div class="choices">
        <button class="choice" data-a="evAct:heal" ${full ? 'disabled' : ''}><span>❤️</span><b>Recuperar 1 aliento</b><p>Tienes ${run.hearts} de ${run.heartsMax} alientos.</p></button>
        <button class="choice" data-a="evAct:buff" ${pending ? 'disabled' : ''}><span>🔥</span><b>Bendición arcana</b><p>${pending ? 'Ya tienes esta bendición preparada.' : '+4 vidas al iniciar tu próximo duelo; se consume aunque pierdas.'}</p></button>
      </div>`;
    } else if (ev.kind === 'wandering') {
      const canBuy = run.gold >= ev.cost, tradeCost = Math.max(0, ev.cost - (ev.tradeDiscount || 10));
      const sources = Run.eventTradeCards(run, evPick.card, true);
      body = `<p class="lead">${esc(ev.desc)}</p>
        ${ev.specialty ? `<p class="mute">Especialidad: ${esc(ev.specialty)}</p>` : ''}
        <div class="cardrow flow-row">${ev.cards.map(offerCard).join('') || '<p class="mute">No hay cartas compatibles.</p>'}</div>
        ${evPick.card && sources.length ? `<h4>Opcional: entrega una carta de reserva</h4>${sourceList(sources, '')}` : ''}`;
      foot = `<button class="btn gold" data-a="evAct:buy:${evPick.card || ''}" ${!evPick.card || !canBuy ? 'disabled' : ''}>Comprar · ${ev.cost} oro</button>
        ${sources.length ? `<button class="btn" data-a="evAct:trade" ${run.gold >= tradeCost && sources.some(e => e.k === evPick.col) ? '' : 'disabled'}>Trueque · ${tradeCost} oro</button>` : ''}` + foot;
    } else if (ev.kind === 'pact') {
      const relic = ev.relic && RELICS[ev.relic], price = ev.buyout || 50;
      const pending = run.curses?.some(c => c.id === ev.curse?.id);
      body = `<p class="lead">${esc(ev.desc)}</p>
        ${relic ? `<div class="relicrow flow-row">${relicCard(ev.relic, true, 'relicInfo:' + ev.relic)}</div>` : ''}
        ${pending ? '<p class="warn">Ya tienes una maldición de pacto pendiente.</p>' : ''}`;
      foot = `<button class="btn red" data-a="evAct:accept" ${relic && !pending ? '' : 'disabled'}>Aceptar · −3 vidas en el próximo duelo</button>
        <button class="btn gold" data-a="evAct:buyout" ${relic && run.gold >= price ? '' : 'disabled'}>Pagar ${price} oro · Sin maldición</button>` + foot;
    } else if (ev.kind === 'lost_pack') {
      body = `<p class="lead">${esc(ev.desc)}</p>
        <div class="packrow flow-row">${ev.packs.map(id => UI.packHTML(id, { attrs: ` data-a="evAct:pack:${id}"` })).join('')}</div>`;
      foot = `<button class="btn gold" data-a="evAct:gold">Tomar ${icon('coin', '🪙')} ${ev.goldAlt}</button>`;
    } else if (ev.kind === 'rift') {
      const canRisk = run.gold >= ev.riskCost;
      const pending = (run.eventBuff?.sources || [run.eventBuff]).some(b => b?.id === 'rift_ward');
      body = `<p class="lead">${esc(ev.desc)}</p><div class="choices">
        <button class="choice" data-a="evAct:risk" ${canRisk ? '' : 'disabled'}><span>🌀</span><b>Arriesgar ${icon('coin', '🪙')} ${ev.riskCost}</b><p>${canRisk ? `50% ganar +${ev.riskWin} oro · 50% perder ${ev.riskCost} oro.` : `Necesitas al menos ${ev.riskCost} oro.`}</p></button>
        <button class="choice" data-a="evAct:safe"><span>🪙</span><b>Opción segura · +${ev.safeGold} oro</b><p>Aseguras ${ev.safeGold} monedas sin riesgo.</p></button>
        <button class="choice" data-a="evAct:tactical" ${pending ? 'disabled' : ''}><span>🛡️</span><b>Absorber amparo</b><p>${pending ? 'Ya tienes este amparo preparado.' : `+${ev.tacticalLife || 3} vidas iniciales en tu próximo duelo, sin gastar oro.`}</p></button>
      </div>`;
    } else if (ev.kind === 'sanctuary') {
      const trans = evPick.mode === 'transform', gold = ev.removeGold ?? 10;
      const sources = trans ? run.col.filter(e => CARDS[e.id] && CARDS[e.id].type !== 'land') : Run.removableCards(run);
      const choices = trans && evPick.col != null ? Run.eventTransformChoices(run, evPick.col) : [];
      body = `<p class="lead">${esc(ev.desc)}</p>
        <div class="filter-pills">
          <button class="pill ${!trans ? 'on' : ''}" data-a="evMode:remove">Retirar · +${gold} oro</button>
          <button class="pill ${trans ? 'on' : ''}" data-a="evMode:transform">Transformar · Gratis</button>
        </div>
        ${sourceList(sources, 'Sin cartas elegibles sin dejar un hueco en el mazo.')}
        ${trans && evPick.col != null ? `<h4>Elige el reemplazo</h4><div class="cardrow flow-row">${choices.map(offerCard).join('') || '<p class="mute">No hay una opción compatible de esa función o tipo.</p>'}</div>` : ''}`;
      const ready = trans ? choices.includes(evPick.card) : sources.some(e => e.k === evPick.col);
      foot = `<button class="btn gold" data-a="evAct:${evPick.mode}" ${ready ? '' : 'disabled'}>${trans ? 'Transformar carta' : 'Retirar carta'}</button>` + foot;
    } else {
      body = `<p class="lead">${esc(ev.desc)}</p>
        <div class="cardrow flow-row">${(ev.cards || []).map(offerCard).join('') || '<p class="mute">No hay cartas compatibles para ofrecer.</p>'}</div>`;
      foot = `<button class="btn gold" data-a="evAct:take:${evPick.card || ''}" ${evPick.card ? '' : 'disabled'}>Tomar carta</button>` + foot;
    }

    const art = landscapeEventArt.has(ev.kind) && UI.art?.('event.' + ev.kind);
    const illustration = art ? `<figure class="event-landscape"><img src="${esc(art)}" width="1000" height="500" alt="" decoding="async"></figure>` : '';
    screen(`<main class="reward duel-reward compact-flow">${runBar(run)}
      ${flowHeading('rest', esc(ev.title), '')}
      <div class="pad flow-panel">${illustration}${body}</div>
      ${foot ? flowFoot(foot) : ''}
    </main>`, '.duel-reward .pad');
  }
  UI.actions.evSelectCard = id => {
    evPick.card = evPick.card === id ? null : id;
    if (['altar', 'wandering'].includes(App.run.event?.kind)) evPick.page = 0;
    sfx.play('tap'); eventScreen();
  };
  UI.actions.evSelectCol = k => {
    evPick.col = evPick.col === +k ? null : +k;
    if (App.run.event?.kind === 'sanctuary') evPick.card = null;
    sfx.play('tap'); eventScreen();
  };
  UI.actions.evPage = p => { evPick.page = Number(p) || 0; eventScreen(); };
  UI.actions.evToggleMulti = k => {
    const key = +k;
    evPick.multi = Array.isArray(evPick.multi) ? evPick.multi : [];
    const ix = evPick.multi.indexOf(key);
    if (ix >= 0) evPick.multi.splice(ix, 1);
    else if (evPick.multi.length < 10) evPick.multi.push(key);
    sfx.play('tap'); eventScreen();
  };
  UI.actions.evAutoSelect = count => {
    const elig = Run.pulverizeEligible ? Run.pulverizeEligible(App.run) : [];
    evPick.multi = elig.slice(0, Math.min(10, Math.max(8, +count || 8))).map(e => e.k);
    sfx.play('tap'); eventScreen();
  };
  UI.actions.evMode = m => {
    evPick.mode = m === 'transform' ? 'transform' : 'remove';
    evPick.col = evPick.card = null;
    evPick.page = 0;
    sfx.play('tap'); eventScreen();
  };
  UI.actions.evAct = (action, arg) => {
    const run = App.run;
    let actName = action, a1 = arg, a2;
    if (action === 'sacrifice') { a1 = evPick.col; a2 = evPick.card; }
    else if (action === 'trade') { a1 = evPick.card; a2 = evPick.col; }
    else if (action === 'transform') { a1 = evPick.col; a2 = evPick.card; }
    else if (action === 'remove' || action === 'bet') { a1 = evPick.col; }
    else if (action === 'pulverizeBuff' || action === 'pulverizeRarity') {
      actName = 'pulverize';
      a1 = Array.isArray(evPick.multi) ? evPick.multi.slice() : [];
      a2 = action === 'pulverizeRarity' ? 'rarity' : 'buff';
    }
    const res = Run.resolveEvent(run, actName, a1, a2);
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.msg || 'Acción no disponible.'); }
    sfx.play(action === 'skip' ? 'tap' : 'buff');
    App.save();
    if (res.msg) UI.toast(res.msg);
    const dupShadow = action === 'bet' && run.event && run.event.kind === 'shadow_dealer' && run.event.outcome && run.event.outcome.won && run.event.outcome.cardId;
    UI.go();
    if (dupShadow && UI.showDuplicateAnim) {
      UI.showDuplicateAnim([dupShadow], {
        title: 'El Sujeto de las Sombras',
        subtitle: `«Buen trato.» ${CARDS[dupShadow] ? CARDS[dupShadow].name : 'Tu carta'} se ha duplicado.`,
        theme: 'shadow'
      });
    }
  };

  /* ── selector de reliquias especiales: Ticket de ensueño y Rey de los juegos I/II/III ── */
  let rpQuery = '', rpColor = 'all', rpPick = null;
  function relicPickScreen() {
    const run = App.run, p = run.pendingRelicPick;
    if (!p) return UI.go();
    if (p.kind === 'dream_ticket') {
      const q = (rpQuery || '').trim().toLowerCase();
      const all = Object.values(CARDS).filter(d => d && MR.collectible(d) && !d.basic && !d.token && !d.backOf && !d.adventureOf)
        .filter(d => (rpColor === 'all' || (d.el || '').includes(rpColor)) && (!q || (d.name || '').toLowerCase().includes(q)))
        .sort((a, b) => (b.mythic ? 4 : b.r || 1) - (a.mythic ? 4 : a.r || 1) || a.name.localeCompare(b.name));
      const shown = all.slice(0, 60);
      screen(`<main class="reward duel-reward compact-flow">${runBar(run)}
        ${flowHeading('loot', '🎟️ Ticket de ensueño', '<p class="mute">Elige cualquier carta del juego para tu colección. La reliquia se consume.</p>')}
        <div class="pad flow-panel">
          <div style="display:flex;gap:8px;margin-bottom:8px">
            <input id="rp-search" type="search" value="${esc(rpQuery)}" placeholder="Buscar carta por nombre..." style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #444;background:#111;color:#fff">
            <button class="btn small" data-a="rpSearch">Buscar</button>
          </div>
          <div class="filter-pills" style="margin-bottom:10px">
            ${[['all','Todas'],['S','🤍'],['M','💧'],['N','💀'],['F','🔥'],['V','🌳']].map(([k,lbl]) => `<button class="pill ${rpColor === k ? 'on' : ''}" data-a="rpColor:${k}">${lbl}</button>`).join('')}
          </div>
          <p class="mute">Mostrando ${shown.length} de ${all.length} cartas (usa el buscador para encontrar cualquiera).</p>
          <div class="cardrow flow-row">${shown.map(d => UI.cardHTML(d.id, { cls: rpPick === d.id ? 'in' : '', attrs: ` data-a="rpSelect:${d.id}"` })).join('')}</div>
        </div>
        ${flowFoot(`<button class="btn gold" data-a="rpConfirm" ${rpPick ? '' : 'disabled'}>Elegir carta y consumir Ticket</button>`)}
      </main>`, '.duel-reward .pad');
      const inp = $('#rp-search');
      if (inp) inp.onkeydown = e => { if (e.key === 'Enter') { rpQuery = inp.value; relicPickScreen(); } };
      return;
    }
    // king_imprint: Rey de los juegos I, II y III
    const elig = Run.kingEligibleCards ? Run.kingEligibleCards(run, p.maxMv) : [];
    const rel = RELICS[p.relicId] || { name: 'Rey de los juegos' };
    screen(`<main class="reward duel-reward compact-flow">${runBar(run)}
      ${flowHeading('loot', `👑 ${esc(rel.name)}`, `<p class="mute">${p.maxMv >= 99 ? 'Elige cualquier carta de tu colección.' : `Elige una carta de coste ${p.maxMv} o menos de tu colección.`} Quedará impresa en la reliquia y saldrá de tu colección.</p>`)}
      <div class="pad flow-panel">
        <div class="cardrow flow-row">${elig.length ? elig.map(e => UI.cardHTML(e.id, { cls: rpPick === e.k ? 'in' : '', attrs: ` data-a="rpSelect:${e.k}"` })).join('') : '<p class="mute">No tienes cartas elegibles en tu colección ahora mismo.</p>'}</div>
      </div>
      ${flowFoot(elig.length ? `<button class="btn gold" data-a="rpConfirm" ${rpPick != null ? '' : 'disabled'}>Imprimir carta en la reliquia</button>` : '<button class="btn ghost" data-a="rpCancel">Continuar</button>')}
    </main>`, '.duel-reward .pad');
  }
  UI.actions.rpSearch = () => { const inp = $('#rp-search'); rpQuery = inp ? inp.value : ''; relicPickScreen(); };
  UI.actions.rpColor = c => { rpColor = c || 'all'; sfx.play('tap'); relicPickScreen(); };
  UI.actions.rpSelect = val => {
    const p = App.run && App.run.pendingRelicPick;
    const parsed = p && p.kind === 'king_imprint' ? +val : val;
    rpPick = rpPick === parsed ? null : parsed;
    sfx.play('tap'); relicPickScreen();
  };
  UI.actions.rpCancel = () => { if (App.run) App.run.pendingRelicPick = null; rpPick = null; App.save(); UI.go(); };
  UI.actions.rpConfirm = () => {
    const run = App.run, p = run && run.pendingRelicPick;
    if (!p || rpPick == null) return;
    const res = p.kind === 'dream_ticket' ? Run.resolveDreamTicket(run, rpPick) : Run.resolveKingImprint(run, rpPick);
    if (!res.ok) { sfx.play('nope'); return UI.toast(res.reason || 'Error.'); }
    rpPick = null; rpQuery = ''; sfx.play('win'); App.save();
    UI.toast(p.kind === 'dream_ticket'
      ? `🎟️ ${CARDS[res.cardId].name} se une a tu colección.`
      : `👑 ${res.cardName} quedó impresa en tu Rey de los juegos.`);
    UI.go();
  };

  /* ── ruleta de premio: tira de cartas del rival vencido que frena sobre la ganadora ──
   * La carta ya está adjudicada (Run.spin); esto es solo la presentación. Tocar durante el giro lo adelanta. */
  function rouletteScreen() {
    const run = App.run, sp = run.offer.spin, LAPS = 4, N = sp.cards.length * (LAPS + 1), land = sp.cards.length * LAPS + sp.win;
    const slots = Array.from({ length: N }, (_, i) => sp.cards[i % sp.cards.length]);
    screen(`<main id="roulette"><div class="rl-top">${scene('wheel', 'Ruleta de premio', 'Cartas de ' + esc(sp.foe))}<p class="mute">Una de ellas es tuya.</p></div>
      <div class="rl-window"><i class="rl-lights"></i><div class="rl-strip">${slots.map((id, i) => `<div class="rl-slot r${CARDS[id].r}" data-i="${i}">${UI.cardHTML(id)}</div>`).join('')}</div><i class="rl-marker"></i><i class="rl-shade l"></i><i class="rl-shade r"></i></div>
      <div class="rl-bot"><p id="rl-h">Pulsa para girar la ruleta</p><button class="btn gold big" id="rl-go" data-a="rlSpin">${icon('wheel', '🎡')} Girar</button></div></main>`);
    let anim = null, done = false, raf = 0, last = -1;
    const strip = $('.rl-strip'), win = $('.rl-window');
    const step = () => { const sl = strip.children[1] || strip.children[0]; return sl.getBoundingClientRect().left - strip.children[0].getBoundingClientRect().left; };
    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf);
      const node = strip.children[land], r = CARDS[sp.cards[sp.win]].r;
      node.classList.add('win'); win.classList.add('flash');
      sfx.play(r >= 3 ? 'win' : r === 2 ? 'buff' : 'coin'); UI.buzz(r >= 3 ? 60 : 30);
      sparks(node, r >= 3);
      $('#rl-h').innerHTML = `<b>${esc(CARDS[sp.cards[sp.win]].name)}</b> se une a tu colección${Run.inDeck(run, sp.cards[sp.win]) ? ' y a tu mazo' : ''}.`;
      const b = $('#rl-go'); b.textContent = 'Continuar'; b.dataset.a = 'rlDone';
    }
    function sparks(node, gold) {
      const r = node.getBoundingClientRect(), fx = document.createElement('div');
      const pf = UI.art && UI.art(gold ? 'fx.prize_flash' : 'fx.coins_burst');
      if (pf) {
        const im = document.createElement('img'); im.className = 'fx-prize-art ' + (gold ? 'fx-screen' : ''); im.src = pf; im.alt = '';
        im.style.cssText = `left:${r.left + r.width / 2 - 110}px;top:${r.top + r.height / 2 - 110}px;width:220px;height:220px;`;
        document.body.appendChild(im);
        setTimeout(() => im.remove(), 900);
      }
      fx.className = 'pk-burst' + (gold ? ' gold' : ''); fx.style.left = (r.left + r.width / 2) + 'px'; fx.style.top = (r.top + r.height / 2) + 'px';
      for (let i = 0; i < (gold ? 34 : 24); i++) { const d = document.createElement('i'), a = i * 2.39996, dist = 70 + (i % 7) * 26; d.style.setProperty('--dx', Math.cos(a) * dist + 'px'); d.style.setProperty('--dy', Math.sin(a) * dist + 'px'); d.style.animationDelay = (i % 5) * 25 + 'ms'; fx.appendChild(d); }
      $('#roulette').appendChild(fx); setTimeout(() => fx.remove(), 1400);
    }
    UI.actions.rlSpin = () => {
      if (anim) { if (!done) { anim.finish(); } return; }
      const W = step(), first = strip.children[0].getBoundingClientRect(), view = win.getBoundingClientRect();
      const center = view.left + view.width / 2 - first.left, jitter = (UI.hash(String(run.seed)) % 50 - 25) / 100 * first.width * 0.6;
      const end = -(land * W + first.width / 2 - center + jitter);
      $('#rl-go').textContent = 'Toca para detener'; $('#rl-h').textContent = 'Girando…'; win.classList.add('spinning'); sfx.play('attack');
      try { anim = strip.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${end}px)` }], { duration: UI.fast ? 30 : 5200, easing: 'cubic-bezier(.08,.62,.1,1)', fill: 'forwards' }); }
      catch (e) { strip.style.transform = `translateX(${end}px)`; return finish(); }
      const tick = () => {
        const m = new DOMMatrixReadOnly(getComputedStyle(strip).transform), idx = Math.floor((center - m.m41) / W);
        if (idx !== last) { last = idx; sfx.play('tap'); const n = strip.children[idx]; if (n) { n.classList.remove('pass'); void n.offsetWidth; n.classList.add('pass'); } }
        if (!done) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      anim.finished.then(() => { win.classList.remove('spinning'); finish(); });
    };
    UI.actions.rlDone = () => { run.offer.spin.seen = true; App.save(); UI.go(); };
  }

  const dateLabel = timestamp => new Date(timestamp).toLocaleDateString('es-CL');
  function showSummary(entry, history) {
    const hero = (MR.resolveStarter ? MR.resolveStarter(entry.heroId, entry.profileId) : null) || STARTERS[entry.heroId], stats = entry.records, largest = stats.largest;
    const cards = new Map();
    for (const card of entry.deck) cards.set(card.id, { ...card, copies: (cards.get(card.id)?.copies || 0) + 1 });
    const list = [...cards.values()].sort((a, b) => Number(a.land) - Number(b.land) || a.name.localeCompare(b.name));
    const marks = [
      ['Daño al rival', stats.damage || 0], ['Mayor daño de un golpe', stats.bestHit || 0],
      ['Récord de daño en un duelo', stats.bestDuelDamage || 0],
      ['Vidas ganadas', stats.healing || 0], ['Récord de curación en un duelo', stats.bestHealing || 0],
      ['Criatura más grande', largest ? `${largest.p}/${largest.t}` : '—', largest?.name],
      ['Mayor ejército', stats.widest || 0, 'criaturas a la vez'],
      ['Fichas creadas', stats.tokens || 0], ['Hechizos no criatura', stats.spells || 0],
      ['Victoria más rápida', stats.fastestWin || '—', 'turnos'],
      ['Monedas de duelos', stats.duelGold || 0]
    ];
    screen(`<main class="expedition-page run-summary ${entry.won ? 'won' : 'lost'}"${history ? ' data-history' : ''}>
      <header class="bar"><button class="btn ghost" data-a="${history ? 'hallOfFame' : 'home'}">‹ ${history ? 'Salón de la fama' : 'Inicio'}</button><span>${esc(dateLabel(entry.date))}</span></header>
      ${scene(entry.won ? 'run_won' : 'run_lost', esc(entry.hero), entry.won ? 'Expedición completada' : 'Expedición terminada')}
      <section class="summary-lead">${hero ? `<div class="avatar big ${UI.elClass(hero)}">${UI.face(hero)}</div>` : ''}
        <div><h2>${esc(entry.hero)}</h2><p>${entry.foe ? `Venció a ${esc(entry.foe)}` : esc(entry.act)}</p>
        <small>${entry.wins} victorias · ${entry.losses} derrotas · ${entry.turns} turnos</small></div></section>
      <section class="summary-section"><h2>Récords de la expedición</h2><div class="summary-marks">${marks.map(([label, value, detail]) =>
        `<article><strong>${esc(String(value))}</strong><b>${label}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</article>`).join('')}</div></section>
      <section class="summary-section"><h2>Reliquias <small>${entry.relics.length}</small></h2><div class="summary-relics">${entry.relics.map(relic =>
        `<article>${UI.relicIcon(RELICS[relic.id] || { g: '✦' })}<div><b>${esc(relic.name)}</b><small>${esc(relic.text)}</small>${relic.imprintCardId ? `<div style="margin-top:4px"><button class="summary-card" data-a="hallCard:${esc(relic.imprintCardId)}">👑 Impresa: ${esc(relic.imprintCardName || relic.imprintCardId)}</button></div>` : ''}</div></article>`).join('') || '<p class="mute">Sin reliquias.</p>'}</div></section>
      <section class="summary-section"><h2>${entry.won ? 'Mazo ganador' : 'Mazo de la expedición'} <small>${entry.deck.length} cartas</small></h2>
        <ul class="decklist summary-deck">${list.map(card => `<li><b>${card.copies}×</b> ${CARDS[card.id] ? `<button class="summary-card" data-a="hallCard:${esc(card.id)}">${esc(card.name)}</button>` : esc(card.name)}
          ${CARDS[card.id] ? `<span>${card.land ? UI.pips(UI.landMana(CARDS[card.id])) : UI.costHTML(CARDS[card.id].cost)}</span>` : ''}</li>`).join('')}</ul></section>
      ${!history ? '<button class="btn gold big" data-a="home">Volver al inicio</button>' : ''}
    </main>`);
  }
  function endScreen() {
    App.save();
    const run = App.run, entry = run.savedSummary || Run.summary(run);
    sfx.play(entry.won ? 'win' : 'lose');
    showSummary(entry, false);
  }
  UI.actions.hallOfFame = () => {
    if (!App.save()) return;
    detach();
    const entries = readBook().hall;
    screen(`<main class="expedition-page hall-page"><header class="bar"><button class="btn ghost" data-a="home">‹ Inicio</button><h2>Salón de la fama</h2><span></span></header>
      <div class="slot-list">${entries.map((entry, i) => {
        const h = (MR.resolveStarter ? MR.resolveStarter(entry.heroId, entry.profileId) : null) || STARTERS[entry.heroId];
        return `<button class="btn slot-card" data-a="hallEntry:${i}">${h ? `<div class="avatar">${UI.face(h)}</div>` : ''}<div><b>${esc(entry.hero)}</b><small>${esc(dateLabel(entry.date))} · ${entry.wins} victorias · ${entry.deck.length} cartas</small></div><span aria-hidden="true">›</span></button>`;
      }).join('') || '<p class="lead">Tu primera expedición ganada aparecerá aquí.</p>'}</div></main>`);
  };
  UI.actions.hallEntry = i => {
    const entry = readBook().hall[+i];
    if (entry) showSummary(entry, true);
  };
  UI.actions.hallCard = id => { if (CARDS[id]) UI.detail(id); };

  const howtoImg = k => UI.art && UI.art('howto.' + k) ? `<img class="howto-art" src="${UI.art('howto.' + k)}" alt="">` : '';
  UI.actions.howTo = () => UI.modal(`<div class="eyebrow">Guía rápida</div><h2>Cómo se juega</h2><div class="howto">${howtoImg('mana')}
    <p><b>El turno avanza solo.</b> Enderezas, se resuelven los efectos de inicio, robas y pasas a <b>Main 1</b>. Tras el combate llegas a <b>Main 2</b>. La barra del centro muestra la fase y te deja saltar a Combate, Main 2 o Fin.</p>
    ${howtoImg('cast')}<p><b>Jugar cartas.</b> Toca una carta iluminada de tu mano. Las tierras se giran solas para pagar. Puedes tocarlas tú para dejar maná flotando hasta el siguiente paso o fase. Una tierra por turno. Si el hechizo pide objetivo, toca la criatura o el retrato del jugador.</p>
    ${howtoImg('combat')}<p><b>Atacar.</b> Toca tus criaturas en Main 1: avanzan y quedan listas. Confirma con «Atacar». El rival bloquea, se resuelve el daño y pasas a Main 2.</p>
    <p><b>Bloquear.</b> Cuando te ataquen, toca tu criatura y luego al atacante. Confirma con «Bloquear».</p>
    ${howtoImg('stack')}<p><b>Instantáneos.</b> Puedes lanzarlos en tu turno y durante las ventanas de combate, antes de bloquear y antes del daño. También puedes tripular vehículos en esas ventanas.</p>
    <p><b>Sobres.</b> Cada personaje tiene su sobre personal: abres dos al empezar, los élites y jefes sueltan uno y el mercader los vende. Cada sobre trae 5 cartas distintas y la última siempre es poco común o rara.</p>
    <p><b>Puntos y tienda.</b> Cada acción del duelo (invocar, lanzar hechizos, dañar al rival, derrotar criaturas, ganar vidas, poner contadores, crear fichas) suma puntos ✦ con un tope por categoría. Al terminar se convierten en monedas junto con los premios de victoria; si pierdes conservas la mitad. En el mercader puedes refrescar el género pagando un precio que sube con cada uso.</p>
    <p><b>Ver una carta.</b> Mantenla pulsada (o clic derecho).</p>
    ${howtoImg('run')}<p><b>Expedición.</b> Empiezas con 20 cartas. Cada duelo ganado amplía tu mazo en 1 carta (los jefes, en 2) hasta 30. Máximo 4 copias por carta. Las tierras básicas son gratis y van en un <b>mazo de tierras aparte</b> (10 al empezar, hasta 15 cuando el mazo llega a 30): cada turno puedes jugar una tocando el botón del mazo de tierras. Las reliquias son efectos pasivos que duran toda la ruta. Si pierdes un duelo gastas un aliento ♥ y puedes reintentarlo.</p>
    <p class="els">${Object.entries(ELEMENTS).map(([e, v]) => `<span>${UI.pip(e)} ${v.name}</span>`).join('')}<span>${UI.pip('C')} Incoloro</span></p></div><button class="btn gold" data-a="closeModal">Entendido</button>`);
})(window.MR);
