/* Reglas de motor para el Lote v0.2.68 (25 cartas de C6 · Capitán América) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const parseCost = MR.parseCost;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  const HOOKS = [
    'playable', 'launch', 'enter', 'die', 'emit', 'finishStartTurn',
    'continueAfterChoice', 'start', 'keep', 'hexproof', 'kw', 'canBlock', 'legal',
    'abilities', 'abilityOK', 'useAbility', 'chooseExtra', 'discard'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const AVB = {
    h34ChampionsEtb: AV.h34ChampionsEtb,
    h34Crossover: AV.h34Crossover,
    h34DestroyEvil: AV.h34DestroyEvil,
    h34HawkeyeArrows: AV.h34HawkeyeArrows,
    h34TrickShot: AV.h34TrickShot,
    h34HeroicTeamwork: AV.h34HeroicTeamwork,
    h34MethodsMighty: AV.h34MethodsMighty,
    h34MurdockCrusade: AV.h34MurdockCrusade,
    h34NightNurse: AV.h34NightNurse,
    h34NighthawkBuff: AV.h34NighthawkBuff,
    h34SagaChapter: AV.h34SagaChapter
  };

  function ref68(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function mvOf(id) {
    if (!id || !C[id]) return 0;
    if (MR.mv) return MR.mv(id);
    return (parseCost && C[id].cost ? parseCost(C[id].cost).mv : 0) || 0;
  }

  function targetablePerm(g, pl, c) {
    if (!c || !g.current(c)) return false;
    if (g.kw && g.kw(c, 'shroud')) return false;
    if (c.pl !== pl && ((g.kw && g.kw(c, 'hexproof')) || (g.hexproof && g.hexproof(c)))) return false;
    return true;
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

  function hasLiveKidLoki(g, pl) {
    if (pl == null || !g.P || !g.P(pl)) return false;
    return g.P(pl).field.some(x => F(C[x.id]).kidLokiHex34 && !(g.blanked && g.blanked(x)));
  }

  function withH34BlankSync(g, fn) {
    const saved = [];
    if (g.s && Array.isArray(g.s.players)) {
      for (const p of g.s.players) {
        for (const c of (p.field || [])) {
          if (g.blanked && g.blanked(c)) {
            saved.push([c, Object.prototype.hasOwnProperty.call(c, '_h34Blanked'), c._h34Blanked]);
            c._h34Blanked = true;
          }
        }
      }
    }
    try {
      return fn();
    } finally {
      for (const [c, had, val] of saved) {
        if (had) c._h34Blanked = val;
        else delete c._h34Blanked;
      }
    }
  }

  function legalDestroyEvilTargets(g, pl) {
    const seen = new Set();
    const list = [];
    for (const side of [1 - pl, pl]) {
      for (const c of g.P(side).field) {
        if (!targetablePerm(g, pl, c)) continue;
        const isBigC = g.isCreature(c) && g.stats(c).t >= 4;
        const isEnch = g.permanentType && g.permanentType(c, 'enchantment');
        if ((isBigC || isEnch) && !seen.has(c.uid)) {
          seen.add(c.uid);
          list.push(c);
        }
      }
    }
    return list;
  }

  function legalMurdockTargets(g, pl) {
    const bigC = [];
    const bigE = [];
    for (const side of [1 - pl, pl]) {
      for (const c of g.P(side).field) {
        if (!targetablePerm(g, pl, c)) continue;
        if (g.isCreature(c) && g.stats(c).t >= 4) bigC.push(c);
        if (g.permanentType && g.permanentType(c, 'enchantment') && mvOf(c.id) >= 4) bigE.push(c);
      }
    }
    return { bigC, bigE };
  }

  function resolveWardsThen(g, pl, src, oppUids, paidOps, label) {
    const wards = [];
    const seen = new Set();
    for (const u of (oppUids || [])) {
      if (u == null || seen.has(u)) continue;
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
    const first = wards.shift();
    g.offerWard(pl, first, {
      kind: 'queuedOps',
      paid: [{
        pl,
        src: ref68(src),
        targets: [],
        ops: [{ k: 'mech', a: 'l68WardChain', wards, paidOps: paidOps || [], name: label || (src && C[src.id] ? C[src.id].name : 'Hechizo') }],
        name: label || (src && C[src.id] ? C[src.id].name : 'Hechizo')
      }],
      declined: []
    });
  }

  function srcName(c, fallback) {
    return (c && C[c.id] && C[c.id].name) || fallback;
  }

  function queueHawkeyeFromTap(g, c) {
    if (!c || !F(C[c.id]).hawkeyeArrows34 || !g.current(c) || (g.blanked && g.blanked(c))) return;
    if (g.q.some(item => item && item.src && item.src.uid === c.uid && Array.isArray(item.ops) && item.ops.some(o => o && o.a === 'h34HawkeyeArrows'))) {
      return;
    }
    g.q.push({ pl: c.pl, src: c, ops: [{ k: 'mech', a: 'h34HawkeyeArrows' }], name: C[c.id].name });
  }

  function openHawkeyeArrowChoice(g, pl, srcUid, used) {
    const s = g.find(srcUid);
    if (!s || !g.current(s) || (g.blanked && g.blanked(s))) return;
    if ((used || []).length >= 3 || g.payment(pl, { g: 1, c: [] }) === null) return;
    const choices = [];
    if (!used.includes('explosive')) {
      choices.push({ label: 'Explosive ({1}): 2 daños a jugador objetivo', value: 'explosive', score: 8 });
    }
    if (!used.includes('net')) {
      const hasNetTarget = [1 - pl, pl].some(side => g.creatures(side).some(c => targetablePerm(g, pl, c)));
      if (hasNetTarget) {
        choices.push({ label: 'Net ({1}): una criatura objetivo no puede bloquear este turno', value: 'net', score: 6 });
      }
    }
    if (!used.includes('boomerang')) {
      choices.push({ label: 'Boomerang ({1}): descartar una carta y robar una carta', value: 'boomerang', score: 5 });
    }
    if (!choices.length) return;
    choices.push({ label: 'No pagar más flechas', value: null, score: 0 });
    g.ask(
      pl,
      'Hawkeye · Trick Arrows',
      '¿Pagar {1} para elegir una flecha (' + used.length + '/3 usadas)?',
      { kind: 'l68_hawkeye_arrow', src: s.uid, used: used.slice() },
      choices
    );
  }

  function openMethodsStep(g, pl, state) {
    if (state.step === 'art') {
      const arts = [];
      for (const side of [1 - pl, pl]) {
        for (const c of g.P(side).field) {
          if (g.permanentType && g.permanentType(c, 'artifact') && targetablePerm(g, pl, c)) arts.push(c);
        }
      }
      if (arts.length) {
        const choices = arts.map(c => ({
          label: (c.pl !== pl ? 'Rival: ' : 'Tu: ') + C[c.id].name,
          id: c.id,
          value: c.uid,
          score: c.pl !== pl ? 15 : -8
        }));
        choices.push({ label: 'Omitir destruir artefacto', value: null, score: 0 });
        g.ask(pl, 'Methods of the Mighty · Artefacto', 'Elige un artefacto objetivo o pasa al siguiente modo.', {
          kind: 'l68_methods_art', state
        }, choices);
        return;
      }
      state.step = 'tap';
    }

    if (state.step === 'tap') {
      const taps = [];
      for (const side of [1 - pl, pl]) {
        for (const c of g.creatures(side)) {
          if (c.tapped && targetablePerm(g, pl, c)) taps.push(c);
        }
      }
      if (taps.length) {
        const choices = taps.map(c => ({
          label: (c.pl !== pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (' + g.stats(c).p + '/' + g.stats(c).t + ')',
          id: c.id,
          value: c.uid,
          score: c.pl !== pl ? 18 : -10
        }));
        choices.push({ label: 'Omitir destruir criatura girada', value: null, score: 0 });
        g.ask(pl, 'Methods of the Mighty · Criatura girada', 'Elige una criatura girada objetivo o pasa al siguiente modo.', {
          kind: 'l68_methods_tap', state
        }, choices);
        return;
      }
      state.step = 'ctr';
    }

    if (state.step === 'ctr') {
      const hasPrevMode = state.artUid != null || state.tapUid != null;
      if (hasPrevMode) {
        g.ask(pl, 'Methods of the Mighty · Contadores +1/+1', '¿Poner un contador +1/+1 sobre cada criatura que controlas?', {
          kind: 'l68_methods_ctr', state
        }, [
          { label: 'Sí: +1/+1 a cada criatura que controlas', value: true, score: 14 },
          { label: 'No elegir este modo', value: false, score: 0 }
        ]);
        return;
      }
      state.doCtr = true;
    }

    finalizeMethods(g, pl, state);
  }

  function finalizeMethods(g, pl, state) {
    const oppUids = [];
    const paidOps = [];
    const src = state.src ? g.find(state.src) : null;
    if (state.artUid != null) {
      const t = g.find(state.artUid);
      if (t && t.pl !== pl) oppUids.push(t.uid);
      paidOps.push({ k: 'mech', a: 'l68DestroyPerm', uid: state.artUid });
    }
    if (state.tapUid != null) {
      const t = g.find(state.tapUid);
      if (t && t.pl !== pl) oppUids.push(t.uid);
      paidOps.push({ k: 'mech', a: 'l68DestroyPerm', uid: state.tapUid });
    }
    if (state.doCtr) {
      paidOps.push({ k: 'mech', a: 'l68AddTeamCounters' });
    }
    if (oppUids.length && g.crime) g.crime(pl, oppUids);
    resolveWardsThen(g, pl, src, oppUids, paidOps, 'Methods of the Mighty');
  }

  /* ── Operaciones auxiliares serializables ── */
  Object.assign(AV, {
    l68WardChain(o, ctx) {
      const g = this;
      const wards = (o.wards || []).slice();
      while (wards.length) {
        const next = wards.shift();
        const t = g.find(next);
        if (t && t.pl !== ctx.pl && g.wardFor && g.wardFor(ctx.pl, next)) {
          g.offerWard(ctx.pl, next, {
            kind: 'queuedOps',
            paid: [{
              pl: ctx.pl,
              src: ref68(ctx.src),
              targets: [],
              ops: [{ k: 'mech', a: 'l68WardChain', wards, paidOps: o.paidOps || [], name: o.name }],
              name: o.name || 'Hechizo'
            }],
            declined: []
          });
          return;
        }
      }
      for (const opItem of (o.paidOps || [])) {
        g.op(opItem, { pl: ctx.pl, src: ctx.src, targets: opItem.uid != null ? [opItem.uid] : [] });
      }
    },

    l68DestroyPerm(o) {
      const t = this.find(o.uid);
      if (!t || !this.current(t)) return;
      if (this.kw && this.kw(t, 'indestructible')) {
        this.log(srcName(t, 'Objetivo') + ' es indestructible.');
        return;
      }
      this.die([t]);
    },

    l68ExilePerm(o) {
      const t = this.find(o.uid);
      if (!t || !this.current(t)) return;
      if (this.exileFromPlay) this.exileFromPlay(t);
      else {
        const f = this.P(t.pl).field;
        const i = f.indexOf(t);
        if (i >= 0) {
          const card = f.splice(i, 1)[0];
          const owner = card.owner == null ? t.pl : card.owner;
          if (!card.token) this.P(owner).exile.push(card);
          this.emit({ t: 'exile', pl: t.pl, uid: card.uid, id: card.id });
        }
      }
    },

    l68PumpPerm(o, ctx) {
      const t = this.find(o.uid);
      if (!t || !this.current(t)) return;
      this.op({ k: 'pump', w: 't', p: o.p || 0, t: o.t || 0, kw: o.kw || [] }, { pl: ctx.pl, src: ctx.src, targets: [t.uid] });
    },

    l68NoBlockPerm(o) {
      const t = this.find(o.uid);
      if (!t || !this.current(t)) return;
      t.noBlockTurn = this.s.turn;
      this.log(srcName(t, 'Objetivo') + ' no puede bloquear este turno.');
    },

    l68TrickShotDeal(o, ctx) {
      const dealer = (o.dealerRef && (this.current(o.dealerRef) || this.find(o.dealerRef.uid))) || ctx.src;
      const n = o.n || 1;
      const hasLl = !!(dealer && this.kw && this.kw(dealer, 'lifelink'));
      const hasDt = !!(dealer && this.kw && this.kw(dealer, 'deathtouch'));
      let dealt = 0;
      if (o.targetKind === 'perm') {
        const t = this.find(o.uid);
        if (!t || !this.current(t)) return;
        dealt = this.hurt(t, n, hasDt, ctx.pl, dealer) || 0;
      } else if (o.targetKind === 'player') {
        dealt = this.damageToPlayer(o.targetPl, n, ctx.pl, dealer) || 0;
      }
      if (hasLl && dealt > 0) this.gain(ctx.pl, dealt);
    },

    l68AddTeamCounters(o, ctx) {
      for (const c of this.creatures(ctx.pl)) this.addCounters(c, 1);
    },

    l68DrawCards(o, ctx) {
      this.draw(ctx.pl, o.n || 1);
    }
  });

  /* ── Shroud global en objetivos legales (CR 702.18a) ── */
  P.legal = function (i, d, slot, chosen) {
    const out = B.legal.apply(this, arguments);
    if (!Array.isArray(out) || !out.length) return out;
    const raw = this.specs && this.specs(d) ? this.specs(d)[slot] : null;
    const sp = typeof raw === 'string' ? { s: raw } : (raw || {});
    if (sp.attachment) return out;
    return out.filter(uid => {
      if (typeof uid !== 'number') return true;
      const c = this.find(uid);
      if (!c) return true;
      return !(this.kw && this.kw(c, 'shroud'));
    });
  };

  /* ── Pérdida de habilidades activadas cuando la criatura está blanked ── */
  P.abilities = function (c) {
    const out = B.abilities.apply(this, arguments);
    if (!c || !Array.isArray(out) || !(this.blanked && this.blanked(c))) return out;
    return out.filter(a => a && a.kind !== 'b2' && !a.powerup34);
  };

  /* ── Kid Loki (c6_028) y Stature (c6_041) respetan blanked ── */
  P.hexproof = function (c) {
    if (c && c.pl != null && !hasLiveKidLoki(this, c.pl)) {
      return suspendFx(C.c6_028, 'kidLokiHex34', () => B.hexproof.apply(this, arguments));
    }
    return B.hexproof.apply(this, arguments);
  };

  P.kw = function (c, k) {
    if (k === 'hexproof' && c && c.pl != null && !hasLiveKidLoki(this, c.pl)) {
      return suspendFx(C.c6_028, 'kidLokiHex34', () => B.kw.apply(this, arguments));
    }
    if (k === 'unblockable' && c && F(C[c.id]).statureUnblock34 && this.blanked && this.blanked(c)) {
      return suspendFx(C[c.id], 'statureUnblock34', () => B.kw.apply(this, arguments));
    }
    return B.kw.apply(this, arguments);
  };

  P.canBlock = function (blk, atk) {
    if (atk && F(C[atk.id]).statureUnblock34 && this.blanked && this.blanked(atk)) {
      return suspendFx(C[atk.id], 'statureUnblock34', () => B.canBlock.apply(this, arguments));
    }
    return B.canBlock.apply(this, arguments);
  };

  /* ── Blur of Heroism (c6_007), Destroy Evil (c6_018), Murdock's Crusade (c6_031), Quantum Reduction (c6_037) ── */
  P.playable = function (pl, uid) {
    const card = this.P(pl).hand.find(x => x.uid === uid);
    if (card) {
      if (card.id === 'c6_018' && !legalDestroyEvilTargets(this, pl).length) return false;
      if (card.id === 'c6_031') {
        const { bigC, bigE } = legalMurdockTargets(this, pl);
        if (!bigC.length && !bigE.length) return false;
      }
    }
    return withH34BlankSync(this, () => B.playable.apply(this, arguments));
  };

  P.launch = function (pl, a) {
    if (a && a.card && !a.teamwork && this.s.h34LastTeamwork === a.card.uid) {
      delete this.s.h34LastTeamwork;
    }
    if (a && a.card && a.card.id === 'c6_031' && !a._twChecked) {
      const { bigC, bigE } = legalMurdockTargets(this, pl);
      if (!bigC.length || !bigE.length) a._twChecked = true;
    }
    const needTwFlash = !!(a && a.card && F(C[a.card.id]).teamworkFlash34 && !this.canAct(pl));
    const r = B.launch.apply(this, arguments);
    if (needTwFlash && this.s.pending && this.s.pending.action) {
      const act = this.s.pending.action;
      if (act.kind === 'h34_teamwork') {
        act._twRequiredFlash = true;
        for (const ch of (this.s.pending.choices || [])) {
          if (ch.value === false) ch.disabled = true;
        }
      } else if (act.kind === 'h34_teamwork_pick') {
        act._twRequiredFlash = true;
        for (const ch of (this.s.pending.choices || [])) {
          if (ch.value === 'skip') ch.disabled = true;
        }
      }
    }
    return r;
  };

  /* ── Entrada al campo: blank sync, Kid Loki CR 122.6 y fuente de Trick Shot ── */
  P.enter = function (pl, card, opt) {
    const qBefore = this.q.length;
    const c = withH34BlankSync(this, () => B.enter.apply(this, arguments));
    if (c && this.isCreature(c) && (c.counters || 0) > 0) {
      c.h34CounterTurn = this.s.turn;
    }
    if (c && this.q.length > qBefore) {
      for (let i = qBefore; i < this.q.length; i++) {
        const item = this.q[i];
        if (!item || !Array.isArray(item.ops)) continue;
        if (item.ops.some(o => o && o.a === 'h34TrickShot')) {
          item.ops = item.ops.map(o => o && o.a === 'h34TrickShot'
            ? Object.assign({}, o, { enteringRef: ref68(c) })
            : o);
        }
      }
    }
    return c;
  };

  /* ── Bucky Barnes (c6_008) respeta blanked al morir ── */
  P.die = function (list) {
    const blankedBucky = new Set();
    for (const c of (list || [])) {
      if (c && c.id === 'c6_008' && this.current(c) && this.blanked && this.blanked(c)) {
        blankedBucky.add(c.uid);
      }
    }
    const qBefore = this.q.length;
    const r = B.die.apply(this, arguments);
    if (blankedBucky.size && this.q.length > qBefore) {
      const head = this.q.slice(0, qBefore);
      const tail = this.q.slice(qBefore).filter(t => {
        if (!t || !Array.isArray(t.ops) || !t.ops.some(o => o && o.a === 'h34BuckyLook')) return true;
        return !(t.src && blankedBucky.has(t.src.uid));
      });
      this.q.splice(0, this.q.length, ...head, ...tail);
    }
    return r;
  };

  /* ── Night Nurse (c6_032): todo descarte marca h34GraveTurn / graveTurn ── */
  P.discard = function (pl, uid, inner) {
    const p = this.P(pl);
    const gBefore = p ? p.grave.length : 0;
    const r = B.discard.apply(this, arguments);
    if (p && p.grave.length > gBefore) {
      for (let i = gBefore; i < p.grave.length; i++) {
        p.grave[i].h34GraveTurn = this.s.turn;
        p.grave[i].graveTurn = this.s.turn;
      }
    }
    return r;
  };

  /* ── Captain America (c6_009), Champions (c6_015), Hawkeye (c6_021), Peggy (c6_036) ── */
  P.emit = function (e) {
    const qBefore = this.q.length;
    const r = withH34BlankSync(this, () => B.emit.apply(this, arguments));
    if (e && e.t === 'attack' && this.q.length > qBefore) {
      const head = this.q.slice(0, qBefore);
      const tail = this.q.slice(qBefore).filter(item => {
        if (!item || !Array.isArray(item.ops) || !item.ops.some(o => o && o.a === 'h34HawkeyeArrows')) return true;
        const srcC = item.src && (this.current(item.src) || this.find(item.src.uid));
        return !(srcC && this.blanked && this.blanked(srcC));
      });
      this.q.splice(0, this.q.length, ...head, ...tail);
    }
    if (e && e.t === 'tap' && e.uid != null) {
      const c = this.find(e.uid);
      if (c && this.isCreature(c) && c.tapped) {
        const pl = c.pl;
        if (this.s.active === pl && c.h34FirstTapTurn !== this.s.turn) {
          c.h34FirstTapTurn = this.s.turn;
          const hasCap = this.P(pl).field.some(s => F(C[s.id]).capLivingLegend34 && !(this.blanked && this.blanked(s)));
          if (hasCap) {
            c.tapped = false;
            B.emit.call(this, { t: 'untap', uid: c.uid });
          }
        }
        if (!this._l68SkipEmitHawkeye) queueHawkeyeFromTap(this, c);
      }
    }
    return r;
  };

  /* ── Sagas (c6_034): blanked y reanudación tras elección en paso de robar ── */
  P.finishStartTurn = function (pl) {
    return withH34BlankSync(this, () => B.finishStartTurn.apply(this, arguments));
  };

  P.continueAfterChoice = function () {
    const wasBegin = this.s.phase === 'begin';
    const r = B.continueAfterChoice.apply(this, arguments);
    if (wasBegin && this.s.phase === 'main1' && !this.s.pending && this.s.winner === null) {
      const pl = this.s.active;
      const p = this.P(pl);
      let added = false;
      for (const c of (p.field || [])) {
        const f = F(C[c.id]);
        if (f.saga34 && !(this.blanked && this.blanked(c)) && c.h34SagaTurn !== this.s.turn) {
          c.h34SagaTurn = this.s.turn;
          const next = ((c.avCounters && c.avCounters.lore) || 0) + 1;
          this.cpCounter(c, 'lore', 1);
          this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'h34SagaChapter', saga: f.saga34, ch: next }], name: C[c.id].name });
          added = true;
        }
      }
      if (added) this.flush();
    }
    return r;
  };

  /* ── Patriot (c6_035), Stature Power-up X sin tope 6 (c6_041), Hawkeye & Marvel Boy ── */
  P.useAbility = function (pl, source, k, target) {
    const c = this.current(source);
    const a = c && this.abilities(c)[k];
    if (c && a && a.kind === 'b2' && a.target && target != null) {
      const legalTargets = this.abilityTargets ? this.abilityTargets(c, a) : [];
      if (!legalTargets.includes(target)) return false;
    }
    if (c && a && a.powerup34 && a.powerup34.x) {
      if (!this.abilityOK(c, a, k)) return false;
      const baseCost = this.abilityCost(c, a);
      const choices = [];
      for (let x = 0; x <= 40; x++) {
        const probeCost = { g: baseCost.g + x, c: baseCost.c.slice(), fromHand: false };
        if (this.payment(pl, probeCost) === null) break;
        choices.push({ label: 'Power-up · X = ' + x, value: x, score: 5 + x * 4 });
      }
      if (!choices.length) return false;
      this.ask(
        pl,
        C[c.id].name + ' · Power-up',
        'Elige el valor de X para pagar {X}' + (baseCost.c.length ? '{' + baseCost.c.join('}{') + '}' : '') + ':',
        { kind: 'l68_powerup_x', src: ref68(c), pu: a.powerup34, baseCost },
        choices
      );
      return true;
    }

    const qBefore = this.q.length;
    const prevSkip = this._l68SkipEmitHawkeye;
    this._l68SkipEmitHawkeye = true;
    try {
      const res = withH34BlankSync(this, () => B.useAbility.apply(this, arguments));
      if (c && this.blanked && this.blanked(c) && this.q.length > qBefore) {
        const head = this.q.slice(0, qBefore);
        const tail = this.q.slice(qBefore).filter(item => {
          if (!item || !Array.isArray(item.ops) || !item.ops.some(o => o && o.a === 'h34HawkeyeArrows')) return true;
          return !(item.src && item.src.uid === c.uid);
        });
        this.q.splice(0, this.q.length, ...head, ...tail);
      }
      return res;
    } finally {
      this._l68SkipEmitHawkeye = prevSkip;
    }
  };

  /* ── Quicksilver, Brash Blur (c6_038): apertura en mano inicial al confirmar mano ── */
  P.start = function () {
    return suspendFx(C.c6_038, 'openingHand34', () => (B.start ? B.start.apply(this, arguments) : undefined));
  };

  P.keep = function () {
    if (this.s.phase !== 'mulligan') return B.keep.apply(this, arguments);
    for (const pl of [this.s.first, 1 - this.s.first]) {
      const p = this.P(pl);
      const qs = p.hand.find(c => F(C[c.id]).openingHand34 && !c._l68OpeningAsked);
      if (qs) {
        this.ask(
          pl,
          C[qs.id].name + ' · Mano inicial',
          '¿Comenzar la partida con ' + C[qs.id].name + ' en el campo de batalla?',
          { kind: 'l68_opening_hand', pl, uid: qs.uid, id: qs.id },
          [
            { label: 'Comenzar con ' + C[qs.id].name + ' en el campo de batalla', id: qs.id, value: true, score: 50 },
            { label: 'Mantener ' + C[qs.id].name + ' en la mano inicial', id: qs.id, value: false, score: 1 }
          ]
        );
        return true;
      }
    }
    for (const pl of [0, 1]) {
      for (const c of this.P(pl).hand) delete c._l68OpeningAsked;
    }
    return B.keep.apply(this, arguments);
  };

  /* ── AV_OPS corregidos ── */
  Object.assign(AV, {
    h34ChampionsEtb(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || ctx.src);
      const n = Math.max(0, ctx.x || (s && s.xPaid) || 0);
      if (n > 0) this.createTokens(ctx.pl, 'c6t_hero11', n);
    },

    h34Crossover(o, ctx) {
      const p = this.P(ctx.pl);
      const until = this.s.turn + (this.s.active === ctx.pl ? 2 : 1);
      for (let i = 0; i < 2; i++) {
        const c = p.lib.shift();
        if (c) {
          c.playPl = ctx.pl;
          c.owner = c.owner == null ? ctx.pl : c.owner;
          c.playUntil = until;
          p.exile.push(c);
          this.emit({ t: 'exile', pl: ctx.pl, uid: c.uid, id: c.id });
        }
      }
      if (ctx.teamwork || (ctx.src && this.s.h34LastTeamwork === ctx.src.uid)) {
        this.createTokens(ctx.pl, 'ct_treasure', 1);
      }
    },

    h34DestroyEvil(o, ctx) {
      const list = legalDestroyEvilTargets(this, ctx.pl);
      if (!list.length) return;
      const choices = list.map(c => {
        const isBig = this.isCreature(c) && this.stats(c).t >= 4;
        const kindTxt = isBig ? 'Criatura' : 'Encantamiento';
        return {
          label: (c.pl !== ctx.pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (' + kindTxt + ')',
          id: c.id,
          value: c.uid,
          score: c.pl !== ctx.pl ? (isBig ? 20 : 14) : -10
        };
      });
      this.ask(ctx.pl, 'Destroy Evil', 'Elige una criatura con resistencia 4+ o un encantamiento para destruir:', {
        kind: 'l68_destroy_evil', src: ctx.src ? ctx.src.uid : null
      }, choices);
    },

    h34HawkeyeArrows(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (!s || (this.blanked && this.blanked(s))) return;
      openHawkeyeArrowChoice(this, ctx.pl, s.uid, []);
    },

    h34TrickShot(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const n = this.creatures(ctx.pl).filter(c => this.hasType(c, 'Héroe')).length;
      if (!n) return;
      const opp = 1 - ctx.pl;
      const dealerRef = o.enteringRef || ref68(s);
      const choices = [];
      for (const foe of this.creatures(opp)) {
        if (!targetablePerm(this, ctx.pl, foe)) continue;
        const st = this.stats(foe);
        const kills = (foe.damage + n) >= st.t;
        choices.push({ label: `${C[foe.id].name} (${st.p}/${st.t}) · ${n} daño`, id: foe.id, value: { kind: 'perm', uid: foe.uid }, score: (kills ? 25 : 10) + st.p * 2 });
      }
      choices.push({ label: `${this.who(opp)} (Jugador · ${this.P(opp).life} vidas) · ${n} daño`, value: { kind: 'player', pl: opp }, score: this.P(opp).life <= n ? 100 : 12 });
      for (const own of this.creatures(ctx.pl)) {
        if (!targetablePerm(this, ctx.pl, own)) continue;
        const st = this.stats(own);
        choices.push({ label: `Tu ${C[own.id].name} (${st.p}/${st.t}) · ${n} daño`, id: own.id, value: { kind: 'perm', uid: own.uid }, score: -10 });
      }
      choices.push({ label: `${this.who(ctx.pl)} (Tú · ${this.P(ctx.pl).life} vidas) · ${n} daño`, value: { kind: 'player', pl: ctx.pl }, score: -50 });
      this.ask(ctx.pl, 'Hawkeye · Disparo certero', `Elige cualquier objetivo para hacerle ${n} punto${n === 1 ? '' : 's'} de daño:`, {
        kind: 'l68_trickshot', src: s ? s.uid : null, dealerRef, n
      }, choices);
    },

    h34HeroicTeamwork(o, ctx) {
      const t1 = ctx.targets && ctx.targets[0] != null ? this.find(ctx.targets[0]) : null;
      const usedTw = !!(ctx.teamwork || (ctx.src && this.s.h34LastTeamwork === ctx.src.uid));
      const others = this.legal(ctx.pl, { tg: 'c' }, 0, t1 ? [t1.uid] : []);
      if (!others.length) {
        if (t1 && this.current(t1)) this.op({ k: 'pump', w: 't', p: 2, t: 1 }, { pl: ctx.pl, src: ctx.src, targets: [t1.uid] });
        if (usedTw) this.draw(ctx.pl, 1);
        return;
      }
      const choices = others.map(u => {
        const c = this.find(u);
        return {
          label: (c.pl !== ctx.pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (+2/+1)',
          id: c.id,
          value: u,
          score: c.pl === ctx.pl ? 18 : -5
        };
      });
      choices.push({ label: 'Solo un objetivo', value: null, score: 1 });
      this.ask(ctx.pl, 'Heroic Teamwork · 2.º objetivo', 'Elige hasta una segunda criatura objetivo (+2/+1):', {
        kind: 'l68_heroic_tw_second', t1: t1 ? t1.uid : null, usedTw, src: ctx.src ? ctx.src.uid : null
      }, choices);
    },

    h34MethodsMighty(o, ctx) {
      openMethodsStep(this, ctx.pl, {
        step: 'art',
        src: ctx.src ? ctx.src.uid : null,
        artUid: null,
        tapUid: null,
        doCtr: false
      });
    },

    h34MurdockCrusade(o, ctx) {
      const usedTw = !!(ctx.teamwork || (ctx.src && this.s.h34LastTeamwork === ctx.src.uid));
      const { bigC, bigE } = legalMurdockTargets(this, ctx.pl);
      if (!bigC.length && !bigE.length) return;
      if (usedTw && bigC.length && bigE.length) {
        const choices = bigC.map(c => ({
          label: (c.pl !== ctx.pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (Criatura R>=4)',
          id: c.id,
          value: c.uid,
          score: c.pl !== ctx.pl ? 22 : -10
        }));
        this.ask(ctx.pl, "Murdock's Crusade · Modo 1", 'Elige la criatura con resistencia 4 o mayor a exiliar:', {
          kind: 'l68_murdock_both_c', src: ctx.src ? ctx.src.uid : null
        }, choices);
        return;
      }
      const seen = new Set();
      const choices = [];
      for (const c of bigC.concat(bigE)) {
        if (seen.has(c.uid)) continue;
        seen.add(c.uid);
        const kindTxt = bigC.includes(c) ? 'Criatura R>=4' : 'Encantamiento VM>=4';
        choices.push({
          label: (c.pl !== ctx.pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (' + kindTxt + ')',
          id: c.id,
          value: c.uid,
          score: c.pl !== ctx.pl ? 20 : -10
        });
      }
      this.ask(ctx.pl, "Murdock's Crusade", 'Elige el objetivo a exiliar:', {
        kind: 'l68_murdock_one', src: ctx.src ? ctx.src.uid : null
      }, choices);
    },

    h34NightNurse(o, ctx) {
      const p = this.P(ctx.pl);
      const elig = p.grave.filter(x =>
        (x.h34GraveTurn === this.s.turn || x.graveTurn === this.s.turn) &&
        !x.token &&
        C[x.id] && C[x.id].type !== 'instant' && C[x.id].type !== 'sorcery'
      );
      if (!elig.length) return;
      if (elig.length === 1) {
        const ix = p.grave.indexOf(elig[0]);
        if (ix >= 0) p.hand.push(p.grave.splice(ix, 1)[0]);
        return;
      }
      const choices = elig.map(x => ({
        label: C[x.id].name,
        id: x.id,
        value: x.uid,
        score: mvOf(x.id) + 5
      }));
      this.ask(ctx.pl, 'Night Nurse · Cementerio', 'Elige una carta de permanente puesta en tu cementerio este turno:', {
        kind: 'l68_night_nurse'
      }, choices);
    },

    h34NighthawkBuff(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const list = this.legal(ctx.pl, { tg: 'c' }, 0, []);
      if (!list.length) return;
      const choices = list.map(u => {
        const c = this.find(u);
        const st = this.stats(c);
        return {
          label: (c.pl === ctx.pl ? 'Tu ' : 'Rival ') + C[c.id].name + ` (${st.p}/${st.t})`,
          id: c.id,
          value: u,
          score: c.pl === ctx.pl ? (20 + st.p) : -10
        };
      });
      this.ask(ctx.pl, 'Nighthawk · +1/+1', 'Elige una criatura objetivo que obtiene +1/+1 hasta el final del turno:', {
        kind: 'l68_nighthawk_buff', src: s ? s.uid : null
      }, choices);
    },

    h34SagaChapter(o, ctx) {
      if (o && o.saga === 'originAvengers') {
        const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
        const pl = ctx.pl;
        if (!s) return;
        if (o.ch === 1) {
          this.op({ k: 'mech', a: 'scry', n: 2 }, ctx);
        } else if (o.ch === 2) {
          const p = this.P(pl);
          const heroes = p.hand.filter(c => C[c.id].type === 'creature' && MR.hasSubtype(C[c.id], 'Héroe') && mvOf(c.id) <= 3);
          if (!heroes.length) {
            this.draw(pl, 1);
            return;
          }
          const choices = heroes.map(c => ({
            label: 'Poner en el campo: ' + C[c.id].name + ' (VM ' + mvOf(c.id) + ')',
            id: c.id,
            value: c.uid,
            score: 12 + mvOf(c.id) * 3
          }));
          choices.push({ label: 'No poner ninguno (robar 1 carta)', value: null, score: 4 });
          this.ask(pl, 'Origin of the Avengers · II', 'Puedes poner una carta de criatura Héroe de VM 3 o menos de tu mano al campo de batalla; si no, roba 1 carta.', {
            kind: 'l68_origin_ch2'
          }, choices);
        } else if (o.ch === 3) {
          for (const c of this.creatures(pl)) this.addCounters(c, 1);
          s._h34Sacrificed = true;
          if (this.sacrifice) this.sacrifice([s]);
          else this.die([s]);
        }
        return;
      }
      return AVB.h34SagaChapter.apply(this, arguments);
    }
  });

  /* ── Elecciones de lote 068 + ajustes de elecciones h34_* ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action) return B.chooseExtra.apply(this, arguments);
    const a = q.action;
    const kind = String(a.kind || '');

    /* Ajustes para h34_kunlun / h34_discard_draw / h34_sac_draw / h34_teamwork */
    if (kind === 'h34_teamwork') {
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      if (!ch.value && a.a && a.a.card && this.s.h34LastTeamwork === a.a.card.uid) {
        delete this.s.h34LastTeamwork;
      }
      const prevSkip = this._l68SkipEmitHawkeye;
      this._l68SkipEmitHawkeye = true;
      try {
        return B.chooseExtra.apply(this, arguments);
      } finally {
        this._l68SkipEmitHawkeye = prevSkip;
      }
    }

    if (kind === 'h34_kunlun') {
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      if (ch.value === 'sac') {
        const arts = this.P(q.pl).field.filter(x => this.permanentType(x, 'artifact'));
        if (arts.length === 1) {
          this.s.pending = null;
          arts[0]._h34Sacrificed = true;
          if (this.sacrifice) this.sacrifice([arts[0]]);
          else this.die([arts[0]]);
          this.draw(q.pl, 1);
          if (!inner) this.continueAfterChoice();
          return true;
        }
      }
      return B.chooseExtra.apply(this, arguments);
    }

    if (kind === 'h34_discard_draw') {
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      this.s.pending = null;
      if (ch.value != null && this.discard(q.pl, ch.value, true)) {
        const p = this.P(q.pl);
        const top = p.grave[p.grave.length - 1];
        this.log(this.who(q.pl) + ' descarta ' + (top ? C[top.id].name : 'carta') + ' y roba 1 carta.');
        this.draw(q.pl, 1);
      }
      if (!inner) this.continueAfterChoice();
      return true;
    }

    if (kind === 'h34_sac_draw') {
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      this.s.pending = null;
      if (ch.value != null) {
        const art = this.P(q.pl).field.find(x => x.uid === ch.value);
        if (art) {
          art._h34Sacrificed = true;
          if (this.sacrifice) this.sacrifice([art]);
          else this.die([art]);
          this.draw(q.pl, 1);
        }
      }
      if (!inner) this.continueAfterChoice();
      return true;
    }

    if (!kind.startsWith('l68_')) return B.chooseExtra.apply(this, arguments);

    const ch = q.choices && q.choices[index];
    if (!ch || ch.disabled) return false;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    if (kind === 'l68_opening_hand') {
      const p = this.P(a.pl);
      const ix = p.hand.findIndex(x => x.uid === a.uid);
      if (ix >= 0) {
        const qs = p.hand[ix];
        qs._l68OpeningAsked = true;
        if (v === true) {
          p.hand.splice(ix, 1);
          delete qs._l68OpeningAsked;
          this.enter(a.pl, qs, {});
          this.log(C[qs.id].name + ' comienza la partida directamente en el campo de batalla.');
        }
      }
      this.keep();
      return true;
    }

    if (kind === 'l68_powerup_x') {
      const s = a.src ? (this.current(a.src) || this.find(a.src.uid)) : null;
      if (s && v != null) {
        const totalCost = { g: (a.baseCost ? a.baseCost.g : 0) + v, c: a.baseCost ? a.baseCost.c.slice() : [], fromHand: false };
        if (this.pay(pl, totalCost)) {
          s.h34PuUsed = true;
          for (const mb of this.P(pl).field) {
            if (F(C[mb.id]).marvelBoy34 && !(this.blanked && this.blanked(mb))) {
              this.addCounters(mb, 1);
            }
          }
          if (v > 0) this.addCounters(s, v);
          this.flush();
        }
      }
      if (!inner) this.continueAfterChoice();
      return true;
    }

    if (kind === 'l68_destroy_evil') {
      const s = a.src != null ? this.find(a.src) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWardsThen(this, pl, s, oppUids, [{ k: 'mech', a: 'l68DestroyPerm', uid: v }], 'Destroy Evil');
      }
    } else if (kind === 'l68_hawkeye_arrow') {
      const s = a.src != null ? this.find(a.src) : null;
      if (v && s && this.payment(pl, { g: 1, c: [] }) !== null && this.pay(pl, { g: 1, c: [] })) {
        const nextUsed = (a.used || []).concat(v);
        if (v === 'net') {
          const targs = [1 - pl, pl].flatMap(side => this.creatures(side).filter(c => targetablePerm(this, pl, c)));
          if (targs.length) {
            const choices = targs.map(c => ({
              label: (c.pl !== pl ? 'Rival: ' : 'Tu: ') + C[c.id].name,
              id: c.id,
              value: c.uid,
              score: c.pl !== pl ? 15 : -10
            }));
            this.ask(pl, 'Hawkeye · Net', 'Elige una criatura que no podrá bloquear este turno:', {
              kind: 'l68_hawkeye_net', src: a.src, used: nextUsed
            }, choices);
            return true;
          }
          openHawkeyeArrowChoice(this, pl, a.src, nextUsed);
          return true;
        }
        if (v === 'explosive') {
          const opp = 1 - pl;
          this.ask(pl, 'Hawkeye · Explosive', 'Elige el jugador objetivo que recibe 2 puntos de daño:', {
            kind: 'l68_hawkeye_explosive', src: a.src, used: nextUsed
          }, [
            { label: this.who(opp) + ' (' + this.P(opp).life + ' vidas)', value: opp, score: 20 },
            { label: this.who(pl) + ' (' + this.P(pl).life + ' vidas)', value: pl, score: -50 }
          ]);
          return true;
        }
        if (v === 'boomerang') {
          const h = this.P(pl).hand;
          if (!h.length) {
            this.draw(pl, 1);
            openHawkeyeArrowChoice(this, pl, a.src, nextUsed);
            return true;
          }
          const landExcess = this.lands(pl).length >= 5 ? 8 : 0;
          const opts = h.map(c => ({
            label: 'Descartar ' + C[c.id].name,
            id: c.id,
            value: c.uid,
            score: (C[c.id].type === 'land' ? landExcess : 0) - mvOf(c.id)
          }));
          this.ask(pl, 'Hawkeye · Boomerang', 'Elige qué carta descartar y luego roba 1 carta.', {
            kind: 'l68_hawkeye_boomerang', src: a.src, used: nextUsed
          }, opts);
          return true;
        }
      }
    } else if (kind === 'l68_hawkeye_net') {
      const s = a.src != null ? this.find(a.src) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWardsThen(this, pl, s, oppUids, [{ k: 'mech', a: 'l68NoBlockPerm', uid: v }], 'Hawkeye · Net');
      }
      if (!this.s.pending) {
        openHawkeyeArrowChoice(this, pl, a.src, a.used || []);
        if (this.s.pending) return true;
      }
    } else if (kind === 'l68_hawkeye_explosive') {
      const s = a.src != null ? this.find(a.src) : null;
      if (v != null) {
        if (v !== pl && this.crime) this.crime(pl, ['P' + v]);
        const dealt = this.damageToPlayer(v, 2, pl, s) || 0;
        if (dealt > 0 && s && this.kw && this.kw(s, 'lifelink')) this.gain(pl, dealt);
      }
      if (!this.s.pending) {
        openHawkeyeArrowChoice(this, pl, a.src, a.used || []);
        if (this.s.pending) return true;
      }
    } else if (kind === 'l68_hawkeye_boomerang') {
      if (v != null && this.discard(pl, v, true)) {
        this.draw(pl, 1);
      } else if (!this.P(pl).hand.length) {
        this.draw(pl, 1);
      }
      if (!this.s.pending) {
        openHawkeyeArrowChoice(this, pl, a.src, a.used || []);
        if (this.s.pending) return true;
      }
    } else if (kind === 'l68_trickshot') {
      const s = a.src != null ? this.find(a.src) : null;
      if (v && v.kind === 'perm') {
        const t = this.find(v.uid);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWardsThen(this, pl, s, oppUids, [{
          k: 'mech', a: 'l68TrickShotDeal', dealerRef: a.dealerRef, targetKind: 'perm', uid: v.uid, n: a.n || 1
        }], 'Hawkeye, Trick Shot');
      } else if (v && v.kind === 'player') {
        if (v.pl !== pl && this.crime) this.crime(pl, ['P' + v.pl]);
        AV.l68TrickShotDeal.call(this, { dealerRef: a.dealerRef, targetKind: 'player', targetPl: v.pl, n: a.n || 1 }, { pl, src: s });
      }
    } else if (kind === 'l68_heroic_tw_second') {
      const s = a.src != null ? this.find(a.src) : null;
      const paidOps = [];
      const oppUids = [];
      if (a.t1 != null) paidOps.push({ k: 'mech', a: 'l68PumpPerm', uid: a.t1, p: 2, t: 1 });
      if (v != null) {
        const t2 = this.find(v);
        if (t2 && t2.pl !== pl) {
          oppUids.push(t2.uid);
          if (this.crime) this.crime(pl, oppUids);
        }
        paidOps.push({ k: 'mech', a: 'l68PumpPerm', uid: v, p: 2, t: 1 });
      }
      if (a.usedTw) paidOps.push({ k: 'mech', a: 'l68DrawCards', n: 1 });
      resolveWardsThen(this, pl, s, oppUids, paidOps, 'Heroic Teamwork');
    } else if (kind === 'l68_methods_art') {
      const st = a.state;
      st.artUid = v != null ? v : null;
      st.step = 'tap';
      openMethodsStep(this, pl, st);
      if (this.s.pending) return true;
    } else if (kind === 'l68_methods_tap') {
      const st = a.state;
      st.tapUid = v != null ? v : null;
      st.step = 'ctr';
      openMethodsStep(this, pl, st);
      if (this.s.pending) return true;
    } else if (kind === 'l68_methods_ctr') {
      const st = a.state;
      st.doCtr = !!v;
      finalizeMethods(this, pl, st);
      if (this.s.pending) return true;
    } else if (kind === 'l68_murdock_one') {
      const s = a.src != null ? this.find(a.src) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWardsThen(this, pl, s, oppUids, [{ k: 'mech', a: 'l68ExilePerm', uid: v }], "Murdock's Crusade");
      }
    } else if (kind === 'l68_murdock_both_c') {
      const { bigE } = legalMurdockTargets(this, pl);
      const choices = bigE.map(e => ({
        label: (e.pl !== pl ? 'Rival: ' : 'Tu: ') + C[e.id].name + ' (Encantamiento VM>=4)',
        id: e.id,
        value: e.uid,
        score: e.pl !== pl ? 20 : -10
      }));
      if (choices.length) {
        this.ask(pl, "Murdock's Crusade · Modo 2", 'Elige el encantamiento con valor de maná 4 o mayor a exiliar:', {
          kind: 'l68_murdock_both_e', src: a.src, cUid: v
        }, choices);
        return true;
      }
      const s = a.src != null ? this.find(a.src) : null;
      const t = this.find(v);
      const oppUids = t && t.pl !== pl ? [t.uid] : [];
      if (oppUids.length && this.crime) this.crime(pl, oppUids);
      resolveWardsThen(this, pl, s, oppUids, [{ k: 'mech', a: 'l68ExilePerm', uid: v }], "Murdock's Crusade");
    } else if (kind === 'l68_murdock_both_e') {
      const s = a.src != null ? this.find(a.src) : null;
      const oppUids = [];
      const paidOps = [];
      for (const u of [a.cUid, v]) {
        if (u == null) continue;
        const t = this.find(u);
        if (t && t.pl !== pl) oppUids.push(t.uid);
        paidOps.push({ k: 'mech', a: 'l68ExilePerm', uid: u });
      }
      if (oppUids.length && this.crime) this.crime(pl, oppUids);
      resolveWardsThen(this, pl, s, oppUids, paidOps, "Murdock's Crusade");
    } else if (kind === 'l68_night_nurse') {
      if (v != null) {
        const p = this.P(pl);
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) p.hand.push(p.grave.splice(ix, 1)[0]);
      }
    } else if (kind === 'l68_nighthawk_buff') {
      const s = a.src != null ? this.find(a.src) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWardsThen(this, pl, s, oppUids, [{ k: 'mech', a: 'l68PumpPerm', uid: v, p: 1, t: 1 }], 'Nighthawk, Dark Defender');
      }
    } else if (kind === 'l68_origin_ch2') {
      const p = this.P(pl);
      if (v != null) {
        const ix = p.hand.findIndex(x => x.uid === v);
        if (ix >= 0) this.enter(pl, p.hand.splice(ix, 1)[0], {});
      } else {
        this.draw(pl, 1);
      }
    }

    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
