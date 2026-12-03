/* Reglas de motor para el Lote v0.2.85 (cierre C16 Ashling + 13 primeras de C17 Thranduil, 50 cartas).
 * Todo estado es 100 % serializable en JSON y sobrevive a Duel.restore(JSON.parse(JSON.stringify(g.s))). */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const parseCost = MR.parseCost;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  const HOOKS = [
    'enter', 'die', 'emit', 'afterCast', 'finishStartTurn', 'beginCombat',
    'declareAttackers', 'playable', 'play', 'spellCost', 'legal', 'canBlock',
    'hurt', 'damageToPlayer', 'stats', 'kw', 'creatureTypes', 'manaSources',
    'pay', 'clearMana', 'cleanup', 'abilities', 'abilityOK', 'useAbility',
    'b2GraveAbilities', 'b2UseGrave', 'canCycle', 'cycle', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));
  const isElem = (g, c) => !!(c && C[c.id] && (c.pl != null && g.hasType ? g.hasType(c, 'Elemental') : MR.hasSubtype(C[c.id], 'Elemental')));
  const isElf = (g, c) => !!(c && C[c.id] && (c.pl != null && g.hasType ? g.hasType(c, 'Elfo') : MR.hasSubtype(C[c.id], 'Elfo')));
  const isProtSN = el => !!el && (el.includes('S') || el.includes('N'));
  const mvOf = id => (parseCost && C[id] ? (parseCost(C[id].cost || '').mv || 0) : 0);

  const ECLIPSED_TYPES = [
    'Elemental', 'Elfo', 'Hada', 'Gigante', 'Trasgo', 'Kithkin', 'Tritón', 'Puebloarbóreo'
  ];

  function cloneCost85(cost) {
    return {
      g: cost.g || 0,
      c: (cost.c || []).slice(),
      fromHand: !!cost.fromHand,
      spellId: cost.spellId,
      isSpell: cost.isSpell,
      cast: cost.cast
    };
  }

  function hasLegalSpellTargets85(g, pl, d) {
    if (!d) return false;
    const co = d.col || {};
    if (co.counter) return false;
    const sp = g.specs ? g.specs(d) : [];
    if (!sp.length || (g.optionalTargets && g.optionalTargets(d))) return true;
    const chain = (k, chosen) => k >= sp.length || g.legal(pl, d, k, chosen).some(t => chain(k + 1, chosen.concat([t])));
    return chain(0, []);
  }

  /* ── Helpers Convocar de Eirdu ── */
  function hasEirduFront(g, pl, cardId) {
    if (!cardId || !C[cardId] || C[cardId].type !== 'creature') return false;
    return g.P(pl).field.some(s => F(C[s.id]).l85Eirdu && !s.l85BackFace && !isBlanked(g, s));
  }

  function convokeMatchScore85(cr, remCost) {
    const el = (C[cr.id] && C[cr.id].el) || '';
    const need = remCost.c || [];
    const colHit = need.some(sym => [].concat(sym).some(ch => el.includes(ch)));
    if (colHit) return 2;
    return (remCost.g || 0) > 0 ? 1 : 0;
  }

  function reduceByConvoke85(cost, cr) {
    const out = cloneCost85(cost);
    const el = (C[cr.id] && C[cr.id].el) || '';
    const idx = out.c.findIndex(sym => [].concat(sym).some(ch => el.includes(ch)));
    if (idx >= 0) out.c.splice(idx, 1);
    else if (out.g > 0) out.g--;
    return out;
  }

  function remainingConvoke85(g, baseCost, pickedUids) {
    let rem = cloneCost85(baseCost);
    for (const u of (pickedUids || [])) {
      const cr = g.find(u);
      if (cr) rem = reduceByConvoke85(rem, cr);
    }
    return rem;
  }

  function canPayWithConvoke85(g, pl, baseCost, pickedUids) {
    if ((pickedUids || []).length) {
      let rem = remainingConvoke85(g, baseCost, pickedUids);
      const avail = g.creatures(pl).filter(c => !c.tapped && !pickedUids.includes(c.uid));
      avail.sort((a, b) => convokeMatchScore85(b, rem) - convokeMatchScore85(a, rem));
      if (g.payment(pl, rem) !== null) return true;
      for (const cr of avail) {
        if (!convokeMatchScore85(cr, rem)) continue;
        rem = reduceByConvoke85(rem, cr);
        if (g.payment(pl, rem) !== null) return true;
      }
      return false;
    }
    let rem = cloneCost85(baseCost);
    if (g.payment(pl, rem) !== null) return true;
    const avail = g.creatures(pl).filter(c => !c.tapped);
    avail.sort((a, b) => convokeMatchScore85(b, rem) - convokeMatchScore85(a, rem));
    for (const cr of avail) {
      if (!convokeMatchScore85(cr, rem)) continue;
      rem = reduceByConvoke85(rem, cr);
      if (g.payment(pl, rem) !== null) return true;
    }
    return false;
  }

  /* ── Helper duplicación Twinflame Travelers / Yarok ── */
  function duplicateTriggers(g, startLen, pred) {
    if (g._l85DupGuard) return;
    const added = g.q.slice(startLen);
    if (!added.length) return;
    g._l85DupGuard = true;
    try {
      for (const item of added) {
        const extra = pred(item);
        for (let k = 0; k < extra; k++) {
          const dup = Object.assign({}, item);
          if (Array.isArray(item.ops)) dup.ops = item.ops.slice();
          if (Array.isArray(item.targets)) dup.targets = item.targets.slice();
          g.q.push(dup);
        }
      }
    } finally {
      g._l85DupGuard = false;
    }
  }

  function triggerDionusTap(g, elf) {
    if (!elf || !g.current(elf) || !g.isCreature(elf) || !isElf(g, elf) || isBlanked(g, elf)) return;
    const pl = elf.pl;
    if (g.s.active !== pl) return;
    if (elf.l85DionusTurn === g.s.turn) return;
    const hasDionus = g.P(pl).field.some(d => F(C[d.id]).l85Dionus && !isBlanked(g, d));
    if (!hasDionus) return;
    elf.l85DionusTurn = g.s.turn;
    g.q.push({ pl, src: elf, ops: [{ k: 'mech', a: 'l85DionusUntap' }], name: 'Dionus, Elvish Archdruid' });
  }

  /* ── 1. Entradas: Yarok, Twinflame, Omnath Roil/Rage, Ride the Shoopuf, Primal Beyond, Eclipsed Realms, Sunderflock cast mark ── */
  P.enter = function (pl, card, opt) {
    const qStart = this.q.length;
    const c = B.enter.apply(this, arguments);
    if (!c) return c;

    if (card && card._l85WasCast) {
      c.l85WasCast = true;
      delete card._l85WasCast;
    }

    const pf = F(C[c.id]);
    if (pf.l85EclipsedRealms && !c.chosenType) {
      this.ask(pl, C[c.id].name, 'Elige un tipo de criatura al entrar al campo.', {
        kind: 'l85_eclipsed_type', uid: c.uid
      }, ECLIPSED_TYPES.map(t => ({ label: t, value: t, score: t === 'Elemental' ? 10 : 5 })));
    }
    if (pf.l85PrimalBeyond) {
      const elemHand = this.P(pl).hand.filter(x => MR.hasSubtype(C[x.id], 'Elemental'));
      if (!elemHand.length) {
        c.tapped = true;
      } else {
        this.ask(pl, C[c.id].name, 'Puedes revelar una carta de Elemental de tu mano para que entre enderezada.', {
          kind: 'l85_primal_reveal', uid: c.uid
        }, [
          { label: 'Revelar ' + C[elemHand[0].id].name + ' (entra enderezada)', id: elemHand[0].id, value: true, score: 12 },
          { label: 'No revelar (entra girada)', value: false, score: 0 }
        ]);
      }
    }

    if (C[c.id] && C[c.id].type === 'land') {
      for (const perm of this.P(pl).field) {
        if (isBlanked(this, perm)) continue;
        const sf = F(C[perm.id]);
        if (sf.l85OmnathRoil) {
          this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l85OmnathRoilLandfall' }], name: C[perm.id].name });
        }
        if (sf.l85OmnathRage) {
          this.createTokens(pl, 'token_elemental_55_rg', 1);
        }
        if (sf.l85Shoopuf) {
          this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l85ShoopufLandfall' }], name: C[perm.id].name });
        }
      }
    }

    if (!this._l85DupGuard) {
      const yaroks = this.P(pl).field.filter(y => F(C[y.id]).l85Yarok && !isBlanked(this, y)).length;
      const twinCount = this.P(pl).field.filter(t => F(C[t.id]).l85Twinflame && !isBlanked(this, t)).length;
      duplicateTriggers(this, qStart, item => {
        if (!item || item.pl !== pl) return 0;
        let extra = yaroks;
        const s = item.src && (this.find(item.src.uid) || item.src);
        if (twinCount > 0 && s && isElem(this, s)) {
          const otherTwins = this.P(pl).field.filter(t => t.uid !== s.uid && F(C[t.id]).l85Twinflame && !isBlanked(this, t)).length;
          extra += otherTwins;
        }
        return extra;
      });
    }
    return c;
  };

  /* ── 2. Muertes: Omnath Locus of Rage, Isilu Persistir, Twinflame Travelers ── */
  P.die = function (list) {
    const qStart = this.q.length;
    const targets = (list || []).map(c => this.current(c)).filter(Boolean);
    const dyingInfo = targets.map(c => ({
      uid: c.uid,
      id: c.id,
      pl: c.pl,
      owner: c.owner == null ? c.pl : c.owner,
      token: !!c.token,
      elem: isElem(this, c),
      counters: c.counters || 0,
      m11: c.m11 || 0
    }));
    const omnathCount = {
      0: this.P(0).field.filter(o => F(C[o.id]).l85OmnathRage && !isBlanked(this, o)).length,
      1: this.P(1).field.filter(o => F(C[o.id]).l85OmnathRage && !isBlanked(this, o)).length
    };
    const omnathSnap = {
      0: this.P(0).field.find(o => F(C[o.id]).l85OmnathRage && !isBlanked(this, o)) || null,
      1: this.P(1).field.find(o => F(C[o.id]).l85OmnathRage && !isBlanked(this, o)) || null
    };
    const isiluMap = {
      0: this.P(0).field.some(s => F(C[s.id]).l85Eirdu && s.l85BackFace && !isBlanked(this, s)),
      1: this.P(1).field.some(s => F(C[s.id]).l85Eirdu && s.l85BackFace && !isBlanked(this, s))
    };
    const isiluUids = new Set([0, 1].flatMap(pl => this.P(pl).field.filter(s => F(C[s.id]).l85Eirdu && s.l85BackFace).map(s => s.uid)));

    const r = B.die.apply(this, arguments);

    for (const d of dyingInfo) {
      if (d.elem && omnathCount[d.pl] > 0 && omnathSnap[d.pl]) {
        for (let i = 0; i < omnathCount[d.pl]; i++) {
          this.q.push({ pl: d.pl, src: omnathSnap[d.pl], ops: [{ k: 'mech', a: 'l85OmnathBolt' }], name: 'Omnath, Locus of Rage' });
        }
      }
      if (!d.token && isiluMap[d.pl] && !isiluUids.has(d.uid) && d.counters >= 0 && d.m11 === 0) {
        const gr = this.P(d.owner).grave;
        const ix = gr.findIndex(x => x.uid === d.uid);
        if (ix >= 0) {
          const ret = this.enter(d.owner, gr.splice(ix, 1)[0], { fromGrave: true });
          if (ret) {
            ret.counters = (ret.counters || 0) - 1;
            this.emit({ t: 'ctr', uid: ret.uid, n: -1 });
          }
        }
      }
    }

    duplicateTriggers(this, qStart, item => {
      if (!item) return 0;
      const s = item.src && (this.find(item.src.uid) || item.src);
      const srcInfo = s && dyingInfo.find(d => d.uid === s.uid);
      const elem = srcInfo ? srcInfo.elem : (s && isElem(this, s));
      if (!elem) return 0;
      return this.P(item.pl).field.filter(t => t.uid !== (s && s.uid) && F(C[t.id]).l85Twinflame && !isBlanked(this, t)).length;
    });
    return r;
  };

  /* ── 3. Lanzamiento de hechizos: Animar, Maelstrom Cascade, Sunderflock, gasto de maná Rimebound MV>=4 ── */
  P.afterCast = function (pl, a, ctx) {
    if (a && a.card && F(C[a.card.id]).l85Sunderflock) {
      a.card._l85WasCast = true;
    }
    const r = B.afterCast.apply(this, arguments);
    const card = a && (a.card || a);
    const d = card && C[card.id];
    if (!d) return r;
    if (!a.b2copy && d.type === 'creature') {
      for (const an of this.P(pl).field) {
        if (an.uid !== card.uid && F(C[an.id]).l85Animar && !isBlanked(this, an)) {
          this.q.push({ pl, src: an, ops: [{ k: 'ctr', n: 1, w: 'self' }], name: C[an.id].name });
        }
      }
    }
    if (!a.b2copy && F(d).l85Maelstrom) {
      for (let i = 0; i < 2; i++) {
        this.q.push({ pl, src: card, ops: [{ k: 'mech', a: 'l85Cascade', maxMv: 7 }], name: d.name + ' (Cascada)' });
      }
    }
    return r;
  };

  /* ── 4. Inicio de fase principal 1 (Eirdu / Ashling transform), Inicio de combate (Mass of Mysteries), Eventos (tap/attack) ── */
  P.finishStartTurn = function (pl) {
    const wasTurn = this.s.l85Main1Turn;
    const r = B.finishStartTurn.apply(this, arguments);
    if (this.s.phase === 'main1' && this.s.active === pl && wasTurn !== this.s.turn) {
      this.s.l85Main1Turn = this.s.turn;
      for (const perm of this.P(pl).field) {
        if (isBlanked(this, perm)) continue;
        const pf = F(C[perm.id]);
        if (pf.l85Eirdu) {
          this.q.push({
            pl, src: perm,
            ops: [{ k: 'mech', a: perm.l85BackFace ? 'l85IsiluTf' : 'l85EirduTf', uid: perm.uid }],
            name: C[perm.id].name
          });
        }
        if (pf.l85AshlingRekindled) {
          if (perm.l85BackFace) {
            this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l85AshlingRimeMana' }], name: 'Ashling, Rimebound' });
            this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l85AshlingToFront', uid: perm.uid }], name: 'Ashling, Rimebound' });
          } else {
            this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l85AshlingToBack', uid: perm.uid }], name: 'Ashling, Rekindled' });
          }
        }
      }
      this.flush();
    }
    return r;
  };

  P.beginCombat = function (pl) {
    const ok = B.beginCombat.apply(this, arguments);
    if (!ok) return ok;
    for (const perm of this.P(pl).field) {
      if (F(C[perm.id]).l85MassMysteries && !isBlanked(this, perm)) {
        this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l85MassCombat' }], name: C[perm.id].name });
      }
    }
    this.flush();
    return ok;
  };

  P.emit = function (e) {
    const qStart = this.q.length;
    const r = B.emit.apply(this, arguments);
    if (e && e.t === 'tap' && e.uid != null) {
      triggerDionusTap(this, this.find(e.uid));
    }
    if (e && e.t === 'attack' && e.pl != null) {
      const uids = e.uids || [];
      const attackers = uids.map(u => this.find(u)).filter(Boolean);
      const anyElf = attackers.some(c => isElf(this, c));
      if (anyElf) {
        for (const cel of this.P(e.pl).field) {
          if (F(C[cel.id]).l85Celeborn && !isBlanked(this, cel)) {
            this.q.push({ pl: e.pl, src: cel, ops: [{ k: 'mech', a: 'scry', n: 1 }], name: C[cel.id].name });
          }
        }
      }
      for (const a of attackers) {
        if (a.l85MyriadTurn === this.s.turn) {
          this.log('Miríada (' + C[a.id].name + '): 0 oponentes adicionales en 1v1 (CR 702.116a).');
        }
      }
      if (!this._l85DupGuard) {
        duplicateTriggers(this, qStart, item => {
          if (!item || item.pl !== e.pl) return 0;
          const s = item.src && (this.find(item.src.uid) || item.src);
          if (!s || !isElem(this, s)) return 0;
          return this.P(e.pl).field.filter(t => t.uid !== s.uid && F(C[t.id]).l85Twinflame && !isBlanked(this, t)).length;
        });
      }
    }
    return r;
  };

  P.declareAttackers = function (pl, uids) {
    const wasTapped = new Set(this.creatures(pl).filter(c => c.tapped).map(c => c.uid));
    const ok = B.declareAttackers.apply(this, arguments);
    if (ok && this.s.phase === 'combat') {
      for (const u of (uids || [])) {
        const cr = this.find(u);
        if (cr && cr.tapped && !wasTapped.has(cr.uid)) triggerDionusTap(this, cr);
      }
      this.flush();
    }
    return ok;
  };

  /* ── 5. Protección (Animar W/B), Eirdu Convocar, Descuentos de coste (Animar, Semblance Anvil, Heartless, Sunderflock) ── */
  P.spellCost = function (pl, d, opt) {
    if (this._l85ConvokeFreeCheck && hasEirduFront(this, pl, d && d.id)) {
      return { g: 0, c: [] };
    }
    if (this._l85ConvokeOverrideCost && d && d.id === this._l85ConvokeOverrideId) {
      return cloneCost85(this._l85ConvokeOverrideCost);
    }
    const cost = B.spellCost.apply(this, arguments);
    if (!d) return cost;
    let red = 0;
    const p = this.P(pl);
    if (p) {
      for (const perm of p.field) {
        if (isBlanked(this, perm)) continue;
        const pf = F(C[perm.id]);
        if (pf.l85Animar && d.type === 'creature') red += Math.max(0, perm.counters || 0);
        if (pf.l85Heartless && d.type === 'creature') red += 2;
        if (pf.l85SemblanceAnvil && Array.isArray(perm.l85ImprintedTypes)) {
          const ct = d.cardTypes && d.cardTypes.length ? d.cardTypes : [d.type];
          if (ct.some(t => perm.l85ImprintedTypes.includes(t))) red += 2;
        }
      }
    }
    if (F(d).l85Sunderflock && p) {
      const maxMv = this.creatures(pl)
        .filter(c => isElem(this, c))
        .reduce((m, c) => Math.max(m, mvOf(c.id)), 0);
      red += maxMv;
    }
    if (red > 0) cost.g = Math.max(0, (cost.g || 0) - red);
    return cost;
  };

  P.playable = function (pl, uid) {
    const p = this.P(pl);
    const card = p && p.hand ? p.hand.find(x => x.uid === uid) : null;
    const d = card && C[card.id];
    if (card && d && hasEirduFront(this, pl, d.id)) {
      if (!this.canAct(pl)) return false;
      const fullCost = this.spellCost(pl, d, { zone: 'hand', card, targets: [] });
      if (!canPayWithConvoke85(this, pl, fullCost, [])) return false;
      this._l85ConvokeFreeCheck = true;
      try {
        return B.playable.apply(this, arguments);
      } finally {
        delete this._l85ConvokeFreeCheck;
      }
    }
    return B.playable.apply(this, arguments);
  };

  P.play = function (pl, uid, targets) {
    const p = this.P(pl);
    const card = p && p.hand ? p.hand.find(x => x.uid === uid) : null;
    const d = card && C[card.id];
    if (card && d && hasEirduFront(this, pl, d.id) && !this._l85ConvokeSkip && this.playable(pl, uid)) {
      const untapped = this.creatures(pl).filter(c => !c.tapped);
      const baseCost = this.spellCost(pl, d, { zone: 'hand', card, targets: targets || [] });
      if (untapped.length > 0 && (baseCost.g > 0 || (baseCost.c || []).length > 0)) {
        const canManaNow = this.payment(pl, baseCost) !== null;
        const choices = untapped
          .filter(c => canPayWithConvoke85(this, pl, baseCost, [c.uid]))
          .map(c => ({
            label: 'Convocar · girar ' + C[c.id].name,
            id: c.id,
            value: c.uid,
            score: convokeMatchScore85(c, baseCost) * 5
          }));
        if (choices.length) {
          if (canManaNow) choices.push({ label: 'Lanzar pagando maná restante', value: 'launch', score: 3 });
          choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
          this.ask(pl, d.name + ' · Convocar (Eirdu)', 'Gira criaturas para ayudar a pagar el hechizo.', {
            kind: 'l85_convoke', pl, uid, targets: targets || [], picked: [], baseCost: cloneCost85(baseCost)
          }, choices);
          return true;
        }
      }
    }
    return B.play.apply(this, arguments);
  };

  P.legal = function (pl, d, slot, chosen) {
    const list = B.legal.apply(this, arguments);
    if (!Array.isArray(list) || !list.length || !d) return list;
    const srcEl = (d.el || '') + (d.id && C[d.id] ? C[d.id].el || '' : '');
    if (!isProtSN(srcEl)) return list;
    return list.filter(uid => {
      if (typeof uid !== 'number') return true;
      const c = this.find(uid);
      if (c && F(C[c.id]).l85Animar && !isBlanked(this, c)) return false;
      return true;
    });
  };

  P.canBlock = function (b, a) {
    if (!B.canBlock.apply(this, arguments)) return false;
    if (a && F(C[a.id]).l85Animar && !isBlanked(this, a) && isProtSN((C[b.id] && C[b.id].el) || '')) {
      return false;
    }
    return true;
  };

  P.hurt = function (c, n, dt, pl, source) {
    if (c && n > 0 && F(C[c.id]).l85Animar && !isBlanked(this, c)) {
      const sDef = source && (C[source.id] || source);
      if (sDef && isProtSN(sDef.el || '')) return 0;
    }
    return B.hurt.apply(this, arguments);
  };

  /* ── 6. Subterfuge combat damage draw + Stats (Heartless, Ride the Shoopuf 7/7) + kw (Maelstrom) + creatureTypes (Ashling Rimebound, Shoopuf Bestia) ── */
  P.damageToPlayer = function (pl, n, from, source) {
    const r = B.damageToPlayer.apply(this, arguments);
    if (this._b2Combat && r > 0 && source && source.l85CombatDrawTurn === this.s.turn) {
      const srcCur = this.find(source.uid) || source;
      this.draw(srcCur.pl != null ? srcCur.pl : from, r);
    }
    return r;
  };

  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c) return s;
    if (c.l85Shoopuf77 && !isBlanked(this, c)) {
      const baseP = (C[c.id] && C[c.id].p) || 0;
      const baseT = (C[c.id] && C[c.id].t) || 0;
      s.p += 7 - baseP;
      s.t += 7 - baseT;
    }
    if (this.isCreature(c)) {
      const hl = this.P(c.pl).field.filter(h => F(C[h.id]).l85Heartless && !isBlanked(this, h)).length;
      if (hl > 0) { s.p -= hl; s.t -= hl; }
    }
    return s;
  };

  P.kw = function (c, k) {
    if (c && k === 'haste' && this.isCreature(c)) {
      if (this.P(c.pl).field.some(m => F(C[m.id]).l85Maelstrom && !isBlanked(this, m))) return true;
    }
    return B.kw.apply(this, arguments);
  };

  P.creatureTypes = function (c) {
    if (!c || !C[c.id]) return [];
    let out = (c.pl != null && B.creatureTypes ? B.creatureTypes.apply(this, arguments) : (C[c.id].subtypes || [])).slice();
    if (F(C[c.id]).l85AshlingRekindled && c.l85BackFace) {
      out = out.filter(t => t !== 'Hechicero');
      if (!out.includes('Elemental')) out.push('Elemental');
      if (!out.includes('Mago')) out.push('Mago');
    }
    if (c.l85Shoopuf77 && !out.includes('Bestia')) out.push('Bestia');
    return out;
  };

  /* ── 7. Maná: Eclipsed Realms, Primal Beyond, Ashling Rimebound (MV >= 4) ── */
  function spellOrAbilityMatchesType(g, pl, costObj, typeName) {
    if (!typeName) return false;
    if (costObj && costObj.spellId) {
      return g.cardHasType ? g.cardHasType(pl, C[costObj.spellId], typeName) : MR.hasSubtype(C[costObj.spellId], typeName);
    }
    if (costObj && costObj.b2src) {
      const src = costObj.b2uid ? g.find(costObj.b2uid) : null;
      return src ? g.hasType(src, typeName) : MR.hasSubtype(C[costObj.b2src], typeName);
    }
    return false;
  }

  P.manaSources = function (pl, costObj) {
    let list = B.manaSources ? B.manaSources.apply(this, arguments) : [];
    if (!Array.isArray(list)) return list;
    list = list.slice();
    const p = this.P(pl);
    if (!p) return list;

    if (!this._l85SkipPool) {
      for (const c of p.field) {
        if (c.tapped || isBlanked(this, c)) continue;
        const pf = F(C[c.id]);
        if (pf.l85EclipsedRealms) {
          const ok = spellOrAbilityMatchesType(this, pl, costObj, c.chosenType);
          const ex = list.find(x => x && x.uid === c.uid);
          const cols = ok ? 'CSMFNV' : 'C';
          if (ex) ex.colors = cols; else list.push({ uid: c.uid, c, card: c, colors: cols, n: 1 });
        }
        if (pf.l85PrimalBeyond) {
          const ok = spellOrAbilityMatchesType(this, pl, costObj, 'Elemental');
          const ex = list.find(x => x && x.uid === c.uid);
          const cols = ok ? 'CSMFNV' : 'C';
          if (ex) ex.colors = cols; else list.push({ uid: c.uid, c, card: c, colors: cols, n: 1 });
        }
      }
      if (costObj && costObj.isSpell && costObj.spellId && mvOf(costObj.spellId) >= 4 && p.l85Mv4Mana) {
        for (const [col, amt] of Object.entries(p.l85Mv4Mana)) {
          for (let k = amt - 1; k >= 0; k--) {
            list.unshift({ uid: 'l85Mv4:' + col + ':' + k, colors: col });
          }
        }
      }
    }
    return list;
  };

  P.pay = function (pl, costObj) {
    const p = this.P(pl);
    if (!this._l85SkipPool && p && costObj) {
      const plan = this.payment(pl, costObj);
      if (plan === null) return false;
      const custom = [];
      plan.forEach((u, k) => {
        if (typeof u === 'string' && u.startsWith('l85Mv4:')) custom.push({ u, k });
      });
      if (custom.length) {
        const reduced = cloneCost85(costObj);
        const nc = (costObj.c || []).length;
        for (const x of custom.slice().sort((a, b) => b.k - a.k)) {
          if (x.k < nc) reduced.c.splice(x.k, 1);
          else reduced.g = Math.max(0, reduced.g - 1);
        }
        this._l85SkipPool = true;
        let ok = false;
        try {
          ok = this.pay(pl, reduced);
        } finally {
          this._l85SkipPool = false;
        }
        if (!ok) return false;
        for (const x of custom) {
          const col = x.u.split(':')[1];
          if (p.l85Mv4Mana && p.l85Mv4Mana[col] > 0) {
            p.l85Mv4Mana[col]--;
            if (p.l85Mv4Mana[col] <= 0) delete p.l85Mv4Mana[col];
          }
        }
        return true;
      }
    }
    return B.pay.apply(this, arguments);
  };

  P.clearMana = function () {
    for (const pl of [0, 1]) {
      const p = this.P(pl);
      if (p) delete p.l85Mv4Mana;
    }
    return B.clearMana ? B.clearMana.apply(this, arguments) : undefined;
  };

  P.cleanup = function (i) {
    for (const pl of [0, 1]) {
      const p = this.P(pl);
      if (p) delete p.l85Mv4Mana;
    }
    return B.cleanup.apply(this, arguments);
  };

  /* ── 8. Habilidades activadas + Encore en cementerio + Ciclo de tierra básica {1}{F} ── */
  P.abilities = function (c) {
    const out = (B.abilities ? B.abilities.apply(this, arguments) : []).slice();
    if (!c) return out;
    const pf = F(C[c.id]);
    if (pf.l85CavFlame) out.push({ kind: 'l85_cav_flame_pump', cost: { g: 1, c: ['F'] }, label: '{1}{F}: tus criaturas +1/+0 y prisa' });
    if (pf.l85GreaterGood) out.push({ kind: 'l85_greater_good', cost: { g: 0, c: [] }, label: 'Sacrificar una criatura: roba = fuerza, descarta 3' });
    if (pf.l85HordeNotions) out.push({ kind: 'l85_horde_play', cost: { g: 0, c: ['S', 'M', 'N', 'F', 'V'] }, label: '{S}{M}{N}{F}{V}: lanza Elemental del cementerio gratis' });
    if (pf.l85Shoopuf) out.push({ kind: 'l85_shoopuf_anim', cost: { g: 5, c: ['V', 'V'] }, label: '{5}{V}{V}: se convierte en Bestia 7/7' });
    return out;
  };

  P.abilityOK = function (c, a, k) {
    if (a && String(a.kind || '').startsWith('l85_')) {
      const cur = typeof c === 'number' ? this.find(c) : this.current(c);
      if (!cur || isBlanked(this, cur)) return false;
      const pl = cur.pl;
      if (!this.canInstant(pl)) return false;
      if (a.kind === 'l85_greater_good' && !this.creatures(pl).length) return false;
      if (a.kind === 'l85_horde_play' && !this.P(pl).grave.some(g => MR.hasSubtype(C[g.id], 'Elemental'))) return false;
      return this.payment(pl, this.abilityCost(cur, a)) !== null;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, ref, k) {
    const c = typeof ref === 'number' ? this.find(ref) : this.current(ref);
    const a = c && this.abilities(c)[k];
    if (c && a && String(a.kind || '').startsWith('l85_')) {
      if (!this.abilityOK(c, a, k)) return false;
      if (!this.pay(pl, this.abilityCost(c, a))) return false;
      if (a.kind === 'l85_cav_flame_pump') {
        for (const cr of this.creatures(pl)) {
          this.op({ k: 'pump', w: 't', p: 1, t: 0, kw: ['haste'] }, { pl, src: c, targets: [cr.uid] });
        }
        return true;
      }
      if (a.kind === 'l85_shoopuf_anim') {
        c.animated = true;
        c.l85Shoopuf77 = true;
        this.emit({ t: 'pump', uid: c.uid, p: 0, tt: 0 });
        return true;
      }
      if (a.kind === 'l85_greater_good') {
        this.ask(pl, C[c.id].name, 'Elige una criatura para sacrificar como coste.', {
          kind: 'l85_gg_sac'
        }, this.creatures(pl).map(x => ({
          label: 'Sacrificar ' + C[x.id].name + ' (' + this.stats(x).p + ' fuerza)',
          id: x.id, value: x.uid, score: this.stats(x).p
        })));
        return true;
      }
      if (a.kind === 'l85_horde_play') {
        const elems = this.P(pl).grave.filter(x => MR.hasSubtype(C[x.id], 'Elemental'));
        this.ask(pl, C[c.id].name, 'Elige una carta de Elemental de tu cementerio para lanzarla gratis.', {
          kind: 'l85_horde_tg'
        }, elems.map(x => ({ label: 'Lanzar ' + C[x.id].name, id: x.id, value: x.uid, score: mvOf(x.id) + 5 })));
        return true;
      }
    }
    return B.useAbility.apply(this, arguments);
  };

  P.b2GraveAbilities = function (pl, uid) {
    const out = (B.b2GraveAbilities ? B.b2GraveAbilities.apply(this, arguments) : []).slice();
    const card = this.P(pl).grave.find(x => x.uid === uid);
    const enc = card && F(C[card.id]).l85Encore;
    if (enc && this.canAct(pl)) {
      const pc = parseCost(enc);
      const cost = { g: pc.g || 0, c: pc.c || [], b2src: card.id };
      if (this.payment(pl, cost) !== null) {
        out.push({ k: 'l85_encore', kind: 'l85_encore', cost, label: 'Bis (' + enc + ')' });
      }
    }
    return out;
  };

  P.b2UseGrave = function (pl, uid, k) {
    if (k === 'l85_encore') {
      const p = this.P(pl);
      const ix = p.grave.findIndex(x => x.uid === uid);
      if (ix < 0) return false;
      const card = p.grave[ix];
      const enc = F(C[card.id]).l85Encore;
      if (!enc || !this.canAct(pl)) return false;
      const pc = parseCost(enc);
      const cost = { g: pc.g || 0, c: pc.c || [], b2src: card.id };
      if (!this.pay(pl, cost)) return false;
      p.grave.splice(ix, 1);
      p.exile.push(card);
      this.emit({ t: 'exile', pl, uid: card.uid, id: card.id });
      const made = this.copyTokens(pl, { id: card.id }, 1) || [];
      for (const m of made) {
        m.tkw = (m.tkw || []).concat('haste', 'mustattack');
        m.b2sacEnd = this.s.turn;
      }
      this.log('Bis (' + C[card.id].name + '): exiliada; crea 1 ficha copia con prisa por oponente (1 en 1v1).');
      this.flush();
      return true;
    }
    return B.b2UseGrave.apply(this, arguments);
  };

  P.canCycle = function (pl, uid) {
    const c = this.P(pl).hand.find(x => x.uid === uid);
    const lc = c && F(C[c.id]).l85LandcycleCost;
    if (lc) {
      return this.canInstant(pl) && this.payment(pl, Object.assign({}, lc, { fromHand: false })) !== null;
    }
    return B.canCycle.apply(this, arguments);
  };

  P.cycle = function (pl, uid) {
    const p = this.P(pl);
    const ix = p.hand.findIndex(x => x.uid === uid);
    const c = ix >= 0 ? p.hand[ix] : null;
    const lc = c && F(C[c.id]).l85LandcycleCost;
    if (lc) {
      if (!this.canCycle(pl, uid)) return false;
      if (!this.pay(pl, Object.assign({}, lc, { fromHand: false }))) return false;
      const card = p.hand.splice(ix, 1)[0];
      p.grave.push(card);
      this.emit({ t: 'discard', pl, uid: card.uid, id: card.id });
      const seen = new Set(), cs = [];
      for (const l of (this.basicSearchZone ? this.basicSearchZone(pl) : p.lib)) {
        if (C[l.id] && C[l.id].basic && !seen.has(l.id)) {
          seen.add(l.id);
          cs.push({ label: C[l.id].name, id: l.id, value: l.uid, score: 10 });
        }
      }
      cs.push({ label: 'No encontrar · barajar', value: null, score: -1 });
      this.ask(pl, C[card.id].name + ' · ciclo de tierra básica', 'Elige una tierra básica para tu mano.', { kind: 'col_cycle_search' }, cs);
      return true;
    }
    return B.cycle.apply(this, arguments);
  };

  /* ── 9. Operaciones AV_OPS lote 085 ── */
  AV.l85Hivespine = function (o, ctx) {
    const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
    const m0 = g.legal(pl, { tg: 'own' }, 0, []);
    const m1 = g.legal(pl, { tg: 'c' }, 0, []).filter(u => { const c = g.find(u); return c && c.token; });
    const m2 = g.legal(pl, { tg: 'artifact_enchantment' }, 0, []);
    const opts = [
      { label: 'Contador +1/+1 sobre criatura propia objetivo', value: 0, disabled: !m0.length, score: 6 },
      { label: 'Lucha contra ficha de criatura objetivo', value: 1, disabled: !m1.length || !src, score: 8 },
      { label: 'Destruir artefacto o encantamiento objetivo', value: 2, disabled: !m2.length, score: 10 }
    ];
    if (opts.every(x => x.disabled)) return;
    g.ask(pl, 'Hivespine Wolverine · elige un modo', 'Elige un modo de disparo.', {
      kind: 'l85_hivespine_mode', srcRef: src ? { uid: src.uid, instance: src.instance } : null
    }, opts);
  };

  AV.l85Shinestriker = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const cols = new Set();
    for (const perm of g.P(pl).field) {
      if (!C[perm.id] || C[perm.id].type === 'land') continue;
      const el = C[perm.id].el || '';
      for (const ch of el) if ('SMNFV'.includes(ch)) cols.add(ch);
    }
    if (cols.size > 0) g.draw(pl, cols.size);
  };

  AV.l85CavFlameEtb = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    if (!p.hand.length) return;
    g.ask(pl, 'Cavalier of Flame', 'Descarta cualquier número de cartas (luego robas esa cantidad).', {
      kind: 'l85_cav_flame_disc', discarded: 0
    }, p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: mvOf(c.id) < 3 ? 4 : -1 }))
      .concat([{ label: 'Terminar y robar 0', value: null, score: 0 }]));
  };

  AV.l85CavThornsEtb = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    const top5 = p.lib.splice(0, 5);
    if (!top5.length) return;
    g.emit({ t: 'reveal', pl, ids: top5.map(c => c.id) });
    const lands = top5.filter(c => C[c.id] && C[c.id].type === 'land');
    if (!lands.length) {
      for (const x of top5) { p.grave.push(x); }
      g.emit({ t: 'mill', pl, ids: top5.map(c => c.id) });
      return;
    }
    g.ask(pl, 'Cavalier of Thorns', 'Elige una tierra revelada para ponerla en el campo.', {
      kind: 'l85_cav_thorns_etb', cards: top5
    }, lands.map(c => ({ label: 'Poner ' + C[c.id].name, id: c.id, value: c.uid, score: 12 })));
  };

  AV.l85CavThornsDies = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    const self = ctx.src && p.grave.find(x => x.uid === ctx.src.uid);
    const others = p.grave.filter(x => !ctx.src || x.uid !== ctx.src.uid);
    if (!self || !others.length) return;
    g.ask(pl, 'Cavalier of Thorns', '¿Exiliar Cavalier of Thorns para poner otra carta del cementerio arriba de tu biblioteca?', {
      kind: 'l85_cav_thorns_exile', selfUid: self.uid
    }, [
      { label: 'Exiliarlo y elegir carta', value: true, score: 10 },
      { label: 'No hacerlo', value: false, score: 0 }
    ]);
  };

  AV.l85OmnathRoilEtb = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'any' }, 0, []);
    const elems = g.P(pl).field.filter(c => isElem(g, c)).length;
    if (!legal.length || elems <= 0) return;
    g.ask(pl, 'Omnath, Locus of the Roil', 'Elige cualquier objetivo para hacer ' + elems + ' daño(s).', {
      kind: 'l85_omnath_roil_etb', n: elems
    }, g.targetChoices(pl, legal, false));
  };

  AV.l85OmnathRoilLandfall = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'own' }, 0, []).filter(u => { const c = g.find(u); return c && isElem(g, c); });
    if (!legal.length) {
      if (g.lands(pl).length >= 8) g.draw(pl, 1);
      return;
    }
    g.ask(pl, 'Omnath, Locus of the Roil', 'Elige un Elemental propio objetivo para +1/+1.', {
      kind: 'l85_omnath_roil_lf'
    }, g.targetChoices(pl, legal, true));
  };

  AV.l85KindredSummons = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const types = new Set();
    for (const c of g.creatures(pl)) {
      for (const t of g.creatureTypes(c)) types.add(t);
    }
    const list = types.size ? [...types] : ['Elemental'];
    g.ask(pl, 'Kindred Summons', 'Elige un tipo de criatura.', {
      kind: 'l85_kindred_type'
    }, list.map(t => ({
      label: t + ' (' + g.creatures(pl).filter(c => g.hasType(c, t)).length + ')',
      value: t,
      score: g.creatures(pl).filter(c => g.hasType(c, t)).length * 5
    })));
  };

  AV.l85BaneOfProgress = function (o, ctx) {
    const g = this, src = ctx.src && g.find(ctx.src.uid);
    const all = g.P(0).field.concat(g.P(1).field)
      .filter(c => (!src || c.uid !== src.uid) && (g.permanentType(c, 'artifact') || g.permanentType(c, 'enchantment')));
    if (!all.length) return;
    if (g.destroyPermanents) g.destroyPermanents(all);
    else g.die(all.filter(c => !g.kw(c, 'indestructible')));
    const destroyed = all.filter(c => !g.current(c)).length;
    if (destroyed > 0 && src && g.current(src)) g.addCounters(src, destroyed);
  };

  AV.l85GreenwardenEtb = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    if (!p.grave.length) return;
    g.ask(pl, 'Greenwarden of Murasa', 'Puedes devolver una carta objetivo de tu cementerio a tu mano.', {
      kind: 'l85_gw_etb'
    }, p.grave.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: mvOf(c.id) + 5 }))
      .concat([{ label: 'No devolver ninguna', value: null, score: 0 }]));
  };

  AV.l85GreenwardenDies = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    const self = ctx.src && p.grave.find(x => x.uid === ctx.src.uid);
    if (!self) return;
    g.ask(pl, 'Greenwarden of Murasa', '¿Exiliarlo de tu cementerio para devolver una carta objetivo a tu mano?', {
      kind: 'l85_gw_dies_exile', selfUid: self.uid
    }, [
      { label: 'Exiliar y devolver carta', value: true, score: 10 },
      { label: 'No hacerlo', value: false, score: 0 }
    ]);
  };

  AV.l85OmnathBolt = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'any' }, 0, []);
    if (!legal.length) return;
    g.ask(pl, 'Omnath, Locus of Rage', 'Elige cualquier objetivo para hacer 3 puntos de daño.', {
      kind: 'l85_omnath_bolt'
    }, g.targetChoices(pl, legal, false));
  };

  AV.l85Cascade = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl), maxMv = o.maxMv != null ? o.maxMv : 7;
    const skipped = [];
    let hit = null;
    while (p.lib.length) {
      const top = p.lib.shift(), td = C[top.id];
      if (td && td.type !== 'land' && mvOf(top.id) < maxMv) { hit = top; break; }
      skipped.push(top);
    }
    if (skipped.length) {
      g.shuffle(skipped);
      p.lib.push(...skipped);
    }
    if (!hit) return;
    const canCast = hasLegalSpellTargets85(g, pl, C[hit.id]);
    g.ask(pl, 'Cascada · ' + C[hit.id].name, 'Puedes lanzarla sin pagar su coste de maná.', {
      kind: 'l85_cascade_opt', card: hit
    }, [
      { label: 'Lanzar gratis ' + C[hit.id].name, id: hit.id, value: true, disabled: !canCast, score: 15 },
      { label: 'Poner al fondo de la biblioteca', value: false, score: 0 }
    ]);
  };

  AV.l85SemblanceImprint = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl), src = ctx.src && g.current(ctx.src);
    if (!src) return;
    const nonlands = p.hand.filter(c => C[c.id] && C[c.id].type !== 'land');
    if (!nonlands.length) return;
    g.ask(pl, 'Semblance Anvil · Estampar', 'Puedes exiliar una carta no tierra de tu mano.', {
      kind: 'l85_semblance_imprint', srcUid: src.uid
    }, nonlands.map(c => ({ label: 'Exiliar ' + C[c.id].name, id: c.id, value: c.uid, score: 5 }))
      .concat([{ label: 'No exiliar ninguna', value: null, score: 0 }]));
  };

  AV.l85TyrantDiscord = function (o, ctx) {
    const g = this, pl = ctx.pl, opp = 1 - pl, p = g.P(opp);
    if (g.playerHexproof && g.playerHexproof(opp)) return;
    if (g.crime) g.crime(pl, ['P' + opp]);
    while (p.field.length) {
      const pick = p.field[Math.floor(g.random() * p.field.length)];
      const isLand = C[pick.id] && C[pick.id].type === 'land';
      g.sacrifice([pick]);
      if (isLand) break;
    }
  };

  AV.l85TitanIndustry = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const hasAE = g.legal(pl, { tg: 'artifact_enchantment' }, 0, []).length > 0;
    const p0Ok = !g.playerHexproof || !g.playerHexproof(0);
    const p1Ok = !g.playerHexproof || !g.playerHexproof(1);
    const hasOwnCr = g.creatures(pl).length > 0;
    const modes = [
      { label: 'Destruir artefacto o encantamiento objetivo', value: 0, disabled: !hasAE, score: 8 },
      { label: 'Jugador objetivo gana 5 vidas', value: 1, disabled: !p0Ok && !p1Ok, score: 5 },
      { label: 'Crear ficha Rinoceronte Guerrero verde 4/4', value: 2, disabled: false, score: 10 },
      { label: 'Poner un contador de escudo sobre una criatura que controlas', value: 3, disabled: !hasOwnCr, score: 9 }
    ];
    g.ask(pl, 'Titan of Industry · elige el 1.er modo (de 2)', 'Elige dos modos distintos.', {
      kind: 'l85_titan_mode', picked: []
    }, modes);
  };

  AV.l85EirduTf = function (o, ctx) {
    const g = this, pl = ctx.pl, cr = g.find(o.uid);
    if (!cr || isBlanked(g, cr) || cr.l85BackFace) return;
    const can = g.payment(pl, { g: 0, c: ['N'] }) !== null;
    g.ask(pl, 'Eirdu, Carrier of Dawn', '¿Pagar {N} para transformar en Isilu, Carrier of Twilight?', {
      kind: 'l85_eirdu_tf', uid: cr.uid
    }, [
      { label: 'Pagar {N} y transformar en Isilu', value: true, disabled: !can, score: 8 },
      { label: 'Mantener como Eirdu', value: false, score: 2 }
    ]);
  };

  AV.l85IsiluTf = function (o, ctx) {
    const g = this, pl = ctx.pl, cr = g.find(o.uid);
    if (!cr || isBlanked(g, cr) || !cr.l85BackFace) return;
    const can = g.payment(pl, { g: 0, c: ['S'] }) !== null;
    g.ask(pl, 'Isilu, Carrier of Twilight', '¿Pagar {S} para transformar en Eirdu, Carrier of Dawn?', {
      kind: 'l85_isilu_tf', uid: cr.uid
    }, [
      { label: 'Pagar {S} y transformar en Eirdu', value: true, disabled: !can, score: 8 },
      { label: 'Mantener como Isilu', value: false, score: 2 }
    ]);
  };

  AV.l85AshlingRekindledTrig = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    if (!p.hand.length) return;
    g.ask(pl, 'Ashling, Rekindled', 'Puedes descartar una carta; si lo haces, roba una carta.', {
      kind: 'l85_ashling_rummage'
    }, p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: 5 }))
      .concat([{ label: 'No descartar', value: null, score: 0 }]));
  };

  AV.l85AshlingToBack = function (o, ctx) {
    const g = this, pl = ctx.pl, cr = g.find(o.uid);
    if (!cr || isBlanked(g, cr) || cr.l85BackFace) return;
    const can = g.payment(pl, { g: 0, c: ['M'] }) !== null;
    g.ask(pl, 'Ashling, Rekindled', '¿Pagar {M} para transformar en Ashling, Rimebound?', {
      kind: 'l85_ashling_to_back', uid: cr.uid
    }, [
      { label: 'Pagar {M} y transformar en Rimebound', value: true, disabled: !can, score: 8 },
      { label: 'No transformar', value: false, score: 0 }
    ]);
  };

  AV.l85AshlingToFront = function (o, ctx) {
    const g = this, pl = ctx.pl, cr = g.find(o.uid);
    if (!cr || isBlanked(g, cr) || !cr.l85BackFace) return;
    const can = g.payment(pl, { g: 0, c: ['F'] }) !== null;
    g.ask(pl, 'Ashling, Rimebound', '¿Pagar {F} para transformar en Ashling, Rekindled?', {
      kind: 'l85_ashling_to_front', uid: cr.uid
    }, [
      { label: 'Pagar {F} y transformar en Rekindled', value: true, disabled: !can, score: 6 },
      { label: 'Mantener como Rimebound', value: false, score: 3 }
    ]);
  };

  AV.l85AshlingRimeMana = function (o, ctx) {
    const g = this, pl = ctx.pl;
    g.ask(pl, 'Ashling, Rimebound · maná', 'Agrega dos manás de un color (solo para hechizos de valor de maná 4 o más).', {
      kind: 'l85_ashling_mana'
    }, [
      { label: 'Dos blancos ({S}{S})', value: 'S', score: 2 },
      { label: 'Dos azules ({M}{M})', value: 'M', score: 5 },
      { label: 'Dos negros ({N}{N})', value: 'N', score: 2 },
      { label: 'Dos rojos ({F}{F})', value: 'F', score: 6 },
      { label: 'Dos verdes ({V}{V})', value: 'V', score: 2 }
    ]);
  };

  AV.l85MassCombat = function (o, ctx) {
    const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
    const legal = g.legal(pl, { tg: 'own' }, 0, []).filter(u => {
      const cr = g.find(u);
      return cr && (!src || cr.uid !== src.uid) && isElem(g, cr);
    });
    if (!legal.length) return;
    g.ask(pl, 'Mass of Mysteries', 'Elige otro Elemental propio objetivo para otorgarle Miríada hasta el final del turno.', {
      kind: 'l85_mass_tg'
    }, g.targetChoices(pl, legal, true));
  };

  AV.l85SubterfugeEtb = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'c' }, 0, []);
    if (!legal.length) return;
    g.ask(pl, 'Subterfuge', 'Elige una criatura objetivo para darle volar y robo al dañar.', {
      kind: 'l85_subterfuge_tg'
    }, g.targetChoices(pl, legal, true));
  };

  AV.l85SunderflockEtb = function (o, ctx) {
    const g = this, src = ctx.src && g.current(ctx.src);
    if (!src || !src.l85WasCast) return;
    for (const pl of [0, 1]) {
      for (const c of g.creatures(pl).slice()) {
        if (!isElem(g, c)) g.bounce(c);
      }
    }
  };

  AV.l85WoodElves = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    const forests = p.lib.filter(c => C[c.id] && (c.id === 'mtg_forest' || MR.hasSubtype(C[c.id], 'Bosque') || MR.hasSubtype(C[c.id], 'Forest')));
    if (!forests.length) { g.shuffle(p.lib); return; }
    const uniq = [...new Map(forests.map(c => [c.id, c])).values()];
    g.ask(pl, 'Wood Elves', 'Busca una carta de Bosque y ponla en el campo enderezada.', {
      kind: 'l85_wood_elves'
    }, uniq.map(c => ({ label: 'Poner enderezada: ' + C[c.id].name, id: c.id, value: c.uid, score: 12 }))
      .concat([{ label: 'No encontrar · barajar', value: null, score: 0 }]));
  };

  AV.l85ElvishRegrower = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    const perms = p.grave.filter(c => C[c.id] && ['creature', 'artifact', 'enchantment', 'land'].includes(C[c.id].type));
    if (!perms.length) return;
    g.ask(pl, 'Elvish Regrower', 'Elige una carta de permanente objetivo de tu cementerio para devolver a tu mano.', {
      kind: 'l85_regrower_pick'
    }, perms.map(c => ({ label: 'Devolver ' + C[c.id].name, id: c.id, value: c.uid, score: mvOf(c.id) + 5 })));
  };

  AV.l85DionusUntap = function (o, ctx) {
    const g = this, cr = ctx.src && g.current(ctx.src);
    if (!cr) return;
    if (cr.tapped) { cr.tapped = false; g.emit({ t: 'untap', uid: cr.uid }); }
    g.addCounters(cr, 1);
  };

  AV.l85ShoopufLandfall = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'own' }, 0, []);
    if (!legal.length) return;
    g.ask(pl, 'Ride the Shoopuf', 'Elige una criatura propia objetivo para poner un contador +1/+1.', {
      kind: 'l85_shoopuf_lf'
    }, g.targetChoices(pl, legal, true));
  };

  /* ── 10. Manejo de b2_scry (Celeborn) y decisiones l85_* ── */
  function handleTitanMode(g, pl, mode, after) {
    if (mode === 0) {
      const legal = g.legal(pl, { tg: 'artifact_enchantment' }, 0, []);
      if (legal.length) {
        g.ask(pl, 'Titan of Industry · destruir', 'Elige el artefacto o encantamiento objetivo.', {
          kind: 'l85_titan_target', mode: 0, after
        }, g.targetChoices(pl, legal, false));
        return true;
      }
      return false;
    }
    if (mode === 1) {
      const choices = [];
      if (!g.playerHexproof || !g.playerHexproof(pl)) choices.push({ label: 'Tú (+5 vidas)', value: pl, score: 12 });
      if (!g.playerHexproof || !g.playerHexproof(1 - pl)) choices.push({ label: 'Rival (+5 vidas)', value: 1 - pl, score: -10 });
      if (choices.length) {
        g.ask(pl, 'Titan of Industry · +5 vidas', 'Elige al jugador objetivo.', {
          kind: 'l85_titan_target', mode: 1, after
        }, choices);
        return true;
      }
      return false;
    }
    if (mode === 2) {
      g.createTokens(pl, 'mox41_tok_rhino44', 1);
      return false;
    }
    if (mode === 3) {
      const crs = g.creatures(pl);
      if (crs.length) {
        g.ask(pl, 'Titan of Industry · contador de escudo', 'Elige una criatura que controlas (sin objetivo).', {
          kind: 'l85_titan_target', mode: 3, after
        }, crs.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: g.stats(c).p + 5 })));
        return true;
      }
      return false;
    }
    return false;
  }

  function continueTitanStep(g, pl, pendingModes) {
    while (pendingModes.length) {
      const m = pendingModes.shift();
      if (handleTitanMode(g, pl, m, pendingModes)) return;
    }
  }

  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (q && q.type === 'choice' && q.action && q.action.kind === 'b2_scry' && q.action.o && q.action.o.a === 'scry' && q.action.i + 1 >= q.action.cards.length) {
      const scryPl = q.pl;
      const scryCount = q.action.cards.length;
      const res = B.chooseExtra.apply(this, arguments);
      if (res && scryCount > 0) {
        for (const cel of this.P(scryPl).field) {
          if (F(C[cel.id]).l85Celeborn && !isBlanked(this, cel)) {
            this.q.push({ pl: scryPl, src: cel, ops: [{ k: 'pump', w: 'self', p: scryCount, t: scryCount }], name: C[cel.id].name });
          }
        }
        if (!this.s.pending) this.flush();
      }
      return res;
    }
    if (!q || q.type !== 'choice' || !String(q.action && q.action.kind || '').startsWith('l85_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action, v = ch.value, pl = q.pl, p = this.P(pl);
    this.s.pending = null;

    switch (a.kind) {
      case 'l85_eclipsed_type': {
        const land = this.find(a.uid);
        if (land && v) land.chosenType = v;
        break;
      }
      case 'l85_primal_reveal': {
        const land = this.find(a.uid);
        if (land) land.tapped = !v;
        if (v) this.emit({ t: 'reveal', pl, reason: 'Primal Beyond' });
        break;
      }
      case 'l85_hivespine_mode': {
        if (v === 0) {
          const l0 = this.legal(pl, { tg: 'own' }, 0, []);
          if (l0.length) this.ask(pl, 'Hivespine Wolverine · +1/+1', 'Elige criatura propia objetivo.', { kind: 'l85_hivespine_tg', mode: 0 }, this.targetChoices(pl, l0, true));
        } else if (v === 1) {
          const l1 = this.legal(pl, { tg: 'c' }, 0, []).filter(u => { const c = this.find(u); return c && c.token; });
          if (l1.length) this.ask(pl, 'Hivespine Wolverine · lucha', 'Elige ficha de criatura objetivo.', { kind: 'l85_hivespine_tg', mode: 1, srcRef: a.srcRef }, this.targetChoices(pl, l1, false));
        } else if (v === 2) {
          const l2 = this.legal(pl, { tg: 'artifact_enchantment' }, 0, []);
          if (l2.length) this.ask(pl, 'Hivespine Wolverine · destruir', 'Elige artefacto o encantamiento objetivo.', { kind: 'l85_hivespine_tg', mode: 2 }, this.targetChoices(pl, l2, false));
        }
        break;
      }
      case 'l85_hivespine_tg': {
        const t = this.find(v);
        if (!t) break;
        if (this.crime) this.crime(pl, [t.uid]);
        if (a.mode === 0) {
          this.addCounters(t, 1);
        } else if (a.mode === 1) {
          const src = this.current(a.srcRef);
          if (src) {
            const pA = Math.max(0, this.stats(src).p);
            const pB = Math.max(0, this.stats(t).p);
            const dA = pA > 0 ? (this.hurt(t, pA, this.kw(src, 'deathtouch'), pl, src) || 0) : 0;
            if (pB > 0) {
              const dB = this.hurt(src, pB, this.kw(t, 'deathtouch'), t.pl, t) || 0;
              if (this.kw(t, 'lifelink') && dB > 0) this.gain(t.pl, dB);
            }
            if (this.kw(src, 'lifelink') && dA > 0) this.gain(pl, dA);
          }
        } else if (a.mode === 2) {
          if (this.destroyPermanents) this.destroyPermanents([t]);
          else if (!this.kw(t, 'indestructible')) this.die([t]);
        }
        break;
      }
      case 'l85_cav_flame_disc': {
        if (v != null && p.hand.some(x => x.uid === v)) {
          this.discard(pl, v, true);
          const n = (a.discarded || 0) + 1;
          if (p.hand.length) {
            this.ask(pl, 'Cavalier of Flame', 'Llevas ' + n + ' descartada(s).', {
              kind: 'l85_cav_flame_disc', discarded: n
            }, p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: mvOf(c.id) < 3 ? 4 : -1 }))
              .concat([{ label: 'Terminar y robar ' + n, value: null, score: 1 }]));
            break;
          }
          this.draw(pl, n);
        } else if ((a.discarded || 0) > 0) {
          this.draw(pl, a.discarded);
        }
        break;
      }
      case 'l85_cav_thorns_etb': {
        const cards = (a.cards || []).slice();
        const ix = cards.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const [land] = cards.splice(ix, 1);
          this.enter(pl, land, {});
        }
        if (cards.length) {
          p.grave.push(...cards);
          this.emit({ t: 'mill', pl, ids: cards.map(c => c.id) });
        }
        break;
      }
      case 'l85_cav_thorns_exile': {
        if (!v) break;
        const ix = p.grave.findIndex(x => x.uid === a.selfUid);
        if (ix < 0) break;
        const [selfCard] = p.grave.splice(ix, 1);
        p.exile.push(selfCard);
        this.emit({ t: 'exile', pl, uid: selfCard.uid, id: selfCard.id });
        if (p.grave.length) {
          this.ask(pl, 'Cavalier of Thorns', 'Elige otra carta objetivo de tu cementerio para poner arriba de tu biblioteca.', {
            kind: 'l85_cav_thorns_top'
          }, p.grave.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: mvOf(c.id) + 5 })));
        }
        break;
      }
      case 'l85_cav_thorns_top': {
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) p.lib.unshift(p.grave.splice(ix, 1)[0]);
        break;
      }
      case 'l85_omnath_roil_etb': {
        if (v == null) break;
        if (this.crime) this.crime(pl, [v]);
        if (v === 'P0' || v === 'P1') this.damageToPlayer(v === 'P0' ? 0 : 1, a.n, pl, null);
        else { const cr = this.find(v); if (cr) this.hurt(cr, a.n, false, pl, null); }
        break;
      }
      case 'l85_omnath_roil_lf': {
        const cr = this.find(v);
        if (cr) this.addCounters(cr, 1);
        if (this.lands(pl).length >= 8) this.draw(pl, 1);
        break;
      }
      case 'l85_kindred_type': {
        const typeName = v;
        const needCount = this.creatures(pl).filter(c => this.hasType(c, typeName)).length;
        if (needCount <= 0) break;
        const revealedOther = [];
        const picked = [];
        while (p.lib.length && picked.length < needCount) {
          const top = p.lib.shift();
          const td = C[top.id];
          if (td && td.type === 'creature' && (this.cardHasType ? this.cardHasType(pl, td, typeName) : MR.hasSubtype(td, typeName))) {
            picked.push(top);
          } else {
            revealedOther.push(top);
          }
        }
        for (const cr of picked) this.enter(pl, cr, {});
        if (revealedOther.length) {
          p.lib.push(...revealedOther);
          this.shuffle(p.lib);
        }
        break;
      }
      case 'l85_gg_sac': {
        const cr = this.find(v);
        if (!cr) break;
        const pw = Math.max(0, this.stats(cr).p);
        this.sacrifice([cr]);
        if (pw > 0) this.draw(pl, pw);
        if (this.s.winner !== null) break;
        if (p.hand.length) {
          const rem = Math.min(3, p.hand.length);
          this.ask(pl, 'Greater Good · descartar', 'Debes descartar ' + rem + ' carta(s).', {
            kind: 'l85_gg_disc', rem
          }, p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: -mvOf(c.id) })));
        }
        break;
      }
      case 'l85_gg_disc': {
        if (v != null && p.hand.some(x => x.uid === v)) this.discard(pl, v, true);
        const rem = (a.rem || 1) - 1;
        if (rem > 0 && p.hand.length) {
          this.ask(pl, 'Greater Good · descartar', 'Descarta ' + rem + ' carta(s) más.', {
            kind: 'l85_gg_disc', rem
          }, p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: -mvOf(c.id) })));
        }
        break;
      }
      case 'l85_gw_etb': {
        if (v != null) {
          const ix = p.grave.findIndex(x => x.uid === v);
          if (ix >= 0) p.hand.push(p.grave.splice(ix, 1)[0]);
        }
        break;
      }
      case 'l85_gw_dies_exile': {
        if (!v) break;
        const ix = p.grave.findIndex(x => x.uid === a.selfUid);
        if (ix < 0) break;
        const [selfCard] = p.grave.splice(ix, 1);
        p.exile.push(selfCard);
        this.emit({ t: 'exile', pl, uid: selfCard.uid, id: selfCard.id });
        if (p.grave.length) {
          this.ask(pl, 'Greenwarden of Murasa', 'Puedes devolver una carta objetivo de tu cementerio a tu mano.', {
            kind: 'l85_gw_etb'
          }, p.grave.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: mvOf(c.id) + 5 }))
            .concat([{ label: 'No devolver ninguna', value: null, score: 0 }]));
        }
        break;
      }
      case 'l85_omnath_bolt': {
        if (v == null) break;
        if (this.crime) this.crime(pl, [v]);
        if (v === 'P0' || v === 'P1') this.damageToPlayer(v === 'P0' ? 0 : 1, 3, pl, null);
        else { const cr = this.find(v); if (cr) this.hurt(cr, 3, false, pl, null); }
        break;
      }
      case 'l85_cascade_opt': {
        if (v) {
          this.launch(pl, { card: a.card, zone: null, free: true, targets: [], via: 'Cascada' });
        } else {
          p.lib.push(a.card);
        }
        break;
      }
      case 'l85_semblance_imprint': {
        const anvil = this.find(a.srcUid);
        if (v != null && anvil) {
          const ix = p.hand.findIndex(x => x.uid === v);
          if (ix >= 0) {
            const [exCard] = p.hand.splice(ix, 1);
            exCard.owner = exCard.owner == null ? pl : exCard.owner;
            p.exile.push(exCard);
            this.emit({ t: 'exile', pl, uid: exCard.uid, id: exCard.id });
            const d = C[exCard.id];
            anvil.l85ImprintedTypes = d && d.cardTypes && d.cardTypes.length ? d.cardTypes.slice() : [d.type];
          }
        }
        break;
      }
      case 'l85_horde_tg': {
        const card = p.grave.find(x => x.uid === v);
        if (card) this.launch(pl, { card, zone: 'grave', free: true, targets: [], via: 'Horde of Notions' });
        break;
      }
      case 'l85_titan_mode': {
        const picked = (a.picked || []).concat(v);
        if (picked.length < 2) {
          const hasAE = this.legal(pl, { tg: 'artifact_enchantment' }, 0, []).length > 0;
          const p0Ok = !this.playerHexproof || !this.playerHexproof(0);
          const p1Ok = !this.playerHexproof || !this.playerHexproof(1);
          const hasOwnCr = this.creatures(pl).length > 0;
          const rest = [
            { label: 'Destruir artefacto o encantamiento objetivo', value: 0, disabled: picked.includes(0) || !hasAE, score: 8 },
            { label: 'Jugador objetivo gana 5 vidas', value: 1, disabled: picked.includes(1) || (!p0Ok && !p1Ok), score: 5 },
            { label: 'Crear ficha Rinoceronte Guerrero verde 4/4', value: 2, disabled: picked.includes(2), score: 10 },
            { label: 'Poner contador de escudo sobre criatura propia', value: 3, disabled: picked.includes(3) || !hasOwnCr, score: 9 }
          ].filter(opt => !opt.disabled);
          if (rest.length) {
            this.ask(pl, 'Titan of Industry · elige el 2.º modo', 'Elige el segundo modo distinto.', {
              kind: 'l85_titan_mode', picked
            }, rest);
            break;
          }
        }
        continueTitanStep(this, pl, picked);
        break;
      }
      case 'l85_titan_target': {
        if (a.mode === 0) {
          const t = this.find(v);
          if (t) {
            if (this.crime) this.crime(pl, [t.uid]);
            if (this.destroyPermanents) this.destroyPermanents([t]);
            else if (!this.kw(t, 'indestructible')) this.die([t]);
          }
        } else if (a.mode === 1 && (v === 0 || v === 1)) {
          this.gain(v, 5);
        } else if (a.mode === 3) {
          const t = this.find(v);
          if (t) {
            t.avCounters = t.avCounters || {};
            t.avCounters.shield = (t.avCounters.shield || 0) + 1;
            this.emit({ t: 'ctr', uid: t.uid, n: 0 });
          }
        }
        continueTitanStep(this, pl, (a.after || []).slice());
        break;
      }
      case 'l85_convoke': {
        const card = p.hand.find(x => x.uid === a.uid);
        if (!card || v === 'cancel') break;
        const finalizeConvoke = pickedList => {
          const remCost = remainingConvoke85(this, a.baseCost, pickedList);
          const tapped = [];
          for (const cu of pickedList) {
            const cr = this.find(cu);
            if (cr && !cr.tapped) { cr.tapped = true; this.emit({ t: 'tap', uid: cr.uid }); tapped.push(cr); }
          }
          this._l85ConvokeOverrideId = card.id;
          this._l85ConvokeOverrideCost = remCost;
          this._l85ConvokeSkip = true;
          let ok = false;
          try {
            ok = this.play(pl, a.uid, a.targets || []);
          } finally {
            delete this._l85ConvokeOverrideId;
            delete this._l85ConvokeOverrideCost;
            delete this._l85ConvokeSkip;
          }
          if (!ok) for (const cr of tapped) cr.tapped = false;
        };
        if (v === 'launch') { finalizeConvoke(a.picked || []); break; }
        const picked = (a.picked || []).concat(v);
        const remAfter = remainingConvoke85(this, a.baseCost, picked);
        if (remAfter.g <= 0 && !remAfter.c.length) { finalizeConvoke(picked); break; }
        const untapped = this.creatures(pl)
          .filter(c => !c.tapped && !picked.includes(c.uid) && convokeMatchScore85(c, remAfter) > 0 && canPayWithConvoke85(this, pl, a.baseCost, picked.concat([c.uid])));
        if (!untapped.length) { finalizeConvoke(picked); break; }
        const canManaNow = this.payment(pl, remAfter) !== null;
        const choices = untapped.map(c => ({
          label: 'Convocar · girar ' + C[c.id].name, id: c.id, value: c.uid, score: convokeMatchScore85(c, remAfter) * 5
        }));
        if (canManaNow) choices.push({ label: 'Lanzar pagando maná restante', value: 'launch', score: 3 });
        choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
        this.ask(pl, C[card.id].name + ' · Convocar (Eirdu)', 'Sigue eligiendo criaturas o lanza.', {
          kind: 'l85_convoke', pl, uid: a.uid, targets: a.targets || [], picked, baseCost: a.baseCost
        }, choices);
        break;
      }
      case 'l85_eirdu_tf': {
        const cr = this.find(a.uid);
        if (v && cr && !cr.l85BackFace && this.pay(pl, { g: 0, c: ['N'] })) {
          cr.l85BackFace = true;
          this.log('Eirdu se transforma en Isilu, Carrier of Twilight.');
        }
        break;
      }
      case 'l85_isilu_tf': {
        const cr = this.find(a.uid);
        if (v && cr && cr.l85BackFace && this.pay(pl, { g: 0, c: ['S'] })) {
          cr.l85BackFace = false;
          this.log('Isilu se transforma en Eirdu, Carrier of Dawn.');
        }
        break;
      }
      case 'l85_ashling_rummage': {
        if (v != null && p.hand.some(x => x.uid === v)) {
          this.discard(pl, v, true);
          this.draw(pl, 1);
        }
        break;
      }
      case 'l85_ashling_to_back': {
        const cr = this.find(a.uid);
        if (v && cr && !cr.l85BackFace && this.pay(pl, { g: 0, c: ['M'] })) {
          cr.l85BackFace = true;
          this.q.push({ pl, src: cr, ops: [{ k: 'mech', a: 'l85AshlingRimeMana' }], name: 'Ashling, Rimebound' });
        }
        break;
      }
      case 'l85_ashling_to_front': {
        const cr = this.find(a.uid);
        if (v && cr && cr.l85BackFace && this.pay(pl, { g: 0, c: ['F'] })) {
          cr.l85BackFace = false;
          this.q.push({ pl, src: cr, ops: [{ k: 'mech', a: 'l85AshlingRekindledTrig' }], name: 'Ashling, Rekindled' });
        }
        break;
      }
      case 'l85_ashling_mana': {
        if (v) {
          p.l85Mv4Mana = p.l85Mv4Mana || {};
          p.l85Mv4Mana[v] = (p.l85Mv4Mana[v] || 0) + 2;
        }
        break;
      }
      case 'l85_mass_tg': {
        const cr = this.find(v);
        if (cr) cr.l85MyriadTurn = this.s.turn;
        break;
      }
      case 'l85_subterfuge_tg': {
        const cr = this.find(v);
        if (cr) {
          if (this.crime) this.crime(pl, [cr.uid]);
          if (!cr.tkw.includes('flying')) cr.tkw.push('flying');
          cr.l85CombatDrawTurn = this.s.turn;
        }
        break;
      }
      case 'l85_wood_elves': {
        if (v != null) {
          const ix = p.lib.findIndex(x => x.uid === v);
          if (ix >= 0) this.enter(pl, p.lib.splice(ix, 1)[0], { tapped: false });
        }
        this.shuffle(p.lib);
        break;
      }
      case 'l85_regrower_pick': {
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) p.hand.push(p.grave.splice(ix, 1)[0]);
        break;
      }
      case 'l85_shoopuf_lf': {
        const cr = this.find(v);
        if (cr) this.addCounters(cr, 1);
        break;
      }
    }

    this.flush();
    if (!inner && !this.s.pending && this.continueAfterChoice) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
