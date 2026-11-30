/* Reglas y correcciones de motor — Lote v0.2.75 (cierre C7 + 15 primeras de C8) */
(function (MR) {
  'use strict';
  const Duel = MR.Duel;
  if (!Duel) return;
  const P = Duel.prototype;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const parseCost = MR.parseCost;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});
  const clone = x => JSON.parse(JSON.stringify(x));

  const HOOKS = [
    'hurt', 'damageToPlayer', 'addCounters', 'enter', 'emit',
    'canInstant', 'playable', 'canExternal', 'canCastGrave', 'spellCost', 'afterCast',
    'abilityCost', 'abilityOK', 'useAbility', 'abilityEffect',
    'manaSources', 'payment', 'pay', 'clearMana', 'cleanup',
    'canBlock', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const AVB = {
    h34CosmicCube: AV.h34CosmicCube,
    h34Multiversal: AV.h34Multiversal,
    l74RunPowerup: AV.l74RunPowerup,
    h34ScarletWitch: AV.h34ScarletWitch,
    h34JaneBlink: AV.h34JaneBlink,
    mox41Bite: AV.mox41Bite,
    mox41RamThrough: AV.mox41RamThrough,
    mox41EntishRestoration: AV.mox41EntishRestoration
  };

  function ref75(c) {
    return c && c.uid != null ? { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance } : null;
  }

  function hasTypeSafe(g, c, type) {
    return !!(c && ((g.hasType && g.hasType(c, type)) || MR.hasSubtype(C[c.id], type)));
  }

  function targetablePerm75(g, pl, c) {
    if (!c || !g.current(c)) return false;
    if (g.kw && g.kw(c, 'shroud')) return false;
    if (c.pl !== pl && ((g.kw && g.kw(c, 'hexproof')) || (g.hexproof && g.hexproof(c, pl)))) return false;
    return true;
  }

  function canTargetOppPlayer75(g, opp) {
    if (g.playerHexproof && g.playerHexproof(opp)) return false;
    for (const perm of g.P(opp).field) {
      if (g.blanked && g.blanked(perm)) continue;
      const d = C[perm.id];
      const pf = F(d);
      if (pf.hexproofYou || pf.playerHexproof || pf.playerHexproof70 || pf.playerHexproof71) return false;
      if (pf.static && pf.static.playerHexproof) return false;
      if (d && d.col && d.col.playerHexproof) return false;
    }
    return true;
  }

  function withBlankedH34Sync(g, fn) {
    const saved = [];
    for (const pl of [0, 1]) {
      const p = g.P(pl);
      if (!p || !Array.isArray(p.field)) continue;
      for (const c of p.field) {
        if (g.blanked && g.blanked(c)) {
          saved.push([c, c._h34Blanked]);
          c._h34Blanked = true;
        }
      }
    }
    try {
      return fn();
    } finally {
      for (const [c, prev] of saved) {
        if (prev === undefined) delete c._h34Blanked;
        else c._h34Blanked = prev;
      }
    }
  }

  function oppTurnSilenced75(g, pl) {
    const opp = 1 - pl;
    if (g.s.active !== opp) return false;
    return g.P(opp).field.some(c => F(C[c.id]).silenceOppTurn34 && !(g.blanked && g.blanked(c)));
  }

  function resolveWards75(g, pl, src, oppUids, paidOps, label) {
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
    const first = wards.shift();
    g.offerWard(pl, first, {
      kind: 'queuedOps',
      paid: [{
        pl,
        src: ref75(src),
        targets: [],
        ops: [{ k: 'mech', a: 'l75WardChain', wards, paidOps: paidOps || [], name: label || 'Habilidad' }],
        name: label || 'Habilidad'
      }],
      declined: []
    });
  }

  function dealSourceDamage75(g, fromPl, src, target, amount, hadDt, hadLl) {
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

  function canFreeCastCard75(g, pl, card) {
    const d = card && C[card.id];
    if (!d || d.type === 'land') return false;
    if (d.col && d.col.counter) return false;
    const sp = g.specs ? g.specs(d) : [];
    if (sp.length && !(g.optionalTargets && g.optionalTargets(d))) {
      return g.legal(pl, d, 0, []).length > 0;
    }
    return true;
  }

  function castFreeCard75(g, pl, card, via) {
    const d = card && C[card.id];
    if (!d) return false;
    return g.launch(pl, {
      card,
      zone: null,
      targets: [],
      free: true,
      free75: true,
      x: F(d).x ? 0 : undefined,
      via
    });
  }

  function startEntishSearch75(g, pl) {
    const ferocious = g.creatures(pl).some(c => g.stats(c).p >= 4);
    const maxCnt = ferocious ? 3 : 2;
    const zone = g.basicSearchZone ? g.basicSearchZone(pl) : g.P(pl).lib;
    const basics = zone.filter(c => C[c.id] && (C[c.id].basic || /^mtg_(plains|island|swamp|mountain|forest)$/i.test(c.id)));
    if (!basics.length) {
      g.shuffle(zone);
      return;
    }
    const choices = basics.map(c => ({
      label: 'Buscar ' + C[c.id].name,
      id: c.id,
      value: c.uid,
      score: 12
    }));
    choices.push({ label: 'Terminar búsqueda y barajar', value: null, score: 0 });
    g.ask(
      pl,
      'Entish Restoration',
      'Elige hasta ' + maxCnt + ' tierra(s) básica(s) para poner giradas en el campo (restantes: ' + maxCnt + ').',
      { kind: 'l75_entish_search', rem: maxCnt },
      choices
    );
  }

  /* ── P.hurt: Hercules (c7_020), She-Hulk (c7_026__b) y Hyperion (c7_023) respetando blanked ── */
  P.hurt = function (c, n, dt, pl, source) {
    const turn = this.s.turn;
    const hercReady = !!(c && this.current(c) && F(C[c.id]).herculesDamage34 && !(this.blanked && this.blanked(c)) && c.l75HercTurn !== turn);
    const sheHulks = (c && this.isCreature(c) && n > 0)
      ? this.P(c.pl).field
        .filter(sh => F(C[sh.id]).sheHulkReflect34 && !(this.blanked && this.blanked(sh)) && sh.l75SheHulkUsedTurn !== turn)
        .map(sh => ({
          ref: ref75(sh),
          pl: sh.pl,
          id: sh.id,
          hadDt: !!(this.kw && this.kw(sh, 'deathtouch')),
          hadLl: !!(this.kw && this.kw(sh, 'lifelink'))
        }))
      : [];

    const prevHercTurn = c ? c.h34HercTurn : undefined;
    const prevSheHulkTurns = [];
    if (c) {
      c.h34HercTurn = turn;
      if (this.P(c.pl)) {
        for (const sh of this.P(c.pl).field) {
          if (F(C[sh.id]).sheHulkReflect34) {
            prevSheHulkTurns.push([sh, sh.h34SheHulkTurn]);
            sh.h34SheHulkTurn = turn;
          }
        }
      }
    }

    const hurtArgs = arguments;
    let dealt = 0;
    try {
      dealt = withBlankedH34Sync(this, () => B.hurt.apply(this, hurtArgs));
    } finally {
      if (c) {
        if (prevHercTurn === undefined) delete c.h34HercTurn;
        else c.h34HercTurn = prevHercTurn;
      }
      for (const [sh, prev] of prevSheHulkTurns) {
        if (prev === undefined) delete sh.h34SheHulkTurn;
        else sh.h34SheHulkTurn = prev;
      }
    }

    if (c && dealt > 0) {
      if (hercReady && this.current(c)) {
        c.l75HercTurn = turn;
        this.q.push({
          pl: c.pl,
          src: ref75(c),
          ops: [{ k: 'mech', a: 'l75HerculesCounters', srcRef: ref75(c), n: dealt }],
          name: C[c.id].name
        });
      }
      for (const info of sheHulks) {
        this.q.push({
          pl: info.pl,
          src: info.ref,
          ops: [{ k: 'mech', a: 'l75SheHulkAsk', srcRef: info.ref, n: dealt, hadDt: info.hadDt, hadLl: info.hadLl }],
          name: C[info.id].name
        });
      }
    }
    return dealt;
  };

  /* ── P.damageToPlayer: Hyperion respeta blanked ── */
  P.damageToPlayer = function () {
    const args = arguments;
    return withBlankedH34Sync(this, () => B.damageToPlayer.apply(this, args));
  };

  /* ── P.addCounters: Shang-Chi (c7_041) respeta blanked ── */
  P.addCounters = function () {
    const args = arguments;
    return withBlankedH34Sync(this, () => B.addCounters.apply(this, args));
  };

  /* ── P.enter: Shang-Chi dobla ETB +1/+1, Multiversal Incursion notLegendary, Garruk's Uprising (blanked-safe) ── */
  P.enter = function (pl, card, opt) {
    let localOpt = opt;
    const d = card && C[card.id];
    const isCr = !!(d && (d.type === 'creature' || (Array.isArray(d.cardTypes) && d.cardTypes.includes('creature'))));
    if (isCr && localOpt && localOpt.counters > 0) {
      const dbl = this.P(pl).field.filter(s => F(C[s.id]).doubleCounters34 && !(this.blanked && this.blanked(s))).length;
      if (dbl > 0) {
        localOpt = Object.assign({}, localOpt, { counters: localOpt.counters * Math.pow(2, dbl) });
      }
    }
    const c = withBlankedH34Sync(this, () => B.enter.call(this, pl, card, localOpt));
    if (c) {
      if ((localOpt && localOpt.notLegendary) || this._l75ForceNotLegendary) c.notLegendary = true;
      if (this.isCreature(c) && this.stats(c).p >= 4) {
        for (const s of this.P(pl).field) {
          if (F(C[s.id]).garrukUprising75 && !(this.blanked && this.blanked(s))) {
            this.draw(pl, 1);
          }
        }
      }
    }
    return c;
  };

  /* ── P.emit / P.canInstant / P.playable: blanked sync en H34 ── */
  P.emit = function () {
    const args = arguments;
    return withBlankedH34Sync(this, () => B.emit.apply(this, args));
  };

  P.canInstant = function () {
    const args = arguments;
    return withBlankedH34Sync(this, () => B.canInstant.apply(this, args));
  };

  P.playable = function (pl, uid) {
    const c = this.P(pl).hand.find(x => x.uid === uid);
    if (c && C[c.id] && C[c.id].type !== 'land' && oppTurnSilenced75(this, pl)) return false;
    const args = arguments;
    return withBlankedH34Sync(this, () => B.playable.apply(this, args));
  };

  /* ── Jennifer Walters (c7_026): silencio en tu turno también aplica desde exilio y cementerio ── */
  P.canExternal = function (pl, uid, zone) {
    const p = this.P(pl);
    const list = zone === 'library' ? p.lib : zone === 'exile' ? p.exile : [];
    const c = list.find(x => x.uid === uid);
    if (c && C[c.id] && C[c.id].type !== 'land' && oppTurnSilenced75(this, pl)) return false;
    return B.canExternal ? B.canExternal.apply(this, arguments) : false;
  };

  P.canCastGrave = function (pl, uid) {
    const c = this.P(pl).grave.find(x => x.uid === uid);
    if (c && C[c.id] && C[c.id].type !== 'land' && oppTurnSilenced75(this, pl)) return false;
    return B.canCastGrave ? B.canCastGrave.apply(this, arguments) : false;
  };

  P.spellCost = function (pl, d, a) {
    if (a && a.free75) return { g: 0, c: [] };
    return B.spellCost.apply(this, arguments);
  };

  /* ── Up the Beanstalk (mox41_c8_up_the_beanstalk): MV >= 5 incl. X y respetando blanked ── */
  P.afterCast = function (pl, a, ctx) {
    const r = B.afterCast.apply(this, arguments);
    const card = a && (a.card || a);
    const d = card && C[card.id];
    if (d) {
      const mv = (parseCost(d.cost).mv || 0) + ((F(d).x && a && a.x > 0) ? a.x : 0);
      if (mv >= 5) {
        for (const s of this.P(pl).field) {
          if (F(C[s.id]).beanstalk75 && !(this.blanked && this.blanked(s))) {
            this.draw(pl, 1);
          }
        }
      }
    }
    return r;
  };

  /* ── Habilidades de criaturas y Shang-Chi Master of Kung Fu (c7_042) ── */
  P.abilityCost = function (c, a) {
    const cost = B.abilityCost.apply(this, arguments);
    if (cost && typeof cost === 'object') {
      cost.isCreatureAbility = !!(c && this.isCreature(c));
    }
    return cost;
  };

  P.abilityOK = function () {
    const args = arguments;
    return withBlankedH34Sync(this, () => B.abilityOK.apply(this, args));
  };

  P.useAbility = function () {
    const args = arguments;
    return withBlankedH34Sync(this, () => B.useAbility.apply(this, args));
  };

  P.abilityEffect = function (a, ctx) {
    if (a && a.kind === 'l75_frog_dt') {
      const c = this.current(ctx.src);
      if (c && !c.tkw.includes('deathtouch')) c.tkw.push('deathtouch');
      return;
    }
    if (a && a.kind === 'l75_stomper_evade') {
      const c = this.current(ctx.src);
      if (c) c.l75EvadeP2Turn = this.s.turn;
      return;
    }
    if (a && a.kind === 'destroy') {
      const target = this.find((ctx.targets || [])[0]);
      if (target) this.destroyPermanents([target]);
      return;
    }
    return B.abilityEffect.apply(this, arguments);
  };

  /* ── Shang-Chi (c7_042): prisa para habilidades de maná + {T}: 2 manás de un color solo p/ habilidades de criatura ── */
  P.manaSources = function (pl, cost) {
    const hasAbilityHaste = this.P(pl).field.some(s => F(C[s.id]).abilityHaste34 && !(this.blanked && this.blanked(s)));
    const sickSaved = [];
    if (hasAbilityHaste) {
      for (const cr of this.creatures(pl)) {
        if (cr.sick) {
          sickSaved.push([cr, cr.sick]);
          cr.sick = false;
        }
      }
    }
    let list;
    try {
      list = B.manaSources.apply(this, arguments);
    } finally {
      for (const [cr, prev] of sickSaved) cr.sick = prev;
    }
    if (!Array.isArray(list)) return list;

    // Filtrar fuentes cuyo permanente esté blanked y asegurar colores correctos en criaturas con pf.mana (p. ej. Poison Dart Frog)
    list = list.filter(s => {
      if (!s) return false;
      const card = s.card || s.c || (typeof s.uid === 'number' ? this.find(s.uid) : null);
      if (card && C[card.id] && C[card.id].type !== 'land' && this.blanked && this.blanked(card)) return false;
      return true;
    });
    for (const c of this.P(pl).field) {
      const pf = F(C[c.id]);
      if (typeof pf.mana !== 'string' || !pf.mana || c.tapped) continue;
      if (this.blanked && this.blanked(c)) continue;
      if (this.isCreature(c) && c.sick && !this.kw(c, 'haste') && !hasAbilityHaste) continue;
      const cols = pf.mana === 'SMNFV' ? 'SMNFV' : [...new Set(pf.mana.split(''))].join('');
      const ex = list.find(s => s && s.uid === c.uid);
      if (ex && (!ex.colors || (pf.mana === 'SMNFV' && ex.colors !== 'SMNFV'))) {
        ex.colors = cols;
      }
    }

    const p = this.P(pl);
    if (cost && cost.isCreatureAbility && !this._l75SkipCAMana && p) {
      list = list.slice();
      if (p.creatureAbilityMana) {
        for (const [col, amt] of Object.entries(p.creatureAbilityMana)) {
          for (let k = amt - 1; k >= 0; k--) {
            list.unshift({ uid: 'l75CAMana:' + col + ':' + k, colors: col });
          }
        }
      }
      if (!this._l75SkipSCBurst) {
        const scColor = this._l75SCColors;
        for (const c of p.field) {
          if (c.tapped || (this.blanked && this.blanked(c)) || !F(C[c.id]).shangChiMana34) continue;
          if (this.isCreature(c) && c.sick && !this.kw(c, 'haste') && !hasAbilityHaste) continue;
          const col = (scColor && scColor[c.uid]) || 'SMNFV';
          list.push({ uid: 'l75SC:' + c.uid + ':0', colors: col, card: c });
          list.push({ uid: 'l75SC:' + c.uid + ':1', colors: col, card: c });
        }
      }
    }
    return list;
  };

  P.payment = function (pl, cost) {
    if (this._l75SCColors || this._l75SkipCAMana || this._l75SkipSCBurst || !(cost && cost.isCreatureAbility)) {
      return B.payment.apply(this, arguments);
    }
    const hasAbilityHaste = this.P(pl).field.some(s => F(C[s.id]).abilityHaste34 && !(this.blanked && this.blanked(s)));
    const shangChis = this.P(pl).field.filter(c =>
      !c.tapped && !(this.blanked && this.blanked(c)) && F(C[c.id]).shangChiMana34 &&
      (!this.isCreature(c) || !c.sick || this.kw(c, 'haste') || hasAbilityHaste)
    );
    if (!shangChis.length) return B.payment.apply(this, arguments);

    // Intentar primero sin depender de un color mixto imposible de Shang-Chi; probar colores uniformes por cada copia
    this._l75SkipSCBurst = true;
    let direct = null;
    try {
      direct = B.payment.call(this, pl, cost);
    } finally {
      this._l75SkipSCBurst = false;
    }
    if (direct !== null) {
      this._l75LastSCColors = null;
      return direct;
    }

    const wanted = [...new Set((cost.c || []).flatMap(x => Array.isArray(x) ? x : [x]).filter(e => e && e !== 'C' && e !== 'X'))];
    if (!wanted.length) wanted.push('V');
    else if (!wanted.includes('V')) wanted.push('V');

    let foundPlan = null;
    let chosenColors = null;
    const walk = (idx, colors) => {
      if (idx === shangChis.length) {
        this._l75SCColors = colors;
        let plan = null;
        try {
          plan = B.payment.call(this, pl, cost);
        } finally {
          this._l75SCColors = null;
        }
        if (plan) {
          foundPlan = plan;
          chosenColors = Object.assign({}, colors);
          return true;
        }
        return false;
      }
      for (const col of wanted) {
        if (walk(idx + 1, Object.assign({}, colors, { [shangChis[idx].uid]: col }))) return true;
      }
      return false;
    };
    walk(0, {});
    this._l75LastSCColors = chosenColors;
    return foundPlan;
  };

  P.pay = function (pl, cost) {
    const p = this.P(pl);
    if (!this._l75SkipCAMana && cost && cost.isCreatureAbility && p) {
      const plan = this.payment(pl, cost);
      if (plan === null) return false;
      const scEntries = [];
      const caEntries = [];
      plan.forEach((u, k) => {
        if (typeof u !== 'string') return;
        if (u.startsWith('l75SC:')) scEntries.push({ u, k });
        else if (u.startsWith('l75CAMana:')) caEntries.push({ u, k });
      });

      if (scEntries.length || caEntries.length) {
        const reduced = Object.assign({}, cost, { c: (cost.c || []).slice(), cast: cost.cast });
        const allSpecial = scEntries.concat(caEntries).sort((a, b) => b.k - a.k);
        const nc = (cost.c || []).length;
        for (const x of allSpecial) {
          if (x.k < nc) reduced.c.splice(x.k, 1);
          else reduced.g = Math.max(0, reduced.g - 1);
        }
        const savedColors = Object.assign({}, this._l75LastSCColors || {});

        if (reduced.g > 0 || reduced.c.length > 0) {
          this._l75SkipCAMana = true;
          let ok = false;
          try {
            ok = this.pay(pl, reduced);
          } finally {
            this._l75SkipCAMana = false;
          }
          if (!ok) return false;
        }

        // Descontar maná acumulado de creatureAbilityMana
        for (const x of caEntries) {
          const col = x.u.split(':')[1];
          if (p.creatureAbilityMana && p.creatureAbilityMana[col] > 0) {
            p.creatureAbilityMana[col]--;
            if (p.creatureAbilityMana[col] <= 0) delete p.creatureAbilityMana[col];
          }
        }

        // Girar Shang-Chi y añadir el maná sobrante (de 2) al pool restringido a habilidades de criatura
        const byUid = {};
        for (const x of scEntries) {
          const uid = +x.u.split(':')[1];
          (byUid[uid] || (byUid[uid] = [])).push(x);
        }
        for (const [uidStr, entries] of Object.entries(byUid)) {
          const uid = +uidStr;
          const sc = this.find(uid);
          if (!sc || sc.tapped) return false;
          sc.tapped = true;
          this.emit({ t: 'tap', uid });
          let chosenCol = savedColors[uid];
          if (!chosenCol) {
            const cItem = entries.find(e => e.k < nc);
            if (cItem) {
              const req = cost.c[cItem.k];
              chosenCol = Array.isArray(req) ? req[0] : req;
            }
          }
          chosenCol = chosenCol || 'V';
          const leftover = 2 - entries.length;
          if (leftover > 0) {
            p.creatureAbilityMana = p.creatureAbilityMana || {};
            p.creatureAbilityMana[chosenCol] = (p.creatureAbilityMana[chosenCol] || 0) + leftover;
          }
        }
        return true;
      }
    }
    return B.pay.apply(this, arguments);
  };

  P.clearMana = function () {
    for (const p of this.s.players) delete p.creatureAbilityMana;
    return B.clearMana.apply(this, arguments);
  };

  P.cleanup = function (i) {
    for (const p of this.s.players) {
      delete p.creatureAbilityMana;
      for (const c of p.field) delete c.l75EvadeP2Turn;
    }
    return B.cleanup.apply(this, arguments);
  };

  /* ── Cavern Stomper (mox41_c8_cavern_stomper): no bloqueable por fuerza <= 2 este turno ── */
  P.canBlock = function (blk, atk) {
    if (atk && atk.l75EvadeP2Turn === this.s.turn && blk && this.stats(blk).p <= 2) return false;
    return B.canBlock.apply(this, arguments);
  };

  /* ── Operaciones AV_OPS de los lotes C7/C8 ── */
  Object.assign(AV, {
    l75WardChain(o, ctx) {
      const wards = (o.wards || []).slice();
      if (!wards.length) {
        for (const po of (o.paidOps || [])) {
          this.op(po, { pl: ctx.pl, src: ctx.src, targets: po.uid != null ? [po.uid] : [] });
        }
        return;
      }
      const next = wards.shift();
      this.offerWard(ctx.pl, next, {
        kind: 'queuedOps',
        paid: [{
          pl: ctx.pl,
          src: ref75(ctx.src),
          targets: [],
          ops: [{ k: 'mech', a: 'l75WardChain', wards, paidOps: o.paidOps || [], name: o.name || 'Habilidad' }],
          name: o.name || 'Habilidad'
        }],
        declined: []
      });
    },

    /* Cosmic Cube (c7_014): top 6, elegir hechizo con VM <= mayor fuerza atacante para lanzar gratis */
    h34CosmicCube(o, ctx) {
      const g = this;
      const pl = ctx.pl;
      const p = g.P(pl);
      let maxP = 0;
      if (g.s.phase === 'combat' && Array.isArray(g.s.attackers)) {
        for (const u of g.s.attackers) {
          const atk = g.find(u);
          if (atk && atk.pl === pl) maxP = Math.max(maxP, g.stats(atk).p);
        }
      }
      if (!maxP && o && o.maxP) maxP = o.maxP;

      const top = p.lib.splice(0, 6);
      if (!top.length) return;
      const eligible = top.filter(c => {
        const d = C[c.id];
        if (!d || d.type === 'land') return false;
        const mv = parseCost(d.cost).mv || 0;
        return mv <= maxP && canFreeCastCard75(g, pl, c);
      });
      if (!eligible.length) {
        g.shuffle(top);
        p.lib.push(...top);
        return;
      }
      const choices = eligible
        .sort((a, b) => (parseCost(C[b.id].cost).mv || 0) - (parseCost(C[a.id].cost).mv || 0))
        .map(c => ({
          label: 'Lanzar gratis ' + C[c.id].name,
          id: c.id,
          value: c.uid,
          score: 10 + (parseCost(C[c.id].cost).mv || 0)
        }));
      choices.push({ label: 'No lanzar (poner todas al fondo)', value: null, score: 0 });
      g.ask(
        pl,
        'Cosmic Cube',
        'Elige un hechizo de valor de maná ≤ ' + maxP + ' entre las 6 superiores para lanzarlo gratis:',
        { kind: 'l75_cosmic_cube', cards: clone(top) },
        choices
      );
    },

    /* Hercules (c7_020): contadores en cola solo si sobrevivió al daño */
    l75HerculesCounters(o) {
      const me = o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid));
      if (!me || !(o.n > 0)) return;
      this.addCounters(me, o.n);
    },

    /* She-Hulk (c7_026__b): disparador opcional una vez por turno a cualquier objetivo */
    l75SheHulkAsk(o) {
      const g = this;
      const sh = o.srcRef && (g.current(o.srcRef) || g.find(o.srcRef.uid));
      if (!sh || sh.l75SheHulkUsedTurn === g.s.turn) return;
      const pl = sh.pl;
      const n = o.n || 0;
      if (n <= 0) return;

      const choices = [];
      for (const foe of g.creatures(1 - pl)) {
        if (!targetablePerm75(g, pl, foe)) continue;
        const st = g.stats(foe);
        choices.push({
          label: 'Rival: ' + C[foe.id].name + ' (' + st.p + '/' + st.t + ') · ' + n + ' daño',
          id: foe.id,
          value: foe.uid,
          score: (foe.damage + n >= st.t ? 25 : 10) + st.p
        });
      }
      if (canTargetOppPlayer75(g, 1 - pl)) {
        choices.push({
          label: 'Rival: ' + g.who(1 - pl) + ' (' + g.P(1 - pl).life + ' vidas) · ' + n + ' daño',
          value: 'P' + (1 - pl),
          score: g.P(1 - pl).life <= n ? 100 : 14
        });
      }
      for (const own of g.creatures(pl)) {
        if (g.kw && g.kw(own, 'shroud')) continue;
        const st = g.stats(own);
        choices.push({
          label: 'Tu: ' + C[own.id].name + ' (' + st.p + '/' + st.t + ') · ' + n + ' daño',
          id: own.id,
          value: own.uid,
          score: -20
        });
      }
      choices.push({ label: 'Tú: ' + g.who(pl) + ' (' + g.P(pl).life + ' vidas) · ' + n + ' daño', value: 'P' + pl, score: -30 });
      choices.push({ label: 'No hacerlo', value: null, score: -1 });
      g.ask(
        pl,
        'The Sensational She-Hulk',
        'Elige cualquier objetivo para hacerle ' + n + ' puntos de daño (1 vez por turno):',
        { kind: 'l75_shehulk_reflect', srcRef: ref75(sh), n, hadDt: !!o.hadDt, hadLl: !!o.hadLl },
        choices
      );
    },

    l75SheHulkDeal(o) {
      const s = o.srcRef ? (this.current(o.srcRef) || this.find(o.srcRef.uid) || o.srcRef) : null;
      dealSourceDamage75(this, o.pl, s, o.target, o.n || 0, o.hadDt, o.hadLl);
    },

    /* Multiversal Incursion (c7_032): copias ficha no legendarias pasando por createTokens (duplicadores) */
    h34Multiversal(o, ctx) {
      const g = this;
      const list = g.creatures(ctx.pl).filter(c => !c.token);
      if (!list.length) return;
      g._l75ForceNotLegendary = true;
      try {
        for (const orig of list) {
          g.createTokens(ctx.pl, orig.id, 1, { notLegendary: true });
        }
      } finally {
        delete g._l75ForceNotLegendary;
      }
    },

    /* Nick Fury (c7_033): Power-up con elección real entre las 7 superiores y transformación opcional */
    l74RunPowerup(o, ctx) {
      const s = (o.srcRef && (this.current(o.srcRef) || this.find(o.srcRef.uid))) || ctx.src;
      const pu = o.pu || (s && F(C[s.id]).powerup34);
      if (!pu || !pu.nickFuryDeploy) {
        return AVB.l74RunPowerup.apply(this, arguments);
      }
      const noDeployPu = Object.assign({}, pu, { nickFuryDeploy: false });
      AVB.l74RunPowerup.call(this, Object.assign({}, o, { pu: noDeployPu }), ctx);

      const g = this;
      const pl = ctx.pl;
      const p = g.P(pl);
      const top = p.lib.splice(0, 7);
      const valid = top.filter(x => {
        const d = C[x.id];
        return d && (MR.hasSubtype(d, 'Héroe') || MR.hasSubtype(d, 'Equipo') || MR.hasSubtype(d, 'Vehículo'));
      });
      if (!valid.length) {
        g.shuffle(top);
        p.lib.push(...top);
        return;
      }
      const choices = valid
        .slice()
        .sort((a, b) => (parseCost(C[b.id].cost).mv || 0) - (parseCost(C[a.id].cost).mv || 0))
        .map(x => ({
          label: 'Poner en el campo ' + C[x.id].name,
          id: x.id,
          value: x.uid,
          score: 10 + (parseCost(C[x.id].cost).mv || 0)
        }));
      choices.push({ label: 'No poner ninguno', value: null, score: 0 });
      g.ask(
        pl,
        'Nick Fury, Agent of S.H.I.E.L.D.',
        'Elige un Héroe, Equipo o Vehículo de las 7 superiores para ponerlo en el campo:',
        { kind: 'l75_nick_fury_pick', cards: clone(top) },
        choices
      );
    },

    /* Scarlet Witch (c7_040): exiliar 2 boca abajo vinculadas y permitir lanzar Héroe o no-criatura gratis */
    h34ScarletWitch(o, ctx) {
      const g = this;
      const s = (ctx.src && (g.current(ctx.src) || g.find(ctx.src.uid))) || null;
      if (!s || (g.blanked && g.blanked(s))) return;
      const pl = ctx.pl;
      const p = g.P(pl);
      const top = p.lib.splice(0, 2);
      for (const c of top) {
        c.owner = c.owner == null ? pl : c.owner;
        c.faceDown = true;
        c.l75ScarletSrc = { uid: s.uid, instance: s.instance };
        p.exile.push(c);
        g.emit({ t: 'exile', pl, uid: c.uid, id: c.id });
      }
      const linked = p.exile.filter(c =>
        c.l75ScarletSrc &&
        c.l75ScarletSrc.uid === s.uid &&
        c.l75ScarletSrc.instance === s.instance &&
        C[c.id] &&
        (MR.hasSubtype(C[c.id], 'Héroe') || (C[c.id].type !== 'creature' && C[c.id].type !== 'land')) &&
        canFreeCastCard75(g, pl, c)
      );
      if (!linked.length) return;
      const choices = linked
        .slice()
        .sort((a, b) => (parseCost(C[b.id].cost).mv || 0) - (parseCost(C[a.id].cost).mv || 0))
        .map(c => ({
          label: 'Lanzar gratis ' + C[c.id].name,
          id: c.id,
          value: c.uid,
          score: 10 + (parseCost(C[c.id].cost).mv || 0)
        }));
      choices.push({ label: 'No lanzar', value: null, score: 0 });
      g.ask(
        pl,
        'Scarlet Witch, Chaotic Avenger',
        'Elige un hechizo de Héroe o que no sea criatura exiliado con Scarlet Witch para lanzarlo gratis:',
        { kind: 'l75_scarlet_witch', srcRef: ref75(s) },
        choices
      );
    },

    /* The Mighty Thor, Jane Foster (c6_045): objetivo legal hasta 1 artefacto o criatura no ficha */
    h34JaneBlink(o, ctx) {
      const g = this;
      const pl = ctx.pl;
      const s = ctx.src && (g.current(ctx.src) || g.find(ctx.src.uid));
      const cands = [];
      for (const side of [0, 1]) {
        for (const c of g.P(side).field) {
          if (c.token || (!g.isCreature(c) && !g.permanentType(c, 'artifact'))) continue;
          if (!targetablePerm75(g, pl, c)) continue;
          cands.push(c);
        }
      }
      if (!cands.length) return;
      const choices = cands.map(c => {
        const isOwn = c.pl === pl;
        const hasEquip = g.hasType && g.hasType(c, 'Equipo');
        return {
          label: (isOwn ? 'Tu ' : 'Rival: ') + C[c.id].name,
          id: c.id,
          value: c.uid,
          score: isOwn ? (hasEquip ? 15 : 8) : (c.token ? 12 : 4)
        };
      });
      choices.push({ label: 'No exiliar ninguno', value: null, score: 0 });
      g.ask(
        pl,
        'The Mighty Thor, Jane Foster',
        'Elige hasta 1 artefacto o criatura que no sea ficha para exiliarlo y devolverlo girado:',
        { kind: 'l75_jane_blink', srcRef: ref75(s) },
        choices
      );
    },

    l75JaneBlinkResolve(o) {
      const t = this.find(o.uid);
      if (!t || !this.current(t)) return;
      const owner = t.owner == null ? t.pl : t.owner;
      const wasToken = !!t.token;
      this.exileFromPlay(t);
      if (wasToken) return;
      const ex = this.P(owner).exile;
      const ix = ex.findIndex(x => x.uid === t.uid);
      if (ix >= 0) {
        const card = ex.splice(ix, 1)[0];
        const back = this.enter(owner, card, { tapped: true });
        if (back) back.tapped = true;
      }
    },

    /* Bite Down (mox41_c8_bite_down): exige ambos objetivos legales al resolver */
    mox41Bite(o, ctx) {
      const g = this;
      const tgs = ctx.targets || [];
      const mine = g.find(tgs[0]);
      const foe = g.find(tgs[1]);
      if (!mine || !foe || mine.pl !== ctx.pl || foe.pl === ctx.pl) return;
      if ((g.kw && g.kw(mine, 'shroud')) || !targetablePerm75(g, ctx.pl, foe)) return;
      const dmg = Math.max(0, g.stats(mine).p);
      if (dmg <= 0) return;
      g.emit({ t: 'strikes', hits: [{ from: mine.uid, to: foe.uid, n: dmg }] });
      const dealt = g.hurt(foe, dmg, g.kw(mine, 'deathtouch'), ctx.pl, mine) || 0;
      if (g.kw(mine, 'lifelink') && dealt > 0) g.gain(ctx.pl, dealt);
    },

    /* Ram Through (mox41_c8_ram_through): exige ambos objetivos legales + daño sobrante con trample */
    mox41RamThrough(o, ctx) {
      const g = this;
      const tgs = ctx.targets || [];
      const mine = g.find(tgs[0]);
      const foe = g.find(tgs[1]);
      if (!mine || !foe || mine.pl !== ctx.pl || foe.pl === ctx.pl) return;
      if ((g.kw && g.kw(mine, 'shroud')) || !targetablePerm75(g, ctx.pl, foe)) return;
      const dmg = Math.max(0, g.stats(mine).p);
      if (dmg <= 0) return;
      const hasTrample = g.kw(mine, 'trample');
      const hasDT = g.kw(mine, 'deathtouch');
      const lethal = hasDT ? 1 : Math.max(0, g.stats(foe).t - (foe.damage || 0));
      const toFoe = hasTrample ? Math.min(dmg, lethal) : dmg;
      const excess = hasTrample ? Math.max(0, dmg - lethal) : 0;
      const hits = [];
      if (toFoe > 0) hits.push({ from: mine.uid, to: foe.uid, n: toFoe });
      if (excess > 0) hits.push({ from: mine.uid, to: null, pl: foe.pl, n: excess });
      if (hits.length) g.emit({ t: 'strikes', hits });
      let dealt = 0;
      if (toFoe > 0) dealt += g.hurt(foe, toFoe, hasDT, ctx.pl, mine) || 0;
      if (excess > 0) dealt += g.damageToPlayer(foe.pl, excess, ctx.pl, mine) || 0;
      if (g.kw(mine, 'lifelink') && dealt > 0) g.gain(ctx.pl, dealt);
    },

    /* Entish Restoration (mox41_entish_restoration): elegir tierra a sacrificar + buscar hasta 2 (o 3 con fuerza >=4) */
    mox41EntishRestoration(o, ctx) {
      const g = this;
      const pl = ctx.pl;
      const ls = g.lands(pl);
      if (!ls.length) {
        startEntishSearch75(g, pl);
        return;
      }
      if (ls.length === 1) {
        if (g.sacrifice) g.sacrifice([ls[0]]);
        else g.die([ls[0]]);
        startEntishSearch75(g, pl);
        return;
      }
      const choices = ls.map(l => ({
        label: 'Sacrificar ' + C[l.id].name + (l.tapped ? ' (girada)' : ''),
        id: l.id,
        value: l.uid,
        score: l.tapped ? 10 : 4
      }));
      g.ask(pl, 'Entish Restoration', 'Elige una tierra para sacrificar:', { kind: 'l75_entish_sac' }, choices);
    },

    /* Pathfinding Axejaw (mox41_c8_pathfinding_axejaw): explorar */
    l75ExploreSelf(o, ctx) {
      const g = this;
      const pl = ctx.pl;
      const p = g.P(pl);
      const s = ctx.src && (g.current(ctx.src) || g.find(ctx.src.uid));
      if (!p.lib.length) {
        if (s && g.current(s)) g.addCounters(s, 1);
        return;
      }
      const top = p.lib[0];
      const td = C[top.id];
      g.emit({ t: 'reveal', pl, ids: [top.id] });
      if (td && td.type === 'land') {
        p.hand.push(p.lib.shift());
        g.log('Explorar: ' + td.name + ' entra a tu mano.');
        return;
      }
      if (s && g.current(s)) g.addCounters(s, 1);
      g.ask(
        pl,
        'Explorar · ' + (td ? td.name : 'Carta superior'),
        (td ? td.name : 'La carta') + ' no es tierra (se puso +1/+1). ¿Dejarla arriba o ponerla en el cementerio?',
        { kind: 'l75_explore_nonland', uid: top.uid },
        [
          { label: 'Dejar arriba de la biblioteca', id: top.id, value: 'top', score: 6 },
          { label: 'Poner en el cementerio', id: top.id, value: 'grave', score: 4 }
        ]
      );
    },

    /* Armored Kincaller (mox41_c8_armored_kincaller): otro Dinosaurio en campo O revelar Dinosaurio de la mano */
    l75ArmoredKincaller(o, ctx) {
      const g = this;
      const pl = ctx.pl;
      const s = ctx.src && (g.current(ctx.src) || g.find(ctx.src.uid));
      const hasOtherDino = g.creatures(pl).some(c => (!s || c.uid !== s.uid) && hasTypeSafe(g, c, 'Dinosaurio'));
      if (hasOtherDino) {
        g.gain(pl, 3);
        return;
      }
      const dinos = g.P(pl).hand.filter(c => C[c.id] && (MR.hasSubtype(C[c.id], 'Dinosaurio') || (g.cardHasType && g.cardHasType(pl, C[c.id], 'Dinosaurio'))));
      if (!dinos.length) return;
      const choices = dinos.map(c => ({
        label: 'Revelar ' + C[c.id].name + ' (+3 vidas)',
        id: c.id,
        value: c.uid,
        score: 12
      }));
      choices.push({ label: 'No revelar', value: null, score: 0 });
      g.ask(
        pl,
        'Armored Kincaller',
        '¿Quieres revelar una carta de Dinosaurio de tu mano para ganar 3 vidas?',
        { kind: 'l75_kincaller_reveal' },
        choices
      );
    }
  });

  /* ── Resolución de elecciones serializables l75_* ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !String(q.action && q.action.kind).startsWith('l75_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices && q.choices[index];
    if (!Number.isInteger(index) || !ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    if (a.kind === 'l75_cosmic_cube') {
      const top = a.cards || [];
      const chosen = v != null ? top.find(x => x.uid === v) : null;
      const rest = top.filter(x => !chosen || x.uid !== chosen.uid);
      this.shuffle(rest);
      this.P(pl).lib.push(...rest);
      if (chosen) castFreeCard75(this, pl, chosen, 'Cosmic Cube');
    } else if (a.kind === 'l75_shehulk_reflect') {
      if (v != null) {
        const sh = a.srcRef ? (this.current(a.srcRef) || this.find(a.srcRef.uid)) : null;
        if (sh) sh.l75SheHulkUsedTurn = this.s.turn;
        const isOpp = typeof v === 'string' ? (+v.slice(1) !== pl) : (this.find(v) && this.find(v).pl !== pl);
        if (isOpp && this.crime) this.crime(pl, [v]);
        resolveWards75(
          this,
          pl,
          sh,
          isOpp ? [v] : [],
          [{ k: 'mech', a: 'l75SheHulkDeal', pl, srcRef: a.srcRef, target: v, n: a.n, hadDt: a.hadDt, hadLl: a.hadLl }],
          'The Sensational She-Hulk'
        );
      }
    } else if (a.kind === 'l75_nick_fury_pick') {
      const top = a.cards || [];
      const chosen = v != null ? top.find(x => x.uid === v) : null;
      const rest = top.filter(x => !chosen || x.uid !== chosen.uid);
      this.shuffle(rest);
      this.P(pl).lib.push(...rest);
      if (chosen) {
        const entered = this.enter(pl, chosen, {});
        if (entered && C[entered.id + '__b']) {
          const back = C[entered.id + '__b'];
          this.ask(
            pl,
            C[entered.id].name,
            '¿Quieres transformar ' + C[entered.id].name + ' en ' + back.name + '?',
            { kind: 'l75_nick_fury_transform', ref: ref75(entered) },
            [
              { label: 'Transformar en ' + back.name, id: back.id, value: true, score: 15 },
              { label: 'Dejar sin transformar', value: false, score: 2 }
            ]
          );
          if (this.s.pending) return true;
        }
      }
    } else if (a.kind === 'l75_nick_fury_transform') {
      if (v === true && a.ref) {
        const entered = this.current(a.ref) || this.find(a.ref.uid);
        if (entered && AV.transform) AV.transform.call(this, {}, { pl, src: entered }, pl, entered);
      }
    } else if (a.kind === 'l75_scarlet_witch') {
      if (v != null) {
        const p = this.P(pl);
        const ix = p.exile.findIndex(c => c.uid === v);
        if (ix >= 0) {
          const card = p.exile.splice(ix, 1)[0];
          delete card.faceDown;
          delete card.l75ScarletSrc;
          castFreeCard75(this, pl, card, 'Scarlet Witch, Chaotic Avenger');
        }
      }
    } else if (a.kind === 'l75_jane_blink') {
      if (v != null) {
        const s = a.srcRef ? (this.current(a.srcRef) || this.find(a.srcRef.uid)) : null;
        const t = this.find(v);
        const oppUids = t && t.pl !== pl ? [t.uid] : [];
        if (oppUids.length && this.crime) this.crime(pl, oppUids);
        resolveWards75(
          this,
          pl,
          s,
          oppUids,
          [{ k: 'mech', a: 'l75JaneBlinkResolve', uid: v }],
          'The Mighty Thor, Jane Foster'
        );
      }
    } else if (a.kind === 'l75_entish_sac') {
      if (v != null) {
        const sac = this.find(v);
        if (sac) {
          if (this.sacrifice) this.sacrifice([sac]);
          else this.die([sac]);
        }
      }
      startEntishSearch75(this, pl);
      if (this.s.pending) return true;
    } else if (a.kind === 'l75_entish_search') {
      const zone = this.basicSearchZone ? this.basicSearchZone(pl) : this.P(pl).lib;
      if (v != null) {
        const ix = zone.findIndex(c => c.uid === v);
        if (ix >= 0) {
          const [land] = zone.splice(ix, 1);
          this.enter(pl, land, { tapped: true });
        }
        const rem = (a.rem || 1) - 1;
        if (rem > 0) {
          const nextBasics = zone.filter(c => C[c.id] && (C[c.id].basic || /^mtg_(plains|island|swamp|mountain|forest)$/i.test(c.id)));
          if (nextBasics.length) {
            const choices = nextBasics.map(c => ({
              label: 'Buscar ' + C[c.id].name,
              id: c.id,
              value: c.uid,
              score: 12
            }));
            choices.push({ label: 'Terminar búsqueda y barajar', value: null, score: 0 });
            this.ask(
              pl,
              'Entish Restoration',
              'Puedes buscar hasta ' + rem + ' tierra(s) básica(s) más:',
              { kind: 'l75_entish_search', rem },
              choices
            );
            if (this.s.pending) return true;
          }
        }
      }
      this.shuffle(zone);
    } else if (a.kind === 'l75_explore_nonland') {
      if (v === 'grave') {
        const p = this.P(pl);
        const ix = p.lib.findIndex(c => c.uid === a.uid);
        if (ix >= 0) {
          const [card] = p.lib.splice(ix, 1);
          p.grave.push(card);
          this.emit({ t: 'mill', pl, ids: [card.id] });
          this.log(this.who(pl) + ' pone ' + C[card.id].name + ' en su cementerio al explorar.');
        }
      }
    } else if (a.kind === 'l75_kincaller_reveal') {
      if (v != null) {
        const card = this.P(pl).hand.find(c => c.uid === v);
        if (card) {
          this.emit({ t: 'reveal', pl, ids: [card.id] });
          this.log(this.who(pl) + ' revela ' + C[card.id].name + ' y gana 3 vidas.');
          this.gain(pl, 3);
        }
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
