/* Reglas de motor para el Lote v0.2.65 (cierre C4 50/50 + 5 primeras cartas de C5) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};

  const HOOKS = [
    'useAbility', 'b2Run', 'chooseExtra', 'abilityEffect', 'cleanup',
    'hurt', 'cpMake', 'cpTokenReplacement', 'manaSources', 'cpManaDefs',
    'payment', 'pay'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const OLD_PROLIF = AV.cpProliferate;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});
  const clone = x => JSON.parse(JSON.stringify(x));

  function ref65(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function mmArtifactCandidates(g, pl, cost) {
    const nonHand = cost && cost.isSpell && (
      (cost.cast && cost.cast.zone && cost.cast.zone !== 'hand') ||
      cost.fromHand === false
    );
    if (!nonHand) return [];
    if (!g.fxSources(pl).some(s => F(s.d).nonHandArtifactMana24)) return [];
    const needBlue = (cost.c || []).filter(e => e === 'M' || (Array.isArray(e) && e.includes('M'))).length;
    if (!needBlue) return [];
    const out = [];
    for (const c of g.P(pl).field) {
      if (c.tapped || g.blanked(c) || !g.permanentType(c, 'artifact')) continue;
      if (g.isCreature(c) && c.sick && !g.kw(c, 'haste')) continue;
      const m = F(C[c.id]).deviceMana;
      const hasBlueB1 = m && (m.colors || '').includes('M');
      if (hasBlueB1) continue;
      out.push(c.uid);
    }
    return out;
  }

  /* ── 7. Surge Conductor (c24_097) ──
   * Prolifera también shield propios, stun rivales y contadores poison. */
  AV.cpProliferate = function (o, c, pl) {
    if (OLD_PROLIF) OLD_PROLIF.apply(this, arguments);
    const addOwn = 2 ** this.seasons(pl, 'doubleCounters');
    for (const x of this.P(pl).field) {
      if (x.shield > 0) {
        x.shield += addOwn;
        this.emit({ t: 'ctr', uid: x.uid, n: 0, kind: 'shield', amount: addOwn });
      }
    }
    const opp = 1 - pl;
    const addOpp = 2 ** this.seasons(opp, 'doubleCounters');
    for (const x of this.P(opp).field) {
      if (x.stun > 0) {
        x.stun += addOpp;
        this.emit({ t: 'ctr', uid: x.uid, n: 0, kind: 'stun', amount: addOpp });
      }
    }
    if (this.P(opp).poison > 0) {
      this.P(opp).poison += 1;
      this.emit({ t: 'poison', pl: opp, n: 1 });
    }
  };

  /* ── 12. Draconic Visitor (c24_083) ──
   * Reemplaza también fichas copia convertidas en artefacto (p. ej. Saheeli copiando una criatura no artefacto). */
  P.cpMake = function (pl, id, n, mods, copy) {
    const prev = this._l65MakeMods;
    this._l65MakeMods = mods || null;
    try {
      return B.cpMake.apply(this, arguments);
    } finally {
      this._l65MakeMods = prev;
    }
  };

  P.cpTokenReplacement = function (pl, id, n, opt) {
    const r = B.cpTokenReplacement.apply(this, arguments);
    if (!r.replaced) {
      const mods = r.mods || this._l65MakeMods;
      const addsArtifact = mods && Array.isArray(mods.cardTypes) && mods.cardTypes.includes('artifact');
      if (addsArtifact && this.fxSources(pl).some(s => F(s.d).dragonTokens24)) {
        return { id: MR.CP024_TOKENS.dragon, n, copy: false, replaced: true };
      }
    }
    return r;
  };

  /* ── 17. Mm'menon, the Right Hand (c24_090) ──
   * Permite que Worn Powerstone, Sol Ring y artefactos de maná no azul aporten {U} al lanzar desde fuera de la mano. */
  P.manaSources = function (pl, cost) {
    const raw = B.manaSources.apply(this, arguments);
    if (this._l65MmBlueUids && this._l65MmBlueUids.size) {
      const filtered = raw.filter(s => !(s && s.card && this._l65MmBlueUids.has(s.card.uid)));
      for (const uid of this._l65MmBlueUids) {
        const c = this.find(uid);
        if (c && !c.tapped && !this.blanked(c) && !(this.isCreature(c) && c.sick && !this.kw(c, 'haste'))) {
          filtered.push({ uid: 'cpMana:' + uid + ':0', colors: 'M', card: c });
        }
      }
      return filtered;
    }
    return raw;
  };

  P.cpManaDefs = function (pl, cost, existing) {
    const out = B.cpManaDefs.apply(this, arguments);
    if (this._l65MmBlueUids && this._l65MmBlueUids.size) {
      for (const uid of this._l65MmBlueUids) {
        const c = this.find(uid);
        if (!c || c.tapped || this.blanked(c)) continue;
        if (this.isCreature(c) && c.sick && !this.kw(c, 'haste')) continue;
        const ix = out.findIndex(x => x && x.c && x.c.uid === uid);
        const def = { c, m: { colors: 'M', for: 'nonhand' }, colors: 'M', n: 1 };
        if (ix >= 0) out[ix] = def;
        else out.push(def);
      }
    }
    return out;
  };

  P.payment = function (pl, cost) {
    if (this._l65MmBlueUids) return B.payment.apply(this, arguments);
    const direct = B.payment.apply(this, arguments);
    if (direct !== null) {
      this._l65MmLastPlan = null;
      return direct;
    }
    const cands = mmArtifactCandidates(this, pl, cost);
    if (!cands.length) return null;
    const needBlue = (cost.c || []).filter(e => e === 'M' || (Array.isArray(e) && e.includes('M'))).length;
    const maxK = Math.min(cands.length, Math.max(1, needBlue), 4);

    let foundPlan = null;
    let foundUids = null;
    const search = (start, k, picks) => {
      if (picks.length === k) {
        this._l65MmBlueUids = new Set(picks);
        try {
          const p = B.payment.call(this, pl, cost);
          if (p !== null) {
            foundPlan = p;
            foundUids = picks.slice();
            return true;
          }
        } finally {
          this._l65MmBlueUids = null;
        }
        return false;
      }
      for (let i = start; i <= cands.length - (k - picks.length); i++) {
        picks.push(cands[i]);
        if (search(i + 1, k, picks)) {
          picks.pop();
          return true;
        }
        picks.pop();
      }
      return false;
    };

    for (let k = 1; k <= maxK; k++) {
      if (search(0, k, [])) break;
    }
    this._l65MmLastPlan = foundUids;
    return foundPlan;
  };

  P.pay = function (pl, cost) {
    if (this._l65MmBlueUids) return B.pay.apply(this, arguments);
    const plan = this.payment(pl, cost);
    if (plan === null) return false;
    if (this._l65MmLastPlan && this._l65MmLastPlan.length) {
      const uids = new Set(this._l65MmLastPlan);
      this._l65MmLastPlan = null;
      this._l65MmBlueUids = uids;
      try {
        return B.pay.apply(this, arguments);
      } finally {
        this._l65MmBlueUids = null;
      }
    }
    return B.pay.apply(this, arguments);
  };

  /* ── 18. Mm'menon, Uthros Exile (c24_091) ── */
  AV.l65MmExileTarget = function (o, ctx, pl, s) {
    const list = this.legal(pl, { tg: 'c' }, 0, []);
    if (!list.length) return;
    this.ask(
      pl,
      "Mm'menon, Uthros Exile · objetivo",
      'Elige una criatura objetivo (+1/+1).',
      { kind: 'l65_mm_target', pl, srcRef: ref65(s) },
      this.targetChoices(pl, list, false)
    );
  };

  /* ── 2 y 3. Iron Spider (c24_087) y Pia, Determined Rebuilder (c24_092) ── */
  P.useAbility = function (pl, ref, k, target) {
    const c = this.current(ref);
    const as = c ? this.abilities(c) : [];
    const a = as[k];

    /* Iron Spider: quitar 2 contadores +1/+1 de artefactos propios como coste antes de preguntar a Cámara */
    if (c && a && a.costRemoveArtCounters65 > 0 && !this._l65SpiderCostPaid) {
      if (!this.abilityOK(c, a, k)) return false;
      const arts = this.P(pl).field.filter(x => this.permanentType(x, 'artifact') && (x.counters || 0) > 0);
      if (arts.reduce((n, x) => n + x.counters, 0) < a.costRemoveArtCounters65) return false;
      this.ask(
        pl,
        C[c.id].name + ' · coste',
        'Elige artefacto del que quitar un contador +1/+1 (1/' + a.costRemoveArtCounters65 + ').',
        { kind: 'l65_spider_cost', pl, ref: ref65(c), k, left: a.costRemoveArtCounters65, total: a.costRemoveArtCounters65, picks: [] },
        arts.map(x => ({ label: 'Quitar +1/+1 de ' + C[x.id].name + ' (' + x.counters + ')', id: x.id, value: x.uid, score: 1 }))
      );
      return true;
    }

    /* Pia, Determined Rebuilder: respetar Rebatir al hacer objetivo a criatura rival con {5}{R} */
    if (c && c.id === 'c24_092' && a && a.target && target != null) {
      const t = this.find(target);
      if (t && t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, target)) {
        if (!this.abilityOK(c, a, k)) return false;
        const legalTargets = this.abilityTargets(c, a);
        if (!legalTargets.includes(target)) return false;
        if (!this.pay(pl, this.abilityCost(c, a))) return false;
        (c.b2abilityUses || (c.b2abilityUses = {}))[a.b2k] = ((c.b2abilityUses || {})[a.b2k] || 0) + 1;
        this.log(this.who(pl) + ' activa ' + C[c.id].name + '.');
        this.crime(pl, [target]);
        if (this.offerWard(pl, target, {
          kind: 'ability',
          a: { kind: 'l65AfterWard', sub: 'piaPump', srcRef: ref65(c), targetRef: ref65(t), b2k: a.b2k, uses: c.b2abilityUses[a.b2k] },
          ctx: { pl, src: ref65(c), targets: [target] }
        })) return true;
      }
    }

    return B.useAbility.apply(this, arguments);
  };

  P.b2Run = function (pl, c, ops, targets, x, extra) {
    if (this._l65SpiderRemovePicks && this._l65SpiderRemovePicks.length) {
      const picks = this._l65SpiderRemovePicks;
      this._l65SpiderRemovePicks = null;
      for (const uid of picks) {
        const art = this.find(uid);
        if (!art || !(art.counters > 0)) return;
        this.addCounters(art, -1);
      }
    }
    return B.b2Run.apply(this, arguments);
  };

  /* ── 19. The Mechanist, Aerial Artisan (b1_tla_64) ──
   * Limpia también el tipo 'Constructo' añadido temporalmente hasta el final del turno. */
  P.abilityEffect = function (a, ctx) {
    if (a && a.kind === 'l65AfterWard') {
      const t = a.targetRef && (this.current(a.targetRef) || this.find(a.targetRef.uid));
      const sCur = a.srcRef && (this.current(a.srcRef) || this.find(a.srcRef.uid) || a.srcRef);
      if (t) {
        if (a.sub === 'mmCounter') {
          this.addCounters(t, 1);
        } else if (a.sub === 'piaPump') {
          this.b2Run(ctx.pl, sCur, [{ k: 'pump', w: 't', p: { artifacts: true }, t: 0 }], [t.uid], 0, {
            abilityIndex: a.b2k,
            uses: a.uses || 1,
            cpActivated24: true
          });
          this.flush();
        }
      }
      return;
    }

    if (a && a.kind === 'b1' && a.a === 'mechanist') {
      const t = this.find((ctx.targets || [])[0]);
      const hadConstruct = !!(t && (t.extraTypes || []).includes('Constructo'));
      const res = B.abilityEffect.apply(this, arguments);
      if (t) {
        t.extraTypes = [...new Set(t.extraTypes || [])];
        if (!hadConstruct) {
          t.l65TempTypes = [...new Set((t.l65TempTypes || []).concat('Constructo'))];
        }
      }
      return res;
    }

    return B.abilityEffect.apply(this, arguments);
  };

  P.cleanup = function (i) {
    for (const p of this.s.players) {
      for (const c of p.field) {
        if (c.l65TempTypes && c.l65TempTypes.length) {
          c.extraTypes = (c.extraTypes || []).filter(t => !c.l65TempTypes.includes(t));
          delete c.l65TempTypes;
        }
      }
    }
    return B.cleanup.apply(this, arguments);
  };

  /* ── 22. Bellowing Aegisaur (c5_004) ──
   * No encola Enfurecer propio cuando ha perdido sus habilidades (blanked). */
  P.hurt = function (c, n, dt, pl, source) {
    const qBefore = this.q.length;
    const wasBlanked = !!(c && this.blanked(c));
    const dealt = B.hurt.apply(this, arguments);
    if (wasBlanked && c && (F(C[c.id]).enrage26 || []).length) {
      const ownJson = JSON.stringify(F(C[c.id]).enrage26);
      for (let idx = this.q.length - 1; idx >= qBefore; idx--) {
        const trig = this.q[idx];
        if (trig && trig.src && trig.src.uid === c.uid && JSON.stringify(trig.ops) === ownJson) {
          this.q.splice(idx, 1);
        }
      }
    }
    return dealt;
  };

  /* ── Elecciones pendientes L65 y corrección de sacrificio múltiple no-criatura (Sai) ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action) return B.chooseExtra.apply(this, arguments);
    const kind = String(q.action.kind || '');

    /* Sai, Master Thopterist: b2_ability_sac con filtro distinto de 'creature' (p. ej. artifact) */
    if (kind === 'b2_ability_sac') {
      const a = q.action;
      const c = this.current(a.ref);
      const ab = c && this.abilities(c)[a.k];
      if (ab && ab.sac && ab.sac.f && ab.sac.f !== 'creature') {
        const ch = q.choices[index];
        if (!ch || ch.disabled) return false;
        const v = ch.value;
        const pl = q.pl;
        this.s.pending = null;
        a.picks.push(v);
        if (a.picks.length < a.n) {
          const list = this.P(pl).field.filter(x =>
            (!ab.sac.other || x.uid !== c.uid) &&
            !a.picks.includes(x.uid) &&
            (this.b2SacOK(ab.sac.f, x, pl) || (ab.sac.f === 'artifact_creature' && this.permanentType(x, 'artifact')))
          );
          if (list.length) {
            this.ask(
              pl,
              'Coste',
              a.picks.length + '/' + a.n,
              a,
              list.map(x => ({
                label: 'Sacrificar ' + C[x.id].name,
                id: x.id,
                value: x.uid,
                score: (x.token ? 20 : 0) - (MR.AI ? MR.AI.val(this, x) : 1)
              }))
            );
            return true;
          }
        }
        this._b2SacPaid = a.picks;
        const ok = this.useAbility(pl, a.ref, a.k, a.target);
        if (!inner && !this.s.pending) this.continueAfterChoice();
        return ok;
      }
      return B.chooseExtra.apply(this, arguments);
    }

    if (!kind.startsWith('l65_')) return B.chooseExtra.apply(this, arguments);

    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    if (kind === 'l65_spider_cost') {
      a.picks.push(v);
      a.left--;
      if (a.left > 0) {
        const cur = this.current(a.ref);
        const usedMap = {};
        for (const u of a.picks) usedMap[u] = (usedMap[u] || 0) + 1;
        const arts = this.P(pl).field.filter(x =>
          this.permanentType(x, 'artifact') && ((x.counters || 0) - (usedMap[x.uid] || 0)) > 0
        );
        if (arts.length) {
          this.ask(
            pl,
            (cur ? C[cur.id].name : 'Iron Spider') + ' · coste',
            'Elige artefacto del que quitar un contador +1/+1 (' + (a.total - a.left + 1) + '/' + a.total + ').',
            a,
            arts.map(x => ({
              label: 'Quitar +1/+1 de ' + C[x.id].name + ' (' + ((x.counters || 0) - (usedMap[x.uid] || 0)) + ')',
              id: x.id,
              value: x.uid,
              score: 1
            }))
          );
          return true;
        }
      }
      this._l65SpiderCostPaid = true;
      this._l65SpiderRemovePicks = a.picks.slice();
      try {
        const ok = this.useAbility(pl, a.ref, a.k);
        if (!inner && !this.s.pending) this.continueAfterChoice();
        return ok;
      } finally {
        this._l65SpiderCostPaid = false;
        this._l65SpiderRemovePicks = null;
      }
    }

    if (kind === 'l65_mm_target' && v != null) {
      this.crime(pl, [v]);
      const t = this.find(v);
      if (t) {
        if (t.pl !== pl && this.offerWard) {
          if (this.offerWard(pl, t.uid, {
            kind: 'ability',
            a: { kind: 'l65AfterWard', sub: 'mmCounter', srcRef: a.srcRef || null, targetRef: ref65(t) },
            ctx: { pl, src: a.srcRef || null, targets: [t.uid] }
          })) return true;
        }
        this.addCounters(t, 1);
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    this.flush();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
