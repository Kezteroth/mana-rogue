/* Enrolar, elecciones simultáneas y costes del lote de Grimgrin. */
(function (MR) {
  'use strict';
  const { CARDS, Duel } = MR, P = Duel.prototype;
  const base = { emit: P.emit, op: P.op, legal: P.legal, kw: P.kw, stats: P.stats, sba: P.sba,
    useAbility: P.useAbility, abilityOK: P.abilityOK, choose: P.chooseExtra };
  const armyId = 'mox41_tok_zombie_army';
  const colorless = { g: 1, c: [] };
  const tag = (a, extra) => ({ k: 'zombi54', a, ...extra });
  const ref = c => ({ uid: c.uid, id: c.id, pl: c.pl, instance: c.instance });
  const option = (c, score) => ({ label: CARDS[c.id].name, id: c.id, value: c.uid, score });
  const battlefieldOption = (g, c, score) => {
    const { p, t } = g.stats(c);
    return { ...option(c, score), label: CARDS[c.id].name + ' · ' + p + '/' + t + (c.tapped ? ' · Girada' : '') };
  };
  const cancel = { label: 'Cancelar', value: null, score: -100 };
  const title = c => CARDS[c.id].name;
  const sources = (g, pl, key) => g.sources(pl).filter(s => s.c && s.d.mech?.[key]).map(s => s.c);
  const enqueue = (g, c, op, it) => g.q.push({ pl: c.pl, src: ref(c), name: title(c), ops: [op], it });
  const allCreatures = g => g.creatures(0).concat(g.creatures(1));

  P.legal = function (pl, d, slot, chosen) {
    const list = base.legal.call(this, pl, d, slot, chosen);
    return this.P(1 - pl).hexproofTurn54 === this.s.turn ? list.filter(uid => uid !== 'P' + (1 - pl)) : list;
  };

  const baronAffects = (g, baron, c) => g.hasType(c, 'Esqueleto') || (baron.uid !== c.uid && g.hasType(c, 'Zombi'));
  P.kw = function (c, k) {
    if (base.kw.call(this, c, k)) return true;
    if (!c || !['deathtouch', 'hexproof', 'menace', 'flying'].includes(k) || this.blanked(c) || !this.isCreature(c)) return false;
    if (k === 'deathtouch') return sources(this, c.pl, 'baron54').some(b => baronAffects(this, b, c));
    return c.token && this.hasType(c, 'Zombi') && sources(this, c.pl, 'herald54').some(s => CARDS[s.id].mech.herald54.includes(k));
  };
  P.stats = function (c) {
    const stats = base.stats.call(this, c);
    if (!this.isCreature(c)) return stats;
    const n = sources(this, c.pl, 'baron54').filter(b => baronAffects(this, b, c)).length;
    return n ? { p: stats.p + n, t: stats.t + n } : stats;
  };

  P.emit = function (event) {
    const result = base.emit.call(this, event);
    if (event.t === 'discard') {
      for (const c of sources(this, event.pl, 'chancellor54')) enqueue(this, c, tag('chancellor'));
    } else if (event.t === 'enter') {
      const c = this.find(event.uid);
      if (c && this.isCreature(c) && this.hasType(c, 'Zombi')) {
        for (const s of this.s.players.flatMap((_, pl) => sources(this, pl, 'noxious54'))) enqueue(this, s, tag('noxious'));
      }
    } else if (event.t === 'attack') {
      const invasions = sources(this, event.pl, 'invasion54');
      if (invasions.length) for (const uid of event.uids) {
        const c = this.find(uid);
        if (c?.token && this.hasType(c, 'Zombi') && this.stats(c).p >= 6) {
          for (const source of invasions) enqueue(this, source, tag('lifelink'), ref(c));
        }
      }
    }
    return result;
  };

  function finishAmass(g, pl, c, n) {
    if (!c || c.pl !== pl || !g.hasType(c, 'Ejército')) return;
    if (!g.hasType(c, 'Zombi')) c.extraTypes = (c.extraTypes || []).concat('Zombi');
    g.addCounters(c, n);
  }
  function amass(g, pl, name, n) {
    let armies = g.creatures(pl).filter(c => g.hasType(c, 'Ejército'));
    const created = !armies.length;
    if (created) armies = g.createTokens(pl, armyId, 1).filter(c => c && g.hasType(c, 'Ejército'));
    if (armies.length < 2) finishAmass(g, pl, armies[0], n);
    else g.ask(pl, name, 'Elige qué Ejército recibe los contadores de Enrolar.', { kind: 'z54Army', created, n },
      armies.map(c => battlefieldOption(g, c, g.stats(c).p)));
  }
  P.sba = function () {
    // Cuando se duplican las fichas 0/0, Enrolar aún está resolviéndose durante la elección.
    if (this.s.pending?.action?.kind === 'z54Army' && this.s.pending.action.created) return;
    return base.sba.call(this);
  };

  function selectSacrifice(g, action) {
    while (action.order.length) {
      const side = action.order.shift(), own = g.creatures(side);
      if (!own.length) continue;
      if (own.length === 1) { action.picks.push(ref(own[0])); continue; }
      g.ask(side, 'Fleshbag Marauder', 'Elige una criatura que controlas para sacrificar.', action,
        own.map(c => battlefieldOption(g, c, (c.token ? 15 : 5) - g.stats(c).p - g.stats(c).t)));
      return;
    }
    const victims = action.picks.map(c => g.current(c)).filter(Boolean);
    if (victims.length) g.sacrifice(victims);
  }

  P.op = function (o, ctx) {
    if (o.k !== 'zombi54') return base.op.call(this, o, ctx);
    const pl = ctx.pl, name = title(ctx.src);
    switch (o.a) {
      case 'amass': amass(this, pl, name, o.n); return;
      case 'fleshbag': selectSacrifice(this, { kind: 'z54Sacrifice', order: [this.s.active, 1 - this.s.active], picks: [] }); return;
      case 'merchant': {
        const before = this.P(1 - pl).life;
        this.lose(1 - pl, this.devotion(pl, 'N'));
        const lost = before - this.P(1 - pl).life;
        if (lost > 0) this.gain(pl, lost);
        return;
      }
      case 'menaceAll':
        for (const c of allCreatures(this)) if (this.hasType(c, 'Zombi')) c.tkw.push('menace');
        return;
      case 'plating':
        this.P(pl).hexproofTurn54 = this.s.turn;
        for (const c of this.P(pl).field) c.tkw.push('hexproof');
        return;
      case 'noxious':
        for (const c of allCreatures(this)) if (!this.hasType(c, 'Zombi')) { c.tp--; c.tt--; }
        return;
      case 'chancellor':
        if (this.payment(pl, colorless) !== null) this.ask(pl, name, '¿Pagar {1} para Enrolar Zombis 2?',
          { kind: 'z54Chancellor', name }, [{ label: 'Pagar {1}', value: true, score: 6 }, { label: 'No pagar', value: false, score: 0 }]);
        return;
      case 'lifelink': {
        const c = this.current(ctx.it);
        if (c) c.tkw.push('lifelink');
        return;
      }
      case 'minusCounters': {
        const c = this.find(ctx.targets[0]);
        if (c?.pl === pl && this.isCreature(c)) {
          const doubles = this.seasons(pl, 'doubleCounters');
          this.addCounters(c, -2 * 2 ** doubles);
        }
        return;
      }
    }
  };

  function paymentChoices(g, pl, kind) {
    return kind === 'grave' ? g.P(pl).grave.filter(c => CARDS[c.id]?.type === 'creature') : g.zombies(pl).filter(c => !c.tapped);
  }
  P.abilityOK = function (c, a, k) {
    if (a?.payment54 && paymentChoices(this, c.pl, a.payment54).length < (a.payment54 === 'zombies' ? 3 : 1)) return false;
    return base.abilityOK.call(this, c, a, k);
  };
  function askPayment(g, c, action) {
    const a = g.abilities(c)[action.k], grave = a.payment54 === 'grave';
    g.ask(c.pl, title(c), grave ? 'Elige la carta de criatura que vas a exiliar de tu cementerio.' : `Elige qué Zombi girar (${action.picks.length + 1}/3).`, action,
      paymentChoices(g, c.pl, a.payment54).filter(x => !action.picks.includes(x.uid))
        .map(x => grave ? option(x, 5) : battlefieldOption(g, x, 10 - g.stats(x).p)).concat(cancel));
  }
  P.useAbility = function (pl, source, k, ...rest) {
    const c = this.current(source), a = c && this.abilities(c)[k];
    if (!a?.payment54) return base.useAbility.call(this, pl, source, k, ...rest);
    if (pl !== c.pl || this.blanked(c) || !this.abilityOK(c, a, k)) return false;
    askPayment(this, c, { kind: 'z54Payment', source: ref(c), k, picks: [] });
    return true;
  };
  function choosePayment(g, pl, action, value) {
    const c = g.current(action.source), a = c && g.abilities(c)[action.k];
    if (value == null || !a?.payment54 || pl !== c.pl || g.blanked(c) || !g.abilityOK(c, a, action.k)) return;
    const ids = action.picks.concat(value), choices = paymentChoices(g, pl, a.payment54);
    if (new Set(ids).size !== ids.length || ids.some(id => !choices.some(x => x.uid === id))) return;
    const grave = a.payment54 === 'grave';
    if (!grave && ids.length < 3) {
      action.picks = ids;
      askPayment(g, c, action);
      return;
    }
    if (!g.pay(pl, g.abilityCost(c, a))) return;
    if (grave) {
      const p = g.P(pl), ix = p.grave.findIndex(x => x.uid === value);
      const [card] = p.grave.splice(ix, 1);
      p.exile.push(card);
      g.emit({ t: 'exile', pl, uid: value, id: card.id });
    } else {
      for (const uid of ids) {
        g.find(uid).tapped = true;
        g.emit({ t: 'tap', uid });
      }
    }
    g.q.push({ pl, src: ref(c), name: title(c), ops: a.ops });
  }

  P.chooseExtra = function (i, inner) {
    const q = this.s.pending, action = q?.action;
    if (!action?.kind?.startsWith('z54')) return base.choose.call(this, i, inner);
    const choice = q.choices[i];
    if (!choice || choice.disabled) return false;
    this.s.pending = null;
    const pl = q.pl, value = choice.value;
    switch (action.kind) {
      case 'z54Army': finishAmass(this, pl, this.find(value), action.n); break;
      case 'z54Sacrifice': {
        const c = this.find(value);
        if (c?.pl === pl && this.isCreature(c)) action.picks.push(ref(c));
        selectSacrifice(this, action);
        break;
      }
      case 'z54Chancellor': if (value && this.pay(pl, colorless)) amass(this, pl, action.name, 2); break;
      case 'z54Payment': choosePayment(this, pl, action, value); break;
    }
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
