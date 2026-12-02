/* Reglas de motor para el Lote v0.2.79 (cierre completo de C11: Smaug, 25 cartas).
 * Estado 100 % serializable en JSON y compatibilidad con partidas guardadas. */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const F = d => (MR.fxData ? MR.fxData(d) : (d && (d.mech || d.b2)) || {});

  const BLANKED_ACTIVATIONS_79 = new Set([
    'b2_rojo_22',
    'mox41_c11_scourge_of_valkas',
    'mox41_ran_and_shaw'
  ]);

  const HOOKS = [
    'stats', 'creatureTypes', 'cleanup', 'abilityOK', 'spellCost',
    'afterCast', 'enter', 'declareAttackers', 'spendPoolMana',
    'clearMana', 'endCombat', 'pay', 'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  function isBlanked79(g, c) {
    return !!(c && g.blanked && g.blanked(c));
  }

  function isDragonCard79(g, pl, d) {
    if (!d) return false;
    return g && g.cardHasType ? g.cardHasType(pl, d, 'Dragón') : MR.hasSubtype(d, 'Dragón');
  }

  function isLessonOrDragon79(g, pl, d) {
    if (!d) return false;
    if (g && g.cardHasType) {
      return g.cardHasType(pl, d, 'Dragón') || g.cardHasType(pl, d, 'Lección') || g.cardHasType(pl, d, 'Lesson');
    }
    return MR.hasSubtype(d, 'Dragón') || MR.hasSubtype(d, 'Lección') || MR.hasSubtype(d, 'Lesson');
  }

  function isMountain79(g, l) {
    if (!l || !C[l.id]) return false;
    const d = C[l.id];
    if (d.type !== 'land' && !(g.permanentType && g.permanentType(l, 'land'))) return false;
    if (Array.isArray(d.landTypes) && d.landTypes.includes('Mountain')) return true;
    if (d.basic && d.el === 'F') return true;
    if (MR.hasSubtype && (MR.hasSubtype(d, 'Montaña') || MR.hasSubtype(d, 'Mountain'))) return true;
    if (g.hasType && (g.hasType(l, 'Montaña') || g.hasType(l, 'Mountain'))) return true;
    return false;
  }

  function legalAnyTargets79(g, pl) {
    const raw = g.legal(pl, { tg: 'any' }, 0, []);
    return raw.filter(u => {
      if (typeof u !== 'number') return true;
      const c = g.find(u);
      return !!(c && !g.kw(c, 'shroud'));
    });
  }

  function isTargetStillLegal79(g, pl, u) {
    if (typeof u === 'string') return u === 'P0' || u === 'P1';
    const c = g.find(u);
    if (!c || !g.isCreature(c)) return false;
    if (c.pl !== pl && (g.kw(c, 'hexproof') || (g.hexproof && g.hexproof(c)))) return false;
    if (g.kw(c, 'shroud')) return false;
    return true;
  }

  function srcLki79(g, c, pl) {
    if (!c) return null;
    const live = g.find(c.uid);
    return {
      uid: c.uid,
      id: c.id,
      instance: c.instance,
      pl: pl != null ? pl : (live ? live.pl : c.pl),
      dt: live ? g.kw(live, 'deathtouch') : !!c.dt,
      lifelink: live ? g.kw(live, 'lifelink') : !!c.lifelink
    };
  }

  function dealDamage79(g, pl, u, amount, lki) {
    if (amount <= 0 || !isTargetStillLegal79(g, pl, u)) return 0;
    const src = (lki && g.find(lki.uid)) || lki || null;
    const dt = !!(src && (g.find(src.uid) ? g.kw(src, 'deathtouch') : (lki && lki.dt)));
    const ll = !!(src && (g.find(src.uid) ? g.kw(src, 'lifelink') : (lki && lki.lifelink)));
    let dealt = 0;
    if (typeof u === 'string') {
      dealt = g.damageToPlayer(+u.slice(1), amount, pl, src) || 0;
    } else {
      const c = g.find(u);
      if (c) dealt = g.hurt(c, amount, dt, pl, src) || 0;
    }
    if (ll && dealt > 0) g.gain(pl, dealt);
    return dealt;
  }

  function untapAttackersAndExtraCombat79(g, pl) {
    if (g.s.active !== pl) return;
    for (const u of (g.s.attackers || [])) {
      const c = g.find(u);
      if (c && c.pl === pl && c.tapped) {
        c.tapped = false;
        g.emit({ t: 'untap', uid: c.uid });
      }
    }
    if (g.s.phase === 'combat' || g.s.phase === 'main1') {
      g.s.avExtraCombats = (g.s.avExtraCombats || 0) + 1;
      g.log('Habrá una fase de combate adicional.');
    }
  }

  function nextWardOffer79(g, pl, targets, startIdx, queueSrc, nextOp, name) {
    for (let idx = startIdx || 0; idx < targets.length; idx++) {
      const u = targets[idx];
      if (typeof u !== 'number' || !g.wardFor(pl, u)) continue;
      const resumedOp = Object.assign({}, nextOp, { wardIdx: idx + 1 });
      return g.offerWard(pl, u, {
        kind: 'queuedOps',
        paid: [{ pl, src: queueSrc, ops: [resumedOp], name }],
        declined: []
      });
    }
    return false;
  }

  /* ── 1. Desert Were-Worm: +2/+0 solo por Montañas reales (respeta blanked) ── */
  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c || !C[c.id]) return s;
    if (F(C[c.id]).l79DesertWereWorm && !isBlanked79(this, c)) {
      const mts = this.lands(c.pl).filter(l => isMountain79(this, l)).length;
      if (mts > 0) s.p += mts * 2;
    }
    return s;
  };

  /* ── 2. Nogi, Draco-Zealot: se convierte en Dragón hasta fin de turno ── */
  P.creatureTypes = function (c) {
    if (c && c.l79NogiDragonTurn === this.s.turn) {
      const base = B.creatureTypes.apply(this, arguments) || [];
      const preserved = base.filter(t => t !== 'Kóbold' && t !== 'Kobold' && t !== 'Chamán' && t !== 'Shaman' && t !== 'Dragón');
      return ['Dragón'].concat(preserved);
    }
    return B.creatureTypes.apply(this, arguments);
  };

  P.cleanup = function (i) {
    for (const p of this.s.players) {
      for (const c of p.field) delete c.l79NogiDragonTurn;
    }
    return B.cleanup.apply(this, arguments);
  };

  /* ── 3. Activaciones bloqueadas cuando está en blanco (Lathliss, Scourge of Valkas, Ran and Shaw) ── */
  P.abilityOK = function (c, a, k) {
    if (c && C[c.id] && BLANKED_ACTIVATIONS_79.has(c.id) && isBlanked79(this, c)) return false;
    return B.abilityOK.apply(this, arguments);
  };

  /* ── 4. Reducciones de coste: Ruby Medallion y Nogi (respetando blanked) ── */
  P.spellCost = function (pl, d, a) {
    const cost = B.spellCost.apply(this, arguments);
    if (!d || !cost || (a && a.free)) return cost;
    let red = 0;
    const isRed = (d.el || '').includes('F') || (d.cost || '').includes('F');
    const isDragon = isDragonCard79(this, pl, d);
    for (const perm of this.P(pl).field) {
      if (isBlanked79(this, perm)) continue;
      const fx = F(C[perm.id]);
      if (fx.l79RubyMedallion && isRed) red += 1;
      if (fx.l79Nogi && isDragon) red += 1;
    }
    if (red > 0) cost.g = Math.max(0, (cost.g || 0) - red);
    return cost;
  };

  /* ── 5. Rastreo de Tesoro gastado al lanzar (para Rain of Riches) ── */
  P.pay = function (pl, costObj) {
    let usedTreasure = false;
    if (costObj && costObj.cast && costObj.cast.card && costObj.isSpell && this.payment) {
      const plan = this.payment(pl, costObj);
      if (Array.isArray(plan)) {
        usedTreasure = plan.some(u => {
          if (typeof u !== 'number') return false;
          const perm = this.find(u);
          return !!(perm && this.isTreasure && this.isTreasure(perm));
        });
      }
    }
    const ok = B.pay.apply(this, arguments);
    if (ok && usedTreasure && costObj && costObj.cast && costObj.cast.card) {
      costObj.cast.card.l79TreasureSpent = true;
    }
    return ok;
  };

  /* ── 6. afterCast: marcar lanzamiento (Ran and Shaw), Mirrorwing Dragon y Rain of Riches ── */
  P.afterCast = function (pl, a) {
    if (a && a.card) a.card.l79WasCast = true;
    B.afterCast.apply(this, arguments);
    if (!a || !a.card || a.l79Copy || a.b2copy) return;
    const d = C[a.card.id];
    if (!d) return;

    // Mirrorwing Dragon: instantáneo/conjuro que hace objetivo SOLO a este Dragón
    if ((d.type === 'instant' || d.type === 'sorcery') && Array.isArray(a.targets) && a.targets.length > 0) {
      const firstU = a.targets[0];
      if (typeof firstU === 'number' && a.targets.every(u => u === firstU)) {
        const mw = this.find(firstU);
        if (mw && C[mw.id] && F(C[mw.id]).l79Mirrorwing && !isBlanked79(this, mw)) {
          this.q.push({
            pl: mw.pl,
            src: mw,
            ops: [{
              k: 'mech',
              a: 'l79MirrorwingResolve',
              caster: pl,
              spellId: a.card.id,
              mwUid: mw.uid,
              x: a.x || 0,
              kicked: !!a.kicked,
              mode: a.mode,
              targetCount: a.targets.length
            }],
            name: C[mw.id].name
          });
        }
      }
    }

    // Rain of Riches: primer hechizo de cada turno pagado con maná de Tesoro obtiene Cascada
    const usedTreasure = !!(a.card.l79TreasureSpent || a.card.b2treasure);
    if (usedTreasure && !a.free && this.P(pl).l79RainTurn !== this.s.turn) {
      const rains = this.P(pl).field.filter(c => F(C[c.id]).l79RainOfRiches && !isBlanked79(this, c));
      if (rains.length > 0) {
        this.P(pl).l79RainTurn = this.s.turn;
        const spellMv = (MR.parseCost ? (MR.parseCost(d.cost || '').mv || 0) : 0) + (a.x || 0);
        for (const r of rains) {
          this.q.push({
            pl,
            src: r,
            ops: [{ k: 'mech', a: 'l79Cascade', maxMv: spellMv - 1, via: C[r.id].name }],
            name: 'Rain of Riches (Cascada)'
          });
        }
      }
    }
  };

  /* ── 7. P.enter: Ran and Shaw (cast + notLegendary), Scourge of Valkas, Flameshadow, Spit Flame ── */
  P.enter = function (pl, card, opt) {
    const wasCast = !!(card && card.l79WasCast);
    if (card) delete card.l79WasCast;
    const forceNotLegendary = !!(opt && opt.notLegendary);
    if (forceNotLegendary && card) card.notLegendary = true;
    const qBefore = this.q.length;
    const c = B.enter.apply(this, arguments);
    if (!c) return c;
    if (forceNotLegendary) c.notLegendary = true;
    if (wasCast) c.l79EnteredFromCast = true;

    if (this.isCreature(c)) {
      const isDragon = this.hasType(c, 'Dragón');
      const lki = srcLki79(this, c, pl);

      // Scourge of Valkas (propio o cualquier otro Dragón que entre bajo tu control)
      if (isDragon) {
        for (const sv of this.P(pl).field) {
          if (F(C[sv.id]).l79ScourgeValkas && !isBlanked79(this, sv)) {
            this.q.push({
              pl,
              src: sv,
              it: lki,
              ops: [{ k: 'mech', a: 'l79DragonEnterBurn', sourceName: C[sv.id].name }],
              name: C[sv.id].name
            });
          }
        }
      }

      // Flameshadow Conjuring (apila múltiples copias, respeta blanked y exilia con exileFromPlay)
      if (!c.token && !this._l79FlameGuard) {
        for (const fs of this.P(pl).field) {
          if (F(C[fs.id]).l79Flameshadow && !isBlanked79(this, fs)) {
            this.q.push({
              pl,
              src: fs,
              ops: [{ k: 'mech', a: 'l79FlameshadowAsk', targetId: c.originalCardId || c.id, targetName: C[c.id].name }],
              name: C[fs.id].name
            });
          }
        }
      }

      // Spit Flame: reemplaza el disparo único heredado para disparar por CADA copia en el cementerio
      if (isDragon) {
        if (this.q.length > qBefore) {
          const head = this.q.slice(0, qBefore);
          const tail = this.q.slice(qBefore).filter(item =>
            !(item && item.ops && item.ops.some(op => op && op.a === 'mox41SpitFlameAsk'))
          );
          this.q.splice(0, this.q.length, ...head, ...tail);
        }
        const spits = (this.P(pl).grave || []).filter(x => x.id === 'mox41_c11_spit_flame');
        for (const sp of spits) {
          this.q.push({
            pl,
            src: { uid: sp.uid, id: sp.id },
            ops: [{ k: 'mech', a: 'l79SpitFlameAsk', spitUid: sp.uid }],
            name: 'Spit Flame'
          });
        }
      }
    }

    return c;
  };

  /* ── 8. P.declareAttackers: Drakuseth, Nogi, Dragonhawk, Ran and Shaw (Firebending 2), Smaug, Scourge of the Throne, Desert Were-Worm ── */
  P.declareAttackers = function (pl, uids) {
    const r = B.declareAttackers.apply(this, arguments);
    if (!r) return r;
    const atks = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
    if (!atks.length) return r;

    let added = false;
    for (const c of atks) {
      if (isBlanked79(this, c)) continue;
      const fx = F(C[c.id]);
      if (fx.l79Drakuseth) {
        this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l79DrakusethAtk' }], name: C[c.id].name });
        added = true;
      }
      if (fx.l79Nogi) {
        this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l79NogiAttack' }], name: C[c.id].name });
        added = true;
      }
      if (fx.l79Dragonhawk) {
        this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l79DragonhawkExile' }], name: C[c.id].name });
        added = true;
      }
      if (fx.l79RanShaw) {
        this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l79Firebending', n: 2 }], name: C[c.id].name + ' · Firebending 2' });
        added = true;
      }
      if (fx.l79Smaug) {
        this.q.push({ pl, src: c, ops: [{ k: 'mech', a: 'l79SmaugAtk' }], name: C[c.id].name });
        added = true;
      }
      if (fx.l79ScourgeThrone) {
        const firstTime = c.l79AttackedTurn !== this.s.turn;
        c.l79AttackedTurn = this.s.turn;
        if (this.P(1 - pl).life >= this.P(pl).life) {
          this.addCounters(c, 1);
          if (firstTime) untapAttackersAndExtraCombat79(this, pl);
        }
      }
    }

    const totAtkP = atks.reduce((acc, c) => acc + Math.max(0, this.stats(c).p), 0);
    if (totAtkP >= 12) {
      for (const w of this.P(pl).field) {
        if (F(C[w.id]).l79DesertWereWorm && !isBlanked79(this, w) && w.l79WormTurn !== this.s.turn) {
          w.l79WormTurn = this.s.turn;
          untapAttackersAndExtraCombat79(this, pl);
        }
      }
    }

    if (added) this.flush();
    return r;
  };

  /* ── 9. Firebending 2: el maná agregado en combate persiste hasta el final del combate ── */
  P.spendPoolMana = function (i, color) {
    const p = this.P(i);
    if (color === 'F' && p && (p.l79CombatMana || 0) > 0) {
      const totalF = (p.manaPool && p.manaPool.F) || 0;
      const nonCombatF = Math.max(0, totalF - p.l79CombatMana);
      if (nonCombatF === 0) p.l79CombatMana--;
    }
    return B.spendPoolMana ? B.spendPoolMana.apply(this, arguments) : undefined;
  };

  P.clearMana = function () {
    const inCombat = this.s.phase === 'combat';
    const kept = inCombat
      ? this.s.players.map(p => Math.min(p.l79CombatMana || 0, (p.manaPool && p.manaPool.F) || 0))
      : [0, 0];
    const r = B.clearMana ? B.clearMana.apply(this, arguments) : undefined;
    this.s.players.forEach((p, idx) => {
      if (inCombat && kept[idx] > 0) {
        p.manaPool = p.manaPool || {};
        p.manaPool.F = (p.manaPool.F || 0) + kept[idx];
        p.l79CombatMana = kept[idx];
      } else {
        delete p.l79CombatMana;
      }
    });
    return r;
  };

  P.endCombat = function () {
    for (const p of this.s.players) {
      const cm = p.l79CombatMana || 0;
      if (cm > 0 && p.manaPool && p.manaPool.F) {
        p.manaPool.F = Math.max(0, p.manaPool.F - cm);
        if (p.manaPool.F === 0) delete p.manaPool.F;
      }
      delete p.l79CombatMana;
    }
    return B.endCombat.apply(this, arguments);
  };

  /* ── 10. Paso final: Flameshadow (exileFromPlay) + Dragonhawk (2 daños por cada carta aún exiliada) ── */
  if (MR.END_STAGES) {
    MR.END_STAGES.push({
      id: 'l79-end',
      order: 28,
      run: function (i) {
        for (const pl of [0, 1]) {
          const doomed = this.P(pl).field.filter(c => c.l79ExileEnd != null && c.l79ExileEnd <= this.s.turn);
          for (const tok of doomed) {
            if (this.exileFromPlay) this.exileFromPlay(tok);
            else {
              const f = this.P(pl).field, ix = f.findIndex(x => x.uid === tok.uid);
              if (ix >= 0) { f.splice(ix, 1); this.emit({ t: 'exile', uid: tok.uid }); }
            }
          }
        }
        const pending = this.s.l79DragonhawkDelayed;
        if (!Array.isArray(pending) || !pending.length) return;
        const keep = [];
        for (const entry of pending) {
          if (entry && entry.pl === i && entry.dueTurn <= this.s.turn) {
            const exileUids = new Set((this.P(entry.pl).exile || []).map(x => x.uid));
            const stillExiled = (entry.uids || []).filter(u => exileUids.has(u)).length;
            if (stillExiled > 0) {
              const dmg = stillExiled * 2;
              const opp = 1 - entry.pl;
              const src = (entry.srcRef && this.find(entry.srcRef.uid)) || entry.srcRef || null;
              const dealt = this.damageToPlayer(opp, dmg, entry.pl, src) || 0;
              const ll = !!(src && (this.find(src.uid) ? gKw(this, src, 'lifelink') : src.lifelink));
              if (ll && dealt > 0) this.gain(entry.pl, dealt);
            }
          } else if (entry) {
            keep.push(entry);
          }
        }
        this.s.l79DragonhawkDelayed = keep;
      }
    });
  }

  function gKw(g, c, k) {
    return !!(g && g.find(c.uid) && g.kw(g.find(c.uid), k));
  }

  /* ── 11. Operaciones AV_OPS / P.op ── */
  const OPS79 = {
    l79DrakusethAtk(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked79(g, src)) return;
      const tgs = legalAnyTargets79(g, pl);
      if (!tgs.length) return;
      const lki = srcLki79(g, src || ctx.src, pl);
      g.ask(
        pl,
        'Drakuseth · objetivo principal (4 daños)',
        'Elige cualquier objetivo para 4 puntos de daño (después hasta otros dos objetivos para 3 puntos cada uno).',
        { kind: 'l79_drak_t1', pl, lki, src: lki },
        g.targetChoices(pl, tgs, false)
      );
    },

    l79DrakusethDeal(o, ctx) {
      const g = this, pl = ctx.pl;
      const allTargets = [o.t1].concat(o.t2s || []).filter(u => u != null);
      if (nextWardOffer79(g, pl, allTargets, o.wardIdx || 0, ctx.src, o, 'Drakuseth, Maw of Flames')) return;
      dealDamage79(g, pl, o.t1, 4, o.lki);
      for (const u of (o.t2s || [])) dealDamage79(g, pl, u, 3, o.lki);
    },

    l79HellkiteSteal(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl;
      const src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked79(g, src)) return;
      const arts = g.P(opp).field.filter(c => g.permanentType(c, 'artifact')).slice();
      for (const a of arts) {
        const ix = g.P(opp).field.findIndex(x => x.uid === a.uid);
        if (ix >= 0) {
          g.P(opp).field.splice(ix, 1);
          g.leaveCombat(a.uid);
          if (a.owner == null) a.owner = opp;
          a.pl = pl;
          if (g.isCreature(a)) a.sick = true;
          g.P(pl).field.push(a);
          g.emit({ t: 'control', pl, uid: a.uid, id: a.id });
        }
      }
      if (arts.length) g.log('Hellkite Tyrant roba ' + arts.length + ' artefacto(s) del rival.');
    },

    l79HellkiteWin(o, ctx) {
      const g = this, pl = ctx.pl;
      const src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked79(g, src)) return;
      const n = g.P(pl).field.filter(c => g.permanentType(c, 'artifact')).length;
      if (n >= 20 && g.s.winner === null) {
        g.finish(pl, '¡Hellkite Tyrant gana la partida con ' + n + ' artefactos!');
      }
    },

    l79MirrorwingResolve(o, ctx) {
      const g = this, caster = o.caster;
      const d = C[o.spellId];
      if (!d) return;
      const co = F(d);
      const col = d.col || {};
      const modes = col.modes || co.modes;
      const tgSpec = (modes && o.mode != null && modes[o.mode]) ? modes[o.mode].target : d.tg;
      const legalSet = new Set(g.legal(caster, { tg: tgSpec }, 0, []));
      const targets = g.creatures(caster).filter(c => c.uid !== o.mwUid && legalSet.has(c.uid) && !g.kw(c, 'shroud'));
      if (!targets.length) return;
      g.s.stack = g.s.stack || [];
      for (const t of targets) {
        const copyCard = g.mk(o.spellId);
        copyCard.owner = caster;
        g.s.stack.push({
          pl: caster,
          card: copyCard,
          zone: null,
          targets: Array(Math.max(1, o.targetCount || 1)).fill(t.uid),
          free: true,
          x: o.x || 0,
          kicked: !!o.kicked,
          mode: o.mode,
          b2copy: true,
          l79Copy: true,
          wards: [],
          via: 'Mirrorwing Dragon'
        });
      }
      g.log('Mirrorwing Dragon copia ' + d.name + ' (' + targets.length + ' copia(s)).');
    },

    l79SiegeEtb(o, ctx) {
      const g = this, opp = 1 - ctx.pl;
      const src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked79(g, src)) return;
      const walls = g.P(opp).field.filter(c => g.hasType(c, 'Muro') || g.hasType(c, 'Wall'));
      if (walls.length) g.destroyPermanents(walls);
    },

    l79SiegeAtk(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl;
      const src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked79(g, src)) return;
      const hasWall = g.P(opp).field.some(c => g.hasType(c, 'Muro') || g.hasType(c, 'Wall'));
      if (hasWall) return;
      const dt = g.kw(src, 'deathtouch');
      const ll = g.kw(src, 'lifelink');
      for (const c of g.creatures(opp).slice()) {
        if (!g.kw(c, 'flying')) {
          const dealt = g.hurt(c, 2, dt, pl, src) || 0;
          if (ll && dealt > 0) g.gain(pl, dealt);
        }
      }
    },

    l79DragonEnterBurn(o, ctx) {
      const g = this, pl = ctx.pl;
      const tgs = legalAnyTargets79(g, pl);
      if (!tgs.length) return;
      const itObj = (ctx.it && g.find(ctx.it.uid)) || ctx.it || ctx.src;
      const lki = srcLki79(g, itObj, pl);
      const sourceName = o.sourceName || (ctx.src && C[ctx.src.id] && C[ctx.src.id].name) || 'Dragón';
      g.ask(
        pl,
        sourceName + ' · objetivo',
        'Elige cualquier objetivo para el daño de Dragón.',
        { kind: 'l79_dragon_burn', pl, lki, src: srcLki79(g, ctx.src, pl), sourceName },
        g.targetChoices(pl, tgs, false)
      );
    },

    l79DragonEnterBurnDeal(o, ctx) {
      const g = this, pl = ctx.pl;
      const targets = [o.target];
      if (nextWardOffer79(g, pl, targets, o.wardIdx || 0, ctx.src, o, o.sourceName || 'Dragón')) return;
      const x = g.creatures(pl).filter(d => g.hasType(d, 'Dragón')).length;
      if (x > 0) dealDamage79(g, pl, o.target, x, o.lki);
    },

    l79FlameshadowAsk(o, ctx) {
      const g = this, pl = ctx.pl;
      if (g.payment(pl, { g: 0, c: ['F'] }) === null) return;
      if (pl !== 0 || g.P(0).ai) {
        if (g.pay(pl, { g: 0, c: ['F'] })) {
          g._l79FlameGuard = true;
          try {
            const made = g.createTokens(pl, o.targetId, 1) || [];
            for (const m of made) {
              if (!m.tkw.includes('haste')) m.tkw.push('haste');
              m.l79ExileEnd = g.s.turn;
            }
          } finally {
            g._l79FlameGuard = false;
          }
        }
        return;
      }
      g.ask(
        0,
        'Flameshadow Conjuring',
        '¿Pagar {F} para crear una ficha copia de ' + (o.targetName || C[o.targetId].name) + ' con prisa (se exilia en el próximo paso final)?',
        { kind: 'l79_flameshadow', pl, targetId: o.targetId },
        [
          { label: 'Pagar {F} · crear copia con prisa', value: true, score: 9 },
          { label: 'No pagar', value: false, score: 1 }
        ]
      );
    },

    l79SpitFlameAsk(o, ctx) {
      const g = this, pl = ctx.pl, gr = g.P(pl).grave;
      if (!gr.some(x => x.uid === o.spitUid)) return;
      if (g.payment(pl, { g: 0, c: ['F'] }) === null) return;
      if (pl !== 0 || g.P(0).ai) {
        if (g.pay(pl, { g: 0, c: ['F'] })) {
          const ix = gr.findIndex(x => x.uid === o.spitUid);
          if (ix >= 0) g.P(pl).hand.push(gr.splice(ix, 1)[0]);
        }
        return;
      }
      g.ask(
        0,
        'Spit Flame',
        'Entró un Dragón bajo tu control. ¿Pagar {F} para devolver Spit Flame del cementerio a tu mano?',
        { kind: 'l79_spit_flame', pl, spitUid: o.spitUid },
        [
          { label: 'Pagar {F} · devolver Spit Flame', value: true, score: 8 },
          { label: 'No pagar', value: false, score: 1 }
        ]
      );
    },

    l79Cascade(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl), maxMv = o.maxMv != null ? o.maxMv : -1;
      if (!p.lib.length) return;
      const skipped = [];
      let hit = null;
      while (p.lib.length) {
        const top = p.lib.shift();
        const td = C[top.id];
        const mv = td ? (MR.parseCost ? (MR.parseCost(td.cost || '').mv || 0) : 0) : 0;
        if (td && td.type !== 'land' && mv <= maxMv) {
          hit = top;
          break;
        }
        skipped.push(top);
      }
      if (skipped.length) {
        g.shuffle(skipped);
        p.lib.push(...skipped);
      }
      if (!hit) return;
      const td = C[hit.id];
      const sp = g.specs(td);
      const isCounter = !!(F(td).counter || (td.col && td.col.counter));
      const canCast = !isCounter && (!sp.length || g.optionalTargets(td) || g.legal(pl, td, 0, []).length > 0);
      if (!canCast) {
        p.lib.push(hit);
        g.log('Cascada revela ' + td.name + ' (sin objetivos legales; al fondo).');
        return;
      }
      p.exile = p.exile || [];
      p.exile.push(hit);
      g.emit({ t: 'exile', pl, uid: hit.uid, id: hit.id });
      g.ask(
        pl,
        'Cascada · Rain of Riches',
        'Exiliaste ' + td.name + '. ¿Lanzarla sin pagar su coste de maná?',
        { kind: 'l79_cascade_cast', pl, uid: hit.uid, via: o.via || 'Rain of Riches' },
        [
          { label: 'Lanzar gratis · ' + td.name, id: hit.id, value: true, score: 10 },
          { label: 'Poner al fondo de la biblioteca', value: false, score: 1 }
        ]
      );
    },

    l79NogiAttack(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked79(g, src)) return;
      const dragons = g.P(pl).field.filter(c => g.hasType(c, 'Dragón')).length;
      if (dragons >= 3) {
        src.baseUntil = { p: 5, t: 5 };
        src.l79NogiDragonTurn = g.s.turn;
        if (!src.tkw.includes('flying')) src.tkw.push('flying');
        g.log('Nogi, Draco-Zealot se convierte en Dragón 5/5 con volar hasta el final del turno.');
      }
    },

    l79CavernTreasures(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (!src || isBlanked79(g, src)) return;
      const n = g.P(1 - pl).field.filter(x => g.permanentType(x, 'artifact')).length;
      if (n > 0) g.createTokens(pl, 'ct_treasure', n);
    },

    l79DragonhawkExile(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl), src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked79(g, src)) return;
      const x = g.creatures(pl).filter(c => g.stats(c).p >= 4).length;
      if (x <= 0 || !p.lib.length) return;
      const dueTurn = g.s.active === pl ? g.s.turn : g.s.turn + 1;
      const uids = [];
      p.exile = p.exile || [];
      for (let k = 0; k < x && p.lib.length; k++) {
        const c = p.lib.shift();
        c.playPl = pl;
        c.playUntil = dueTurn;
        c.owner = c.owner == null ? pl : c.owner;
        p.exile.push(c);
        uids.push(c.uid);
        g.emit({ t: 'exile', pl, uid: c.uid, id: c.id });
      }
      if (uids.length) {
        g.s.l79DragonhawkDelayed = g.s.l79DragonhawkDelayed || [];
        g.s.l79DragonhawkDelayed.push({
          pl,
          dueTurn,
          uids,
          srcRef: srcLki79(g, src || ctx.src, pl)
        });
        g.log('Dragonhawk exilia ' + uids.length + ' carta(s) jugables hasta tu próximo paso final.');
      }
    },

    l79RanShawEtb(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (!src || !src.l79EnteredFromCast || isBlanked79(g, src)) return;
      const cnt = (g.P(pl).grave || []).filter(x => C[x.id] && isLessonOrDragon79(g, pl, C[x.id])).length;
      if (cnt >= 3) {
        const made = g.createTokens(pl, src.id, 1, { notLegendary: true }) || [];
        for (const m of made) m.notLegendary = true;
        g.log('Ran and Shaw crea una ficha copia no legendaria.');
      }
    },

    l79Firebending(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl), n = o.n || 2;
      if (n <= 0) return;
      p.manaPool = p.manaPool || {};
      p.manaPool.F = (p.manaPool.F || 0) + n;
      p.l79CombatMana = (p.l79CombatMana || 0) + n;
      g.emit({ t: 'mana', pl, color: 'F', n });
      g.log('Firebending ' + n + ': agregas {' + 'F'.repeat(n) + '} hasta el final del combate.');
    },

    l79SmaugAtk(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked79(g, src)) return;
      const n = g.P(pl).field.filter(c => g.isTreasure(c)).length;
      if (n <= 0) return;
      const tgs = legalAnyTargets79(g, pl);
      if (!tgs.length) return;
      const lki = srcLki79(g, src || ctx.src, pl);
      g.ask(
        pl,
        'Smaug the Magnificent · objetivo',
        'Elige cualquier objetivo para hacer daño igual al número de Tesoros que controlas (' + n + ').',
        { kind: 'l79_smaug_target', pl, lki },
        g.targetChoices(pl, tgs, false)
      );
    },

    l79SmaugDeal(o, ctx) {
      const g = this, pl = ctx.pl;
      if (nextWardOffer79(g, pl, [o.target], o.wardIdx || 0, ctx.src, o, 'Smaug the Magnificent')) return;
      const n = g.P(pl).field.filter(c => g.isTreasure(c)).length;
      if (n > 0) dealDamage79(g, pl, o.target, n, o.lki);
    }
  };

  Object.assign(AV, OPS79);

  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && OPS79[o.a]) {
      return OPS79[o.a].call(this, o, ctx);
    }
    return B.op.apply(this, arguments);
  };

  /* ── 12. P.chooseExtra: decisiones serializables l79_* ── */
  P.chooseExtra = function (idx, inner) {
    const q = this.s.pending;
    const a = q && q.action;
    if (!a || !String(a.kind || '').startsWith('l79_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices && q.choices[idx];
    if (!ch || ch.disabled) return false;
    const pl = a.pl != null ? a.pl : q.pl;
    const v = ch.value;
    this.s.pending = null;

    if (a.kind === 'l79_drak_t1') {
      const t1 = v;
      const rest = legalAnyTargets79(this, pl).filter(u => u !== t1);
      if (rest.length) {
        const choices = this.targetChoices(pl, rest, false)
          .concat([{ label: 'Ninguno más (resolver 4 daños)', value: null, score: 0 }]);
        this.ask(
          pl,
          'Drakuseth · otros objetivos (3 daños, 1/2)',
          'Elige hasta dos objetivos distintos adicionales para 3 puntos de daño cada uno.',
          { kind: 'l79_drak_t2', pl, t1, t2s: [], lki: a.lki, src: a.src },
          choices
        );
        return true;
      }
      this.q.unshift({ pl, src: a.src, ops: [{ k: 'mech', a: 'l79DrakusethDeal', t1, t2s: [], lki: a.lki }], name: 'Drakuseth, Maw of Flames' });
    } else if (a.kind === 'l79_drak_t2') {
      const nextT2 = v != null ? a.t2s.concat([v]) : a.t2s.slice();
      if (v != null && nextT2.length < 2) {
        const rest = legalAnyTargets79(this, pl).filter(u => u !== a.t1 && !nextT2.includes(u));
        if (rest.length) {
          const choices = this.targetChoices(pl, rest, false)
            .concat([{ label: 'Terminar objetivos', value: null, score: 0 }]);
          this.ask(
            pl,
            'Drakuseth · otros objetivos (3 daños, 2/2)',
            'Elige un segundo objetivo adicional distinto (opcional).',
            { kind: 'l79_drak_t2', pl, t1: a.t1, t2s: nextT2, lki: a.lki, src: a.src },
            choices
          );
          return true;
        }
      }
      this.q.unshift({ pl, src: a.src, ops: [{ k: 'mech', a: 'l79DrakusethDeal', t1: a.t1, t2s: nextT2, lki: a.lki }], name: 'Drakuseth, Maw of Flames' });
    } else if (a.kind === 'l79_dragon_burn') {
      this.q.unshift({
        pl,
        src: a.src,
        ops: [{ k: 'mech', a: 'l79DragonEnterBurnDeal', target: v, lki: a.lki, sourceName: a.sourceName }],
        name: a.sourceName || 'Dragón'
      });
    } else if (a.kind === 'l79_smaug_target') {
      this.q.unshift({
        pl,
        src: a.lki,
        ops: [{ k: 'mech', a: 'l79SmaugDeal', target: v, lki: a.lki }],
        name: 'Smaug the Magnificent'
      });
    } else if (a.kind === 'l79_flameshadow' && v === true) {
      if (this.pay(pl, { g: 0, c: ['F'] })) {
        this._l79FlameGuard = true;
        try {
          const made = this.createTokens(pl, a.targetId, 1) || [];
          for (const m of made) {
            if (!m.tkw.includes('haste')) m.tkw.push('haste');
            m.l79ExileEnd = this.s.turn;
          }
        } finally {
          this._l79FlameGuard = false;
        }
      }
    } else if (a.kind === 'l79_spit_flame' && v === true) {
      if (this.pay(pl, { g: 0, c: ['F'] })) {
        const gr = this.P(pl).grave;
        const ix = gr.findIndex(x => x.uid === a.spitUid);
        if (ix >= 0) this.P(pl).hand.push(gr.splice(ix, 1)[0]);
      }
    } else if (a.kind === 'l79_cascade_cast') {
      const p = this.P(pl);
      const ex = p.exile || [];
      const ix = ex.findIndex(x => x.uid === a.uid);
      if (ix >= 0) {
        const hit = ex.splice(ix, 1)[0];
        if (v === true) {
          this.launch(pl, { card: hit, zone: null, targets: [], free: true, via: a.via || 'Rain of Riches' });
        } else {
          p.lib.push(hit);
        }
      }
    }

    if (!this.s.pending && !inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
