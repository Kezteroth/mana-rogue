/* Piloto del Acto I: una sola ayuda gratis al preparar el primer duelo con Smaug. */
(function (MR) {
  'use strict';
  const { Run, CARDS, PACKS, STARTERS } = MR;
  const STATE = 'alivioSmaug102';
  const bossId = 'smaug';
  // El simulador puede desactivar el piloto para el control A/B; la app lo tiene activo.
  Run.alivioSmaugEnabled = true;

  function eligible(run, id) {
    return Run.alivioSmaugEnabled && run?.rush === true && run.state === 'map'
      && run.map?.act === 0 && !run[STATE] && run.hearts > 0
      && MR.BOSSES[0]?.id === bossId && Run.available(run).includes(id)
      && Run.node(run, id)?.type === 'boss' && Run.deckValid(run);
  }

  const colorsOf = d => MR.cardColorsOf
    ? MR.cardColorsOf(d) : [...new Set(String(d.el || '').split('').filter(c => 'SMNFV'.includes(c)))];
  const tribesOf = d => String(d.sub || '').toLowerCase().split(/[\s,·/]+/).filter(Boolean);

  // Una tierra solo puede pagar un símbolo. Tratamos un híbrido como alternativas,
  // exactamente igual que Duel.payment; no contamos criaturas/tesoros hipotéticos.
  Run.hasManaForAlivio102 = function (run, card) {
    const ids = Run.landDeckIds(run);
    const sources = ids.map(id => CARDS[id]).filter(d => d?.type === 'land')
      .map(d => d.tainted ? 'C' : (d.el || 'C') + (d.painland || d.painLand20 ? 'C' : ''));
    const printed = MR.parseCost(card.cost || '');
    const symbols = (card.hybridCost || printed.c).map(pip => [].concat(pip));
    if (symbols.some(pip => pip.includes('X')) || sources.length < printed.g + symbols.length) return false;
    const used = new Set();
    function match(i) {
      if (i === symbols.length) return true;
      for (let k = 0; k < sources.length; k++) {
        if (used.has(k) || !symbols[i].some(color => sources[k].includes(color))) continue;
        used.add(k);
        if (match(i + 1)) return true;
        used.delete(k);
      }
      return false;
    }
    return match(0);
  };

  function pickCard(run) {
    const deck = Run.deckIds(run).map(id => CARDS[id]).filter(d => d && d.type !== 'land');
    const starter = MR.activeStarter?.(run) || STARTERS[run.starter];
    const pack = starter && PACKS[starter.pack];
    const lists = pack && MR.packLists(pack);
    const own = new Set(lists ? lists.common.concat(lists.rare) : []);
    const colors = new Set(deck.flatMap(colorsOf));
    // Un mazo incoloro real busca ayuda incolora; no heredamos los colores del personaje.
    const tribes = new Map();
    for (const d of deck) for (const sub of tribesOf(d)) tribes.set(sub, (tribes.get(sub) || 0) + 1);
    const held = new Map();
    for (const { id } of run.col) held.set(id, (held.get(id) || 0) + 1);
    const wantsCreature = deck.filter(d => d.type === 'creature').length < deck.length * 0.55;
    const maxCopies = Run.maxCopies ? Run.maxCopies(run) : Run.COPIES;
    let best = null;
    for (const d of Object.values(CARDS)) {
      if (!d?.id || d.type === 'land' || d.token || d.backOf || d.adventureOf || d.legendary
          || d.mythic || (d.r || 1) > 2 || !MR.collectible(d)) continue;
      if (d.exclusive && !own.has(d.id)) continue;
      if (own.has(d.id) && Run.tierOf(d.id, pack) === 'premium') continue;
      const count = held.get(d.id) || 0;
      if (count >= maxCopies) continue;
      const cs = colorsOf(d);
      const cost = MR.parseCost(d.cost || '');
      const symbols = (d.hybridCost || cost.c).map(pip => [].concat(pip));
      // No ensanchar la identidad del mazo: un híbrido comparte rol si una alternativa encaja.
      if (!symbols.every(pip => pip.some(c => colors.has(c) || c === 'C'))) continue;
      const mv = cost.g + symbols.length;
      if (mv < 1 || mv > 4 || !Run.hasManaForAlivio102(run, d)) continue;
      const removal = !!MR.isRemoval?.(d);
      const tribe = Math.min(4, Math.max(0, ...tribesOf(d).map(t => tribes.get(t) || 0)));
      const ownRole = own.has(d.id);
      // Apoyo de curva, tribu y rol, no una rara gratis. Los desempates no consumen RNG de la run.
      const score = 4 * ownRole + 2 * removal + 1.5 * tribe + 2 * (d.type === 'creature' && wantsCreature)
        + (d.r === 2 ? 1 : 0) + Math.min(cs.filter(c => colors.has(c)).length, 2) - Math.abs(2.5 - mv) - count;
      if (!best || score > best.score || (score === best.score && d.id < best.id)) best = { id: d.id, score };
    }
    return best?.id || null;
  }

  Run.alivioSmaug = function (run, id) {
    if (!eligible(run, id)) return null;
    const heal = run.hearts < run.heartsMax;
    const card = pickCard(run);
    // Incluso sin opciones útiles se recuerda que ya se intentó el duelo, pero no se interrumpe al jugador.
    return { heal, card };
  };

  Run.takeAlivioSmaug = function (run, id, choice) {
    const offer = Run.alivioSmaug(run, id);
    if (!offer) return null;
    if (choice === 'heal') {
      if (!offer.heal) return null;
      run.hearts++;
    } else if (choice === 'card') {
      if (!offer.card) return null;
      Run.addCard(run, offer.card);
    } else if (choice !== 'skip') return null;
    // Estado normal de la run: viaja con el guardado y no se revierte si se vuelve al mapa o se pierde.
    return run[STATE] = { choice, card: choice === 'card' ? offer.card : null };
  };

  const enter = Run.enter;
  Run.enter = function (run, id) {
    const offer = Run.alivioSmaug(run, id);
    if (offer && (offer.heal || offer.card)) return false;
    const started = enter.apply(this, arguments);
    if (started && offer) run[STATE] = { choice: 'skip', card: null };
    return started;
  };
})(typeof window !== 'undefined' ? window.MR : require('./ns.js'));
