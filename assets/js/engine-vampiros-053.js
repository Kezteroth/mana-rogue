/* Disparos, pagos y transformación auditados en la v0.2.53. */
(function (MR) {
  'use strict';
  const { CARDS, Duel } = MR, P = Duel.prototype;
  const base = { op: P.op, chooseExtra: P.chooseExtra, die: P.die, emit: P.emit,
    canBlock: P.canBlock, filterMatch: P.filterMatch, useAbility: P.useAbility, abilityOK: P.abilityOK };
  const front = 'mox41_c13_voldaren_bloodcaster', bloodId = 'b3t_blood';
  const ref = c => ({ uid: c.uid, id: c.id, instance: c.instance, pl: c.pl });
  const op = (a, extra) => ({ k: 'vamp53', a, ...extra });
  const option = (c, score = 5) => ({ label: CARDS[c.id].name, id: c.id, value: c.uid, score });
  const no = label => ({ label, value: null, score: 0 });
  const isBlood = (g, c) => c?.token && g.permanentType(c, 'artifact') && MR.hasSubtype(CARDS[c.id], 'Sangre');
  const blood = (g, pl) => g.P(pl).field.filter(c => isBlood(g, c));
  const sacrifices = (g, c, kind) => g.creatures(c.pl).filter(x => kind === 'any' || x.uid !== c.uid);
  const queue = (g, src, ops) => g.q.push({ pl: src.pl, src, name: CARDS[src.id].name, ops });

  P.canBlock = function (b, a) {
    return base.canBlock.call(this, b, a) && (!this.kw(a, 'skulk') || this.stats(b).p <= this.stats(a).p);
  };

  P.filterMatch = function (f, d, pl, c) {
    return base.filterMatch.call(this, f, c?.bloodBat53 ? { ...d, el: 'N' } : d, pl, c);
  };

  P.die = function (list) {
    const listeners = this.s.players.flatMap((_, pl) => this.sources(pl)).filter(s => s.c && s.d.mech?.death53);
    if (!listeners.length) return base.die.call(this, list);
    const frame = { actual: new Set(), previous: this._death53 };
    const dying = [...new Set(list)].filter(c => this.current(c) && this.isCreature(c)).map(c => ({
      ...ref(c), owner: c.owner ?? c.pl, token: c.token, zombie: this.hasType(c, 'Zombi')
    }));
    const sources = listeners.map(({ c, d }) => ({ src: ref(c), c, effect: d.mech.death53 }));
    this._death53 = frame;
    let result;
    try { result = base.die.call(this, list); } finally { this._death53 = frame.previous; }
    const deaths = dying.filter(c => frame.actual.has(c.uid) && (c.token || !this.P(c.owner).exile.some(x => x.uid === c.uid)));
    for (const { src, c, effect } of sources) {
      if (effect === 'procession54') {
        if (c.processionTurn54 !== this.s.turn && deaths.some(d => !d.token)) {
          c.processionTurn54 = this.s.turn;
          queue(this, src, [{ k: 'token', id: 'token_zombie_decayed', n: 1 }]);
        }
        continue;
      }
      if (effect === 'vraan') {
        if (c.vraanTurn53 !== this.s.turn && deaths.some(d => d.pl === src.pl && d.uid !== src.uid)) {
          c.vraanTurn53 = this.s.turn;
          queue(this, src, [op('drainOpponents', { n: 2 })]);
        }
        continue;
      }
      for (const d of deaths) {
        if (effect === 'midnight54' && d.pl === src.pl && !d.token) {
          queue(this, src, [op('reaperDamage54', { lifelink: this.kw(c, 'lifelink') }), { k: 'draw', n: 1 }]);
        }
        if (effect === 'drainPlayer' ||
            (effect === 'yahenni' && d.pl !== src.pl) ||
            ((effect === 'drainOpponent' || effect === 'drainOpponents') && d.pl === src.pl) ||
            ((effect === 'zombieLoss' || effect === 'zombieTargetLoss') && d.pl === src.pl && d.zombie && d.uid !== src.uid) ||
            (effect === 'makeBlood' && d.pl === src.pl && (d.uid === src.uid || !d.token))) {
          queue(this, src, [op(effect)]);
        }
      }
    }
    return result;
  };

  P.emit = function (e) {
    const result = base.emit.call(this, e);
    if (e.t === 'die') this._death53?.actual.add(e.uid);
    if (e.t === 'enter' && e.token && isBlood(this, this.find(e.uid)) && blood(this, e.pl).length >= 5) {
      for (const { c, d } of this.sources(e.pl)) if (c && d.mech?.bloodTransform53) queue(this, ref(c), [op('transformBlood')]);
    }
    if (e.t === 'attack') {
      const count = e.uids.map(uid => this.find(uid)).filter(c => c && this.hasType(c, 'Vampiro')).length;
      if (count) for (const { c, d } of this.sources(e.pl)) {
        if (c && d.mech?.vampireAttack53) for (let i = 0; i < count; i++) queue(this, ref(c), [op('drainOpponents')]);
      }
    }
    return result;
  };

  P.abilityOK = function (c, a, k) {
    if (a?.sacrifice53 && !sacrifices(this, c, a.sacrifice53).length) return false;
    if (a?.discard53 && !this.P(c.pl).hand.length) return false;
    if (a?.life53 && (this.P(c.pl).life < a.life53 || c.paidLifeTurn53 === this.s.turn)) return false;
    return base.abilityOK.call(this, c, a, k);
  };

  P.useAbility = function (pl, source, k, target, ...rest) {
    const c = this.current(source), a = c && this.abilities(c)[k];
    if (!a || !(a.sacrifice53 || a.discard53 || a.life53)) return base.useAbility.call(this, pl, source, k, target, ...rest);
    if (c.pl !== pl || this.blanked(c) || !this.abilityOK(c, a, k)) return false;
    if (a.life53 || target != null) return payAbility(this, pl, ref(c), k, target);
    const choices = a.discard53 ? this.P(pl).hand.map(x => option(x, 8 - MR.parseCost(CARDS[x.id].cost).mv))
      : sacrifices(this, c, a.sacrifice53).map(x => option(x, (x.token ? 10 : 5) - this.stats(x).p));
    this.ask(pl, CARDS[c.id].name, a.discard53 ? 'Elige la carta que vas a descartar como coste.' : 'Elige la criatura que vas a sacrificar como coste.',
      { kind: 'vamp53Cost', source: ref(c), k }, choices.concat(no('Cancelar')));
    return true;
  };

  function payAbility(g, pl, source, k, value) {
    const c = g.current(source), a = c && g.abilities(c)[k];
    if (!a || c.pl !== pl || g.blanked(c) || !g.abilityOK(c, a, k)) return false;
    const victim = a.sacrifice53 && sacrifices(g, c, a.sacrifice53).find(x => x.uid === value);
    if ((a.sacrifice53 && !victim) || (a.discard53 && !g.P(pl).hand.some(x => x.uid === value))) return false;
    if (!g.pay(pl, g.abilityCost(c, a))) return false;
    if (a.life53) {
      c.paidLifeTurn53 = g.s.turn;
      g.lose(pl, a.life53);
    }
    if (a.tap) {
      c.tapped = true;
      g.emit({ t: 'tap', uid: c.uid });
    }
    if (a.discard53) g.discard(pl, value, true);
    const ops = victim && a.useSacrificePower ? a.ops.map(o => ({ ...o, n: g.stats(victim).p })) : a.ops;
    if (victim || a.sacSelf) g.sacrifice([victim || c]);
    queue(g, source, ops);
    g.flush();
    return true;
  }

  function drain(g, pl, target, loss, gain, isTarget) {
    if (isTarget) g.crime(pl, ['P' + target]);
    // Perder y recuperar vida en una sola resolución no abre una verificación de derrota intermedia.
    if (target === pl && gain) g.hit(target, loss);
    else g.lose(target, loss);
    if (gain) g.gain(pl, gain);
  }

  P.op = function (o, ctx) {
    if (o.k !== 'vamp53') return base.op.call(this, o, ctx);
    const pl = ctx.pl, src = ctx.src && this.current(ctx.src), name = CARDS[ctx.src.id].name;
    switch (o.a) {
      case 'makeBlood': this.createTokens(pl, bloodId, 1); return;
      case 'transformBlood':
        if (src?.id === front && blood(this, pl).length >= 5) MR.AV_OPS.transform.call(this, o, ctx, pl, src);
        return;
      case 'animateBlood': {
        const choices = blood(this, pl).map(c => option(c, c.bloodBat53 ? -1 : c.tapped ? 3 : 8));
        if (choices.length) this.ask(pl, name, 'Elige hasta una Sangre que controlas para convertirla en Murciélago.',
          { kind: 'vamp53Blood' }, choices.concat(no('No animar')));
        return;
      }
      case 'drainPlayer':
        this.ask(pl, name, 'Elige qué jugador pierde 1 vida.', { kind: 'vamp53Drain' }, this.targetChoices(pl, this.legal(pl, { tg: 'player' }, 0, [])));
        return;
      case 'zombieTargetLoss': case 'drainOpponent': case 'drainByGain':
        if (this.legal(pl, { tg: 'player' }, 0, []).includes('P' + (1 - pl))) {
          drain(this, pl, 1 - pl, o.a === 'drainByGain' ? ctx.it.n : 1, Number(o.a === 'drainOpponent'), true);
        }
        return;
      case 'zombieLoss': this.lose(1 - pl, 1); return;
      case 'reaperDamage54': {
        const dealt = this.damageToPlayer(pl, 1, pl, src || ctx.src);
        if (dealt > 0 && (src ? this.kw(src, 'lifelink') : o.lifelink)) this.gain(pl, dealt);
        return;
      }
      case 'drainOpponents': drain(this, pl, 1 - pl, o.n || 1, o.n || 1, false); return;
      case 'vampireCounters':
        for (const c of this.creatures(pl)) if (this.hasType(c, 'Vampiro')) this.addCounters(c, 1);
        return;
      case 'yahenni': if (src) this.addCounters(src, 1); return;
      case 'protect': if (src) src.tkw.push('indestructible'); return;
      case 'championDusk': {
        const n = this.creatures(pl).filter(c => this.hasType(c, 'Vampiro')).length;
        if (n) { this.draw(pl, n); this.lose(pl, n); }
        return;
      }
      case 'gourmand': {
        const others = this.creatures(pl).filter(c => c.uid !== ctx.src.uid);
        if (others.length) this.ask(pl, name, 'Puedes sacrificar otra criatura para robar una carta y hacer que Vampire Gourmand no pueda ser bloqueado.',
          { kind: 'vamp53Gourmand', source: ctx.src }, others.map(c => option(c, (c.token ? 12 : 3) - this.stats(c).p)).concat(no('No sacrificar')));
        return;
      }
    }
  };

  P.chooseExtra = function (i, inner) {
    const q = this.s.pending, kind = q?.action?.kind;
    if (!kind?.startsWith('vamp53')) return base.chooseExtra.call(this, i, inner);
    const choice = q.choices[i];
    if (!choice || choice.disabled) return false;
    const { pl, action } = q, value = choice.value;
    this.s.pending = null;
    if (kind === 'vamp53Cost' && value != null) payAbility(this, pl, action.source, action.k, value);
    if (kind === 'vamp53Drain' && /^P[01]$/.test(value)) drain(this, pl, +value[1], 1, 1, true);
    const c = this.find(value);
    if (kind === 'vamp53Blood' && c?.pl === pl && isBlood(this, c)) {
      c.bloodBat53 = true;
      this.cpApplyMods(c, { creature: true, types: ['Murciélago'], base: { p: 2, t: 2 }, kw: ['flying', 'haste'] });
    }
    if (kind === 'vamp53Gourmand' && c?.pl === pl && c.uid !== action.source.uid && this.isCreature(c)) {
      this.sacrifice([c]);
      this.draw(pl, 1);
      const attacker = this.current(action.source);
      if (attacker) attacker.tkw.push('unblockable');
    }
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module !== 'undefined' && module.exports ? require('./ns.js') : window.MR);
