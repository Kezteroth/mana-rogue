/* Reglas de motor para el Lote v0.2.69 (cierre C6 50/50 + primeras 8 de C7) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const parseCost = MR.parseCost;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  const HOOKS = [
    'hurt', 'die', 'bounce', 'exileFromPlay', 'stats', 'kw', 'hexproof', 'legal',
    'addCounters', 'playable', 'spellCost', 'enter', 'afterCast', 'draw', 'emit',
    'abilityCost', 'abilityOK', 'useAbility', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const AVB = {
    h34WaspEnter: AV.h34WaspEnter,
    h34TapOpp: AV.h34TapOpp,
    h34IronManCounter: AV.h34IronManCounter,
    h34SagaChapter: AV.h34SagaChapter,
    h34WarMachine: AV.h34WarMachine,
    h34AustereCommand: AV.h34AustereCommand,
    h34HeraldsUpkeep: AV.h34HeraldsUpkeep,
    h34ContractAttack: AV.h34ContractAttack
  };

  function ref69(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function mvOf(id) {
    if (!id || !C[id]) return 0;
    if (MR.mv) return MR.mv(id);
    return (parseCost && C[id].cost ? parseCost(C[id].cost).mv : 0) || 0;
  }

  function chosenTypeOf(c) {
    return (c && (c.chosenType || c.cpChosenType)) || null;
  }

  function targetablePerm(g, pl, c) {
    if (!c || !g.current(c)) return false;
    if (g.kw && g.kw(c, 'shroud')) return false;
    if (c.pl !== pl && ((g.kw && g.kw(c, 'hexproof')) || (g.hexproof && g.hexproof(c)))) return false;
    return true;
  }

  function isModified69(g, c) {
    if (!c || !g.isCreature(c)) return false;
    if ((c.counters || 0) > 0) return true;
    if (Object.values(c.avCounters || {}).some(v => v > 0)) return true;
    if ((c.kwCounters || []).length > 0 || (c.counterKw || []).length > 0) return true;
    return g.P(c.pl).field.some(a =>
      a.attached && a.attached.uid === c.uid && (g.hasType(a, 'Equipo') || g.hasType(a, 'Aura'))
    );
  }

  function hasLiveCapShield(g, pl, excludeUid) {
    if (pl == null || !g.P || !g.P(pl)) return false;
    return g.P(pl).field.some(x =>
      x.uid !== excludeUid &&
      F(C[x.id]).capShieldHexproof34 &&
      ((x.avCounters && x.avCounters.shield) || 0) > 0 &&
      !(g.blanked && g.blanked(x))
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

  function returnCivilWarStolen(g, c) {
    if (!c || !Array.isArray(c.h34Stolen) || !c.h34Stolen.length) return;
    const list = c.h34Stolen.slice();
    c.h34Stolen = [];
    for (const ref of list) {
      const t = g.current(ref);
      if (!t || t.owner == null || t.pl === t.owner) continue;
      const cur = g.P(t.pl).field;
      const ix = cur.indexOf(t);
      if (ix >= 0) {
        cur.splice(ix, 1);
        t.pl = t.owner;
        t.sick = true;
        g.P(t.owner).field.push(t);
        g.emit({ t: 'control', uid: t.uid, pl: t.owner });
      }
    }
  }

  function resolveWards69(g, pl, src, oppUids, paidOps, label, declinedOps) {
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
    const declinedQueue = (declinedOps && declinedOps.length)
      ? [{ pl, src: ref69(src), targets: [], ops: declinedOps, name: label || 'Hechizo' }]
      : [];
    const first = wards.shift();
    g.offerWard(pl, first, {
      kind: 'queuedOps',
      paid: [{
        pl,
        src: ref69(src),
        targets: [],
        ops: [{ k: 'mech', a: 'l69WardChain', wards, paidOps: paidOps || [], declinedOps: declinedOps || [], name: label || 'Hechizo' }],
        name: label || 'Hechizo'
      }],
      declined: declinedQueue
    });
  }

  function openCivilWarCh1(g, pl, srcRef, picked, mvSum) {
    const pickedSet = new Set(picked);
    const avail = [];
    if (picked.length < 2) {
      for (const side of [1 - pl, pl]) {
        for (const c of g.creatures(side)) {
          if (pickedSet.has(c.uid) || !targetablePerm(g, pl, c)) continue;
          const mv = mvOf(c.id);
          if (mvSum + mv <= 6) avail.push({ c, mv });
        }
      }
    }
    if (picked.length >= 2 || !avail.length) {
      if (!picked.length) return;
      const oppUids = picked.filter(u => {
        const t = g.find(u);
        return t && t.pl !== pl;
      });
      if (oppUids.length && g.crime) g.crime(pl, oppUids);
      const src = srcRef ? g.find(srcRef.uid) : null;
      resolveWards69(g, pl, src, oppUids, [{ k: 'mech', a: 'l69CivilWarSteal', srcRef, uids: picked }], 'The Super Hero Civil War');
      return;
    }
    const choices = avail.map(({ c, mv }) => ({
      label: (c.pl !== pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (VM ' + mv + ')',
      id: c.id,
      value: c.uid,
      score: c.pl !== pl ? (10 + mv * 3) : -5
    }));
    choices.push({
      label: picked.length ? 'Confirmar selección (' + picked.length + ')' : 'No tomar control de criaturas',
      value: null,
      score: picked.length ? 4 : 0
    });
    g.ask(
      pl,
      'The Super Hero Civil War · I',
      'Elige hasta 2 criaturas objetivo con valor de maná total 6 o menos (actual: ' + mvSum + '/6).',
      { kind: 'l69_cw_ch1', srcRef, picked, mvSum },
      choices
    );
  }

  function openCivilWarCh3Other(g, pl, srcRef, mineUid) {
    const mine = g.find(mineUid);
    const saga = srcRef ? g.current(srcRef) : null;
    const others = [];
    for (const side of [1 - pl, pl]) {
      for (const c of g.creatures(side)) {
        if (c.uid !== mineUid && targetablePerm(g, pl, c)) others.push(c);
      }
    }
    if (!mine || !others.length) {
      if (saga) {
        saga._h34Sacrificed = true;
        if (g.sacrifice) g.sacrifice([saga]);
        else g.die([saga]);
      }
      return;
    }
    const choices = others.map(c => ({
      label: (c.pl !== pl ? 'Rival: ' : 'Tu: ') + C[c.id].name + ' (' + g.stats(c).p + '/' + g.stats(c).t + ')',
      id: c.id,
      value: c.uid,
      score: c.pl !== pl ? 15 : -10
    }));
    choices.push({ label: 'No luchar (0 otros objetivos)', value: null, score: 1 });
    g.ask(
      pl,
      'The Super Hero Civil War · III (objetivo)',
      'Elige hasta otra criatura objetivo para luchar:',
      { kind: 'l69_cw_ch3_other', srcRef, mineUid },
      choices
    );
  }

  /* ── 4 (C6). Avengers Assemble! (c6_004): cada paso final y respeta blanked ── */
  if (Array.isArray(MR.END_STAGES)) {
    const stage = MR.END_STAGES.find(s => s && s.id === 'heroes034_end');
    if (stage) {
      stage.run = function (pl) {
        const g = this;
        for (const side of [pl, 1 - pl]) {
          for (const c of g.P(side).field) {
            if (!F(C[c.id]).avengersAssemble34 || (g.blanked && g.blanked(c))) continue;
            const hit = (g.s.h34HeroAttacked && g.s.h34HeroAttacked[side] === g.s.turn) ||
                        (g.s.h34HeroEntered && g.s.h34HeroEntered[side] === g.s.turn);
            if (hit) g.draw(side, 1);
          }
        }
        const delayed = g.s.h34EndReturn || [];
        if (delayed.length) {
          g.s.h34EndReturn = [];
          for (const ref of delayed) {
            const p = g.P(ref.owner);
            const idx = p.exile.findIndex(x => x.uid === ref.uid);
            if (idx >= 0) {
              const card = p.exile.splice(idx, 1)[0];
              g.enter(ref.owner, card, {});
            }
          }
        }
      };
    }
  }

  /* ── Operaciones auxiliares serializables ── */
  Object.assign(AV, {
    l69WardChain(o, ctx) {
      const g = this;
      const wards = (o.wards || []).slice();
      while (wards.length) {
        const next = wards.shift();
        const t = g.find(next);
        if (t && t.pl !== ctx.pl && g.wardFor && g.wardFor(ctx.pl, next)) {
          const declinedQueue = (o.declinedOps && o.declinedOps.length)
            ? [{ pl: ctx.pl, src: ref69(ctx.src), targets: [], ops: o.declinedOps, name: o.name || 'Hechizo' }]
            : [];
          g.offerWard(ctx.pl, next, {
            kind: 'queuedOps',
            paid: [{
              pl: ctx.pl,
              src: ref69(ctx.src),
              targets: [],
              ops: [{ k: 'mech', a: 'l69WardChain', wards, paidOps: o.paidOps || [], declinedOps: o.declinedOps || [], name: o.name }],
              name: o.name || 'Hechizo'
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

    l69WaspApply(o) {
      const t = this.find(o.uid);
      if (!t || !this.current(t)) return;
      if (!t.tapped) {
        t.tapped = true;
        this.emit({ t: 'tap', uid: t.uid });
      }
      const wasp = o.srcRef ? this.current(o.srcRef) : null;
      if (wasp) {
        wasp.h34WaspTarget = { uid: t.uid, instance: t.instance };
      }
    },

    l69TapPerm(o) {
      const t = this.find(o.uid);
      if (!t || !this.current(t)) return;
      t.tapped = true;
      this.emit({ t: 'tap', uid: t.uid });
    },

    l69AddCounterPerm(o) {
      const t = this.find(o.uid);
      if (t && this.current(t)) this.addCounters(t, o.n || 1);
    },

    l69CivilWarSteal(o, ctx) {
      const saga = o.srcRef ? this.current(o.srcRef) : null;
      if (!saga) return;
      saga.h34Stolen = saga.h34Stolen || [];
      for (const u of (o.uids || [])) {
        const t = this.find(u);
        if (!t || !this.current(t) || t.pl === ctx.pl) continue;
        const fromPl = t.pl;
        const f = this.P(fromPl).field;
        const ix = f.indexOf(t);
        if (ix >= 0) {
          f.splice(ix, 1);
          t.owner = t.owner == null ? fromPl : t.owner;
          t.pl = ctx.pl;
          t.sick = true;
          this.P(ctx.pl).field.push(t);
          this.emit({ t: 'control', uid: t.uid, pl: ctx.pl });
          saga.h34Stolen.push({ uid: t.uid, instance: t.instance });
        }
      }
    },

    l69CivilWarFight(o) {
      const mine = this.find(o.mineUid);
      const other = o.otherUid != null ? this.find(o.otherUid) : null;
      if (mine && other && this.current(mine) && this.current(other) && mine.uid !== other.uid) {
        const mp = Math.max(0, this.stats(mine).p);
        const op = Math.max(0, this.stats(other).p);
        const mDt = !!(this.kw && this.kw(mine, 'deathtouch'));
        const oDt = !!(this.kw && this.kw(other, 'deathtouch'));
        const mLl = !!(this.kw && this.kw(mine, 'lifelink'));
        const oLl = !!(this.kw && this.kw(other, 'lifelink'));
        const d1 = mp > 0 ? (this.hurt(other, mp, mDt, mine.pl, mine) || 0) : 0;
        const d2 = op > 0 ? (this.hurt(mine, op, oDt, other.pl, other) || 0) : 0;
        if (mLl && d1 > 0) this.gain(mine.pl, d1);
        if (oLl && d2 > 0) this.gain(other.pl, d2);
      }
      const saga = o.srcRef ? this.current(o.srcRef) : null;
      if (saga) {
        saga._h34Sacrificed = true;
        if (this.sacrifice) this.sacrifice([saga]);
        else this.die([saga]);
      }
    },

    l69SacSaga(o) {
      const saga = o.srcRef ? this.current(o.srcRef) : null;
      if (saga) {
        saga._h34Sacrificed = true;
        if (this.sacrifice) this.sacrifice([saga]);
        else this.die([saga]);
      }
    }
  });

  /* ── Captain America, Super-Soldier (c6_010): hexproof al jugador y a otros Héroes + blanked ── */
  P.legal = function (i, d, slot, chosen) {
    const out = B.legal.apply(this, arguments);
    if (!Array.isArray(out) || !out.length) return out;
    const oppKey = 'P' + (1 - i);
    if (out.includes(oppKey) && hasLiveCapShield(this, 1 - i)) {
      return out.filter(x => x !== oppKey);
    }
    return out;
  };

  P.hexproof = function (c) {
    if (c && c.pl != null && !hasLiveCapShield(this, c.pl, c.uid)) {
      return suspendFx(C.c6_010, 'capShieldHexproof34', () => B.hexproof.apply(this, arguments));
    }
    return B.hexproof.apply(this, arguments);
  };

  P.kw = function (c, k) {
    if (k === 'hexproof' && c && c.pl != null && !hasLiveCapShield(this, c.pl, c.uid)) {
      return suspendFx(C.c6_010, 'capShieldHexproof34', () => B.kw.apply(this, arguments));
    }
    return B.kw.apply(this, arguments);
  };

  /* ── Black Panther, Hope Enduring (c7_027__b): prevención respeta blanked ── */
  P.hurt = function (c) {
    if (c && F(C[c.id]).preventAllSelfDmg34 && this.blanked && this.blanked(c)) {
      return suspendFx(C[c.id], 'preventAllSelfDmg34', () => B.hurt.apply(this, arguments));
    }
    return B.hurt.apply(this, arguments);
  };

  /* ── Door of Destinies (c6_020): +1/+1 respeta blanked y solo carga al lanzar ── */
  P.stats = function (c) {
    if (!c || !this.isCreature(c) || c.pl == null) return B.stats.apply(this, arguments);
    const hidden = [];
    for (const perm of this.P(c.pl).field) {
      if (F(C[perm.id]).doorDestinies34 && this.blanked && this.blanked(perm) &&
          perm.avCounters && perm.avCounters.charge) {
        hidden.push([perm.avCounters, perm.avCounters.charge]);
        perm.avCounters.charge = 0;
      }
    }
    try {
      return B.stats.apply(this, arguments);
    } finally {
      for (const [bag, val] of hidden) bag.charge = val;
    }
  };

  P.enter = function (pl, card, opt) {
    const had = card && Object.prototype.hasOwnProperty.call(card, '_doorChargedTurn');
    const prev = card && card._doorChargedTurn;
    if (card) card._doorChargedTurn = this.s.turn;
    try {
      return withH34BlankSync(this, () => B.enter.apply(this, arguments));
    } finally {
      if (card) {
        if (had) card._doorChargedTurn = prev;
        else delete card._doorChargedTurn;
      }
    }
  };

  /* ── Door of Destinies (c6_020), Agent of Atlas (c7_002) y Captain Mar-Vell (c7_010) ── */
  P.afterCast = function (pl, a) {
    const res = withH34BlankSync(this, () => B.afterCast.apply(this, arguments));
    this.s.h34CastTurn = this.s.h34CastTurn || {};
    this.s.h34CastTurn[pl] = this.s.turn;
    const card = a && a.card;
    const rawD = card && C[card.id];
    const castD = rawD && a.face === 'adventure' && rawD.adventure ? rawD.adventure : rawD;
    if (castD && castD.type !== 'creature') {
      for (const c of this.P(pl).field) {
        if (F(C[c.id]).prowess69 && !(this.blanked && this.blanked(c))) {
          this.q.push({ pl, src: c, ops: [{ k: 'pump', w: 'self', p: 1, t: 1 }], name: C[c.id].name });
        }
      }
    }
    return res;
  };

  P.playable = function (pl, uid) {
    const prevTurn = this.s.h34OppCastTurn;
    const prevPl = this.s.h34OppCastPl;
    const oppCast = !!(this.s.h34CastTurn && this.s.h34CastTurn[1 - pl] === this.s.turn);
    const hasMarVell = oppCast && this.P(pl).field.some(x => F(C[x.id]).marVellFlash34 && !(this.blanked && this.blanked(x)));
    if (hasMarVell) {
      this.s.h34OppCastTurn = this.s.turn;
      this.s.h34OppCastPl = 1 - pl;
    }
    try {
      return withH34BlankSync(this, () => B.playable.apply(this, arguments));
    } finally {
      this.s.h34OppCastTurn = prevTurn;
      this.s.h34OppCastPl = prevPl;
    }
  };

  /* ── Avengers Monitoring Station / Herald's Horn (c7_005) ── */
  P.spellCost = function (pl, d, opt) {
    const synced = [];
    for (const c of this.P(pl).field) {
      if (F(C[c.id]).heraldsHorn34 && !c.chosenType && c.cpChosenType) {
        synced.push(c);
        c.chosenType = c.cpChosenType;
      }
    }
    try {
      return withH34BlankSync(this, () => B.spellCost.apply(this, arguments));
    } finally {
      for (const c of synced) delete c.chosenType;
    }
  };

  /* ── Iron Man (c6_026), Shang-Chi (c6_040) y King T'Challa (c7_027) respetan blanked ── */
  P.draw = function () {
    return withH34BlankSync(this, () => B.draw.apply(this, arguments));
  };

  P.addCounters = function (c) {
    if (c && F(C[c.id]).shangChiRings34 && this.blanked && this.blanked(c)) {
      return suspendFx(C[c.id], 'shangChiRings34', () => withH34BlankSync(this, () => B.addCounters.apply(this, arguments)));
    }
    return withH34BlankSync(this, () => B.addCounters.apply(this, arguments));
  };

  /* ── Advancing the Spirit (c7_001) respeta blanked ── */
  P.abilityCost = function () {
    return withH34BlankSync(this, () => B.abilityCost.apply(this, arguments));
  };
  P.abilityOK = function () {
    return withH34BlankSync(this, () => B.abilityOK.apply(this, arguments));
  };
  P.useAbility = function () {
    return withH34BlankSync(this, () => B.useAbility.apply(this, arguments));
  };

  /* ── The Super Hero Civil War (c6_046): devuelve robadas al salir por cualquier vía ── */
  P.die = function (list) {
    const tracked = (list || []).filter(c => c && c.h34Stolen && c.h34Stolen.length && this.current(c));
    const r = B.die.apply(this, arguments);
    for (const c of tracked) {
      if (!this.current(c)) returnCivilWarStolen(this, c);
    }
    return r;
  };

  P.bounce = function (c) {
    const r = B.bounce.apply(this, arguments);
    if (c && c.h34Stolen && c.h34Stolen.length && !this.current(c)) returnCivilWarStolen(this, c);
    return r;
  };

  P.exileFromPlay = function (c) {
    const r = B.exileFromPlay ? B.exileFromPlay.apply(this, arguments) : undefined;
    if (c && c.h34Stolen && c.h34Stolen.length && !this.current(c)) returnCivilWarStolen(this, c);
    return r;
  };

  /* ── Ataques: Wings of Freedom (c6_013), Iron Man (c6_026), War Machine (c6_048), Contract Hero (c7_013) ── */
  P.emit = function (e) {
    const qBefore = this.q.length;
    const r = withH34BlankSync(this, () => B.emit.apply(this, arguments));
    if (e && e.t === 'attack') {
      if (this.q.length > qBefore) {
        const head = this.q.slice(0, qBefore);
        const tail = this.q.slice(qBefore).filter(item => {
          if (!item || !Array.isArray(item.ops)) return true;
          const isAtk69 = item.ops.some(o => o && ['h34WingsBuff', 'h34WarMachine', 'h34ContractAttack'].includes(o.a));
          if (!isAtk69) return true;
          const srcC = item.src && (this.current(item.src) || this.find(item.src.uid));
          return !(srcC && this.blanked && this.blanked(srcC));
        });
        this.q.splice(0, this.q.length, ...head, ...tail);
      }
      const cs = (e.uids || []).map(u => this.find(u)).filter(Boolean);
      if (cs.length) {
        const pl = cs[0].pl;
        const imActive = this.P(pl).field.filter(s =>
          F(C[s.id]).ironManModifiedFly34 && !(this.blanked && this.blanked(s)) && cs.some(x => x.uid === s.uid)
        );
        for (const s of imActive) {
          for (const a of cs) {
            if (a.uid !== s.uid && isModified69(this, a) && !a.tkw.includes('flying')) a.tkw.push('flying');
          }
        }
      }
    }
    return r;
  };

  /* ── AV_OPS corregidos ── */
  Object.assign(AV, {
    h34WaspEnter(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (!s || (this.blanked && this.blanked(s))) return;
      const list = this.legal(ctx.pl, { tg: 'c' }, 0, []);
      if (!list.length) return;
      const choices = list.map(u => {
        const c = this.find(u);
        return {
          label: (c.pl !== ctx.pl ? 'Rival: ' : 'Tu: ') + C[c.id].name,
          id: c.id,
          value: u,
          score: c.pl !== ctx.pl ? (15 + this.stats(c).p * 2) : -15
        };
      });
      choices.push({ label: 'No elegir objetivo', value: null, score: 0 });
      this.ask(ctx.pl, "Wasp's Sting", 'Gira hasta una criatura objetivo; pierde todas sus habilidades mientras The Wondrous Wasp permanezca en el campo:', {
        kind: 'l69_wasp_sting', srcRef: ref69(s)
      }, choices);
    },

    h34TapOpp(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const foes = this.creatures(1 - ctx.pl).filter(c => targetablePerm(this, ctx.pl, c));
      if (!foes.length) return;
      const choices = foes.map(c => ({
        label: C[c.id].name + (c.tapped ? ' (ya girada)' : ' (enderezada)'),
        id: c.id,
        value: c.uid,
        score: c.tapped ? 1 : (12 + this.stats(c).p * 2)
      }));
      this.ask(ctx.pl, "Captain America's Shield", 'Elige una criatura objetivo que controla el jugador defensor para girarla:', {
        kind: 'l69_shield_tap', srcRef: ref69(s)
      }, choices);
    },

    h34IronManCounter(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      const list = this.legal(ctx.pl, { tg: 'c' }, 0, []);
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
      this.ask(ctx.pl, 'Iron Man · Contador +1/+1', 'Elige una criatura objetivo sobre la que poner un contador +1/+1:', {
        kind: 'l69_ironman_ctr', srcRef: ref69(s)
      }, choices);
    },

    h34WarMachine(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      if (s && this.blanked && this.blanked(s)) return;
      for (const uid of (this.s.attackers || [])) {
        const c = this.find(uid);
        if (c && c.pl === ctx.pl && isModified69(this, c) && !c.tkw.includes('double')) {
          c.tkw.push('double');
        }
      }
    },

    h34SagaChapter(o, ctx) {
      if (o && o.saga === 'civilWar') {
        const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
        const pl = ctx.pl;
        if (!s) return;
        if (o.ch === 1) {
          openCivilWarCh1(this, pl, ref69(s), [], 0);
          return;
        }
        if (o.ch === 2) {
          for (const c of this.creatures(pl)) {
            this.op({ k: 'pump', w: 't', p: 1, t: 1, kw: ['vigilance'] }, { pl, src: s, targets: [c.uid] });
          }
          return;
        }
        if (o.ch === 3) {
          const own = this.legal(pl, { tg: 'own' }, 0, []);
          if (!own.length) {
            s._h34Sacrificed = true;
            if (this.sacrifice) this.sacrifice([s]);
            else this.die([s]);
            return;
          }
          const choices = own.map(u => {
            const c = this.find(u);
            return {
              label: C[c.id].name + ' (' + this.stats(c).p + '/' + this.stats(c).t + ')',
              id: c.id,
              value: u,
              score: 10 + this.stats(c).p * 2
            };
          });
          this.ask(pl, 'The Super Hero Civil War · III', 'Elige una criatura objetivo que controlas para que luche:', {
            kind: 'l69_cw_ch3_mine', srcRef: ref69(s)
          }, choices);
          return;
        }
        return;
      }
      return AVB.h34SagaChapter.apply(this, arguments);
    },

    h34AustereCommand(o, ctx) {
      this.ask(ctx.pl, 'Austere Command', 'Elige exactamente dos modos:', { kind: 'h34_austere' }, [
        { label: 'Artefactos y encantamientos', value: ['art', 'ench'], score: 8 },
        { label: 'Artefactos y criaturas coste 3 o menos', value: ['art', 'small'], score: 10 },
        { label: 'Artefactos y criaturas coste 4 o más', value: ['art', 'big'], score: 12 },
        { label: 'Encantamientos y criaturas coste 3 o menos', value: ['ench', 'small'], score: 10 },
        { label: 'Encantamientos y criaturas coste 4 o más', value: ['ench', 'big'], score: 11 },
        { label: 'Todas las criaturas (coste 3- y coste 4+)', value: ['small', 'big'], score: 14 }
      ]);
    },

    h34HeraldsUpkeep(o, ctx) {
      const s = ctx.src && (this.current(ctx.src) || this.find(ctx.src.uid));
      const p = this.P(ctx.pl);
      if (!s || (this.blanked && this.blanked(s))) return;
      const chosen = chosenTypeOf(s);
      if (!chosen || !p.lib.length) return;
      const top = p.lib[0];
      if (C[top.id].type === 'creature' && MR.hasSubtype(C[top.id], chosen)) {
        this.ask(ctx.pl, C[s.id].name + ' · Mantenimiento', 'La carta superior es ' + C[top.id].name + ' (' + chosen + '). ¿Revelarla y ponerla en tu mano?', {
          kind: 'l69_heralds_upkeep', uid: top.uid
        }, [
          { label: 'Poner ' + C[top.id].name + ' en tu mano', id: top.id, value: true, score: 20 },
          { label: 'Dejar en el tope de la biblioteca', value: false, score: 0 }
        ]);
      }
    }
  });

  /* ── Elecciones lote 069 + ajustes h34_austere / h34_contract / h34_discard_pump ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action) return B.chooseExtra.apply(this, arguments);
    const a = q.action;
    const kind = String(a.kind || '');

    if (kind === 'h34_austere') {
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      const modes = ch.value || [];
      this.s.pending = null;
      for (const m of modes) {
        const kill = [];
        for (const Ppl of this.s.players) {
          for (const c of Ppl.field) {
            if (this.kw && this.kw(c, 'indestructible')) continue;
            const mv = mvOf(c.id);
            if (m === 'art' && this.permanentType(c, 'artifact')) kill.push(c);
            else if (m === 'ench' && this.permanentType(c, 'enchantment')) kill.push(c);
            else if (m === 'small' && this.isCreature(c) && mv <= 3) kill.push(c);
            else if (m === 'big' && this.isCreature(c) && mv >= 4) kill.push(c);
          }
        }
        if (kill.length) this.die(kill);
      }
      if (!inner) this.continueAfterChoice();
      return true;
    }

    if (kind === 'h34_contract') {
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      if (ch.value === 'sac') {
        const arts = this.P(q.pl).field.filter(x => this.permanentType(x, 'artifact'));
        if (arts.length === 1) {
          this.s.pending = null;
          arts[0]._h34Sacrificed = true;
          if (this.sacrifice) this.sacrifice([arts[0]]);
          else this.die([arts[0]]);
          const me = a.src && this.find(a.src);
          if (me) this.op({ k: 'pump', w: 'self', p: 2, t: 0 }, { pl: q.pl, src: me, targets: [] });
          if (!inner) this.continueAfterChoice();
          return true;
        }
        if (arts.length > 1) {
          this.s.pending = null;
          const opts = arts.map(c => ({
            label: 'Sacrificar ' + C[c.id].name,
            id: c.id,
            value: c.uid,
            score: c.token ? 10 : -mvOf(c.id)
          }));
          opts.push({ label: 'Cancelar', value: null, score: -5 });
          this.ask(q.pl, 'Contract Hero · sacrificar', 'Elige qué artefacto sacrificar para ganar +2/+0:', {
            kind: 'l69_contract_sac', src: a.src
          }, opts);
          return true;
        }
      }
      return B.chooseExtra.apply(this, arguments);
    }

    if (kind === 'h34_discard_pump') {
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      this.s.pending = null;
      if (ch.value != null && this.discard(q.pl, ch.value, true)) {
        const me = a.src && this.find(a.src);
        if (me) this.op({ k: 'pump', w: 'self', p: 2, t: 0 }, { pl: q.pl, src: me, targets: [] });
      }
      if (!inner) this.continueAfterChoice();
      return true;
    }

    if (!kind.startsWith('l69_')) return B.chooseExtra.apply(this, arguments);

    const ch = q.choices && q.choices[index];
    if (!ch || ch.disabled) return false;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    if (kind === 'l69_wasp_sting') {
      const s = a.srcRef ? this.find(a.srcRef.uid) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWards69(this, pl, s, oppUids, [{ k: 'mech', a: 'l69WaspApply', srcRef: a.srcRef, uid: v }], "Wasp's Sting");
      }
    } else if (kind === 'l69_shield_tap') {
      const s = a.srcRef ? this.find(a.srcRef.uid) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWards69(this, pl, s, oppUids, [{ k: 'mech', a: 'l69TapPerm', uid: v }], "Captain America's Shield");
      }
    } else if (kind === 'l69_ironman_ctr') {
      const s = a.srcRef ? this.find(a.srcRef.uid) : null;
      if (v != null) {
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWards69(this, pl, s, oppUids, [{ k: 'mech', a: 'l69AddCounterPerm', uid: v, n: 1 }], 'Iron Man, Armored Avenger');
      }
    } else if (kind === 'l69_cw_ch1') {
      if (v != null) {
        const chosenC = this.find(v);
        const nextPicked = (a.picked || []).concat(v);
        const nextSum = (a.mvSum || 0) + (chosenC ? mvOf(chosenC.id) : 0);
        openCivilWarCh1(this, pl, a.srcRef, nextPicked, nextSum);
        if (this.s.pending) return true;
      } else if ((a.picked || []).length) {
        const oppUids = a.picked.filter(u => {
          const t = this.find(u);
          return t && t.pl !== pl;
        });
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        const s = a.srcRef ? this.find(a.srcRef.uid) : null;
        resolveWards69(this, pl, s, oppUids, [{ k: 'mech', a: 'l69CivilWarSteal', srcRef: a.srcRef, uids: a.picked }], 'The Super Hero Civil War');
      }
    } else if (kind === 'l69_cw_ch3_mine') {
      if (v != null) {
        openCivilWarCh3Other(this, pl, a.srcRef, v);
        if (this.s.pending) return true;
      }
    } else if (kind === 'l69_cw_ch3_other') {
      const s = a.srcRef ? this.find(a.srcRef.uid) : null;
      if (v != null) {
        const other = this.find(v);
        const oppUids = other && other.pl !== pl ? [other.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWards69(
          this,
          pl,
          s,
          oppUids,
          [{ k: 'mech', a: 'l69CivilWarFight', srcRef: a.srcRef, mineUid: a.mineUid, otherUid: v }],
          'The Super Hero Civil War',
          [{ k: 'mech', a: 'l69SacSaga', srcRef: a.srcRef }]
        );
      } else {
        AV.l69SacSaga.call(this, { srcRef: a.srcRef });
      }
    } else if (kind === 'l69_heralds_upkeep') {
      if (v === true) {
        const p = this.P(pl);
        if (p.lib.length && p.lib[0].uid === a.uid) {
          p.hand.push(p.lib.shift());
        }
      }
    } else if (kind === 'l69_contract_sac') {
      if (v != null) {
        const art = this.P(pl).field.find(x => x.uid === v);
        if (art) {
          art._h34Sacrificed = true;
          if (this.sacrifice) this.sacrifice([art]);
          else this.die([art]);
          const me = a.src && this.find(a.src);
          if (me) this.op({ k: 'pump', w: 'self', p: 2, t: 0 }, { pl, src: me, targets: [] });
        }
      }
    }

    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
