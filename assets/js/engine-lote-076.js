/* Reglas de motor para el Lote v0.2.76 (siguientes 25 cartas de C8: Ghalta).
 * Mantiene estado 100 % serializable en JSON y compatibilidad con partidas guardadas. */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  const HOOKS = [
    'legal', 'targetChoices', 'cycle', 'chooseExtra', 'spellCost', 'costOf',
    'manaSources', 'pay', 'abilities', 'abilityOK', 'useAbility', 'abilityEffect',
    'enter', 'die', 'afterCast', 'clearMana', 'cleanup', 'kw',
    'declareAttackers', 'startTurn', 'emit', 'counterOptions', 'spellCannotBeCountered56'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const ORIG_TEAM_PROTECT = AV.c35TeamProtect;
  const ORIG_STAMPEDE = AV.c35Stampede;
  const ORIG_GHALTA_STAMPEDE = AV.c35GhaltaStampede;
  const ORIG_PUMP_PER_LAND = AV.mox41PumpPerLand;

  function totalPower(g, pl) {
    return g.creatures(pl).reduce((sum, x) => sum + Math.max(0, g.stats(x).p), 0);
  }

  function findCardInGrave(g, uid) {
    for (const pl of [0, 1]) {
      const gr = g.P(pl).grave || [];
      const found = gr.find(c => c && c.uid === uid);
      if (found) return { pl, card: found };
    }
    return null;
  }

  function isUncounterable76(spell) {
    if (!spell || !spell.card) return false;
    if (spell.l76Uncounterable) return true;
    const d = C[spell.card.id];
    return !!(d && F(d).static && F(d).static.uncounterable);
  }

  function hasLegalSpellTargets(g, pl, d) {
    if (!d) return false;
    const co = d.col || {};
    if (co.counter) return false;
    if (Array.isArray(co.modes) && co.modes.length) {
      return co.modes.some(m => !m.target || g.canCastFree(pl, { type: d.type, tg: m.target }));
    }
    const sp = g.specs(d);
    if (!sp.length || g.optionalTargets(d)) return true;
    const chain = (k, chosen) => k >= sp.length || g.legal(pl, d, k, chosen).some(t => chain(k + 1, chosen.concat([t])));
    return chain(0, []);
  }

  function cloneArrayKeepOwn(src, chosen) {
    return src.filter(u => !(chosen || []).includes(u));
  }

  /* ── 1 & 10. Objetivos legales: grave_card_any + respetar hexproof/shroud en no criaturas ── */
  P.legal = function (pl, d, slot, chosen) {
    const raw = this.specs && d ? this.specs(d)[slot] : null;
    const sp = typeof raw === 'string' ? { s: raw } : raw;
    if (sp && sp.s === 'grave_card_any') {
      const out = [];
      for (const side of [1 - pl, pl]) {
        for (const c of this.P(side).grave || []) {
          if (c && !(chosen || []).includes(c.uid)) out.push(c.uid);
        }
      }
      return out;
    }
    const list = B.legal.apply(this, arguments);
    if (!Array.isArray(list) || !list.length || (sp && sp.attachment)) return list;
    return list.filter(uid => {
      if (typeof uid !== 'number') return true;
      const c = this.find(uid);
      if (!c) return true;
      if (c.pl !== pl && (this.kw(c, 'hexproof') || (this.hexproof && this.hexproof(c)))) return false;
      if (this.kw(c, 'shroud')) return false;
      return true;
    });
  };

  P.targetChoices = function (pl, list, own) {
    const hasOppGrave = (list || []).some(uid => typeof uid === 'number' && !this.find(uid) && this.P(1 - pl).grave.some(c => c.uid === uid));
    if (!hasOppGrave && B.targetChoices) return B.targetChoices.apply(this, arguments);
    return (list || []).map(uid => {
      const onField = typeof uid === 'number' ? this.find(uid) : null;
      if (onField) {
        return {
          label: C[onField.id].name,
          id: onField.id,
          value: uid,
          score: onField.pl === pl
            ? (own ? 20 + this.stats(onField).p : -10)
            : (own ? -10 : 20 + (this.isCreature(onField) ? this.stats(onField).p : 3))
        };
      }
      if (typeof uid === 'string') {
        return {
          label: uid === 'P' + pl ? 'Tú' : 'Rival',
          value: uid,
          score: uid === 'P' + pl ? (own ? 10 : -10) : (own ? -10 : 20)
        };
      }
      const gr = findCardInGrave(this, uid);
      if (gr) {
        const mv = (MR.parseCost(C[gr.card.id].cost || '').mv || 0);
        const isOpp = gr.pl !== pl;
        return {
          label: C[gr.card.id].name + (isOpp ? ' (cementerio rival)' : ' (tu cementerio)'),
          id: gr.card.id,
          value: uid,
          score: (isOpp ? 15 : 2) + mv
        };
      }
      return { label: 'Objetivo', value: uid, score: 0 };
    });
  };

  /* ── 5. Glorious Decay: exiliar el objetivo elegido de cualquier cementerio y robar 1 ── */
  AV.l76GloriousExileDraw = function (o, ctx) {
    const g = this;
    const uid = (ctx.targets || [])[0];
    if (uid == null) return;
    const hit = findCardInGrave(g, uid);
    if (!hit) return;
    const grave = g.P(hit.pl).grave;
    const ix = grave.findIndex(x => x.uid === uid);
    if (ix < 0) return;
    const [card] = grave.splice(ix, 1);
    const owner = card.owner == null ? hit.pl : card.owner;
    card.owner = owner;
    g.P(owner).exile.push(card);
    g.emit({ t: 'exile', pl: owner, uid: card.uid, id: card.id });
    g.log('Glorious Decay exilia ' + C[card.id].name + ' del cementerio.');
    g.draw(ctx.pl, 1);
  };

  /* ── 8. Return of the Wildspeaker: dos modos (no tope de 5; excluye Humanos) ── */
  AV.l76WildspeakerDraw = function (o, ctx) {
    const g = this;
    const maxP = g.creatures(ctx.pl)
      .filter(c => !g.hasType(c, 'Humano'))
      .reduce((m, c) => Math.max(m, g.stats(c).p), 0);
    if (maxP > 0) g.draw(ctx.pl, maxP);
  };

  AV.l76WildspeakerPump = function (o, ctx) {
    const g = this;
    for (const c of g.creatures(ctx.pl)) {
      if (!g.hasType(c, 'Humano')) {
        g.op({ k: 'pump', w: 't', p: 3, t: 3 }, { pl: ctx.pl, src: ctx.src, targets: [c.uid] });
      }
    }
  };

  /* ── 10. Heroic Intervention: todos los permanentes que controlas ganan antimaleficio e indestructible ── */
  AV.c35TeamProtect = function (o, ctx) {
    const g = this;
    if (!g || !g.P) return ORIG_TEAM_PROTECT ? ORIG_TEAM_PROTECT.apply(this, arguments) : undefined;
    for (const c of g.P(ctx.pl).field) {
      c.tkw = c.tkw || [];
      if (!c.tkw.includes('indestructible')) c.tkw.push('indestructible');
      if (!c.tkw.includes('hexproof')) c.tkw.push('hexproof');
    }
  };

  /* ── 11. Rampaging Brontodon: respetar blanked ── */
  AV.mox41PumpPerLand = function (o, ctx) {
    const g = this;
    const s = ctx && ctx.src && g.find(ctx.src.uid);
    if (s && g.blanked && g.blanked(s)) return;
    if (ORIG_PUMP_PER_LAND) return ORIG_PUMP_PER_LAND.apply(this, arguments);
  };

  /* ── 12. Overwhelming Stampede: kw como array ['trample'] ── */
  AV.c35Stampede = function (o, ctx) {
    const g = this;
    if (!g || !g.creatures) return ORIG_STAMPEDE ? ORIG_STAMPEDE.apply(this, arguments) : undefined;
    const m = g.creatures(ctx.pl).reduce((a, c) => Math.max(a, g.stats(c).p), 0);
    for (const c of g.creatures(ctx.pl)) {
      g.op({ k: 'pump', w: 't', p: m, t: m, kw: ['trample'] }, { pl: ctx.pl, src: ctx.src, targets: [c.uid] });
    }
  };

  /* ── 6 & 24. Savage Land Dinosaur (landcycle en Rush) + Agonasaur Rex (ciclo + contador) ── */
  P.cycle = function (pl, uid) {
    const p = this.P(pl);
    const handCard = p && p.hand ? p.hand.find(x => x.uid === uid) : null;
    const d = handCard ? C[handCard.id] : null;
    const f = d ? F(d) : {};

    if (handCard && d && !d.typeCycle && d.col && d.col.landcycle && this.s.rush && Array.isArray(p.landLib)) {
      if (!this.canCycle(pl, uid)) return false;
      const ix = p.hand.findIndex(x => x.uid === uid);
      this.pay(pl, { g: 2, c: [], fromHand: false });
      const card = p.hand.splice(ix, 1)[0];
      p.grave.push(card);
      this.emit({ t: 'discard', pl, uid, id: card.id });
      const zone = this.basicSearchZone ? this.basicSearchZone(pl) : p.landLib;
      const seen = new Set();
      const cs = [];
      for (const lc of zone) {
        if (C[lc.id] && C[lc.id].basic && !seen.has(lc.id)) {
          seen.add(lc.id);
          cs.push({
            label: C[lc.id].name,
            id: lc.id,
            value: lc.uid,
            score: 5 + ((this.colorNeeds && this.colorNeeds(pl)[C[lc.id].el]) || 0)
          });
        }
      }
      cs.push({ label: 'No encontrar · barajar', value: null, score: -1 });
      this.ask(pl, 'Ciclo de tierra básica', 'Busca una básica, revélala y ponla en tu mano. Después se baraja.', { kind: 'col_cycle_search' }, cs);
      return true;
    }

    const ok = B.cycle.apply(this, arguments);
    if (ok && handCard && f.agonasaurCycle76) {
      this.q.push({
        pl,
        src: handCard,
        ops: [{ k: 'mech', a: 'l76AgonasaurCycle' }],
        name: C[handCard.id].name
      });
      this.flush();
    }
    return ok;
  };

  /* ── 7 & 9. Reducción de coste (Ghalta the Unstoppable y The Great Henge) ── */
  P.costOf = function (d, targets) {
    if (d && d.col && d.col.discount === 'max' && this._l76CostPl != null && this._l76CostPl !== this.s.active) {
      const prevActive = this.s.active;
      this.s.active = this._l76CostPl;
      try {
        return B.costOf.apply(this, arguments);
      } finally {
        this.s.active = prevActive;
      }
    }
    return B.costOf.apply(this, arguments);
  };

  P.spellCost = function (pl, d, a) {
    const prevPl = this._l76CostPl;
    this._l76CostPl = pl;
    let cost;
    try {
      cost = B.spellCost.apply(this, arguments);
    } finally {
      this._l76CostPl = prevPl;
    }
    if (d && F(d).greatHenge76 && !(a && a.free)) {
      const maxP = this.creatures(pl).reduce((m, c) => Math.max(m, this.stats(c).p), 0);
      if (maxP > 0) cost.g = Math.max(0, cost.g - maxP);
    }
    return cost;
  };

  /* ── 9 & 19. Maná de The Great Henge ({V}{V}) y Delighted Halfling ({C} o legendario incontrarrestable) ── */
  P.manaSources = function (pl, cost) {
    let list = B.manaSources.apply(this, arguments);
    if (!Array.isArray(list)) return list;
    const p = this.P(pl);
    if (!p) return list;
    list = list.slice();

    const hasAbilityHaste = p.field.some(s => F(C[s.id]).abilityHaste34 && !(this.blanked && this.blanked(s)));
    const isLegSpell = !!(cost && cost.isSpell && cost.spellId && C[cost.spellId] && C[cost.spellId].legendary);

    if (!this._l76SkipCustomPay) {
      for (const c of p.field) {
        if (c.tapped || (this.blanked && this.blanked(c))) continue;
        const pf = F(C[c.id]);
        if (pf.greatHenge76) {
          list.push({ uid: 'l76Henge:' + c.uid + ':0', colors: 'V', card: c });
          list.push({ uid: 'l76Henge:' + c.uid + ':1', colors: 'V', card: c });
        }
        if (pf.delightedHalfling76 && (!this.isCreature(c) || !c.sick || this.kw(c, 'haste') || hasAbilityHaste)) {
          if (isLegSpell) {
            list.push({ uid: 'l76HalflingLeg:' + c.uid, colors: 'SMNFV', card: c });
          } else {
            list.push({ uid: c.uid, colors: 'C', card: c });
          }
        }
      }
      if (isLegSpell && p.l76LegMana) {
        for (const [col, amt] of Object.entries(p.l76LegMana)) {
          for (let k = amt - 1; k >= 0; k--) {
            list.unshift({ uid: 'l76LegPool:' + col + ':' + k, colors: col });
          }
        }
      }
    }
    return list;
  };

  P.pay = function (pl, cost) {
    const p = this.P(pl);
    if (!this._l76SkipCustomPay && p && cost) {
      const plan = this.payment(pl, cost);
      if (plan === null) return false;
      const custom = [];
      plan.forEach((u, k) => {
        if (typeof u === 'string' && /^(l76Henge:|l76HalflingLeg:|l76LegPool:)/.test(u)) {
          custom.push({ u, k });
        }
      });
      if (custom.length) {
        const reduced = Object.assign({}, cost, { c: (cost.c || []).slice(), cast: cost.cast });
        const nc = (cost.c || []).length;
        for (const x of custom.slice().sort((a, b) => b.k - a.k)) {
          if (x.k < nc) reduced.c.splice(x.k, 1);
          else reduced.g = Math.max(0, reduced.g - 1);
        }
        this._l76SkipCustomPay = true;
        let ok = false;
        try {
          ok = this.pay(pl, reduced);
        } finally {
          this._l76SkipCustomPay = false;
        }
        if (!ok) return false;

        const hengeCounts = {};
        const halflingUids = new Set();
        let usedLegMana = false;
        for (const x of custom) {
          if (x.u.startsWith('l76Henge:')) {
            const uid = +x.u.split(':')[1];
            hengeCounts[uid] = (hengeCounts[uid] || 0) + 1;
          } else if (x.u.startsWith('l76HalflingLeg:')) {
            halflingUids.add(+x.u.split(':')[1]);
            usedLegMana = true;
          } else if (x.u.startsWith('l76LegPool:')) {
            const col = x.u.split(':')[1];
            if (p.l76LegMana && p.l76LegMana[col] > 0) {
              p.l76LegMana[col]--;
              if (p.l76LegMana[col] <= 0) delete p.l76LegMana[col];
            }
            usedLegMana = true;
          }
        }
        for (const [uidStr, used] of Object.entries(hengeCounts)) {
          const hc = this.find(+uidStr);
          if (hc && !hc.tapped) {
            hc.tapped = true;
            this.emit({ t: 'tap', uid: hc.uid });
            if (used < 2) this.poolMana(pl, 'V', 2 - used);
            this.gain(pl, 2);
          }
        }
        for (const uid of halflingUids) {
          const h = this.find(uid);
          if (h && !h.tapped) {
            h.tapped = true;
            this.emit({ t: 'tap', uid: h.uid });
          }
        }
        if (usedLegMana) {
          if (cost.cast) cost.cast.l76Uncounterable = true;
          this._l76PendingUncounterable = { pl, spellId: cost.spellId };
        }
        return true;
      }
      if (cost.isSpell) delete this._l76PendingUncounterable;
    }
    return B.pay.apply(this, arguments);
  };

  P.afterCast = function (pl, a) {
    if (this._l76PendingUncounterable && a && a.card &&
        this._l76PendingUncounterable.pl === pl &&
        this._l76PendingUncounterable.spellId === a.card.id) {
      a.l76Uncounterable = true;
      delete this._l76PendingUncounterable;
    }
    return B.afterCast.apply(this, arguments);
  };

  P.counterOptions = function (pl, top) {
    if (isUncounterable76(top)) return [];
    return B.counterOptions ? B.counterOptions.apply(this, arguments) : [];
  };

  const B_cantCounter56 = B.spellCannotBeCountered56;
  P.spellCannotBeCountered56 = function (spell) {
    if (isUncounterable76(spell)) return true;
    return B_cantCounter56 ? B_cantCounter56.apply(this, arguments) : false;
  };

  /* ── 9, 13 & 19. Habilidades activadas de The Great Henge, Mosswort Bridge y Delighted Halfling ── */
  P.abilities = function (c) {
    const out = (B.abilities ? B.abilities.apply(this, arguments) : []).slice();
    if (!c || (this.blanked && this.blanked(c))) return out;
    const f = F(C[c.id]);
    if (f.greatHenge76) {
      out.push({
        label: '{T}: Agrega {V}{V} y ganas 2 vidas',
        kind: 'l76HengeMana',
        tap: true,
        cost: { g: 0, c: [] },
        isMana: true
      });
    }
    if (f.mosswort76 && c.l76Hideaway) {
      out.push({
        label: '{V}, {T}: Jugar carta escondida gratis (fuerza total 10+)',
        kind: 'l76MosswortPlay',
        tap: true,
        cost: { g: 0, c: ['V'] }
      });
    }
    if (f.delightedHalfling76) {
      out.push(
        {
          label: '{T}: Agrega {C}',
          kind: 'l76HalflingC',
          tap: true,
          cost: { g: 0, c: [] },
          isMana: true
        },
        {
          label: '{T}: Agrega 1 maná de cualquier color (hechizo legendario incontrarrestable)',
          kind: 'l76HalflingLegFloat',
          tap: true,
          cost: { g: 0, c: [] },
          isMana: true
        }
      );
    }
    return out;
  };

  P.abilityOK = function (c, a, k) {
    if (a && c && a.kind === 'l76MosswortPlay') {
      if (c.tapped || (this.blanked && this.blanked(c)) || !this.canInstant(c.pl)) return false;
      if (!c.l76Hideaway) return false;
      const exOwner = c.l76Hideaway.owner == null ? c.pl : c.l76Hideaway.owner;
      if (!this.P(exOwner).exile.some(x => x.uid === c.l76Hideaway.uid)) return false;
      if (totalPower(this, c.pl) < 10) return false;
      const wasTapped = c.tapped;
      c.tapped = true;
      let ok = false;
      try {
        ok = this.payment(c.pl, { g: 0, c: ['V'], fromHand: false }) !== null;
      } finally {
        c.tapped = wasTapped;
      }
      return ok;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, source, k, target) {
    const c = this.current(source);
    const a = c && this.abilities(c)[k];
    if (c && a && a.kind === 'l76MosswortPlay') {
      if (!this.abilityOK(c, a, k)) return false;
      c.tapped = true;
      let paid = false;
      try {
        paid = this.pay(pl, { g: 0, c: ['V'], fromHand: false });
      } catch (e) {
        c.tapped = false;
        throw e;
      }
      if (!paid) {
        c.tapped = false;
        return false;
      }
      this.emit({ t: 'tap', uid: c.uid });
      this.abilityEffect(a, { pl, src: c, targets: [], x: 0 });
      this.flush();
      return true;
    }
    return B.useAbility.apply(this, arguments);
  };

  P.abilityEffect = function (a, ctx) {
    if (!a) return B.abilityEffect.apply(this, arguments);
    const pl = ctx.pl;
    if (a.kind === 'l76HengeMana') {
      this.poolMana(pl, 'V', 2);
      this.gain(pl, 2);
      return;
    }
    if (a.kind === 'l76HalflingC') {
      this.poolMana(pl, 'C', 1);
      return;
    }
    if (a.kind === 'l76HalflingLegFloat') {
      const need = (this.colorNeeds && this.colorNeeds(pl)) || {};
      this.ask(
        pl,
        'Delighted Halfling · Maná legendario',
        'Elige el color del maná para hechizos legendarios incontrarrestables.',
        { kind: 'l76_halfling_color' },
        [...'SMNFV'].map(e => ({ label: MR.ELEMENTS[e].name, value: e, score: 10 + (need[e] || 0) }))
      );
      return;
    }
    if (a.kind === 'l76MosswortPlay') {
      const bridge = this.current(ctx.src);
      if (!bridge || !bridge.l76Hideaway || totalPower(this, pl) < 10) return;
      const ref = bridge.l76Hideaway;
      const exOwner = ref.owner == null ? pl : ref.owner;
      const card = this.P(exOwner).exile.find(x => x.uid === ref.uid);
      if (!card || !C[card.id]) return;
      const cd = C[card.id];
      const bridgeRef = { uid: bridge.uid, instance: bridge.instance };
      if (cd.type === 'land') {
        const canPlayLand = this.s.active === pl && !this.P(pl).landPlayed;
        this.ask(
          pl,
          'Mosswort Bridge · Carta escondida',
          'Puedes jugar ' + cd.name + ' sin pagar coste.',
          { kind: 'l76_mosswort_play', bridgeRef, cardUid: card.uid, exOwner },
          [
            { label: 'Jugar ' + cd.name, id: cd.id, value: true, disabled: !canPlayLand, score: 12 },
            { label: 'No jugar ahora', value: false, score: 0 }
          ]
        );
      } else {
        const canCast = hasLegalSpellTargets(this, pl, cd);
        this.ask(
          pl,
          'Mosswort Bridge · Carta escondida',
          'Puedes lanzar ' + cd.name + ' sin pagar su coste de maná.',
          { kind: 'l76_mosswort_play', bridgeRef, cardUid: card.uid, exOwner },
          [
            { label: 'Lanzar ' + cd.name + ' gratis', id: cd.id, value: true, disabled: !canCast, score: 20 },
            { label: 'No lanzar ahora', value: false, score: 0 }
          ]
        );
      }
      return;
    }
    return B.abilityEffect.apply(this, arguments);
  };

  /* ── 13. Mosswort Bridge Hideaway 4 al entrar ── */
  AV.l76MosswortHideaway = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const p = g.P(pl);
    const bridge = g.current(o.bridgeRef || ctx.src);
    if (!bridge || (g.blanked && g.blanked(bridge))) return;
    const cards = p.lib.splice(0, 4);
    if (!cards.length) return;
    const finishHideaway = chosenUid => {
      const ix = cards.findIndex(x => x.uid === chosenUid);
      const picked = ix >= 0 ? cards.splice(ix, 1)[0] : cards.shift();
      picked.faceDown = true;
      picked.l76HideawayOf = { uid: bridge.uid, instance: bridge.instance };
      picked.owner = picked.owner == null ? pl : picked.owner;
      p.exile.push(picked);
      bridge.l76Hideaway = { uid: picked.uid, id: picked.id, owner: picked.owner };
      g.emit({ t: 'exile', pl: picked.owner, uid: picked.uid, id: picked.id, faceDown: true });
      if (cards.length) {
        g.shuffle(cards);
        p.lib.push(...cards);
      }
      g.log('Mosswort Bridge exilia una carta boca abajo (Escondite 4).');
    };
    if (cards.length === 1 || pl !== 0 || p.ai) {
      const scored = cards.slice().sort((a, b) => {
        const da = C[a.id], db = C[b.id];
        const sa = da.type === 'land' ? -1 : (MR.parseCost(da.cost || '').mv || 0) + 1;
        const sb = db.type === 'land' ? -1 : (MR.parseCost(db.cost || '').mv || 0) + 1;
        return sb - sa;
      });
      finishHideaway(scored[0].uid);
      return;
    }
    g.ask(
      0,
      'Mosswort Bridge · Escondite 4',
      'Elige 1 carta para exiliar boca abajo; el resto irá al fondo en orden aleatorio.',
      { kind: 'l76_mosswort_pick', bridgeRef: { uid: bridge.uid, instance: bridge.instance }, cards },
      cards.map(x => ({
        label: C[x.id].name,
        id: x.id,
        value: x.uid,
        score: C[x.id].type === 'land' ? 1 : 5 + (MR.parseCost(C[x.id].cost || '').mv || 0)
      }))
    );
  };

  /* ── 20. Ghalta, Stampede Tyrant: poner cualquier cantidad de criaturas de la mano a la vez ── */
  function putGhaltaBatch(g, pl, uids) {
    const p = g.P(pl);
    const chosenSet = new Set(uids || []);
    const entering = [];
    for (let i = 0; i < p.hand.length;) {
      const card = p.hand[i];
      if (chosenSet.has(card.uid) && C[card.id] && C[card.id].type === 'creature') {
        entering.push(p.hand.splice(i, 1)[0]);
      } else {
        i++;
      }
    }
    if (!entering.length) return;
    const made = entering.map(cr => g.enter(pl, cr, {}));
    if (made.length > 1 && g.completeBatch) g.completeBatch(made);
    g.log('Ghalta, Stampede Tyrant pone ' + made.length + ' criatura(s) de la mano en el campo.');
  }

  function askGhaltaPick(g, pl, selected) {
    const p = g.P(pl);
    const handCreatures = p.hand.filter(c => C[c.id] && C[c.id].type === 'creature');
    if (!handCreatures.length) {
      if (selected.length) putGhaltaBatch(g, pl, selected);
      return;
    }
    const selSet = new Set(selected);
    const remaining = handCreatures.filter(c => !selSet.has(c.uid));
    if (!remaining.length) {
      putGhaltaBatch(g, pl, selected);
      return;
    }
    const choices = [
      { label: 'Poner todas las criaturas de tu mano (' + handCreatures.length + ')', value: 'ALL', score: 100 }
    ];
    for (const c of remaining) {
      choices.push({
        label: 'Añadir ' + C[c.id].name,
        id: c.id,
        value: c.uid,
        score: 10 + (MR.parseCost(C[c.id].cost || '').mv || 0)
      });
    }
    if (selected.length > 0) {
      choices.push({ label: 'Confirmar y poner elegidas (' + selected.length + ')', value: 'DONE', score: 80 });
    }
    choices.push({ label: 'No poner ninguna más', value: 'NONE', score: -5 });
    g.ask(
      pl,
      'Ghalta, Stampede Tyrant',
      'Elige qué cartas de criatura de tu mano quieres poner en el campo de batalla.',
      { kind: 'l76_ghalta_pick', selected: selected.slice() },
      choices
    );
  }

  AV.c35GhaltaStampede = function (o, ctx) {
    const g = this;
    if (!g || !g.P) return ORIG_GHALTA_STAMPEDE ? ORIG_GHALTA_STAMPEDE.apply(this, arguments) : undefined;
    const src = ctx && ctx.src && g.find(ctx.src.uid);
    if (src && g.blanked && g.blanked(src)) return;
    const pl = ctx.pl;
    const p = g.P(pl);
    const creatures = p.hand.filter(c => C[c.id] && C[c.id].type === 'creature');
    if (!creatures.length) return;
    if (pl !== 0 || p.ai) {
      putGhaltaBatch(g, pl, creatures.map(c => c.uid));
      return;
    }
    askGhaltaPick(g, pl, []);
  };

  /* ── 24. Agonasaur Rex: al ciclar, hasta 1 criatura o Vehículo objetivo ── */
  function agonasaurTargets(g, pl) {
    const out = [];
    for (const side of [pl, 1 - pl]) {
      for (const x of g.P(side).field) {
        const d = C[x.id];
        const isVeh = g.hasType(x, 'Vehículo') || MR.hasSubtype(d, 'Vehículo') || MR.hasSubtype(d, 'Vehicle');
        if (!g.isCreature(x) && !isVeh) continue;
        if (side !== pl && (g.kw(x, 'hexproof') || (g.hexproof && g.hexproof(x)))) continue;
        if (g.kw(x, 'shroud')) continue;
        out.push(x);
      }
    }
    return out;
  }

  AV.l76AgonasaurApply = function (o, ctx) {
    const g = this;
    const t = g.find(o.targetUid != null ? o.targetUid : (ctx.targets || [])[0]);
    if (!t) return;
    g.addCounters(t, 2);
    t.tkw = t.tkw || [];
    if (!t.tkw.includes('trample')) t.tkw.push('trample');
    if (!t.tkw.includes('indestructible')) t.tkw.push('indestructible');
    g.log(C[t.id].name + ' recibe dos contadores +1/+1 y gana arrollar e indestructible hasta fin de turno.');
  };

  AV.l76AgonasaurCycle = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const list = agonasaurTargets(g, pl);
    if (!list.length) return;
    const choices = list.map(x => ({
      label: C[x.id].name + (x.pl === pl ? ' (tuyo)' : ' (rival)'),
      id: x.id,
      value: x.uid,
      score: x.pl === pl ? 20 + (g.isCreature(x) ? g.stats(x).p : 5) : -10
    }));
    choices.push({ label: 'No elegir objetivo', value: null, score: 0 });
    g.ask(
      pl,
      'Agonasaur Rex · Ciclo',
      'Pon dos contadores +1/+1 sobre hasta una criatura o Vehículo objetivo. Gana arrollar e indestructible hasta fin de turno.',
      { kind: 'l76_agonasaur_target' },
      choices
    );
  };

  /* ── 21. Pugnacious Hammerskull stun counter trigger ── */
  AV.l76HammerskullStun = function (o, ctx) {
    const g = this;
    const self = g.current(o.ref);
    if (!self || (g.blanked && g.blanked(self))) return;
    const hasOtherDino = g.creatures(ctx.pl).some(x => x.uid !== self.uid && g.hasType(x, 'Dinosaurio'));
    if (hasOtherDino) return;
    self.stun = (self.stun || 0) + 1;
    g.emit({ t: 'ctr', uid: self.uid, n: 0, kind: 'stun', amount: 1 });
    g.log(C[self.id].name + ' recibe un contador de aturdimiento.');
  };

  /* ── Manejo unificado de elecciones JSON del lote 076 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (q && q.type === 'choice' && q.action && q.action.kind === 'col_cycle_search' && this.s.rush && Array.isArray(this.P(q.pl).landLib)) {
      if (!Number.isInteger(index) || !q.choices[index] || q.choices[index].disabled) return false;
      const v = q.choices[index].value;
      const pl = q.pl;
      const p = this.P(pl);
      this.s.pending = null;
      const kLib = p.lib.findIndex(c => c.uid === v);
      const z = kLib >= 0 ? p.lib : p.landLib;
      const k = kLib >= 0 ? kLib : z.findIndex(c => c.uid === v);
      if (k >= 0) {
        const card = z.splice(k, 1)[0];
        p.hand.push(card);
        this.emit({ t: 'reveal', pl, ids: [card.id] });
        this.emit({ t: 'draw', pl, uid: card.uid, id: card.id });
      }
      this.shuffle(z);
      this.runStack();
      if (!inner) this.continueAfterChoice();
      return true;
    }

    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l76_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return false;
    const a = q.action;
    const v = choice.value;
    const pl = q.pl;
    const p = this.P(pl);
    this.s.pending = null;

    if (a.kind === 'l76_halfling_color') {
      p.l76LegMana = p.l76LegMana || {};
      p.l76LegMana[v] = (p.l76LegMana[v] || 0) + 1;
      this.emit({ t: 'mana', pl, color: v, n: 1 });
    } else if (a.kind === 'l76_mosswort_pick') {
      const bridge = this.current(a.bridgeRef);
      const cards = a.cards || [];
      const ix = cards.findIndex(x => x.uid === v);
      const picked = ix >= 0 ? cards.splice(ix, 1)[0] : cards.shift();
      if (picked) {
        picked.faceDown = true;
        picked.owner = picked.owner == null ? pl : picked.owner;
        if (bridge) {
          picked.l76HideawayOf = { uid: bridge.uid, instance: bridge.instance };
          bridge.l76Hideaway = { uid: picked.uid, id: picked.id, owner: picked.owner };
        }
        p.exile.push(picked);
        this.emit({ t: 'exile', pl: picked.owner, uid: picked.uid, id: picked.id, faceDown: true });
      }
      if (cards.length) {
        this.shuffle(cards);
        p.lib.push(...cards);
      }
    } else if (a.kind === 'l76_mosswort_play') {
      if (v) {
        const bridge = this.current(a.bridgeRef);
        const ex = this.P(a.exOwner != null ? a.exOwner : pl).exile;
        const ix = ex.findIndex(x => x.uid === a.cardUid);
        const card = ix >= 0 ? ex[ix] : null;
        if (card && totalPower(this, pl) >= 10) {
          const cd = C[card.id];
          if (cd && cd.type === 'land') {
            if (this.s.active === pl && !p.landPlayed) {
              ex.splice(ix, 1);
              delete card.faceDown;
              delete card.l76HideawayOf;
              if (bridge) delete bridge.l76Hideaway;
              p.landPlayed = true;
              this.emit({ t: 'cast', pl, uid: card.uid, id: card.id, land: true });
              this.enter(pl, card, {});
            }
          } else if (cd && hasLegalSpellTargets(this, pl, cd)) {
            const wasFaceDown = card.faceDown;
            const wasHide = card.l76HideawayOf;
            const oldBridgeHide = bridge && bridge.l76Hideaway;
            delete card.faceDown;
            delete card.l76HideawayOf;
            if (bridge) delete bridge.l76Hideaway;
            const launched = this.launch(pl, { card, zone: 'exile', targets: [], free: true, via: 'Mosswort Bridge' });
            if (!launched) {
              card.faceDown = wasFaceDown;
              if (wasHide) card.l76HideawayOf = wasHide;
              if (bridge && oldBridgeHide) bridge.l76Hideaway = oldBridgeHide;
            }
          }
        }
      }
    } else if (a.kind === 'l76_ghalta_pick') {
      if (v === 'ALL') {
        const allUids = p.hand.filter(c => C[c.id] && C[c.id].type === 'creature').map(c => c.uid);
        putGhaltaBatch(this, pl, allUids);
      } else if (v === 'DONE') {
        putGhaltaBatch(this, pl, a.selected || []);
      } else if (v === 'NONE') {
        if ((a.selected || []).length) putGhaltaBatch(this, pl, a.selected);
      } else if (typeof v === 'number') {
        const nextSel = (a.selected || []).concat([v]);
        askGhaltaPick(this, pl, nextSel);
      }
    } else if (a.kind === 'l76_agonasaur_target') {
      if (v != null) {
        const t = this.find(v);
        if (t) {
          if (t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
            this.offerWard(pl, v, {
              kind: 'queuedOps',
              paid: [{ k: 'mech', a: 'l76AgonasaurApply', targetUid: v }],
              declined: []
            });
          } else {
            AV.l76AgonasaurApply.call(this, { targetUid: v }, { pl, targets: [v] });
          }
        }
      }
    }

    this.runStack();
    if (!inner) this.continueAfterChoice();
    return true;
  };

  /* ── 9, 13, 18 & 23. Disparadores ETB (The Great Henge, Mosswort Bridge, Surrak, Vaultborn Tyrant) ── */
  P.enter = function (pl, card, opt) {
    const beforeField = (this.P(pl) && this.P(pl).field || []).slice();
    const c = B.enter.apply(this, arguments);
    if (!c) return c;
    const d = C[c.id];
    const pfSelf = F(d);

    if (pfSelf.mosswort76 && !(this.blanked && this.blanked(c))) {
      this.q.push({
        pl,
        src: c,
        ops: [{ k: 'mech', a: 'l76MosswortHideaway', bridgeRef: { uid: c.uid, instance: c.instance } }],
        name: d.name + ' (Escondite 4)'
      });
    }

    if (this.isCreature(c)) {
      if (!c.token) {
        for (const s of beforeField) {
          if (s.uid === c.uid || (this.blanked && this.blanked(s))) continue;
          const sf = F(C[s.id]);
          if (sf.surrak76) {
            this.addCounters(c, 1);
            c.tkw = c.tkw || [];
            if (!c.tkw.includes('haste')) c.tkw.push('haste');
          }
          if (sf.greatHenge76) {
            this.addCounters(c, 1);
            this.draw(pl, 1);
          }
        }
      }

      if (this.stats(c).p >= 4) {
        for (const s of this.P(pl).field) {
          if (this.blanked && this.blanked(s)) continue;
          if (F(C[s.id]).vaultborn76) {
            this.gain(pl, 3);
            this.draw(pl, 1);
          }
        }
      }
    }
    return c;
  };

  /* ── 23. Vaultborn Tyrant al morir: si no es ficha y no estaba blanked, crea ficha copia artefacto ── */
  P.die = function (list) {
    const dyingVaults = (list || [])
      .filter(c => c && this.current(c) && !c.token && !(this.blanked && this.blanked(c)) && F(C[c.id]).vaultborn76)
      .map(c => ({ pl: c.pl, id: c.id, uid: c.uid, instance: c.instance }));
    const r = B.die.apply(this, arguments);
    for (const dv of dyingVaults) {
      if (!this.current(dv)) {
        this.createTokens(dv.pl, dv.id, 1, { cpMods: { cardTypes: ['artifact'], copiable: true } });
      }
    }
    return r;
  };

  /* ── 18. Surrak and Goreclaw otorga arrollar a otras criaturas tuyas ── */
  P.kw = function (c, k) {
    if (k === 'trample' && c && this.isCreature(c) && !(this.blanked && this.blanked(c))) {
      for (const s of this.P(c.pl).field) {
        if (s.uid !== c.uid && F(C[s.id]).surrak76 && !(this.blanked && this.blanked(s))) return true;
      }
    }
    return B.kw.apply(this, arguments);
  };

  /* ── 21. Pugnacious Hammerskull + corrección de múltiples contadores stun (CR 122.1d) ── */
  P.declareAttackers = function (pl, uids) {
    const r = B.declareAttackers.apply(this, arguments);
    if (r && Array.isArray(uids) && uids.length) {
      let queued = false;
      for (const uid of uids) {
        const c = this.find(uid);
        if (!c || !F(C[c.id]).hammerskull76 || (this.blanked && this.blanked(c))) continue;
        const hasOtherDino = this.creatures(pl).some(x => x.uid !== c.uid && this.hasType(x, 'Dinosaurio'));
        if (!hasOtherDino) {
          this.q.push({
            pl,
            src: c,
            ops: [{ k: 'mech', a: 'l76HammerskullStun', ref: { uid: c.uid, instance: c.instance } }],
            name: C[c.id].name
          });
          queued = true;
        }
      }
      if (queued) this.flush();
    }
    return r;
  };

  P.startTurn = function (pl) {
    const p = this.P(pl);
    this._l76PreStun = p ? {
      pl,
      items: p.field
        .filter(c => (c.stun || 0) > 0)
        .map(c => ({
          uid: c.uid,
          stun: c.stun,
          tapped: !!c.tapped,
          noUntap: !!(this.noUntap ? this.noUntap(c) : C[c.id].noUntap)
        }))
    } : null;
    try {
      return B.startTurn.apply(this, arguments);
    } finally {
      delete this._l76PreStun;
    }
  };

  P.emit = function (e) {
    if (e && e.t === 'turn' && this._l76PreStun && e.pl === this._l76PreStun.pl) {
      const snap = this._l76PreStun;
      delete this._l76PreStun;
      for (const item of snap.items) {
        const c = this.find(item.uid);
        if (!c) continue;
        // CR 122.1d: si fuera a enderezarse, se remueve 1 contador de aturdimiento en vez de enderezarlo
        c.stun = (item.tapped && !item.noUntap) ? Math.max(0, item.stun - 1) : item.stun;
      }
    }
    return B.emit.apply(this, arguments);
  };

  P.clearMana = function () {
    for (const p of (this.s && this.s.players) || []) delete p.l76LegMana;
    return B.clearMana ? B.clearMana.apply(this, arguments) : undefined;
  };

  P.cleanup = function (i) {
    for (const p of (this.s && this.s.players) || []) delete p.l76LegMana;
    return B.cleanup.apply(this, arguments);
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
