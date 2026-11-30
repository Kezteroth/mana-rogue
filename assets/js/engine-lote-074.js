/* Reglas de motor para el Lote v0.2.74 (25 cartas de C7 · Nick Fury) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const parseCost = MR.parseCost;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});
  const clone = x => JSON.parse(JSON.stringify(x));

  const HOOKS = [
    'resolve', 'manaSources', 'cpManaDefs', 'payment', 'pay', 'clearMana', 'cleanup',
    'legal', 'abilityCost', 'abilityOK', 'useAbility', 'addCounters',
    'createTokens', 'cpCopyRaw', 'enter', 'op', 'emit', 'hurt', 'damageToPlayer',
    'strike', 'avCombatHit', 'declareBlockers', 'continueAfterChoice',
    'canExternal', 'canCastGrave', 'extraOp', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const AVB = {
    h34Quinjet: AV.h34Quinjet,
    h34RaisePalisade: AV.h34RaisePalisade,
    h34SlowBlink: AV.h34SlowBlink,
    h34SilverSableEtb: AV.h34SilverSableEtb,
    h34SilverSableAtk: AV.h34SilverSableAtk,
    h34WestCoast: AV.h34WestCoast
  };

  function ref74(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function mvOf(id) {
    if (!id || !C[id]) return 0;
    if (MR.mv) return MR.mv(id);
    return (parseCost && C[id].cost ? parseCost(C[id].cost).mv : 0) || 0;
  }

  function isHero74(g, c) {
    return !!c && g.isCreature(c) && g.hasType(c, 'Héroe');
  }

  function targetablePerm(g, pl, c) {
    if (!c || !g.current(c)) return false;
    if (g.kw && g.kw(c, 'shroud')) return false;
    if (c.pl !== pl && ((g.kw && g.kw(c, 'hexproof')) || (g.hexproof && g.hexproof(c)))) return false;
    return true;
  }

  function isModified74(g, c) {
    if (!c || !g.isCreature(c)) return false;
    if ((c.counters || 0) > 0) return true;
    if (Object.values(c.avCounters || {}).some(v => v > 0)) return true;
    if ((c.kwCounters || []).length > 0 || (c.counterKw || []).length > 0) return true;
    return g.P(c.pl).field.some(a =>
      a.attached && a.attached.uid === c.uid && (g.hasType(a, 'Equipo') || g.hasType(a, 'Aura'))
    );
  }

  function suspendProp(obj, prop, restores) {
    if (!obj || !obj[prop]) return;
    const prev = obj[prop];
    obj[prop] = typeof prev === 'number' ? 0 : false;
    restores.push(() => { obj[prop] = prev; });
  }

  function suspendFx(d, prop, fn) {
    if (!d) return fn();
    const restores = [];
    suspendProp(F(d), prop, restores);
    suspendProp(d.mech, prop, restores);
    if (!restores.length) return fn();
    try {
      return fn();
    } finally {
      for (let i = restores.length - 1; i >= 0; i--) restores[i]();
    }
  }

  function resolveWards74(g, pl, src, oppUids, paidOps, label, declinedOps) {
    const wards = [];
    const seen = new Set();
    for (const u of (oppUids || [])) {
      if (u == null || typeof u !== 'number' || seen.has(u)) continue;
      seen.add(u);
      const t = g.find(u);
      if (t && t.pl !== pl && g.wardFor && g.wardFor(pl, u)) wards.push(u);
    }
    if (!wards.length) {
      for (const o of (paidOps || [])) {
        g.op(o, { pl, src, targets: o.uid != null ? [o.uid] : [] });
      }
      return;
    }
    const declinedQueue = (declinedOps && declinedOps.length)
      ? [{ pl, src: ref74(src), targets: [], ops: declinedOps, name: label || 'Habilidad' }]
      : [];
    const first = wards.shift();
    g.offerWard(pl, first, {
      kind: 'queuedOps',
      paid: [{
        pl,
        src: ref74(src),
        targets: [],
        ops: [{ k: 'mech', a: 'l74WardChain', wards, paidOps: paidOps || [], declinedOps: declinedOps || [], name: label || 'Habilidad' }],
        name: label || 'Habilidad'
      }],
      declined: declinedQueue
    });
  }

  function dealSourceDamage(g, fromPl, src, target, amount, hadDt, hadLl) {
    if (!(amount > 0)) return 0;
    let dealt = 0;
    if (typeof target === 'string' && target.startsWith('P')) {
      const targetPl = +target.slice(1);
      dealt = g.damageToPlayer(targetPl, amount, fromPl, src) || 0;
    } else {
      const t = g.find(target);
      if (!t || !g.current(t)) return 0;
      dealt = g.hurt(t, amount, !!hadDt, fromPl, src) || 0;
    }
    if (hadLl && dealt > 0) g.gain(fromPl, dealt);
    return dealt;
  }

  function queueReedBatch(g, pl) {
    for (const s of g.P(pl).field) {
      if (F(C[s.id]).reedTokenDraw34 && !(g.blanked && g.blanked(s))) {
        g.q.push({
          pl,
          src: ref74(s),
          ops: [{ k: 'mech', a: 'l74ReedDraw' }],
          name: C[s.id].name
        });
      }
    }
  }

  function triggerThingForHeroDamage(g, fromPl) {
    for (const s of g.P(fromPl).field) {
      if (F(C[s.id]).benGrimm34 && !(g.blanked && g.blanked(s))) {
        g.q.push({
          pl: fromPl,
          src: ref74(s),
          ops: [{ k: 'mech', a: 'l74ThingCounter', srcRef: ref74(s) }],
          name: C[s.id].name
        });
      }
    }
  }

  function isManaOnlyOps(ops) {
    if (!Array.isArray(ops) || !ops.length) return false;
    return ops.every(o => o && (o.isMana || o.a === 'addMana' || o.a === 'cpMana'));
  }

  function isUsefulEchoCopy(t) {
    return (t.ops || []).some(o =>
      o && (o.k === 'draw' || o.k === 'ctr' || o.k === 'token' ||
        /Counter|Draw|Token|Blink|Reflect|Ping|IronFist|RunPowerup|Sable|Thing|Sue|Reed|Quinjet|TrickShot|Hawkeye|Trick|Wings|WarMachine/i.test(o.a || ''))
    );
  }

  function openIronFistTarget(g, pl, srcRef, rem, allocs, nCounters) {
    const pickedUids = allocs.map(x => x.target);
    const legal = g.legal(pl, { tg: 'any' }, 0, pickedUids);
    if (!rem || allocs.length >= 5 || !legal.length) {
      finalizeIronFist(g, pl, srcRef, allocs, nCounters);
      return;
    }
    const choices = legal.map(u => {
      if (typeof u === 'string') {
        const tpl = +u.slice(1);
        const opp = tpl !== pl;
        return {
          label: (opp ? 'Rival: ' : 'Tú: ') + g.who(tpl) + ' (' + g.P(tpl).life + ' vidas)',
          value: u,
          score: opp ? (g.P(tpl).life <= rem ? 100 : 14) : -50
        };
      }
      const c = g.find(u);
      const st = g.stats(c);
      const kills = (c.damage + rem) >= st.t;
      return {
        label: (c.pl !== pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (' + st.p + '/' + st.t + ')',
        id: c.id,
        value: u,
        score: c.pl !== pl ? (kills ? 25 : 10) + st.p : -15
      };
    });
    if (!allocs.length) {
      choices.push({ label: '0 objetivos (solo +5/+5)', value: null, score: 1 });
    }
    g.ask(
      pl,
      'Iron Fist · Power-up (' + rem + ' daño restante)',
      allocs.length
        ? 'Elige otro objetivo (' + allocs.length + '/5) para dividir los ' + rem + ' puntos de daño restantes:'
        : 'Elige hasta 5 objetivos para repartir 5 puntos de daño (o 0 objetivos):',
      { kind: 'l74_ironfist_target', srcRef, rem, allocs, nCounters },
      choices
    );
  }

  function finalizeIronFist(g, pl, srcRef, allocs, nCounters) {
    const s = srcRef ? (g.current(srcRef) || g.find(srcRef.uid)) : null;
    if (!allocs.length) {
      if (s && g.current(s) && nCounters > 0) g.addCounters(s, nCounters);
      return;
    }
    const oppTargets = allocs.map(a => a.target).filter(u => {
      if (typeof u === 'string') return +u.slice(1) !== pl;
      const t = g.find(u);
      return t && t.pl !== pl;
    });
    if (oppTargets.length && g.crime) g.crime(pl, oppTargets);
    const hadDt = !!(s && g.kw && g.kw(s, 'deathtouch'));
    const hadLl = !!(s && g.kw && g.kw(s, 'lifelink'));
    const paidOps = [{
      k: 'mech',
      a: 'l74IronFistResolve',
      srcRef,
      allocs,
      nCounters,
      hadDt,
      hadLl
    }];
    resolveWards74(g, pl, s, oppTargets, paidOps, 'Iron Fist, Hero for Hire');
  }

  function openQuinjetHand(g, pl) {
    const p = g.P(pl);
    const heroes = p.hand.filter(c => C[c.id].type === 'creature' && g.cardHasType(pl, C[c.id], 'Héroe'));
    if (!heroes.length) return;
    const choices = heroes.map(c => ({
      label: 'Poner en el campo: ' + C[c.id].name,
      id: c.id,
      value: c.uid,
      score: 12 + mvOf(c.id) * 3
    }));
    choices.push({ label: 'No poner ninguna carta', value: null, score: 0 });
    g.ask(pl, 'Avengers Quinjet · Mano', 'Puedes poner una carta de criatura Héroe de tu mano en el campo de batalla:', {
      kind: 'l74_quinjet_hand'
    }, choices);
  }

  function openQuinjetGrave(g, pl) {
    const p = g.P(pl);
    const heroes = p.grave.filter(c => C[c.id].type === 'creature' && g.cardHasType(pl, C[c.id], 'Héroe'));
    if (!heroes.length) return;
    const choices = heroes.map(c => ({
      label: 'Recuperar: ' + C[c.id].name,
      id: c.id,
      value: c.uid,
      score: 10 + mvOf(c.id) * 2
    }));
    g.ask(pl, 'Avengers Quinjet · Cementerio', 'Elige una carta de criatura Héroe objetivo de tu cementerio para devolverla a tu mano:', {
      kind: 'l74_quinjet_grave'
    }, choices);
  }

  /* ── Operaciones auxiliares serializables ── */
  Object.assign(AV, {
    l74WardChain(o, ctx) {
      const g = this;
      const wards = (o.wards || []).slice();
      while (wards.length) {
        const next = wards.shift();
        const t = g.find(next);
        if (t && t.pl !== ctx.pl && g.wardFor && g.wardFor(ctx.pl, next)) {
          const declinedQueue = (o.declinedOps && o.declinedOps.length)
            ? [{ pl: ctx.pl, src: ref74(ctx.src), targets: [], ops: o.declinedOps, name: o.name || 'Habilidad' }]
            : [];
          g.offerWard(ctx.pl, next, {
            kind: 'queuedOps',
            paid: [{
              pl: ctx.pl,
              src: ref74(ctx.src),
              targets: [],
              ops: [{ k: 'mech', a: 'l74WardChain', wards, paidOps: o.paidOps || [], declinedOps: o.declinedOps || [], name: o.name }],
              name: o.name || 'Habilidad'
            }],
            declined: declinedQueue
          });
          return;
        }
      }
      for (const item of (o.paidOps || [])) {
        g.op(item, { pl: ctx.pl, src: ctx.src, targets: item.uid != null ? [item.uid] : [] });
      }
    },

    l74AskPowerupPing(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || ctx.src;
      const list = this.legal(ctx.pl, { tg: 'any' }, 0, []);
      if (!list.length) {
        if (s && this.current(s) && o.nCounters > 0) this.addCounters(s, o.nCounters);
        return;
      }
      const choices = list.map(u => {
        if (typeof u === 'string') {
          const tpl = +u.slice(1);
          const opp = tpl !== ctx.pl;
          return {
            label: (opp ? 'Rival: ' : 'Tú: ') + this.who(tpl) + ' (' + this.P(tpl).life + ' vidas)',
            value: u,
            score: opp ? (this.P(tpl).life <= o.dmg ? 100 : 12) : -50
          };
        }
        const t = this.find(u);
        const st = this.stats(t);
        const kills = (t.damage + o.dmg) >= st.t;
        return {
          label: (t.pl !== ctx.pl ? 'Rival: ' : 'Tu: ') + C[t.id].name + ' (' + st.p + '/' + st.t + ')',
          id: t.id,
          value: u,
          score: t.pl !== ctx.pl ? ((kills ? 25 : 8) + st.p) : -15
        };
      });
      this.ask(
        ctx.pl,
        (s && C[s.id] ? C[s.id].name : 'Power-up') + ' · Power-up',
        'Elige cualquier objetivo para hacerle ' + o.dmg + ' punto de daño:',
        { kind: 'l74_powerup_ping', srcRef: o.srcRef, dmg: o.dmg, nCounters: o.nCounters, hadDt: o.hadDt, hadLl: o.hadLl },
        choices
      );
    },

    l74AskIronFist(o) {
      openIronFistTarget(this, o.pl, o.srcRef, o.dmg, [], o.nCounters);
    },

    l74PowerupPingResolve(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || ctx.src;
      if (s && this.current(s) && o.nCounters > 0) {
        this.addCounters(s, o.nCounters);
      }
      const dealer = (s && this.current(s)) ? s : (o.srcRef || s);
      const hadDt = !!(dealer && this.kw && this.kw(dealer, 'deathtouch')) || !!o.hadDt;
      const hadLl = !!(dealer && this.kw && this.kw(dealer, 'lifelink')) || !!o.hadLl;
      dealSourceDamage(this, ctx.pl, dealer, o.target, o.dmg || 1, hadDt, hadLl);
    },

    l74IronFistResolve(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || ctx.src;
      const dealer = (s && this.current(s)) ? s : (o.srcRef || s);
      const hadDt = !!(dealer && this.kw && this.kw(dealer, 'deathtouch')) || !!o.hadDt;
      const hadLl = !!(dealer && this.kw && this.kw(dealer, 'lifelink')) || !!o.hadLl;
      for (const item of (o.allocs || [])) {
        dealSourceDamage(this, ctx.pl, dealer, item.target, item.amt, hadDt, hadLl);
      }
      if (s && this.current(s) && o.nCounters > 0) {
        this.addCounters(s, o.nCounters);
      }
    },

    l74RunPowerup(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || ctx.src;
      if (!s || !this.current(s)) return;
      const pu = o.pu || F(C[s.id]).powerup34;
      if (!pu) return;
      if (pu.n) this.addCounters(s, pu.n);
      if (pu.kwCounter && this.addKwCounter) this.addKwCounter(s, pu.kwCounter);
      else if (pu.kwCounter && !s.tkw.includes(pu.kwCounter)) s.tkw.push(pu.kwCounter);
      if (pu.tempKw) for (const kw of pu.tempKw) if (!s.tkw.includes(kw)) s.tkw.push(kw);
      if (pu.teamPump) {
        for (const ally of this.creatures(ctx.pl)) {
          if (ally.uid !== s.uid) this.op({ k: 'pump', w: 't', p: pu.teamPump[0], t: pu.teamPump[1] }, { pl: ctx.pl, src: s, targets: [ally.uid] });
        }
      }
      if (pu.token) this.createTokens(ctx.pl, pu.token, 1);
      if (pu.drawFerocious) {
        const n = this.creatures(ctx.pl).filter(x => this.stats(x).p >= 4).length;
        if (n > 0) this.draw(ctx.pl, n);
      }
      if (pu.impulse) {
        const p = this.P(ctx.pl);
        const top = p.lib.shift();
        if (top) {
          top.playPl = ctx.pl;
          top.owner = top.owner == null ? ctx.pl : top.owner;
          top.playUntil = this.s.turn + (this.s.active === ctx.pl ? 2 : 1);
          p.exile.push(top);
          this.emit({ t: 'exile', pl: ctx.pl, uid: top.uid, id: top.id });
        }
      }
      if (pu.nickFuryDeploy) {
        const p = this.P(ctx.pl);
        const top = p.lib.splice(0, 7);
        const valid = top.filter(x => {
          const d = C[x.id];
          return MR.hasSubtype(d, 'Héroe') || MR.hasSubtype(d, 'Equipo') || MR.hasSubtype(d, 'Vehículo');
        });
        if (valid.length) {
          const best = valid.sort((a1, b1) => mvOf(b1.id) - mvOf(a1.id))[0];
          const rest = top.filter(x => x.uid !== best.uid);
          this.shuffle(rest);
          p.lib.push(...rest);
          const entered = this.enter(ctx.pl, best, {});
          if (entered && C[entered.id + '__b'] && this.transform) this.transform(entered);
        } else {
          this.shuffle(top);
          p.lib.push(...top);
        }
      }
    },

    l74RunColAbility(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || ctx.src;
      const ab = o.ab;
      if (!ab) return;
      this.abilityEffect(ab, { pl: ctx.pl, src: s || o.srcRef, targets: ctx.targets || [], x: 0 });
    },

    l74SueStormWall(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (!s || (this.blanked && this.blanked(s))) return;
      this.ask(
        ctx.pl,
        'Invisible Woman, Sue Storm',
        'Pusiste uno o más contadores +1/+1 sobre otro Héroe. ¿Crear una ficha Muro 0/4 incolora con Defensor?',
        { kind: 'l74_sue_wall' },
        [
          { label: 'Crear ficha Muro 0/4 con Defensor', value: true, score: 10 },
          { label: 'No crear ficha', value: false, score: 0 }
        ]
      );
    },

    l74ReedDraw(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (!s || (this.blanked && this.blanked(s))) return;
      this.ask(
        ctx.pl,
        'Mister Fantastic, Reed Richards',
        'Entraron una o más fichas bajo tu control. ¿Robar una carta?',
        { kind: 'l74_reed_draw' },
        [
          { label: 'Robar una carta', value: true, score: 12 },
          { label: 'No robar', value: false, score: 0 }
        ]
      );
    },

    l74SableAddCounter(o) {
      const t = this.find(o.uid);
      if (t && this.current(t)) this.addCounters(t, 1);
    },

    l74ThingCounter(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || ctx.src;
      if (!s || !this.current(s) || (this.blanked && this.blanked(s))) return;
      this.addCounters(s, 2);
    },

    l74PantherReflect(o, ctx) {
      const s = o.srcRef ? (this.current(o.srcRef) || this.find(o.srcRef.uid) || o.srcRef) : ctx.src;
      const n = o.n || 1;
      const exclude = o.srcRef ? [o.srcRef.uid] : [];
      const list = this.legal(ctx.pl, { tg: 'any' }, 0, exclude);
      if (!list.length) return;
      const choices = list.map(u => {
        if (typeof u === 'string') {
          const tpl = +u.slice(1);
          const opp = tpl !== ctx.pl;
          return {
            label: (opp ? 'Rival: ' : 'Tú: ') + this.who(tpl) + ' (' + this.P(tpl).life + ' vidas) · ' + n + ' daño',
            value: u,
            score: opp ? (this.P(tpl).life <= n ? 100 : 18) : -50
          };
        }
        const c = this.find(u);
        const st = this.stats(c);
        const kills = (c.damage + n) >= st.t;
        return {
          label: (c.pl !== ctx.pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (' + st.p + '/' + st.t + ') · ' + n + ' daño',
          id: c.id,
          value: u,
          score: c.pl !== ctx.pl ? ((kills ? 28 : 10) + st.p) : -15
        };
      });
      this.ask(
        ctx.pl,
        'Black Panther · Reflejar ' + n + ' daño',
        'Elige cualquier otro objetivo al que Black Panther inflige ' + n + ' puntos de daño:',
        { kind: 'l74_panther_reflect', srcRef: o.srcRef || ref74(s), n, hadDt: !!o.hadDt, hadLl: !!o.hadLl },
        choices
      );
    },

    l74PantherDeal(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || o.srcRef || ctx.src;
      dealSourceDamage(this, ctx.pl, s, o.target, o.n || 1, o.hadDt, o.hadLl);
    }
  });

  /* ── P.resolve: Echo, Perceptive Prodigy (c7_015) copia habilidades activadas/disparadas de criaturas ── */
  P.resolve = function (t) {
    if (
      t &&
      ((!t.spell && !t.announced) || t.cpActivated24 || t.l74EchoActivated) &&
      !t.l74EchoPassed &&
      !t.l74NotAbility &&
      t.src &&
      !t.relic &&
      !isManaOnlyOps(t.ops)
    ) {
      const pl = t.pl;
      const srcC = this.current(t.src) || this.find(t.src.uid);
      const isCreatureSrc = srcC ? this.isCreature(srcC) : !!(t.src.id && C[t.src.id] && MR.hasCardType(C[t.src.id], 'creature'));
      if (isCreatureSrc) {
        const echoes = this.P(pl).field.filter(s => {
          if (!F(C[s.id]).echoCopy74 || s.tapped || (this.blanked && this.blanked(s))) return false;
          if (this.isCreature(s) && s.sick && !this.kw(s, 'haste')) return false;
          if (this.canInstant && !this.canInstant(pl)) return false;
          const prevSkip = this._l74EchoSkipUid;
          this._l74EchoSkipUid = s.uid;
          let canPay = false;
          try {
            canPay = this.payment(pl, { g: 1, c: [], b2src: s.id, b2uid: s.uid }) !== null;
          } finally {
            this._l74EchoSkipUid = prevSkip;
          }
          return canPay;
        });
        if (echoes.length) {
          const useful = isUsefulEchoCopy(t);
          const choices = echoes.map(s => ({
            label: C[s.id].name + ' ({1}, girar): copiar ' + (t.name || 'habilidad'),
            id: s.id,
            value: s.uid,
            score: useful ? 8 : 1
          }));
          choices.push({ label: 'Resolver sin copiar', value: null, score: 3 });
          this.ask(
            pl,
            'Echo, Perceptive Prodigy',
            '¿Pagar {1} y girar Echo para copiar esta habilidad de criatura?',
            { kind: 'l74_echo_copy', t: clone(t) },
            choices
          );
          return;
        }
      }
    }
    return B.resolve.apply(this, arguments);
  };

  /* ── Maná: Echo skip self + Quinjet Technician (c7_037) {T}: {R}{R} solo Power-up ── */
  P.manaSources = function (pl, cost) {
    const out = B.manaSources.apply(this, arguments);
    if (!Array.isArray(out)) return out;
    let list = this._l74EchoSkipUid != null
      ? out.filter(s => !(s && s.card && s.card.uid === this._l74EchoSkipUid))
      : out;
    const p = this.P(pl);
    if (cost && cost.isPowerup && p && (p.powerupMana || 0) > 0 && !this._l74SkipPuPool) {
      list = list.slice();
      for (let k = p.powerupMana - 1; k >= 0; k--) {
        list.unshift({ uid: 'l74PUMana:' + k, colors: 'F' });
      }
    }
    return list;
  };

  P.cpManaDefs = function (pl, cost, existing) {
    const out = B.cpManaDefs.apply(this, arguments);
    if (!Array.isArray(out) || !(cost && cost.isPowerup)) return out;
    for (const x of out) {
      if (!x || !x.c || !F(C[x.c.id]).quinjetPowerMana34 || (this.blanked && this.blanked(x.c))) continue;
      x.colors = 'F';
      x.n = Math.max(x.n || 1, 2);
      x.m = Object.assign({}, x.m, { colors: 'F', n: 2, powerupOnly74: true });
    }
    return out;
  };

  P.pay = function (pl, cost) {
    const p = this.P(pl);
    if (!this._l74SkipPuPool && cost && cost.isPowerup && p && (p.powerupMana || 0) > 0) {
      const plan = this.payment(pl, cost);
      if (plan === null) return false;
      const puUsed = plan.filter(u => typeof u === 'string' && u.startsWith('l74PUMana:')).length;
      if (puUsed > 0) {
        const nc = (cost.c || []).length;
        const reduced = Object.assign({}, cost, { c: (cost.c || []).slice(), cast: cost.cast });
        const dropC = [];
        let dropG = 0;
        plan.forEach((u, idx) => {
          if (typeof u === 'string' && u.startsWith('l74PUMana:')) {
            if (idx < nc) dropC.push(idx);
            else dropG++;
          }
        });
        for (const k of dropC.sort((a, b) => b - a)) reduced.c.splice(k, 1);
        reduced.g = Math.max(0, reduced.g - dropG);
        p.powerupMana = Math.max(0, p.powerupMana - puUsed);
        if (reduced.g <= 0 && !reduced.c.length) return true;
        this._l74SkipPuPool = true;
        try {
          return this.pay(pl, reduced);
        } finally {
          this._l74SkipPuPool = false;
        }
      }
    }

    let puMax = 0;
    if (cost && cost.isPowerup) {
      for (const c of this.P(pl).field) {
        if (!c.tapped && !(this.blanked && this.blanked(c)) && F(C[c.id]).quinjetPowerMana34) {
          if (!(this.isCreature(c) && c.sick && !this.kw(c, 'haste'))) puMax++;
        }
      }
    }
    const poolBeforeF = (p && p.manaPool && p.manaPool.F) || 0;
    const ok = B.pay.apply(this, arguments);
    if (ok && puMax > 0 && p && p.manaPool) {
      const poolAfterF = p.manaPool.F || 0;
      const gained = Math.min(puMax, Math.max(0, poolAfterF - poolBeforeF));
      if (gained > 0) {
        p.manaPool.F -= gained;
        if (p.manaPool.F <= 0) delete p.manaPool.F;
        p.powerupMana = (p.powerupMana || 0) + gained;
      }
    }
    return ok;
  };

  P.clearMana = function () {
    for (const p of (this.s && this.s.players) || []) delete p.powerupMana;
    return B.clearMana.apply(this, arguments);
  };

  P.cleanup = function (i) {
    for (const p of (this.s && this.s.players) || []) delete p.powerupMana;
    return B.cleanup.apply(this, arguments);
  };

  /* ── Helicarrier Strike (c7_019): solo criaturas atacantes o bloqueadoras ── */
  P.legal = function (i, d, slot, chosen) {
    const out = B.legal.apply(this, arguments);
    if (!Array.isArray(out) || !out.length || !d || !F(d).combatCreatureTarget74) return out;
    if (this.s.phase !== 'combat') return [];
    const combatSet = new Set(this.s.attackers || []);
    for (const bs of Object.values(this.s.blocks || {})) {
      for (const bu of (bs || [])) combatSet.add(bu);
    }
    return out.filter(uid => combatSet.has(uid));
  };

  /* ── Costes Power-up (etiqueta isPowerup + Avengers Monitoring Station / freePowerup34 para col_msh_136) ── */
  P.abilityCost = function (c, a) {
    const cost = B.abilityCost.apply(this, arguments);
    if (!a || !(a.powerup34 || a.powerup)) return cost;
    if (a.powerup && !a.powerup34 && c && c.pl != null) {
      const pl = c.pl;
      const hasFree = this.s.active === pl && this.s.h34FreePuTurn !== this.s.turn &&
        this.P(pl).field.some(s => F(C[s.id]).freePowerup34 && !(this.blanked && this.blanked(s)));
      if (hasFree) {
        const freeCost = { g: 0, c: [], fromHand: false, isPowerup: true };
        return freeCost;
      }
    }
    return Object.assign({}, cost, { isPowerup: true });
  };

  P.useAbility = function (pl, source, k, target) {
    const c = this.current(source);
    const a = c && this.abilities(c)[k];

    /* Power-up 034 (c7_016 Extremis, c7_018 Goliath, c7_021 Hercules, c7_025 Iron Fist, c7_031 Molly, c7_034 Pet Avengers, c7_050 White Tiger, c7_007 Black Panther, c7_011 Captain Marvel) */
    if (c && a && a.powerup34 && !a.powerup34.x) {
      if (!this.abilityOK(c, a, k)) return false;
      const pu = a.powerup34;
      const isFree = this.s.active === pl && this.s.h34FreePuTurn !== this.s.turn &&
        this.P(pl).field.some(s => F(C[s.id]).freePowerup34 && !(this.blanked && this.blanked(s)));
      const cost = this.abilityCost(c, a);
      if (!this.pay(pl, cost)) return false;
      if (isFree) this.s.h34FreePuTurn = this.s.turn;
      c.h34PuUsed = true;
      for (const mb of this.P(pl).field) {
        if (F(C[mb.id]).marvelBoy34 && !(this.blanked && this.blanked(mb))) this.addCounters(mb, 1);
      }

      if (pu.ping) {
        const hadDt = !!(this.kw && this.kw(c, 'deathtouch'));
        const hadLl = !!(this.kw && this.kw(c, 'lifelink'));
        this.resolve({
          pl,
          src: ref74(c),
          ops: [{ k: 'mech', a: 'l74AskPowerupPing', srcRef: ref74(c), dmg: pu.ping, nCounters: pu.n || 2, hadDt, hadLl }],
          targets: [],
          l74EchoActivated: true,
          announced: true,
          name: C[c.id].name + ' · Power-up'
        });
        this.flush();
        return true;
      }

      if (pu.ironFistDmg) {
        this.resolve({
          pl,
          src: ref74(c),
          ops: [{ k: 'mech', a: 'l74AskIronFist', pl, srcRef: ref74(c), dmg: pu.ironFistDmg, nCounters: pu.n || 5 }],
          targets: [],
          l74EchoActivated: true,
          announced: true,
          name: C[c.id].name + ' · Power-up'
        });
        this.flush();
        return true;
      }

      this.resolve({
        pl,
        src: ref74(c),
        ops: [{ k: 'mech', a: 'l74RunPowerup', srcRef: ref74(c), pu: clone(pu) }],
        targets: [],
        l74EchoActivated: true,
        announced: true,
        name: C[c.id].name + ' · Power-up'
      });
      this.flush();
      return true;
    }

    /* Habilidades activadas de colección en criaturas (col_msh_136 Human Torch, Johnny Storm) */
    if (c && a && a.kind === 'powerup' && !a.powerup34) {
      if (!this.abilityOK(c, a, k)) return false;
      const isFree = this.s.active === pl && this.s.h34FreePuTurn !== this.s.turn &&
        this.P(pl).field.some(s => F(C[s.id]).freePowerup34 && !(this.blanked && this.blanked(s)));
      if (!this.pay(pl, this.abilityCost(c, a))) return false;
      if (isFree) this.s.h34FreePuTurn = this.s.turn;
      c.colUsed = c.colUsed || {};
      c.colUsed[k] = true;
      for (const mb of this.P(pl).field) {
        if (F(C[mb.id]).marvelBoy34 && !(this.blanked && this.blanked(mb))) this.addCounters(mb, 1);
      }
      this.resolve({
        pl,
        src: ref74(c),
        ops: [{ k: 'mech', a: 'l74RunColAbility', srcRef: ref74(c), ab: clone(a) }],
        targets: target == null ? [] : [target],
        l74EchoActivated: true,
        announced: true,
        name: C[c.id].name + ' · ' + (a.label || 'Habilidad')
      });
      this.flush();
      return true;
    }

    return B.useAbility.apply(this, arguments);
  };

  /* ── Invisible Woman, Sue Storm (c7_024): cada vez (+1/+1 en otro Héroe), opcional Muro 0/4, respeta blanked ── */
  P.addCounters = function (c, n) {
    const out = suspendFx(C.c7_024, 'sueStorm34', () => B.addCounters.apply(this, arguments));
    if (c && n > 0 && isHero74(this, c)) {
      for (const s of this.P(c.pl).field) {
        if (s.uid !== c.uid && F(C[s.id]).sueStorm34 && !(this.blanked && this.blanked(s))) {
          this.q.push({
            pl: c.pl,
            src: ref74(s),
            ops: [{ k: 'mech', a: 'l74SueStormWall' }],
            name: C[s.id].name
          });
        }
      }
    }
    return out;
  };

  /* ── Mister Fantastic, Reed Richards (c7_030): una vez por lote de fichas, sin tope por turno, opcional ── */
  function withTokenBatch(g, fn) {
    const isOuter = !g._l74TokenBatchActive;
    if (isOuter) {
      g._l74TokenBatchActive = true;
      g._l74TokenBatchPls = [];
    }
    try {
      return fn();
    } finally {
      if (isOuter) {
        const pls = g._l74TokenBatchPls || [];
        g._l74TokenBatchActive = false;
        g._l74TokenBatchPls = null;
        for (const pl of pls) queueReedBatch(g, pl);
      }
    }
  }

  P.createTokens = function (pl, id, n, options) {
    return withTokenBatch(this, () => B.createTokens.apply(this, arguments));
  };

  P.cpCopyRaw = function (pl, id, n, mods, options) {
    return withTokenBatch(this, () => B.cpCopyRaw.apply(this, arguments));
  };

  P.op = function (o, ctx) {
    if (o && o.k === 'token') {
      return withTokenBatch(this, () => B.op.apply(this, arguments));
    }
    return B.op.apply(this, arguments);
  };

  P.enter = function (pl, card, opt) {
    const c = suspendFx(C.c7_030, 'reedTokenDraw34', () => B.enter.apply(this, arguments));
    if (c && (c.token || (opt && opt.token))) {
      if (this._l74TokenBatchActive) {
        if (!this._l74TokenBatchPls.includes(c.pl)) this._l74TokenBatchPls.push(c.pl);
      } else {
        queueReedBatch(this, c.pl);
      }
    }
    return c;
  };

  /* ── Luke Cage (c7_029), Black Panther (c7_007), The Thing (c7_048) y Quicksilver (c7_036) ── */
  P.emit = function (e) {
    if (e && e.t === 'attack' && Array.isArray(e.uids) && e.uids.length === 1) {
      const solo = this.find(e.uids[0]);
      if (solo && F(C[solo.id]).selfAttackAlone34 && this.blanked && this.blanked(solo)) {
        return suspendFx(C[solo.id], 'selfAttackAlone34', () => B.emit.apply(this, arguments));
      }
    }
    return B.emit.apply(this, arguments);
  };

  P.avCombatHit = function (c, def, n) {
    return suspendFx(C.c7_048, 'benGrimm34', () => B.avCombatHit.apply(this, arguments));
  };

  P.strike = function (pred) {
    const outer = !this._l74InStrike;
    if (outer) {
      this._l74InStrike = true;
      this._l74StrikeHeroHit = { 0: false, 1: false };
    }
    try {
      return B.strike.apply(this, arguments);
    } finally {
      if (outer) {
        const hits = this._l74StrikeHeroHit || {};
        this._l74InStrike = false;
        this._l74StrikeHeroHit = null;
        for (const pl of [0, 1]) {
          if (hits[pl]) triggerThingForHeroDamage(this, pl);
        }
      }
    }
  };

  P.hurt = function (c, n, dt, pl, source) {
    const shouldReflect = !!(c && F(C[c.id]).pantherReflect34 && !(this.blanked && this.blanked(c)));
    const snap = shouldReflect
      ? {
          pl: c.pl,
          srcRef: ref74(c),
          hadDt: !!(this.kw && this.kw(c, 'deathtouch')),
          hadLl: !!(this.kw && this.kw(c, 'lifelink'))
        }
      : null;
    const dealt = suspendFx(c ? C[c.id] : null, 'pantherReflect34', () => B.hurt.apply(this, arguments));
    if (snap && dealt > 0) {
      this.q.push({
        pl: snap.pl,
        src: snap.srcRef,
        ops: [{ k: 'mech', a: 'l74PantherReflect', srcRef: snap.srcRef, n: dealt, hadDt: snap.hadDt, hadLl: snap.hadLl }],
        name: C[snap.srcRef.id].name
      });
    }
    return dealt;
  };

  P.damageToPlayer = function (targetPl, n, fromPl, source) {
    const dealt = B.damageToPlayer.apply(this, arguments);
    const srcC = source && (this.current(source) || this.find(source.uid) || source);
    if (dealt > 0 && srcC && this.isCreature(srcC) && this.hasType(srcC, 'Héroe')) {
      const heroPl = srcC.pl != null ? srcC.pl : fromPl;
      if (heroPl != null && (fromPl == null || heroPl === fromPl)) {
        if (this._l74InStrike && this._l74StrikeHeroHit) {
          this._l74StrikeHeroHit[heroPl] = true;
        } else {
          triggerThingForHeroDamage(this, heroPl);
        }
      }
    }
    return dealt;
  };

  /* ── White Tiger token (c7t_tiger_god): no puede ser bloqueado por más de una criatura ── */
  P.declareBlockers = function (i, map) {
    for (const [atkUidStr, bs] of Object.entries(map || {})) {
      if (!Array.isArray(bs) || bs.length <= 1) continue;
      const a = this.find(+atkUidStr);
      if (a && F(C[a.id]).maxBlockers74 === 1 && !(this.blanked && this.blanked(a))) return false;
    }
    return B.declareBlockers.apply(this, arguments);
  };

  /* ── Quicksilver, Speedster (c7_036): flash también desde exilio y cementerio ── */
  function withSpeedsterFlash(g, pl, cardId, fn) {
    const d = C[cardId];
    if (!d || d.type === 'land' || d.type === 'instant' || (d.kw || []).includes('flash')) return fn();
    const activeSpeedster = g.P(pl).field.some(s =>
      F(C[s.id]).speedsterFlash34 && s.tapped && !(g.blanked && g.blanked(s))
    );
    if (!activeSpeedster) return fn();
    const orig = d.kw;
    d.kw = (orig || []).concat('flash');
    try {
      return fn();
    } finally {
      d.kw = orig;
    }
  }

  P.canExternal = function (pl, uid, zone) {
    const p = this.P(pl);
    const list = zone === 'library' ? p.lib : p.exile;
    const card = list && list.find(x => x.uid === uid);
    if (!card) return B.canExternal.apply(this, arguments);
    return withSpeedsterFlash(this, pl, card.id, () => B.canExternal.apply(this, arguments));
  };

  P.canCastGrave = function (pl, uid) {
    const card = this.P(pl).grave.find(x => x.uid === uid);
    if (!card) return B.canCastGrave.apply(this, arguments);
    return withSpeedsterFlash(this, pl, card.id, () => B.canCastGrave.apply(this, arguments));
  };

  /* ── Giant-Man (c7_017): reanudación de main1 si una elección en begin pausó finishStartTurn ── */
  P.continueAfterChoice = function () {
    const wasBegin = this.s.phase === 'begin';
    const r = B.continueAfterChoice.apply(this, arguments);
    if (wasBegin && this.s.phase === 'main1' && !this.s.pending && this.s.winner === null) {
      const pl = this.s.active;
      let added = false;
      for (const s of this.P(pl).field) {
        if (F(C[s.id]).giantManMana34 && !(this.blanked && this.blanked(s)) && s.h34GmTurn !== this.s.turn) {
          s.h34GmTurn = this.s.turn;
          const cnt = this.creatures(pl).filter(c => this.stats(c).p >= 4).length;
          if (cnt > 0) {
            this.q.push({ pl, src: ref74(s), ops: [{ k: 'mech', a: 'addMana', colors: 'V'.repeat(cnt), isMana: true }], name: C[s.id].name });
            added = true;
          }
        }
      }
      if (added) this.flush();
    }
    return r;
  };

  /* ── Human Torch (col_msh_136): objetivo rival, crime, daño desde la fuente (dispara The Thing/lifelink) y blanked ── */
  P.extraOp = function (o, ctx) {
    if (o && o.k === 'col' && o.a === 'torch_draw') {
      const pl = ctx.pl;
      const src = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid) || ctx.src);
      if (src && this.blanked && this.blanked(src)) return;
      const hasOtherHero = this.creatures(pl).some(c => (!src || c.uid !== src.uid) && this.hasType(c, 'Héroe'));
      if (!hasOtherHero) return;
      const oppKey = 'P' + (1 - pl);
      if (!this.legal(pl, { tg: 'any' }, 0, []).includes(oppKey)) return;
      if (this.crime) this.crime(pl, [oppKey]);
      const hadLl = !!(src && this.kw && this.kw(src, 'lifelink'));
      const dealt = this.damageToPlayer(1 - pl, 1, pl, src) || 0;
      if (hadLl && dealt > 0) this.gain(pl, dealt);
      return;
    }
    return B.extraOp.apply(this, arguments);
  };

  /* ── AV_OPS corregidos ── */
  Object.assign(AV, {
    h34RaisePalisade(o, ctx) {
      const baseTypes = [
        'Héroe', 'Humano', 'Mutante', 'Científico', 'Soldado', 'Artífice', 'Guerrero',
        'Dinosaurio', 'Zombi', 'Dragón', 'Gato', 'Trasgo', 'Elfo', 'Vampiro',
        'Robot', 'Villano', 'Muro', 'Perro', 'Ave', 'Rana', 'Kree', 'Semidiós', 'Mercenario'
      ];
      const counts = {};
      const scan = (list, sign) => {
        for (const c of list || []) {
          const ts = this.creatureTypes ? this.creatureTypes(c) : ((C[c.id] && C[c.id].types) || []);
          for (const t of ts) {
            if (!t) continue;
            counts[t] = (counts[t] || 0) + sign;
          }
        }
      };
      scan(this.creatures(ctx.pl), 1);
      scan(this.creatures(1 - ctx.pl), -1);
      for (const lc of (this.P(ctx.pl).lib || [])) {
        const d = C[lc.id];
        if (!d || d.type !== 'creature') continue;
        for (const t of (d.types || [])) if (t && !(t in counts)) counts[t] = 0;
      }
      for (const t of baseTypes) if (!(t in counts)) counts[t] = 0;
      const choices = Object.keys(counts)
        .sort((a, b) => counts[b] - counts[a] || a.localeCompare(b))
        .slice(0, 12)
        .map(t => ({
          label: t + (counts[t] !== 0 ? ' (balance ' + (counts[t] > 0 ? '+' : '') + counts[t] + ')' : ''),
          value: t,
          score: 10 + counts[t] * 5
        }));
      this.ask(ctx.pl, 'Raise Repulsor Shields', 'Elige un tipo de criatura que permanece en el campo:', { kind: 'h34_palisade' }, choices);
    },

    h34SlowBlink(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const list = this.creatures(ctx.pl).filter(c => targetablePerm(this, ctx.pl, c));
      if (!list.length) return;
      const choices = list.map(c => ({
        label: C[c.id].name + ' (' + this.stats(c).p + '/' + this.stats(c).t + ')',
        id: c.id,
        value: c.uid,
        score: c.token ? -5 : (8 + mvOf(c.id))
      }));
      choices.push({ label: 'No exiliar ninguna criatura', value: null, score: 1 });
      this.ask(ctx.pl, 'S.H.I.E.L.D. Flying Car', 'Elige hasta una criatura objetivo que controlas para exiliarla hasta el próximo paso final:', {
        kind: 'l74_flying_car_blink'
      }, choices);
    },

    h34SilverSableEtb(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const list = this.legal(ctx.pl, { tg: 'c' }, 0, s ? [s.uid] : []);
      if (!list.length) return;
      const choices = list.map(u => {
        const c = this.find(u);
        return {
          label: (c.pl === ctx.pl ? 'Tu ' : 'Rival ') + C[c.id].name + ' (+1/+1)',
          id: c.id,
          value: u,
          score: c.pl === ctx.pl ? (15 + this.stats(c).p) : -10
        };
      });
      this.ask(ctx.pl, 'Silver Sable · Entrada', 'Elige otra criatura objetivo para poner un contador +1/+1:', {
        kind: 'l74_sable_etb', srcRef: ref74(s)
      }, choices);
    },

    h34SilverSableAtk(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const mods = this.creatures(ctx.pl).filter(c => isModified74(this, c) && targetablePerm(this, ctx.pl, c));
      if (!mods.length) return;
      const choices = mods.map(c => ({
        label: C[c.id].name + ' (' + this.stats(c).p + '/' + this.stats(c).t + ') · vínculo vital',
        id: c.id,
        value: c.uid,
        score: 12 + this.stats(c).p * 2
      }));
      this.ask(ctx.pl, 'Silver Sable · Ataque', 'Elige una criatura modificada objetivo que controlas para darle vínculo vital hasta el final del turno:', {
        kind: 'l74_sable_atk'
      }, choices);
    },

    h34WestCoast(o, ctx) {
      const x = ctx.x || 0;
      if (x > 0) this.draw(ctx.pl, x);
      if (x >= 5 && this.s.winner === null) {
        const p = this.P(ctx.pl);
        const heroes = p.hand.filter(c => {
          const d = C[c.id];
          return d && d.type !== 'land' && this.cardHasType(ctx.pl, d, 'Héroe') && this.canCastFree(ctx.pl, d);
        });
        if (!heroes.length) return;
        const choices = heroes.map(c => ({
          label: 'Lanzar gratis: ' + C[c.id].name,
          id: c.id,
          value: c.uid,
          score: 15 + mvOf(c.id) * 3
        }));
        choices.push({ label: 'No lanzar ningún hechizo', value: null, score: 0 });
        this.ask(ctx.pl, 'West Coast Expansion', 'Puedes lanzar un hechizo de Héroe de tu mano sin pagar su coste de maná:', {
          kind: 'l74_west_coast_cast'
        }, choices);
      }
    },

    h34Quinjet(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const p = this.P(ctx.pl);
      const hasGraveHero = p.grave.some(c => C[c.id].type === 'creature' && this.cardHasType(ctx.pl, C[c.id], 'Héroe'));
      const hasHandHero = p.hand.some(c => C[c.id].type === 'creature' && this.cardHasType(ctx.pl, C[c.id], 'Héroe'));
      this.ask(
        ctx.pl,
        'Avengers Quinjet',
        'Elige un modo:',
        { kind: 'l74_quinjet_mode' },
        [
          { label: 'Poner criatura Héroe de tu mano en el campo', value: 'hand', score: hasHandHero ? 20 : 2 },
          { label: 'Devolver criatura Héroe objetivo del cementerio a tu mano', value: 'grave', disabled: !hasGraveHero, score: hasGraveHero ? 15 : -10 }
        ]
      );
    }
  });

  /* ── Elecciones l74_* ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind || '').startsWith('l74_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices && q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    if (a.kind === 'l74_echo_copy') {
      const orig = a.t;
      orig.l74EchoPassed = true;
      orig.cpActivated24 = false;
      this.q.unshift(orig);
      if (v != null) {
        const echo = this.find(v);
        if (echo && !echo.tapped) {
          let paid = false;
          this._l74EchoSkipUid = echo.uid;
          try {
            paid = this.pay(pl, { g: 1, c: [], b2src: echo.id, b2uid: echo.uid });
          } finally {
            this._l74EchoSkipUid = null;
          }
          if (paid) {
            echo.tapped = true;
            this.emit({ t: 'tap', uid: echo.uid });
            const cp = clone(orig);
            cp.l74EchoPassed = true;
            cp.announced = true;
            cp.name = (cp.name || 'Habilidad') + ' · copia';
            const srcCard = cp.src && (this.find(cp.src.uid) || (cp.src.id ? { uid: cp.src.uid, id: cp.src.id, pl } : null));
            const ab = srcCard && F(C[srcCard.id]).abilities && F(C[srcCard.id]).abilities[cp.abilityIndex];
            if (ab && ab.target && cp.targets && cp.targets.length === 1) {
              const list = this.abilityTargets(srcCard, Object.assign({ kind: 'b2' }, ab));
              if (list.length) {
                this.ask(
                  pl,
                  'Objetivo de la copia (Echo)',
                  'Elige un nuevo objetivo o mantén el actual:',
                  { kind: 'l74_echo_target', t: cp },
                  [{ label: 'Mantener objetivo', value: null, score: 1 }].concat(
                    this.targetChoices(pl, list, ab.target === 'own' || ab.target === 'own_artifact')
                  )
                );
                return true;
              }
            }
            this.q.unshift(cp);
          }
        }
      }
      if (!inner && !this.s.pending) this.continueAfterChoice();
      return true;
    }

    if (a.kind === 'l74_echo_target') {
      if (v != null) a.t.targets = [v];
      this.q.unshift(a.t);
      if (!inner && !this.s.pending) this.continueAfterChoice();
      return true;
    }

    if (a.kind === 'l74_powerup_ping') {
      const s = a.srcRef ? (this.current(a.srcRef) || this.find(a.srcRef.uid)) : null;
      const isOpp = typeof v === 'string' ? (+v.slice(1) !== pl) : (this.find(v) && this.find(v).pl !== pl);
      if (isOpp && this.crime) this.crime(pl, [v]);
      resolveWards74(
        this,
        pl,
        s,
        isOpp ? [v] : [],
        [{ k: 'mech', a: 'l74PowerupPingResolve', srcRef: a.srcRef, target: v, dmg: a.dmg, nCounters: a.nCounters, hadDt: a.hadDt, hadLl: a.hadLl }],
        s && C[s.id] ? C[s.id].name : 'Power-up'
      );
    } else if (a.kind === 'l74_ironfist_target') {
      if (v == null) {
        finalizeIronFist(this, pl, a.srcRef, a.allocs || [], a.nCounters || 5);
      } else if (a.rem === 1 || (a.allocs || []).length >= 4) {
        const nextAllocs = (a.allocs || []).concat({ target: v, amt: a.rem });
        finalizeIronFist(this, pl, a.srcRef, nextAllocs, a.nCounters || 5);
      } else {
        const amtChoices = [];
        for (let d = a.rem; d >= 1; d--) {
          amtChoices.push({ label: d + ' punto' + (d === 1 ? '' : 's') + ' de daño', value: d, score: d === a.rem ? 20 : d });
        }
        this.ask(
          pl,
          'Iron Fist · Cantidad de daño',
          '¿Cuántos de los ' + a.rem + ' puntos de daño asignas a este objetivo?',
          { kind: 'l74_ironfist_amt', srcRef: a.srcRef, target: v, rem: a.rem, allocs: a.allocs || [], nCounters: a.nCounters || 5 },
          amtChoices
        );
        return true;
      }
    } else if (a.kind === 'l74_ironfist_amt') {
      const nextAllocs = (a.allocs || []).concat({ target: a.target, amt: v });
      const nextRem = (a.rem || 0) - v;
      openIronFistTarget(this, pl, a.srcRef, nextRem, nextAllocs, a.nCounters || 5);
      if (this.s.pending) return true;
    } else if (a.kind === 'l74_sue_wall') {
      if (v === true) this.createTokens(pl, 'c7t_wall04', 1);
    } else if (a.kind === 'l74_reed_draw') {
      if (v === true) this.draw(pl, 1);
    } else if (a.kind === 'l74_flying_car_blink') {
      if (v != null) {
        const t = this.find(v);
        if (t && this.current(t)) {
          const owner = t.owner == null ? t.pl : t.owner;
          const wasToken = !!t.token;
          if (this.exileFromPlay) this.exileFromPlay(t);
          else {
            const f = this.P(t.pl).field;
            const ix = f.indexOf(t);
            if (ix >= 0) {
              const card = f.splice(ix, 1)[0];
              if (!wasToken) this.P(owner).exile.push(card);
              this.emit({ t: 'exile', pl: t.pl, uid: card.uid, id: card.id });
            }
          }
          if (!wasToken) {
            this.s.h34EndReturn = this.s.h34EndReturn || [];
            this.s.h34EndReturn.push({ uid: t.uid, owner });
          }
        }
      }
    } else if (a.kind === 'l74_sable_etb') {
      const s = a.srcRef ? (this.current(a.srcRef) || this.find(a.srcRef.uid)) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWards74(this, pl, s, oppUids, [{ k: 'mech', a: 'l74SableAddCounter', uid: v }], 'Silver Sable, Mercenary Leader');
      }
    } else if (a.kind === 'l74_sable_atk') {
      if (v != null) {
        const t = this.find(v);
        if (t && this.current(t) && !t.tkw.includes('lifelink')) t.tkw.push('lifelink');
      }
    } else if (a.kind === 'l74_west_coast_cast') {
      if (v != null) {
        const card = this.P(pl).hand.find(x => x.uid === v);
        if (card) {
          this.launch(pl, { card, zone: 'hand', targets: [], free: true, via: 'West Coast Expansion' });
        }
      }
    } else if (a.kind === 'l74_quinjet_mode') {
      if (v === 'hand') {
        openQuinjetHand(this, pl);
        if (this.s.pending) return true;
      } else if (v === 'grave') {
        openQuinjetGrave(this, pl);
        if (this.s.pending) return true;
      }
    } else if (a.kind === 'l74_quinjet_hand') {
      if (v != null) {
        const p = this.P(pl);
        const ix = p.hand.findIndex(c => c.uid === v);
        if (ix >= 0) this.enter(pl, p.hand.splice(ix, 1)[0], {});
      }
    } else if (a.kind === 'l74_quinjet_grave') {
      if (v != null) {
        const p = this.P(pl);
        const ix = p.grave.findIndex(c => c.uid === v);
        if (ix >= 0) p.hand.push(p.grave.splice(ix, 1)[0]);
      }
    } else if (a.kind === 'l74_panther_reflect') {
      const s = a.srcRef ? (this.current(a.srcRef) || this.find(a.srcRef.uid) || a.srcRef) : null;
      const isOpp = typeof v === 'string' ? (+v.slice(1) !== pl) : (this.find(v) && this.find(v).pl !== pl);
      if (isOpp && this.crime) this.crime(pl, [v]);
      resolveWards74(
        this,
        pl,
        s,
        isOpp ? [v] : [],
        [{ k: 'mech', a: 'l74PantherDeal', srcRef: a.srcRef, target: v, n: a.n, hadDt: a.hadDt, hadLl: a.hadLl }],
        'Black Panther, Most Dangerous'
      );
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
