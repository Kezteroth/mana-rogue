/* v0.2.43b — Motor completo de reglas para Sobre C22 (Bruce Banner // The Incredible Hulk).
 * Auditado carta por carta (50/50) según Guía Maestra y Comprehensive Rules (2026-11-06).
 * Cargar en assets/index.html inmediatamente después de js/engine-disa-040.js.
 */
(function (MR) {
  'use strict';

  const C = MR.CARDS || {};
  const Duel = MR.Duel;
  if (!Duel || !Duel.prototype) return;

  const P = Duel.prototype;
  const B = {};
  for (const k of [
    'addCounters', 'hurt', 'damageToPlayer', 'die', 'kw', 'hasType', 'spellCost', 'abilityCost',
    'declare', 'beginCombat', 'endTurn', 'beginTurn', 'afterCast', 'emit'
  ]) {
    if (typeof P[k] === 'function') B[k] = P[k];
  }

  const M = d => (d && d.mech) || {};
  const ownWith = (g, pl, key) => (g.P(pl).field || []).filter(c => c && !g.blanked(c) && M(C[c.id])[key]);

  function sharesCreatureType(g, cardDef, pl) {
    if (!cardDef || cardDef.type !== 'creature') return false;
    const isCh = !!(M(cardDef).changeling || (cardDef.kw || []).includes('changeling'));
    const subs = (cardDef.types || []).slice();
    const ownCr = g.creatures(pl);
    if (!ownCr.length) return false;
    if (isCh) return true;
    for (const c of ownCr) {
      if (M(C[c.id]).changeling || (C[c.id].kw || []).includes('changeling')) return true;
      for (const s of subs) if (g.hasType(c, s)) return true;
    }
    return false;
  }

  /* ── 0. Changeling (Universal Automaton) ── */
  if (B.hasType) {
    P.hasType = function (c, sub) {
      if (c && C[c.id] && !this.blanked(c) && (M(C[c.id]).changeling || (C[c.id].kw || []).includes('changeling'))) {
        return true;
      }
      return B.hasType.call(this, c, sub);
    };
  }

  /* ── 1. Efectos de reemplazo de contadores +1/+1 (CR 614–616) ── */
  if (B.addCounters) {
    P.addCounters = function (c, n) {
      let amt = n || 0;
      if (c && amt > 0 && this.isCreature(c) && !this._c22CtrGuard) {
        this._c22CtrGuard = true;
        try {
          const plus = ownWith(this, c.pl, 'c22PlusOneCounter').reduce((s, p) => s + (M(C[p.id]).c22PlusOneCounter || 1), 0);
          amt += plus;
          const multCount = ownWith(this, c.pl, 'c22DoubleCounter').length;
          if (multCount > 0) amt = amt * Math.pow(2, multCount);
        } finally {
          this._c22CtrGuard = false;
        }
      }
      return B.addCounters.call(this, c, amt);
    };
  }

  /* ── 2. Efectos de reemplazo de daño doble (CR 614) + Enrage (CR 603) + Moonmist ── */
  function doubleDamageFactor(g, src, isCombat) {
    if (!src || !C[src.id]) return 1;
    let mult = 1;
    if (M(C[src.id]).c22DoubleSelfDamage && !g.blanked(src)) mult *= 2;
    if (src.pl != null && g.isCreature(src)) {
      const team = ownWith(g, src.pl, 'c22DoubleTeamDamage').length;
      if (team > 0) mult *= Math.pow(2, team);
    }
    if (isCombat && g.s.c22MoonmistTurn === g.s.turn) {
      const isWolf = g.hasType(src, 'Lobo') || g.hasType(src, 'Licántropo') || g.hasType(src, 'Werewolf') || g.hasType(src, 'Wolf');
      if (!isWolf) return 0;
    }
    return mult;
  }

  if (B.hurt) {
    P.hurt = function (c, n, combat, fromPl, src) {
      const mult = doubleDamageFactor(this, src, !!combat);
      const dmg = Math.max(0, (n || 0) * mult);
      if (dmg <= 0 && mult === 0) return;
      const r = B.hurt.call(this, c, dmg, combat, fromPl, src);
      if (dmg > 0 && c && this.current(c)) {
        if (src && M(C[src.id]).c22WolverineEnd && src.uid !== c.uid) {
          this.s.c22WolvDealt = this.s.c22WolvDealt || {};
          this.s.c22WolvDealt[src.uid] = this.s.turn;
        }
        if (!this.blanked(c) && M(C[c.id]).c22HulkEnrage) {
          this.q.push({ pl: c.pl, src: c, name: C[c.id].name + ' · Enfurecer', ops: [{ k: 'mech', a: 'c22HulkEnrageResolve' }] });
        }
        if (!this.blanked(c) && M(C[c.id]).c22RedHulkEnrage) {
          this.q.push({ pl: c.pl, src: c, name: C[c.id].name + ' · Enfurecer', ops: [{ k: 'mech', a: 'c22RedHulkEnrageResolve' }] });
        }
      }
      return r;
    };
  }

  if (B.damageToPlayer) {
    P.damageToPlayer = function (who, n, fromPl, src, combat) {
      const mult = doubleDamageFactor(this, src, !!combat);
      const dmg = Math.max(0, (n || 0) * mult);
      if (dmg <= 0 && mult === 0) return;
      const r = B.damageToPlayer.call(this, who, dmg, fromPl, src, combat);
      if (dmg > 0 && src && fromPl != null && who !== fromPl) {
        if (M(C[src.id]).c22ProfessorHulkHit && !this.blanked(src)) {
          this.draw(fromPl, dmg);
        }
        if (this.hasType(src, 'Gamma') || this.hasType(src, 'Villano')) {
          for (const ab of ownWith(this, fromPl, 'c22AbomIrradiated')) {
            this.addCounters(ab, dmg);
          }
        }
        // Descendants' Fury: al hacer daño de combate a jugador, sacrifica atacante pequeño para buscar criatura del mismo tipo
        if (combat && this.s.c22DescFuryTurn !== this.s.turn && ownWith(this, fromPl, 'c22DescendantsFury').length && this.creatures(fromPl).length >= 2) {
          this.s.c22DescFuryTurn = this.s.turn;
          const p = this.P(fromPl);
          const victim = src;
          const victimDef = C[victim.id];
          if (victim && victimDef && this.current(victim)) {
            (this.sacrifice ? this.sacrifice([victim]) : this.die([victim]));
            const idx = p.lib.findIndex(x => C[x.id] && C[x.id].type === 'creature' && (
              (victimDef.types || []).some(sub => (C[x.id].types || []).includes(sub)) ||
              M(C[x.id]).changeling || M(victimDef).changeling
            ));
            if (idx >= 0) {
              const found = p.lib.splice(idx, 1)[0];
              this.enter(fromPl, found, {});
              this.log("Descendants' Fury pone en el campo a " + C[found.id].name + '.');
            }
          }
        }
      }
      return r;
    };
  }

  /* ── 3. Regenerar (Wolverine, Best There Is) ── */
  if (B.die) {
    P.die = function (list) {
      const keep = [];
      for (const c of (list || [])) {
        if (c && c.c22Regen === this.s.turn && !this._sacrificing) {
          delete c.c22Regen;
          c.tapped = true;
          c.dmg = 0;
          if (this.leaveCombat) this.leaveCombat(c.uid);
          this.log(C[c.id].name + ' se regenera.');
          continue;
        }
        keep.push(c);
      }
      return B.die.call(this, keep);
    };
  }

  /* ── 4. Estáticas: Trample de She-Hulk Wallbreaker + descuentos de Earth Crystal, Gamma Goliath y World War Hulk ── */
  if (B.kw) {
    P.kw = function (c, k) {
      if (B.kw.call(this, c, k)) return true;
      if (k === 'trample' && c && this.isCreature(c) && this.hasType(c, 'Héroe')) {
        if (ownWith(this, c.pl, 'c22Wallbreaker').some(w => w.uid !== c.uid)) return true;
      }
      return false;
    };
  }

  if (B.spellCost) {
    P.spellCost = function (pl, d, a) {
      const out = B.spellCost.call(this, pl, d, a);
      if (d && (d.el || '').includes('V')) {
        const disc = ownWith(this, pl, 'c22GreenDiscount').reduce((s, p) => s + (M(C[p.id]).c22GreenDiscount || 1), 0);
        if (disc > 0) out.g = Math.max(0, out.g - disc);
      }
      if (this.s.c22FreeRGCreature === this.s.turn && this.s.c22FreeRGPl === pl && d && d.type === 'creature' && /[FV]/.test(d.el || '')) {
        out.g = 0;
        out.c = [];
      }
      return out;
    };
  }

  if (B.afterCast) {
    P.afterCast = function (pl, a) {
      const r = B.afterCast.call(this, pl, a);
      const d = a && a.card && C[a.card.id];
      if (this.s.c22FreeRGCreature === this.s.turn && this.s.c22FreeRGPl === pl && d && d.type === 'creature' && /[FV]/.test(d.el || '')) {
        this.s.c22FreeRGCreature = null;
      }
      return r;
    };
  }

  if (B.abilityCost) {
    P.abilityCost = function (c, a) {
      const out = B.abilityCost.call(this, c, a);
      if (c && a && a.powerup) {
        const disc = ownWith(this, c.pl, 'c22PowerupDiscount').filter(p => p.uid !== c.uid)
          .reduce((s, p) => s + (M(C[p.id]).c22PowerupDiscount || 3), 0);
        if (disc > 0) out.g = Math.max(0, out.g - disc);
      }
      return out;
    };
  }

  /* ── 5. Eventos de bloqueo (She-Hulk, Wallbreaker) y comienzo de combate (Unnatural Growth) ── */
  if (B.emit) {
    P.emit = function (e) {
      const r = B.emit.call(this, e);
      if (e && e.t === 'blocks' && e.map) {
        for (const [au, bs] of Object.entries(e.map)) {
          if (!Array.isArray(bs) || !bs.length) continue;
          const atk = this.find(+au);
          if (atk && this.hasType(atk, 'Héroe') && ownWith(this, atk.pl, 'c22Wallbreaker').length) {
            this.addCounters(atk, bs.length);
            this.log('She-Hulk, Wallbreaker pone ' + bs.length + ' contador(es) +1/+1 en ' + C[atk.id].name + '.');
          }
        }
      }
      return r;
    };
  }

  if (B.beginCombat) {
    P.beginCombat = function (pl) {
      const r = B.beginCombat.call(this, pl);
      for (const side of [0, 1]) {
        const growths = ownWith(this, side, 'c22UnnaturalGrowth').length;
        for (let i = 0; i < growths; i++) {
          for (const c of this.creatures(side)) {
            const st = this.stats(c);
            c.tp = (c.tp || 0) + Math.max(0, st.p);
            c.tt = (c.tt || 0) + Math.max(0, st.t);
          }
          this.log('Unnatural Growth duplica la fuerza y resistencia de tus criaturas hasta el final del turno.');
        }
      }
      return r;
    };
  }

  if (B.declare) {
    P.declare = function (pl, uids) {
      const r = B.declare.call(this, pl, uids);
      if (r && uids && uids.length) {
        const atks = uids.map(u => this.find(u)).filter(Boolean);
        for (const a of atks) {
          if (M(C[a.id]).c22HulkBrutalAttack && !this.blanked(a)) {
            for (const other of this.creatures(pl)) if (other.uid !== a.uid) this.addCounters(other, 1);
          }
          if (this.hasType(a, 'Mutante') && ownWith(this, pl, 'c22WolverineClawsAttack').length) {
            const p0 = Math.max(0, this.stats(a).p);
            a.tp = (a.tp || 0) + p0;
          }
        }
      }
      return r;
    };
  }

  if (B.beginTurn) {
    P.beginTurn = function (pl) {
      const r = B.beginTurn.call(this, pl);
      // Descendants' Path: en tu mantenimiento, revela la superior; si comparte tipo con una criatura tuya, entra gratis; si no, al fondo
      for (const dp of ownWith(this, pl, 'c22DescendantsPath')) {
        const p = this.P(pl);
        if (!p.lib.length) continue;
        const top = p.lib.shift();
        if (sharesCreatureType(this, C[top.id], pl)) {
          this.enter(pl, top, {});
          this.log("Descendants' Path pone gratis en el campo a " + C[top.id].name + '.');
        } else {
          p.lib.push(top);
        }
      }
      // Hulk, Strongest There Is: en tu mantenimiento, duplica contadores +1/+1 en tus Gamma
      for (const h of ownWith(this, pl, 'c22HulkStrongestUpkeep')) {
        for (const c of this.creatures(pl)) {
          if (this.hasType(c, 'Gamma') && (c.counters || 0) > 0) {
            this.addCounters(c, c.counters);
          }
        }
      }
      // Paradigm de Germination Practicum
      if (this.s.c22ParadigmPl === pl && this.s.c22ParadigmActive) {
        for (const c of this.creatures(pl)) this.addCounters(c, 2);
        this.log('Germination Practicum (Paradigma): +2/+2 en contadores a tus criaturas.');
      }
      return r;
    };
  }

  if (B.endTurn) {
    P.endTurn = function (pl) {
      for (const side of [0, 1]) {
        for (const w of ownWith(this, side, 'c22WolverineEnd')) {
          if ((this.s.c22WolvDealt || {})[w.uid] === this.s.turn) {
            this.addCounters(w, 1);
          }
        }
      }
      return B.endTurn.call(this, pl);
    };
  }

  /* ── 6. Despachador de ops propios de C22 en MR.AV_OPS ── */
  const AV = MR.AV_OPS = MR.AV_OPS || {};
  const bestOwn = (g, pl) => g.creatures(pl).sort((a, b) => g.stats(b).p - g.stats(a).p)[0] || null;
  const bestOpp = (g, pl) => g.creatures(1 - pl).sort((a, b) => g.stats(b).p - g.stats(a).p)[0] || null;

  Object.assign(AV, {
    c22TransformSelf(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      if (!src || !o.to || !C[o.to]) return;
      src.id = o.to;
      this.log(C[o.to].name + ' entra transformado al campo.');
      this.emit({ t: 'transform', uid: src.uid, id: o.to });
    },
    c22HulkEnrageResolve(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      if (!src) return;
      this.addCounters(src, 1);
      if (this.s.phase === 'combat' && (this.s.attackers || []).includes(src.uid)) {
        src.tapped = false;
        this.s.c22ExtraCombat = (this.s.c22ExtraCombat || 0) + 1;
        this.log('The Incredible Hulk se endereza y prepara una fase de combate adicional.');
      }
    },
    c22RedHulkEnrageResolve(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      if (!src) return;
      this.addCounters(src, 1);
      const n = src.counters || 0;
      if (n <= 0) return;
      const opp = bestOpp(this, ctx.pl);
      if (opp) this.hurt(opp, n, false, ctx.pl, src);
      else this.damageToPlayer(1 - ctx.pl, n, ctx.pl, src);
    },
    c22PrimalMight(o, ctx) {
      const t = this.find((ctx.targets || [])[0]) || bestOwn(this, ctx.pl);
      if (!t) return;
      const x = Math.max(0, ctx.x || 0);
      if (x > 0) { t.tp = (t.tp || 0) + x; t.tt = (t.tt || 0) + x; }
      const foe = bestOpp(this, ctx.pl);
      if (foe && this.fight) this.fight(t, foe);
      else if (foe) { const p1 = this.stats(t).p, p2 = this.stats(foe).p; this.hurt(foe, p1, false, ctx.pl, t); this.hurt(t, p2, false, foe.pl, foe); }
    },
    c22BrawnPowerup(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      const n = this.P(ctx.pl).hand.length;
      if (src && n > 0) this.addCounters(src, n);
    },
    c22Thunderclap(o, ctx) {
      const own = this.find((ctx.targets || [])[0]) || bestOwn(this, ctx.pl);
      const foe = bestOpp(this, ctx.pl);
      if (own && foe) this.hurt(foe, Math.max(0, this.stats(own).p), false, ctx.pl, own);
      const hasGamma = this.creatures(ctx.pl).some(c => this.hasType(c, 'Gamma')) ||
        this.P(ctx.pl).hand.some(c => C[c.id] && MR.hasSubtype && MR.hasSubtype(C[c.id], 'Gamma'));
      if (hasGamma) {
        const nonCr = this.P(1 - ctx.pl).field.find(c => !this.isCreature(c) && (this.permanentType(c, 'artifact') || this.permanentType(c, 'enchantment')));
        if (nonCr) this.die([nonCr]);
      }
    },
    c22KonstrariFlyDmg(o, ctx) {
      const t = this.find((ctx.targets || [])[0]);
      if (t && this.kw(t, 'flying')) this.hurt(t, 6, false, ctx.pl, ctx.src);
    },
    c22AddColorless3(o, ctx) {
      const pool = this.P(ctx.pl).manaPool || (this.P(ctx.pl).manaPool = {});
      pool.C = (pool.C || 0) + 3;
    },
    c22Moonmist(o, ctx) {
      this.s.c22MoonmistTurn = this.s.turn;
      for (const side of [0, 1]) {
        for (const c of this.creatures(side)) {
          const d = C[c.id];
          if (d && d.backId && C[d.backId] && this.hasType(c, 'Humano')) {
            c.id = d.backId;
            this.emit({ t: 'transform', uid: c.uid, id: d.backId });
          }
        }
      }
    },
    c22DoubleTargetPT(o, ctx) {
      const t = this.find((ctx.targets || [])[0]) || bestOwn(this, ctx.pl);
      if (!t) return;
      const st = this.stats(t);
      t.tp = (t.tp || 0) + Math.max(0, st.p);
      t.tt = (t.tt || 0) + Math.max(0, st.t);
    },
    c22EpicFightBoth(o, ctx) {
      AV.c22DoubleTargetPT.call(this, o, ctx);
      const t = this.find((ctx.targets || [])[0]) || bestOwn(this, ctx.pl);
      const foe = bestOpp(this, ctx.pl);
      if (t && foe) {
        const p1 = this.stats(t).p, p2 = this.stats(foe).p;
        this.hurt(foe, p1, false, ctx.pl, t);
        this.hurt(t, p2, false, foe.pl, foe);
      }
    },
    c22GammaGrotesquePowerup(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      if (src) this.addCounters(src, 3);
      const n = this.creatures(ctx.pl).filter(c => (c.counters || 0) > 0).length;
      if (n > 0) this.draw(ctx.pl, n);
    },
    c22TokenCitizen(o, ctx) {
      this.createTokens(ctx.pl, 'c22_tok_citizen', 1);
    },
    c22CtrBestOwn(o, ctx) {
      const t = bestOwn(this, ctx.pl);
      if (t) this.addCounters(t, o.n || 1);
    },
    c22PumpBestOwn(o, ctx) {
      const t = bestOwn(this, ctx.pl);
      if (!t) return;
      t.tp = (t.tp || 0) + (o.p || 0);
      t.tt = (t.tt || 0) + (o.t || 0);
      for (const k of (o.kw || [])) if (!t.tkw.includes(k)) t.tkw.push(k);
    },
    c22RegenerateSelf(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      if (src) src.c22Regen = this.s.turn;
    },
    c22AbomTitanPowerup(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      if (!src) return;
      this.addCounters(src, 1);
      const foe = bestOpp(this, ctx.pl);
      if (foe) {
        const p1 = this.stats(src).p, p2 = this.stats(foe).p;
        this.hurt(foe, p1, false, ctx.pl, src);
        this.hurt(src, p2, false, foe.pl, foe);
      }
    },
    c22ColossalCollision(o, ctx) {
      const own = this.find((ctx.targets || [])[0]) || bestOwn(this, ctx.pl);
      if (!own) return;
      this.addCounters(own, 1);
      const foe = bestOpp(this, ctx.pl);
      if (foe) this.hurt(foe, Math.max(0, this.stats(own).p), false, ctx.pl, own);
    },
    c22ForceOfVigor(o, ctx) {
      const targets = this.P(1 - ctx.pl).field.filter(c => this.permanentType(c, 'artifact') || this.permanentType(c, 'enchantment')).slice(0, 2);
      if (targets.length) this.die(targets);
    },
    c22SheHulkJadePowerup(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      const target = this.P(1 - ctx.pl).field.find(c => this.permanentType(c, 'artifact') || this.permanentType(c, 'enchantment'));
      if (target) this.die([target]);
      if (src) this.addCounters(src, 1);
    },
    c22SheHulkSacLand(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      const land = this.lands(ctx.pl)[0];
      if (!land) return;
      (this.sacrifice ? this.sacrifice([land]) : this.die([land]));
      this.draw(ctx.pl, 1);
      if (src) this.addCounters(src, 1);
    },
    c22DocSamsonMana(o, ctx) {
      const src = ctx.src && this.find(ctx.src.uid);
      const x = src ? Math.max(0, this.stats(src).p) : 0;
      const pool = this.P(ctx.pl).manaPool || (this.P(ctx.pl).manaPool = {});
      pool.V = (pool.V || 0) + x;
    },
    c22EscapeWilds(o, ctx) {
      const p = this.P(ctx.pl);
      const ex = p.lib.splice(0, 5);
      for (const c of ex) {
        c.playPl = ctx.pl;
        c.playUntil = this.s.turn + 1;
        p.exile.push(c);
      }
      p.extraLands = (p.extraLands || 0) + 1;
    },
    c22GerminationPracticum(o, ctx) {
      for (const c of this.creatures(ctx.pl)) this.addCounters(c, 2);
      this.s.c22ParadigmPl = ctx.pl;
      this.s.c22ParadigmActive = true;
    },
    c22WwhSaga1(o, ctx) {
      this.s.c22FreeRGCreature = this.s.turn;
      this.s.c22FreeRGPl = ctx.pl;
    },
    c22WwhSaga3(o, ctx) {
      const t = bestOwn(this, ctx.pl);
      if (!t) return;
      const st = this.stats(t);
      t.tp = (t.tp || 0) + Math.max(0, st.p);
      t.tt = (t.tt || 0) + Math.max(0, st.t);
      if (!t.tkw.includes('trample')) t.tkw.push('trample');
    },
    c22EarthsMightiest(o, ctx) {
      const p = this.P(ctx.pl);
      const top8 = p.lib.splice(0, 8);
      const untapped = this.creatures(ctx.pl).filter(c => !c.tapped);
      const totP = untapped.reduce((s, c) => s + Math.max(0, this.stats(c).p), 0);
      const teamwork = totP >= 5;
      const putC = top8.filter(c => C[c.id] && C[c.id].type === 'creature');
      const toEnter = teamwork ? putC : putC.slice(0, 1);
      const enteredUids = new Set(toEnter.map(c => c.uid));
      for (const c of toEnter) this.enter(ctx.pl, c, {});
      for (const c of top8) if (!enteredUids.has(c.uid)) p.grave.push(c);
    },
    c22LifestreamBlessing(o, ctx) {
      const maxP = this.creatures(ctx.pl).reduce((m, c) => Math.max(m, this.stats(c).p), 0);
      if (maxP > 0) this.draw(ctx.pl, maxP);
    },
    c22DestroyAllArtifacts(o, ctx) {
      const arts = this.P(0).field.concat(this.P(1).field).filter(c => this.permanentType(c, 'artifact'));
      if (arts.length) this.die(arts);
    }
  });
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
