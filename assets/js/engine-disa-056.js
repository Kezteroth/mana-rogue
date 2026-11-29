/* Búsquedas de biblioteca, elecciones de entrada y habilidades del sobre de Disa. */
(function (MR) {
  'use strict';
  const { CARDS: C, Duel, AV_OPS: AV, parseCost } = MR, P = Duel.prototype;
  const base = {};
  for (const key of ['enter', 'kw', 'emit', 'chooseExtra', 'abilityEffect', 'b2GraveAbilities', 'b2UseGrave', 'finishEndStep']) base[key] = P[key];
  const op = (a, data) => ({ k: 'mech', a, ...data });
  const reference = c => ({ uid: c.uid, id: c.id, pl: c.pl, instance: c.instance });
  const sources = (g, pl, key) => g.P(pl).field.filter(c => C[c.id].mech?.[key] && !g.blanked(c));
  const creatureCard = c => MR.hasCardType(C[c.id], 'creature');
  const option = (c, score) => ({ label: C[c.id].name, id: c.id, value: c.uid, score });
  const decline = label => ({ label, value: null, score: 0 });
  const multani = 'mox41b_c21_multani_yavimaya_s_avatar', multaniIndex = 901;
  const queue = (g, src, effect, data, pl = src.pl) => g.q.push({
    pl, src: reference(src), name: C[src.id].name, ops: [op(effect, data)]
  });
  const lands = (g, pl) => g.lands(pl).filter(c => g.current(c));

  function searchZone(g, pl, mode) {
    return mode === 'buried' || mode === 'worldly' ? g.P(pl).lib : g.basicSearchZone(pl);
  }

  function searchCandidates(g, pl, run) {
    const zone = searchZone(g, pl, run.mode);
    const picked = zone.find(c => c.uid === run.picks[0]);
    return zone.filter(c => {
      if (run.picks.includes(c.uid)) return false;
      const d = C[c.id];
      switch (run.mode) {
        case 'buried':
        case 'worldly': return creatureCard(c);
        case 'overlook': return d.basic && d.landTypes?.some(t => ['Swamp', 'Mountain', 'Forest'].includes(t));
        case 'myriad': return d.basic && (!picked || d.landTypes?.some(t => C[picked.id].landTypes?.includes(t)));
        default: return d.basic;
      }
    });
  }

  function completeSearch(g, pl, run) {
    const p = g.P(pl), zone = searchZone(g, pl, run.mode), found = [];
    for (const uid of run.picks) {
      const i = zone.findIndex(c => c.uid === uid);
      if (i >= 0) found.push(zone.splice(i, 1)[0]);
    }
    if (run.mode === 'buried') {
      p.grave.push(...found);
      if (found.length) g.emit({ t: 'graveMove', pl, uids: found.map(c => c.uid), ids: found.map(c => c.id) });
    } else if (run.mode === 'worldly') {
      if (found.length) g.emit({ t: 'reveal', pl, ids: [found[0].id], reason: 'worldlyTutor' });
    } else {
      for (const c of found) g.enter(pl, c, { tapped: true });
    }
    g.shuffle(zone);
    if (run.mode === 'worldly' && found.length) zone.unshift(found[0]);
    if (run.mode === 'passage' && found.length && lands(g, pl).length >= 4) {
      const c = g.find(found[0].uid);
      if (c) { c.tapped = false; g.emit({ t: 'untap', uid: c.uid }); }
    }
    if (run.mode === 'overlook') g.gain(pl, 1);
  }

  function continueSearch(g, pl, run) {
    const pool = searchCandidates(g, pl, run);
    if (!pool.length || run.picks.length >= run.max) return completeSearch(g, pl, run);
    const byId = new Map();
    for (const c of pool) if (!byId.has(c.id)) byId.set(c.id, c);
    const score = c => run.mode === 'buried' ? (g.cardHasType(pl, C[c.id], 'Lhurgoyf') ? 16 : 6)
      : run.mode === 'worldly' ? 10 + (C[c.id].p || 0) : 10;
    g.ask(pl, run.name, run.text + (run.max > 1 ? ' (' + run.picks.length + '/' + run.max + ')' : ''), run,
      [...byId.values()].map(c => option(c, score(c))).concat(decline('Terminar la búsqueda y barajar')));
  }

  P.searchDisa56 = function (pl, mode, id) {
    const descriptions = {
      buried: 'Elige hasta tres cartas de criatura para tu cementerio.',
      worldly: 'Elige una criatura para revelar y poner arriba de la biblioteca.',
      myriad: 'Elige hasta dos tierras básicas que compartan un subtipo.',
      overlook: 'Elige un Pantano, Montaña o Bosque básico. Entra girado.',
      passage: 'Elige una tierra básica. Entra girada y se endereza si controlas cuatro tierras.',
      expanse: 'Elige una tierra básica para que entre girada.'
    };
    continueSearch(this, pl, { kind: 'd56Search', mode, name: C[id].name, text: descriptions[mode], picks: [],
      max: mode === 'buried' ? 3 : mode === 'myriad' ? 2 : 1 });
  };

  AV.stitchTogether56 = function (o, ctx) {
    const p = this.P(ctx.pl), i = p.grave.findIndex(c => c.uid === ctx.targets[0] && creatureCard(c));
    if (i < 0) return;
    const threshold = p.grave.length >= 7;
    const [c] = p.grave.splice(i, 1);
    if (threshold) this.enter(ctx.pl, c, { fromGrave: true });
    else { p.hand.push(c); this.emit({ t: 'draw', pl: ctx.pl, uid: c.uid, id: c.id, from: 'grave' }); }
  };

  AV.overlook56Search = function (o, ctx) { this.searchDisa56(ctx.pl, 'overlook', 'c21_riveteers_overlook'); };

  function askRiot(g, pl, action) {
    g.ask(pl, 'Disturbio · ' + C[action.card.id].name, 'Elige cómo entra la criatura (' + action.left + ' restantes).',
      action, [{ label: 'Entrar con un contador +1/+1 adicional', value: 'counter', score: 9 },
        { label: 'Entrar con prisa', value: 'haste', score: action.haste ? 1 : 8 }]);
  }
  AV.riotEntry56 = function (o, ctx) { askRiot(this, ctx.pl, o.action); };

  P.enter = function (pl, card, options = {}) {
    options = options || {};
    const entersAsCreature = creatureCard(card);
    if (!options.token && !options.riotChosen56 && entersAsCreature) {
      const left = sources(this, pl, 'rhythm56').length;
      if (left) {
        const action = { kind: 'd56Riot', card, options, left, haste: false, counters: 0 };
        if (this.s.pending) this.q.push({ pl, src: card, announced: true, ops: [op('riotEntry56', { action })] });
        else askRiot(this, pl, action);
        return null;
      }
    }
    const watchers = entersAsCreature ? sources(this, 0, 'selvala56').concat(sources(this, 1, 'selvala56')) : [];
    const c = base.enter.call(this, pl, card, options);
    if (!c) return c;
    const isCreature = this.isCreature(c);
    if (C[c.id].mech?.uprising56 && !this.blanked(c) && this.creatures(pl).some(x => this.stats(x).p >= 4)) {
      queue(this, c, 'uprisingArrival56');
    }
    if (isCreature) {
      const uprisings = sources(this, pl, 'uprising56');
      if (watchers.length || uprisings.length) {
        const power = this.stats(c).p;
        if (power >= 4) for (const source of uprisings) queue(this, source, 'uprisingCreature56');
        for (const source of watchers) queue(this, source, 'selvala56Draw', { target: reference(c), power }, pl);
      }
    }
    return c;
  };
  P.kw = function (c, key) {
    if (key === 'haste' && c?.riotHaste56 && !this.blanked(c)) return true;
    if (key === 'trample' && c && this.isCreature(c) && sources(this, c.pl, 'uprising56').length) return true;
    return base.kw.call(this, c, key);
  };
  P.spellCannotBeCountered56 = function (spell) {
    return !!spell && creatureCard(spell.card) && sources(this, spell.pl, 'rhythm56').length > 0;
  };

  AV.uprisingArrival56 = function (o, ctx) {
    if (this.creatures(ctx.pl).some(c => this.stats(c).p >= 4)) this.draw(ctx.pl, 1);
  };
  AV.uprisingCreature56 = function (o, ctx) { this.draw(ctx.pl, 1); };
  AV.selvala56Draw = function (o, ctx) {
    const c = this.current(o.target), power = c ? this.stats(c).p : o.power;
    const others = this.s.players.flatMap((_, side) => this.creatures(side)).filter(x => x !== c);
    if (others.some(x => this.stats(x).p >= power)) return;
    this.ask(ctx.pl, 'Selvala · Mayor fuerza', 'Puedes robar una carta.', { kind: 'd56Selvala' },
      [{ label: 'Robar una carta', value: true, score: 10 }, decline('No robar')]);
  };
  function recordLeavingPower(g, c) {
    if ((!g.q.length && !g.s.heldAbility55) || !c || !g.current(c)) return;
    for (const t of g.q.concat(g.s.heldAbility55 || [])) for (const effect of t.ops || []) {
      if (effect.a === 'selvala56Draw' && effect.target.uid === c.uid && effect.target.instance === c.instance) {
        effect.power = g.stats(c).p;
      }
    }
  }
  const die = P.die;
  P.die = function (list) {
    for (const c of list) recordLeavingPower(this, c);
    return die.call(this, list);
  };
  for (const name of ['bounce', 'exilePermanent', 'exileFromPlay', 'shufflePermanent']) {
    const leave = P[name];
    P[name] = function (c, ...args) {
      recordLeavingPower(this, c);
      return leave.call(this, c, ...args);
    };
  }
  P.abilityEffect = function (a, ctx) {
    if (a.kind !== 'floatIgnoble56') return base.abilityEffect.call(this, a, ctx);
    const flavors = ['N', 'F', 'V'], need = this.colorNeeds(ctx.pl);
    this.ask(ctx.pl, 'Ignoble Hierarch', 'Elige el color del maná que vas a agregar.', { kind: 'd56IgnobleMana' },
      flavors.map(el => ({ label: MR.ELEMENTS[el].name, value: el, score: 10 + (need[el] || 0) })));
  };

  function prepMultani(g, pl, uid) {
    return g.P(pl).grave.some(c => c.uid === uid && c.id === multani) && g.canInstant(pl)
      && lands(g, pl).length >= 2 && g.payment(pl, parseCost('1V')) !== null;
  }
  P.b2GraveAbilities = function (pl, uid) {
    const list = base.b2GraveAbilities.call(this, pl, uid).filter(x => x.k !== multaniIndex);
    if (prepMultani(this, pl, uid)) list.push({ k: multaniIndex, a: { label: 'Recuperar Multani · {1}{G}, devuelve dos tierras' } });
    return list;
  };
  P.b2UseGrave = function (pl, uid, index) {
    if (index !== multaniIndex) return base.b2UseGrave.call(this, pl, uid, index);
    if (!prepMultani(this, pl, uid)) return false;
    pickMultani(this, pl, { kind: 'd56Multani', uid, picks: [] });
    return true;
  };
  function pickMultani(g, pl, action) {
    g.ask(pl, 'Multani, Yavimaya’s Avatar', 'Elige dos tierras propias para devolver a las manos de sus dueños.',
      action, lands(g, pl).filter(c => !action.picks.includes(c.uid)).map(c => option(c, c.tapped ? 10 : 4)).concat(decline('Cancelar')));
  }
  AV.returnMultani56 = function (o, ctx) {
    const p = this.P(ctx.pl), i = p.grave.findIndex(c => c.uid === o.uid && c.id === multani);
    if (i < 0) return;
    const [card] = p.grave.splice(i, 1);
    p.hand.push(card);
    this.emit({ t: 'draw', pl: ctx.pl, id: card.id, uid: card.uid, from: 'grave' });
  };

  P.finishEndStep = function (pl) {
    for (const c of this.P(pl).exile) {
      if (c.sizzling56 != null && c.sizzling56 < this.s.turn) {
        c.playUntil = this.s.turn;
        c.playableUntilTurn = this.s.turn;
        delete c.sizzling56;
      }
    }
    return base.finishEndStep.call(this, pl);
  };

  P.emit = function (event) {
    const result = base.emit.call(this, event);
    if (event.t !== 'attack' || event.uids?.length !== 1) return result;
    const pl = event.pl, c = this.find(event.uids[0]);
    if (!c) return result;
    for (const perm of this.P(pl).field) {
      if (this.blanked(perm)) continue;
      const mech = C[perm.id].mech;
      if (mech?.altarGoyf) queue(this, perm, 'soloBoost56', { target: reference(c), altar: true });
      if (mech?.exalted) queue(this, perm, 'soloBoost56', { target: reference(c), n: mech.exalted });
    }
    return result;
  };
  AV.soloBoost56 = function (o) {
    const c = this.current(o.target);
    if (!c) return;
    const n = o.altar ? new Set(this.s.players.flatMap(p => p.grave.flatMap(x => C[x.id].cardTypes || [C[x.id].type]))).size : o.n;
    c.tp += n;
    c.tt += n;
  };

  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, a = q?.action;
    if (!a?.kind?.startsWith('d56')) return base.chooseExtra.call(this, index, inner);
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return false;
    this.s.pending = null;
    const pl = q.pl, value = choice.value;
    switch (a.kind) {
      case 'd56Search':
        if (value == null) completeSearch(this, pl, a);
        else if (searchCandidates(this, pl, a).some(c => c.uid === value)) { a.picks.push(value); continueSearch(this, pl, a); }
        break;
      case 'd56Riot':
        if (value === 'haste') a.haste = true;
        else a.counters++;
        if (--a.left) askRiot(this, pl, a);
        else this.enter(pl, a.card, { ...a.options, riotChosen56: true, riotHaste56: a.haste,
          counters: (a.options.counters || 0) + a.counters });
        break;
      case 'd56Selvala': if (value) this.draw(pl, 1); break;
      case 'd56IgnobleMana': this.poolMana(pl, value, 1); break;
      case 'd56Multani': {
        if (value == null || !prepMultani(this, pl, a.uid) || a.picks.includes(value)) break;
        const land = lands(this, pl).find(c => c.uid === value);
        if (!land) break;
        if (!a.picks.length) { a.picks.push(value); pickMultani(this, pl, a); break; }
        const first = lands(this, pl).find(c => c.uid === a.picks[0]);
        if (!first || !this.pay(pl, parseCost('1V'))) break;
        this.bounce(first);
        this.bounce(land);
        this.q.push({ pl, src: { id: multani, uid: a.uid, pl }, name: C[multani].name, activated: true,
          ops: [op('returnMultani56', { uid: a.uid })] });
        break;
      }
    }
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
