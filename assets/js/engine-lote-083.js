/* Reglas de motor para el Lote v0.2.83 (cierre C14 Vivi Ornitier: 25 cartas).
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
    'clearMana', 'cleanup', 'spellCost', 'playable', 'launch', 'sendSpellAway',
    'afterCast', 'manaSources', 'pay', 'abilities', 'abilityOK', 'useAbility',
    'emit', 'extraOp', 'op', 'chooseExtra', 'continueAfterChoice', 'damageToPlayer', 'b2Left',
    'exilePermanent', 'legal'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const ORIG_AV_TEMPT = AV.tempt;

  function isBlanked83(g, c) {
    return !!(c && g.blanked && g.blanked(c));
  }

  function keepsRedMana83(g, pl) {
    const p = g.P(pl);
    return !!(p && (p.field || []).some(c => F(C[c.id]).l83KeepRedMana && !isBlanked83(g, c)));
  }

  function isSpellDef83(d) {
    return !!(d && (d.type === 'instant' || d.type === 'sorcery'));
  }

  function controlsCommander83(g, pl) {
    const p = g.P(pl);
    const cmdId = p && p.commander;
    if (!cmdId) return false;
    return (p.field || []).some(c => !c.token && (c.id === cmdId || c.originalCardId === cmdId));
  }

  function canTargetPlayer83(g, casterPl, targetPl) {
    if (targetPl !== casterPl && g.playerHexproof && g.playerHexproof(targetPl)) return false;
    return g.legal ? g.legal(casterPl, { tg: 'player' }, 0, []).includes('P' + targetPl) : true;
  }

  function canTargetPermOrPlayer83(g, pl, u) {
    if (typeof u === 'string' && /^P[01]$/.test(u)) {
      const tpl = +u[1];
      if (tpl !== pl && g.playerHexproof && g.playerHexproof(tpl)) return false;
      return g.legal ? g.legal(pl, { tg: 'any' }, 0, []).includes(u) : true;
    }
    const c = g.find(u);
    if (!c) return false;
    if (c.pl !== pl && (g.kw(c, 'hexproof') || (g.hexproof && g.hexproof(c)))) return false;
    if (g.kw(c, 'shroud')) return false;
    return true;
  }

  function magecraftOps83(type) {
    if (type === 'draw') return [{ k: 'draw', n: 1 }];
    if (type === 'veyranPump') return [{ k: 'pump', w: 't', p: 1, t: 1 }];
    if (type === 'ashling') return [{ k: 'mech', a: 'l83AshlingResolve' }];
    return null;
  }

  function enqueueMagecraft83(g, pl, count) {
    const repsTotal = Math.max(0, count || 1);
    if (!repsTotal) return;
    const veyrans = (g.P(pl).field || []).filter(x => F(C[x.id]).l83Veyran && !isBlanked83(g, x)).length;
    const perEvent = 1 + veyrans;
    const srcs = (g.P(pl).field || []).filter(x => F(C[x.id]).l83Magecraft && !isBlanked83(g, x));
    for (let ev = 0; ev < repsTotal; ev++) {
      for (const s of srcs) {
        const mcType = F(C[s.id]).l83Magecraft;
        const ops = magecraftOps83(mcType);
        if (!ops) continue;
        for (let r = 0; r < perEvent; r++) {
          g.q.push({
            pl,
            src: s,
            ops: ops.map(x => Object.assign({}, x)),
            targets: mcType === 'veyranPump' ? [s.uid] : undefined,
            name: C[s.id].name,
            l83FromMagecraft: true
          });
        }
      }
    }
  }

  function lowestValueHandUid83(g, pl) {
    const hand = (g.P(pl) && g.P(pl).hand) || [];
    if (!hand.length) return null;
    const sorted = hand.slice().sort((a, b) => {
      const da = C[a.id] || {}, db = C[b.id] || {};
      const sa = da.type === 'land' ? -1 : ((parseCost(da.cost || '').mv || 0) + 1);
      const sb = db.type === 'land' ? -1 : ((parseCost(db.cost || '').mv || 0) + 1);
      return sa - sb;
    });
    return sorted[0].uid;
  }

  function bestViviManaChoice83(g, pl, x) {
    const p = g.P(pl);
    let mNeed = 0, fNeed = 0;
    for (const c of (p && p.hand) || []) {
      const cs = parseCost((C[c.id] && C[c.id].cost) || '').c || [];
      for (const sym of cs) {
        if (sym === 'M' || (Array.isArray(sym) && sym.includes('M'))) mNeed++;
        if (sym === 'F' || (Array.isArray(sym) && sym.includes('F'))) fNeed++;
      }
    }
    if (fNeed === 0 && mNeed > 0) return { M: x, F: 0 };
    if (mNeed === 0) return { M: 0, F: x };
    const mAmt = Math.min(x, Math.max(1, Math.round((x * mNeed) / (mNeed + fNeed))));
    return { M: mAmt, F: x - mAmt };
  }

  function triggerElectroLtb83(g, c, pl) {
    if (!c || !F(C[c.id]).l83Electro || isBlanked83(g, c)) return;
    if (c.l83ElectroLeftInst === c.instance) return;
    c.l83ElectroLeftInst = c.instance;
    const ownerPl = pl != null ? pl : c.pl;
    g.q.push({
      pl: ownerPl,
      src: { uid: c.uid, id: c.id, instance: c.instance },
      ops: [{ k: 'mech', a: 'l83ElectroLtb' }],
      name: C[c.id].name
    });
  }

  /* ── 1. Costes mecánicos integrados (Fire Magic Tiered & Mizzix's Mastery Sobrecarga) ── */
  if (MR.mech && typeof MR.mech.define === 'function') {
    MR.mech.define('l83FireMagic', {
      order: 32,
      read: d => F(d).l83FireMagic || null,
      cost(pl, d, a, out) {
        if (!a || (a.free && a.l83Tier == null)) return;
        if (a.l83Tier === 2) out.g = (out.g || 0) + 2;
        else if (a.l83Tier === 3) out.g = (out.g || 0) + 5;
      }
    });
    MR.mech.define('l83MizzixOverload', {
      order: 15,
      read: d => F(d).l83MizzixMastery || null,
      cost(pl, d, a, out) {
        if (a && a.l83Overload && !a.free) {
          out.g = 5;
          out.c = ['F', 'F', 'F'];
        }
      }
    });
  }

  /* ── 2. AV.tempt sincroniza p.ringLevel para UI ── */
  if (ORIG_AV_TEMPT) {
    AV.tempt = function (o, ctx, pl) {
      const res = ORIG_AV_TEMPT.apply(this, arguments);
      const p = this.P(pl);
      if (p && p.tempt) p.ringLevel = p.tempt.level;
      return res;
    };
  }

  /* ── 3. Conservación de maná rojo entre pasos, fases y turnos (Ashling / Electro) ── */
  P.clearMana = function () {
    const keptF = [0, 1].map(pl => keepsRedMana83(this, pl) ? (((this.P(pl).manaPool || {}).F) || 0) : 0);
    const r = B.clearMana ? B.clearMana.apply(this, arguments) : undefined;
    [0, 1].forEach(pl => {
      if (keptF[pl] > 0) {
        const p = this.P(pl);
        p.manaPool = p.manaPool || {};
        p.manaPool.F = Math.max(p.manaPool.F || 0, keptF[pl]);
      }
    });
    return r;
  };

  P.cleanup = function (i) {
    const keptF = [0, 1].map(pl => keepsRedMana83(this, pl) ? (((this.P(pl).manaPool || {}).F) || 0) : 0);
    const r = B.cleanup ? B.cleanup.apply(this, arguments) : undefined;
    [0, 1].forEach(pl => {
      if (keptF[pl] > 0) {
        const p = this.P(pl);
        p.manaPool = p.manaPool || {};
        p.manaPool.F = Math.max(p.manaPool.F || 0, keptF[pl]);
      }
    });
    return r;
  };

  /* ── 4. Reducción de Stormcatch Mentor + Retrospectiva por coste de maná (Flashback / Will) ── */
  P.spellCost = function (pl, d, a) {
    let cost = B.spellCost.apply(this, arguments);
    if (!d || !cost) return cost;

    if (a && a.zone === 'grave' && a.card) {
      const perm = (this.P(pl).gravePermissions || {})[a.card.uid];
      if (perm && perm.turn === this.s.turn && perm.flashbackManaCost && !a.free) {
        const printed = parseCost(d.cost || '');
        const mod = this.costMods ? this.costMods(pl, d) : { off: 0, extra: 0 };
        cost.g = Math.max(0, (printed.g || 0) + (mod.extra || 0) - (mod.off || 0));
        cost.c = (printed.c || []).slice();
      }
    }

    if (!(a && a.free) && isSpellDef83(d)) {
      let disc = 0;
      for (const perm of (this.P(pl).field || [])) {
        const pf = F(C[perm.id]);
        if (pf.l83SpellDiscount && !isBlanked83(this, perm)) {
          disc += Number(pf.l83SpellDiscount || 1);
        }
      }
      if (disc > 0) cost.g = Math.max(0, (cost.g || 0) - disc);
    }

    return cost;
  };

  /* ── 5. Jugabilidad de Mizzix's Mastery (cementerio / Sobrecarga) ── */
  P.playable = function (i, uid) {
    const c = this.P(i).hand.find(x => x.uid === uid);
    if (c && C[c.id] && F(C[c.id]).l83MizzixMastery) {
      if (!this.canAct(i)) return false;
      const d = C[c.id];
      const graveSpells = (this.P(i).grave || []).filter(x => C[x.id] && isSpellDef83(C[x.id]));
      const canNorm = graveSpells.length > 0 && this.payment(i, this.spellCost(i, d, { zone: 'hand', card: c, targets: [], l83Overload: false })) !== null;
      const canOver = this.payment(i, this.spellCost(i, d, { zone: 'hand', card: c, targets: [], l83Overload: true })) !== null;
      return canNorm || canOver;
    }
    return B.playable.apply(this, arguments);
  };

  /* ── 6. Vivi Ornitier: habilidad {0} (sin girar, incluso girada y con mareo, conserva maná sobrante) ── */
  P.manaSources = function (pl, costObj) {
    let out = B.manaSources.apply(this, arguments);
    const vivis = (this.P(pl).field || []).filter(c => F(C[c.id]).l83Vivi && !isBlanked83(this, c));
    if (!vivis.length) return out;
    const viviUids = new Set(vivis.map(v => v.uid));
    out = out.filter(x => !(typeof x.uid === 'number' && viviUids.has(x.uid)) && !(x.card && viviUids.has(x.card.uid) && String(x.uid).startsWith('b2m:')));
    if (this.s.active === pl) {
      for (const v of vivis) {
        if (v.avManaTurn === this.s.turn) continue;
        const n = Math.max(0, this.stats(v).p);
        if (n <= 0) continue;
        const def = { colors: 'MF', n: 'power', tap: false, myTurn: true, oncePerTurn: true };
        for (let k = 0; k < n; k++) {
          out.push({ uid: 'b2m:' + v.uid + ':' + k, colors: 'MF', card: v, def });
        }
      }
    }
    return out;
  };

  P.pay = function (pl, costObj) {
    const plan = this.payment(pl, costObj);
    const viviExtras = [];
    if (Array.isArray(plan)) {
      const counts = {};
      for (const u of plan) {
        if (typeof u === 'string' && u.startsWith('b2m:')) {
          const uid = +u.split(':')[1];
          const c = this.find(uid);
          if (c && F(C[c.id]).l83Vivi) counts[uid] = (counts[uid] || 0) + 1;
        }
      }
      for (const [uidStr, usedCount] of Object.entries(counts)) {
        const c = this.find(+uidStr);
        if (!c) continue;
        const pw = Math.max(0, this.stats(c).p);
        if (pw > usedCount) {
          viviExtras.push({ uid: +uidStr, leftover: pw - usedCount });
        }
      }
    }
    const ok = B.pay.apply(this, arguments);
    if (ok && viviExtras.length) {
      const p = this.P(pl);
      p.manaPool = p.manaPool || {};
      for (const item of viviExtras) {
        p.manaPool.F = (p.manaPool.F || 0) + item.leftover;
        this.emit({ t: 'mana', pl, color: 'F', n: item.leftover });
      }
    }
    return ok;
  };

  P.abilities = function (c) {
    const list = B.abilities.apply(this, arguments);
    if (c && F(C[c.id]).l83Vivi && !isBlanked83(this, c)) {
      list.push({
        kind: 'l83_vivi_mana',
        label: '{0}: Agregar X maná ({M}/{F}) según fuerza',
        cost: { g: 0, c: [] },
        l83ViviMana: true
      });
    }
    return list;
  };

  P.abilityOK = function (c, a, k) {
    if (!c || !a) return B.abilityOK.apply(this, arguments);
    if (a.l83NeedIncub3) {
      if (isBlanked83(this, c)) return false;
      const cnt = Math.max(c.c35Incub || 0, (c.avCounters && c.avCounters.incubation) || 0);
      if (cnt < 3) return false;
      return B.abilityOK.apply(this, arguments);
    }
    if (a.l83ViviMana) {
      if (isBlanked83(this, c)) return false;
      if (this.s.active !== c.pl || c.avManaTurn === this.s.turn) return false;
      if (this.stats(c).p <= 0) return false;
      return this.canInstant(c.pl);
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, ref, k, target, paidCosts) {
    const c = this.current(ref);
    const a = c && this.abilities(c)[k];
    if (c && a && a.l83NeedIncub3) {
      if (!this.abilityOK(c, a, k)) return false;
      if (!this.pay(pl, this.abilityCost(c, a))) return false;
      c.c35Incub = Math.max(0, (c.c35Incub || 0) - 3);
      if (c.avCounters) {
        c.avCounters.incubation = Math.max(0, (c.avCounters.incubation || 0) - 3);
      }
      this.log(C[c.id].name + ': retira 3 contadores de incubación.');
      for (const opItem of (a.ops || [])) {
        this.q.push({ pl, src: c, ops: [Object.assign({}, opItem)], name: C[c.id].name });
      }
      this.flush();
      return true;
    }
    if (c && a && a.l83ViviMana) {
      if (!this.abilityOK(c, a, k)) return false;
      const x = Math.max(0, this.stats(c).p);
      if (x <= 0) return false;
      c.avManaTurn = this.s.turn;
      if (pl !== 0 || this.P(0).ai) {
        const split = bestViviManaChoice83(this, pl, x);
        const pool = this.P(pl).manaPool || (this.P(pl).manaPool = {});
        if (split.M > 0) {
          pool.M = (pool.M || 0) + split.M;
          this.emit({ t: 'mana', pl, color: 'M', n: split.M });
        }
        if (split.F > 0) {
          pool.F = (pool.F || 0) + split.F;
          this.emit({ t: 'mana', pl, color: 'F', n: split.F });
        }
        this.log(C[c.id].name + ' agrega ' + (split.M ? split.M + ' {M} ' : '') + (split.F ? split.F + ' {F}' : '') + '.');
        return true;
      }
      const choices = [];
      for (let m = x; m >= 0; m--) {
        const f = x - m;
        const parts = [];
        if (m > 0) parts.push(m + ' {M}');
        if (f > 0) parts.push(f + ' {F}');
        choices.push({ label: 'Agregar ' + parts.join(' y '), value: { m, f }, score: m === Math.ceil(x / 2) ? 10 : 5 });
      }
      this.ask(pl, C[c.id].name + ' · maná', 'Elige la combinación de ' + x + ' maná {M}/{F}.', { kind: 'l83_vivi_split', pl }, choices);
      return true;
    }
    return B.useAbility.apply(this, arguments);
  };

  /* ── 7. Lanzamiento y elecciones al lanzar ── */
  P.launch = function (pl, a) {
    if (a && a.card && C[a.card.id]) {
      const d = C[a.card.id];
      const f = F(d);

      /* Fire Magic: Escalonado ({0} / +{2} / +{5}) */
      if (f.l83FireMagic && a.l83Tier == null && a.zone !== 'copy') {
        const can1 = this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { l83Tier: 1 }))) !== null;
        const can2 = this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { l83Tier: 2 }))) !== null;
        const can3 = this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { l83Tier: 3 }))) !== null;
        if (!can1 && !can2 && !can3) return false;
        if (pl !== 0 || this.P(0).ai) {
          const foes = this.creatures(1 - pl);
          const maxOppT = foes.reduce((mx, c) => Math.max(mx, this.stats(c).t), 0);
          a.l83Tier = (can3 && maxOppT >= 3) ? 3 : (can2 && maxOppT >= 2) ? 2 : 1;
        } else {
          this.ask(
            pl,
            'Fire Magic · Escalonado',
            'Elige el modo y coste adicional antes de resolver:',
            { kind: 'l83_fire_magic_tier', pl, a },
            [
              { label: 'Fire (+{0}) · 1 daño a cada criatura', value: 1, disabled: !can1, score: 5 },
              { label: 'Fira (+{2}) · 2 daños a cada criatura', value: 2, disabled: !can2, score: 7 },
              { label: 'Firaga (+{5}) · 3 daños a cada criatura', value: 3, disabled: !can3, score: 9 }
            ]
          );
          return true;
        }
      }
      if (a.l83Tier != null) a.card.l83Tier = a.l83Tier;

      /* Mizzix's Mastery: Sobrecarga vs objetivo en cementerio */
      if (f.l83MizzixMastery && a.zone !== 'copy') {
        const graveSpells = (this.P(pl).grave || []).filter(x => C[x.id] && isSpellDef83(C[x.id]));
        if (a.l83Overload == null) {
          const canNorm = graveSpells.length > 0 && this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { l83Overload: false }))) !== null;
          const canOver = !a.free && this.payment(pl, this.spellCost(pl, d, Object.assign({}, a, { l83Overload: true }))) !== null;
          if (!canNorm && !canOver) return false;
          if (pl !== 0 || this.P(0).ai) {
            a.l83Overload = canOver && graveSpells.length >= 2 ? true : !canNorm;
          } else if (canNorm && canOver) {
            this.ask(
              pl,
              "Mizzix's Mastery · modo",
              'Elige lanzar normal (1 objetivo) o con Sobrecarga {5}{F}{F}{F} (cada uno).',
              { kind: 'l83_mizzix_mode', pl, a },
              [
                { label: 'Normal ({3}{F}) · 1 instantáneo/conjuro objetivo', value: false, score: 6 },
                { label: 'Sobrecarga ({5}{F}{F}{F}) · todos en tu cementerio', value: true, score: 10 }
              ]
            );
            return true;
          } else {
            a.l83Overload = !!canOver;
          }
        }
        if (!a.l83Overload && a.l83MizzixTargetUid == null) {
          if (!graveSpells.length) return false;
          if (pl !== 0 || this.P(0).ai || graveSpells.length === 1) {
            const best = graveSpells.slice().sort((x, y) => parseCost(C[y.id].cost || '').mv - parseCost(C[x.id].cost || '').mv)[0];
            a.l83MizzixTargetUid = best.uid;
          } else {
            this.ask(
              pl,
              "Mizzix's Mastery · objetivo",
              'Elige la carta objetivo de instantáneo o conjuro en tu cementerio.',
              { kind: 'l83_mizzix_target', pl, a },
              graveSpells.map(x => ({
                label: C[x.id].name,
                id: x.id,
                value: x.uid,
                score: 5 + (parseCost(C[x.id].cost || '').mv || 0)
              }))
            );
            return true;
          }
        }
        a.card.l83Overload = !!a.l83Overload;
        if (a.l83MizzixTargetUid != null) a.card.l83MizzixTargetUid = a.l83MizzixTargetUid;
      }

      /* Will of the Jeskai: elegir 1 modo (o ambos si controlas comandante al lanzar) */
      if (f.l83WillJeskai && a.l83JeskaiMode == null && a.zone !== 'copy') {
        const hasCmd = controlsCommander83(this, pl);
        if (pl !== 0 || this.P(0).ai) {
          const hasGraveSpell = (this.P(pl).grave || []).some(gc => C[gc.id] && isSpellDef83(C[gc.id]));
          a.l83JeskaiMode = hasCmd ? 'both' : (hasGraveSpell ? 'fb' : 'wheel');
        } else {
          const opts = [
            { label: 'Cada jugador puede descartar su mano y robar 5', value: 'wheel', score: 6 },
            { label: 'Retrospectiva a tus instantáneos/conjuros en cementerio', value: 'fb', score: 8 }
          ];
          if (hasCmd) {
            opts.unshift({ label: 'Comandante en campo · elegir AMBOS modos', value: 'both', score: 12 });
          }
          this.ask(
            pl,
            'Will of the Jeskai',
            hasCmd ? 'Controlas un comandante: puedes elegir uno o ambos modos.' : 'Elige un modo:',
            { kind: 'l83_jeskai_mode', pl, a },
            opts
          );
          return true;
        }
      }
      if (a.l83JeskaiMode != null) a.card.l83JeskaiMode = a.l83JeskaiMode;

      /* Prismari Charm: modo 1 permite elegir 1 o 2 objetivos cualesquiera ('any') al lanzar */
      if (f.l83PrismariCharm && a.mode === 1 && !a.l83PrismariTargets) {
        const list = this.legal(pl, { tg: 'any' }, 0, []);
        if (!list.length) return false;
        if (pl !== 0 || this.P(0).ai) {
          const oppCr = list
            .filter(u => typeof u === 'number' && this.find(u) && this.find(u).pl !== pl)
            .sort((x, y) => this.stats(this.find(x)).t - this.stats(this.find(y)).t);
          const picks = [];
          for (const u of oppCr) {
            if (picks.length < 2) picks.push(u);
          }
          if (picks.length < 2 && list.includes('P' + (1 - pl))) picks.push('P' + (1 - pl));
          if (!picks.length) picks.push(list[0]);
          a.l83PrismariTargets = picks;
        } else {
          this.ask(
            pl,
            'Prismari Charm · objetivo 1/2',
            'Elige el primer objetivo cualquiera para hacer 1 punto de daño.',
            { kind: 'l83_prismari_t1', pl, a },
            this.targetChoices(pl, list, false)
          );
          return true;
        }
      }
      if (a.l83PrismariTargets) {
        a.card.l83PrismariTargets = a.l83PrismariTargets.slice();
      }

      if (a.l83GaleCast) {
        a.l83ExileOnGrave = true;
      }

      const finalCost = this.spellCost(pl, d, a);
      a.l83ManaSpent = (finalCost.g || 0) + (finalCost.c ? finalCost.c.length : 0);
    }

    const r = B.launch.apply(this, arguments);
    if (r && a && a.l83PrismariTargets && Array.isArray(a.wards)) {
      for (const uid of a.l83PrismariTargets) {
        if (this.wardFor && this.wardFor(pl, uid) && !a.wards.includes(uid)) {
          a.wards.push(uid);
        }
      }
    }
    return r;
  };

  /* ── 8. Salida de pila: Mizzix's Mastery se exilia, copias lanzadas se desvanecen, Gale exilia al ir al cementerio ── */
  P.sendSpellAway = function (a, countered) {
    if (a && a.l83CastCopy) {
      if (countered) {
        this.emit({ t: 'counter', pl: a.pl, id: a.card.id, uid: a.card.uid });
        this.log(C[a.card.id].name + ' es contrarrestado.');
      }
      return;
    }
    if (a && a.card && a.l83ExileOnGrave) {
      const pl = a.card.owner == null ? a.pl : a.card.owner;
      const owner = this.P(pl);
      owner.exile.push({ uid: a.card.uid, id: a.card.id, owner: a.card.owner == null ? pl : a.card.owner });
      this.emit({ t: 'exile', pl, uid: a.card.uid, id: a.card.id });
      if (countered) {
        this.emit({ t: 'counter', pl: a.pl, id: a.card.id, uid: a.card.uid });
        this.log(C[a.card.id].name + ' es contrarrestado y exiliado.');
      }
      return;
    }
    if (a && a.card && a.card.id === 'mox41_mizzix_s_mastery' && !countered && !a.b2copy && !a.l83CastCopy && a.zone !== 'copy') {
      const pl = a.card.owner == null ? a.pl : a.card.owner;
      const owner = this.P(pl);
      owner.exile.push({ uid: a.card.uid, id: a.card.id, owner: a.card.owner == null ? pl : a.card.owner });
      this.emit({ t: 'exile', pl, uid: a.card.uid, id: a.card.id });
      this.log("Mizzix's Mastery se exilia tras resolverse.");
      return;
    }
    return B.sendSpellAway.apply(this, arguments);
  };

  /* ── 9. Disparadores al lanzar y copiar (Magecraft, Veyran, Rionya, Gale, Vivi, C14) ── */
  P.afterCast = function (pl, a, ctx) {
    const qStart = (this.q && this.q.length) || 0;
    const stackStart = (this.s.stack && this.s.stack.length) || 0;
    const prevSuppress = this._l83SuppressCoruscation035;
    this._l83SuppressCoruscation035 = true;
    let r;
    try {
      r = B.afterCast.apply(this, arguments);
    } finally {
      this._l83SuppressCoruscation035 = prevSuppress;
    }

    const card = a && (a.card || a);
    const d = card && C[card.id];
    if (!d) return r;

    const isCopy = !!(a.b2copy || a.l79Copy);
    const isSpell = isSpellDef83(d);
    const isNonCr = d.type !== 'creature' && d.type !== 'land';
    const isOtter = MR.hasSubtype(d, 'Nutria');

    /* Vivi Ornitier (b3_azul_rojo_12): NO dispara al copiar un hechizo, solo al lanzar. */
    if (isCopy && this.q && this.q.length > qStart) {
      const kept = this.q.slice(0, qStart);
      for (const item of this.q.slice(qStart)) {
        if (item && item.src && item.src.id === 'b3_azul_rojo_12') continue;
        kept.push(item);
      }
      this.q = kept;
    }

    /* Propaga metadatos 083 a cualquier copia recién puesta en la pila (Galvanic Iteration / Demonstrate). */
    const pushedStack = (this.s.stack || []).slice(stackStart);
    for (const cp of pushedStack) {
      if (!cp || !cp.b2copy) continue;
      if (a.l83Tier != null) { cp.l83Tier = a.l83Tier; if (cp.card) cp.card.l83Tier = a.l83Tier; }
      if (a.l83JeskaiMode != null) { cp.l83JeskaiMode = a.l83JeskaiMode; if (cp.card) cp.card.l83JeskaiMode = a.l83JeskaiMode; }
      if (a.l83PrismariTargets) {
        cp.l83PrismariTargets = a.l83PrismariTargets.slice();
        if (cp.card) cp.card.l83PrismariTargets = a.l83PrismariTargets.slice();
      }
      if (a.l83Overload != null) { cp.l83Overload = a.l83Overload; if (cp.card) cp.card.l83Overload = a.l83Overload; }
      if (a.l83MizzixTargetUid != null) { cp.l83MizzixTargetUid = a.l83MizzixTargetUid; if (cp.card) cp.card.l83MizzixTargetUid = a.l83MizzixTargetUid; }
    }

    if (!isCopy) {
      if (isSpell) {
        this.s.l83InstSorcCastTurn = this.s.l83InstSorcCastTurn || {};
        const key = this.s.turn + ':' + pl;
        this.s.l83InstSorcCastTurn[key] = (this.s.l83InstSorcCastTurn[key] || 0) + 1;
      }

      const field = (this.P(pl).field || []).slice();
      if (isNonCr) {
        for (const s of field) {
          if (s.uid === card.uid || isBlanked83(this, s)) continue;
          const sf = F(C[s.id]);
          if (sf.l83ThirdPathIcono) {
            this.q.push({ pl, src: s, ops: [{ k: 'token', id: 'b3t_artsoldier', n: 1 }], name: C[s.id].name });
          }
          if (sf.l83Prowess) {
            this.q.push({ pl, src: s, ops: [{ k: 'pump', w: 't', p: 1, t: 1 }], targets: [s.uid], name: C[s.id].name });
          }
          if (sf.l83Coruscation) {
            this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'l83PingOpp', n: 1 }], name: C[s.id].name });
          }
        }
      }

      if (isNonCr || isOtter) {
        for (const s of field) {
          if (s.uid === card.uid || isBlanked83(this, s)) continue;
          if (F(C[s.id]).l83Harnesser && s.l83HarnesserTurn !== this.s.turn && (this.P(pl).lib || []).length > 0) {
            s.l83HarnesserTurn = this.s.turn;
            this.q.push({
              pl,
              src: s,
              ops: [{ k: 'mech', a: 'l83HarnesserAsk', srcUid: s.uid }],
              name: C[s.id].name,
              l83OncePerTurn: true
            });
          }
        }
      }

      if (isSpell) {
        const spellMv = (parseCost(d.cost || '').mv || 0) + (a.x || 0);
        const spent = a.l83ManaSpent != null ? a.l83ManaSpent : spellMv;
        for (const s of field) {
          if (s.uid === card.uid || isBlanked83(this, s)) continue;
          const sf = F(C[s.id]);
          if (sf.l83FieryInscription) {
            this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'l83PingOpp', n: 2 }], name: C[s.id].name });
          }
          if (sf.l83MuseSeeker) {
            this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'l83MuseSeekerTrig', spent }], name: C[s.id].name });
          }
          if (sf.l83CalderaPyremaw && canTargetPlayer83(this, pl, 1 - pl)) {
            this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'l83CalderaResolve' }], targets: ['P' + (1 - pl)], name: C[s.id].name });
          }
          if (sf.l83Electro) {
            this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'l83AddRed', n: 1 }], name: C[s.id].name });
          }
          if (sf.l83PrismariPianist) {
            this.q.push({ pl, src: s, ops: [{ k: 'token', id: 'token_elemental_11_ur', n: spellMv >= 5 ? 3 : 1 }], name: C[s.id].name });
          }
          if (sf.l83Gale && a.zone === 'hand' && !a.l83GaleCast) {
            const otherType = d.type === 'instant' ? 'sorcery' : 'instant';
            this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'l83GaleTrigger', otherType }], name: C[s.id].name });
          }
          if (sf.l83Magecraft) {
            const ops = magecraftOps83(sf.l83Magecraft);
            if (ops) {
              this.q.push({
                pl,
                src: s,
                ops: ops.map(x => Object.assign({}, x)),
                targets: sf.l83Magecraft === 'veyranPump' ? [s.uid] : undefined,
                name: C[s.id].name
              });
            }
          }
        }

        /* Veyran: duplica TODAS las habilidades disparadas de permanentes tuyos que dispararon al lanzar un inst/conj. */
        const veyrans = field.filter(x => F(C[x.id]).l83Veyran && !isBlanked83(this, x)).length;
        if (veyrans > 0 && this.q && this.q.length > qStart) {
          const added = this.q.slice(qStart);
          for (const item of added) {
            if (!item || item.pl !== pl || item.l83OncePerTurn || item.l83NoVeyranDouble) continue;
            if (!item.src || item.src.uid == null || !this.find(item.src.uid)) continue;
            for (let vk = 0; vk < veyrans; vk++) {
              const dup = Object.assign({}, item);
              if (Array.isArray(item.ops)) dup.ops = item.ops.map(op => Object.assign({}, op));
              if (Array.isArray(item.targets)) dup.targets = item.targets.slice();
              this.q.push(dup);
            }
          }
        }
      }
    } else if (isSpell) {
      /* Copia lanzada vía launch() (p. ej. Mizzix's Mastery). */
      enqueueMagecraft83(this, pl, 1);
    }

    /* Copias puestas directamente en pila por Galvanic Iteration / Demonstrate. */
    for (const cp of pushedStack) {
      if (cp && cp.b2copy && cp.card && isSpellDef83(C[cp.card.id])) {
        enqueueMagecraft83(this, cp.pl, 1);
      }
    }

    return r;
  };

  /* ── 10. Daño al jugador: suprime ping 035 de Coruscation y dispara Thor (no combate, opcional, sin tope 4) ── */
  P.damageToPlayer = function (targetPl, n, fromPl, src) {
    if (this._l83SuppressCoruscation035 && src && (src.id === 'mox41_c14_coruscation_mage' || src.id === 'token_coruscation_mage')) {
      return 0;
    }
    const dealt = B.damageToPlayer.apply(this, arguments);
    const amt = dealt > 0 ? dealt : n;
    if (amt > 0 && !this._b2Combat && fromPl != null && targetPl === 1 - fromPl && !this._l83ThorGuard) {
      const thors = (this.P(fromPl).field || []).filter(c => F(C[c.id]).l83ThorMidgard && !isBlanked83(this, c));
      for (const th of thors) {
        this.q.push({
          pl: fromPl,
          src: th,
          ops: [{ k: 'mech', a: 'l83ThorAsk', n: amt }],
          name: C[th.id].name
        });
      }
    }
    return dealt;
  };

  /* ── 11. Eventos de combate: Drake Hatcher (incubación por daño real a un jugador) ── */
  P.emit = function (e) {
    const r = B.emit.apply(this, arguments);
    if (e && e.t === 'strikes' && Array.isArray(e.hits)) {
      for (const h of e.hits) {
        if (!h || h.pl == null || !(h.n > 0)) continue;
        const c = this.find(h.from);
        if (c && F(C[c.id]).l83DrakeHatcher && !isBlanked83(this, c)) {
          this.q.push({
            pl: c.pl,
            src: c,
            ops: [{ k: 'mech', a: 'l83DrakeIncubate', n: h.n }],
            name: C[c.id].name
          });
        }
      }
    }
    return r;
  };

  /* ── 12. Salida del campo: Electro (morir, sacrificio, rebote, exilio) ── */
  P.b2Left = function (c, pl) {
    const r = B.b2Left.apply(this, arguments);
    triggerElectroLtb83(this, c, pl);
    return r;
  };

  P.exilePermanent = function (c, src) {
    const cur = this.current(c);
    const r = B.exilePermanent.apply(this, arguments);
    if (cur && !this.current(cur)) {
      triggerElectroLtb83(this, cur, cur.pl);
    }
    return r;
  };

  /* ── 13. Fin del turno: exilia tokens creados por Rionya vía exileFromPlay ── */
  if (MR.END_STAGES) {
    MR.END_STAGES.push({
      id: 'l83-end',
      order: 29,
      run: function () {
        for (const pl of [0, 1]) {
          const doomed = (this.P(pl).field || []).filter(c => c.l83ExileEnd != null && c.l83ExileEnd <= this.s.turn);
          for (const c of doomed) {
            if (this.exileFromPlay) {
              this.exileFromPlay(c);
            } else {
              const p = this.P(pl);
              p.field = p.field.filter(x => x.uid !== c.uid);
              this.emit({ t: 'exile', pl, uid: c.uid, id: c.id });
            }
          }
        }
      }
    });
  }

  /* ── 14. extraOp: Rionya al comienzo del combate ── */
  P.extraOp = function (o, ctx) {
    if (o && o.k === 'col' && o.a === 'l83_rionya_combat') {
      const pl = ctx.pl;
      const src = ctx.src && this.current(ctx.src);
      if (!src || isBlanked83(this, src)) return;
      const others = this.creatures(pl).filter(x => x.uid !== src.uid && !this.kw(x, 'shroud'));
      if (!others.length) return;
      const cnt = 1 + ((this.s.l83InstSorcCastTurn && this.s.l83InstSorcCastTurn[this.s.turn + ':' + pl]) || 0);
      const makeCopies = target => {
        if (!target) return;
        const made = this.copyTokens(pl, target, cnt) || [];
        for (const m of made) {
          if (!m.tkw.includes('haste')) m.tkw.push('haste');
          m.l83ExileEnd = this.s.turn;
        }
        this.log('Rionya crea ' + made.length + ' copia(s) con prisa de ' + C[target.id].name + '.');
      };
      if (pl !== 0 || this.P(0).ai || others.length === 1) {
        const best = others.slice().sort((a, b) => this.stats(b).p - this.stats(a).p)[0];
        makeCopies(best);
        return;
      }
      this.ask(
        pl,
        'Rionya, Fire Dancer',
        'Elige otra criatura objetivo que controlas para crear ' + cnt + ' copia(s) con prisa.',
        { kind: 'l83_rionya_target', pl, cnt },
        this.targetChoices(pl, others.map(x => x.uid), true)
      );
      return;
    }
    return B.extraOp.apply(this, arguments);
  };

  /* ── 15. P.op + AV ops: Magecraft en Tormenta + operaciones C14 ── */
  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && (o.a === 'l82GrapeshotCopies' || o.a === 'l82HazeCopies') && o.count > 0 && ctx) {
      enqueueMagecraft83(this, ctx.pl, o.count);
    }
    return B.op.apply(this, arguments);
  };

  function resolveAshlingBonus83(g, pl, src, cnt) {
    if (cnt === 2) {
      g.damageToPlayer(1 - pl, 2, pl, src);
      for (const foe of g.creatures(1 - pl).slice()) {
        g.hurt(foe, 2, false, pl, src);
      }
      g.log('Ashling, Flame Dancer (2.ª resolución): 2 daños al rival y sus criaturas.');
    } else if (cnt === 3) {
      g.poolMana(pl, 'F', 4);
      g.log('Ashling, Flame Dancer (3.ª resolución): agrega {F}{F}{F}{F}.');
    }
  }

  function offerNextMizzixCopy83(g, pl, list) {
    if (!list || !list.length) {
      delete g.s.l83MizzixQueue;
      return;
    }
    const item = list[0];
    const rest = list.slice(1);
    const cd = C[item.id];
    const castNow = () => {
      g.launch(pl, {
        card: g.mk(item.id),
        zone: 'copy',
        targets: [],
        free: true,
        l83CastCopy: true,
        via: "Mizzix's Mastery"
      });
    };
    if (pl !== 0 || g.P(0).ai) {
      if (rest.length) g.s.l83MizzixQueue = { pl, list: rest };
      else delete g.s.l83MizzixQueue;
      castNow();
      if (!g.s.pending && g.s.l83MizzixQueue) {
        const q = g.s.l83MizzixQueue;
        delete g.s.l83MizzixQueue;
        offerNextMizzixCopy83(g, q.pl, q.list);
      }
      return;
    }
    if (rest.length) g.s.l83MizzixQueue = { pl, list: rest };
    else delete g.s.l83MizzixQueue;
    g.ask(
      pl,
      "Mizzix's Mastery · copia exiliada",
      '¿Quieres lanzar la copia gratis de ' + (cd ? cd.name : item.id) + '?',
      { kind: 'l83_mizzix_cast_opt', pl, item },
      [
        { label: 'Lanzar copia gratis · ' + (cd ? cd.name : item.id), id: item.id, value: true, score: 10 },
        { label: 'No lanzar', value: false, score: 0 }
      ]
    );
  }

  P.continueAfterChoice = function () {
    const r = B.continueAfterChoice ? B.continueAfterChoice.apply(this, arguments) : undefined;
    if (!this.s.pending && this.s.winner === null && !(this.s.stack && this.s.stack.length) && this.s.l83MizzixQueue && Array.isArray(this.s.l83MizzixQueue.list) && this.s.l83MizzixQueue.list.length) {
      const q = this.s.l83MizzixQueue;
      delete this.s.l83MizzixQueue;
      offerNextMizzixCopy83(this, q.pl, q.list);
    }
    return r;
  };

  function runWillJeskaiWheelNext83(g, casterPl, order, idx, thenFlashback) {
    while (idx < order.length) {
      const pp = order[idx];
      const p = g.P(pp);
      if (pp !== 0 || g.P(0).ai) {
        if ((p.hand || []).length < 5 && (p.lib || []).length >= 7) {
          while (p.hand.length) {
            const dc = p.hand.pop();
            p.grave.push(dc);
            g.emit({ t: 'discard', pl: pp, uid: dc.uid, id: dc.id });
          }
          g.draw(pp, 5);
        }
        idx++;
        continue;
      }
      g.ask(
        0,
        'Will of the Jeskai · rueda',
        '¿Descartar tu mano actual (' + (p.hand || []).length + ' carta(s)) y robar 5 cartas?',
        { kind: 'l83_jeskai_wheel', casterPl, order, idx, thenFlashback },
        [
          { label: 'Descartar mano y robar 5 cartas', value: true, score: 7 },
          { label: 'Conservar mi mano', value: false, score: 2 }
        ]
      );
      return;
    }
    if (thenFlashback) {
      const p = g.P(casterPl);
      const perm = p.gravePermissions || (p.gravePermissions = {});
      for (const gc of (p.grave || [])) {
        if (C[gc.id] && isSpellDef83(C[gc.id])) {
          perm[gc.uid] = { turn: g.s.turn, flashback: true, flashbackManaCost: true };
        }
      }
      g.log('Will of the Jeskai otorga retrospectiva a tus instantáneos y conjuros en cementerio.');
    }
  }

  function askPrismariSurveilStep83(g, pl, state) {
    if (state.i >= state.cards.length) {
      for (let k = state.top.length - 1; k >= 0; k--) {
        g.P(pl).lib.unshift(state.top[k]);
      }
      g.draw(pl, 1);
      return;
    }
    const card = state.cards[state.i];
    const d = C[card.id];
    g.ask(
      pl,
      'Prismari Charm · Vigilar ' + state.cards.length + ' (' + (state.i + 1) + '/' + state.cards.length + ')',
      'Deja ' + d.name + ' arriba de la biblioteca o ponla en tu cementerio.',
      { kind: 'l83_prismari_surveil', pl, state },
      [
        { label: 'Dejar arriba · ' + d.name, id: card.id, value: 'top', score: 5 },
        { label: 'Al cementerio · ' + d.name, id: card.id, value: 'mill', score: 4 }
      ]
    );
  }

  Object.assign(AV, {
    l83PingOpp(o, ctx) {
      this.damageToPlayer(1 - ctx.pl, o.n || 1, ctx.pl, ctx.src);
    },
    l83AddRed(o, ctx) {
      this.poolMana(ctx.pl, 'F', o.n || 1);
    },
    l83HarnesserAsk(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      if (!p.lib.length) return;
      const doExile = () => {
        const top = p.lib.shift();
        if (!top) return;
        top.playPl = pl;
        top.playUntil = g.s.turn;
        top.owner = top.owner == null ? pl : top.owner;
        p.exile = p.exile || [];
        p.exile.push(top);
        g.emit({ t: 'exile', pl, uid: top.uid, id: top.id });
        g.log('Harnesser of Storms exilia ' + C[top.id].name + ' (jugable este turno).');
      };
      if (pl !== 0 || g.P(0).ai) {
        if (p.lib.length >= 3) doExile();
        return;
      }
      g.ask(
        pl,
        'Harnesser of Storms',
        '¿Quieres exiliar la primera carta de tu biblioteca? Podrás jugarla este turno.',
        { kind: 'l83_harnesser_exile', pl },
        [
          { label: 'Exiliar la primera carta', value: true, score: 8 },
          { label: 'No exiliar', value: false, score: 1 }
        ]
      );
    },
    l83FireMagicResolve(o, ctx) {
      const g = this, pl = ctx.pl;
      const tier = (ctx.src && ctx.src.l83Tier) || 1;
      for (const pp of [0, 1]) {
        for (const c of g.creatures(pp).slice()) {
          g.hurt(c, tier, false, pl, ctx.src);
        }
      }
    },
    l83PrismariSurveilDraw(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const taken = p.lib.splice(0, Math.min(2, p.lib.length));
      if (!taken.length) {
        g.draw(pl, 1);
        return;
      }
      if (pl !== 0 || g.P(0).ai) {
        const keep = [];
        for (const card of taken) {
          if (C[card.id] && C[card.id].type === 'land' && g.lands(pl).length >= 5) {
            p.grave.push(card);
            g.emit({ t: 'mill', pl, ids: [card.id] });
          } else {
            keep.push(card);
          }
        }
        for (let k = keep.length - 1; k >= 0; k--) p.lib.unshift(keep[k]);
        g.draw(pl, 1);
        return;
      }
      askPrismariSurveilStep83(g, pl, { i: 0, cards: taken, top: [] });
    },
    l83PrismariPingResolve(o, ctx) {
      const g = this, pl = ctx.pl;
      const raw = (ctx.src && ctx.src.l83PrismariTargets) || (ctx.targets || []);
      const valid = raw.filter(u => canTargetPermOrPlayer83(g, pl, u));
      if (!valid.length) return;
      g.crime(pl, valid);
      for (const u of valid) {
        if (typeof u === 'string' && /^P[01]$/.test(u)) {
          g.damageToPlayer(+u[1], 1, pl, ctx.src);
        } else {
          const t = g.find(u);
          if (t) g.hurt(t, 1, false, pl, ctx.src);
        }
      }
    },
    l83MuseSeekerTrig(o, ctx) {
      const g = this, pl = ctx.pl;
      g.draw(pl, 1);
      if (g.s.winner !== null) return;
      if ((o.spent || 0) < 5 && g.P(pl).hand.length > 0) {
        if (pl === 0 && !g.P(0).ai) {
          g.askDiscard(0, { kind: 'discard_only' });
        } else {
          const uid = lowestValueHandUid83(g, pl);
          if (uid != null) g.discard(pl, uid, true);
        }
      }
    },
    l83MizzixResolve(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const overloaded = !!(ctx.src && ctx.src.l83Overload);
      if (!overloaded) {
        const tUid = (ctx.src && ctx.src.l83MizzixTargetUid != null) ? ctx.src.l83MizzixTargetUid : (ctx.targets || [])[0];
        const ix = p.grave.findIndex(x => x.uid === tUid && C[x.id] && isSpellDef83(C[x.id]));
        if (ix < 0) return;
        const [ex] = p.grave.splice(ix, 1);
        p.exile.push(ex);
        g.emit({ t: 'exile', pl, uid: ex.uid, id: ex.id });
        offerNextMizzixCopy83(g, pl, [{ uid: ex.uid, id: ex.id }]);
        return;
      }
      const toExile = [];
      const keepGrave = [];
      for (const gc of p.grave) {
        if (C[gc.id] && isSpellDef83(C[gc.id])) toExile.push(gc);
        else keepGrave.push(gc);
      }
      if (!toExile.length) return;
      p.grave = keepGrave;
      for (const ex of toExile) {
        p.exile.push(ex);
        g.emit({ t: 'exile', pl, uid: ex.uid, id: ex.id });
      }
      offerNextMizzixCopy83(g, pl, toExile.map(ex => ({ uid: ex.uid, id: ex.id })));
    },
    l83GaleTrigger(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const cands = (p.grave || []).filter(gc => {
        const cd = C[gc.id];
        if (!cd || cd.type !== o.otherType) return false;
        const sp = g.specs ? g.specs(cd) : [];
        if (sp.length && !(g.optionalTargets && g.optionalTargets(cd)) && !(g.legal(pl, cd, 0, []).length)) return false;
        return g.payment(pl, g.spellCost(pl, cd, { zone: 'grave', card: gc, targets: [] })) !== null;
      });
      if (!cands.length) return;
      const castFromGrave = uid => {
        const gc = p.grave.find(x => x.uid === uid);
        if (!gc) return;
        g.launch(pl, { card: gc, zone: 'grave', targets: [], l83GaleCast: true, l83ExileOnGrave: true });
      };
      if (pl !== 0 || g.P(0).ai) {
        const best = cands.slice().sort((x, y) => parseCost(C[y.id].cost || '').mv - parseCost(C[x.id].cost || '').mv)[0];
        castFromGrave(best.uid);
        return;
      }
      g.ask(
        pl,
        'Gale, Waterdeep Prodigy',
        'Puedes lanzar hasta una carta objetivo de tipo ' + (o.otherType === 'sorcery' ? 'conjuro' : 'instantáneo') + ' desde tu cementerio (se exiliará en lugar de ir al cementerio).',
        { kind: 'l83_gale_pick', pl },
        cands.map(gc => ({
          label: 'Lanzar ' + C[gc.id].name,
          id: gc.id,
          value: gc.uid,
          score: 8 + (parseCost(C[gc.id].cost || '').mv || 0)
        })).concat([{ label: 'No lanzar ninguna', value: null, score: 0 }])
      );
    },
    l83AshlingResolve(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = ctx.src && g.current(ctx.src);
      const srcKey = g.s.turn + ':' + (src ? src.uid : (ctx.src ? ctx.src.uid : 'ash'));
      g.s.l83AshlingRes = g.s.l83AshlingRes || {};
      g.s.l83AshlingRes[srcKey] = (g.s.l83AshlingRes[srcKey] || 0) + 1;
      const resCount = g.s.l83AshlingRes[srcKey];

      if ((p.hand || []).length > 0) {
        if (pl === 0 && !g.P(0).ai) {
          g.ask(
            pl,
            'Ashling, Flame Dancer · descartar',
            'Descarta 1 carta y luego roba 1 carta.',
            { kind: 'l83_ashling_discard', pl, srcUid: src ? src.uid : null, resCount },
            p.hand.map(c => ({
              label: 'Descartar ' + C[c.id].name,
              id: c.id,
              value: c.uid,
              score: -(parseCost(C[c.id].cost || '').mv || 1)
            }))
          );
          return;
        }
        const uid = lowestValueHandUid83(g, pl);
        if (uid != null) g.discard(pl, uid, true);
      }
      g.draw(pl, 1);
      resolveAshlingBonus83(g, pl, src, resCount);
    },
    l83DrakeIncubate(o, ctx) {
      const g = this, src = ctx.src && g.current(ctx.src);
      if (!src) return;
      const amt = Math.max(0, o.n || 0);
      if (amt <= 0) return;
      src.c35Incub = (src.c35Incub || 0) + amt;
      src.avCounters = src.avCounters || {};
      src.avCounters.incubation = src.c35Incub;
      g.log('Drake Hatcher recibe ' + amt + ' contador(es) de incubación (total: ' + src.c35Incub + ').');
    },
    l83CalderaResolve(o, ctx) {
      const g = this, pl = ctx.pl;
      if (!canTargetPlayer83(g, pl, 1 - pl)) return;
      g.crime(pl, ['P' + (1 - pl)]);
      const cp = ctx.src && g.current(ctx.src);
      if (cp) g.addCounters(cp, 1);
      const pw = Math.max(0, cp ? g.stats(cp).p : (ctx.src && C[ctx.src.id] ? C[ctx.src.id].p + 1 : 0));
      if (pw > 0) g.damageToPlayer(1 - pl, pw, pl, cp || ctx.src);
    },
    l83WillJeskaiResolve(o, ctx) {
      const g = this, pl = ctx.pl;
      const mode = (ctx.src && ctx.src.l83JeskaiMode) || 'both';
      if (mode === 'wheel' || mode === 'both') {
        runWillJeskaiWheelNext83(g, pl, [pl, 1 - pl], 0, mode === 'both');
        return;
      }
      const p = g.P(pl);
      const perm = p.gravePermissions || (p.gravePermissions = {});
      for (const gc of (p.grave || [])) {
        if (C[gc.id] && isSpellDef83(C[gc.id])) {
          perm[gc.uid] = { turn: g.s.turn, flashback: true, flashbackManaCost: true };
        }
      }
      g.log('Will of the Jeskai otorga retrospectiva a tus instantáneos y conjuros en cementerio.');
    },
    l83GrantFlashbackTarget(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const uid = (ctx.targets || [])[0];
      const gc = uid != null && (p.grave || []).find(x => x.uid === uid && C[x.id] && isSpellDef83(C[x.id]));
      if (!gc) return;
      const perm = p.gravePermissions || (p.gravePermissions = {});
      perm[gc.uid] = { turn: g.s.turn, flashback: true, flashbackManaCost: true };
      g.log(C[gc.id].name + ' gana retrospectiva por su coste de maná hasta el final del turno.');
    },
    l83ElectroLtb(o, ctx) {
      const g = this, pl = ctx.pl;
      const availSources = g.manaSources(pl, { g: 0, c: [] }).length;
      let maxX = 0;
      for (let x = availSources; x >= 1; x--) {
        if (g.payment(pl, { g: x, c: [] }) !== null) { maxX = x; break; }
      }
      if (maxX <= 0) return;
      if (pl !== 0 || g.P(0).ai) {
        if (canTargetPlayer83(g, pl, 1 - pl) && g.pay(pl, { g: maxX, c: [] })) {
          g.crime(pl, ['P' + (1 - pl)]);
          g.damageToPlayer(1 - pl, maxX, pl, ctx.src);
        }
        return;
      }
      const legalPlayers = g.legal(pl, { tg: 'player' }, 0, []);
      if (!legalPlayers.length) return;
      const choices = [{ label: 'No pagar', value: 0, score: 0 }];
      for (let x = 1; x <= maxX; x++) {
        choices.push({ label: 'Pagar {' + x + '} -> ' + x + ' daños al jugador objetivo', value: x, score: 5 + x });
      }
      g.ask(
        pl,
        'Electro, Assaulting Battery',
        'Puedes pagar {X} para hacer X daños al jugador objetivo.',
        { kind: 'l83_electro_x', pl, srcRef: ctx.src ? { uid: ctx.src.uid, id: ctx.src.id, instance: ctx.src.instance, pl: ctx.src.pl != null ? ctx.src.pl : pl } : null },
        choices
      );
    },
    l83ThorAsk(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const amt = Math.max(0, o.n || 0);
      if (amt <= 0 || !p.lib.length) return;
      const doExile = () => {
        const cnt = Math.min(amt, p.lib.length);
        g._l83ThorGuard = true;
        try {
          for (let i = 0; i < cnt; i++) {
            const top = p.lib.shift();
            top.playPl = pl;
            top.playUntil = g.s.turn;
            top.owner = top.owner == null ? pl : top.owner;
            p.exile = p.exile || [];
            p.exile.push(top);
            g.emit({ t: 'exile', pl, uid: top.uid, id: top.id });
          }
        } finally {
          g._l83ThorGuard = false;
        }
        if (cnt > 0) g.log('Thor, Guardian of Midgard exilia ' + cnt + ' carta(s) jugables este turno.');
      };
      if (pl !== 0 || g.P(0).ai) {
        if (p.lib.length >= amt + 2) doExile();
        return;
      }
      g.ask(
        pl,
        'Thor, Guardian of Midgard',
        '¿Quieres exiliar ' + Math.min(amt, p.lib.length) + ' carta(s) de la parte superior de tu biblioteca para poder jugarlas este turno?',
        { kind: 'l83_thor_exile', pl, amt },
        [
          { label: 'Exiliar ' + Math.min(amt, p.lib.length) + ' carta(s)', value: true, score: 9 },
          { label: 'No exiliar', value: false, score: 1 }
        ]
      );
    }
  });

  /* ── 16. Resoluciones interactivas l83_* (100 % serializables en JSON) ── */
  P.chooseExtra = function (idx, inner) {
    const q = this.s.pending;
    const act = q && q.type === 'choice' && q.action;
    if (!act || !String(act.kind || '').startsWith('l83_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices && q.choices[idx];
    if (!Number.isInteger(idx) || !ch || ch.disabled) return false;
    this.s.pending = null;
    const v = ch.value;
    const pl = act.pl != null ? act.pl : q.pl;
    const p = this.P(pl);

    switch (act.kind) {
      case 'l83_vivi_split': {
        const pool = p.manaPool || (p.manaPool = {});
        if (v && v.m > 0) {
          pool.M = (pool.M || 0) + v.m;
          this.emit({ t: 'mana', pl, color: 'M', n: v.m });
        }
        if (v && v.f > 0) {
          pool.F = (pool.F || 0) + v.f;
          this.emit({ t: 'mana', pl, color: 'F', n: v.f });
        }
        if (!inner) this.continueAfterChoice();
        return true;
      }
      case 'l83_fire_magic_tier': {
        act.a.l83Tier = v;
        this.launch(pl, act.a);
        return true;
      }
      case 'l83_mizzix_mode': {
        act.a.l83Overload = !!v;
        this.launch(pl, act.a);
        return true;
      }
      case 'l83_mizzix_target': {
        act.a.l83MizzixTargetUid = v;
        this.launch(pl, act.a);
        return true;
      }
      case 'l83_jeskai_mode': {
        act.a.l83JeskaiMode = v;
        this.launch(pl, act.a);
        return true;
      }
      case 'l83_prismari_t1': {
        const picked = v != null ? [v] : [];
        const rest = this.legal(pl, { tg: 'any' }, 0, []).filter(u => !picked.includes(u));
        if (!rest.length) {
          act.a.l83PrismariTargets = picked;
          this.launch(pl, act.a);
          return true;
        }
        this.ask(
          pl,
          'Prismari Charm · objetivo 2/2',
          'Puedes elegir un segundo objetivo distinto (opcional).',
          { kind: 'l83_prismari_t2', pl, a: act.a, first: v },
          this.targetChoices(pl, rest, false).concat([{ label: 'Solo el primer objetivo', value: null, score: 1 }])
        );
        return true;
      }
      case 'l83_prismari_t2': {
        act.a.l83PrismariTargets = v != null ? [act.first, v] : [act.first];
        this.launch(pl, act.a);
        return true;
      }
      case 'l83_harnesser_exile': {
        if (v === true && p.lib.length) {
          const top = p.lib.shift();
          top.playPl = pl;
          top.playUntil = this.s.turn;
          top.owner = top.owner == null ? pl : top.owner;
          p.exile = p.exile || [];
          p.exile.push(top);
          this.emit({ t: 'exile', pl, uid: top.uid, id: top.id });
          this.log('Harnesser of Storms exilia ' + C[top.id].name + ' (jugable este turno).');
        }
        if (!inner) this.continueAfterChoice();
        return true;
      }
      case 'l83_prismari_surveil': {
        const st = act.state;
        const card = st.cards[st.i];
        if (v === 'mill') {
          p.grave.push(card);
          this.emit({ t: 'mill', pl, ids: [card.id] });
        } else {
          st.top.push(card);
        }
        st.i++;
        askPrismariSurveilStep83(this, pl, st);
        return true;
      }
      case 'l83_mizzix_cast_opt': {
        if (v === true && act.item) {
          this.launch(pl, {
            card: this.mk(act.item.id),
            zone: 'copy',
            targets: [],
            free: true,
            l83CastCopy: true,
            via: "Mizzix's Mastery"
          });
        }
        if (!this.s.pending && !(this.s.stack && this.s.stack.length) && this.s.l83MizzixQueue && Array.isArray(this.s.l83MizzixQueue.list) && this.s.l83MizzixQueue.list.length) {
          const qNext = this.s.l83MizzixQueue;
          delete this.s.l83MizzixQueue;
          offerNextMizzixCopy83(this, qNext.pl, qNext.list);
        }
        if (!inner && !this.s.pending) this.continueAfterChoice();
        return true;
      }
      case 'l83_gale_pick': {
        if (v != null) {
          const gc = (p.grave || []).find(x => x.uid === v);
          if (gc) {
            this.launch(pl, { card: gc, zone: 'grave', targets: [], l83GaleCast: true, l83ExileOnGrave: true });
          }
        }
        if (!inner && !this.s.pending) this.continueAfterChoice();
        return true;
      }
      case 'l83_ashling_discard': {
        if (v != null) this.discard(pl, v, true);
        this.draw(pl, 1);
        const src = act.srcUid != null ? this.find(act.srcUid) : null;
        if (this.s.winner === null) {
          resolveAshlingBonus83(this, pl, src, act.resCount);
        }
        if (!inner && !this.s.pending) this.continueAfterChoice();
        return true;
      }
      case 'l83_rionya_target': {
        const target = v != null ? this.find(v) : null;
        if (target) {
          const made = this.copyTokens(pl, target, act.cnt) || [];
          for (const m of made) {
            if (!m.tkw.includes('haste')) m.tkw.push('haste');
            m.l83ExileEnd = this.s.turn;
          }
          this.log('Rionya crea ' + made.length + ' copia(s) con prisa de ' + C[target.id].name + '.');
        }
        if (!inner) this.continueAfterChoice();
        return true;
      }
      case 'l83_jeskai_wheel': {
        if (v === true) {
          const targetPl = act.order[act.idx];
          const tp = this.P(targetPl);
          while (tp.hand.length) {
            const dc = tp.hand.pop();
            tp.grave.push(dc);
            this.emit({ t: 'discard', pl: targetPl, uid: dc.uid, id: dc.id });
          }
          this.draw(targetPl, 5);
        }
        runWillJeskaiWheelNext83(this, act.casterPl, act.order, act.idx + 1, act.thenFlashback);
        if (!inner && !this.s.pending) this.continueAfterChoice();
        return true;
      }
      case 'l83_electro_x': {
        const x = Number(v || 0);
        if (x > 0 && this.pay(pl, { g: x, c: [] })) {
          const legalPlayers = this.legal(pl, { tg: 'player' }, 0, []);
          if (legalPlayers.length === 1) {
            const tpl = +legalPlayers[0][1];
            if (tpl !== pl) this.crime(pl, [legalPlayers[0]]);
            this.damageToPlayer(tpl, x, pl, act.srcRef);
          } else if (legalPlayers.length > 1) {
            this.ask(
              pl,
              'Electro · jugador objetivo',
              'Elige el jugador al que hacer ' + x + ' daño(s).',
              { kind: 'l83_electro_target', pl, x, srcRef: act.srcRef },
              this.targetChoices(pl, legalPlayers, false)
            );
            return true;
          }
        }
        if (!inner) this.continueAfterChoice();
        return true;
      }
      case 'l83_electro_target': {
        if (typeof v === 'string' && /^P[01]$/.test(v)) {
          const tpl = +v[1];
          if (tpl !== pl) this.crime(pl, [v]);
          this.damageToPlayer(tpl, act.x, pl, act.srcRef);
        }
        if (!inner) this.continueAfterChoice();
        return true;
      }
      case 'l83_thor_exile': {
        if (v === true && p.lib.length && act.amt > 0) {
          const cnt = Math.min(act.amt, p.lib.length);
          this._l83ThorGuard = true;
          try {
            for (let i = 0; i < cnt; i++) {
              const top = p.lib.shift();
              top.playPl = pl;
              top.playUntil = this.s.turn;
              top.owner = top.owner == null ? pl : top.owner;
              p.exile = p.exile || [];
              p.exile.push(top);
              this.emit({ t: 'exile', pl, uid: top.uid, id: top.id });
            }
          } finally {
            this._l83ThorGuard = false;
          }
          if (cnt > 0) this.log('Thor, Guardian of Midgard exilia ' + cnt + ' carta(s) jugables este turno.');
        }
        if (!inner) this.continueAfterChoice();
        return true;
      }
    }
    return false;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
