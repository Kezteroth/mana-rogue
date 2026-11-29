/* Selecciones y cambios de zona de las cartas de la v0.2.52. */
(function (MR) {
  'use strict';
  const { CARDS, Duel, ELEMENTS } = MR, P = Duel.prototype;
  const base = {
    op: P.op, choose: P.chooseExtra, legal: P.legal, useAbility: P.useAbility, abilityOK: P.abilityOK,
    die: P.die, exile: P.exileFromPlay, cleanup: P.cleanup, emit: P.emit, filter: P.filterMatch,
    sendSpellAway: P.sendSpellAway
  };
  const ref = c => ({ uid: c.uid, instance: c.instance });
  const option = (c, score = 5) => ({ label: CARDS[c.id].name, id: c.id, value: c.uid, score });
  const decline = label => ({ label, value: null, score: -1 });
  const food = (g, pl) => g.P(pl).field.filter(c => g.isFood(c));
  const spellNames = { giant: 'Giant Opportunity', draw: 'Peregrin Took', mana: 'Gilded Goose' };

  function selectFood(g, pl, action) {
    const { count, picked, effect } = action;
    const choices = food(g, pl).filter(c => !picked.some(x => x.uid === c.uid)).map(c => option(c, c.tapped ? 7 : 5));
    const cancel = effect === 'giant' ? 'Crear tres Comidas' : 'Cancelar';
    g.ask(pl, spellNames[effect], 'Elige una Comida para sacrificar (' + picked.length + '/' + count + ').',
      { kind: 'food52', ...action }, choices.concat(decline(cancel)));
  }

  function makeAttackers(g, pl, id, count) {
    for (const c of g.createTokens(pl, id, count)) {
      c.tapped = true;
      if (g.s.phase === 'combat') g.s.attackers.push(c.uid);
    }
  }

  P.legal = function (pl, d, slot, chosen) {
    if (this.specs(d)[slot] === 'own_token') return this.P(pl).field.filter(c => c.token).map(c => c.uid);
    return base.legal.call(this, pl, d, slot, chosen);
  };

  P.filterMatch = function (f, d, pl, c) {
    const permanent = c?.bear52 && !(d.el || '').includes('V') ? { ...d, el: (d.el || '') + 'V' } : d;
    return base.filter.call(this, f, permanent, pl, c);
  };

  P.canForetell = function (pl, uid) {
    const c = this.P(pl).hand.find(x => x.uid === uid);
    return !!(c && CARDS[c.id].foretell52 && this.s.active === pl && this.canInstant(pl) &&
      this.payment(pl, { g: 2, c: [] }) !== null);
  };

  P.foretell = function (pl, uid) {
    if (!this.canForetell(pl, uid) || !this.pay(pl, { g: 2, c: [] })) return false;
    const p = this.P(pl), ix = p.hand.findIndex(c => c.uid === uid);
    const [c] = p.hand.splice(ix, 1);
    Object.assign(c, { owner: c.owner ?? pl, playPl: pl, playFrom: this.s.turn + 1,
      playUntil: Number.MAX_SAFE_INTEGER, foretoldCost: CARDS[c.id].foretell52, faceDown: true, faceDownExile: true });
    p.exile.push(c);
    this.emit({ t: 'foretell', pl, uid });
    this.log(this.who(pl) + ' profetiza una carta boca abajo.');
    this.flush();
    return true;
  };

  P.sendSpellAway = function (cast, countered) {
    const c = cast.card;
    if (cast.zone === 'exile' && c.foretoldCost && CARDS[c.id].foretell52) {
      for (const key of ['playPl', 'playFrom', 'playUntil', 'foretoldCost', 'faceDown', 'faceDownExile']) delete c[key];
    }
    return base.sendSpellAway.call(this, cast, countered);
  };

  P.abilityOK = function (c, a, k) {
    if (a?.foods52 && food(this, c.pl).length < a.foods52) return false;
    return base.abilityOK.call(this, c, a, k);
  };

  P.useAbility = function (pl, source, k, ...args) {
    const c = this.current(source), a = c && this.abilities(c)[k];
    if (!a?.foods52) return base.useAbility.call(this, pl, source, k, ...args);
    if (c.pl !== pl || this.blanked(c) || !this.abilityOK(c, a, k)) return false;
    selectFood(this, pl, { source: ref(c), k, picked: [], count: a.foods52, effect: a.foodResult52 });
    return true;
  };

  P.emit = function (e) {
    const result = base.emit.call(this, e);
    if (e.t !== 'attack' || !e.uids?.some(uid => {
      const c = this.find(uid);
      return c && this.hasType(c, 'Trasgo');
    })) return result;
    for (const { c, d } of this.sources(e.pl)) {
      if (c && d.mech?.kreat52) this.q.push({ pl: e.pl, src: c, name: d.name, ops: [{ k: 'revision', a: 'kreat52' }] });
    }
    return result;
  };

  function returnEarthbend(g, c) {
    if (g.current(c)) return;
    const owner = c.owner ?? c.pl;
    const p = g.P(owner);
    const zone = p.grave.some(x => x.uid === c.uid) ? 'grave' : 'exile';
    if (!p[zone].some(x => x.uid === c.uid)) return;
    g.q.push({ pl: c.earthbend52.pl, name: 'Controlar la tierra', src: c,
      ops: [{ k: 'revision', a: 'returnEarthbend52', owner, uid: c.uid, zone }] });
  }

  P.die = function (list) {
    const lands = list.filter(c => c.earthbend52 && !c.token && this.current(c));
    const result = base.die.call(this, list);
    for (const c of lands) returnEarthbend(this, c);
    return result;
  };

  P.exileFromPlay = function (c) {
    const returning = c?.earthbend52 && !c.token && this.current(c);
    const result = base.exile.call(this, c);
    if (returning) returnEarthbend(this, c);
    return result;
  };

  P.cleanup = function (pl) {
    for (const c of this.s.players.flatMap(p => p.field)) {
      if (c.bear52?.addedType) c.extraTypes = (c.extraTypes || []).filter(t => t !== 'Oso');
      delete c.bear52;
    }
    return base.cleanup.call(this, pl);
  };

  function choosePopulate(g, pl) {
    const candidates = g.creatures(pl).filter(c => c.token);
    if (!candidates.length) return;
    g.ask(pl, 'Poblar', 'Elige la ficha de criatura que vas a copiar.', { kind: 'populate52' },
      candidates.map(c => option(c, g.stats(c).p + g.stats(c).t)));
  }

  P.op = function (o, ctx) {
    if (o.k !== 'revision') return base.op.call(this, o, ctx);
    const { pl, targets } = ctx;
    switch (o.a) {
      case 'citizens52':
        if (ctx.x > 0) this.createTokens(pl, 'c22_tok_citizen', ctx.x);
        this.op({ k: 'pump', w: 'own', p: 0, t: 0, kw: ['indestructible'] }, ctx);
        return;
      case 'populate52':
        return choosePopulate(this, pl);
      case 'horn52': {
        const count = this.creatures(pl).filter(c => this.hasType(c, 'Humano')).length;
        if (count) this.createTokens(pl, 'b2t_soldier', count);
        return;
      }
      case 'pack52':
        if ((ctx.it?.attackPower || 0) >= 6) makeAttackers(this, pl, 'ct_goblin', 1);
        return;
      case 'kreat52':
        return makeAttackers(this, pl, 'ct_goblin', 1);
      case 'giant52':
        if (food(this, pl).length < 2) this.createTokens(pl, 'bt_food', 3);
        else selectFood(this, pl, { count: 2, picked: [], effect: 'giant' });
        return;
      case 'harvest52': {
        const originals = this.P(pl).field.filter(c => c.token);
        if (!originals.length) return;
        const made = [];
        this._harvestBatch52 = true;
        try {
          for (const c of originals) made.push(...this.copyTokens(pl, c, 1));
        } finally {
          this._harvestBatch52 = false;
        }
        this.completeBatch(made);
        this.addPeregrinFood52(pl);
        return;
      }
      case 'halsin52': {
        const c = this.find(targets[0]);
        if (!c?.token || c.pl !== pl) return;
        c.bear52 ||= { addedType: !this.hasType(c, 'Oso') };
        if (c.bear52.addedType) c.extraTypes = [...new Set((c.extraTypes || []).concat('Oso'))];
        c.baseUntil = { p: 4, t: 4 };
        c.animated = true;
        return;
      }
      case 'earthbend52': {
        this.createTokens(pl, 'bt_food', 1);
        const lands = this.lands(pl);
        if (lands.length) this.ask(pl, "Bumi's Feast Lecture", 'Elige una tierra que controlas para animarla.',
          { kind: 'earthbend52', amount: 2 * food(this, pl).length }, lands.map(c => option(c, c.tapped ? 5 : 7)));
        return;
      }
      case 'returnEarthbend52': {
        const zone = this.P(o.owner)[o.zone], ix = zone.findIndex(c => c.uid === o.uid);
        if (ix >= 0) this.enter(pl, zone.splice(ix, 1)[0], { tapped: true });
        return;
      }
      default:
        return base.op.call(this, o, ctx);
    }
  };

  function spendFood(g, pl, action, color) {
    const { k, source, effect, picked } = action;
    const cs = picked.map(c => g.current(c));
    if (cs.some(c => !c || c.pl !== pl || !g.isFood(c))) return;
    const abilitySource = source && g.current(source);
    if (source) {
      const a = abilitySource && g.abilities(abilitySource)[k];
      if (!a || g.blanked(abilitySource) || !g.abilityOK(abilitySource, a, k)) return;
      if (a.tap) {
        abilitySource.tapped = true;
        g.emit({ t: 'tap', uid: abilitySource.uid });
      }
    }
    g.sacrifice(cs);
    if (effect === 'giant') g.createTokens(pl, 'mox41_tok_giant77', 1);
    if (effect === 'draw') g.draw(pl, 1);
    if (effect === 'mana') g.poolMana(pl, color, 1);
  }

  const choices = {
    populate52(g, pl, a, value) {
      const c = g.find(value);
      if (c?.pl === pl && c.token && g.isCreature(c)) g.copyTokens(pl, c, 1);
    },
    earthbend52(g, pl, a, value) {
      const c = g.find(value);
      if (c?.pl !== pl || !g.lands(pl).includes(c)) return;
      c.earthbend52 ||= { pl };
      g.cpApplyMods(c, { creature: true, base: { p: 0, t: 0 }, kw: ['haste'] });
      g.addCounters(c, a.amount);
    },
    food52(g, pl, a, value) {
      if (value == null) {
        if (a.effect === 'giant') g.createTokens(pl, 'bt_food', 3);
        return;
      }
      const c = g.find(value);
      if (c?.pl !== pl || !g.isFood(c) || a.picked.some(r => r.uid === value)) return;
      a.picked.push(ref(c));
      if (a.picked.length < a.count) return selectFood(g, pl, a);
      if (a.effect !== 'mana') return spendFood(g, pl, a);
      g.ask(pl, 'Gilded Goose', 'Elige el color del maná.', { ...a, kind: 'gooseMana52' },
        [...'SMNFV'].map(color => ({ label: ELEMENTS[color].name, value: color, score: 1 + (g.colorNeeds(pl)[color] || 0) }))
          .concat(decline('Cancelar')));
    },
    gooseMana52(g, pl, a, value) {
      if (value) spendFood(g, pl, a, value);
    }
  };

  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, kind = q?.action?.kind;
    if (q?.type !== 'choice' || !Object.hasOwn(choices, kind)) return base.choose.call(this, index, inner);
    const picked = q.choices[index];
    if (!Number.isInteger(index) || !picked || picked.disabled) return false;
    this.s.pending = null;
    choices[kind](this, q.pl, q.action, picked.value);
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
