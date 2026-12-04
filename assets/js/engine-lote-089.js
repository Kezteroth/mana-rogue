/* v0.2.89 — Motor de reglas y efectos para el lote 089 (auditoría de las 50 cartas de C2 · Storm).
 * Estado 100 % serializable en JSON (sobrevive a Duel.restore(JSON.parse(JSON.stringify(g.s)))). */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C, parseCost } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const AV = (MR.AV_OPS = MR.AV_OPS || {});
  const F = d => (d && d.mech) || {};
  const isInstOrSorcDef = d => !!(d && (d.type === 'instant' || d.type === 'sorcery'));
  const isNonCreatureSpellDef = d => !!(d && d.type !== 'creature' && d.type !== 'land');
  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));
  const isPermDef = d => !!(d && (d.type === 'creature' || d.type === 'artifact' || d.type === 'enchantment'));
  const mvOf = (g, id) => {
    const d = C[id];
    if (!d) return 0;
    if (MR.mv) return MR.mv(id);
    return parseCost ? (parseCost(d.cost || '').mv || 0) : 0;
  };
  const COLORS_ORDER = ['S', 'M', 'N', 'F', 'V'];

  const HOOKS = [
    'startTurn', 'finishStartTurn', 'clearMana', 'cleanup',
    'stats', 'manaSources', 'payment', 'spendManaSource', 'pay',
    'playable', 'launch', 'afterCast', 'sendSpellAway',
    'beginCombat', 'declareAttackers', 'avCombatHit', 'endCombat',
    'damageFactor', 'hurt', 'damageToPlayer',
    'abilities', 'abilityOK', 'useAbility', 'chooseExtra', 'continueAfterChoice', 'op'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  /* ── Utilidades compartidas ── */
  function fieldFlag(g, pl, key) {
    const p = g.P(pl);
    if (!p || !Array.isArray(p.field)) return [];
    return p.field.filter(c => c && c.id && C[c.id] && F(C[c.id])[key] && !isBlanked(g, c));
  }

  function hasFieldFlag(g, pl, key) {
    return fieldFlag(g, pl, key).length > 0;
  }

  function nextRng(g) {
    // v0.2.92: RNG del duelo con semilla (serializable en s.seed); lo demás queda como respaldo.
    if (typeof g.random === 'function') return g.random();
    if (typeof g.rand === 'function') return g.rand();
    if (typeof g.rng === 'function') return g.rng();
    if (g.s && g.s.seed != null) {
      let x = (Number(g.s.seed) || 1) + ((g.s.turn || 1) * 131) + ((g.q && g.q.length) || 0) * 17;
      x = ((x ^ (x << 13)) >>> 0);
      x = ((x ^ (x >>> 17)) >>> 0);
      g.s.seed = ((x ^ (x << 5)) >>> 0) || 1;
      return (g.s.seed % 10000) / 10000;
    }
    return Math.random();
  }

  function fireStormKilnCopy089(g, pl, count) {
    if (!(count > 0)) return;
    const artists = (g.P(pl).field || []).filter(c => c.id === 'b1_soc_255' && !isBlanked(g, c));
    for (const sk of artists) {
      for (let i = 0; i < count; i++) {
        g.q.push({
          pl,
          src: { uid: sk.uid, id: sk.id, instance: sk.instance, pl },
          ops: [{ k: 'token', id: 'ct_treasure', n: 1 }],
          name: C[sk.id].name
        });
      }
    }
  }

  function pushSpellCopies089(g, pl, a, copies, sourceLabel) {
    if (!(copies > 0) || !a || !a.card || !C[a.card.id]) return;
    const d = C[a.card.id];
    const mOps = (d.col && d.col.modes && a.mode != null && d.col.modes[a.mode] && d.col.modes[a.mode].ops) || d.fx || [];
    for (let i = 0; i < copies; i++) {
      g.q.push({
        pl,
        src: { uid: a.card.uid, id: a.card.id, owner: a.card.owner != null ? a.card.owner : pl, isCopy: true },
        ops: mOps.slice(),
        targets: (a.targets || []).slice(),
        x: a.x || 0,
        kicked: !!a.kicked,
        mode: a.mode,
        zone: 'copy',
        spell: true,
        isCopy: true,
        name: d.name + ' (copia' + (sourceLabel ? ' · ' + sourceLabel : '') + ')'
      });
    }
    if (isInstOrSorcDef(d)) {
      fireStormKilnCopy089(g, pl, copies);
    }
  }

  function enqueueFreeCopyCast089(g, pl, id, viaLabel) {
    if (!id || !C[id]) return false;
    const d = C[id];
    const sp = g.specs ? g.specs(d) : [];
    const legal0 = sp.length ? (g.legal ? g.legal(pl, d, 0, []) : []) : [];
    if (sp.length && !legal0.length && !(g.optionalTargets && g.optionalTargets(d))) {
      g.log(viaLabel + ': sin objetivos legales para ' + d.name + '.');
      return false;
    }
    const copyCard = g.mk ? g.mk(id) : { uid: g.s.nextUid++, id, owner: pl };
    const castArg = {
      card: copyCard,
      zone: null,
      targets: sp.length ? [legal0[0]] : [],
      free: true,
      x: 0,
      via: viaLabel,
      l89CopyCeaseExist: true
    };
    if (sp.length && legal0.length > 1) {
      g.ask(pl, d.name + ' · objetivo (' + viaLabel + ')', 'Elige un objetivo para lanzar copia de ' + d.name + ' gratis.',
        { kind: 'l89_free_cast_target', pl, castArg },
        g.targetChoices ? g.targetChoices(pl, legal0, sp[0] === 'own') : legal0.map(u => ({ label: String(u), value: u, score: 5 })));
      return true;
    }
    return g.launch(pl, castArg);
  }

  function enqueueGraveFreeCast089(g, pl, cardObj, exileInstead, viaLabel) {
    if (!cardObj || !C[cardObj.id]) return false;
    const d = C[cardObj.id];
    const sp = g.specs ? g.specs(d) : [];
    const legal0 = sp.length ? (g.legal ? g.legal(pl, d, 0, []) : []) : [];
    if (sp.length && !legal0.length && !(g.optionalTargets && g.optionalTargets(d))) {
      g.log(viaLabel + ': sin objetivos legales para ' + d.name + '.');
      return false;
    }
    const p = g.P(pl);
    const zone = p.grave.some(x => x.uid === cardObj.uid) ? 'grave'
      : p.exile.some(x => x.uid === cardObj.uid) ? 'exile' : null;
    if (!zone) return false;
    const castArg = {
      card: cardObj,
      zone,
      targets: sp.length ? [legal0[0]] : [],
      free: true,
      x: 0,
      via: viaLabel,
      l89ExileAfter: !!exileInstead
    };
    if (sp.length && legal0.length > 1) {
      g.ask(pl, d.name + ' · objetivo (' + viaLabel + ')', 'Elige un objetivo para lanzar ' + d.name + ' gratis.',
        { kind: 'l89_free_cast_target', pl, castArg },
        g.targetChoices ? g.targetChoices(pl, legal0, sp[0] === 'own') : legal0.map(u => ({ label: String(u), value: u, score: 5 })));
      return true;
    }
    return g.launch(pl, castArg);
  }

  function isStormEligibleCard089(cardId) {
    const d = C[cardId];
    return !!d && d.type !== 'land';
  }

  function totalTurnSpells089(g) {
    const m = g.s.c35SpellsTurn || {};
    return (m[g.s.turn + ':0'] || 0) + (m[g.s.turn + ':1'] || 0);
  }

  /* ── Mecánica de descuento por instantáneos/conjuros en el cementerio (Furygale Flocking / The Dawning Archaic) ── */
  if (MR.mech && typeof MR.mech.define === 'function') {
    MR.mech.define('l89GraveInstSorcDiscount', {
      order: 25,
      read: d => (d && d.mech && d.mech.l89GraveInstSorcDiscount) || null,
      discount(pl) {
        const p = this.P(pl);
        if (!p || !Array.isArray(p.grave)) return 0;
        return p.grave.filter(x => x && C[x.id] && isInstOrSorcDef(C[x.id])).length;
      }
    });
  }

  /* ── Turno, Maná especial y Limpieza ── */
  P.startTurn = function (pl) {
    const res = B.startTurn ? B.startTurn.apply(this, arguments) : undefined;
    const p = this.P(pl);
    if (p) p.l89CrucibleMana = 0;
    return res;
  };

  P.finishStartTurn = function (pl) {
    const res = B.finishStartTurn ? B.finishStartTurn.apply(this, arguments) : undefined;
    const crucibles = fieldFlag(this, pl, 'l89CosmicCrucible');
    if (crucibles.length) {
      const p = this.P(pl);
      p.l89CrucibleMana = (p.l89CrucibleMana || 0) + 4 * crucibles.length;
      this.log('Cosmic Crucible agrega ' + (4 * crucibles.length) + ' manás de cualquier combinación de colores.');
      this.emit && this.emit({ t: 'mana', pl, color: 'C', n: 4 * crucibles.length });
    }
    return res;
  };

  P.clearMana = function () {
    const res = B.clearMana ? B.clearMana.apply(this, arguments) : undefined;
    for (const p of this.s.players) p.l89CrucibleMana = 0;
    return res;
  };

  P.cleanup = function (pl) {
    for (const p of this.s.players) p.l89CrucibleMana = 0;
    return B.cleanup ? B.cleanup.apply(this, arguments) : undefined;
  };

  /* ── Base P/T dinámica (Rootha X/X Elemental) ── */
  P.stats = function (c) {
    const st = B.stats ? B.stats.apply(this, arguments) : { p: 0, t: 0 };
    if (c && c.l89BasePT) {
      const baseD = C[c.id] || {};
      const bp = c.l89BasePT.p != null ? c.l89BasePT.p : (baseD.p || 0);
      const bt = c.l89BasePT.t != null ? c.l89BasePT.t : (baseD.t || 0);
      st.p += bp - (baseD.p || 0);
      st.t += bt - (baseD.t || 0);
    }
    return st;
  };

  /* ── Maná especial: Goldspan Dragon, Galazeth Prismari, Resonating Lute, Cosmic Crucible ── */
  P.manaSources = function (pl, costObj) {
    const list = (B.manaSources ? B.manaSources.apply(this, arguments) : []).slice();
    const p = this.P(pl);
    if (!p) return list;

    const spellDef = costObj && costObj.spellId ? C[costObj.spellId] : null;
    const forInstSorc = isInstOrSorcDef(spellDef);
    const hasGoldspan = hasFieldFlag(this, pl, 'l89Goldspan');
    const hasGalazeth = forInstSorc && hasFieldFlag(this, pl, 'l89Galazeth');
    const hasLute = forInstSorc && hasFieldFlag(this, pl, 'l89ResonatingLute');

    if (p.l89CrucibleMana > 0) {
      for (let k = 0; k < p.l89CrucibleMana; k++) {
        list.unshift({ uid: 'l89pool:crucible:' + k, colors: 'SMNFV' });
      }
    }

    if (hasLute) {
      for (const s of list) {
        if (s.card && this.permanentType(s.card, 'land') && !s.l89Extra) {
          s.colors = 'SMNFV';
        }
      }
      for (const land of this.lands(pl)) {
        if (land.tapped || isBlanked(this, land)) continue;
        list.push({ uid: 'l89dup:lute:' + land.uid, colors: 'SMNFV', card: land, l89Extra: true, l89HostUid: land.uid, l89PairGroup: 'lute:' + land.uid });
      }
    }

    if (hasGoldspan) {
      for (const tr of p.field) {
        if (tr.tapped || isBlanked(this, tr) || !(this.isTreasure && this.isTreasure(tr))) continue;
        if (costObj && costObj.reserveSac === tr.uid) continue;
        list.push({ uid: 'l89dup:gold:' + tr.uid, colors: 'SMNFV', card: tr, l89Extra: true, l89HostUid: tr.uid, l89PairGroup: 'gold:' + tr.uid });
      }
    }

    if (hasGalazeth) {
      const existingByUid = new Set(list.filter(s => s.card && !s.l89Extra).map(s => s.uid));
      for (const art of p.field) {
        if (art.tapped || isBlanked(this, art) || !this.permanentType(art, 'artifact')) continue;
        if (this.isCreature(art) && art.sick && !this.kw(art, 'haste')) continue;
        if (costObj && costObj.reserveSac === art.uid) continue;
        if (this.isTreasure && this.isTreasure(art)) {
          // Con Galazeth un Tesoro puede girarse para dar 1 maná sin sacrificarse para instant/sorcery
          list.unshift({ uid: 'l89galazeth:' + art.uid, colors: 'SMNFV', card: art, l89NoSac: true, l89HostUid: art.uid });
        } else if (!existingByUid.has(art.uid)) {
          list.push({ uid: 'l89galazeth:' + art.uid, colors: 'SMNFV', card: art, l89NoSac: true, l89HostUid: art.uid });
        }
      }
    }

    return list;
  };

  function isValidPairPlan089(plan, sources, cost) {
    if (!plan) return true;
    const byUid = new Map(sources.map(s => [String(s.uid), s]));
    const need = (cost && cost.c) || [];
    const hostColorUsed = new Map();
    const galazethUsed = new Set();
    const baseUsed = new Set();

    for (let k = 0; k < plan.length; k++) {
      const uid = String(plan[k]);
      const src = byUid.get(uid);
      if (uid.startsWith('l89galazeth:')) {
        const host = uid.slice('l89galazeth:'.length);
        if (galazethUsed.has(host) || baseUsed.has(host)) return false;
        galazethUsed.add(host);
      } else if (src && src.card && !uid.startsWith('l89dup:')) {
        const host = src.l89HostUid != null ? String(src.l89HostUid) : String(src.card.uid);
        if (galazethUsed.has(host) || baseUsed.has(host)) return false;
        baseUsed.add(host);
      }
      const group = uid.startsWith('l89dup:')
        ? uid.slice('l89dup:'.length)
        : (src && src.card ? ('gold:' + src.uid + '|lute:' + src.uid) : null);
      if (group && k < need.length) {
        const req = [].concat(need[k]).join(',');
        for (const key of group.split('|')) {
          if (uid.startsWith('l89dup:') || sources.some(x => x.uid === 'l89dup:' + key)) {
            if (!hostColorUsed.has(key)) hostColorUsed.set(key, req);
            else if (hostColorUsed.get(key) !== req && !req.split(',').some(r => hostColorUsed.get(key).split(',').includes(r))) {
              return false;
            }
          }
        }
      }
    }
    return true;
  }

  P.payment = function (i, cost) {
    const need = (cost && cost.c) || [];
    const plan = B.payment ? B.payment.apply(this, arguments) : null;
    if (!plan || !(hasFieldFlag(this, i, 'l89Goldspan') || hasFieldFlag(this, i, 'l89ResonatingLute') || hasFieldFlag(this, i, 'l89Galazeth'))) {
      return plan;
    }
    const sources = this.manaSources(i, cost);
    if (isValidPairPlan089(plan, sources, cost)) return plan;

    // Fallback: si un par intentó usarse con 2 colores incompatibles o duplicó galazeth+sacrificio, resolvemos excluyendo duplicados conflictivos
    const p = this.P(i);
    if (!p) return null;
    const byHost = new Map();
    const avail = [];
    for (const s of sources) {
      if (String(s.uid).startsWith('l89dup:')) continue;
      const h = s.l89HostUid != null ? String(s.l89HostUid) : (s.card ? String(s.card.uid) : null);
      if (!h) { avail.push(s); continue; }
      const prevIdx = byHost.get(h);
      if (prevIdx == null) {
        byHost.set(h, avail.length);
        avail.push(s);
      } else if ((s.colors || '').length > (avail[prevIdx].colors || '').length) {
        avail[prevIdx] = s;
      }
    }
    if (avail.length >= (cost.g || 0) + need.length) {
      const pool = avail.slice();
      const chosen = [];
      let matched = true;
      for (const req of need) {
        const reqArr = [].concat(req);
        const ix = pool.findIndex(s => reqArr.some(r => (s.colors || '').includes(r)));
        if (ix < 0) { matched = false; break; }
        chosen.push(pool.splice(ix, 1)[0].uid);
      }
      if (matched && chosen.length === need.length && pool.length >= (cost.g || 0)) {
        for (let g = 0; g < (cost.g || 0); g++) chosen.push(pool[g].uid);
        return chosen;
      }
    }
    return null;
  };

  P.spendManaSource = function (i, uid) {
    const suid = String(uid);
    if (suid.startsWith('l89pool:crucible:')) {
      const p = this.P(i);
      if (p && p.l89CrucibleMana > 0) p.l89CrucibleMana--;
      return;
    }
    return B.spendManaSource ? B.spendManaSource.apply(this, arguments) : undefined;
  };

  P.pay = function (i, cost) {
    const plan = this.payment(i, cost);
    if (plan === null) return false;
    const hasCustom = plan.some(u => typeof u === 'string' && (u.startsWith('l89dup:') || u.startsWith('l89galazeth:') || u.startsWith('l89pool:crucible:')));
    if (!hasCustom) return B.pay ? B.pay.apply(this, arguments) : false;

    let pain = 0;
    const need = (cost && cost.c) || [];
    const tappedNow = new Set();
    const sacrificedNow = new Set();
    for (let k = 0; k < plan.length; k++) {
      const u = plan[k];
      if (typeof u === 'string') {
        if (u.startsWith('l89pool:crucible:')) {
          this.spendManaSource(i, u);
          continue;
        }
        let hostUid = null;
        let isGal = false;
        if (u.startsWith('l89galazeth:')) {
          hostUid = Number(u.slice('l89galazeth:'.length));
          isGal = true;
        } else if (u.startsWith('l89dup:gold:')) {
          hostUid = Number(u.slice('l89dup:gold:'.length));
        } else if (u.startsWith('l89dup:lute:')) {
          hostUid = Number(u.slice('l89dup:lute:'.length));
        }
        if (hostUid != null) {
          const c = this.find(hostUid);
          if (c) {
            if (!tappedNow.has(c.uid)) {
              c.tapped = true;
              tappedNow.add(c.uid);
              this.emit({ t: 'tap', uid: c.uid });
            }
            if (!isGal && u.startsWith('l89dup:gold:') && !sacrificedNow.has(c.uid)) {
              sacrificedNow.add(c.uid);
              this.sacrifice([c]);
            }
          }
          continue;
        }
        this.spendManaSource(i, u);
        continue;
      }
      const c = this.find(u);
      if (!c) continue;
      if (!tappedNow.has(c.uid)) {
        c.tapped = true;
        tappedNow.add(c.uid);
        this.emit({ t: 'tap', uid: c.uid });
        if (k < need.length && (C[c.id].painland || C[c.id].painLand20) && !([].concat(need[k]).includes('C')) && !this.hasLanternMana?.(i)) pain++;
      }
      if (this.isTreasure && this.isTreasure(c) && !sacrificedNow.has(c.uid)) {
        sacrificedNow.add(c.uid);
        this.sacrifice([c]);
      }
    }
    if (pain && this.damageToPlayer) this.damageToPlayer(i, pain, i);
    return true;
  };

  /* ── Jugabilidad y Coste alternativo: Fury of the Horde ── */
  function redPitchCards089(g, pl, selfUid) {
    const p = g.P(pl);
    if (!p) return [];
    return (p.hand || []).filter(c => c.uid !== selfUid && C[c.id] && (C[c.id].el || '').includes('F'));
  }

  P.playable = function (i, uid) {
    const res = B.playable ? B.playable.apply(this, arguments) : false;
    if (res) return true;
    const p = this.P(i);
    const c = p && p.hand.find(x => x.uid === uid);
    const d = c && C[c.id];
    if (d && F(d).l89FuryAltCost && this.canAct && this.canAct(i) && redPitchCards089(this, i, uid).length >= 2) {
      return true;
    }
    return false;
  };

  P.launch = function (pl, a) {
    const d = a && a.card && C[a.card.id];
    if (d && F(d).l89FuryAltCost && !a.free && a.l89FuryMode == null && a.zone === 'hand') {
      const canMana = this.payment(pl, this.spellCost(pl, d, a)) !== null;
      const reds = redPitchCards089(this, pl, a.card.uid);
      if (reds.length >= 2) {
        if (!canMana) {
          this.ask(pl, d.name + ' · coste alternativo', 'Elige la primera carta roja para exiliar.',
            { kind: 'l89_fury_pitch1', pl, a },
            reds.map(c => ({ label: 'Exiliar ' + C[c.id].name, id: c.id, value: c.uid, score: 10 - mvOf(this, c.id) })));
          return true;
        }
        this.ask(pl, d.name + ' · modo de pago', 'Puedes pagar {5}{R}{R} o exiliar dos cartas rojas de tu mano.',
          { kind: 'l89_fury_mode', pl, a },
          [
            { label: 'Pagar {5}{R}{R}', value: 'mana', score: 8 },
            { label: 'Exiliar 2 cartas rojas', value: 'exile', score: 5 }
          ]);
        return true;
      }
    }

    if (d && F(d).l89ReverberateSpell && a.zone !== 'copy') {
      if (a.l89CopyTargetUid == null) {
        const stack = (this.s.stack || []).filter(s => s && s.card && C[s.card.id] && isInstOrSorcDef(C[s.card.id]));
        if (stack.length > 1) {
          this.ask(pl, d.name + ' · hechizo objetivo', 'Elige qué hechizo instantáneo o conjuro copiar.',
            { kind: 'l89_rev_target', pl, a },
            stack.map(s => ({ label: C[s.card.id].name, id: s.card.id, value: s.card.uid, score: 10 })));
          return true;
        }
        if (stack.length === 1) a.l89CopyTargetUid = stack[0].card.uid;
      }
      if (a.l89CopyTargetUid != null) a.card.l89CopyTargetUid = a.l89CopyTargetUid;
    }

    if (a && a.l89FuryMode === 'exile' && Array.isArray(a.l89FuryExile) && a.l89FuryExile.length === 2) {
      const p = this.P(pl);
      const exObjs = a.l89FuryExile.map(uid => p.hand.find(x => x.uid === uid)).filter(Boolean);
      if (exObjs.length < 2) return false;
      for (const ex of exObjs) {
        const ix = p.hand.indexOf(ex);
        if (ix >= 0) p.hand.splice(ix, 1);
        const owner = ex.owner != null ? ex.owner : pl;
        this.P(owner).exile.push(ex);
        this.emit && this.emit({ t: 'exile', pl: owner, uid: ex.uid, id: ex.id });
      }
      a.free = true;
      a.via = 'exiliar 2 rojas';
    }

    return B.launch ? B.launch.apply(this, arguments) : false;
  };

  /* ── Disparadores al lanzar hechizos (afterCast) ── */
  P.afterCast = function (pl, a, opts) {
    const priorTotalSpells = totalTurnSpells089(this);
    const p = this.P(pl);
    const priorSelfInstSorc = (p && p.l89InstSorcTurn === this.s.turn) ? (p.l89InstSorcCount || 0) : 0;

    const res = B.afterCast ? B.afterCast.apply(this, arguments) : undefined;
    if (!a || !a.card || a.isCopy || a.zone === 'copy') return res;

    const d = C[a.card.id];
    if (!d || d.type === 'land') return res;

    // Goldspan Dragon: cuando se convierte en objetivo de un hechizo crea 1 Tesoro
    for (const uid of a.targets || []) {
      const tc = typeof uid === 'number' ? this.find(uid) : null;
      if (tc && tc.pl != null && C[tc.id] && F(C[tc.id]).l89Goldspan && !isBlanked(this, tc)) {
        this.q.push({ pl: tc.pl, src: tc, ops: [{ k: 'token', id: 'ct_treasure', n: 1 }], name: C[tc.id].name });
      }
    }

    const spellMv = mvOf(this, a.card.id) + (a.x || 0);

    // Cosmic Crucible: primera vez por turno al lanzar un hechizo no-criatura -> puedes copiarlo
    if (isNonCreatureSpellDef(d)) {
      const crucibles = fieldFlag(this, pl, 'l89CosmicCrucible');
      for (const cr of crucibles) {
        if (cr.l89CrucibleUsedTurn === this.s.turn) continue;
        cr.l89CrucibleUsedTurn = this.s.turn;
        this.q.push({
          pl,
          src: cr,
          ops: [{
            k: 'mech',
            a: 'l89AskCosmicCopy',
            spellId: a.card.id,
            spellUid: a.card.uid,
            targets: (a.targets || []).slice(),
            x: a.x || 0,
            kicked: !!a.kicked,
            mode: a.mode
          }],
          name: C[cr.id].name
        });
      }
    }

    // Quandrix, the Proof: Cascada propia y Cascada para instantáneos/conjuros lanzados desde tu mano
    if (F(d).l89Quandrix) {
      this.q.push({
        pl,
        src: a.card,
        ops: [{ k: 'mech', a: 'l79Cascade', maxMv: Math.max(-1, spellMv - 1), via: d.name }],
        name: d.name + ' (Cascada)'
      });
    } else if (isInstOrSorcDef(d) && a.zone === 'hand' && hasFieldFlag(this, pl, 'l89Quandrix')) {
      this.q.push({
        pl,
        src: a.card,
        ops: [{ k: 'mech', a: 'l79Cascade', maxMv: Math.max(-1, spellMv - 1), via: 'Quandrix, the Proof' }],
        name: d.name + ' (Cascada)'
      });
    }

    if (!isInstOrSorcDef(d)) return res;

    // Registro por turno de instantáneos/conjuros para Rootha y Thousand-Year Storm
    if (p) {
      p.l89InstSorcTurn = this.s.turn;
      p.l89InstSorcCount = priorSelfInstSorc + 1;
      if (p.l89MaxInstSorcTurn !== this.s.turn) {
        p.l89MaxInstSorcTurn = this.s.turn;
        p.l89MaxInstSorcMv = spellMv;
      } else {
        p.l89MaxInstSorcMv = Math.max(p.l89MaxInstSorcMv || 0, spellMv);
      }
    }

    // 1. Renegade Bull: al lanzar instantáneo o conjuro gana +X/+0 hasta fin de turno
    for (const bull of fieldFlag(this, pl, 'l89RenegadeBull')) {
      if (spellMv > 0) {
        this.q.push({ pl, src: bull, ops: [{ k: 'pump', w: 'self', p: spellMv, t: 0 }], name: C[bull.id].name });
      }
    }

    // 2. Pink Horror & Blue Horror: al lanzar instantáneo o conjuro hacen 2 / 1 daño a cualquier objetivo
    for (const ph of fieldFlag(this, pl, 'l89PinkHorror')) {
      this.q.push({ pl, src: ph, ops: [{ k: 'mech', a: 'l89HorrorDmg', n: 2 }], name: C[ph.id].name });
    }
    for (const bh of fieldFlag(this, pl, 'l89BlueHorror')) {
      this.q.push({ pl, src: bh, ops: [{ k: 'mech', a: 'l89HorrorDmg', n: 1 }], name: C[bh.id].name });
    }

    // 3. Copias automáticas (Double Vision, Thousand-Year Storm, permisos temporales, Tormenta)
    let copies = 0;

    // 3a. Permisos de copia temporal (Repeated Reverberation, Storm King's Thunder)
    if (p && p.l89NextCopyTurn === this.s.turn && p.l89NextCopyN > 0) {
      copies += p.l89NextCopyN;
      p.l89NextCopyN = 0;
    }

    // 3b. Double Vision (primer instantáneo o conjuro del turno)
    const dvList = fieldFlag(this, pl, 'l89DoubleVision');
    if (dvList.length > 0 && p && p.l89DoubleVisionTurn !== this.s.turn) {
      p.l89DoubleVisionTurn = this.s.turn;
      copies += dvList.length;
    }

    // 3c. Thousand-Year Storm (copia por cada otro instantáneo/conjuro lanzado por ti antes este turno)
    const tysList = fieldFlag(this, pl, 'l89ThousandYearStorm');
    if (tysList.length > 0 && priorSelfInstSorc > 0) {
      copies += tysList.length * priorSelfInstSorc;
    }

    // 3d. Tormenta (Storm, Force of Nature / Prismari, the Inspiration)
    let stormInstances = fieldFlag(this, pl, 'l89Prismari').length;
    if (p && p.l89StormGrantsTurn === this.s.turn && p.l89StormGrants > 0) {
      stormInstances += p.l89StormGrants;
      p.l89StormGrants = 0;
    }
    if (stormInstances > 0 && isStormEligibleCard089(a.card.id)) {
      const stormCopies = stormInstances * priorTotalSpells;
      if (stormCopies > 0) copies += stormCopies;
      this.emit && this.emit({ t: 'storm', pl, id: a.card.id, uid: a.card.uid, count: priorTotalSpells + 1 });
    }

    if (copies > 0) {
      pushSpellCopies089(this, pl, a, copies, 'Tormenta/Copia');
    }

    return res;
  };

  /* ── Exilio en lugar de cementerio al resolver (Torrential Gearhulk, Dawning Archaic, Genesis Ultimatum, copias lanzadas) ── */
  P.sendSpellAway = function (a, countered) {
    if (a && a.l89CopyCeaseExist) return;
    if (a && !countered && a.card && C[a.card.id]) {
      if (a.l89ExileAfter || F(C[a.card.id]).l89ExileOnResolve) {
        const owner = a.card.owner != null ? a.card.owner : a.pl;
        const p = this.P(owner);
        p.exile.push({ uid: a.card.uid, id: a.card.id, owner });
        this.emit && this.emit({ t: 'exile', pl: owner, uid: a.card.uid, id: a.card.id });
        return;
      }
    }
    return B.sendSpellAway ? B.sendSpellAway.apply(this, arguments) : undefined;
  };

  /* ── Habilidades activadas de campo (Resonating Lute, Vision, Zaffai) ── */
  function freeCastCandidates089(g, pl, kind) {
    const p = g.P(pl);
    if (!p) return [];
    return (p.hand || []).filter(c => {
      const d = C[c.id];
      if (!d || d.type === 'land') return false;
      if (kind === 'l89_zaffai_free' && !isInstOrSorcDef(d)) return false;
      if (kind === 'l89_vision_free' && d.type === 'creature' && !(g.cardHasType ? g.cardHasType(pl, d, 'Robot') : MR.hasSubtype(d, 'Robot'))) return false;
      const timingOk = (d.type === 'instant' || (d.kw || []).includes('flash')) ? g.canInstant(pl) : g.canAct(pl);
      if (!timingOk) return false;
      const sp = g.specs ? g.specs(d) : [];
      if (sp.length && !(g.optionalTargets && g.optionalTargets(d)) && !(g.legal && g.legal(pl, d, 0, []).length)) return false;
      return true;
    });
  }

  P.abilityOK = function (c, a, k) {
    if (a && a.kind === 'l89_lute_draw') {
      if (this.blanked(c) || c.tapped || !this.canInstant(c.pl)) return false;
      return (this.P(c.pl).hand || []).length >= 7;
    }
    if (a && (a.kind === 'l89_vision_free' || a.kind === 'l89_zaffai_free')) {
      if (this.blanked(c) || this.s.active !== c.pl || c.l89UsedTurn === this.s.turn) return false;
      return freeCastCandidates089(this, c.pl, a.kind).length > 0;
    }
    return B.abilityOK ? B.abilityOK.apply(this, arguments) : false;
  };

  P.useAbility = function (pl, source, k, target) {
    const c = this.current ? this.current(source) : source;
    const a = c && this.abilities && this.abilities(c)[k];
    if (c && a && a.kind === 'l89_lute_draw') {
      if (!this.abilityOK(c, a, k)) return false;
      c.tapped = true;
      this.emit && this.emit({ t: 'tap', uid: c.uid });
      this.draw(pl, 1);
      return true;
    }
    if (c && a && (a.kind === 'l89_vision_free' || a.kind === 'l89_zaffai_free')) {
      if (!this.abilityOK(c, a, k)) return false;
      const candidates = freeCastCandidates089(this, pl, a.kind);
      if (!candidates.length) return false;
      this.ask(pl, C[c.id].name + ' · lanzar gratis', 'Elige una carta válida de tu mano para lanzarla sin pagar su coste de maná.',
        { kind: 'l89_free_hand_pick', srcUid: c.uid, srcInst: c.instance, abKind: a.kind, pl },
        candidates.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 10 + mvOf(this, x.id) })));
      return true;
    }
    return B.useAbility ? B.useAbility.apply(this, arguments) : false;
  };

  /* ── Combate: Full Throttle, Gogo, Rootha, Delina, Renegade Bull, Dawning Archaic, Goldspan, Triad, Surge ── */
  P.beginCombat = function (pl) {
    const ok = B.beginCombat ? B.beginCombat.apply(this, arguments) : false;
    if (!ok) return false;

    if (this.s.l89FullThrottleTurn === this.s.turn) {
      for (const p of this.s.players) {
        for (const cr of p.field || []) {
          if (cr.l89AttackedTurn === this.s.turn || cr.avAttackTurn === this.s.turn) {
            cr.tapped = false;
            this.emit && this.emit({ t: 'untap', uid: cr.uid });
          }
        }
      }
    }

    for (const gogo of fieldFlag(this, pl, 'l89Gogo')) {
      const others = this.creatures(pl).filter(x => x.uid !== gogo.uid);
      if (others.length) {
        this.q.push({ pl, src: gogo, ops: [{ k: 'mech', a: 'l89GogoCombat', gogoUid: gogo.uid, gogoInst: gogo.instance }], name: C[gogo.id].name });
      }
    }

    const p = this.P(pl);
    if (p && p.l89MaxInstSorcTurn === this.s.turn) {
      for (const rootha of fieldFlag(this, pl, 'l89Rootha')) {
        const xVal = Math.max(0, p.l89MaxInstSorcMv || 0);
        this.q.push({ pl, src: rootha, ops: [{ k: 'mech', a: 'l89RoothaToken', x: xVal }], name: C[rootha.id].name });
      }
    }

    this.flush();
    return true;
  };

  P.declareAttackers = function (pl, uids) {
    const res = B.declareAttackers ? B.declareAttackers.apply(this, arguments) : false;
    if (!res) return res;
    const attackers = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
    for (const a of attackers) {
      a.l89AttackedTurn = this.s.turn;
      if (isBlanked(this, a)) continue;
      const m = F(C[a.id]);
      if (m.l89Goldspan) {
        this.q.push({ pl, src: a, ops: [{ k: 'token', id: 'ct_treasure', n: 1 }], name: C[a.id].name });
      }
      if (m.l89Delina) {
        this.q.push({ pl, src: a, ops: [{ k: 'mech', a: 'l89DelinaAttack', delinaUid: a.uid }], name: C[a.id].name });
      }
      if (m.l89RenegadeBull) {
        this.q.push({ pl, src: a, ops: [{ k: 'mech', a: 'l89RenegadeBullAtk' }], name: C[a.id].name });
      }
      if (m.l89DawningArchaic) {
        this.q.push({ pl, src: a, ops: [{ k: 'mech', a: 'l89DawningAttack' }], name: C[a.id].name });
      }
      if (m.l89GoldlustTriad) {
        // CR 702.116a: En 1v1 existen 0 otros oponentes además del jugador defensor -> Miríada crea 0 fichas.
        this.log('Goldlust Triad · Miríada: en duelo 1v1 no hay otros oponentes (0 fichas creadas).');
      }
    }
    this.flush();
    return res;
  };

  P.avCombatHit = function (c, def, n) {
    const res = B.avCombatHit ? B.avCombatHit.apply(this, arguments) : undefined;
    if (!c || !(n > 0) || c.pl == null || def === c.pl) return res;

    if (!isBlanked(this, c)) {
      const m = F(C[c.id]);
      if (m.l89StormForce) {
        const p = this.P(c.pl);
        p.l89StormGrants = (p.l89StormGrantsTurn === this.s.turn ? (p.l89StormGrants || 0) : 0) + 1;
        p.l89StormGrantsTurn = this.s.turn;
        this.log('Storm, Force of Nature otorga Tormenta al próximo instantáneo o conjuro este turno.');
      }
      if (m.l89GoldlustTriad) {
        this.q.push({ pl: c.pl, src: c, ops: [{ k: 'token', id: 'ct_treasure', n: 1 }], name: C[c.id].name });
      }
    }

    const p = this.P(c.pl);
    if (p && p.l89SurgeTurn === this.s.turn && Array.isArray(p.l89SurgeExiled) && p.l89SurgeExiled.length) {
      for (const uid of p.l89SurgeExiled.slice()) {
        const ex = (p.exile || []).find(x => x.uid === uid);
        if (ex) {
          this.q.push({ pl: c.pl, src: c, ops: [{ k: 'mech', a: 'l89SurgeCastCopy', cardId: ex.id, exileUid: ex.uid }], name: 'Surge to Victory' });
        }
      }
    }
    return res;
  };

  P.endCombat = function () {
    for (const p of this.s.players) {
      const exList = (p.field || []).filter(c => c.l89ExileEndCombat);
      for (const c of exList) {
        if (typeof this.exileFromPlay === 'function') this.exileFromPlay(c);
        else {
          p.field = p.field.filter(x => x.uid !== c.uid);
          this.emit && this.emit({ t: 'exile', pl: p.id != null ? p.id : c.pl, uid: c.uid, id: c.id });
        }
      }
    }
    return B.endCombat ? B.endCombat.apply(this, arguments) : undefined;
  };

  /* ── Paso final: sacrificio de Face Yourself ── */
  if (MR.END_STAGES) {
    MR.END_STAGES.push({
      id: 'l89-end-sac',
      order: 30,
      run: function () {
        for (const pl of [0, 1]) {
          const doomed = (this.P(pl).field || []).filter(c => c.l89SacEnd);
          if (doomed.length) {
            this.sacrifice(doomed);
          }
        }
      }
    });
  }

  /* ── Triple daño y no prevención (Isengard Unleashed) ── */
  P.damageFactor = function (sourcePl, targetPl) {
    let f = B.damageFactor ? B.damageFactor.apply(this, arguments) : 1;
    if (sourcePl != null && targetPl != null && sourcePl !== targetPl && this.s.l89TripleDamage) {
      const k = this.s.l89TripleDamage[this.s.turn + ':' + sourcePl] || 0;
      if (k > 0) f *= Math.pow(3, k);
    }
    return f;
  };

  function temporarilyBypassPrevention089(g, targetPl, fn) {
    if (g.s.l89CantPreventTurn !== g.s.turn) return fn();
    const savedFog = g.s.fogTurn;
    const p = targetPl != null ? g.P(targetPl) : null;
    const savedPrevSpell = p ? p.avPreventSpell : undefined;
    if (g.s.fogTurn === g.s.turn) delete g.s.fogTurn;
    if (p && p.avPreventSpell === g.s.turn) delete p.avPreventSpell;
    try {
      return fn();
    } finally {
      if (savedFog !== undefined) g.s.fogTurn = savedFog;
      if (p && savedPrevSpell !== undefined) p.avPreventSpell = savedPrevSpell;
    }
  }

  P.hurt = function (c, n, dt, fromPl, src) {
    const tpl = c ? c.pl : null;
    return temporarilyBypassPrevention089(this, tpl, () => B.hurt ? B.hurt.apply(this, arguments) : n);
  };

  P.damageToPlayer = function (targetPl, n, fromPl, src) {
    return temporarilyBypassPrevention089(this, targetPl, () => B.damageToPlayer ? B.damageToPlayer.apply(this, arguments) : n);
  };

  /* ── Respuestas interactivas serializables (chooseExtra / l89_*) ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || typeof q.action.kind !== 'string' || !q.action.kind.startsWith('l89_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices[index];
    if (!Number.isInteger(index) || !ch || ch.disabled) return false;
    const act = q.action;
    const v = ch.value;
    const pl = q.pl;
    this.s.pending = null;

    if (act.kind === 'l89_fury_mode') {
      if (v === 'mana') {
        act.a.l89FuryMode = 'mana';
        this.launch(pl, act.a);
      } else {
        const reds = redPitchCards089(this, pl, act.a.card.uid);
        this.ask(pl, 'Fury of the Horde · exiliar 1/2', 'Elige la primera carta roja de tu mano.',
          { kind: 'l89_fury_pitch1', pl, a: act.a },
          reds.map(c => ({ label: 'Exiliar ' + C[c.id].name, id: c.id, value: c.uid, score: 10 - mvOf(this, c.id) })));
        return true;
      }
    } else if (act.kind === 'l89_fury_pitch1') {
      const reds2 = redPitchCards089(this, pl, act.a.card.uid).filter(c => c.uid !== v);
      this.ask(pl, 'Fury of the Horde · exiliar 2/2', 'Elige la segunda carta roja de tu mano.',
        { kind: 'l89_fury_pitch2', pl, a: act.a, u1: v },
        reds2.map(c => ({ label: 'Exiliar ' + C[c.id].name, id: c.id, value: c.uid, score: 10 - mvOf(this, c.id) })));
      return true;
    } else if (act.kind === 'l89_fury_pitch2') {
      act.a.l89FuryMode = 'exile';
      act.a.l89FuryExile = [act.u1, v];
      this.launch(pl, act.a);
    } else if (act.kind === 'l89_rev_target') {
      act.a.l89CopyTargetUid = v;
      this.launch(pl, act.a);
    } else if (act.kind === 'l89_free_cast_target') {
      act.castArg.targets = [v];
      this.launch(pl, act.castArg);
    } else if (act.kind === 'l89_free_hand_pick') {
      const p = this.P(pl);
      const src = this.find(act.srcUid);
      const card = (p.hand || []).find(x => x.uid === v);
      if (src && card) {
        src.l89UsedTurn = this.s.turn;
        const d = C[card.id];
        const sp = this.specs ? this.specs(d) : [];
        const legal0 = sp.length ? (this.legal ? this.legal(pl, d, 0, []) : []) : [];
        const castArg = { card, zone: 'hand', targets: sp.length ? [legal0[0]] : [], free: true, x: 0, via: C[src.id].name };
        if (sp.length && legal0.length > 1) {
          this.ask(pl, d.name + ' · objetivo', 'Elige objetivo para ' + d.name + '.',
            { kind: 'l89_free_cast_target', pl, castArg },
            this.targetChoices(pl, legal0, sp[0] === 'own'));
          return true;
        }
        this.launch(pl, castArg);
      }
    } else if (act.kind === 'l89_rapturous_discard') {
      const p = this.P(pl);
      const ix = p.hand.findIndex(x => x.uid === v);
      if (ix >= 0) {
        const card = p.hand.splice(ix, 1)[0];
        p.grave.push(card);
        this.emit && this.emit({ t: 'discard', pl, uid: card.uid, id: card.id });
      }
      if (act.left > 1 && p.hand.length > 0) {
        this.ask(pl, 'Rapturous Moment · descarta (' + (act.left - 1) + ')', 'Elige otra carta para descartar.',
          { kind: 'l89_rapturous_discard', left: act.left - 1 },
          p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: -mvOf(this, c.id) })));
        return true;
      }
    } else if (act.kind === 'l89_traumatic_discard') {
      const p = this.P(pl);
      const ix = p.hand.findIndex(x => x.uid === v);
      if (ix >= 0) {
        const card = p.hand.splice(ix, 1)[0];
        p.grave.push(card);
        this.emit && this.emit({ t: 'discard', pl, uid: card.uid, id: card.id });
      }
    } else if (act.kind === 'l89_crackle_targets') {
      if (v != null && !(act.chosen || []).includes(v)) {
        act.chosen.push(v);
      }
      if (v != null && act.chosen.length < act.maxTargets) {
        const legal = (this.legal ? this.legal(pl, { tg: 'any' }, 0, []) : []).filter(u => !act.chosen.includes(u));
        if (legal.length) {
          const cs = this.targetChoices ? this.targetChoices(pl, legal, false) : legal.map(u => ({ label: String(u), value: u, score: 5 }));
          cs.push({ label: 'Confirmar objetivos (' + act.chosen.length + ')', value: null, score: -1 });
          this.ask(pl, 'Crackle with Power · objetivos (' + act.chosen.length + '/' + act.maxTargets + ')',
            'Elige hasta ' + act.maxTargets + ' objetivos para recibir ' + act.dmg + ' daños cada uno.',
            act, cs);
          return true;
        }
      }
      for (const tu of act.chosen) {
        if (typeof tu === 'string' && tu.startsWith('P')) this.damageToPlayer(+tu[1], act.dmg, pl, act.src);
        else {
          const c = this.find(tu);
          if (c) this.hurt(c, act.dmg, false, pl, act.src);
        }
      }
    } else if (act.kind === 'l89_face_yourself') {
      const targetPl = +v;
      const creatures = (this.creatures(targetPl) || []).slice();
      for (const cr of creatures) {
        const made = this.copyTokens(pl, cr, 1) || [];
        for (const m of made) {
          m.tkw = (m.tkw || []).concat('haste');
          m.l89SacEnd = true;
        }
      }
    } else if (act.kind === 'l89_cosmic_copy') {
      if (v) {
        const sd = C[act.spellId];
        if (isInstOrSorcDef(sd)) {
          pushSpellCopies089(this, pl, { card: { uid: act.spellUid, id: act.spellId, owner: pl }, targets: act.targets, x: act.x, kicked: act.kicked, mode: act.mode }, 1, 'Cosmic Crucible');
        } else if (sd && isPermDef(sd)) {
          this.createTokens(pl, act.spellId, 1);
        }
      }
    } else if (act.kind === 'l89_horror_dmg') {
      if (typeof v === 'string' && v.startsWith('P')) this.damageToPlayer(+v[1], act.dmg, pl, act.src);
      else {
        const c = this.find(v);
        if (c) this.hurt(c, act.dmg, false, pl, act.src);
      }
    } else if (act.kind === 'l89_wakanda_field') {
      const p = this.P(pl);
      if (v != null) {
        const ix = act.cards.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const picked = act.cards.splice(ix, 1)[0];
          const ent = this.enter(pl, picked, { chooseEtb: true });
          if (ent) this.addKwCounter ? this.addKwCounter(ent, 'indestructible') : (ent.counterKw = ['indestructible']);
        }
      }
      const handPerms = act.cards.filter(x => isPermDef(C[x.id]) || (C[x.id] && C[x.id].type === 'land'));
      if (handPerms.length) {
        const cs = handPerms.map(c => ({ label: 'A mano: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
        cs.push({ label: 'No poner a mano', value: null, score: 0 });
        this.ask(pl, 'Wakanda Forever! · poner a mano', 'Puedes poner hasta una carta de permanente revelada en tu mano.',
          { kind: 'l89_wakanda_hand', cards: act.cards }, cs);
        return true;
      }
      for (const rest of act.cards) {
        p.grave.push(rest);
        this.emit && this.emit({ t: 'graveMove', pl, uids: [rest.uid], ids: [rest.id] });
      }
    } else if (act.kind === 'l89_wakanda_hand') {
      const p = this.P(pl);
      if (v != null) {
        const ix = act.cards.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const picked = act.cards.splice(ix, 1)[0];
          p.hand.push(picked);
          this.emit && this.emit({ t: 'draw', pl, uid: picked.uid, id: picked.id });
        }
      }
      for (const rest of act.cards) {
        p.grave.push(rest);
        this.emit && this.emit({ t: 'graveMove', pl, uids: [rest.uid], ids: [rest.id] });
      }
    } else if (act.kind === 'l89_aurora_pick') {
      const p = this.P(pl);
      if (v === '__DONE__') {
        const rem = act.perms.concat(act.nonPerms);
        this.shuffle(rem);
        p.lib.push(...rem);
      } else {
        const ix = act.perms.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = act.perms.splice(ix, 1)[0];
          this.enter(pl, card, { chooseEtb: true });
        }
        if (act.perms.length) {
          const cs = act.perms.map(c => ({ label: 'Al campo: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
          cs.push({ label: 'Terminar y poner resto al fondo', value: '__DONE__', score: 0 });
          this.ask(pl, 'Aurora Awakener · Vivid', 'Pon cualquier número de esos permanentes al campo.', act, cs);
          return true;
        }
        const rem = act.nonPerms;
        this.shuffle(rem);
        p.lib.push(...rem);
      }
    } else if (act.kind === 'l89_genesis_pick') {
      const p = this.P(pl);
      if (v === '__DONE__') {
        for (const rem of act.perms.concat(act.nonPerms)) {
          p.hand.push(rem);
          this.emit && this.emit({ t: 'draw', pl, uid: rem.uid, id: rem.id });
        }
      } else {
        const ix = act.perms.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = act.perms.splice(ix, 1)[0];
          this.enter(pl, card, { chooseEtb: true });
        }
        if (act.perms.length) {
          const cs = act.perms.map(c => ({ label: 'Al campo: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
          cs.push({ label: 'El resto a tu mano', value: '__DONE__', score: 0 });
          this.ask(pl, 'Genesis Ultimatum', 'Pon cualquier número de permanentes al campo y el resto a tu mano.', act, cs);
          return true;
        }
        for (const rem of act.nonPerms) {
          p.hand.push(rem);
          this.emit && this.emit({ t: 'draw', pl, uid: rem.uid, id: rem.id });
        }
      }
    } else if (act.kind === 'l89_forest_gate_pick') {
      const p = this.P(pl);
      if (v === '__DONE__') {
        const rem = act.lands.concat(act.others);
        p.lib.push(...rem);
        this.shuffle(p.lib);
        this.gain(pl, 8);
      } else {
        const ix = act.lands.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const land = act.lands.splice(ix, 1)[0];
          this.enter(pl, land, { tapped: true });
        }
        if (act.lands.length) {
          const cs = act.lands.map(c => ({ label: 'Al campo girada: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 }));
          cs.push({ label: 'Terminar, barajar y ganar 8 vidas', value: '__DONE__', score: 1 });
          this.ask(pl, 'Through the Forest Gate', 'Pon cualquier número de tierras reveladas al campo giradas.', act, cs);
          return true;
        }
        p.lib.push(...act.others);
        this.shuffle(p.lib);
        this.gain(pl, 8);
      }
    } else if (act.kind === 'l89_gogo_pick') {
      const gogo = this.find(act.gogoUid);
      const target = v != null ? this.find(v) : null;
      if (gogo && target && target.pl === pl && gogo.uid !== target.uid) {
        if (typeof this.cpBecome === 'function') this.cpBecome(gogo, target, true, true, false);
        gogo.tp = (gogo.tp || 0) + 2;
        gogo.tkw = (gogo.tkw || []).concat('haste', 'mustattack');
        target.tp = (target.tp || 0) + 2;
        target.tkw = (target.tkw || []).concat('haste', 'mustattack');
      }
    } else if (act.kind === 'l89_delina_target') {
      if (v != null) {
        const target = this.find(v);
        // v0.2.92: con d20 de 1–14 no hay nueva pregunta (devuelve false); se sigue al cierre común en vez de devolver false.
        if (target && target.pl === pl && resolveDelinaRoll089(this, pl, v)) return true;
      }
    } else if (act.kind === 'l89_delina_reroll') {
      if (v && resolveDelinaRoll089(this, pl, act.targetUid)) return true;
    } else if (act.kind === 'l89_bull_grave' || act.kind === 'l89_dawning_grave' || act.kind === 'l89_gearhulk_grave') {
      if (v != null) {
        const p = this.P(pl);
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) {
          if (act.kind === 'l89_bull_grave') {
            const card = p.grave.splice(ix, 1)[0];
            p.exile.push(card);
            this.emit && this.emit({ t: 'exile', pl, uid: card.uid, id: card.id });
            enqueueFreeCopyCast089(this, pl, card.id, 'Renegade Bull');
          } else {
            const card = p.grave[ix];
            enqueueGraveFreeCast089(this, pl, card, true, act.kind === 'l89_dawning_grave' ? 'The Dawning Archaic' : 'Torrential Gearhulk');
          }
        }
      }
    } else if (act.kind === 'l89_surge_grave') {
      if (v != null) {
        const p = this.P(pl);
        const ix = p.grave.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = p.grave.splice(ix, 1)[0];
          p.exile.push(card);
          this.emit && this.emit({ t: 'exile', pl, uid: card.uid, id: card.id });
          const mv = mvOf(this, card.id);
          for (const cr of this.creatures(pl)) {
            if (mv > 0) cr.tp = (cr.tp || 0) + mv;
          }
          p.l89SurgeTurn = this.s.turn;
          p.l89SurgeExiled = (p.l89SurgeTurn === this.s.turn && Array.isArray(p.l89SurgeExiled) ? p.l89SurgeExiled : []).concat(card.uid);
        }
      }
    } else if (act.kind === 'l89_surge_cast') {
      if (v) {
        const p = this.P(pl);
        const card = (p.exile || []).find(x => x.uid === act.exileUid);
        if (card) {
          enqueueFreeCopyCast089(this, pl, card.id, 'Surge to Victory');
        }
      }
    }

    if (!inner && this.continueAfterChoice) this.continueAfterChoice();
    return true;
  };

  function resolveDelinaRoll089(g, pl, targetUid) {
    const target = g.find(targetUid);
    if (!target || target.pl !== pl) return false;
    const roll = 1 + Math.floor(nextRng(g) * 20);
    g.log('Delina, Wild Mage tira d20: ' + roll + '.');
    let made = [];
    g._l89PendingNotLegendary = true;
    try {
      made = g.copyTokens(pl, target, 1) || [];
    } finally {
      delete g._l89PendingNotLegendary;
    }
    for (const m of made) {
      m.notLegendary = true;
      m.tapped = true;
      m.l89ExileEndCombat = true;
      if (g.s.phase === 'combat' && g.s.attackers) {
        g.s.attackers.push(m.uid);
        if (g.s.blocked) g.s.blocked[m.uid] = false;
      }
    }
    if (roll >= 15 && g.creatures(pl).some(x => x.uid === target.uid)) {
      g.ask(pl, 'Delina · d20 = ' + roll + ' (15–20)', '¡Puedes volver a tirar por una copia adicional!',
        { kind: 'l89_delina_reroll', targetUid: target.uid },
        [
          { label: 'Volver a tirar d20', value: true, score: 12 },
          { label: 'Detenerse aquí', value: false, score: 0 }
        ]);
      return true;
    }
    return false;
  }

  /* ── Operaciones AV_OPS del Lote 089 ── */
  AV.l89CopyNextSpell = function (o, ctx, pl) {
    const n = o.n === 'X' ? Math.max(0, ctx.x || 0) : (o.n || 1);
    if (!(n > 0)) return;
    const p = this.P(pl);
    const prev = (p.l89NextCopyTurn === this.s.turn) ? (p.l89NextCopyN || 0) : 0;
    p.l89NextCopyTurn = this.s.turn;
    p.l89NextCopyN = prev + n;
    this.log('El próximo instantáneo o conjuro este turno se copiará ' + n + ' ve' + (n === 1 ? 'z' : 'ces') + '.');
  };

  AV.l89Reverberate = function (o, ctx, pl, src) {
    const stack = this.s.stack || [];
    const targetUid = (src && src.l89CopyTargetUid != null) ? src.l89CopyTargetUid : (ctx && ctx.l89CopyTargetUid);
    if (src && src.l89CopyTargetUid != null) delete src.l89CopyTargetUid;
    let targetSpell = null;
    if (targetUid != null) {
      targetSpell = stack.find(s => s.card && s.card.uid === targetUid);
    }
    if (!targetSpell) {
      targetSpell = stack.slice().reverse().find(s => s && s.card && C[s.card.id] && isInstOrSorcDef(C[s.card.id]) && (!src || s.card.uid !== src.uid));
    }
    if (!targetSpell) return;
    pushSpellCopies089(this, pl, targetSpell, 1, 'Reverberate');
  };

  AV.l89TraumaticCritique = function (o, ctx, pl, src) {
    const x = Math.max(0, ctx.x || 0);
    const target = (ctx.targets || [])[0];
    if (target != null && x > 0) {
      if (typeof target === 'string' && target.startsWith('P')) this.damageToPlayer(+target[1], x, pl, src);
      else {
        const perm = this.find(target);
        if (perm) this.hurt(perm, x, false, pl, src);
      }
    }
    this.draw(pl, 2);
    const p = this.P(pl);
    if (this.s.winner === null && p.hand.length > 0) {
      this.ask(pl, 'Traumatic Critique · descartar', 'Descarta una carta.',
        { kind: 'l89_traumatic_discard' },
        p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: -mvOf(this, c.id) })));
    }
  };

  AV.l89RapturousMoment = function (o, ctx, pl) {
    this.draw(pl, 3);
    const p = this.P(pl);
    if (this.poolMana) {
      this.poolMana(pl, 'M', 2);
      this.poolMana(pl, 'F', 3);
    }
    if (this.s.winner === null && p.hand.length > 0) {
      const toDiscard = Math.min(2, p.hand.length);
      this.ask(pl, 'Rapturous Moment · descarta (' + toDiscard + ')', 'Elige ' + toDiscard + ' carta(s) para descartar.',
        { kind: 'l89_rapturous_discard', left: toDiscard },
        p.hand.map(c => ({ label: 'Descartar ' + C[c.id].name, id: c.id, value: c.uid, score: -mvOf(this, c.id) })));
    }
  };

  AV.l89BrassBounty = function (o, ctx, pl) {
    const lands = (this.lands(pl) || []).length;
    if (lands > 0) this.createTokens(pl, 'ct_treasure', lands);
  };

  AV.l89CacklingCounterpart = function (o, ctx, pl, src, t) {
    const target = t || (ctx.targets && this.find(ctx.targets[0]));
    if (!target || target.pl !== pl) return;
    this.copyTokens(pl, target, 1);
  };

  AV.l89RiteOfReplication = function (o, ctx, pl, src, t) {
    const target = t || (ctx.targets && this.find(ctx.targets[0]));
    if (!target) return;
    const n = ctx.kicked ? 5 : 1;
    this.copyTokens(pl, target, n);
  };

  AV.l89FaceYourself = function (o, ctx, pl) {
    this.ask(pl, 'Face Yourself · jugador objetivo', 'Elige qué jugador copiará sus criaturas (con prisa y sacrificio al paso final).',
      { kind: 'l89_face_yourself' },
      [
        { label: this.who(pl) + ' (' + this.creatures(pl).length + ' criaturas)', value: pl, score: this.creatures(pl).length * 5 },
        { label: this.who(1 - pl) + ' (' + this.creatures(1 - pl).length + ' criaturas)', value: 1 - pl, score: this.creatures(1 - pl).length * 5 - 1 }
      ]);
  };

  AV.l89ThroughTheForestGate = function (o, ctx, pl) {
    const p = this.P(pl);
    const n = Math.min(20, p.lib.length);
    const top = p.lib.splice(0, n);
    const lands = top.filter(c => C[c.id] && C[c.id].type === 'land');
    const others = top.filter(c => !C[c.id] || C[c.id].type !== 'land');
    if (!lands.length) {
      p.lib.push(...others);
      this.shuffle(p.lib);
      this.gain(pl, 8);
      return;
    }
    const cs = lands.map(c => ({ label: 'Al campo girada: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 }));
    cs.push({ label: 'Terminar, barajar y ganar 8 vidas', value: '__DONE__', score: 0 });
    this.ask(pl, 'Through the Forest Gate', 'Mira las 20 superiores y pon cualquier número de tierras al campo giradas.',
      { kind: 'l89_forest_gate_pick', lands, others }, cs);
  };

  AV.l89GenesisUltimatum = function (o, ctx, pl) {
    const p = this.P(pl);
    const top = p.lib.splice(0, Math.min(5, p.lib.length));
    const perms = top.filter(c => C[c.id] && (isPermDef(C[c.id]) || C[c.id].type === 'land'));
    const nonPerms = top.filter(c => !C[c.id] || (!isPermDef(C[c.id]) && C[c.id].type !== 'land'));
    if (!perms.length) {
      for (const rem of nonPerms) {
        p.hand.push(rem);
        this.emit && this.emit({ t: 'draw', pl, uid: rem.uid, id: rem.id });
      }
      return;
    }
    const cs = perms.map(c => ({ label: 'Al campo: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'El resto a tu mano', value: '__DONE__', score: 0 });
    this.ask(pl, 'Genesis Ultimatum', 'Pon cualquier número de permanentes al campo y el resto a tu mano.',
      { kind: 'l89_genesis_pick', perms, nonPerms }, cs);
  };

  AV.l89WakandaForever = function (o, ctx, pl) {
    const p = this.P(pl);
    const cards = p.lib.splice(0, Math.min(6, p.lib.length));
    const perms = cards.filter(c => C[c.id] && (isPermDef(C[c.id]) || C[c.id].type === 'land'));
    if (!perms.length) {
      for (const rest of cards) {
        p.grave.push(rest);
        this.emit && this.emit({ t: 'graveMove', pl, uids: [rest.uid], ids: [rest.id] });
      }
      return;
    }
    const cs = perms.map(c => ({ label: 'Al campo (indestructible): ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'No poner ninguno al campo', value: null, score: 0 });
    this.ask(pl, 'Wakanda Forever! · poner al campo', 'Puedes poner un permanente revelado al campo con indestructible.',
      { kind: 'l89_wakanda_field', cards }, cs);
  };

  AV.l89CrackleWithPower = function (o, ctx, pl, src) {
    const x = Math.max(0, ctx.x || 0);
    if (x <= 0) return;
    const dmg = 5 * x;
    const legal = this.legal ? this.legal(pl, { tg: 'any' }, 0, []) : [];
    if (!legal.length) return;
    const cs = this.targetChoices ? this.targetChoices(pl, legal, false) : legal.map(u => ({ label: String(u), value: u, score: 5 }));
    cs.push({ label: '0 objetivos (finalizar)', value: null, score: -10 });
    this.ask(pl, 'Crackle with Power · objetivos (0/' + x + ')',
      'Elige hasta ' + x + ' objetivos para recibir ' + dmg + ' daños cada uno.',
      { kind: 'l89_crackle_targets', maxTargets: x, dmg, chosen: [], src: src && { uid: src.uid, id: src.id } }, cs);
  };

  AV.l89FullThrottle = function (o, ctx, pl) {
    if (this.s.active !== pl) return;
    this.s.avExtraCombats = (this.s.avExtraCombats || 0) + 2;
    this.s.l89FullThrottleTurn = this.s.turn;
    this.log('Full Throttle: habrá 2 fases de combate adicionales este turno.');
  };

  AV.l89FuryOfTheHorde = function (o, ctx, pl) {
    if (this.s.active !== pl) return;
    for (const p of this.s.players) {
      for (const cr of p.field || []) {
        if (cr.l89AttackedTurn === this.s.turn || cr.avAttackTurn === this.s.turn) {
          cr.tapped = false;
          this.emit && this.emit({ t: 'untap', uid: cr.uid });
        }
      }
    }
    this.s.avExtraCombats = (this.s.avExtraCombats || 0) + 1;
    this.log('Fury of the Horde: endereza atacantes y añade un combate adicional seguido de fase principal.');
  };

  AV.l89IsengardUnleashed = function (o, ctx, pl) {
    this.s.l89TripleDamage = this.s.l89TripleDamage || {};
    const k = this.s.turn + ':' + pl;
    this.s.l89TripleDamage[k] = (this.s.l89TripleDamage[k] || 0) + 1;
    this.s.l89CantPreventTurn = this.s.turn;
    this.log('Isengard Unleashed: este turno el daño no puede prevenirse y tus fuentes hacen daño triple al rival y sus permanentes.');
  };

  AV.l89FurygaleFlocking = function (o, ctx, pl) {
    const tid = C.token_elemental_33_ur_fly ? 'token_elemental_33_ur_fly' : 'b2t_elemental';
    const made = this.createTokens(pl, tid, 2) || [];
    for (const tok of made) {
      tok.tkw = (tok.tkw || []).concat('haste', 'mustattack');
    }
  };

  AV.l89SurgeToVictory = function (o, ctx, pl) {
    const p = this.P(pl);
    const chosenUid = (ctx.targets || [])[0];
    const spells = (p.grave || []).filter(c => C[c.id] && isInstOrSorcDef(C[c.id]));
    if (!spells.length) return;
    if (chosenUid != null && spells.some(c => c.uid === chosenUid)) {
      const ix = p.grave.findIndex(x => x.uid === chosenUid);
      const card = p.grave.splice(ix, 1)[0];
      p.exile.push(card);
      this.emit && this.emit({ t: 'exile', pl, uid: card.uid, id: card.id });
      const mv = mvOf(this, card.id);
      for (const cr of this.creatures(pl)) if (mv > 0) cr.tp = (cr.tp || 0) + mv;
      p.l89SurgeTurn = this.s.turn;
      p.l89SurgeExiled = (p.l89SurgeTurn === this.s.turn && Array.isArray(p.l89SurgeExiled) ? p.l89SurgeExiled : []).concat(card.uid);
      return;
    }
    this.ask(pl, 'Surge to Victory · exiliar', 'Exilia una carta de instantáneo o conjuro de tu cementerio.',
      { kind: 'l89_surge_grave' },
      spells.map(c => ({ label: 'Exiliar ' + C[c.id].name + ' (+' + mvOf(this, c.id) + '/+0)', id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) })));
  };

  AV.l89SurgeCastCopy = function (o, ctx, pl) {
    this.ask(pl, 'Surge to Victory · copia', '¿Lanzar una copia de ' + (C[o.cardId] ? C[o.cardId].name : 'hechizo') + ' sin pagar su coste?',
      { kind: 'l89_surge_cast', exileUid: o.exileUid },
      [
        { label: 'Lanzar copia gratis', id: o.cardId, value: true, score: 12 },
        { label: 'No lanzar', value: false, score: 0 }
      ]);
  };

  AV.l89HorrorDmg = function (o, ctx, pl, src) {
    const legal = this.legal ? this.legal(pl, { tg: 'any' }, 0, []) : [];
    if (!legal.length) return;
    this.ask(pl, (src && C[src.id] ? C[src.id].name : 'Horror') + ' (' + o.n + ' daño)', 'Elige cualquier objetivo para ' + o.n + ' punto(s) de daño.',
      { kind: 'l89_horror_dmg', dmg: o.n || 1, src: src && { uid: src.uid, id: src.id } },
      this.targetChoices ? this.targetChoices(pl, legal, false) : legal.map(u => ({ label: String(u), value: u, score: 5 })));
  };

  AV.l89AskCosmicCopy = function (o, ctx, pl) {
    const sd = C[o.spellId];
    this.ask(pl, 'Cosmic Crucible', '¿Copiar ' + (sd ? sd.name : 'el hechizo') + '?',
      { kind: 'l89_cosmic_copy', spellId: o.spellId, spellUid: o.spellUid, targets: o.targets || [], x: o.x || 0, kicked: !!o.kicked, mode: o.mode },
      [
        { label: 'Copiar ' + (sd ? sd.name : ''), id: o.spellId, value: true, score: 12 },
        { label: 'No copiar', value: false, score: 0 }
      ]);
  };

  AV.l89GogoCombat = function (o, ctx, pl) {
    const gogo = this.current ? this.current({ uid: o.gogoUid, instance: o.gogoInst }) : this.find(o.gogoUid);
    if (!gogo || gogo.pl !== pl || isBlanked(this, gogo)) return;
    const others = this.creatures(pl).filter(c => c.uid !== gogo.uid);
    if (!others.length) return;
    const cs = others.map(c => ({ label: 'Copiar a ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + this.stats(c).p }));
    cs.push({ label: 'No copiar', value: null, score: 0 });
    this.ask(pl, 'Gogo, Mysterious Mime', 'Puedes hacer que Gogo sea copia de otra criatura tuya (+2/+0, prisa y atacan).',
      { kind: 'l89_gogo_pick', gogoUid: gogo.uid }, cs);
  };

  AV.l89RoothaToken = function (o, ctx, pl) {
    const tid = C.token_elemental_xx_ur_fly_haste ? 'token_elemental_xx_ur_fly_haste' : 'b2t_elemental';
    const xVal = Math.max(0, o.x || 0);
    let made = [];
    this._l89PendingBasePT = { p: xVal, t: xVal };
    try {
      made = this.createTokens(pl, tid, 1) || [];
    } finally {
      delete this._l89PendingBasePT;
    }
    for (const tok of made) {
      tok.l89BasePT = { p: xVal, t: xVal };
      tok.tkw = (tok.tkw || []).concat('flying', 'haste');
    }
  };

  AV.l89DelinaAttack = function (o, ctx, pl) {
    const own = this.creatures(pl);
    if (!own.length) return;
    const cs = own.map(c => ({ label: 'Copiar a ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + this.stats(c).p }));
    cs.push({ label: 'Cancelar', value: null, score: -1 });
    this.ask(pl, 'Delina, Wild Mage', 'Elige una criatura objetivo que controlas para tirar el d20.',
      { kind: 'l89_delina_target' }, cs);
  };

  AV.l89RenegadeBullAtk = function (o, ctx, pl) {
    const spells = (this.P(pl).grave || []).filter(c => C[c.id] && isInstOrSorcDef(C[c.id]));
    if (!spells.length) return;
    const cs = spells.map(c => ({ label: 'Exiliar y copiar ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'No exiliar ninguno', value: null, score: 0 });
    this.ask(pl, 'Renegade Bull · ataque', 'Puedes exiliar un instantáneo o conjuro de tu cementerio, copiarlo y lanzarlo gratis.',
      { kind: 'l89_bull_grave' }, cs);
  };

  AV.l89DawningAttack = function (o, ctx, pl) {
    const spells = (this.P(pl).grave || []).filter(c => C[c.id] && isInstOrSorcDef(C[c.id]));
    if (!spells.length) return;
    const cs = spells.map(c => ({ label: 'Lanzar gratis ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'No lanzar ninguno', value: null, score: 0 });
    this.ask(pl, 'The Dawning Archaic · ataque', 'Puedes lanzar gratis un instantáneo o conjuro de tu cementerio (se exilia al resolver).',
      { kind: 'l89_dawning_grave' }, cs);
  };

  AV.l89TorrentialEtb = function (o, ctx, pl) {
    const instants = (this.P(pl).grave || []).filter(c => C[c.id] && C[c.id].type === 'instant');
    if (!instants.length) return;
    const cs = instants.map(c => ({ label: 'Lanzar gratis ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'No lanzar ninguno', value: null, score: 0 });
    this.ask(pl, 'Torrential Gearhulk · ETB', 'Puedes lanzar gratis un instantáneo de tu cementerio (se exilia al resolver).',
      { kind: 'l89_gearhulk_grave' }, cs);
  };

  AV.l89AuroraAwakener = function (o, ctx, pl) {
    const p = this.P(pl);
    const colorsSeen = new Set();
    for (const perm of p.field || []) {
      const el = (C[perm.id] && C[perm.id].el) || '';
      for (const ch of el) if (COLORS_ORDER.includes(ch)) colorsSeen.add(ch);
    }
    const x = colorsSeen.size;
    if (x <= 0 || !p.lib.length) return;
    const perms = [], nonPerms = [];
    while (p.lib.length && perms.length < x) {
      const top = p.lib.shift();
      const td = C[top.id];
      if (td && (isPermDef(td) || td.type === 'land')) perms.push(top);
      else nonPerms.push(top);
    }
    if (!perms.length) {
      this.shuffle(nonPerms);
      p.lib.push(...nonPerms);
      return;
    }
    const cs = perms.map(c => ({ label: 'Al campo: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'Terminar y poner resto al fondo', value: '__DONE__', score: 0 });
    this.ask(pl, 'Aurora Awakener · Vivid (' + x + ')', 'Pon cualquier número de esos permanentes al campo.',
      { kind: 'l89_aurora_pick', perms, nonPerms }, cs);
  };

  AV.l89CraterclawEtb = function (o, ctx, pl) {
    const artCount = (this.P(pl).field || []).filter(c => this.permanentType(c, 'artifact')).length;
    for (const cr of this.creatures(pl)) {
      if (artCount > 0) cr.tp = (cr.tp || 0) + artCount;
      cr.tkw = (cr.tkw || []).concat('trample');
    }
  };

  /* ── ETB hooks de permanentes nuevos de C2 · Storm ── */
  const B_enter = P.enter;
  P.enter = function (pl, card, opt) {
    if (card && this._l89PendingBasePT) {
      card.l89BasePT = Object.assign({}, this._l89PendingBasePT);
    }
    if (card && (this._l89PendingNotLegendary || (opt && opt.notLegendary))) {
      card.notLegendary = true;
    }
    const c = B_enter ? B_enter.apply(this, arguments) : card;
    if (!c || !c.id || !C[c.id] || c.pl == null || isBlanked(this, c)) return c;
    const m = F(C[c.id]);
    if (m.l89Galazeth) {
      this.q.push({ pl: c.pl, src: c, ops: [{ k: 'token', id: 'ct_treasure', n: 1 }], name: C[c.id].name });
    }
    if (m.l89TorrentialGearhulk) {
      this.q.push({ pl: c.pl, src: c, ops: [{ k: 'mech', a: 'l89TorrentialEtb' }], name: C[c.id].name });
    }
    if (m.l89Carnosaur) {
      this.q.push({ pl: c.pl, src: c, ops: [{ k: 'discover', n: 5 }], name: C[c.id].name });
    }
    if (m.l89CraterclawColossus) {
      this.q.push({ pl: c.pl, src: c, ops: [{ k: 'mech', a: 'l89CraterclawEtb' }], name: C[c.id].name });
    }
    if (m.l89AuroraAwakener) {
      this.q.push({ pl: c.pl, src: c, ops: [{ k: 'mech', a: 'l89AuroraAwakener' }], name: C[c.id].name });
    }
    return c;
  };

  /* ── Split de Pink Horror al morir (2 Blue Horrors) ── */
  const B_die089 = P.die;
  P.die = function (list) {
    const arr = Array.isArray(list) ? list : (list ? [list] : []);
    const pinkDeaths = arr.filter(c => c && c.id && C[c.id] && c.pl != null && F(C[c.id]).l89PinkHorror && !isBlanked(this, c))
      .map(c => ({ pl: c.pl, src: { uid: c.uid, id: c.id, pl: c.pl } }));
    const res = B_die089 ? B_die089.apply(this, arguments) : undefined;
    for (const d of pinkDeaths) {
      this.q.push({
        pl: d.pl,
        src: d.src,
        ops: [{ k: 'token', id: 'token_blue_horror', n: 2 }],
        name: 'Pink Horror · Split'
      });
    }
    return res;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
