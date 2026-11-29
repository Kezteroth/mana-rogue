/* Habilidades, habilidades diferidas y copias del lote de cementerio. */
(function (MR) {
  'use strict';
  const { CARDS: C, Duel, AV_OPS: AV, parseCost } = MR, P = Duel.prototype;
  const base = {};
  for (const key of ['enter', 'die', 'graveEvents', 'crime', 'stats', 'kw', 'avCombatHit', 'abilities',
    'abilityTargets', 'abilityOK', 'useAbility', 'launch', 'spellCost', 'chooseExtra',
    'b2GraveAbilities', 'b2UseGrave', 'filterMatch', 'redBonus', 'abilityEffect', 'manaSources', 'creatureTypes']) base[key] = P[key];
  const effects = (g, pl, key) => g.sources(pl).filter(s => s.c && s.d.mech?.[key]).map(s => s.c);
  const ref = c => ({ uid: c.uid, id: c.id, pl: c.pl, instance: c.instance });
  const option = (c, score, label = C[c.id].name) => ({ label, id: c.id, value: c.uid, score });
  const decline = (label = 'Cancelar') => ({ label, value: null, score: 0 });
  const op = (a, data) => ({ k: 'mech', a, ...data });
  const trigger = (g, source, a, data) => g.q.push({ pl: source.pl, src: ref(source), name: C[source.id].name, ops: [op(a, data)] });
  const graveCard = (g, pl, uid) => g.P(pl).grave.find(c => c.uid === uid);
  const nextEnd = g => g.s.turn + +(g.s.phase === 'end');

  function schedule(g, pl, card, returnTo) {
    const pending = g.s.graveReturns55 || (g.s.graveReturns55 = []);
    if (!pending.some(x => x.uid === card.uid && x.pl === pl)) {
      pending.push({ uid: card.uid, id: card.id, pl, returnTo, turn: nextEnd(g) });
    }
  }

  P.graveEvents = function () {
    const previous = this.s.b1Graves;
    base.graveEvents.call(this);
    if (previous) for (const pl of [0, 1]) {
      const removed = previous[pl].filter(uid => !this.s.b1Graves[pl].includes(uid));
      if (removed.length) {
        const player = this.P(pl);
        for (const uid of removed) {
          if (player.embalm55) delete player.embalm55[uid];
          if (player.gravePermissions?.[uid]?.zul55) delete player.gravePermissions[uid];
        }
        for (const c of effects(this, pl, 'graveNinja55')) trigger(this, c, 'ninjaDrain55');
      }
    }
    if (this.s.graveReturns55?.length) this.s.graveReturns55 = this.s.graveReturns55.filter(x => graveCard(this, x.pl, x.uid));
  };
  C.b1_msc_670.b1.graveLeave = false;
  C.b1_msc_670.mech = { ...C.b1_msc_670.mech, graveNinja55: true };
  AV.ninjaDrain55 = function (o, ctx) {
    this.lose(1 - ctx.pl, 1);
    this.gain(ctx.pl, 1);
  };

  P.enter = function (pl, card, options) {
    const tracked = this.s.b1Graves?.findIndex(cards => cards.includes(card.uid)) ?? -1;
    const gravePlayer = options?.graveCaster55 ?? (options?.fromGrave ? card.owner ?? (tracked >= 0 ? tracked : pl) : tracked);
    const c = base.enter.call(this, pl, card, options);
    if (!c || !this.isCreature(c)) return c;
    if (!c.token && this.hasType(c, 'Zombi')) {
      for (const source of effects(this, pl, 'necro55')) {
        trigger(this, source, 'necroCopy55', { id: c.id, mods: c.cpCopiable24 });
      }
    }
    if (gravePlayer >= 0) for (const amal of this.P(gravePlayer).grave) {
      if (C[amal.id].mech?.amalgam55) schedule(this, gravePlayer, amal, 'field');
    }
    return c;
  };
  AV.necroCopy55 = function (o, ctx) { this.cpMake(ctx.pl, o.id, 1, o.mods, true); };

  P.die = function (list) {
    const scarabs = list.filter(c => this.current(c) && !c.token && !this.blanked(c) && C[c.id].mech?.scarab55);
    const result = base.die.call(this, list);
    for (const c of scarabs) {
      const owner = c.owner ?? c.pl, card = graveCard(this, owner, c.uid);
      if (card) trigger(this, c, 'scarabDelay55', { owner });
    }
    return result;
  };
  AV.scarabDelay55 = function (o, ctx) {
    const card = graveCard(this, o.owner, ctx.src.uid);
    if (card) schedule(this, o.owner, card, 'hand');
  };
  MR.END_STAGES.push({
    id: 'grave-returns-55', order: 5, run() {
      for (const item of this.s.graveReturns55 || []) {
        if (item.turn <= this.s.turn) this.q.push({
          pl: item.pl, src: item, name: C[item.id].name, ops: [op('return55', { item })]
        });
      }
    }
  });
  AV.return55 = function (o) {
    const item = o.item;
    if (!this.s.graveReturns55?.some(x => x.uid === item.uid && x.pl === item.pl && x.turn === item.turn)) return;
    this.s.graveReturns55 = this.s.graveReturns55.filter(x => x.uid !== item.uid);
    const p = this.P(item.pl), ix = p.grave.findIndex(c => c.uid === item.uid);
    if (ix < 0) return;
    const [card] = p.grave.splice(ix, 1);
    if (item.returnTo === 'field') this.enter(item.pl, card, { fromGrave: true, tapped: true });
    else { p.hand.push(card); this.emit({ t: 'draw', pl: item.pl, uid: card.uid, id: card.id, from: 'grave' }); }
  };
  AV.scarabUpkeep55 = function (o, ctx) {
    const n = this.zombies(ctx.pl).length;
    if (!n) return;
    this.lose(1 - ctx.pl, n);
    if (this.s.winner === null) this.op({ k: 'b2', a: 'scry', n }, ctx);
  };
  AV.gisaTokens55 = function (o, ctx) { if (o.n > 0) this.createTokens(ctx.pl, 'bt_zombie', o.n); };

  function graveTargets(g, pl, a) {
    return g.graveCreatures().filter(x => a.grave55 !== 'wrappings' || x.owner === pl);
  }

  P.abilities = function (c) {
    const list = base.abilities.call(this, c);
    return list.map(a => a.kind === 'grant_zombie' && c.id === 'col_fdn_77' ? { ...a, grave55: 'zul' } : a);
  };
  P.abilityTargets = function (c, a) {
    if (!a.grave55) return base.abilityTargets.call(this, c, a);
    return graveTargets(this, c.pl, a).filter(x => a.grave55 !== 'zul'
      || x.owner === c.pl && this.cardHasType(c.pl, C[x.c.id], 'Zombi')).map(x => x.c.uid);
  };
  P.abilityOK = function (c, a, index) {
    return (!a.grave55 || this.abilityTargets(c, a).length > 0) && base.abilityOK.call(this, c, a, index);
  };
  P.abilityEffect = function (a, ctx) {
    if (a.kind === 'grimDestroy55') {
      if (!this.legal(ctx.pl, { tg: 'opp' }, 0, []).includes(ctx.targets[0])) return;
      this.destroyPermanents([this.find(ctx.targets[0])]);
      const grim = this.current(ctx.src);
      if (grim) this.addCounters(grim, 1);
      return;
    }
    if (ctx.src && !a.isMana && !a.mana && responseCards(this, 1 - ctx.pl).length) {
      this.q.push({ pl: ctx.pl, src: ctx.src, name: C[ctx.src.id].name,
        activated: true, ops: [op('resolveAbility55', { ability: a, context: ctx })] });
      return;
    }
    return base.abilityEffect.call(this, a, ctx);
  };
  AV.resolveAbility55 = function (o) { base.abilityEffect.call(this, o.ability, o.context); };
  P.useAbility = function (pl, source, index, target, ...rest) {
    const c = this.current(source), a = c && this.abilities(c)[index];
    if (!a?.grave55) return base.useAbility.call(this, pl, source, index, target, ...rest);
    if (c.pl !== pl || this.blanked(c) || !this.abilityOK(c, a, index)) return false;
    const legal = this.abilityTargets(c, a), targets = graveTargets(this, pl, a).filter(x => legal.includes(x.c.uid));
    if (target == null) {
      this.ask(pl, C[c.id].name, 'Elige una carta de criatura en el cementerio.',
        { kind: 'z55GraveTarget', source: ref(c), index },
        targets.map(x => option(x.c, 5 + parseCost(C[x.c.id].cost).mv,
          C[x.c.id].name + (x.owner === pl ? ' · Tu cementerio' : ' · Cementerio rival'))).concat(decline()));
      return true;
    }
    const pick = targets.find(x => x.c.uid === target);
    if (!pick || !this.pay(pl, this.abilityCost(c, a))) return false;
    if (a.tap) { c.tapped = true; this.emit({ t: 'tap', uid: c.uid }); }
    this.crime(pl, [pick.c.uid]);
    this.q.push({ pl, src: ref(c), name: C[c.id].name, activated: true,
      ops: [op('useGraveTarget55', { action: a.grave55, owner: pick.owner, uid: pick.c.uid })] });
    this.flush();
    return true;
  };

  function exile(g, pl, card) {
    const p = g.P(pl);
    p.grave.splice(p.grave.indexOf(card), 1);
    p.exile.push(card);
    g.emit({ t: 'exile', pl, uid: card.uid, id: card.id });
  }
  AV.useGraveTarget55 = function (o, ctx) {
    const pl = ctx.pl, card = graveCard(this, o.owner, o.uid);
    if (!card || C[card.id].type !== 'creature') return;
    if (o.action === 'wrappings') {
      (this.P(pl).embalm55 || (this.P(pl).embalm55 = {}))[card.uid] = this.s.turn;
    } else if (o.action === 'zul') {
      if (this.cardHasType(pl, C[card.id], 'Zombi')) {
        (this.P(pl).gravePermissions || (this.P(pl).gravePermissions = {}))[card.uid] = { turn: this.s.turn, flashback: false, zul55: true };
      }
    } else {
      exile(this, o.owner, card);
      if (o.action === 'reaper') this.createTokens(pl, 'bt_zombie', 1);
      else this.cpMake(pl, card.id, 1, { base: { p: 4, t: 4 }, replaceTypes: ['Zombi'], creature: true, el: 'N', copiable: true }, true);
    }
  };

  // El índice numérico negativo distingue una habilidad concedida de la lista impresa.
  const embalmIndex = -55;
  P.b2GraveAbilities = function (pl, uid) {
    const list = base.b2GraveAbilities.call(this, pl, uid), c = graveCard(this, pl, uid);
    if (!c || this.P(pl).embalm55?.[uid] !== this.s.turn || !this.canAct(pl)) return list;
    const cost = parseCost(C[c.id].cost);
    if (this.payment(pl, cost) !== null) list.push({ k: embalmIndex, a: { label: 'Embalsamar · ' + (C[c.id].cost || '0'), cost } });
    return list;
  };
  P.b2UseGrave = function (pl, uid, index) {
    if (index !== embalmIndex) return base.b2UseGrave.call(this, pl, uid, index);
    const c = graveCard(this, pl, uid), available = this.b2GraveAbilities(pl, uid).find(x => x.k === index);
    if (!c || !available || !this.pay(pl, available.a.cost)) return false;
    delete this.P(pl).embalm55[uid];
    exile(this, pl, c);
    this.q.push({ pl, src: { uid: c.uid, id: c.id, pl }, name: 'Embalsamar · ' + C[c.id].name,
      activated: true, ops: [op('embalmCopy55')] });
    this.flush();
    return true;
  };
  AV.embalmCopy55 = function (o, ctx) {
    this.cpMake(ctx.pl, ctx.src.id, 1, { types: ['Zombi'], creature: true, el: 'S', cost: '', copiable: true }, true);
  };

  function copyMods(g, c) {
    return c.cpCopiable24 || (g._cpEntering24?.uid === c.uid ? g._cpEntering24.mods : null);
  }
  P.copiableDefinition = function (c, d = C[c.id]) {
    const mods = copyMods(this, c);
    if (!mods || mods.el == null && mods.cost == null && !mods.replaceTypes) return d;
    const baseTypes = mods.replaceTypes ? { types: mods.replaceTypes, sub: mods.replaceTypes.join(' '), changeling: false } : {};
    return { ...d, ...baseTypes, el: mods.el ?? d.el, cost: mods.cost ?? d.cost };
  };
  P.creatureTypes = function (c) {
    const types = copyMods(this, c)?.replaceTypes;
    if (!types || this.allTypes(c.pl) || c.avCounters?.saurian) return base.creatureTypes.call(this, c);
    return [...new Set(types.concat(c.extraTypes || []))];
  };
  P.filterMatch = function (f, d, pl, c) {
    return base.filterMatch.call(this, f, c ? this.copiableDefinition(c, d) : d, pl, c);
  };
  P.redBonus = function (pl, target, source) {
    const c = source || this._b1DamageSource;
    if (c && this.copiableDefinition(c).el !== C[c.id].el) {
      if (pl == null || pl === target || !this.copiableDefinition(c).el.includes('F')) return 0;
      return this.sources(pl).filter(s => s.d.b1?.torbran).length * 2;
    }
    return base.redBonus.call(this, pl, target, source);
  };
  P.manaSources = function (pl, cost) {
    return base.manaSources.call(this, pl, cost).filter(s => {
      const m = s.card && C[s.card.id].mech;
      return !m?.noMana && !m?.fetchBasic;
    });
  };

  const favored = (g, c) => g.isCreature(c) && (g.hasType(c, 'Zombi') || g.hasType(c, 'Esqueleto'));
  P.stats = function (c) {
    const stats = base.stats.call(this, c);
    const bonus = favored(this, c) ? effects(this, c.pl, 'gisa55').length : 0;
    return bonus ? { p: stats.p + bonus, t: stats.t + bonus } : stats;
  };
  P.kw = function (c, keyword) {
    return base.kw.call(this, c, keyword)
      || keyword === 'menace' && !!c && !this.blanked(c) && favored(this, c) && effects(this, c.pl, 'gisa55').length > 0;
  };
  P.crime = function (pl, targets) {
    base.crime.call(this, pl, targets);
    const opponent = 1 - pl;
    if (!targets.some(uid => uid === 'P' + opponent || this.find(uid)?.pl === opponent || graveCard(this, opponent, uid)
      || this.s.stack?.some(s => s.pl === opponent && s.card.uid === uid))) return;
    for (const c of effects(this, pl, 'gisa55')) if (c.gisaCrime55 !== this.s.turn) {
      c.gisaCrime55 = this.s.turn;
      trigger(this, c, 'rogues55');
    }
  };
  AV.rogues55 = function (o, ctx) {
    this.createTokens(ctx.pl, 'token_zombie_rogue_55', 2, { tapped: true });
  };
  P.avCombatHit = function (c, pl, n) {
    if (n > 0 && this.hasType(c, 'Zombi')) this.s.zombieCombatTurn = this.s.turn;
    return base.avCombatHit.call(this, c, pl, n);
  };

  function rooftop(g, pl, d, a) {
    return d.type === 'creature' && !a?.free && (!a?.face || a.face === 'main')
      && g.cardHasType(pl, d, 'Zombi') && effects(g, pl, 'rooftop55').length > 0;
  }
  P.spellCost = function (pl, d, a) {
    if (a?.rooftop55 !== false && d && rooftop(this, pl, d, a)) {
      return base.spellCost.call(this, pl, { ...d, cost: '' }, a);
    }
    return base.spellCost.call(this, pl, d, a);
  };
  P.launch = function (pl, a) {
    const d = C[a.card.id];
    if (a.rooftop55 === undefined && rooftop(this, pl, d, a)) {
      // Conserva la elección de un coste normal para quien pueda pagarlo.
      const canPay = this.payment(pl, base.spellCost.call(this, pl, d, a)) !== null;
      if (canPay) {
        this.ask(pl, 'Rooftop Storm', 'Elige cómo pagar el coste de maná del Zombi.', { kind: 'z55Rooftop', cast: a },
          [{ label: 'Usar el coste alternativo {0}', value: true, score: 10 },
            { label: 'Pagar el coste habitual', value: false, score: 1 }, decline()]);
        return true;
      }
      a.rooftop55 = true;
    }
    if (a.rooftop55 && rooftop(this, pl, d, a)) a.x = 0;
    return base.launch.call(this, pl, a);
  };

  function counterables(g, pl) {
    const spells = (g.s.stack || []).map(s => ({
      label: 'Hechizo · ' + C[s.card.id].name, id: s.card.id,
      value: { zone: 'stack', uid: s.card.uid }, score: s.pl === pl ? -8 : 10
    }));
    const abilities = g.q.flatMap((t, index) => t.announced || t.spell || t.mana ? [] : [abilityChoice(t, pl, { zone: 'queue', index })]);
    if (g.s.heldAbility55) abilities.push(abilityChoice(g.s.heldAbility55, pl, { zone: 'held' }));
    return spells.concat(abilities);
  }
  function abilityChoice(t, pl, value) {
    return { label: (t.activated ? 'Habilidad activada · ' : 'Habilidad disparada · ') + t.name,
      id: t.src?.id, value, score: t.pl === pl ? -8 : 10 };
  }
  function responseCards(g, pl) {
    if (!g.canInstant(pl) || !g.P(pl).hand.some(c => c.id === 'mox41_overcharged_amalgam')) return [];
    return g.P(pl).hand.filter(c => c.id === 'mox41_overcharged_amalgam' && g.playable(pl, c.uid));
  }
  P.queueB2Response55 = function (pl, src, a, targets, extra) {
    if (a.mana || a.isMana || !responseCards(this, 1 - pl).length) return false;
    this.q.push({ pl, src, activated: true, name: C[src.id].name, ops: [op('resolveB2Ability55', { ops: a.ops, targets, extra })] });
    return true;
  };
  AV.resolveB2Ability55 = function (o, ctx) {
    this.b2Run(ctx.pl, this.current(ctx.src) || ctx.src, o.ops || [], o.targets, 0, o.extra);
  };
  P.offerAbilityResponse55 = function (t) {
    if (!t || t.priority55 || t.spell || t.announced || t.mana || this.s.heldAbility55) return false;
    const choices = responseCards(this, 1 - t.pl);
    if (!choices.length) return false;
    t.priority55 = true;
    this.ask(1 - t.pl, 'Responder a ' + t.name, 'Puedes lanzar Overcharged Amalgam con destello antes de que se resuelva la habilidad.',
      { kind: 'z55Respond' }, choices.map(c => option(c, 10, 'Lanzar Overcharged Amalgam')).concat(decline('Dejar resolver')));
    return true;
  };
  P.resumeAbility55 = function () {
    if (!this.s.heldAbility55 || this._responding55 || this.s.stack?.length) return false;
    this.q.unshift(this.s.heldAbility55);
    delete this.s.heldAbility55;
    return true;
  }
  AV.exploit55 = function (o, ctx) {
    const choices = this.creatures(ctx.pl);
    if (!choices.length) return;
    const rival = counterables(this, ctx.pl).some(x => x.score > 0);
    this.ask(ctx.pl, 'Overcharged Amalgam · Explotar', 'Puedes sacrificar una criatura propia.',
      { kind: 'z55Exploit', source: ctx.src },
      choices.map(c => option(c, (rival ? 20 : -5) - this.stats(c).p)).concat(decline('No sacrificar')));
  };

  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, action = q?.action;
    if (!action?.kind?.startsWith('z55')) return base.chooseExtra.call(this, index, inner);
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return false;
    this.s.pending = null;
    const pl = q.pl, value = choice.value;
    switch (action.kind) {
      case 'z55GraveTarget': if (value != null) this.useAbility(pl, action.source, action.index, value); break;
      case 'z55Rooftop': if (value != null) this.launch(pl, { ...action.cast, rooftop55: value }); break;
      case 'z55Respond': {
        const card = this.P(pl).hand.find(c => c.uid === value);
        if (!card || !this.q.length) break;
        this.s.heldAbility55 = this.q.shift();
        this._responding55 = true;
        try { this.launch(pl, { card, zone: 'hand', targets: [] }); }
        finally { this._responding55 = false; }
        break;
      }
      case 'z55Exploit': {
        const victim = this.find(value);
        if (!victim || victim.pl !== pl || !this.isCreature(victim)) break;
        const source = this.current(action.source), triggers = !!source && !this.blanked(source);
        this.sacrifice([victim]);
        const choices = triggers ? counterables(this, pl) : [];
        if (choices.length) this.ask(pl, 'Overcharged Amalgam', 'Elige el hechizo o habilidad que quieres contrarrestar.',
          { kind: 'z55Counter' }, choices);
        break;
      }
      case 'z55Counter': {
        if (value.zone === 'queue') {
          const t = this.q[value.index];
          if (t && !t.announced && !t.spell && !t.mana) {
            this.q.splice(value.index, 1);
            this.log('Se contrarresta la habilidad de ' + t.name + '.');
          }
        } else if (value.zone === 'held') {
          const t = this.s.heldAbility55;
          if (t) { delete this.s.heldAbility55; this.log('Se contrarresta la habilidad de ' + t.name + '.'); }
        } else {
          const i = this.s.stack.findIndex(s => s.card.uid === value.uid);
          if (i >= 0) {
            this.crime(pl, [value.uid]);
            this.counterSpell(this.s.stack[i]);
          }
        }
        break;
      }
    }
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
