/* Reglas de motor para el Lote v0.2.82 (cierre C13 Timothar: 14 cartas + C14 Vivi Ornitier: 11 cartas).
 * Estado 100 % serializable en JSON y compatibilidad con partidas guardadas. */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const parseCost = MR.parseCost;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && (d.mech || d.b2)) || {});

  const HOOKS = [
    'kw', 'abilityOK', 'useAbility', 'spellCost', 'launch', 'sendSpellAway',
    'resolve', 'afterCast', 'declareAttackers', 'emit', 'crime', 'die', 'cleanup',
    'extraOp', 'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const BLANKED_ACTIVATIONS_82 = new Set(['mox41_dusk_legion_sergeant']);

  function isBlanked82(g, c) {
    return !!(c && g.blanked && g.blanked(c));
  }

  function spellCountBoth82(g) {
    const counts = (g.s && g.s.c35SpellsTurn) || {};
    const t = g.s ? g.s.turn : 1;
    return Math.max(1, (counts[t + ':0'] || 0) + (counts[t + ':1'] || 0));
  }

  function isArcaneDef82(d) {
    return !!(d && (MR.hasSubtype(d, 'Arcano') || MR.hasSubtype(d, 'Arcane') || (d.types || []).includes('Arcano')));
  }

  function legalAnyTargets82(g, pl) {
    return g.legal ? g.legal(pl, { tg: 'any' }, 0, []) : [];
  }

  /* ── 1. Palabras clave: Vadmir (+4/+1+1 -> menace, lifelink, respeta blanked) ── */
  P.kw = function (c, k) {
    if (c && C[c.id] && F(C[c.id]).l82Vadmir && !isBlanked82(this, c)) {
      if ((k === 'menace' || k === 'lifelink') && (c.counters || 0) >= 4) return true;
    }
    return B.kw.apply(this, arguments);
  };

  /* ── 2. Habilidades activadas (Exsanguinate X, Dusk Legion Sergeant sacrifice, prepared blanked) ── */
  P.abilityOK = function (c, a, k) {
    if (!c || !a) return B.abilityOK.apply(this, arguments);
    if ((a.kind === 'prepared' || BLANKED_ACTIVATIONS_82.has(c.id)) && isBlanked82(this, c)) {
      return false;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, ref, k, target, paidCosts) {
    const c = this.current(ref);
    const a = c && this.abilities(c)[k];
    if (c && a && a.kind === 'prepared' && a.spellId === 'mox41_prep_exsanguinate') {
      if (!this.abilityOK(c, a, k)) return false;
      const exDef = C.mox41_prep_exsanguinate;
      const baseCost = this.spellCost(pl, exDef, { zone: 'copy', targets: [] });
      const maxX = this.manaSources(pl, { g: 0, c: [] }).length + 4;
      const choices = [];
      for (let x = 0; x <= maxX; x++) {
        const probe = { g: (baseCost.g || 0) + x, c: (baseCost.c || []).slice() };
        if (this.payment(pl, probe) !== null) {
          choices.push({ label: 'Exsanguinate X = ' + x + ' (cuesta {' + x + '}{N}{N})', value: x, score: x === 0 ? 1 : 5 + x });
        }
      }
      if (!choices.length) return false;
      if (pl !== 0 || this.P(0).ai || choices.length === 1) {
        const best = choices.slice().sort((x, y) => y.value - x.value)[0];
        const payCost = { g: (baseCost.g || 0) + best.value, c: (baseCost.c || []).slice() };
        if (!this.pay(pl, payCost)) return false;
        c.prepared = false;
        this.launch(pl, { card: this.mk('mox41_prep_exsanguinate'), zone: 'copy', free: true, x: best.value, targets: [] });
        return true;
      }
      this.ask(
        0,
        'Exsanguinate · elige X',
        'Elige el valor de X (cuesta {X}{N}{N}).',
        { kind: 'l82_exsanguinate_x', pl, srcUid: c.uid, srcInst: c.instance, baseCost },
        choices
      );
      return true;
    }

    if (c && a && a.l82DuskAct) {
      if (!this.abilityOK(c, a, k)) return false;
      if (!this.pay(pl, this.abilityCost(c, a))) return false;
      this.sacrifice([c]);
      for (const opItem of (a.ops || [])) {
        this.q.push({ pl, src: c, ops: [opItem], name: C[c.id].name });
      }
      this.flush();
      return true;
    }

    return B.useAbility.apply(this, arguments);
  };

  /* ── 3. Costes: Goblin Electromancer, Buyback {2} (Haze of Rage), Splice onto Arcane ── */
  P.spellCost = function (pl, d, a) {
    const cost = B.spellCost.apply(this, arguments);
    if (!d || !cost) return cost;
    if (a && a.l82BuybackPaid) {
      cost.g = (cost.g || 0) + 2;
    }
    if (a && a.l82SplicedCount > 0) {
      for (let i = 0; i < a.l82SplicedCount; i++) {
        cost.g = (cost.g || 0) + 1;
        cost.c = (cost.c || []).concat('F');
      }
    }
    if (!(a && a.free) && (d.type === 'instant' || d.type === 'sorcery')) {
      const discs = this.P(pl).field.filter(x => F(C[x.id]).l82Electromancer && !isBlanked82(this, x));
      let red = 0;
      for (const el of discs) red += Number(F(C[el.id]).l82Electromancer || 1);
      if (red > 0) cost.g = Math.max(0, (cost.g || 0) - red);
    }
    return cost;
  };

  /* ── 4. Lanzamiento y resolución/zona de salida: Foretell, Buyback, Splice onto Arcane ── */
  P.launch = function (pl, a) {
    if (a && a.card) {
      const d = C[a.card.id];
      if (a.card.id === 'mox41_haunting_voyage' && (a.zone === 'exile' || a.fromZone === 'exile' || a.card.foretoldCost)) {
        a.card.l82WasForetold = true;
      }

      if (d && F(d).l82Buyback && a.l82BuybackPaid == null && !a.free && a.zone !== 'copy') {
        const canBuy = this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { l82BuybackPaid: true }))) !== null;
        if (!canBuy) {
          a.l82BuybackPaid = false;
        } else if (pl !== 0 || this.P(0).ai) {
          a.l82BuybackPaid = true;
        } else {
          this.ask(
            0,
            d.name + ' · Recuperar {2}',
            '¿Pagar {2} adicionales al lanzar este hechizo para devolverlo a tu mano al resolver?',
            { kind: 'l82_buyback', pl, a },
            [
              { label: 'Pagar Recuperar {2} (volver a mano)', value: true, score: 10 },
              { label: 'Lanzar sin Recuperar', value: false, score: 2 }
            ]
          );
          return true;
        }
      }

      if (d && isArcaneDef82(d) && !a.l82SpliceChecked && !a.free && a.zone !== 'copy') {
        const spliceCands = this.P(pl).hand.filter(x => x.uid !== a.card.uid && F(C[x.id]).l82SpliceArcane);
        if (spliceCands.length > 0) {
          const canSplice = this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { l82SplicedCount: (a.l82SplicedCount || 0) + 1 }))) !== null;
          if (!canSplice) {
            a.l82SpliceChecked = true;
          } else if (pl !== 0 || this.P(0).ai) {
            a.l82SpliceChecked = true;
            a.l82SplicedCount = 1;
            a.l82SplicedMana = 'FFF';
            this.emit({ t: 'reveal', pl, ids: [spliceCands[0].id], reason: 'Splice onto Arcane' });
          } else {
            this.ask(
              0,
              d.name + ' · Empalmar en Arcano',
              'Puedes revelar un hechizo Arcano con Empalmar desde tu mano y pagar su coste para sumar su efecto.',
              { kind: 'l82_splice_arcane', pl, a, spliceIds: spliceCands.map(x => x.uid) },
              spliceCands.map(x => ({
                label: 'Empalmar ' + C[x.id].name + ' (+{1}{F} -> +{F}{F}{F})',
                id: x.id,
                value: x.uid,
                score: 10
              })).concat([{ label: 'Lanzar sin empalmar', value: null, score: 2 }])
            );
            return true;
          }
        }
      }

      if (a.l82SplicedMana) a.card.l82SplicedMana = a.l82SplicedMana;
      if (a.l82BuybackPaid) a.card.l82BuybackPaid = true;
    }
    return B.launch.apply(this, arguments);
  };

  P.resolve = function (t) {
    const r = B.resolve.apply(this, arguments);
    const manaStr = (t && t.card && t.card.l82SplicedMana) || (t && t.src && t.src.l82SplicedMana);
    if (manaStr && t && t.pl != null) {
      const pool = this.P(t.pl).manaPool || (this.P(t.pl).manaPool = {});
      for (const ch of manaStr) pool[ch] = (pool[ch] || 0) + 1;
      this.log(this.who(t.pl) + ' agrega {' + manaStr.split('').join('}{') + '} por Empalmar en Arcano.');
    }
    return r;
  };

  P.sendSpellAway = function (a, countered) {
    if (a && a.card) {
      delete a.card.l82WasForetold;
      delete a.card.l82SplicedMana;
      const buyback = !!(a.l82BuybackPaid || a.card.l82BuybackPaid);
      delete a.l82BuybackPaid;
      delete a.card.l82BuybackPaid;
      if (buyback && !countered && a.zone !== 'copy' && !a.b2copy) {
        const owner = this.P(a.card.owner == null ? a.pl : a.card.owner);
        owner.hand.push(a.card);
        this.emit({ t: 'draw', pl: owner === this.P(0) ? 0 : 1, uid: a.card.uid, id: a.card.id, from: 'stack' });
        this.log(C[a.card.id].name + ' regresa a tu mano (Recuperar).');
        return;
      }
    }
    return B.sendSpellAway.apply(this, arguments);
  };

  /* ── 5. Declaración de atacantes (Stensian Sanguinist) y eventos globales ── */
  P.declareAttackers = function (pl, uids) {
    const r = B.declareAttackers.apply(this, arguments);
    if (!r || !(this.s.attackers || []).length) return r;
    const sts = this.P(pl).field.filter(x => F(C[x.id]).l82Stensian && !isBlanked82(this, x));
    if (sts.length > 0) {
      for (const st of sts) {
        this.q.push({
          pl,
          src: st,
          ops: [{ k: 'mech', a: 'l82StensianTarget', srcUid: st.uid }],
          name: C[st.id].name
        });
      }
      this.flush();
    }
    return r;
  };

  P.emit = function (e) {
    const r = B.emit.apply(this, arguments);
    if (!e || !this.s) return r;

    if (e.t === 'strikes') {
      for (const h of e.hits || []) {
        if (h.pl == null || !(h.n > 0)) continue;
        const c = this.find(h.from);
        if (c && c.l82StensianLink && c.l82StensianLink.turn === this.s.turn) {
          const st = this.find(c.l82StensianLink.srcUid);
          if (st && !isBlanked82(this, st) && !st.prepared) {
            st.prepared = true;
            this.log(C[st.id].name + ' queda preparado.');
          }
        }
      }
    }

    if (e.t === 'life') {
      const delta = e.n != null ? e.n : e.d;
      if (delta < 0 && e.pl != null && !this._l82ConqGuard) {
        const opp = 1 - e.pl;
        const conqs = this.P(opp).field.filter(x => F(C[x.id]).l82Conqueror && !isBlanked82(this, x));
        if (conqs.length > 0) {
          this._l82ConqGuard = true;
          try {
            this.gain(opp, (-delta) * conqs.length);
          } finally {
            delete this._l82ConqGuard;
          }
        }
      }
    }

    if (e.t === 'phase' && e.p === 'main2') {
      const act = this.s.active;
      const gained = (this.s.c35LifeGainedTurn && this.s.c35LifeGainedTurn[this.s.turn + ':' + act]) || 0;
      if (gained >= 2) {
        for (const st of this.P(act).field) {
          if (F(C[st.id]).l82Silvertongue && !isBlanked82(this, st) && !st.prepared) {
            st.prepared = true;
            this.log('Scheming Silvertongue queda preparado.');
          }
        }
      }
    }

    if (e.t === 'phase' && e.p === 'end') {
      const diedNow = (this.s.c35DiedTurn && this.s.c35DiedTurn[this.s.turn]) || 0;
      const act = this.s.active;
      if (diedNow >= 2) {
        for (const em of this.P(act).field) {
          if (F(C[em.id]).l82Emeritus && !isBlanked82(this, em) && !em.prepared) {
            em.prepared = true;
            this.log('Emeritus of Woe queda preparado.');
          }
        }
      }
      if (diedNow >= 3) {
        for (const side of [0, 1]) {
          for (const br of this.P(side).field) {
            if (F(C[br.id]).l82Recollector && !isBlanked82(this, br) && !br.prepared) {
              br.prepared = true;
              this.log('Bloodline Recollector queda preparado.');
            }
          }
        }
      }
    }

    return r;
  };

  /* ── 6. Crimen (Vadmir, New Blood) ── */
  P.crime = function (pl, targets) {
    const r = B.crime.apply(this, arguments);
    const hasCrimeTarget = (targets || []).some(uid => {
      if (uid === 'P' + (1 - pl)) return true;
      const f = typeof uid === 'number' ? this.find(uid) : null;
      if (f && f.pl !== pl) return true;
      return this.P(1 - pl).grave.some(x => x.uid === uid);
    });
    if (hasCrimeTarget) {
      for (const vd of this.P(pl).field) {
        if (F(C[vd.id]).l82Vadmir && !isBlanked82(this, vd) && vd.l82VadmirTurn !== this.s.turn) {
          vd.l82VadmirTurn = this.s.turn;
          this.q.push({ pl, src: vd, ops: [{ k: 'ctr', w: 'self', n: 1 }], name: C[vd.id].name });
        }
      }
    }
    return r;
  };

  /* ── 7. Persistir (Dusk Legion Sergeant) y limpieza ── */
  P.die = function (list) {
    const dying = (list || []).filter(c => this.current(c)).map(c => ({
      uid: c.uid,
      id: c.originalCardId || c.id,
      pl: c.pl,
      owner: c.owner == null ? c.pl : c.owner,
      persist: !c.token && c.l82PersistTurn === this.s.turn && (c.counters || 0) >= 0 && !c.c35Finality
    }));
    const r = B.die.apply(this, arguments);
    for (const d of dying) {
      if (!d.persist) continue;
      const gr = this.P(d.owner).grave;
      const gix = gr.findIndex(x => x.uid === d.uid);
      if (gix >= 0) {
        const ret = this.enter(d.owner, gr.splice(gix, 1)[0], { fromGrave: true });
        if (ret) {
          ret.counters = (ret.counters || 0) - 1;
          this.emit({ t: 'ctr', uid: ret.uid, n: -1 });
          if (this.sba) this.sba();
        }
      }
    }
    return r;
  };

  P.cleanup = function (i) {
    for (const p of this.s.players) {
      for (const c of p.field) {
        delete c.l82StensianLink;
        delete c.l82PersistTurn;
      }
    }
    return B.cleanup.apply(this, arguments);
  };

  /* ── 8. Disparadores al lanzar: Young Pyromancer, Balmor y Grapeshot (Tormenta) ── */
  P.afterCast = function (pl, a) {
    const r = B.afterCast.apply(this, arguments);
    if (!a || !a.card) return r;
    const d = C[a.card.id];
    if (d && (d.type === 'instant' || d.type === 'sorcery') && !a.b2copy && !a.l79Copy) {
      for (const yp of this.P(pl).field) {
        if (F(C[yp.id]).l82YoungPyro && !isBlanked82(this, yp)) {
          this.q.push({ pl, src: yp, ops: [{ k: 'token', id: 'b2t_elemental', n: 1 }], name: C[yp.id].name });
        }
      }
      for (const bm of this.P(pl).field) {
        if (F(C[bm.id]).l82Balmor && !isBlanked82(this, bm)) {
          this.q.push({
            pl,
            src: bm,
            ops: [{ k: 'pump', w: 'own', p: 1, t: 0, kw: ['trample'] }],
            name: C[bm.id].name
          });
        }
      }
    }
    if (d && F(d).l82StormGrapeshot && !a.b2copy && !a.l79Copy) {
      const copies = Math.max(0, spellCountBoth82(this) - 1);
      if (copies > 0) {
        this.q.unshift({
          pl,
          src: a.card,
          ops: [{ k: 'mech', a: 'l82GrapeshotCopies', count: copies, origTarget: (a.targets || [])[0] }],
          name: 'Grapeshot · Tormenta'
        });
      }
    }
    return r;
  };

  /* ── 9. Timothar bat_return vía this.sacrifice y respeta blanked ── */
  P.extraOp = function (o, ctx) {
    if (o && o.k === 'b1' && o.a === 'bat_return') {
      const src = ctx && ctx.src && this.current(ctx.src);
      if (src && isBlanked82(this, src)) return;
      const link = o.link;
      const owner = link && this.P(link.owner);
      const k = owner ? owner.exile.findIndex(c => c.uid === link.uid) : -1;
      if (src) this.sacrifice([src]);
      if (k >= 0) this.enter(ctx.pl, owner.exile.splice(k, 1)[0], { tapped: true });
      return;
    }
    return B.extraOp.apply(this, arguments);
  };

  /* ── 10. Operaciones OPS82 / P.op ── */
  function dealGrapeshotDmg82(g, pl, targetUid, src) {
    if (targetUid == null) return;
    if (typeof targetUid === 'string' && /^P[01]$/.test(targetUid)) {
      const tpl = +targetUid[1];
      if (tpl !== pl) g.crime(pl, [targetUid]);
      g.damageToPlayer(tpl, 1, pl, src);
      return;
    }
    const t = g.find(targetUid);
    if (!t) return;
    if (t.pl !== pl) g.crime(pl, [t.uid]);
    if (t.pl !== pl && g.offerWard && g.wardFor && g.wardFor(pl, t.uid)) {
      g.offerWard(pl, t.uid, {
        kind: 'queuedOps',
        paid: [{ pl, src, ops: [{ k: 'mech', a: 'l82GrapeshotApplyDmg', targetUid: t.uid }], name: 'Grapeshot' }],
        declined: []
      });
      return;
    }
    g.hurt(t, 1, false, pl, src);
  }

  const OPS82 = {
    l82NullpriestEtb(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = ctx.src && g.find(ctx.src.uid);
      if ((src && !src.kicked) || (src && isBlanked82(g, src))) return;
      const crs = p.grave.filter(x => C[x.id] && C[x.id].type === 'creature');
      if (!crs.length) return;
      if (pl !== 0 || g.P(0).ai || crs.length === 1) {
        const best = crs.slice().sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
        const ix = p.grave.findIndex(x => x.uid === best.uid);
        if (ix >= 0) g.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
        return;
      }
      g.ask(
        0,
        'Nullpriest of Oblivion',
        'Elige una carta de criatura de tu cementerio para devolver al campo.',
        { kind: 'l82_nullpriest_reanim', pl },
        crs.map(x => ({
          label: 'Devolver ' + C[x.id].name,
          id: x.id,
          value: x.uid,
          score: 10 + (parseCost ? (parseCost(C[x.id].cost || '').mv || 0) : 0)
        }))
      );
    },

    l82HauntingVoyage(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const foretold = !!((ctx.card && ctx.card.l82WasForetold) || (ctx.src && ctx.src.l82WasForetold));
      const graveCrs = p.grave.filter(x => C[x.id] && C[x.id].type === 'creature');
      if (!graveCrs.length) return;
      const counts = {};
      for (const cr of graveCrs) {
        for (const t of (C[cr.id].types || [])) counts[t] = (counts[t] || 0) + 1;
      }
      const types = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
      if (!types.length) types.push('Vampiro');

      const returnByType = (chosenType, pickedUids) => {
        const matching = p.grave.filter(x => C[x.id] && C[x.id].type === 'creature' && MR.hasSubtype(C[x.id], chosenType));
        const toReturn = pickedUids
          ? pickedUids
          : (foretold
            ? matching.map(x => x.uid)
            : matching.slice().sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0)).slice(0, 2).map(x => x.uid));
        for (const u of toReturn) {
          const ix = p.grave.findIndex(x => x.uid === u);
          if (ix >= 0) g.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
        }
      };

      if (pl !== 0 || g.P(0).ai) {
        returnByType(types[0], null);
        return;
      }

      g.ask(
        0,
        'Haunting Voyage',
        foretold
          ? 'Elige un tipo de criatura para devolver TODAS las criaturas de ese tipo de tu cementerio.'
          : 'Elige un tipo de criatura para devolver hasta dos criaturas de ese tipo de tu cementerio.',
        { kind: 'l82_haunting_type', pl, foretold },
        types.map(t => ({ label: t + ' (' + counts[t] + ' en cementerio)', value: t, score: counts[t] }))
      );
    },

    l82OliviasWrath(o, ctx) {
      const g = this, pl = ctx.pl;
      const x = g.creatures(pl).filter(c => g.hasType(c, 'Vampiro')).length;
      if (x <= 0) return;
      for (const side of [0, 1]) {
        for (const c of g.creatures(side).slice()) {
          if (!g.hasType(c, 'Vampiro')) {
            c.tp = (c.tp || 0) - x;
            c.tt = (c.tt || 0) - x;
            g.emit({ t: 'pump', uid: c.uid, p: -x, t2: -x });
          }
        }
      }
      if (g.sba) g.sba();
    },

    l82QueensBay(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked82(g, src)) return;
      const vamps = p.grave.filter(x => C[x.id] && C[x.id].type === 'creature' && (g.cardHasType ? g.cardHasType(pl, C[x.id], 'Vampiro') : MR.hasSubtype(C[x.id], 'Vampiro')));
      if (!vamps.length) return;
      const rev = uid => {
        const ix = p.grave.findIndex(x => x.uid === uid);
        if (ix < 0) return;
        const card = p.grave.splice(ix, 1)[0];
        const mv = parseCost ? (parseCost(C[card.id].cost || '').mv || 0) : 0;
        const ent = g.enter(pl, card, { fromGrave: true });
        if (ent) ent.c35Finality = true;
        if (mv > 0) g.lose(pl, mv);
      };
      if (pl !== 0 || g.P(0).ai) {
        const best = vamps.slice().sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
        rev(best.uid);
        return;
      }
      g.ask(
        0,
        "Queen's Bay Paladin",
        'Puedes devolver hasta un Vampiro de tu cementerio con contador de finalidad (pierdes vidas igual a su coste).',
        { kind: 'l82_queens_bay', pl },
        vamps.map(c => ({
          label: C[c.id].name + ' (-' + (parseCost ? (parseCost(C[c.id].cost || '').mv || 0) : 0) + ' vidas)',
          id: c.id,
          value: c.uid,
          score: 10
        })).concat([{ label: 'No devolver', value: null, score: 0 }])
      );
    },

    l82DuskSergeantPersist(o, ctx) {
      const g = this, pl = ctx.pl;
      for (const c of g.creatures(pl)) {
        if (!c.token && g.hasType(c, 'Vampiro')) c.l82PersistTurn = g.s.turn;
      }
      g.log('Dusk Legion Sergeant otorga persistir a tus Vampiros no ficha hasta fin de turno.');
    },

    l82StensianTarget(o, ctx) {
      const g = this, pl = ctx.pl;
      const src = g.find(o.srcUid);
      if (src && isBlanked82(g, src)) return;
      const cands = g.legal ? g.legal(pl, { tg: 'c' }, 0, []) : [];
      if (!cands.length) return;
      const applyStensian = uid => {
        const t = g.find(uid);
        if (!t) return;
        if (t.pl !== pl) g.crime(pl, [t.uid]);
        if (t.pl !== pl && g.offerWard && g.wardFor && g.wardFor(pl, t.uid)) {
          g.offerWard(pl, t.uid, {
            kind: 'queuedOps',
            paid: [{ pl, src, ops: [{ k: 'mech', a: 'l82StensianApply', targetUid: t.uid, srcUid: o.srcUid }], name: 'Stensian Sanguinist' }],
            declined: []
          });
          return;
        }
        if (!t.tkw.includes('deathtouch')) t.tkw.push('deathtouch');
        t.l82StensianLink = { turn: g.s.turn, srcUid: o.srcUid, pl };
      };
      if (pl !== 0 || g.P(0).ai) {
        const ownAtks = (g.s.attackers || []).map(u => g.find(u)).filter(c => c && cands.includes(c.uid));
        applyStensian(ownAtks.length ? ownAtks[0].uid : cands[0]);
        return;
      }
      g.ask(
        0,
        'Stensian Sanguinist',
        'Elige una criatura objetivo para darle toque mortal hasta fin de turno.',
        { kind: 'l82_stensian_target', pl, srcUid: o.srcUid },
        cands.map(u => {
          const c = g.find(u);
          return {
            label: C[c.id].name + (c.pl === pl ? ' (tuya)' : ' (rival)'),
            id: c.id,
            value: u,
            score: (c.pl === pl && (g.s.attackers || []).includes(u)) ? 15 : (c.pl === pl ? 5 : 1)
          };
        })
      );
    },

    l82StensianApply(o, ctx) {
      const g = this, t = g.find(o.targetUid);
      if (!t) return;
      if (!t.tkw.includes('deathtouch')) t.tkw.push('deathtouch');
      t.l82StensianLink = { turn: g.s.turn, srcUid: o.srcUid, pl: ctx.pl };
    },

    l82TargetPlayerDrawLose(o, ctx) {
      const g = this, pl = ctx.pl, n = o.n || 2;
      if (pl !== 0 || g.P(0).ai) {
        g.draw(pl, n);
        g.lose(pl, n);
        return;
      }
      g.ask(
        0,
        o.title || 'Jugador objetivo',
        'Elige el jugador objetivo (roba ' + n + ' carta(s) y pierde ' + n + ' vidas).',
        { kind: 'l82_target_player', pl, n },
        [
          { label: g.who(0) + ' (Tú)', value: 0, score: 10 },
          { label: g.who(1) + ' (Rival)', value: 1, score: 5 }
        ]
      );
    },

    l82SaltVampireEtb(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl;
      const oppP = g.P(opp);
      const nonLands = oppP.hand.filter(x => C[x.id] && C[x.id].type !== 'land');
      if (pl !== 0 || g.P(0).ai) {
        if (nonLands.length) {
          const pick = nonLands.slice().sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
          const ix = oppP.hand.findIndex(x => x.uid === pick.uid);
          if (ix >= 0) {
            const ex = oppP.hand.splice(ix, 1)[0];
            oppP.exile.push(ex);
            g.emit({ t: 'exile', pl: opp, uid: ex.uid, id: ex.id });
            g.draw(opp, 1);
          }
        }
        return;
      }
      if (!oppP.hand.length || !nonLands.length) {
        g.log('Salt Vampire mira la mano rival: no hay cartas que no sean tierra.');
        return;
      }
      g.ask(
        0,
        'Salt Vampire · mano del rival',
        'Puedes elegir una carta que no sea tierra de la mano rival para exiliarla (su controlador robará una carta).',
        { kind: 'l82_salt_vampire', pl, opp },
        nonLands.map(x => ({
          label: 'Exiliar ' + C[x.id].name,
          id: x.id,
          value: x.uid,
          score: 10 + (parseCost ? (parseCost(C[x.id].cost || '').mv || 0) : 0)
        })).concat([{ label: 'No exiliar ninguna', value: null, score: 0 }])
      );
    },

    l82GrapeshotHit(o, ctx) {
      dealGrapeshotDmg82(this, ctx.pl, (ctx.targets || [])[0], ctx.src);
    },

    l82GrapeshotApplyDmg(o, ctx) {
      const t = this.find(o.targetUid);
      if (t) this.hurt(t, 1, false, ctx.pl, ctx.src);
    },

    l82GrapeshotCopies(o, ctx) {
      const g = this, pl = ctx.pl, rem = o.count || 0;
      if (rem <= 0) return;
      if (pl !== 0 || g.P(0).ai) {
        for (let i = 0; i < rem; i++) {
          const tgt = (o.origTarget && legalAnyTargets82(g, pl).includes(o.origTarget)) ? o.origTarget : 'P' + (1 - pl);
          dealGrapeshotDmg82(g, pl, tgt, ctx.src);
        }
        return;
      }
      const cands = legalAnyTargets82(g, pl);
      if (!cands.length) return;
      const choices = [];
      if (o.origTarget != null && cands.includes(o.origTarget)) {
        choices.push({ label: 'Enviar las ' + rem + ' copia(s) al objetivo original', value: { all: true, target: o.origTarget }, score: 12 });
      }
      for (const u of cands) {
        if (typeof u === 'string') {
          choices.push({ label: 'Copia 1 -> ' + g.who(+u[1]), value: { all: false, target: u }, score: +u[1] === 1 - pl ? 10 : -5 });
        } else {
          const c = g.find(u);
          choices.push({ label: 'Copia 1 -> ' + C[c.id].name + (c.pl === pl ? ' (tuya)' : ' (rival)'), id: c.id, value: { all: false, target: u }, score: c.pl !== pl ? 8 : -2 });
        }
      }
      g.ask(
        0,
        'Grapeshot · Tormenta (' + rem + ' copia' + (rem === 1 ? '' : 's') + ')',
        'Elige objetivos para las copias de Tormenta.',
        { kind: 'l82_grapeshot_copy', pl, remaining: rem, origTarget: o.origTarget },
        choices
      );
    },

    l82ManaGeyser(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl;
      const tappedOppLands = g.lands(opp).filter(l => l.tapped).length;
      if (tappedOppLands > 0) {
        const pool = g.P(pl).manaPool || (g.P(pl).manaPool = {});
        pool.F = (pool.F || 0) + tappedOppLands;
      }
      g.log('Mana Geyser agrega ' + tappedOppLands + ' maná(s) rojo(s).');
    },

    l82HazeOfRage(o, ctx) {
      const g = this, pl = ctx.pl;
      const n = spellCountBoth82(g);
      for (const c of g.creatures(pl)) {
        g.op({ k: 'pump', w: 't', p: n, t: 0 }, { pl, src: ctx.src, targets: [c.uid] });
      }
      g.log('Haze of Rage (Tormenta ×' + n + '): tus criaturas obtienen +' + n + '/+0.');
    },

    l82ExpressiveIteration(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const top3 = p.lib.splice(0, Math.min(3, p.lib.length));
      if (!top3.length) return;
      if (pl !== 0 || g.P(0).ai) {
        p.hand.push(top3[0]);
        if (top3[1]) {
          top3[1].playPl = pl;
          top3[1].playUntil = g.s.turn;
          top3[1].owner = top3[1].owner == null ? pl : top3[1].owner;
          p.exile.push(top3[1]);
          g.emit({ t: 'exile', pl, uid: top3[1].uid, id: top3[1].id });
        }
        if (top3[2]) p.lib.push(top3[2]);
        return;
      }
      g.ask(
        0,
        'Expressive Iteration (1/2 · mano)',
        'Elige una carta para poner en tu mano.',
        { kind: 'l82_ei_hand', pl, cards: top3.map(c => Object.assign({}, c)) },
        top3.map(c => ({ label: 'A la mano: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 }))
      );
    }
  };

  Object.assign(AV, OPS82);

  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && OPS82[o.a]) {
      return OPS82[o.a].call(this, o, ctx);
    }
    return B.op.apply(this, arguments);
  };

  /* ── 11. P.chooseExtra: decisiones JSON-serializables l82_* ── */
  P.chooseExtra = function (idx, inner) {
    const q = this.s.pending;
    const a = q && q.action;
    if (!a || !String(a.kind || '').startsWith('l82_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices && q.choices[idx];
    if (!Number.isInteger(idx) || !ch || ch.disabled) return false;
    const pl = a.pl != null ? a.pl : q.pl;
    const p = this.P(pl);
    const v = ch.value;
    this.s.pending = null;

    if (a.kind === 'l82_exsanguinate_x') {
      const src = this.current({ uid: a.srcUid, instance: a.srcInst });
      const payCost = { g: ((a.baseCost && a.baseCost.g) || 0) + v, c: ((a.baseCost && a.baseCost.c) || []).slice() };
      if (src && this.pay(pl, payCost)) {
        src.prepared = false;
        this.launch(pl, { card: this.mk('mox41_prep_exsanguinate'), zone: 'copy', free: true, x: v, targets: [] });
      }
    } else if (a.kind === 'l82_buyback') {
      const nextA = Object.assign({}, a.a, { l82BuybackPaid: !!v });
      this.launch(pl, nextA);
      if (!this.s.pending && !inner) this.continueAfterChoice();
      return true;
    } else if (a.kind === 'l82_splice_arcane') {
      const nextA = Object.assign({}, a.a, { l82SpliceChecked: true });
      if (v != null) {
        const sp = p.hand.find(x => x.uid === v);
        if (sp) {
          this.emit({ t: 'reveal', pl, ids: [sp.id], reason: 'Splice onto Arcane' });
          nextA.l82SplicedCount = (nextA.l82SplicedCount || 0) + 1;
          nextA.l82SplicedMana = (nextA.l82SplicedMana || '') + 'FFF';
        }
      }
      this.launch(pl, nextA);
      if (!this.s.pending && !inner) this.continueAfterChoice();
      return true;
    } else if (a.kind === 'l82_nullpriest_reanim') {
      const ix = p.grave.findIndex(x => x.uid === v);
      if (ix >= 0) this.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
    } else if (a.kind === 'l82_haunting_type') {
      const matching = p.grave.filter(x => C[x.id] && C[x.id].type === 'creature' && MR.hasSubtype(C[x.id], v));
      if (a.foretold || matching.length <= 2) {
        for (const m of matching) {
          const ix = p.grave.findIndex(x => x.uid === m.uid);
          if (ix >= 0) this.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
        }
      } else {
        this.ask(
          0,
          'Haunting Voyage (1/2 · ' + v + ')',
          'Elige la primera criatura de tipo ' + v + ' que devolverás.',
          { kind: 'l82_haunting_pick', pl, type: v, picked: [] },
          matching.map(c => ({ label: 'Devolver ' + C[c.id].name, id: c.id, value: c.uid, score: 10 }))
            .concat([{ label: 'Finalizar', value: 'done', score: 0 }])
        );
        return true;
      }
    } else if (a.kind === 'l82_haunting_pick') {
      const picked = (a.picked || []).slice();
      if (v !== 'done' && v != null && !picked.includes(v)) {
        picked.push(v);
        const rem = p.grave.filter(x => !picked.includes(x.uid) && C[x.id] && C[x.id].type === 'creature' && MR.hasSubtype(C[x.id], a.type));
        if (picked.length < 2 && rem.length > 0) {
          this.ask(
            0,
            'Haunting Voyage (2/2 · ' + a.type + ')',
            'Puedes elegir una segunda criatura de tipo ' + a.type + '.',
            { kind: 'l82_haunting_pick', pl, type: a.type, picked },
            rem.map(c => ({ label: 'Devolver ' + C[c.id].name, id: c.id, value: c.uid, score: 10 }))
              .concat([{ label: 'Finalizar', value: 'done', score: 0 }])
          );
          return true;
        }
      }
      for (const u of picked.slice(0, 2)) {
        const ix = p.grave.findIndex(x => x.uid === u);
        if (ix >= 0) this.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
      }
    } else if (a.kind === 'l82_queens_bay') {
      if (v != null) {
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = p.grave.splice(ix, 1)[0];
          const mv = parseCost ? (parseCost(C[card.id].cost || '').mv || 0) : 0;
          const ent = this.enter(pl, card, { fromGrave: true });
          if (ent) ent.c35Finality = true;
          if (mv > 0) this.lose(pl, mv);
        }
      }
    } else if (a.kind === 'l82_stensian_target') {
      const t = this.find(v);
      if (t) {
        if (t.pl !== pl) this.crime(pl, [t.uid]);
        if (t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, t.uid)) {
          this.offerWard(pl, t.uid, {
            kind: 'queuedOps',
            paid: [{ pl, ops: [{ k: 'mech', a: 'l82StensianApply', targetUid: t.uid, srcUid: a.srcUid }], name: 'Stensian Sanguinist' }],
            declined: []
          });
        } else {
          if (!t.tkw.includes('deathtouch')) t.tkw.push('deathtouch');
          t.l82StensianLink = { turn: this.s.turn, srcUid: a.srcUid, pl };
        }
      }
    } else if (a.kind === 'l82_target_player') {
      this.draw(v, a.n || 2);
      this.lose(v, a.n || 2);
    } else if (a.kind === 'l82_salt_vampire') {
      if (v != null) {
        const oppP = this.P(a.opp);
        const ix = oppP.hand.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const ex = oppP.hand.splice(ix, 1)[0];
          oppP.exile.push(ex);
          this.emit({ t: 'exile', pl: a.opp, uid: ex.uid, id: ex.id });
          this.draw(a.opp, 1);
        }
      }
    } else if (a.kind === 'l82_grapeshot_copy') {
      if (v && v.all) {
        for (let i = 0; i < a.remaining; i++) {
          dealGrapeshotDmg82(this, pl, v.target, null);
        }
      } else if (v && v.target != null) {
        dealGrapeshotDmg82(this, pl, v.target, null);
        const rem = a.remaining - 1;
        if (rem > 0) {
          this.q.unshift({
            pl,
            src: null,
            ops: [{ k: 'mech', a: 'l82GrapeshotCopies', count: rem, origTarget: a.origTarget }],
            name: 'Grapeshot · Tormenta'
          });
        }
      }
    } else if (a.kind === 'l82_ei_hand') {
      const picked = (a.cards || []).find(c => c.uid === v);
      if (picked) p.hand.push(picked);
      const rest = (a.cards || []).filter(c => c.uid !== v);
      if (rest.length === 1) {
        rest[0].playPl = pl;
        rest[0].playUntil = this.s.turn;
        rest[0].owner = rest[0].owner == null ? pl : rest[0].owner;
        p.exile.push(rest[0]);
        this.emit({ t: 'exile', pl, uid: rest[0].uid, id: rest[0].id });
      } else if (rest.length > 1) {
        this.ask(
          0,
          'Expressive Iteration (2/2 · exilio)',
          'Elige cuál exiliar (podrás jugarla este turno; la otra irá al fondo de tu biblioteca).',
          { kind: 'l82_ei_exile', pl, cards: rest },
          rest.map(c => ({ label: 'Exiliar (jugable): ' + C[c.id].name, id: c.id, value: c.uid, score: 10 }))
        );
        return true;
      }
    } else if (a.kind === 'l82_ei_exile') {
      const exCard = (a.cards || []).find(c => c.uid === v);
      const botCard = (a.cards || []).find(c => c.uid !== v);
      if (exCard) {
        exCard.playPl = pl;
        exCard.playUntil = this.s.turn;
        exCard.owner = exCard.owner == null ? pl : exCard.owner;
        p.exile.push(exCard);
        this.emit({ t: 'exile', pl, uid: exCard.uid, id: exCard.id });
      }
      if (botCard) p.lib.push(botCard);
    }

    if (!this.s.pending && !inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
