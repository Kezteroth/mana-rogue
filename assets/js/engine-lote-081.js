/* Reglas de motor para el Lote v0.2.81 (cierre C12 Thorin: 19 cartas + C13 Timothar: 6 cartas).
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
    'isCreature', 'stats', 'kw', 'abilities', 'abilityTargets', 'abilityCost', 'abilityOK', 'useAbility',
    'legal', 'canBlock', 'hurt', 'cleanup', 'sba', 'spellCost', 'playable', 'mainPlayableNow', 'play',
    'launch', 'afterCast', 'enter', 'die', 'emit', 'crime', 'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const BLANKED_ACTIVATIONS_81 = new Set([
    'b1_otj_133', 'b1_hoc_100', 'b1_inr_100',
    'mox41_the_lonely_mountain', 'mox41_c12_magda_brazen_outlaw',
    'mox41_c12_gl_in_dwarf_emissary', 'mox41_lizard_blades'
  ]);

  function isBlanked81(g, c) {
    return !!(c && g.blanked && g.blanked(c));
  }

  function isEquipCard81(d) {
    return !!(d && (
      MR.hasSubtype(d, 'Equipo') || MR.hasSubtype(d, 'Equipment') ||
      (d.mech && (d.mech.equip || d.mech.l81Reconfigure)) ||
      (d.b2 && d.b2.equip) || (d.b1 && d.b1.equip) || (d.col && d.col.equip)
    ));
  }

  function isAuraCard81(d) {
    return !!(d && (MR.hasSubtype(d, 'Aura') || (d.mech && d.mech.aura) || (d.b2 && d.b2.aura) || (d.b1 && d.b1.auraStats) || (d.col && d.col.aura)));
  }

  function isTreasure81(c) {
    if (!c || !C[c.id]) return false;
    const d = C[c.id];
    return c.id === 'ct_treasure' || !!(d.col && d.col.treasure) || MR.hasSubtype(d, 'Treasure') || MR.hasSubtype(d, 'Tesoro');
  }

  function isColoredDef81(d) {
    if (!d || d.type === 'land') return false;
    if (d.cost && /[SMNFV]/.test(d.cost)) return true;
    return !!(d.el && /[SMNFV]/.test(d.el) && !d.colorless);
  }

  function isColoredSource81(g, src) {
    if (!src) return false;
    if (typeof src === 'object' && src.id && C[src.id]) return isColoredDef81(C[src.id]);
    if (typeof src === 'object' && (src.cost || src.el || src.type)) return isColoredDef81(src);
    if (typeof src === 'number' && g) {
      const found = g.find(src);
      return found ? isColoredDef81(C[found.id]) : false;
    }
    return false;
  }

  function isHistoricDef81(g, pl, d) {
    if (!d) return false;
    if (MR.hasCardType(d, 'artifact')) return true;
    if (d.legendary) return true;
    return !!(MR.hasSubtype(d, 'Saga') || (d.types || []).includes('Saga'));
  }

  function updateEnduringStory81(g, pl) {
    const p = g.P(pl);
    if (!p) return false;
    if (p.l80EnduringStory) return true;
    const hasStoriedSource = p.field.some(x => F(C[x.id]).l80Storied && !isBlanked81(g, x));
    if (!hasStoriedSource) return false;
    const cnt = p.field.filter(x => {
      const d = C[x.id];
      return g.permanentType(x, 'artifact') || (d && d.legendary && !x.notLegendary) || (d && (MR.hasSubtype(d, 'Saga') || (d.types || []).includes('Saga')));
    }).length;
    if (cnt >= 3) {
      p.l80EnduringStory = true;
      g.log(g.who(pl) + ' consigue una historia perdurable (Storied).');
      return true;
    }
    return false;
  }

  function isDwarfSource81(g, pl, src) {
    if (!src) return false;
    const live = src.uid != null ? g.find(src.uid) : null;
    if (live) return live.pl === pl && g.hasType(live, 'Enano');
    const d = src.id && C[src.id];
    if (!d) return false;
    return (src.pl == null || src.pl === pl) && (g.cardHasType ? g.cardHasType(pl, d, 'Enano') : MR.hasSubtype(d, 'Enano'));
  }

  function doubleDwarfTriggers81(g, qBefore) {
    if (!g.q || g.q.length <= qBefore) return;
    const added = g.q.slice(qBefore);
    const extras = [];
    for (const item of added) {
      if (!item || item.l80BifurCopy || !item.src || item.pl == null) continue;
      if (!updateEnduringStory81(g, item.pl)) continue;
      if (!isDwarfSource81(g, item.pl, item.src)) continue;
      const bifurs = g.P(item.pl).field.filter(c => F(C[c.id]).l80Bifur && !isBlanked81(g, c)).length;
      for (let k = 0; k < bifurs; k++) {
        const clone = Object.assign({}, item, {
          l80BifurCopy: true,
          ops: item.ops ? JSON.parse(JSON.stringify(item.ops)) : []
        });
        if (item.targets) clone.targets = item.targets.slice();
        if (item.it) clone.it = JSON.parse(JSON.stringify(item.it));
        if (item.src) clone.src = Object.assign({}, item.src);
        extras.push(clone);
      }
    }
    if (extras.length) g.q.push(...extras);
  }

  function hasActiveForgeAnew81(g, pl) {
    return g.P(pl).field.some(x => F(C[x.id]).l81ForgeAnew && !isBlanked81(g, x));
  }

  function hasFreeFirstEquip81(g, pl) {
    const p = g.P(pl);
    if (!p || p.l81EquipUsedTurn === g.s.turn || p.l80BruenorEquipTurn === g.s.turn) return false;
    if (g.s.active === pl && hasActiveForgeAnew81(g, pl)) return true;
    const hasKili = p.field.some(x => F(C[x.id]).l81Kili && !isBlanked81(g, x));
    if (hasKili && updateEnduringStory81(g, pl)) return true;
    return false;
  }

  function canAttachAuraTo81(g, auraCard, host) {
    if (!auraCard || !host || !C[auraCard.id]) return false;
    const d = C[auraCard.id];
    const colAura = d.col && d.col.aura;
    if (colAura === 'b1_production' && (!g.permanentType(host, 'artifact') || host.pl !== (auraCard.owner == null ? host.pl : auraCard.owner))) {
      return false;
    }
    if (g.kw(host, 'shroud')) return false;
    if (host.l81ProtAllColorsTurn === g.s.turn && isColoredDef81(d)) return false;
    return true;
  }

  /* ── Helpers genéricos de Convocar (Markov Baron / l81Convoke) ── */
  function cloneCost81(cost) {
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

  function reduceByConvoke81(cost, cr) {
    const out = cloneCost81(cost);
    const d = C[cr.id];
    const cols = (d && d.el) || '';
    if (cols && out.c.length) {
      for (const ch of cols) {
        if (!'SMNFV'.includes(ch)) continue;
        const idx = out.c.findIndex(sym => (Array.isArray(sym) ? sym.includes(ch) : sym === ch));
        if (idx >= 0) {
          out.c.splice(idx, 1);
          return out;
        }
      }
    }
    if (out.g > 0) out.g -= 1;
    return out;
  }

  function remainingConvokeCost81(g, baseCost, pickedUids) {
    let rem = cloneCost81(baseCost);
    for (const uid of pickedUids || []) {
      const cr = g.find(uid);
      if (cr) rem = reduceByConvoke81(rem, cr);
    }
    return rem;
  }

  function convokeMatchScore81(cr, remCost) {
    const cols = (C[cr.id] && C[cr.id].el) || '';
    for (const sym of (remCost && remCost.c) || []) {
      const syms = Array.isArray(sym) ? sym : [sym];
      if (syms.some(s => cols.includes(s))) return 2;
    }
    return remCost && remCost.g > 0 ? 1 : 0;
  }

  function canPayWithConvoke81(g, pl, baseCost, pickedUids) {
    const pickedSet = new Set(pickedUids || []);
    const saved = [];
    for (const uid of pickedSet) {
      const cr = g.find(uid);
      if (cr && !cr.tapped) { saved.push(cr); cr.tapped = true; }
    }
    try {
      let rem = remainingConvokeCost81(g, baseCost, pickedUids);
      if (g.payment(pl, rem) !== null) return true;
      const avail = g.creatures(pl).filter(c => !c.tapped && !pickedSet.has(c.uid));
      avail.sort((a, b) => convokeMatchScore81(b, rem) - convokeMatchScore81(a, rem));
      for (const cr of avail) {
        cr.tapped = true;
        saved.push(cr);
        rem = reduceByConvoke81(rem, cr);
        if (g.payment(pl, rem) !== null) return true;
      }
      return false;
    } finally {
      for (const cr of saved) cr.tapped = false;
    }
  }

  /* ── 1. Lizard Blades (Reconfigure): mientras está anexada deja de ser criatura ── */
  P.isCreature = function (c) {
    if (c && C[c.id] && F(C[c.id]).l81Reconfigure && c.attached) return false;
    return B.isCreature.apply(this, arguments);
  };

  /* ── 2. Stats: Nettlecyst, Hone counters (Dwalin), An Unexpected Party y Fíli ── */
  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c || !this.isCreature(c)) return s;
    const p = this.P(c.pl);
    if (!p) return s;

    const att = this.attachedTo ? this.attachedTo(c) : [];
    for (const a of att) {
      if (a.honeCounters > 0) s.p += a.honeCounters;
      if (F(C[a.id]).l81Nettlecyst && !isBlanked81(this, a)) {
        const aeCnt = p.field.filter(x => this.permanentType(x, 'artifact') || this.permanentType(x, 'enchantment')).length;
        s.p += aeCnt;
        s.t += aeCnt;
      }
    }

    const storied = updateEnduringStory81(this, c.pl);
    for (const perm of p.field) {
      if (isBlanked81(this, perm)) continue;
      const pf = F(C[perm.id]);
      if (pf.l81UnexpectedParty && perm.l81ChosenType && this.hasType(c, perm.l81ChosenType)) {
        s.p += 2;
        s.t += 2;
      }
      if (pf.l81FiliAnthem && storied) {
        s.p += 1;
        s.t += 1;
      }
    }
    return s;
  };

  /* ── 3. Palabras clave: Lizard Blades (double) y Dáin's Company (lifelink) ── */
  P.kw = function (c, k) {
    if (c && !this.blanked(c)) {
      if (k === 'double' && this.attachedTo) {
        for (const a of this.attachedTo(c)) {
          if (F(C[a.id]).l81LizardDouble && !isBlanked81(this, a)) return true;
        }
      }
      if (k === 'lifelink' && F(C[c.id]).l81DainCompanyLifelink) {
        if (this.creatures(c.pl).some(x => x.uid !== c.uid && this.hasType(x, 'Enano'))) return true;
      }
    }
    return B.kw.apply(this, arguments);
  };

  /* ── 4. Reconfigure + habilidades activadas + Forge Anew + Kíli ── */
  P.abilities = function (c) {
    const out = B.abilities.apply(this, arguments);
    if (!c || !C[c.id]) return out;
    if (F(C[c.id]).l81Reconfigure && !isBlanked81(this, c)) {
      const rCost = parseCost(F(C[c.id]).l81Reconfigure || '2');
      out.push({ kind: 'l81_reconf_attach', cost: rCost, target: 'own', sorcery: true, label: 'Reconfigurar · anexar ({2})' });
      if (c.attached) {
        out.push({ kind: 'l81_reconf_unattach', cost: { g: rCost.g, c: (rCost.c || []).slice() }, sorcery: true, label: 'Reconfigurar · desanexar ({2})' });
      }
    }
    return out;
  };

  P.abilityTargets = function (c, a) {
    let list = B.abilityTargets.apply(this, arguments);
    if (c && a && a.kind === 'l81_reconf_attach') {
      list = list.filter(u => u !== c.uid);
    }
    if (c && isColoredSource81(this, c)) {
      list = list.filter(u => {
        const t = typeof u === 'number' ? this.find(u) : null;
        return !t || t.l81ProtAllColorsTurn !== this.s.turn;
      });
    }
    return list;
  };

  P.abilityCost = function (c, a) {
    const cost = B.abilityCost.apply(this, arguments);
    if (!c || !a) return cost;
    if (a.l81LonelyAct) {
      const eqN = this.P(c.pl).field.filter(x => isEquipCard81(C[x.id])).length;
      cost.g = Math.max(0, (cost.g || 0) - eqN);
    }
    if (a.mechEquip && hasFreeFirstEquip81(this, c.pl)) {
      cost.g = 0;
      cost.c = [];
    }
    return cost;
  };

  P.abilityOK = function (c, a, k) {
    if (!c || !a) return B.abilityOK.apply(this, arguments);
    if (C[c.id] && BLANKED_ACTIVATIONS_81.has(c.id) && isBlanked81(this, c)) return false;

    if (a.l81MagdaTutor) {
      return this.P(c.pl).field.filter(x => isTreasure81(x)).length >= 5;
    }
    if (a.l81GloinGoad) {
      if (c.tapped || (this.isCreature(c) && c.sick && !this.kw(c, 'haste'))) return false;
      if (!this.canInstant(c.pl)) return false;
      if (!this.P(c.pl).field.some(x => isTreasure81(x))) return false;
      return this.abilityTargets(c, a).length > 0;
    }
    if (a.kind === 'l81_reconf_attach') {
      if (!this.canAct(c.pl)) return false;
      if (!this.abilityTargets(c, a).length) return false;
      return this.payment(c.pl, this.abilityCost(c, a)) !== null;
    }
    if (a.kind === 'l81_reconf_unattach') {
      if (!c.attached || !this.canAct(c.pl)) return false;
      return this.payment(c.pl, this.abilityCost(c, a)) !== null;
    }
    if (a.mechEquip && this.s.active === c.pl && !isBlanked81(this, c) && hasActiveForgeAnew81(this, c.pl)) {
      if (!this.canInstant(c.pl)) return false;
      return this.abilityTargets(c, a).length > 0;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, ref, k, target, paidCosts) {
    const c = this.current(ref);
    const a = c && this.abilities(c)[k];
    if (c && a && a.l81MagdaTutor) {
      if (!this.abilityOK(c, a, k)) return false;
      const trs = this.P(pl).field.filter(x => isTreasure81(x))
        .sort((x, y) => (y.tapped ? 1 : 0) - (x.tapped ? 1 : 0))
        .slice(0, 5);
      if (trs.length < 5) return false;
      this.sacrifice(trs);
      const p = this.P(pl);
      const cands = p.lib.filter(x => C[x.id] && (MR.hasCardType(C[x.id], 'artifact') || (this.cardHasType ? this.cardHasType(pl, C[x.id], 'Dragón') : MR.hasSubtype(C[x.id], 'Dragón'))));
      if (!cands.length) {
        if (this.shuffle) this.shuffle(p.lib);
        this.flush();
        return true;
      }
      if (pl !== 0 || this.P(0).ai) {
        const best = cands.slice().sort((x, y) => (parseCost ? (parseCost(C[y.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[x.id].cost || '').mv || 0) : 0))[0];
        const ix = p.lib.findIndex(x => x.uid === best.uid);
        if (ix >= 0) {
          const picked = p.lib.splice(ix, 1)[0];
          this.enter(pl, picked, {});
        }
        if (this.shuffle) this.shuffle(p.lib);
        this.flush();
        return true;
      }
      this.ask(
        0,
        C[c.id].name,
        'Puedes buscar una carta de artefacto o Dragón en tu biblioteca y ponerla en el campo.',
        { kind: 'l81_magda_tutor', pl },
        cands.map(x => ({
          label: C[x.id].name + ' (' + (C[x.id].cost || '0') + ')',
          id: x.id,
          value: x.uid,
          score: 10
        })).concat([{ label: 'No encontrar · barajar', value: null, score: 0 }])
      );
      return true;
    }

    if (c && a && a.l81GloinGoad) {
      if (!this.abilityOK(c, a, k)) return false;
      if (target == null) {
        this.ask(
          pl,
          C[c.id].name + ' · objetivo',
          'Elige una criatura objetivo para incitarla.',
          { kind: 'col_ability_target', source: ref, k },
          this.targetChoices(pl, this.abilityTargets(c, a), false)
        );
        return true;
      }
      const tr = this.P(pl).field.filter(x => isTreasure81(x))
        .sort((x, y) => (y.tapped ? 1 : 0) - (x.tapped ? 1 : 0))[0];
      if (!tr) return false;
      c.tapped = true;
      this.emit({ t: 'tap', uid: c.uid });
      this.sacrifice([tr]);
      this.crime(pl, [target]);
      const applyGoad = () => {
        const t = this.find(target);
        if (t) {
          t.goadedBy = pl;
          this.log(C[t.id].name + ' queda incitada hasta tu próximo turno.');
        }
      };
      if (this.offerWard && this.wardFor && this.wardFor(pl, target)) {
        this.offerWard(pl, target, { kind: 'queuedOps', paid: [{ k: 'mech', a: 'l81GloinApplyGoad', targetUid: target, goadPl: pl }], declined: [] });
        return true;
      }
      applyGoad();
      this.flush();
      return true;
    }

    if (c && a && (a.kind === 'l81_reconf_attach' || a.kind === 'l81_reconf_unattach')) {
      if (!this.abilityOK(c, a, k)) return false;
      if (a.kind === 'l81_reconf_attach' && target == null) {
        this.ask(
          pl,
          C[c.id].name + ' · Reconfigurar',
          'Elige la criatura propia a la que anexar.',
          { kind: 'col_ability_target', source: ref, k },
          this.targetChoices(pl, this.abilityTargets(c, a), true)
        );
        return true;
      }
      if (!this.pay(pl, this.abilityCost(c, a))) return false;
      if (a.kind === 'l81_reconf_attach') {
        const t = this.find(target);
        if (t) {
          c.attached = { uid: t.uid, instance: t.instance };
          this.leaveCombat(c.uid);
          this.log(C[c.id].name + ' se reconfigura sobre ' + C[t.id].name + '.');
        }
      } else {
        delete c.attached;
        this.log(C[c.id].name + ' se desanexa y vuelve a ser criatura.');
      }
      this.flush();
      return true;
    }

    if (c && a && a.kind === 'b1' && a.a === 'magda' && paidCosts) {
      if (!this.abilityOK(c, a, k)) return false;
      const toSac = [];
      for (const uid of paidCosts) {
        const x = this.find(uid);
        if (x) toSac.push(x);
      }
      if (toSac.length < 3) return false;
      this.sacrifice(toSac);
      this.createTokens(pl, 'bt_dragon', 1);
      this.flush();
      return true;
    }

    const isEquipNow = !!(c && a && a.mechEquip && target != null);
    const ok = B.useAbility.apply(this, arguments);
    if (ok && isEquipNow && !this.s.pending) {
      this.P(pl).l81EquipUsedTurn = this.s.turn;
    }
    return ok;
  };

  /* ── 5. Protección contra cada color (Akroma's Will) ── */
  P.legal = function (pl, d, slot, chosen) {
    let list = B.legal.apply(this, arguments);
    if (isColoredDef81(d)) {
      list = list.filter(u => {
        const c = typeof u === 'number' ? this.find(u) : null;
        return !c || c.l81ProtAllColorsTurn !== this.s.turn;
      });
    }
    return list;
  };

  P.canBlock = function (b, a) {
    if (a && a.l81ProtAllColorsTurn === this.s.turn && b && isColoredSource81(this, b)) return false;
    return B.canBlock.apply(this, arguments);
  };

  P.hurt = function (c, n, dt, fromPl, src) {
    if (c && n > 0 && c.l81ProtAllColorsTurn === this.s.turn) {
      const realSrc = src || this._b1DamageSource;
      if (realSrc && isColoredSource81(this, realSrc)) {
        this.emit({ t: 'prevent', uid: c.uid, n });
        return 0;
      }
    }
    return B.hurt.apply(this, arguments);
  };

  P.cleanup = function (i) {
    for (const p of this.s.players) {
      for (const c of p.field) delete c.l81ProtAllColorsTurn;
    }
    return B.cleanup.apply(this, arguments);
  };

  P.sba = function () {
    for (const p of this.s.players) {
      for (const a of p.field.slice()) {
        if (!this.current(a)) continue;
        if (F(C[a.id]).l81Reconfigure && a.attached) {
          const h = this.current(a.attached);
          if (!h || !this.isCreature(h)) delete a.attached;
        }
        if (isAuraCard81(C[a.id]) && isColoredDef81(C[a.id]) && a.attached) {
          const h = this.current(a.attached);
          if (h && h.l81ProtAllColorsTurn === this.s.turn) {
            this.die([a]);
          }
        }
      }
    }
    return B.sba.apply(this, arguments);
  };

  /* ── 6. Costes, Convoke (Markov Baron), Jet Medallion y lanzamientos ── */
  P.spellCost = function (pl, d, a) {
    if (this._l81ConvokeFreeCheck && d && F(d).l81Convoke) return { g: 0, c: [] };
    if (this._l81ConvokeOverrideCost && d && d.id === this._l81ConvokeOverrideId) {
      return cloneCost81(this._l81ConvokeOverrideCost);
    }
    const cost = B.spellCost.apply(this, arguments);
    if (!d || !cost || (a && a.free)) return cost;
    const isBlack = (d.el || '').includes('N') || (d.cost || '').includes('N');
    if (isBlack) {
      const meds = this.P(pl).field.filter(x => F(C[x.id]).l81JetMedallion && !isBlanked81(this, x)).length;
      if (meds > 0) cost.g = Math.max(0, (cost.g || 0) - meds);
    }
    return cost;
  };

  P.mainPlayableNow = function (i, uid) {
    const c = this.P(i).hand.find(x => x.uid === uid);
    if (c && F(C[c.id]).l81NeedsGraveCreature) {
      if (!this.P(i).grave.some(g => C[g.id] && C[g.id].type === 'creature')) return false;
    }
    return B.mainPlayableNow.apply(this, arguments);
  };

  P.playable = function (pl, uid) {
    const p = this.P(pl);
    const card = p && p.hand ? p.hand.find(x => x.uid === uid) : null;
    const d = card && C[card.id];
    if (card && d && F(d).l81NeedsGraveCreature) {
      if (!p.grave.some(g => C[g.id] && C[g.id].type === 'creature')) return false;
    }
    if (card && d && F(d).l81Convoke) {
      if (!this.canAct(pl)) return false;
      const fullCost = this.spellCost(pl, d, { zone: 'hand', card, targets: [] });
      if (!canPayWithConvoke81(this, pl, fullCost, [])) return false;
      this._l81ConvokeFreeCheck = true;
      try {
        return B.playable.apply(this, arguments);
      } finally {
        delete this._l81ConvokeFreeCheck;
      }
    }
    return B.playable.apply(this, arguments);
  };

  P.play = function (pl, uid, targets) {
    const p = this.P(pl);
    const card = p && p.hand ? p.hand.find(x => x.uid === uid) : null;
    const d = card && C[card.id];
    if (card && d && F(d).l81Convoke && !this._l81ConvokeSkip && this.playable(pl, uid)) {
      const untapped = this.creatures(pl).filter(c => !c.tapped);
      const baseCost = this.spellCost(pl, d, { zone: 'hand', card, targets: targets || [] });
      if (untapped.length > 0 && (baseCost.g > 0 || (baseCost.c || []).length > 0)) {
        const canManaNow = this.payment(pl, baseCost) !== null;
        const choices = untapped
          .filter(c => canPayWithConvoke81(this, pl, baseCost, [c.uid]))
          .map(c => ({
            label: 'Convocar · girar ' + C[c.id].name + (convokeMatchScore81(c, baseCost) > 1 ? ' (color o {1})' : ' ({1})'),
            id: c.id,
            value: c.uid,
            score: convokeMatchScore81(c, baseCost) * 5
          }));
        if (choices.length) {
          if (canManaNow) choices.push({ label: 'Lanzar pagando maná restante', value: 'launch', score: 3 });
          choices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
          this.ask(
            pl,
            d.name + ' · Convocar',
            'Gira criaturas para ayudar a pagar el coste; cada criatura del color requerido paga un símbolo de color o {1}.',
            { kind: 'l81_convoke', pl, uid, targets: targets || [], picked: [], baseCost: cloneCost81(baseCost) },
            choices
          );
          return true;
        }
      }
    }
    return B.play.apply(this, arguments);
  };

  P.launch = function (pl, a) {
    if (a && a.card && a.card.id === 'mox41_an_unexpected_party' && a.face === 'adventure' && a.x == null && !a.free && a.zone !== 'copy') {
      const advId = this.advCard ? this.advCard('mox41_an_unexpected_party') : 'mox41_an_unexpected_party__adv';
      const advDef = C[advId];
      if (advDef) {
        const maxSources = this.manaSources(pl, { g: 0, c: [] }).length + 4;
        const choices = [];
        for (let x = 0; x <= maxSources; x++) {
          const probe = Object.assign({}, a, { x });
          const cost = this.spellCost(pl, advDef, probe);
          if (this.payment(pl, cost) !== null) {
            choices.push({ label: 'X = ' + x + ' (' + x + ' Enano' + (x === 1 ? '' : 's') + ' 2/2)', value: x, score: x === 0 ? 1 : 5 + x });
          }
        }
        if (!choices.length) return false;
        this.ask(
          pl,
          'At the Door · elige X',
          'X determina cuántas fichas de Enano 2/2 rojas creas y se suma al coste genérico.',
          { kind: 'l81_at_the_door_x', pl, a },
          choices
        );
        return true;
      }
    }
    if (a && a.card && a.card.id === 'mox41_an_unexpected_party' && a.face === 'adventure' && a.x != null) {
      a.card = Object.assign({}, a.card, { xPaid: a.x });
    }
    return B.launch.apply(this, arguments);
  };

  /* ── 7. Eventos, disparos de lanzamiento, entrada, muerte y crimen ── */
  P.emit = function (e) {
    const qBefore81 = this.q ? this.q.length : 0;
    const r = B.emit.apply(this, arguments);
    if (e && e.t === 'tap') {
      const c = this.find(e.uid);
      if (c && this.hasType(c, 'Enano')) {
        for (const mg of this.P(c.pl).field) {
          if (F(C[mg.id]).l81MagdaOutlaw && !isBlanked81(this, mg)) {
            this.q.push({ pl: c.pl, src: mg, ops: [{ k: 'token', id: 'ct_treasure', n: 1 }], name: C[mg.id].name });
          }
        }
      }
    } else if (e && e.t === 'attack') {
      const pl = e.pl;
      for (const uid of e.uids || []) {
        const c = this.find(uid);
        if (c && c.tapped && this.hasType(c, 'Enano')) {
          for (const mg of this.P(pl).field) {
            if (F(C[mg.id]).l81MagdaOutlaw && !isBlanked81(this, mg)) {
              this.q.push({ pl, src: mg, ops: [{ k: 'token', id: 'ct_treasure', n: 1 }], name: C[mg.id].name });
            }
          }
        }
      }
    }
    doubleDwarfTriggers81(this, qBefore81);
    return r;
  };

  P.afterCast = function (pl, a) {
    const r = B.afterCast.apply(this, arguments);
    const qBefore81 = this.q.length;
    if (a && a.card && !a.l79Copy && !a.b2copy && isHistoricDef81(this, pl, C[a.card.id])) {
      for (const gl of this.P(pl).field) {
        if (F(C[gl.id]).l81Gloin && !isBlanked81(this, gl) && gl.l81GloinTurn !== this.s.turn) {
          gl.l81GloinTurn = this.s.turn;
          this.q.push({ pl, src: gl, ops: [{ k: 'token', id: 'ct_treasure', n: 1 }], name: C[gl.id].name });
        }
      }
    }
    doubleDwarfTriggers81(this, qBefore81);
    return r;
  };

  P.enter = function (pl, card, opt) {
    const c = B.enter.apply(this, arguments);
    if (!c) return c;
    const qBefore81 = this.q.length;
    const d = C[c.id];
    const p = this.P(pl);

    updateEnduringStory81(this, pl);

    if (F(d).l81LonelyMountain && p.field.some(x => x.uid !== c.uid && isEquipCard81(C[x.id]))) {
      c.tapped = false;
    }

    if (!(opt && opt.b2noTriggers)) {
      if (F(d).l81UnexpectedParty && !(opt && opt.l81ChosenTypeDone)) {
        this.q.unshift({
          pl,
          src: c,
          ops: [{ k: 'mech', a: 'l81UnexpectedChoose', srcUid: c.uid }],
          name: d.name
        });
      }

      if (this.isCreature(c) && this.hasType(c, 'Enano')) {
        for (const bl of p.field) {
          if (F(C[bl.id]).l81Balin && !isBlanked81(this, bl)) {
            this.q.push({ pl, src: bl, ops: [{ k: 'mech', a: 'l81BalinTrigger', srcUid: bl.uid }], name: C[bl.id].name });
          }
        }
        for (const kl of p.field) {
          if (kl.uid !== c.uid && F(C[kl.id]).l81Kili && !isBlanked81(this, kl) && kl.l81KiliTurn !== this.s.turn) {
            kl.l81KiliTurn = this.s.turn;
            this.q.push({ pl, src: kl, ops: [{ k: 'draw', n: 1 }], name: C[kl.id].name });
          }
        }
      }

      if (isEquipCard81(d)) {
        for (const kl of p.field) {
          if (kl.uid !== c.uid && F(C[kl.id]).l81Kili && !isBlanked81(this, kl) && kl.l81KiliTurn !== this.s.turn) {
            kl.l81KiliTurn = this.s.turn;
            this.q.push({ pl, src: kl, ops: [{ k: 'draw', n: 1 }], name: C[kl.id].name });
          }
        }
      }
    }

    doubleDwarfTriggers81(this, qBefore81);
    return c;
  };

  P.die = function (list) {
    const dying = (list || [])
      .filter(c => this.current(c) && this.isCreature(c))
      .map(c => ({ uid: c.uid, pl: c.pl, stats: this.stats(c) }));
    const arnyns = [];
    for (const side of [0, 1]) {
      for (const ar of this.P(side).field) {
        if (F(C[ar.id]).l81Arnyn && !isBlanked81(this, ar)) {
          arnyns.push({ pl: side, uid: ar.uid, id: ar.id, instance: ar.instance });
        }
      }
    }
    const r = B.die.apply(this, arguments);
    const qBefore81 = this.q.length;
    for (const dead of dying) {
      if (dead.stats.p > 1 && dead.stats.t > 1) continue;
      for (const ar of arnyns) {
        if (dead.pl === ar.pl) {
          this.q.push({
            pl: ar.pl,
            src: ar,
            ops: [{ k: 'mech', a: 'l81ArnynDrain' }],
            name: 'Arnyn, Deathbloom Botanist'
          });
        }
      }
    }
    doubleDwarfTriggers81(this, qBefore81);
    return r;
  };

  P.crime = function (pl, targets) {
    const opp = 1 - pl;
    const oppGraveHit = (targets || []).some(uid => this.P(opp).grave.some(x => x.uid === uid));
    if (oppGraveHit) {
      return B.crime.call(this, pl, ['P' + opp]);
    }
    return B.crime.apply(this, arguments);
  };

  /* ── 8. Operaciones AV_OPS / P.op ── */
  const OPS81 = {
    l81AkromaWill(o, ctx) {
      const g = this, pl = ctx.pl;
      if (!g.creatures(pl).length) return;
      if (pl !== 0 || g.P(0).ai) {
        for (const c of g.creatures(pl)) {
          for (const kw of ['flying', 'vigilance', 'double']) {
            if (!c.tkw.includes(kw)) c.tkw.push(kw);
          }
        }
        return;
      }
      g.ask(
        0,
        "Akroma's Will",
        'Elige un modo para tus criaturas hasta el final del turno.',
        { kind: 'l81_akroma_will', pl },
        [
          { label: 'Volar, vigilancia y dañar dos veces', value: 'offense', score: 10 },
          { label: 'Vínculo vital, indestructible y protección contra cada color', value: 'defense', score: 8 }
        ]
      );
    },

    l81LivingWeapon(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src && g.find(ctx.src.uid);
      const made = g.createTokens(pl, o.tok || 'mox41_tok_germ', 1);
      if (src && made && made[0]) {
        src.attached = { uid: made[0].uid, instance: made[0].instance };
      }
    },

    l81ForgeAnewEtb(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked81(g, src)) return;
      const eqs = p.grave.filter(x => C[x.id] && isEquipCard81(C[x.id]));
      if (!eqs.length) return;
      if (pl !== 0 || g.P(0).ai || eqs.length === 1) {
        const best = eqs.slice().sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
        const ix = p.grave.findIndex(x => x.uid === best.uid);
        if (ix >= 0) g.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
        return;
      }
      g.ask(
        0,
        'Forge Anew',
        'Elige una carta de Equipo de tu cementerio para devolverla al campo.',
        { kind: 'l81_forge_etb', pl },
        eqs.map(x => ({
          label: 'Devolver ' + C[x.id].name,
          id: x.id,
          value: x.uid,
          score: 10 + (parseCost ? (parseCost(C[x.id].cost || '').mv || 0) : 0)
        }))
      );
    },

    l81GloinApplyGoad(o, ctx) {
      const g = this, t = g.find(o.targetUid);
      if (t) t.goadedBy = o.goadPl;
    },

    l81UnfinishedBusiness(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const crs = p.grave.filter(x => C[x.id] && C[x.id].type === 'creature');
      if (!crs.length) return;
      const finishReturn = (crUid, attUids) => {
        const crIx = p.grave.findIndex(x => x.uid === crUid);
        if (crIx < 0) return;
        const ent = g.enter(pl, p.grave.splice(crIx, 1)[0], { fromGrave: true });
        if (!ent) return;
        for (const aUid of (attUids || []).slice(0, 2)) {
          const ax = p.grave.findIndex(x => x.uid === aUid);
          if (ax < 0) continue;
          const card = p.grave[ax];
          if (isAuraCard81(C[card.id]) && !canAttachAuraTo81(g, card, ent)) {
            g.log(C[card.id].name + ' no puede encantar a ' + C[ent.id].name + ' y permanece en el cementerio.');
            continue;
          }
          const entAtt = g.enter(pl, p.grave.splice(ax, 1)[0], { fromGrave: true });
          if (entAtt) entAtt.attached = { uid: ent.uid, instance: ent.instance };
        }
      };

      if (pl !== 0 || g.P(0).ai) {
        const bestCr = crs.slice().sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
        const attCands = p.grave.filter(x => x.uid !== bestCr.uid && C[x.id] && (isEquipCard81(C[x.id]) || isAuraCard81(C[x.id])))
          .sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0))
          .slice(0, 2)
          .map(x => x.uid);
        finishReturn(bestCr.uid, attCands);
        return;
      }

      if (crs.length === 1) {
        const onlyCr = crs[0];
        const atts = p.grave.filter(x => x.uid !== onlyCr.uid && C[x.id] && (isEquipCard81(C[x.id]) || isAuraCard81(C[x.id])));
        if (!atts.length) {
          finishReturn(onlyCr.uid, []);
          return;
        }
        g.ask(
          0,
          'Unfinished Business (Auras/Equipos)',
          'Elige hasta 2 cartas de Aura y/o Equipo de tu cementerio para anexarlas a ' + C[onlyCr.id].name + '.',
          { kind: 'l81_unfin_att', pl, crUid: onlyCr.uid, picked: [] },
          atts.map(x => ({ label: 'Anexar ' + C[x.id].name, id: x.id, value: x.uid, score: 10 }))
            .concat([{ label: 'Continuar sin anexar más', value: 'done', score: 0 }])
        );
        return;
      }

      g.ask(
        0,
        'Unfinished Business',
        'Elige una carta de criatura de tu cementerio para devolver al campo.',
        { kind: 'l81_unfin_cr', pl },
        crs.map(x => ({
          label: 'Devolver ' + C[x.id].name,
          id: x.id,
          value: x.uid,
          score: 10 + (parseCost ? (parseCost(C[x.id].cost || '').mv || 0) : 0)
        }))
      );
    },

    l81UnexpectedChoose(o, ctx) {
      const g = this, pl = ctx.pl, src = g.find(o.srcUid);
      if (!src || isBlanked81(g, src)) return;
      const p = g.P(pl);
      const counts = {};
      for (const x of p.field.concat(p.hand, p.lib)) {
        const d = C[x.id];
        if (!d) continue;
        for (const t of (d.types || [])) {
          if (['Equipo', 'Equipment', 'Vehículo', 'Vehicle', 'Comida', 'Food', 'Tesoro', 'Treasure', 'Saga', 'Montaña', 'Llanura', 'Pantano', 'Isla', 'Bosque'].includes(t)) continue;
          counts[t] = (counts[t] || 0) + 1;
        }
      }
      counts['Enano'] = (counts['Enano'] || 0) + 1;
      const types = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
      if (pl !== 0 || g.P(0).ai) {
        src.l81ChosenType = types[0] || 'Enano';
        g.log('An Unexpected Party elige el tipo ' + src.l81ChosenType + '.');
        return;
      }
      g.ask(
        0,
        'An Unexpected Party',
        'Elige un tipo de criatura (+2/+2 a tus criaturas de ese tipo).',
        { kind: 'l81_unexpected_type', pl, srcUid: src.uid },
        types.map(t => ({ label: t + ' (' + counts[t] + ')', value: t, score: counts[t] }))
      );
    },

    l81AtTheDoor(o, ctx) {
      const g = this, pl = ctx.pl;
      const cardX = ctx.card && ctx.card.xPaid != null ? ctx.card.xPaid : null;
      const n = ctx.x != null ? ctx.x : (cardX != null ? cardX : 0);
      if (n > 0) g.createTokens(pl, 'mox41_tok_dwarf22', n);
    },

    l81OriEtb(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl;
      const targets = g.P(opp).field.filter(x => g.permanentType(x, 'artifact') || g.permanentType(x, 'enchantment'));
      if (!targets.length) return;
      let destroyed = 0;
      if (g.destroyPermanents) {
        g.destroyPermanents(targets);
        destroyed = targets.filter(t => !g.current(t)).length;
      } else {
        const removable = targets.filter(x => !g.kw(x, 'indestructible'));
        destroyed = removable.length;
        if (destroyed) g.die(removable);
      }
      if (destroyed > 0) g.gain(pl, destroyed);
    },

    l81DainCompanyEtb(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const top4 = p.lib.splice(0, Math.min(4, p.lib.length));
      if (!top4.length) return;
      const hits = top4.filter(c => C[c.id] && ((g.cardHasType ? g.cardHasType(pl, C[c.id], 'Enano') : MR.hasSubtype(C[c.id], 'Enano')) || isEquipCard81(C[c.id])));
      const putRestRandomBottom = pickedUid => {
        const rest = top4.filter(c => c.uid !== pickedUid);
        for (let i = rest.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = rest[i]; rest[i] = rest[j]; rest[j] = tmp;
        }
        p.lib.push(...rest);
      };
      if (!hits.length) {
        putRestRandomBottom(null);
        return;
      }
      if (pl !== 0 || g.P(0).ai) {
        const pick = hits[0];
        g.emit({ t: 'reveal', pl, ids: [pick.id], reason: "Dáin's Company" });
        p.hand.push(pick);
        putRestRandomBottom(pick.uid);
        return;
      }
      g.ask(
        0,
        "Dáin's Company",
        'Puedes revelar una carta de Enano o Equipo de entre las 4 superiores y ponerla en tu mano.',
        { kind: 'l81_dain_company', pl, top4Uids: top4.map(c => c.uid), cards: top4.map(c => Object.assign({}, c)) },
        hits.map(c => ({
          label: 'Revelar y tomar ' + C[c.id].name,
          id: c.id,
          value: c.uid,
          score: 10
        })).concat([{ label: 'No poner ninguna en mano', value: null, score: 0 }])
      );
    },

    l81DainBurn(o, ctx) {
      const g = this, pl = ctx.pl;
      const src = ctx.src && g.current(ctx.src) || ctx.src;
      if (src && isBlanked81(g, src)) return;
      const n = g.creatures(pl).filter(c => g.hasType(c, 'Enano')).length;
      if (n > 0) g.damageToPlayer(1 - pl, n, pl, src);
    },

    l81DwalinHone(o, ctx) {
      const g = this, pl = ctx.pl;
      const src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked81(g, src)) return;
      let count = 0;
      for (const eq of g.P(pl).field) {
        if (isEquipCard81(C[eq.id])) {
          eq.honeCounters = (eq.honeCounters || 0) + 1;
          count++;
        }
      }
      if (count > 0) g.log('Dwalin pone un contador de afilado sobre ' + count + ' Equipo(s).');
    },

    l81BalinTrigger(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = g.find(o.srcUid) || (ctx.src && g.find(ctx.src.uid));
      if (src && isBlanked81(g, src)) return;
      const doWheel = () => {
        const handUids = p.hand.map(c => c.uid);
        let discarded = 0;
        for (const uid of handUids) {
          if (g.discard(pl, uid, true)) discarded++;
        }
        if (discarded > 0) g.draw(pl, discarded);
        if (updateEnduringStory81(g, pl) && discarded > 0) {
          g.damageToPlayer(1 - pl, discarded, pl, src || ctx.src);
        }
      };
      if (pl !== 0 || g.P(0).ai) {
        if (p.hand.length > 0 && updateEnduringStory81(g, pl)) doWheel();
        return;
      }
      g.ask(
        0,
        'Balin, Loremaster',
        '¿Descartar toda tu mano (' + p.hand.length + ' carta(s)) para robar la misma cantidad' + (updateEnduringStory81(g, pl) ? ' y hacer ese daño al oponente?' : '?'),
        { kind: 'l81_balin_wheel', pl, srcUid: src ? src.uid : null },
        [
          { label: 'Descartar mano (' + p.hand.length + ') y robar X', value: true, score: updateEnduringStory81(g, pl) ? 10 : 2 },
          { label: 'No descartar', value: false, score: 5 }
        ]
      );
    },

    l81BloodlineNecro(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = ctx.src && g.find(ctx.src.uid);
      if (src && isBlanked81(g, src)) return;
      const cands = p.grave.filter(x => C[x.id] && C[x.id].type === 'creature' && (
        (g.cardHasType ? g.cardHasType(pl, C[x.id], 'Vampiro') : MR.hasSubtype(C[x.id], 'Vampiro')) ||
        (g.cardHasType ? g.cardHasType(pl, C[x.id], 'Hechicero') : MR.hasSubtype(C[x.id], 'Hechicero'))
      ));
      if (!cands.length) return;
      if (pl !== 0 || g.P(0).ai) {
        const best = cands.slice().sort((a, b) => (parseCost ? (parseCost(C[b.id].cost || '').mv || 0) : 0) - (parseCost ? (parseCost(C[a.id].cost || '').mv || 0) : 0))[0];
        const ix = p.grave.findIndex(x => x.uid === best.uid);
        if (ix >= 0) g.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
        return;
      }
      g.ask(
        0,
        'Bloodline Necromancer',
        'Puedes devolver una carta de criatura Vampiro o Hechicero objetivo de tu cementerio al campo.',
        { kind: 'l81_bloodline_necro', pl },
        cands.map(x => ({
          label: 'Devolver ' + C[x.id].name,
          id: x.id,
          value: x.uid,
          score: 10 + (parseCost ? (parseCost(C[x.id].cost || '').mv || 0) : 0)
        })).concat([{ label: 'No devolver', value: null, score: 0 }])
      );
    },

    l81ArnynDrain(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl;
      g.crime(pl, ['P' + opp]);
      g.lose(opp, 2);
      g.gain(pl, 2);
    }
  };

  Object.assign(AV, OPS81);

  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && OPS81[o.a]) {
      return OPS81[o.a].call(this, o, ctx);
    }
    return B.op.apply(this, arguments);
  };

  /* ── 9. P.chooseExtra: decisiones JSON-serializables l81_* ── */
  P.chooseExtra = function (idx, inner) {
    const q = this.s.pending;
    const a = q && q.action;
    if (!a || !String(a.kind || '').startsWith('l81_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices && q.choices[idx];
    if (!Number.isInteger(idx) || !ch || ch.disabled) return false;
    const pl = a.pl != null ? a.pl : q.pl;
    const p = this.P(pl);
    const v = ch.value;
    this.s.pending = null;

    if (a.kind === 'l81_akroma_will') {
      if (v === 'offense') {
        for (const c of this.creatures(pl)) {
          for (const kw of ['flying', 'vigilance', 'double']) {
            if (!c.tkw.includes(kw)) c.tkw.push(kw);
          }
        }
      } else if (v === 'defense') {
        for (const c of this.creatures(pl)) {
          for (const kw of ['lifelink', 'indestructible']) {
            if (!c.tkw.includes(kw)) c.tkw.push(kw);
          }
          c.l81ProtAllColorsTurn = this.s.turn;
        }
      }
    } else if (a.kind === 'l81_magda_tutor') {
      if (v != null) {
        const ix = p.lib.findIndex(x => x.uid === v);
        if (ix >= 0) this.enter(pl, p.lib.splice(ix, 1)[0], {});
      }
      if (this.shuffle) this.shuffle(p.lib);
    } else if (a.kind === 'l81_forge_etb') {
      if (v != null) {
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) this.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
      }
    } else if (a.kind === 'l81_unfin_cr') {
      const cr = p.grave.find(x => x.uid === v);
      if (cr) {
        const atts = p.grave.filter(x => x.uid !== cr.uid && C[x.id] && (isEquipCard81(C[x.id]) || isAuraCard81(C[x.id])));
        if (!atts.length) {
          const ix = p.grave.findIndex(x => x.uid === v);
          if (ix >= 0) this.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
        } else {
          this.ask(
            0,
            'Unfinished Business (Auras/Equipos)',
            'Elige hasta 2 cartas de Aura y/o Equipo de tu cementerio para anexarlas a ' + C[cr.id].name + '.',
            { kind: 'l81_unfin_att', pl, crUid: cr.uid, picked: [] },
            atts.map(x => ({ label: 'Anexar ' + C[x.id].name, id: x.id, value: x.uid, score: 10 }))
              .concat([{ label: 'Continuar sin anexar más', value: 'done', score: 0 }])
          );
          return true;
        }
      }
    } else if (a.kind === 'l81_unfin_att') {
      const picked = (a.picked || []).slice();
      if (v !== 'done' && v != null && !picked.includes(v)) {
        picked.push(v);
        const rem = p.grave.filter(x => x.uid !== a.crUid && !picked.includes(x.uid) && C[x.id] && (isEquipCard81(C[x.id]) || isAuraCard81(C[x.id])));
        if (picked.length < 2 && rem.length > 0) {
          this.ask(
            0,
            'Unfinished Business (2.º anexo)',
            'Puedes elegir una segunda Aura o Equipo del cementerio.',
            { kind: 'l81_unfin_att', pl, crUid: a.crUid, picked },
            rem.map(x => ({ label: 'Anexar ' + C[x.id].name, id: x.id, value: x.uid, score: 10 }))
              .concat([{ label: 'Continuar', value: 'done', score: 0 }])
          );
          return true;
        }
      }
      const crIx = p.grave.findIndex(x => x.uid === a.crUid);
      if (crIx >= 0) {
        const ent = this.enter(pl, p.grave.splice(crIx, 1)[0], { fromGrave: true });
        if (ent) {
          for (const aUid of picked.slice(0, 2)) {
            const ax = p.grave.findIndex(x => x.uid === aUid);
            if (ax < 0) continue;
            const card = p.grave[ax];
            if (isAuraCard81(C[card.id]) && !canAttachAuraTo81(this, card, ent)) {
              this.log(C[card.id].name + ' no puede encantar a ' + C[ent.id].name + ' y permanece en el cementerio.');
              continue;
            }
            const entAtt = this.enter(pl, p.grave.splice(ax, 1)[0], { fromGrave: true });
            if (entAtt) entAtt.attached = { uid: ent.uid, instance: ent.instance };
          }
        }
      }
    } else if (a.kind === 'l81_unexpected_type') {
      const src = this.find(a.srcUid);
      if (src) src.l81ChosenType = v;
    } else if (a.kind === 'l81_at_the_door_x') {
      const castObj = Object.assign({}, a.a, { x: v });
      castObj.card = Object.assign({}, castObj.card, { xPaid: v });
      this.launch(pl, castObj);
      if (!this.s.pending && !inner) this.continueAfterChoice();
      return true;
    } else if (a.kind === 'l81_dain_company') {
      if (v != null) {
        const chosenCard = (a.cards || []).find(c => c.uid === v);
        if (chosenCard) {
          this.emit({ t: 'reveal', pl, ids: [chosenCard.id], reason: "Dáin's Company" });
          p.hand.push(chosenCard);
        }
      }
      const rest = (a.cards || []).filter(c => c.uid !== v);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = rest[i]; rest[i] = rest[j]; rest[j] = tmp;
      }
      p.lib.push(...rest);
    } else if (a.kind === 'l81_balin_wheel') {
      if (v) {
        const src = a.srcUid != null ? this.find(a.srcUid) : null;
        const handUids = p.hand.map(c => c.uid);
        let discarded = 0;
        for (const uid of handUids) {
          if (this.discard(pl, uid, true)) discarded++;
        }
        if (discarded > 0) this.draw(pl, discarded);
        if (updateEnduringStory81(this, pl) && discarded > 0) {
          this.damageToPlayer(1 - pl, discarded, pl, src);
        }
      }
    } else if (a.kind === 'l81_bloodline_necro') {
      if (v != null) {
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) this.enter(pl, p.grave.splice(ix, 1)[0], { fromGrave: true });
      }
    } else if (a.kind === 'l81_convoke') {
      if (v !== 'cancel') {
        const finalizeConvoke = pickedList => {
          const remCost = remainingConvokeCost81(this, a.baseCost, pickedList);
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
          this._l81ConvokeOverrideId = cardId;
          this._l81ConvokeOverrideCost = remCost;
          this._l81ConvokeSkip = true;
          let launched = false;
          try {
            launched = this.play(pl, a.uid, a.targets || []);
          } finally {
            delete this._l81ConvokeOverrideId;
            delete this._l81ConvokeOverrideCost;
            delete this._l81ConvokeSkip;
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
          const remAfter = remainingConvokeCost81(this, a.baseCost, picked);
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
              .filter(c => canPayWithConvoke81(this, pl, a.baseCost, picked.concat([c.uid])))
              .map(c => ({
                label: 'Convocar · girar ' + C[c.id].name + (convokeMatchScore81(c, remAfter) > 1 ? ' (color o {1})' : ' ({1})'),
                id: c.id,
                value: c.uid,
                score: convokeMatchScore81(c, remAfter) * 5
              }));
            if (nextChoices.length) {
              if (canManaNow) nextChoices.push({ label: 'Lanzar pagando maná restante', value: 'launch', score: 3 });
              nextChoices.push({ label: 'Cancelar', value: 'cancel', score: -5 });
              this.ask(
                pl,
                C[this.P(pl).hand.find(c => c.uid === a.uid).id].name + ' · Convocar',
                'Gira otra criatura para reducir el coste restante.',
                { kind: 'l81_convoke', pl, uid: a.uid, targets: a.targets || [], picked, baseCost: a.baseCost },
                nextChoices
              );
              return true;
            }
            finalizeConvoke(picked);
          }
        }
      }
    }

    if (!this.s.pending && !inner) this.continueAfterChoice();
    return true;
  };

  /* ── 10. Pre-registro de At the Door (mox41_an_unexpected_party__adv) ── */
  if (C.mox41_an_unexpected_party && P.advCard) {
    const advId = P.advCard.call({}, 'mox41_an_unexpected_party');
    if (C[advId]) {
      C[advId].name = 'At the Door';
      C[advId].displayName = 'At the Door';
      C[advId].cost = '2S';
      C[advId].type = 'sorcery';
      C[advId].cardTypes = ['sorcery'];
      C[advId].mech = Object.assign({}, C[advId].mech || {}, { x: true });
      C[advId].fx = [{ k: 'mech', a: 'l81AtTheDoor' }];
    }
  }
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
