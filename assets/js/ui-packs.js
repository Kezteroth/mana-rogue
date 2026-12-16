/* Mana Rogue — sobres: aspecto, visor de contenido y animación de apertura.
 * Solo presentación: las cartas ya están adjudicadas y guardadas (Run.grantPack) antes de abrir este teatro,
 * así que cerrar la app a mitad de la animación no pierde ni duplica nada.
 */
(function (MR) {
  'use strict';
  const { CARDS, PACKS, Run, UI } = MR;
  const $ = UI.$, esc = UI.esc, sfx = UI.sfx;

  const personalArt = { pk_grimgrin: 'grimgrin' };
  const FRONT_ART_PACKS = new Set(['c1','c2','c3','c4','c5','c6','c7','c8','c9','c10','c11','c12','c13','c14','c15','c16','c17','c18','c19','c20','c21']);
  UI.packCover = (pack) => {
    if (pack && FRONT_ART_PACKS.has(pack.id)) {
      return `art/packs/${pack.id}.webp`;
    }
    const key = personalArt[pack.id] || (pack.mono ? 'mono_' + pack.id.split('_').at(-1).toLowerCase() : '');
    return UI.mtrArt(key) || pack.coverImage;
  };
  UI.packThumb = pack => {
    const cover = UI.packCover(pack, false);
    return cover ? `<img class="pack-thumb" src="${esc(cover)}" alt="">` : UI.face(pack);
  };
  UI.packHTML = function (id, o) {
    o = o || {}; const p = PACKS[id];
    const cover = UI.packCover(p, !!o.openArt);
    const sparks = o.openArt ? '<span class="pk-glare" aria-hidden="true"></span><span class="pk-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' : '';
    if (cover) return `<div class="pack has-cover ${UI.elClass(p)} ${o.cls || ''}" role="img" aria-label="${esc(p.name + ' · ' + (p.sub || p.size + ' cartas'))}"${o.attrs || ''}><img class="pack-cover" src="${esc(cover)}" alt="${esc(p.name)}" draggable="false" decoding="async"><i class="pk-shine" aria-hidden="true"></i>${sparks}</div>`;
    return `<div class="pack ${UI.elClass(p)} ${o.cls || ''}" style="${UI.artStyle({ id, el: p.el || '' })}"${o.attrs || ''}><i class="pk-shine"></i><span class="pk-g">${UI.face(p)}</span><b>${esc(p.name)}</b><small>${esc(p.sub || p.size + ' cartas')}</small><em>${UI.pips(p.el || '')}</em></div>`;
  };
  const line = (id,p) => `<li><b class="r${MR.packRarity(p,id).r}${MR.packRarity(p,id).mythic ? ' myth' : ''}">◆</b> ${esc(CARDS[id].name)} <span>${CARDS[id].type === 'land' ? UI.pips(UI.landMana(CARDS[id])) : UI.costHTML(CARDS[id].cost)}</span></li>`;
  UI.actions.packInfo = id => {
    const p = PACKS[id], o = Run.packOdds(id), renderLine = cid => line(cid,p), byName = (a, b) => CARDS[a].name.localeCompare(CARDS[b].name);
    const g = o.groups, pend = MR.packPending(p);
    const n = tier => (o.slots.find(([key]) => key === tier) || [0, 0])[1];
    const count = o.slots
      ? `<b>${n('common')} comunes</b>, <b>${n('uncommon')} poco comunes</b> y <b>1 rara o mítica</b>.`
      : `${o.size - 1} comunes o poco comunes y <b>1 rara o mítica</b>.`;
    const bonus = o.extraPremium ? `<p>En el <b>${Math.round(o.extraPremium * 100)} %</b> de las aperturas, una ${o.slots ? 'común' : 'común o poco común'} se sustituye por una segunda rara o mítica.</p>` : '';
    const mythics = g.premium.filter(cid => MR.packRarity(p, cid).mythic);
    const rares = g.premium.filter(cid => !MR.packRarity(p, cid).mythic);
    const list = (title, ids) => `<h4>${title} · ${ids.length}</h4><ul class="decklist">${ids.slice().sort(byName).map(renderLine).join('')}</ul>`;
    UI.modal(`<div class="packrow">${UI.packHTML(id)}</div><div class="eyebrow">Sobre${p.personal ? ' personal' : ''}</div><h2>${esc(p.name)}</h2>
      ${p.names ? `<p><b>${g.common.length + g.uncommon.length + g.premium.length} de ${p.names.length} cartas disponibles.</b></p>` : ''}
      <p>${o.size} cartas distintas por sobre. Apertura habitual: ${count}</p>${bonus}
      ${mythics.length ? `<p>Sin contar las copias que ya tienes, la última carta es mítica el ${Math.round(o.mythic * 100)} % de las veces.</p>` : ''}
      ${list('Míticas', mythics)}${list('Raras', rares)}${list('Poco comunes', g.uncommon)}${list('Comunes', g.common)}
      ${pend.length ? `<h4>Pendientes de incorporar · ${pend.length} de ${p.names.length}</h4><ul class="decklist pending">${pend.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`);
  };

  /* Teatro de apertura. list: [{pack, cards:[ids], fresh:[bool]}]; done() al terminar. */
  UI.openPacks = function (list, done) {
    UI.stopDuel(); UI.closeModal();
    let idx = 0, timers = [], stage = 'closed', shown = 0, summaryRestore = null, completed = false;
    const later = (fn, ms) => timers.push(setTimeout(() => {
      if ($('#theatre') === view) fn();
    }, ms * (UI.fast ? 0.03 : UI.tf())));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const cur = () => list[idx];
    $('#app').innerHTML = `<main id="theatre"><div class="th-top"><div class="eyebrow" id="th-n"></div><h1 id="th-t"></h1></div><div id="th-stage"></div><div class="th-bot"><p id="th-h" class="mute"></p><button class="btn gold big" id="th-open" data-a="thTap">Abrir sobre</button><button class="btn ghost" id="th-skip" data-a="thSkip" hidden>Saltar animación</button><button class="btn gold big" id="th-go" data-a="thNext" hidden></button><button class="btn small" id="th-loot" data-a="thLoot" hidden>Revisar lote</button><button class="btn small" id="th-back" data-a="thLootBack" hidden>Volver a los sobres</button><button class="btn gold big" id="th-accept" data-a="thLootDone" hidden>Continuar con el botín</button></div></main>`;
    const view = $('#theatre');
    const reduceMotion = UI.fast || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const remaining = () => list.slice(idx);
    const canReview = () => !!Run.lootOverview && remaining().reduce((n,p)=>n+(p.cards?.length||0),0)>=9;
    const finishOnce = () => {
      if (completed) return;
      completed = true; clear(); done();
    };
    const summaryRow = (row, hint) =>
      `<button type="button" class="loot-row" data-a="thLootCard:${esc(row.id)}">
        <span class="loot-name">${esc(CARDS[row.id].name)}${hint ? '<small>'+esc(hint)+'</small>' : ''}</span>
        <span class="loot-count">${row.fresh ? '<small class="loot-new">Nueva</small>' : ''} <b>×${row.count}</b></span>
      </button>`;
    UI.actions.thLoot = () => {
      if ((stage !== 'closed' && stage !== 'done') || !canReview()) return;
      const stageEl = $('#th-stage'), n = $('#th-n'), t = $('#th-t'), h = $('#th-h');
      const controls = ['th-open','th-skip','th-go','th-loot'];
      summaryRestore = { stage, stageEl, nodes: [...stageEl.childNodes], header:[n.textContent,t.textContent,h.textContent],
        hidden: controls.map(id=>$('#'+id).hidden) };
      stage = 'loot';
      const { items, picks } = Run.lootOverview(MR.App?.run, remaining());
      n.textContent = 'Resumen del botín'; t.textContent = 'Revisa las cartas del lote';
      h.textContent = 'Ya están en tu colección. Nada se añade al mazo automáticamente.';
      for (const id of controls) $('#'+id).hidden = true;
      $('#th-back').hidden = false; $('#th-accept').hidden = false;
      const newCount = items.filter(row=>row.fresh).length, totals = items.reduce((acc,row)=>acc+row.count,0);
      stageEl.innerHTML = `<section class="loot-summary" aria-label="Resumen de cartas" tabindex="0">
        <p class="mute">${totals} cartas · ${newCount} nuevas · copias agrupadas</p>
        ${picks.length ? `<h2>Hasta tres cartas que vale la pena mirar</h2><div class="loot-list">${picks.map(row=>summaryRow(row,row.why)).join('')}</div>` : ''}
        <h2>Todas las cartas</h2><div class="loot-list">${items.map(row=>summaryRow(row,'')).join('')}</div>
      </section>`;
      stageEl.querySelector('.loot-summary')?.focus();
    };
    UI.actions.thLootCard = id => {
      if (stage === 'loot' && CARDS[id]) UI.detail(id);
    };
    UI.actions.thLootBack = () => {
      if (stage !== 'loot' || !summaryRestore) return;
      const keep = summaryRestore; summaryRestore = null; stage = keep.stage;
      keep.stageEl.replaceChildren(...keep.nodes);
      ['th-n','th-t','th-h'].forEach((id,i)=>$('#'+id).textContent=keep.header[i]);
      ['th-open','th-skip','th-go','th-loot'].forEach((id,i)=>$('#'+id).hidden=keep.hidden[i]);
      $('#th-back').hidden = true; $('#th-accept').hidden = true;
      $('#th-loot').focus();
    };
    UI.actions.thLootDone = () => { if (stage === 'loot') { stage='finished'; summaryRestore=null; finishOnce(); } };

    function bindPack(target, model) {
      let drag = null, blockClick = false;
      const clamp = n => Math.max(-1, Math.min(1, n));
      const tilt = (x, y) => {
        model.style.setProperty('--rx', (6 - y * 19).toFixed(1) + 'deg');
        model.style.setProperty('--ry', (x * 34).toFixed(1) + 'deg');
        model.style.setProperty('--rz', (x * 4).toFixed(1) + 'deg');
        model.style.setProperty('--px', ((x + 1) * 50).toFixed(1) + '%');
        model.style.setProperty('--py', ((y + 1) * 50).toFixed(1) + '%');
        model.classList.add('tilting');
      };
      const center = () => {
        model.classList.remove('tilting', 'dragging');
        for (const key of ['--rx', '--ry', '--rz', '--px', '--py']) model.style.removeProperty(key);
      };
      target.addEventListener('click', e => {
        if (blockClick || stage !== 'closed') { e.preventDefault(); return; }
        rip();
      });
      if (reduceMotion) return;
      target.classList.add('can-tilt');
      target.addEventListener('pointerdown', e => {
        if (stage !== 'closed' || drag || e.isPrimary === false || e.button !== 0) return;
        blockClick = false;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rect: target.getBoundingClientRect(), moved: false };
        target.setPointerCapture?.(e.pointerId);
      });
      target.addEventListener('pointermove', e => {
        if (stage !== 'closed') return;
        if (drag) {
          if (drag.id !== e.pointerId) return;
          const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
          if (!drag.moved && Math.hypot(dx, dy) < 9) return;
          drag.moved = true;
          model.classList.add('dragging');
          tilt(clamp(dx / Math.max(32, drag.rect.width * .45)), clamp(dy / Math.max(32, drag.rect.height * .35)));
        } else if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
          const b = target.getBoundingClientRect();
          tilt(clamp(2 * (e.clientX - b.left) / Math.max(1, b.width) - 1),
            clamp(2 * (e.clientY - b.top) / Math.max(1, b.height) - 1));
        }
      });
      const finish = e => {
        if (!drag || drag.id !== e.pointerId) return;
        blockClick = drag.moved || e.type !== 'pointerup';
        drag = null;
        if (target.hasPointerCapture?.(e.pointerId)) target.releasePointerCapture(e.pointerId);
        center();
      };
      target.addEventListener('pointerup', finish);
      target.addEventListener('pointercancel', finish);
      target.addEventListener('lostpointercapture', finish);
      target.addEventListener('pointerleave', () => { if (!drag) center(); });
    }

    function closed() {
      stage = 'closed'; shown = 0; clear();
      const p = PACKS[cur().pack];
      const cover = UI.packCover(p);
      $('#th-n').textContent = list.length > 1 ? `Sobre ${idx + 1} de ${list.length}` : 'Sobre';
      $('#th-t').textContent = cur().star ? 'Tu carta inicial · ' + p.name : p.name;
      $('#th-h').textContent = reduceMotion ? 'Pulsa Abrir sobre' : 'Mueve el mouse o arrastra el sobre para inclinarlo';
      $('#th-open').hidden = false; $('#th-go').hidden = true; $('#th-skip').hidden = true; $('#th-loot').hidden = !canReview();
      const cardBacks = [0, 1, 2].map(k => `<div class="pk3d-card c${k}">${UI.backHTML('big')}</div>`).join('');
      const face = cover
        ? `<img class="pk3d-img" src="${esc(cover)}" alt="" draggable="false">`
        : UI.packHTML(cur().pack, { cls: 'pk3d-fallback' });
      const depth = cover ? [3, 2, 1].map(k =>
        `<div class="pk3d-depth d${k}" aria-hidden="true">${face}</div>`).join('') : '';
      $('#th-stage').innerHTML = `<div class="th-pack pk3d-scene">
        <div class="pk3d-target">
          <div class="pk3d-model ${UI.elClass(p)}" role="img" aria-label="${esc(p.name)}">
            <div class="pk3d-shadow" aria-hidden="true"></div>
            ${depth}
            <i class="pk3d-edge left" aria-hidden="true"></i><i class="pk3d-edge right" aria-hidden="true"></i>
            <div class="pk3d-slit-glow" aria-hidden="true"></div>
            <div class="pk3d-riser" aria-hidden="true">${cardBacks}</div>
            <div class="pk3d-body" aria-hidden="true">${face}</div>
            <div class="pk3d-top" aria-hidden="true">${face}</div>
            <i class="pk3d-lip" aria-hidden="true"></i>
            <div class="pk3d-seam" aria-hidden="true"></div>
          </div>
        </div></div>`;
      bindPack($('#th-stage .pk3d-target'), $('#th-stage .pk3d-model'));
    }
    function rip() {
      if (stage !== 'closed') return;
      stage = 'ripping'; $('#th-open').hidden = true; $('#th-skip').hidden = false; $('#th-loot').hidden = true;
      $('#th-h').textContent = 'Abriendo el sobre…'; sfx.play('attack'); UI.buzz(25);
      const model = $('#th-stage .pk3d-model');
      model.classList.remove('tilting', 'dragging');
      model.classList.add('ripping');
      const sh = !reduceMotion && UI.art && UI.art('fx.pack_shreds');
      if (sh) {
        const im = document.createElement('img'); im.className = 'pk3d-shreds'; im.src = sh; im.alt = '';
        model.appendChild(im);
        later(() => im.remove(), 880);
      }
      burst();
      later(() => { model.classList.add('rising'); sfx.play('draw'); }, 220);
      later(() => deal(true), 920);
    }
    function deal(animated) {
      stage = 'dealing';
      const c = cur(), pack = PACKS[c.pack];
      const rarityNames = { 1: 'Común', 2: 'Poco común', 3: 'Rara' };
      const cards = c.cards.map((id, i) => {
        const rarity = MR.packRarity(pack, id);
        const label = rarity.mythic ? 'Mítica' : rarityNames[rarity.r];
        const gem = UI.rarityGem ? UI.rarityGem(rarity) : '';
        const haloKey = rarity.mythic ? 'fx.halo_mythic' : rarity.r >= 3 ? 'fx.halo_rare' : rarity.r === 2 ? 'fx.halo_uncommon' : null;
        const haloCls = rarity.mythic ? 'pack-halo-mythic' : rarity.r >= 3 ? 'pack-halo-rare' : rarity.r === 2 ? 'pack-halo-uncommon' : '';
        const halo = haloKey && UI.art && UI.art(haloKey) ? `<img class="pack-halo ${haloCls}" src="${UI.art(haloKey)}" alt="">` : (haloCls ? `<span class="pack-halo ${haloCls}" aria-hidden="true"></span>` : '');
        const extra = `<span class="pack-rarity">${gem}${label}</span>` + (c.fresh[i] ? '<span class="new">NUEVA</span>' : '');
        return `<div class="flip r${rarity.r}${rarity.mythic ? ' myth' : ''}">${halo}<div class="flip-in"><div class="f-back">${UI.backHTML('big')}</div><div class="f-front" aria-hidden="true">${UI.cardHTML(id, { rarity, extra })}</div></div></div>`;
      }).join('');
      $('#th-stage').innerHTML = `<div class="th-cards" role="region" aria-label="Cartas del sobre">${cards}</div>`;
      $('#th-h').textContent = 'Revelando las cartas…';
      sfx.play('draw');
      if (!c.cards.length) finish();
      else if (animated) revealNext(0);
    }
    function centerCard(i, smooth) {
      const strip = $('#th-stage .th-cards'), card = strip.children[i];
      if (!card) return;
      const left = card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
      if (strip.scrollTo) strip.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
      else strip.scrollLeft = left;
    }
    function revealNext(i) {
      const card = $('#th-stage .th-cards').children[i];
      centerCard(i, i > 0 && !reduceMotion);
      later(() => {
        flip(i, true);
        if (stage === 'dealing') later(() => revealNext(i + 1), card.classList.contains('r3') ? 720 : 485);
      }, i && !reduceMotion ? 340 : 200);
    }
    function flip(i, animated) {
      const n = $('#th-stage .th-cards').children[i];
      if (!n || n.classList.contains('on')) return;
      n.classList.add('on');
      n.querySelector('.f-front').removeAttribute('aria-hidden');
      shown++;
      if (animated) {
        const r = MR.packRarity(PACKS[cur().pack], cur().cards[i]).r;
        $('#th-h').textContent = `${shown} de ${cur().cards.length} · Revelando cartas`;
        if (r >= 3) { sfx.play('win'); UI.buzz(40); }
        else sfx.play(r === 2 ? 'buff' : 'tap');
      }
      if (shown >= cur().cards.length) finish();
    }
    function finish() {
      stage = 'done'; clear(); $('#th-skip').hidden = true;
      const strip = $('#th-stage .th-cards');
      strip.classList.add('review');
      strip.tabIndex = 0;
      const fresh = cur().fresh.filter(Boolean).length;
      const newCards = fresh ? `${fresh} carta${fresh > 1 ? 's nuevas' : ' nueva'}` : 'Copias adicionales';
      const review = cur().cards.length > 1 ? 'Desliza para revisar las cartas.' : 'Mantén pulsada la carta para verla.';
      $('#th-h').textContent = `${newCards} · ${review}`;
      const b = $('#th-go'); b.hidden = false; b.textContent = idx < list.length - 1 ? 'Siguiente sobre' : 'Continuar'; $('#th-loot').hidden = !canReview();
    }
    // Chispas solo al rasgar el envoltorio, no al revelar la carta.
    function burst() {
      if (reduceMotion) return;
      const host = $('#theatre'), r = $('#th-stage').getBoundingClientRect(), fx = document.createElement('div');
      fx.className = 'pk-burst'; fx.style.left = (r.left + r.width / 2) + 'px'; fx.style.top = (r.top + r.height / 2) + 'px';
      for (let i = 0; i < 30; i++) { const d = document.createElement('i'), a = i * 2.39996, dist = 60 + (i % 7) * 24; d.style.setProperty('--dx', Math.cos(a) * dist + 'px'); d.style.setProperty('--dy', Math.sin(a) * dist + 'px'); d.style.animationDelay = (i % 5) * 25 + 'ms'; fx.appendChild(d); }
      host.appendChild(fx); setTimeout(() => fx.remove(), 1300 * UI.tf());
    }
    UI.actions.thSkip = () => {
      if (stage !== 'ripping' && stage !== 'dealing') return;
      clear();
      if (stage === 'ripping') deal(false);
      if (stage === 'done') return;
      $('#th-stage .th-cards').classList.add('skipped');
      cur().cards.forEach((_, i) => flip(i, false));
      centerCard(cur().cards.length - 1, false);
    };
    UI.actions.thTap = rip;
    UI.actions.thNext = () => { if (stage !== 'done') return; sfx.play('tap'); if (idx < list.length - 1) { idx++; closed(); } else { stage='finished'; finishOnce(); } };
    closed();
  };
})(window.MR);
