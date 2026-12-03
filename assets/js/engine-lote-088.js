/* Reglas y resoluciones individuales v0.2.88 (cierre C20 Loki · 100 % del organigrama). */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C, AV_OPS: AV, parseCost } = MR;
  if (!Duel || !C || !AV) return;
  const P = Duel.prototype;
  const F = d => (MR.fxData ? MR.fxData(d) : ((d && d.mech) || {}));

  const HOOKS = [
    'enter', 'sacrifice', 'bounce', 'exilePermanent', 'exileFromPlay',
    'abilities', 'abilityTargets', 'abilityOK', 'useAbility',
    'afterCast', 'cleanup', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));
  const isCrit = (g, c) => !!(c && C[c.id] && c.pl != null && g.isCreature(c));
  const hasTypeSafe = (g, c, sub) => !!(c && C[c.id] && c.pl != null && (g.hasType ? g.hasType(c, sub) : MR.hasSubtype(C[c.id], sub)));
  const isVillain = (g, c) => hasTypeSafe(g, c, 'Villano');
  const isIS = d => !!(d && (d.type === 'instant' || d.type === 'sorcery'));

  function cleanupLinkedTokens88(g, leavingList) {
    if (!leavingList || !leavingList.length || g._l88LinkedGuard) return;
    const uids = leavingList.map(x => x && x.uid).filter(u => u != null);
    if (!uids.length) return;
    g._l88LinkedGuard = true;
    try {
      const linked = g.s.players.flatMap(p => p.field).filter(c => c.avLinkedTo != null && uids.includes(c.avLinkedTo));
      for (const tok of linked) {
        if (g.current(tok) && g.exileFromPlay) g.exileFromPlay(tok);
      }
    } finally {
      g._l88LinkedGuard = false;
    }
  }

  /* ── 1. Crossbones (1/turno al entrar otro Villano) ── */
  P.enter = function (pl, card, opt) {
    const c = B.enter ? B.enter.apply(this, arguments) : null;
    if (!c) return c;
    if (isVillain(this, c)) {
      for (const cb of this.P(pl).field) {
        if (cb.uid !== c.uid && F(C[cb.id]).l88Crossbones && !isBlanked(this, cb) && cb.l88CbTurn !== this.s.turn) {
          cb.l88CbTurn = this.s.turn;
          this.q.push({
            pl,
            src: cb,
            oncePerTurn: true,
            ops: [{ k: 'ctr', n: 1, w: 'self' }, { k: 'mech', a: 'l88CrossbonesPing' }],
            name: C[cb.id].name
          });
        }
      }
    }
    return c;
  };

  /* ── 2. Kingpin, Wilson Fisk (sacrificarse a sí mismo o a otra criatura, 1/turno) ── */
  P.sacrifice = function (list) {
    const targets = (list || []).map(c => this.current(c)).filter(Boolean);
    const critSacs = targets.filter(c => this.isCreature(c)).map(c => ({ uid: c.uid, pl: c.pl }));
    const liveKingpins = {};
    for (const side of [0, 1]) {
      liveKingpins[side] = this.P(side).field
        .filter(kp => F(C[kp.id]).l88Kingpin && !isBlanked(this, kp) && kp.l88KingpinTurn !== this.s.turn)
        .slice();
    }
    const r = B.sacrifice ? B.sacrifice.apply(this, arguments) : undefined;
    if (critSacs.length) {
      for (const side of [0, 1]) {
        if (!critSacs.some(x => x.pl === side)) continue;
        for (const kp of liveKingpins[side]) {
          if (kp.l88KingpinTurn === this.s.turn) continue;
          kp.l88KingpinTurn = this.s.turn;
          this.q.push({
            pl: side,
            src: { uid: kp.uid, instance: kp.instance, id: kp.id, pl: side },
            oncePerTurn: true,
            ops: [{ k: 'mech', a: 'treasure', n: 2 }],
            name: C[kp.id].name
          });
        }
      }
    }
    return r;
  };

  /* ── 3. Salidas del campo: Desenterrar (CR 702.84a) y fichas vinculadas (Mysterio c1_066) ── */
  P.bounce = function (list) {
    const argList = Array.isArray(list) ? list : (list ? [list] : []);
    const live = argList.map(c => this.current(c)).filter(Boolean);
    const toExile = live.filter(c => c.avExileOnLeave);
    const normal = live.filter(c => !c.avExileOnLeave);
    for (const c of toExile) {
      if (this.current(c) && this.exileFromPlay) this.exileFromPlay(c);
    }
    let r;
    if (Array.isArray(list)) {
      r = normal.length && B.bounce ? B.bounce.call(this, normal) : undefined;
    } else if (normal.length) {
      r = B.bounce ? B.bounce.call(this, normal[0]) : undefined;
    }
    cleanupLinkedTokens88(this, live);
    return r;
  };

  for (const exHook of ['exilePermanent', 'exileFromPlay']) {
    P[exHook] = function (list) {
      const argList = Array.isArray(list) ? list : (list ? [list] : []);
      const live = argList.map(c => this.current(c)).filter(Boolean);
      const r = B[exHook] ? B[exHook].apply(this, arguments) : undefined;
      cleanupLinkedTokens88(this, live);
      return r;
    };
  }

  /* ── 4. Habilidades activadas: Kingpin's Enforcers (sacrificable a sí mismo) y Villainous Hideout ── */
  P.abilities = function (c) {
    const list = (B.abilities ? B.abilities.apply(this, arguments) : []).slice();
    if (c && C[c.id] && F(C[c.id]).l88KingpinEnforcers) {
      list.push({
        kind: 'l88_enforcers_draw',
        cost: { g: 2, c: ['N'] },
        label: '{2}{N}, sacrificar artefacto o criatura: roba una carta'
      });
    }
    return list;
  };

  P.abilityTargets = function (c, a) {
    if (c && a && a.l88TargetVillainOwn) {
      return this.creatures(c.pl).filter(x => isVillain(this, x)).map(x => x.uid);
    }
    return B.abilityTargets ? B.abilityTargets.apply(this, arguments) : [];
  };

  P.abilityOK = function (c, a, k) {
    if (c && a && a.kind === 'l88_enforcers_draw') {
      if (isBlanked(this, c) || !this.canInstant(c.pl)) return false;
      const p = this.P(c.pl);
      const hasSac = p.field.some(x => this.isCreature(x) || this.permanentType(x, 'artifact'));
      return hasSac && this.payment(c.pl, this.abilityCost(c, a)) !== null;
    }
    return B.abilityOK ? B.abilityOK.apply(this, arguments) : false;
  };

  P.useAbility = function (pl, ref, k, target) {
    const c = typeof ref === 'number' ? this.find(ref) : this.current(ref);
    const a = c && this.abilities(c)[k];
    if (c && a && a.kind === 'l88_enforcers_draw') {
      if (!this.abilityOK(c, a, k)) return false;
      const p = this.P(pl);
      const cands = p.field.filter(x => this.isCreature(x) || this.permanentType(x, 'artifact'));
      if (!cands.length) return false;
      if (cands.length === 1 || pl !== 0 || p.ai) {
        const cost = this.abilityCost(c, a);
        if (!this.pay(pl, cost)) return false;
        const pick = cands[0];
        (this.sacrifice ? this.sacrifice([pick]) : this.die([pick]));
        this.draw(pl, 1);
        this.flush();
        return true;
      }
      this.ask(pl, "Kingpin's Enforcers", 'Elige un artefacto o criatura que sacrificar (puede ser esta criatura).', {
        kind: 'l88_enforcers_sac',
        cost: this.abilityCost(c, a)
      }, cands.map(x => ({ label: `Sacrificar ${C[x.id].name}`, id: x.id, value: x.uid, score: x.token ? 10 : 1 })));
      return true;
    }
    return B.useAbility ? B.useAbility.apply(this, arguments) : false;
  };

  /* ── 5. Helmut Zemo: poner +1/+1 solo tras lanzarse el hechizo ── */
  P.afterCast = function (pl, a) {
    const srcRef = a && a.card && a.card._l88HelmutCounterSrc;
    if (srcRef) delete a.card._l88HelmutCounterSrc;
    const r = B.afterCast ? B.afterCast.apply(this, arguments) : undefined;
    if (srcRef) {
      const hz = this.current(srcRef);
      if (hz) this.addCounters(hz, 1);
    }
    return r;
  };

  /* ── 6. Limpieza de tipos temporales añadidos por Loki's Scepter en criaturas propias ── */
  P.cleanup = function (i) {
    for (const p of this.s.players) {
      for (const c of p.field) {
        if (c.l88RemoveVillainEot) {
          delete c.l88RemoveVillainEot;
          c.extraTypes = (c.extraTypes || []).filter(t => t !== 'Villano');
        }
      }
    }
    return B.cleanup ? B.cleanup.apply(this, arguments) : undefined;
  };

  /* ── 7. Operaciones AV_OPS del lote 088 ── */
  Object.assign(AV, {
    l88CrossbonesPing(o, ctx) {
      this.damageToPlayer(1 - ctx.pl, 2, ctx.pl, ctx.src);
    },

    l88MinionMissile(o, ctx) {
      const g = this, pl = ctx.pl;
      const tid = ctx.targets && ctx.targets[0];
      const t = tid != null ? g.find(tid) : null;
      if (!t) return;
      const ctrl = t.pl;
      if (g.destroyPermanents) g.destroyPermanents([t]);
      else if (!g.kw(t, 'indestructible')) g.die([t]);
      g.damageToPlayer(ctrl, 2, pl, ctx.src);
    },

    l88KindredDominance(o, ctx) {
      const g = this, pl = ctx.pl;
      const counts = {};
      for (const cr of g.creatures(pl)) {
        const subs = g.creatureTypes ? g.creatureTypes(cr) : (C[cr.id].types || []);
        for (const sb of subs) counts[sb] = (counts[sb] || 0) + 1;
      }
      const entries = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const runWipe = chosenType => {
        const victims = g.creatures(0).concat(g.creatures(1)).filter(c => !chosenType || !hasTypeSafe(g, c, chosenType));
        if (victims.length) {
          if (g.destroyPermanents) g.destroyPermanents(victims);
          else g.die(victims.filter(v => !g.kw(v, 'indestructible')));
        }
        g.log(`Kindred Dominance (${chosenType || 'ningún tipo'}): destruye todas las demás criaturas.`);
      };
      if (!entries.length) { runWipe(null); return; }
      if (entries.length === 1 || pl !== 0 || g.P(0).ai) { runWipe(entries[0][0]); return; }
      g.ask(pl, 'Kindred Dominance', 'Elige un tipo de criatura (se destruirán todas las criaturas que no sean de ese tipo).', {
        kind: 'l88_kindred_dom'
      }, entries.map(([sb, cnt]) => ({ label: `${sb} (${cnt} tuyas)`, value: sb, score: cnt })));
    },

    l88TaskmasterCopy(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked(g, src)) return;
      const cands = [];
      for (const side of [0, 1]) {
        for (const cr of g.creatures(side)) {
          if (cr.uid === src.uid) continue;
          if (cr.pl !== pl && g.kw(cr, 'hexproof')) continue;
          const copyId = cr.originalCardId || cr.id;
          cands.push({ id: copyId, label: `${C[copyId].name} (en el campo)`, mv: parseCost(C[copyId].cost || '').mv || 0 });
        }
      }
      for (const side of [0, 1]) {
        for (const gc of g.P(side).grave) {
          if (!C[gc.id] || C[gc.id].type !== 'creature') continue;
          cands.push({ id: gc.id, label: `${C[gc.id].name} (cementerio${side === pl ? '' : ' rival'})`, mv: parseCost(C[gc.id].cost || '').mv || 0 });
        }
      }
      if (!cands.length) return;
      if (pl !== 0 || p.ai) {
        const best = cands.slice().sort((a, b) => b.mv - a.mv)[0];
        src.avBorrow = { id: best.id, until: g.s.turn + 2 };
        g.log(`Taskmaster copia a ${C[best.id].name} hasta tu próximo turno.`);
        return;
      }
      g.ask(pl, 'Taskmaster, Mercenary Mimic', 'Hasta tu próximo turno, puede copiar hasta una criatura del campo o carta de criatura en un cementerio.', {
        kind: 'l88_taskmaster_pick', src: { uid: src.uid, instance: src.instance }
      }, cands.map(x => ({ label: x.label, id: x.id, value: x.id, score: 2 + x.mv }))
        .concat([{ label: 'No copiar', value: null, score: 0 }]));
    },

    l88ScepterSteal(o, ctx) {
      const g = this, pl = ctx.pl;
      const t = ctx.targets && ctx.targets[0] != null ? g.find(ctx.targets[0]) : null;
      if (!t) return;
      if (t.pl !== pl) {
        const from = t.pl;
        g.P(from).field = g.P(from).field.filter(x => x !== t);
        g.leaveCombat(t.uid);
        t.pl = pl;
        g.P(pl).field.push(t);
        const hadVillain = MR.hasSubtype(C[t.id], 'Villano') || (t.extraTypes || []).includes('Villano');
        if (!hadVillain) t.extraTypes = [...new Set((t.extraTypes || []).concat('Villano'))];
        (g.s.avStealBack || (g.s.avStealBack = [])).push({ uid: t.uid, pl: from, type: hadVillain ? null : 'Villano' });
        g.emit({ t: 'control', pl, uid: t.uid, id: t.id });
      } else {
        const hadVillain = MR.hasSubtype(C[t.id], 'Villano') || (t.extraTypes || []).includes('Villano');
        if (!hadVillain) {
          t.extraTypes = [...new Set((t.extraTypes || []).concat('Villano'))];
          t.l88RemoveVillainEot = true;
        }
      }
      if (t.tapped) { t.tapped = false; g.emit({ t: 'untap', uid: t.uid }); }
      t.sick = false;
      if (!t.tkw.includes('haste')) t.tkw.push('haste');
    },

    l88HelmutZemo(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const me = ctx.src && g.find(ctx.src.uid);
      if (!me) return;
      const maxMv = Math.max(0, g.stats(me).p);
      const cands = p.grave.filter(card => {
        const d = C[card.id];
        if (!isIS(d)) return false;
        if ((parseCost(d.cost || '').mv || 0) > maxMv) return false;
        if (g.payment(pl, g.spellCost(pl, d, { zone: 'grave', targets: [] })) === null) return false;
        if (g.specs(d).length && !g.optionalTargets(d) && !g.legal(pl, d, 0, []).length) return false;
        return true;
      });
      if (!cands.length) return;
      g.ask(pl, 'Helmut Zemo, Mastermind', `Puedes lanzar del cementerio un instantáneo o conjuro (MV <= ${maxMv}) y poner +1/+1 sobre Helmut Zemo.`, {
        kind: 'l88_helmut_cast', src: { uid: me.uid, instance: me.instance }
      }, cands.map(c => ({ label: `Lanzar ${C[c.id].name}`, id: c.id, value: c.uid, score: 5 + (parseCost(C[c.id].cost || '').mv || 0) }))
        .concat([{ label: 'No lanzar', value: null, score: 0 }]));
    },

    l88KillmongerHit(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl;
      const arts = g.P(opp).field.filter(c => g.permanentType(c, 'artifact'));
      if (!arts.length) {
        g.makeTokens(pl, 'treasure', 1);
        return;
      }
      if (arts.length === 1 || opp !== 0 || g.P(opp).ai) {
        const victim = arts.slice().sort((a, b) => (parseCost(C[a.id].cost || '').mv || 0) - (parseCost(C[b.id].cost || '').mv || 0))[0];
        (g.sacrifice ? g.sacrifice([victim]) : g.die([victim]));
        g.makeTokens(pl, 'treasure', 1);
        return;
      }
      g.ask(opp, 'Killmonger, Ruthless Usurper', 'Elige un artefacto tuyo que sacrificar.', {
        kind: 'l88_killmonger_sac', atkPl: pl
      }, arts.map(x => ({ label: `Sacrificar ${C[x.id].name}`, id: x.id, value: x.uid, score: 1 })));
    }
  });

  /* ── 8. Elecciones interactivas (JSON serializables) ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind || '').startsWith('l88_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices && q.choices[index];
    if (!Number.isInteger(index) || !ch || ch.disabled) return false;
    const a = q.action, v = ch.value, pl = q.pl, p = this.P(pl);
    this.s.pending = null;

    switch (a.kind) {
      case 'l88_enforcers_sac': {
        const pick = this.find(v);
        if (pick && this.pay(pl, a.cost)) {
          (this.sacrifice ? this.sacrifice([pick]) : this.die([pick]));
          this.draw(pl, 1);
        }
        break;
      }
      case 'l88_kindred_dom': {
        const victims = this.creatures(0).concat(this.creatures(1)).filter(c => !v || !hasTypeSafe(this, c, v));
        if (victims.length) {
          if (this.destroyPermanents) this.destroyPermanents(victims);
          else this.die(victims.filter(x => !this.kw(x, 'indestructible')));
        }
        break;
      }
      case 'l88_taskmaster_pick': {
        const src = a.src && this.current(a.src);
        if (src && v) {
          src.avBorrow = { id: v, until: this.s.turn + 2 };
          this.log(`Taskmaster copia a ${C[v].name} hasta tu próximo turno.`);
        }
        break;
      }
      case 'l88_helmut_cast': {
        if (v != null) {
          const card = p.grave.find(x => x.uid === v);
          if (card) {
            card.avExileAfter = true;
            card._l88HelmutCounterSrc = a.src;
            this.launch(pl, { card, zone: 'grave', targets: [] });
          }
        }
        break;
      }
      case 'l88_killmonger_sac': {
        const victim = this.find(v);
        if (victim) (this.sacrifice ? this.sacrifice([victim]) : this.die([victim]));
        this.makeTokens(a.atkPl, 'treasure', 1);
        break;
      }
    }

    this.runStack();
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
