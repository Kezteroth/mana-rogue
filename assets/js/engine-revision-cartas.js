/* Búsquedas, decisiones y habilidades de las cartas de la revisión. */
(function (MR) {
  'use strict';
  const { CARDS, Duel, parseCost } = MR;
  const P = Duel.prototype;
  const base = {
    op: P.op, legal: P.legal, choose: P.chooseExtra, play: P.play,
    playable: P.playable, finishStartTurn: P.finishStartTurn,
    floatLand: P.floatLand, floatLandColors: P.floatLandColors,
    canCycle: P.canCycle, cycle: P.cycle, afterCast: P.afterCast
  };
  const basicType = { S: 'Plains', M: 'Island', N: 'Swamp', F: 'Mountain', V: 'Forest' };
  const permanentTypes = new Set(['artifact', 'battle', 'creature', 'enchantment', 'land', 'planeswalker']);
  const cardOption = (c, score) => ({ label: CARDS[c.id].name, id: c.id, value: c.uid, score });
  const decline = label => ({ label, value: null, score: 0 });

  function deviceMana(g, pl, uid) {
    const c = g.find(uid);
    if (!c || c.pl !== pl || !CARDS[c.id].manualDeviceMana || c.tapped || !g.canInstant(pl)) return null;
    return g.cpManaDefs(pl, { g: 0, c: [] }).find(x => x.c.uid === uid);
  }

  P.floatLandColors = function (pl, uid) {
    const source = deviceMana(this, pl, uid);
    return source ? [...source.colors] : base.floatLandColors.call(this, pl, uid);
  };

  P.floatLand = function (pl, uid, color) {
    const source = deviceMana(this, pl, uid);
    if (!source) return base.floatLand.call(this, pl, uid, color);
    if (!source.colors.includes(color)) return false;
    source.c.tapped = true;
    this.emit({ t: 'tap', uid });
    this.poolMana(pl, color, source.n);
    if (source.m.pain && color !== 'C') this.damageToPlayer(pl, 1, pl, source.c);
    this.flush();
    return true;
  };

  function searchZones(g, pl, search) {
    const main = g.P(pl).lib, basics = g.basicSearchZone(pl);
    if (!search.types) return [basics];
    return main === basics ? [main] : [main, basics];
  }

  function matchesLand(card, types) {
    const d = CARDS[card.id];
    if (d.type !== 'land') return false;
    if (!types) return !!d.basic;
    return types.some(type => d.landTypes?.includes(type) || (d.basic && basicType[d.el] === type));
  }

  function findLands(g, pl, title, search, previous = null) {
    const zones = searchZones(g, pl, search);
    const lands = new Map();
    const need = g.colorNeeds(pl);
    for (const c of zones.flat()) {
      if (c.uid !== previous && matchesLand(c, search.types)) lands.set(c.id, c);
    }
    if (!lands.size) {
      finishLandSearch(g, pl, search, previous, null);
      return;
    }
    const text = previous != null ? 'Puedes elegir una segunda tierra para tu mano.'
      : search.toHand ? 'Elige una tierra para ponerla en tu mano.'
        : 'Elige una tierra para ponerla en el campo' + (search.tapped ? ' girada.' : '.');
    g.ask(pl, title, text, { kind: 'revisionLandPick', search, previous },
      [...lands.values()].map(c => cardOption(c, 5 + [...CARDS[c.id].el].reduce((n, color) => n + (need[color] || 0), 0)))
        .concat(decline('Terminar búsqueda y barajar')));
  }

  function finishLandSearch(g, pl, search, first, second) {
    const zones = searchZones(g, pl, search);
    const cards = [];
    for (const uid of [first, second]) {
      for (const zone of zones) {
        const ix = zone.findIndex(c => c.uid === uid && matchesLand(c, search.types));
        if (ix >= 0) cards.push(...zone.splice(ix, 1));
      }
    }
    if (search.reveal && cards.length) g.emit({ t: 'reveal', pl, ids: cards.map(c => c.id), reason: 'landSearch' });
    cards.forEach((c, ix) => {
      if (search.toHand || ix === 1) {
        g.P(pl).hand.push(c);
        g.emit({ t: 'draw', pl, uid: c.uid, id: c.id, from: 'library' });
      } else g.enter(pl, c, { tapped: !!search.tapped });
    });
    for (const zone of zones) g.shuffle(zone);
  }

  P.canCycle = function (pl, uid) {
    const card = this.P(pl).hand.find(c => c.uid === uid);
    const rule = card && CARDS[card.id].typeCycle;
    if (!rule) return base.canCycle.call(this, pl, uid);
    return this.canInstant(pl) && this.payment(pl, parseCost(rule.cost)) !== null;
  };

  P.cycle = function (pl, uid) {
    const card = this.P(pl).hand.find(c => c.uid === uid);
    const d = card && CARDS[card.id], rule = d?.typeCycle;
    if (!rule) return base.cycle.call(this, pl, uid);
    if (!this.canCycle(pl, uid) || !this.pay(pl, parseCost(rule.cost))) return false;
    this.discard(pl, uid, true);
    findLands(this, pl, rule.label + ' · ' + d.name, { types: rule.types, toHand: true, reveal: true });
    this.flush();
    return true;
  };

  P.afterCast = function (pl, cast) {
    base.afterCast.call(this, pl, cast);
    if (!CARDS[cast.card.id].mech?.storm51) return;
    const counts = this.s.c35SpellsTurn || {};
    const copies = Math.max(0, (counts[this.s.turn + ':0'] || 0) + (counts[this.s.turn + ':1'] || 0) - 1);
    if (!copies) return;
    this.emit({ t: 'trig', pl, uid: cast.card.uid, name: 'Empty the Warrens · Tormenta' });
    for (let i = 0; i < copies; i++) {
      this.s.stack.push({ ...cast, card: this.mk(cast.card.id), targets: [], zone: 'copy',
        b2copy: true, priorityPassed: false, wards: [] });
    }
  };

  function ponder(g, pl, remaining, ordered = []) {
    if (remaining.length) {
      g.ask(pl, 'Ponder', 'Elige la carta que quedará en la posición ' + (ordered.length + 1) + ' desde arriba.',
        { kind: 'revisionPonderOrder', remaining, ordered },
        remaining.map(c => cardOption(c, parseCost(CARDS[c.id].cost).mv + 1)));
    } else {
      g.P(pl).lib.unshift(...ordered);
      g.ask(pl, 'Ponder', 'Puedes barajar toda la biblioteca antes de robar.',
        { kind: 'revisionPonderShuffle' },
        [{ label: 'Mantener el orden', value: false, score: 2 }, { label: 'Barajar', value: true, score: 1 }]);
    }
  }

  function brainstorm(g, pl, picked = []) {
    const p = g.P(pl), remaining = p.hand.filter(c => !picked.includes(c.uid));
    if (picked.length < 2 && remaining.length) {
      const text = picked.length ? 'Elige la carta que irá debajo de la primera.' : 'Elige la carta que quedará arriba del todo.';
      g.ask(pl, 'Brainstorm', text, { kind: 'revisionBrainstorm', picked },
        remaining.map(c => cardOption(c, 12 - parseCost(CARDS[c.id].cost).mv)));
      return;
    }
    const chosen = picked.map(uid => p.hand.find(c => c.uid === uid)).filter(Boolean);
    p.hand = p.hand.filter(c => !picked.includes(c.uid));
    p.lib.unshift(...chosen);
  }

  function discardTwo(g, pl) {
    g.q.unshift({ pl, name: 'Thirst for Knowledge', announced: true, ops: [
      { k: 'mech', a: 'c35Discard' }, { k: 'mech', a: 'c35Discard' }
    ] });
  }

  function thirst(g, pl) {
    const hand = g.P(pl).hand;
    if (!hand.length) return;
    if (!hand.some(c => MR.hasCardType(CARDS[c.id], 'artifact'))) return discardTwo(g, pl);
    g.ask(pl, 'Thirst for Knowledge', 'Elige cómo descartar.',
      { kind: 'revisionThirstMode' },
      [{ label: 'Descartar un artefacto', value: 'artifact', score: 5 },
        { label: 'Descartar dos cartas', value: 'two', score: 1 }]);
  }

  function untapLands(g, pl, left, picked = []) {
    const lands = g.lands(pl).concat(g.lands(1 - pl)).filter(c => !picked.includes(c.uid));
    if (left > 0 && lands.length) {
      g.ask(pl, 'Frantic Search', 'Elige hasta tres tierras para enderezar. Puedes terminar ahora.',
        { kind: 'revisionUntapLands', left, picked },
        lands.map(c => ({ ...cardOption(c, c.pl === pl && c.tapped ? 4 : -1),
          label: CARDS[c.id].name + (c.pl === pl ? ' · tuya' : ' · rival') + (c.tapped ? ' · girada' : '') }))
          .concat(decline('Terminar')));
      return;
    }
    for (const uid of picked) {
      const c = g.find(uid);
      if (!c?.tapped || !g.lands(c.pl).includes(c)) continue;
      c.tapped = false;
      g.emit({ t: 'untap', uid });
    }
  }

  P.legal = function (pl, d, slot, chosen) {
    switch (this.specs(d)[slot]) {
      case 'opp_creature_enchantment':
        return base.legal.call(this, pl, { tg: 'creature_enchantment' }, 0, chosen)
          .filter(uid => this.find(uid)?.pl !== pl);
      case 'grave_permanent':
        return this.P(pl).grave.filter(c => permanentTypes.has(CARDS[c.id].type)).map(c => c.uid);
      default:
        return base.legal.call(this, pl, d, slot, chosen);
    }
  };

  P.op = function (o, ctx) {
    if (o.k !== 'revision') return base.op.call(this, o, ctx);
    const { pl, src, targets } = ctx;
    switch (o.a) {
      case 'destroyAndToken': {
        const c = this.find(targets[0]);
        if (!c) return;
        const controller = c.pl;
        this.op({ k: 'destroy', w: 't', noRegen: o.noRegen }, ctx);
        this.createTokens(controller, o.id, 1);
        return;
      }
      case 'exileAndToken': {
        const c = this.find(targets[0]);
        if (!c) return;
        const controller = c.pl;
        this.exileFromPlay(c);
        this.createTokens(controller, o.id, 1);
        return;
      }
      case 'compellingDeterrence': {
        const c = this.find(targets[0]);
        if (!c) return;
        const owner = c.owner ?? c.pl;
        this.bounce(c);
        if (this.creatures(pl).some(x => this.hasType(x, 'Zombi'))) this.askDiscard(owner, { kind: 'discard_only' });
        return;
      }
      case 'path': {
        const c = this.find(targets[0]);
        if (!c) return;
        const controller = c.pl;
        this.exileFromPlay(c);
        const found = this.basicSearchZone(controller).some(x => CARDS[x.id].basic);
        this.ask(controller, 'Path to Exile', 'Puedes buscar una tierra básica y ponerla en el campo girada.',
          { kind: 'revisionPathSearch' }, [{ label: 'Buscar tierra básica', value: true, score: found ? 5 : -1 },
            decline('No buscar')]);
        return;
      }
      case 'feed': {
        const c = this.find(targets[0]);
        if (!c) return;
        const value = MR.mv(c.id);
        this.op({ k: 'destroy', w: 't' }, ctx);
        this.lose(pl, value);
        return;
      }
      case 'landSearch':
        return findLands(this, pl, CARDS[src.id].name, o);
      case 'ponder':
        return ponder(this, pl, this.P(pl).lib.splice(0, 3));
      case 'brainstorm':
        return brainstorm(this, pl);
      case 'thirst':
        return thirst(this, pl);
      case 'untapLands':
        return untapLands(this, pl, o.limit);
      case 'castSuspended':
        this.ask(pl, CARDS[src.id].name + ' · Suspender', 'Puedes lanzar la carta exiliada sin pagar su coste de maná.',
          { kind: 'revisionCastSuspended', uid: src.uid },
          [{ label: 'Lanzar gratis', value: true, score: 5 }, decline('Dejar en el exilio')]);
        return;
      case 'preacher': {
        const other = 1 - pl;
        const lives = ctx.it?.attackLives || this.s.players.map(p => p.life);
        if (lives[pl] === lives[other]) {
          this.ask(pl, 'Preacher of the Schism', 'Las dos habilidades se dispararon. Elige cuál resuelve primero.',
            { kind: 'revisionPreacherOrder', src },
            [{ label: 'Crear el Vampiro primero', value: 'token', score: 3 },
              { label: 'Robar y perder 1 vida primero', value: 'draw', score: 2 }]);
        } else this.op({ k: 'revision', a: lives[pl] < lives[other] ? 'preacherToken' : 'preacherDraw' }, ctx);
        return;
      }
      case 'preacherToken':
        this.createTokens(pl, 'b3t_vampire', 1);
        return;
      case 'preacherDraw':
        this.draw(pl, 1);
        if (this.s.winner === null) this.lose(pl, 1);
        return;
      case 'leoninCats':
        for (const c of this.createTokens(pl, 'ct_cat_life', 2)) {
          c.tapped = true;
          if (this.s.phase === 'combat') this.s.attackers.push(c.uid);
        }
        return;
      case 'stormsplitter': {
        const expires = this.s.turn + Number(this.s.phase === 'end' || !!this.s.endStep);
        for (const c of this.createTokens(pl, src.id, 1)) c.avExileEnd = expires;
        return;
      }
      case 'subterraneanTremors':
        if (ctx.x > 0) {
          for (const side of [0, 1]) for (const c of this.creatures(side).slice()) {
            if (!this.kw(c, 'flying')) this.hurt(c, ctx.x, false, pl, src);
          }
        }
        if (ctx.x >= 4) this.destroyPermanents(this.s.players.flatMap(p => p.field).filter(c => this.permanentType(c, 'artifact')));
        if (ctx.x >= 8) this.createTokens(pl, 'mox41_tok_lizard88', 1);
        return;
      case 'martialCoup': {
        const made = ctx.x > 0 ? this.createTokens(pl, 'bt_soldier', ctx.x) : [];
        if (ctx.x >= 5) this.destroyPermanents(this.creatures(0).concat(this.creatures(1)).filter(c => !made.includes(c)));
        return;
      }
      case 'secureWastes':
        if (ctx.x > 0) this.createTokens(pl, 'token_warrior_white', ctx.x);
        return;
    }
  };

  function suspendOption(g, pl, uid) {
    if (!g.canAct(pl)) return null;
    const c = g.P(pl).hand.find(x => x.uid === uid);
    const ability = c && CARDS[c.id].suspend;
    return ability && g.payment(pl, parseCost(ability.cost)) !== null ? ability : null;
  }

  P.playable = function (pl, uid) {
    return base.playable.call(this, pl, uid) || !!suspendOption(this, pl, uid);
  };

  P.play = function (pl, uid, targets) {
    const ability = suspendOption(this, pl, uid);
    if (!ability) return base.play.call(this, pl, uid, targets);
    const card = this.P(pl).hand.find(x => x.uid === uid), d = CARDS[card.id];
    const normal = base.playable.call(this, pl, uid);
    this.ask(pl, d.name, 'Lanza el hechizo o exílialo con ' + ability.turns + ' contadores de tiempo.',
      { kind: 'revisionSuspendFromHand', uid },
      [{ label: 'Lanzar ahora', value: 'cast', disabled: !normal, score: 10 },
        { label: 'Suspender 2 · pagar {G}', value: 'suspend', score: 5 }, decline('Cancelar')]);
    return true;
  };

  P.finishStartTurn = function (pl) {
    if (this.s.revisionSuspendUpkeep !== this.s.turn) {
      this.s.revisionSuspendUpkeep = this.s.turn;
      let expired = false;
      for (const c of this.P(pl).exile.filter(x => x.revisionTime > 0)) {
        c.revisionTime--;
        if (c.revisionTime) continue;
        expired = true;
        this.q.push({ pl, src: c, name: CARDS[c.id].name + ' · Suspender', ops: [{ k: 'revision', a: 'castSuspended' }] });
      }
      if (expired) {
        this.flush();
        if (this.s.winner !== null) return;
        if (this.s.pending) {
          this.s.resume = 'turnDraw';
          return;
        }
      }
    }
    return base.finishStartTurn.call(this, pl);
  };

  const choices = {
    revisionPreacherOrder(g, pl, q, value) {
      const order = value === 'token' ? ['preacherToken', 'preacherDraw'] : ['preacherDraw', 'preacherToken'];
      g.q.unshift(...order.map(a => ({ pl, src: q.action.src, name: q.title, ops: [{ k: 'revision', a }] })));
    },
    revisionLandPick(g, pl, q, value) {
      const { search, previous } = q.action;
      if (value != null && previous == null && search.secondToHand) {
        findLands(g, pl, q.title, search, value);
      } else if (previous != null) finishLandSearch(g, pl, search, previous, value);
      else finishLandSearch(g, pl, search, value, null);
    },
    revisionPathSearch(g, pl, q, value) {
      if (value) findLands(g, pl, q.title, { tapped: true });
    },
    revisionPonderOrder(g, pl, q, value) {
      const { remaining, ordered } = q.action;
      const selected = remaining.find(c => c.uid === value);
      ponder(g, pl, remaining.filter(c => c !== selected), [...ordered, selected]);
    },
    revisionPonderShuffle(g, pl, q, value) {
      if (value) g.shuffle(g.P(pl).lib);
    },
    revisionBrainstorm(g, pl, q, value) {
      brainstorm(g, pl, [...q.action.picked, value]);
    },
    revisionThirstMode(g, pl, q, value) {
      if (value === 'artifact') {
        const artifacts = g.P(pl).hand.filter(c => MR.hasCardType(CARDS[c.id], 'artifact'));
        g.ask(pl, 'Thirst for Knowledge', 'Elige el artefacto que vas a descartar.',
          { kind: 'revisionThirstArtifact' }, artifacts.map(c => cardOption(c, -parseCost(CARDS[c.id].cost).mv)));
      } else discardTwo(g, pl);
    },
    revisionThirstArtifact(g, pl, q, value) {
      g.discard(pl, value, true);
    },
    revisionUntapLands(g, pl, q, value) {
      const { left, picked } = q.action;
      if (value == null) untapLands(g, pl, 0, picked);
      else untapLands(g, pl, left - 1, [...picked, value]);
    },
    revisionSuspendFromHand(g, pl, q, value) {
      const { uid } = q.action;
      if (value === 'cast') return base.play.call(g, pl, uid, []);
      const ability = value === 'suspend' && suspendOption(g, pl, uid);
      if (!ability || !g.pay(pl, parseCost(ability.cost))) return;
      const p = g.P(pl), ix = p.hand.findIndex(x => x.uid === uid);
      const [c] = p.hand.splice(ix, 1);
      c.owner ??= pl;
      c.revisionTime = ability.turns;
      p.exile.push(c);
      g.emit({ t: 'exile', pl, uid, id: c.id, reason: 'suspend' });
    },
    revisionCastSuspended(g, pl, q, value) {
      const c = g.P(pl).exile.find(x => x.uid === q.action.uid && x.revisionTime === 0);
      if (!c) return;
      delete c.revisionTime;
      if (value) g.launch(pl, { card: c, zone: 'exile', free: true, targets: [], via: 'Suspender' });
    }
  };

  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, action = q?.action?.kind;
    if (q?.type !== 'choice' || !Object.hasOwn(choices, action)) return base.choose.call(this, index, inner);
    const selected = q.choices[index];
    if (!Number.isInteger(index) || !selected || selected.disabled) return false;
    this.s.pending = null;
    choices[action](this, q.pl, q, selected.value);
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
