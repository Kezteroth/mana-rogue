/* Reglas de motor para el Lote v0.2.77 (cierre C8 + inicio C9: 25 cartas).
 * Mantiene estado 100 % serializable en JSON y compatibilidad con partidas guardadas. */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  const HOOKS = [
    'stats', 'enter', 'spellCost', 'playable', 'play', 'abilityOK',
    'chooseExtra', 'extraOp', 'declareAttackers', 'declareBlockers'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const ORIG_ETB_COUNTER_ANY = AV.mox41EtbCounterAny;
  const ORIG_SCROLLBOOST = AV.mox41Scrollboost;
  const ORIG_DUSK_DAWN = AV.mox41DuskDawn;
  const ORIG_HOUR_RECKONING = AV.mox41HourOfReckoning;

  function liveRadagastCount(g, pl) {
    return (g.P(pl).field || []).filter(s => F(C[s.id]).radagast77 && !(g.blanked && g.blanked(s))).length;
  }

  function radagastFirstAvailable(g, pl) {
    return liveRadagastCount(g, pl) > 0 && g.P(pl).c35CrCastTurn !== g.s.turn;
  }

  function totalCounters77(c) {
    if (!c) return 0;
    let sum = Math.max(0, c.counters || 0)
      + Math.max(0, c.m11 || 0)
      + Math.max(0, c.stun || 0)
      + Math.max(0, c.shield || 0)
      + (c.finality || c.c35Finality ? 1 : 0)
      + ((c.counterKw && c.counterKw.length) || 0);
    if (c.avCounters) {
      for (const n of Object.values(c.avCounters)) sum += Math.max(0, n || 0);
    }
    return sum;
  }

  function canTarget77(g, pl, c) {
    if (!c || !g.isCreature(c)) return false;
    if (c.pl !== pl && (g.kw(c, 'hexproof') || (g.hexproof && g.hexproof(c)))) return false;
    if (g.kw(c, 'shroud')) return false;
    return true;
  }

  /* ── Convoke helpers para Hour of Reckoning (convoke77) ── */
  function cloneCost77(cost) {
    return {
      g: (cost && cost.g) || 0,
      c: ((cost && cost.c) || []).map(x => Array.isArray(x) ? x.slice() : x),
      fromHand: cost ? cost.fromHand : true,
      nonArtifactSpell: cost ? cost.nonArtifactSpell : true,
      dinosaurMana: !!(cost && cost.dinosaurMana),
      spellId: cost && cost.spellId,
      isSpell: !!(cost && cost.isSpell)
    };
  }

  function reduceByConvoke77(cost, cr) {
    const out = cloneCost77(cost);
    const d = C[cr.id];
    const cols = (d && d.el) || '';
    if (cols.includes('S') && out.c.length) {
      const idx = out.c.findIndex(sym => (Array.isArray(sym) ? sym.includes('S') : sym === 'S'));
      if (idx >= 0) {
        out.c.splice(idx, 1);
        return out;
      }
    }
    if (out.g > 0) out.g -= 1;
    return out;
  }

  function remainingConvokeCost77(g, baseCost, pickedUids) {
    let rem = cloneCost77(baseCost);
    for (const uid of pickedUids || []) {
      const cr = g.find(uid);
      if (cr) rem = reduceByConvoke77(rem, cr);
    }
    return rem;
  }

  function canPayWithConvoke77(g, pl, baseCost, pickedUids) {
    const pickedSet = new Set(pickedUids || []);
    const saved = [];
    for (const uid of pickedSet) {
      const cr = g.find(uid);
      if (cr && !cr.tapped) {
        saved.push(cr);
        cr.tapped = true;
      }
    }
    try {
      let rem = remainingConvokeCost77(g, baseCost, pickedUids);
      if (g.payment(pl, rem) !== null) return true;
      const avail = g.creatures(pl).filter(c => !c.tapped && !pickedSet.has(c.uid));
      avail.sort((a, b) => (((C[b.id].el || '').includes('S')) ? 1 : 0) - (((C[a.id].el || '').includes('S')) ? 1 : 0));
      for (const cr of avail) {
        cr.tapped = true;
        saved.push(cr);
        rem = reduceByConvoke77(rem, cr);
        if (g.payment(pl, rem) !== null) return true;
      }
      return false;
    } finally {
      for (const cr of saved) cr.tapped = false;
    }
  }

  /* ── 1 & 25. Estadísticas dinámicas respetando blanked (Worldwagon y Adeline) ── */
  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c) return s;
    const d = C[c.id];
    const f = F(d);
    if (f.worldwagon77 && !(this.blanked && this.blanked(c))) {
      s.p += this.lands(c.pl).length - (d.p || 0);
    }
    if (f.adelinePower77 && !(this.blanked && this.blanked(c))) {
      s.p += this.creatures(c.pl).length - (d.p || 0);
    }
    return s;
  };

  /* ── 2. Radagast (primer hechizo de criatura -{2} y destello) + Convoke cost override ── */
  P.spellCost = function (pl, d, a) {
    if (this._l77ConvokeFreeCheck && d && F(d).convoke77) return { g: 0, c: [] };
    if (this._l77ConvokeOverrideCost && d && d.id === this._l77ConvokeOverrideId) {
      return cloneCost77(this._l77ConvokeOverrideCost);
    }
    const cost = B.spellCost.apply(this, arguments);
    if (d && d.type === 'creature' && !(a && a.free) && radagastFirstAvailable(this, pl)) {
      cost.g = Math.max(0, cost.g - 2 * liveRadagastCount(this, pl));
    }
    return cost;
  };

  P.playable = function (pl, uid) {
    const p = this.P(pl);
    const card = p && p.hand ? p.hand.find(x => x.uid === uid) : null;
    const d = card && C[card.id];
    if (card && d && F(d).convoke77) {
      if (!this.canAct(pl)) return false;
      const fullCost = this.spellCost(pl, d, { zone: 'hand', card, targets: [] });
      if (!canPayWithConvoke77(this, pl, fullCost, [])) return false;
      this._l77ConvokeFreeCheck = true;
      try {
        return B.playable.apply(this, arguments);
      } finally {
        delete this._l77ConvokeFreeCheck;
      }
    }

    const baseOk = B.playable.apply(this, arguments);
    if (baseOk) return true;
    if (card && d && d.type === 'creature' && radagastFirstAvailable(this, pl) && this.canInstant(pl)) {
      const origCanAct = this.canAct;
      this.canAct = i => (i === pl ? this.canInstant(pl) : origCanAct.call(this, i));
      try {
        return B.playable.apply(this, arguments);
      } finally {
        this.canAct = origCanAct;
      }
    }
    return false;
  };

  P.play = function (pl, uid, targets) {
    const p = this.P(pl);
    const card = p && p.hand ? p.hand.find(x => x.uid === uid) : null;
    const d = card && C[card.id];
    if (card && d && F(d).convoke77 && !this._l77ConvokeSkip && this.playable(pl, uid)) {
      const untapped = this.creatures(pl).filter(c => !c.tapped);
      const baseCost = this.spellCost(pl, d, { zone: 'hand', card, targets: targets || [] });
      if (untapped.length > 0 && (baseCost.g > 0 || (baseCost.c || []).length > 0)) {
        const canManaNow = this.payment(pl, baseCost) !== null;
        const choices = untapped.map(c => ({
          label: 'Convocar · girar ' + C[c.id].name + (((C[c.id].el || '').includes('S')) ? ' ({W} o {1})' : ' ({1})'),
          id: c.id,
          value: c.uid,
          score: ((C[c.id].el || '').includes('S')) ? 10 : 8
        }));
        if (canManaNow) choices.push({ label: 'Lanzar pagando maná restante', value: 'launch', score: 3 });
        choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
        this.ask(
          pl,
          d.name + ' · Convocar',
          'Gira criaturas para ayudar a pagar el coste; cada criatura blanca paga {W} o {1}, otras pagan {1}.',
          { kind: 'l77_convoke', pl, uid, targets: targets || [], picked: [], baseCost: cloneCost77(baseCost) },
          choices
        );
        return true;
      }
    }
    return B.play.apply(this, arguments);
  };

  /* ── 16. Scrollboost preparado requiere objetivo legal ── */
  P.abilityOK = function (c, a, k) {
    if (a && c && a.kind === 'prepared' && a.spellId === 'mox41_prep_scrollboost') {
      if (!this.legal(c.pl, { tg: 'c' }, 0, []).length) return false;
    }
    return B.abilityOK.apply(this, arguments);
  };

  /* ── 1, 16 & 21. Disparadores ETB (Worldwagon, Spiritcall Enthusiast, Authority of the Consuls) ── */
  P.enter = function (pl, card, opt) {
    const beforeField = (this.P(pl) && this.P(pl).field || []).slice();
    const c = B.enter.apply(this, arguments);
    if (!c) return c;
    const d = C[c.id];
    const pf = F(d);

    if (pf.worldwagon77 && !(this.blanked && this.blanked(c))) {
      this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l77WorldwagonRamp' }], name: d.name });
    }

    if (c.token) {
      for (const s of beforeField) {
        if (s.uid === c.uid || (this.blanked && this.blanked(s))) continue;
        if (F(C[s.id]).spiritcallPrep77 && !s.prepared) {
          s.prepared = true;
          this.log(C[s.id].name + ' queda preparado.');
        }
      }
    }

    if (this.isCreature(c)) {
      const oppAuths = (this.P(1 - pl).field || []).filter(s => F(C[s.id]).authority77 && !(this.blanked && this.blanked(s)));
      if (oppAuths.length > 0) {
        c.tapped = true;
        this.emit({ t: 'tap', uid: c.uid });
        this.gain(1 - pl, oppAuths.length);
      }
    }

    if (d && d.type === 'land') {
      for (const s of (this.P(pl).field || [])) {
        if (F(C[s.id]).felidarRetreat77 && !(this.blanked && this.blanked(s))) {
          this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'mox41FelidarLandfall' }], name: d ? C[s.id].name : 'Felidar Retreat' });
        }
      }
    }
    return c;
  };

  /* ── 1, 22 & 25. Disparadores de ataque y bloqueo (Worldwagon, Brimaz, Adeline) ── */
  P.declareAttackers = function (pl, uids) {
    const r = B.declareAttackers.apply(this, arguments);
    if (!r || !Array.isArray(uids) || !uids.length) return r;

    let needFlush = false;
    for (const uid of uids) {
      const c = this.find(uid);
      if (!c || (this.blanked && this.blanked(c))) continue;
      const f = F(C[c.id]);
      if (f.worldwagon77) {
        this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l77WorldwagonRamp' }], name: C[c.id].name });
        needFlush = true;
      }
      if (f.brimaz77) {
        const made = this.createTokens(pl, 'token_cat_soldier_vigilance', 1) || [];
        for (const m of made) {
          if (this.s.attackers && !this.s.attackers.includes(m.uid)) this.s.attackers.push(m.uid);
        }
        needFlush = true;
      }
    }

    for (const s of (this.P(pl).field || []).slice()) {
      if ((this.blanked && this.blanked(s)) || !F(C[s.id]).adelineAttack77) continue;
      const made = this.createTokens(pl, 'b2t_human', 1) || [];
      for (const m of made) {
        m.tapped = true;
        this.emit({ t: 'tap', uid: m.uid });
        if (this.s.attackers && !this.s.attackers.includes(m.uid)) this.s.attackers.push(m.uid);
      }
      if (made.length) needFlush = true;
    }

    if (needFlush) this.flush();
    return r;
  };

  P.declareBlockers = function (pl, map) {
    const ok = B.declareBlockers.apply(this, arguments);
    if (!ok || !this.s.blocks) return ok;
    let added = false;
    for (const [auStr, bs] of Object.entries(this.s.blocks)) {
      for (const bu of (bs || []).slice()) {
        const b = this.find(bu);
        if (!b || !F(C[b.id]).brimaz77 || (this.blanked && this.blanked(b))) continue;
        const made = this.createTokens(b.pl, 'token_cat_soldier_vigilance', 1) || [];
        for (const m of made) {
          this.s.blocks[auStr].push(m.uid);
          this.s.blocked[auStr] = true;
          added = true;
        }
      }
    }
    if (added) this.flush();
    return ok;
  };

  /* ── 14. Qala, Ajani's Pridemate: cuenta cualquier clase de contador y respeta blanked ── */
  P.extraOp = function (o, ctx) {
    if (o && o.k === 'col' && o.a === 'q_from_attack') {
      const src = ctx && ctx.src ? this.current(ctx.src) : null;
      if (!src || (this.blanked && this.blanked(src))) return;
      const x = totalCounters77(src);
      if (x <= 0) return;
      for (const c of this.creatures(ctx.pl)) {
        if (c.uid !== src.uid && (this.s.attackers || []).includes(c.uid)) {
          c.tp += x;
          this.emit({ t: 'pump', uid: c.uid, p: x, tt: 0 });
        }
      }
      return;
    }
    return B.extraOp.apply(this, arguments);
  };

  /* ── Operaciones AV_OPS de Lote 077 ── */
  AV.l77WorldwagonRamp = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const p = g.P(pl);
    const zone = g.basicSearchZone ? g.basicSearchZone(pl) : p.lib;
    const basics = zone.filter(c => C[c.id] && C[c.id].basic);
    if (!basics.length) {
      g.shuffle(zone);
      return;
    }
    const byId = new Map();
    for (const c of basics) if (!byId.has(c.id)) byId.set(c.id, c);
    const need = (g.colorNeeds && g.colorNeeds(pl)) || {};
    const choices = [...byId.values()].map(c => ({
      label: C[c.id].name,
      id: c.id,
      value: c.id,
      score: 10 + (need[C[c.id].el] || 0)
    }));
    choices.push({ label: 'No buscar tierra', value: null, score: -5 });
    g.ask(
      pl,
      'Lumbering Worldwagon',
      'Puedes buscar en tu biblioteca una carta de tierra básica y ponerla en el campo girada.',
      { kind: 'l77_worldwagon_ramp', pl },
      choices
    );
  };

  AV.l77AddCounter = function (o) {
    const g = this;
    const t = g.find(o.targetUid);
    if (t) g.addCounters(t, 1);
  };

  AV.mox41EtbCounterAny = function (o, ctx) {
    const g = this;
    const src = ctx && ctx.src && g.find(ctx.src.uid);
    if (src && g.blanked && g.blanked(src)) return;
    const pl = ctx.pl;
    const all = g.creatures(pl).concat(g.creatures(1 - pl)).filter(c => canTarget77(g, pl, c));
    if (!all.length) return;
    if (pl !== 0 || g.P(0).ai) {
      const own = all.filter(c => c.pl === pl).sort((a, b) => g.stats(b).p - g.stats(a).p);
      const best = own[0] || all[0];
      if (best.pl !== pl && g.offerWard && g.wardFor && g.wardFor(pl, best.uid)) {
        g.offerWard(pl, best.uid, {
          kind: 'queuedOps',
          paid: [{ k: 'mech', a: 'l77AddCounter', targetUid: best.uid }],
          declined: []
        });
      } else {
        g.addCounters(best, 1);
      }
      return;
    }
    g.ask(
      0,
      (ctx.src && C[ctx.src.id] && C[ctx.src.id].name) || 'Contador +1/+1',
      'Elige una criatura objetivo para ponerle un contador +1/+1.',
      { kind: 'l77_ctr_any', pl },
      all.map(c => ({
        label: C[c.id].name + (c.pl === pl ? ' (tuya)' : ' (rival)') + ' ' + g.stats(c).p + '/' + g.stats(c).t,
        id: c.id,
        value: c.uid,
        score: c.pl === pl ? 10 + g.stats(c).p : -5
      }))
    );
  };

  AV.l77ScrollPump = function (o) {
    const g = this;
    const t = g.find(o.targetUid);
    if (t) g.op({ k: 'pump', w: 't', p: 2, t: 2 }, { pl: o.pl, targets: [t.uid] });
  };

  AV.mox41Scrollboost = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const all = g.creatures(pl).concat(g.creatures(1 - pl)).filter(c => canTarget77(g, pl, c));
    if (!all.length) return;
    if (pl !== 0 || g.P(0).ai) {
      const own = all.filter(c => c.pl === pl).sort((a, b) => g.stats(b).p - g.stats(a).p);
      const picks = (own.length ? own : all.slice(0, 1)).slice(0, 2);
      for (const c of picks) {
        if (c.pl !== pl && g.offerWard && g.wardFor && g.wardFor(pl, c.uid)) {
          g.offerWard(pl, c.uid, {
            kind: 'queuedOps',
            paid: [{ k: 'mech', a: 'l77ScrollPump', pl, targetUid: c.uid }],
            declined: []
          });
        } else {
          g.op({ k: 'pump', w: 't', p: 2, t: 2 }, { pl, src: ctx.src, targets: [c.uid] });
        }
      }
      return;
    }
    g.ask(
      0,
      'Scrollboost (1/2)',
      'Elige la primera criatura objetivo (+2/+2 hasta el final del turno).',
      { kind: 'l77_scroll1', pl },
      all.map(c => ({
        label: C[c.id].name + (c.pl === pl ? ' (tuya)' : ' (rival)'),
        id: c.id,
        value: c.uid,
        score: c.pl === pl ? 10 : -5
      }))
    );
  };

  AV.mox41DuskDawn = function (o, ctx) {
    const g = this;
    if (!g || !g.P) return ORIG_DUSK_DAWN ? ORIG_DUSK_DAWN.apply(this, arguments) : undefined;
    const pl = ctx.pl;
    const p = g.P(pl);
    if (ctx.zone === 'grave') {
      const ret = [];
      for (let i = p.grave.length - 1; i >= 0; i--) {
        const c = p.grave[i];
        const d = C[c.id];
        if (d && d.type === 'creature' && (d.p || 0) <= 2) {
          ret.push(p.grave.splice(i, 1)[0]);
        }
      }
      for (const c of ret) {
        p.hand.push(c);
        g.emit({ t: 'draw', pl, uid: c.uid, id: c.id, from: 'grave' });
      }
      g.log('Dawn devuelve ' + ret.length + ' criatura(s) con fuerza 2 o menos de tu cementerio a tu mano.');
      return;
    }
    const big = g.creatures(0).concat(g.creatures(1)).filter(c => g.stats(c).p >= 3);
    if (big.length) g.destroyPermanents(big);
    g.log('Dusk destruye criaturas con fuerza 3 o mayor (' + big.length + ' afectadas).');
  };

  AV.mox41HourOfReckoning = function (o, ctx) {
    const g = this;
    if (!g || !g.creatures) return ORIG_HOUR_RECKONING ? ORIG_HOUR_RECKONING.apply(this, arguments) : undefined;
    const nt = g.creatures(0).concat(g.creatures(1)).filter(c => !c.token);
    if (nt.length) g.destroyPermanents(nt);
    g.log('Hour of Reckoning destruye criaturas que no son ficha (' + nt.length + ' afectadas).');
  };

  /* ── Elecciones JSON del lote 077 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l77_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return false;
    const a = q.action;
    const v = choice.value;
    const pl = q.pl;
    this.s.pending = null;

    if (a.kind === 'l77_worldwagon_ramp') {
      if (v != null) {
        const zone = this.basicSearchZone ? this.basicSearchZone(pl) : this.P(pl).lib;
        const ix = zone.findIndex(x => x.id === v);
        if (ix >= 0) {
          const land = zone.splice(ix, 1)[0];
          this.enter(pl, land, { tapped: true });
          this.shuffle(zone);
        }
      }
    } else if (a.kind === 'l77_ctr_any') {
      if (v != null) {
        const t = this.find(v);
        if (t) {
          if (t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
            this.offerWard(pl, v, {
              kind: 'queuedOps',
              paid: [{ k: 'mech', a: 'l77AddCounter', targetUid: v }],
              declined: []
            });
          } else {
            this.addCounters(t, 1);
          }
        }
      }
    } else if (a.kind === 'l77_scroll1') {
      if (v != null) {
        const t1 = this.find(v);
        if (t1) {
          if (t1.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
            this.offerWard(pl, v, {
              kind: 'queuedOps',
              paid: [{ k: 'mech', a: 'l77ScrollPump', pl, targetUid: v }],
              declined: []
            });
          } else {
            this.op({ k: 'pump', w: 't', p: 2, t: 2 }, { pl, targets: [v] });
          }
        }
        const rest = this.creatures(pl).concat(this.creatures(1 - pl))
          .filter(c => c.uid !== v && canTarget77(this, pl, c));
        if (rest.length) {
          this.ask(
            0,
            'Scrollboost (2/2)',
            'Elige una segunda criatura objetivo (opcional) para +2/+2.',
            { kind: 'l77_scroll2', pl },
            rest.map(c => ({
              label: C[c.id].name + (c.pl === pl ? ' (tuya)' : ' (rival)'),
              id: c.id,
              value: c.uid,
              score: c.pl === pl ? 10 : -5
            })).concat([{ label: 'Ninguna más', value: null, score: 0 }])
          );
          return true;
        }
      }
    } else if (a.kind === 'l77_scroll2') {
      if (v != null) {
        const t2 = this.find(v);
        if (t2) {
          if (t2.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
            this.offerWard(pl, v, {
              kind: 'queuedOps',
              paid: [{ k: 'mech', a: 'l77ScrollPump', pl, targetUid: v }],
              declined: []
            });
          } else {
            this.op({ k: 'pump', w: 't', p: 2, t: 2 }, { pl, targets: [v] });
          }
        }
      }
    } else if (a.kind === 'l77_convoke') {
      if (v !== 'cancel') {
        const finalizeConvoke = pickedList => {
          const remCost = remainingConvokeCost77(this, a.baseCost, pickedList);
          const tappedNow = [];
          for (const cu of pickedList) {
            const cr = this.find(cu);
            if (cr && !cr.tapped) {
              cr.tapped = true;
              tappedNow.push(cr);
            }
          }
          const card = this.P(pl).hand.find(c => c.uid === a.uid);
          const cardId = card && card.id;
          this._l77ConvokeOverrideId = cardId;
          this._l77ConvokeOverrideCost = remCost;
          this._l77ConvokeSkip = true;
          let launched = false;
          try {
            launched = this.play(pl, a.uid, a.targets || []);
          } finally {
            delete this._l77ConvokeOverrideId;
            delete this._l77ConvokeOverrideCost;
            delete this._l77ConvokeSkip;
          }
          if (launched) {
            for (const cr of tappedNow) this.emit({ t: 'tap', uid: cr.uid });
          } else {
            for (const cr of tappedNow) cr.tapped = false;
          }
        };

        if (v === 'launch') {
          finalizeConvoke(a.picked || []);
        } else if (typeof v === 'number') {
          const picked = (a.picked || []).concat([v]);
          const remAfter = remainingConvokeCost77(this, a.baseCost, picked);
          const pickedSet = new Set(picked);
          const remCreatures = this.creatures(pl).filter(c => !c.tapped && !pickedSet.has(c.uid));
          if ((remAfter.g === 0 && remAfter.c.length === 0) || remCreatures.length === 0) {
            finalizeConvoke(picked);
          } else {
            const tappedTemp = [];
            for (const cu of picked) {
              const cr = this.find(cu);
              if (cr && !cr.tapped) { cr.tapped = true; tappedTemp.push(cr); }
            }
            let canManaNow = false;
            try {
              canManaNow = this.payment(pl, remAfter) !== null;
            } finally {
              for (const cr of tappedTemp) cr.tapped = false;
            }
            const nextChoices = remCreatures
              .filter(c => canPayWithConvoke77(this, pl, a.baseCost, picked.concat([c.uid])))
              .map(c => ({
                label: 'Convocar · girar ' + C[c.id].name + (((C[c.id].el || '').includes('S')) ? ' ({W} o {1})' : ' ({1})'),
                id: c.id,
                value: c.uid,
                score: ((C[c.id].el || '').includes('S')) ? 10 : 8
              }));
            if (canManaNow) nextChoices.push({ label: 'Lanzar pagando maná restante (' + remAfter.g + '+' + remAfter.c.join('') + ')', value: 'launch', score: 6 });
            nextChoices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
            this.ask(
              pl,
              'Hour of Reckoning · Convocar',
              'Restante tras girar ' + picked.length + ' criatura(s): {' + remAfter.g + '}' + remAfter.c.map(x => '{' + x + '}').join('') + '.',
              Object.assign({}, a, { picked }),
              nextChoices
            );
            return true;
          }
        }
      }
    }

    this.runStack();
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
