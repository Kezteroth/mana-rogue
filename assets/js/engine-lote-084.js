/* Reglas de motor para el Lote v0.2.84 (cierre C15 Beorn + 13 primeras de C16 Ashling, 50 cartas).
 * Todo estado es 100 % serializable en JSON y sobrevive a Duel.restore(JSON.parse(JSON.stringify(g.s))). */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  const HOOKS = [
    'enter', 'sacrifice', 'b2Left', 'exileFromPlay', 'exilePermanent', 'bounce',
    'endCombat', 'afterCast', 'damageToPlayer', 'combatDamage', 'emit', 'gain',
    'stats', 'manaSources', 'pay', 'abilities', 'abilityCost', 'abilityOK',
    'useAbility', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));
  const isFood = c => !!(c && C[c.id] && (c.id === 'bt_food' || (C[c.id].sub || '').includes('Comida') || (C[c.id].types || []).includes('Comida') || (C[c.id].types || []).includes('Food')));
  const isSquirrel = (g, c) => !!(c && (g.hasType(c, 'Ardilla') || g.hasType(c, 'Squirrel')));
  const isFrog = (g, c) => !!(c && (g.hasType(c, 'Rana') || g.hasType(c, 'Frog')));
  const isElemental = (g, c) => !!(c && (g.hasType(c, 'Elemental')));
  const SPIDER_HAM_TYPES = [
    'Araña', 'Spider', 'Jabalí', 'Boar', 'Murciélago', 'Bat', 'Oso', 'Bear',
    'Ave', 'Pájaro', 'Bird', 'Gato', 'Cat', 'Perro', 'Dog', 'Rana', 'Frog',
    'Chacal', 'Jackal', 'Lagarto', 'Lizard', 'Ratón', 'Mouse', 'Nutria', 'Otter',
    'Conejo', 'Rabbit', 'Mapache', 'Raccoon', 'Rata', 'Rat', 'Ardilla', 'Squirrel',
    'Tortuga', 'Turtle', 'Lobo', 'Wolf'
  ];

  function hasAbilityHaste(g, pl) {
    return g.P(pl).field.some(s => F(C[s.id]).abilityHaste34 && !isBlanked(g, s));
  }

  function tapReady(g, c, haste) {
    if (!c || c.tapped || isBlanked(g, c)) return false;
    return !g.isCreature(c) || !c.sick || g.kw(c, 'haste') || haste;
  }

  function countFoods(g, pl) {
    return g.P(pl).field.filter(x => isFood(x)).length;
  }

  function basicLandsInLib(g, pl) {
    return g.P(pl).lib.filter(c => C[c.id] && (C[c.id].basic || /^mtg_(plains|island|swamp|mountain|forest)$/i.test(c.id)));
  }

  function putCardInOwnerLib(g, perm) {
    if (!perm) return;
    const pl = perm.pl;
    const f = g.P(pl).field;
    const ix = f.findIndex(x => x.uid === perm.uid);
    if (ix < 0) return;
    const [removed] = f.splice(ix, 1);
    g.leaveCombat && g.leaveCombat(removed.uid);
    const owner = removed.owner == null ? pl : removed.owner;
    g.P(owner).lib.push({ uid: removed.uid, id: removed.id, owner });
    g.emit({ t: 'shuffle', pl: owner, uid: removed.uid });
  }

  function fireSpitebellowsLtb(g, c, pl, seenSet) {
    if (!c || !C[c.id] || !F(C[c.id]).l84Spitebellows) return;
    if (seenSet && seenSet.has(c.uid)) return;
    if (c._l84BlankedOnLeave || isBlanked(g, c)) return;
    if (seenSet) seenSet.add(c.uid);
    const ownerPl = pl != null ? pl : c.pl;
    g.q.push({
      pl: ownerPl,
      src: { uid: c.uid, id: c.id, pl: ownerPl, instance: c.instance },
      ops: [{ k: 'mech', a: 'l84SpitebellowsLtb' }],
      name: C[c.id].name
    });
  }

  /* ── 1. Salida del campo unificada para Spitebellows (morir, sacrificio, exilio, rebote) ── */
  P.b2Left = function (c, pl) {
    const wasBlanked = isBlanked(this, c);
    if (c && wasBlanked) c._l84BlankedOnLeave = true;
    const r = B.b2Left.apply(this, arguments);
    fireSpitebellowsLtb(this, c, pl, this._l84LtbSeen);
    return r;
  };

  if (B.exileFromPlay) {
    P.exileFromPlay = function (c) {
      const cur = this.current(c);
      const pl = cur && cur.pl;
      if (cur && isBlanked(this, cur)) cur._l84BlankedOnLeave = true;
      const seen = this._l84LtbSeen || (this._l84LtbSeen = new Set());
      const prev = this._l84LtbSeen;
      this._l84LtbSeen = seen;
      try {
        const r = B.exileFromPlay.apply(this, arguments);
        if (cur && !this.current(cur)) fireSpitebellowsLtb(this, cur, pl, seen);
        return r;
      } finally {
        if (prev !== seen) this._l84LtbSeen = prev;
      }
    };
  }

  if (B.exilePermanent) {
    P.exilePermanent = function (c, src) {
      const cur = this.current(c);
      const pl = cur && cur.pl;
      if (cur && isBlanked(this, cur)) cur._l84BlankedOnLeave = true;
      const seen = this._l84LtbSeen || (this._l84LtbSeen = new Set());
      const prev = this._l84LtbSeen;
      this._l84LtbSeen = seen;
      try {
        const r = B.exilePermanent.apply(this, arguments);
        if (cur && !this.current(cur)) fireSpitebellowsLtb(this, cur, pl, seen);
        return r;
      } finally {
        if (prev !== seen) this._l84LtbSeen = prev;
      }
    };
  }

  if (B.bounce) {
    P.bounce = function (c) {
      const cur = this.current(c);
      const pl = cur && cur.pl;
      if (cur && isBlanked(this, cur)) cur._l84BlankedOnLeave = true;
      const seen = this._l84LtbSeen || (this._l84LtbSeen = new Set());
      const prev = this._l84LtbSeen;
      this._l84LtbSeen = seen;
      try {
        const r = B.bounce.apply(this, arguments);
        if (cur && !this.current(cur)) fireSpitebellowsLtb(this, cur, pl, seen);
        return r;
      } finally {
        if (prev !== seen) this._l84LtbSeen = prev;
      }
    };
  }

  /* ── 2. Quina: reemplazo al crear fichas (cubre createTokens, copyTokens, cpMake, respeta blanked) ── */
  function wrapTokenCreator(fnName) {
    const orig = P[fnName];
    if (!orig) return;
    P[fnName] = function (pl) {
      const made = orig.apply(this, arguments);
      if (made && made.length && !this._l84QuinaGuard) {
        const quinas = this.P(pl).field.filter(q => F(C[q.id]).l84Quina && !isBlanked(this, q));
        if (quinas.length) {
          this._l84QuinaGuard = true;
          try {
            this.createTokens(pl, 'mox41_tok_frog11', quinas.length);
          } finally {
            this._l84QuinaGuard = false;
          }
        }
      }
      return made;
    };
  }
  wrapTokenCreator('createTokens');
  wrapTokenCreator('copyTokens');
  wrapTokenCreator('cpMake');

  /* ── 3. Entradas al campo: Honored Dreyleader & Risen Reef ── */
  P.enter = function (pl, card, opt) {
    const c = B.enter.apply(this, arguments);
    if (!c) return c;
    const squirrelOrFood = isSquirrel(this, c) || isFood(c);
    if (squirrelOrFood) {
      for (const dr of this.P(pl).field) {
        if (dr.uid !== c.uid && F(C[dr.id]).l84Dreyleader && !isBlanked(this, dr)) {
          this.q.push({ pl, src: dr, ops: [{ k: 'ctr', n: 1, w: 'self' }], name: C[dr.id].name });
        }
      }
    }
    if (this.isCreature(c) && isElemental(this, c)) {
      for (const rr of this.P(pl).field) {
        if (F(C[rr.id]).l84RisenReef && !isBlanked(this, rr)) {
          this.q.push({ pl, src: rr, ops: [{ k: 'mech', a: 'l84RisenReefTrig' }], name: C[rr.id].name });
        }
      }
    }
    return c;
  };

  /* ── 4. Sacrificio: Unlucky Cabbage Merchant (solo al sacrificar una Comida, no destruir) ── */
  P.sacrifice = function (list) {
    const targets = (list || []).map(x => this.current(x)).filter(Boolean);
    const foodsByPl = { 0: 0, 1: 0 };
    const watchersByPl = { 0: [], 1: [] };
    for (const f of targets) {
      if (isFood(f)) foodsByPl[f.pl] = (foodsByPl[f.pl] || 0) + 1;
    }
    for (const pl of [0, 1]) {
      if (foodsByPl[pl] > 0) {
        watchersByPl[pl] = this.P(pl).field
          .filter(w => F(C[w.id]).l84UnluckyCabbage && !isBlanked(this, w) && !targets.some(t => t.uid === w.uid));
      }
    }
    const r = B.sacrifice.apply(this, arguments);
    for (const pl of [0, 1]) {
      for (let i = 0; i < (foodsByPl[pl] || 0); i++) {
        for (const w of watchersByPl[pl]) {
          if (this.current(w)) {
            this.q.push({ pl, src: w, ops: [{ k: 'mech', a: 'l84UnluckyAsk' }], name: C[w.id].name });
          }
        }
      }
    }
    return r;
  };

  /* ── 5. Combate y Segunda Fase Principal: Attack tracking, Earth King, Cabbage Merchant, Michelangelo, Ninja Pizza ── */
  P.emit = function (e) {
    const r = B.emit.apply(this, arguments);
    if (e && e.t === 'attack' && e.pl != null) {
      const uids = e.uids || [];
      if (uids.length) {
        this.s.l84AttackedTurn = this.s.l84AttackedTurn || {};
        this.s.l84AttackedTurn[e.pl] = this.s.turn;
      }
      const bigCount = uids.map(u => this.find(u)).filter(c => c && c.pl === e.pl && this.stats(c).p >= 4).length;
      if (bigCount > 0) {
        for (const ek of this.P(e.pl).field) {
          if (F(C[ek.id]).l84EarthKing && !isBlanked(this, ek)) {
            this.q.push({ pl: e.pl, src: ek, ops: [{ k: 'mech', a: 'l84EarthKingRamp', n: bigCount }], name: C[ek.id].name });
          }
        }
      }
    }
    return r;
  };

  P.combatDamage = function () {
    this.s.l84CabbageCombatHitDone = {};
    return B.combatDamage.apply(this, arguments);
  };

  P.damageToPlayer = function (pl, n, from, source) {
    const r = B.damageToPlayer.apply(this, arguments);
    if (this._b2Combat && r > 0) {
      const done = this.s.l84CabbageCombatHitDone || (this.s.l84CabbageCombatHitDone = {});
      if (!done[pl]) {
        done[pl] = true;
        for (const cm of this.P(pl).field) {
          if (F(C[cm.id]).l84CabbageMerchant && !isBlanked(this, cm)) {
            this.q.push({ pl, src: cm, ops: [{ k: 'mech', a: 'l84CabbageCombatSac' }], name: C[cm.id].name });
          }
        }
      }
    }
    return r;
  };

  P.endCombat = function () {
    const pl = this.s.active;
    const attackedThisTurn = ((this.s.l84AttackedTurn || {})[pl] === this.s.turn);
    const r = B.endCombat.apply(this, arguments);
    if (this.s.winner !== null || this.s.phase !== 'main2') return r;
    for (const perm of this.P(pl).field) {
      if (isBlanked(this, perm)) continue;
      const pf = F(C[perm.id]);
      if (pf.l84Michelangelo && attackedThisTurn) {
        this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'l84MichelangeloTrig' }], name: C[perm.id].name });
      }
      if (pf.l84NinjaPizza) {
        this.q.push({ pl, src: perm, ops: [{ k: 'token', id: 'bt_food', n: 1 }], name: C[perm.id].name });
      }
    }
    this.flush();
    return r;
  };

  /* ── 6. Hechizos lanzados: The Cabbage Merchant (no criatura rival, ignorando copias) ── */
  P.afterCast = function (pl, a, ctx) {
    const r = B.afterCast.apply(this, arguments);
    const card = a && (a.card || a);
    const d = card && C[card.id];
    if (!d || a.b2copy || a.zone === 'copy') return r;
    const isNonCr = d.type !== 'creature' && d.type !== 'land';
    if (isNonCr) {
      for (const cm of this.P(1 - pl).field) {
        if (F(C[cm.id]).l84CabbageMerchant && !isBlanked(this, cm)) {
          this.q.push({ pl: 1 - pl, src: cm, ops: [{ k: 'token', id: 'bt_food', n: 1 }], name: C[cm.id].name });
        }
      }
    }
    return r;
  };

  /* ── 7. Ganancia de vidas: Heroic Feast (objetivo legal en cola, respeta velo y blanked) ── */
  P.gain = function (pl, n) {
    const r = B.gain.apply(this, arguments);
    if (n > 0) {
      for (const hf of this.P(pl).field) {
        if (F(C[hf.id]).l84HeroicFeast && !isBlanked(this, hf)) {
          this.q.push({ pl, src: hf, ops: [{ k: 'mech', a: 'l84HeroicFeastTrig', n }], name: C[hf.id].name });
        }
      }
    }
    return r;
  };

  /* ── 8. Estadísticas: Spider-Ham (respeta blanked y lista completa de 18 tipos de animales) ── */
  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c || !this.isCreature(c)) return s;
    for (const perm of this.P(c.pl).field) {
      if (perm.uid === c.uid || isBlanked(this, perm)) continue;
      if (F(C[perm.id]).l84SpiderHam && SPIDER_HAM_TYPES.some(t => this.hasType(c, t))) {
        s.p += 1;
        s.t += 1;
      }
    }
    return s;
  };

  /* ── 9. Costes de habilidades: Mutagen Man (respeta blanked) ── */
  P.abilityCost = function (c, a) {
    const cost = B.abilityCost ? B.abilityCost.apply(this, arguments) : { g: 0, c: [] };
    if (c && c.token && this.permanentType(c, 'artifact')) {
      const discs = this.P(c.pl).field.filter(m => F(C[m.id]).l84MutagenDiscount && !isBlanked(this, m)).length;
      if (discs > 0) cost.g = Math.max(0, (cost.g || 0) - discs);
    }
    return cost;
  };

  /* ── 10. Fuentes de maná y pago real (Sweets' Revenge, Jaheira, Springleaf Parade, Ninja Pizza, Leafkin Druid/Avenger) ── */
  function mergeTapMana(list, c, colors) {
    const ex = list.find(x => x && x.uid === c.uid);
    if (ex) {
      ex.colors = [...new Set((ex.colors || '') + colors)].join('');
    } else {
      list.push({ uid: c.uid, c, card: c, colors, n: 1 });
    }
  }

  P.manaSources = function (pl, costObj) {
    let list = B.manaSources ? B.manaSources.apply(this, arguments) : [];
    if (!Array.isArray(list)) return list;
    list = list.slice();
    const p = this.P(pl);
    if (!p) return list;

    if (!this._l84SkipCustomPay) {
      const haste = hasAbilityHaste(this, pl);
      const hasSweets = p.field.some(s => F(C[s.id]).l84SweetsRevenge && !isBlanked(this, s));
      const hasJaheira = p.field.some(s => F(C[s.id]).l84Jaheira && !isBlanked(this, s));
      const hasSpringleaf = p.field.some(s => F(C[s.id]).l84SpringleafParade && !isBlanked(this, s));
      const hasNinja = p.field.some(s => F(C[s.id]).l84NinjaPizza && !isBlanked(this, s));

      for (const c of p.field) {
        if (!tapReady(this, c, haste)) continue;
        const pf = F(C[c.id]);

        if (hasSweets && isFood(c)) mergeTapMana(list, c, 'V');
        if (hasJaheira && c.token) mergeTapMana(list, c, 'V');
        if (hasSpringleaf && c.token && this.isCreature(c)) mergeTapMana(list, c, 'SMNFV');

        if (hasNinja && isFood(c)) {
          const exIdx = list.findIndex(x => x && x.uid === c.uid);
          if (exIdx >= 0) {
            const prev = list[exIdx];
            list.splice(exIdx, 1, {
              uid: 'l84np:' + c.uid,
              c,
              card: c,
              colors: [...new Set((prev.colors || '') + 'SMNFV')].join(''),
              safeColors: prev.colors || '',
              n: 1
            });
          } else {
            list.push({ uid: 'l84np:' + c.uid, c, card: c, colors: 'SMNFV', safeColors: '', n: 1 });
          }
        }

        if (pf.l84LeafkinAvenger) {
          const big = this.creatures(pl).filter(x => this.stats(x).p >= 4).length;
          for (let k = 0; k < big; k++) {
            list.push({ uid: 'l84la:' + c.uid + ':' + k, c, card: c, colors: 'V', n: 1 });
          }
        }
        if (pf.l84LeafkinDruid) {
          const cnt = this.creatures(pl).length >= 4 ? 2 : 1;
          for (let k = 0; k < cnt; k++) {
            list.push({ uid: 'l84ld:' + c.uid + ':' + k, c, card: c, colors: 'V', n: 1 });
          }
        }
      }
    }
    return list;
  };

  P.pay = function (pl, costObj) {
    const p = this.P(pl);
    if (!this._l84SkipCustomPay && p && costObj) {
      const plan = this.payment(pl, costObj);
      if (plan === null) return false;
      const custom = [];
      plan.forEach((u, k) => {
        if (typeof u === 'string' && /^(l84la:|l84ld:|l84np:)/.test(u)) custom.push({ u, k });
      });
      if (custom.length) {
        const sources = this.manaSources(pl, costObj);
        const reduced = Object.assign({}, costObj, { c: (costObj.c || []).slice(), cast: costObj.cast });
        const nc = (costObj.c || []).length;
        for (const x of custom.slice().sort((a, b) => b.k - a.k)) {
          if (x.k < nc) reduced.c.splice(x.k, 1);
          else reduced.g = Math.max(0, reduced.g - 1);
        }
        this._l84SkipCustomPay = true;
        let ok = false;
        try {
          ok = this.pay(pl, reduced);
        } finally {
          this._l84SkipCustomPay = false;
        }
        if (!ok) return false;

        const multiUsed = {};
        const ninjaUsed = [];
        for (const x of custom) {
          if (x.u.startsWith('l84la:') || x.u.startsWith('l84ld:')) {
            const parts = x.u.split(':');
            const key = parts[0] + ':' + parts[1];
            multiUsed[key] = (multiUsed[key] || 0) + 1;
          } else if (x.u.startsWith('l84np:')) {
            const uid = +x.u.split(':')[1];
            const srcObj = sources.find(s => s && s.uid === x.u);
            const req = x.k < nc ? [].concat(costObj.c[x.k]) : null;
            const safe = (srcObj && srcObj.safeColors) || '';
            const needsSac = !safe || (req && !req.some(col => safe.includes(col)));
            ninjaUsed.push({ uid, needsSac });
          }
        }
        for (const [key, used] of Object.entries(multiUsed)) {
          const [tag, uidStr] = key.split(':');
          const cr = this.find(+uidStr);
          if (cr && !cr.tapped) {
            const total = tag === 'l84la'
              ? this.creatures(pl).filter(x => this.stats(x).p >= 4).length
              : (this.creatures(pl).length >= 4 ? 2 : 1);
            cr.tapped = true;
            this.emit({ t: 'tap', uid: cr.uid });
            if (total > used) this.poolMana(pl, 'V', total - used);
          }
        }
        for (const item of ninjaUsed) {
          const fd = this.find(item.uid);
          if (fd && !fd.tapped) {
            fd.tapped = true;
            this.emit({ t: 'tap', uid: fd.uid });
            if (item.needsSac) this.sacrifice([fd]);
          }
        }
        return true;
      }
    }
    return B.pay.apply(this, arguments);
  };

  /* ── 11. Habilidades activadas: Night of the Sweets' Revenge, Quina, Cabbage Merchant, Ashnod's Altar, Leafkin Avenger, Catalyst Elemental ── */
  P.abilities = function (c) {
    const out = (B.abilities ? B.abilities.apply(this, arguments) : []).slice();
    if (!c) return out;
    const pf = F(C[c.id]);
    if (pf.l84SweetsRevenge) {
      out.push({ kind: 'l84_sweets_pump', cost: { g: 5, c: ['V', 'V'] }, sorcery: true, label: '{5}{V}{V}, sacrificar: +X/+X a tus criaturas (X = Comidas)' });
    }
    if (pf.l84Quina) {
      out.push({ kind: 'l84_quina_sac', cost: { g: 2, c: [] }, label: '{2}, sacrificar una Rana: pon un contador +1/+1 sobre Quina' });
    }
    if (pf.l84CabbageMerchant) {
      out.push({ kind: 'l84_cabbage_mana', cost: { g: 0, c: [] }, label: 'Girar 2 Comidas enderezadas: agrega 1 maná de cualquier color' });
    }
    if (pf.l84AshnodAltar) {
      out.push({ kind: 'l84_ashnod_sac', cost: { g: 0, c: [] }, label: 'Sacrificar una criatura: agrega {C}{C}' });
    }
    if (pf.l84LeafkinAvenger) {
      out.push({ kind: 'l84_leafkin_burn', cost: { g: 7, c: ['F'] }, label: '{7}{F}: hace daño igual a su fuerza al jugador objetivo' });
    }
    if (pf.l84Catalyst) {
      out.push({ kind: 'l84_catalyst_sac', cost: { g: 0, c: [] }, label: 'Sacrificar: agrega {F}{F}' });
    }
    return out;
  };

  P.abilityOK = function (c, a, k) {
    if (a && String(a.kind || '').startsWith('l84_')) {
      const cur = typeof c === 'number' ? this.find(c) : this.current(c);
      if (!cur || isBlanked(this, cur)) return false;
      const pl = cur.pl;
      if (a.sorcery ? !this.canAct(pl) : !this.canInstant(pl)) return false;
      if (a.kind === 'l84_quina_sac' && !this.P(pl).field.some(x => isFrog(this, x))) return false;
      if (a.kind === 'l84_cabbage_mana' && this.P(pl).field.filter(x => isFood(x) && !x.tapped).length < 2) return false;
      if (a.kind === 'l84_ashnod_sac' && !this.creatures(pl).length) return false;
      if (a.kind === 'l84_leafkin_burn') {
        const oppLegal = !this.playerHexproof || !this.playerHexproof(1 - pl);
        const selfLegal = !this.playerHexproof || !this.playerHexproof(pl);
        if (!oppLegal && !selfLegal) return false;
      }
      return this.payment(pl, this.abilityCost(cur, a)) !== null;
    }
    return B.abilityOK.apply(this, arguments);
  };

  P.useAbility = function (pl, ref, k, target) {
    const c = typeof ref === 'number' ? this.find(ref) : this.current(ref);
    const a = c && this.abilities(c)[k];
    if (c && a && String(a.kind || '').startsWith('l84_')) {
      if (!this.abilityOK(c, a, k)) return false;
      if (!this.pay(pl, this.abilityCost(c, a))) return false;

      if (a.kind === 'l84_sweets_pump') {
        const srcRef = { uid: c.uid, id: c.id, instance: c.instance, pl };
        this.sacrifice([c]);
        this.q.push({ pl, src: srcRef, ops: [{ k: 'mech', a: 'l84SweetsPump' }], name: C[c.id].name });
        this.flush();
        return true;
      }
      if (a.kind === 'l84_catalyst_sac') {
        this.sacrifice([c]);
        this.poolMana(pl, 'F', 2);
        this.log(this.who(pl) + ' sacrifica ' + C[c.id].name + ' y agrega {F}{F}.');
        this.flush();
        return true;
      }
      if (a.kind === 'l84_cabbage_mana') {
        const foods = this.P(pl).field.filter(x => isFood(x) && !x.tapped).slice(0, 2);
        for (const f of foods) { f.tapped = true; this.emit({ t: 'tap', uid: f.uid }); }
        this.ask(pl, C[c.id].name + ' · maná', 'Elige el color de maná que quieres agregar.', { kind: 'l84_cabbage_color' }, [
          { label: 'Blanco ({S})', value: 'S', score: 2 },
          { label: 'Azul ({M})', value: 'M', score: 2 },
          { label: 'Negro ({N})', value: 'N', score: 2 },
          { label: 'Rojo ({F})', value: 'F', score: 2 },
          { label: 'Verde ({V})', value: 'V', score: 5 }
        ]);
        this.flush();
        return true;
      }
      if (a.kind === 'l84_ashnod_sac') {
        const crList = this.creatures(pl);
        this.ask(pl, C[c.id].name + ' · sacrificar', 'Elige una criatura para sacrificar como coste y agregar {C}{C}.', { kind: 'l84_ashnod_sac' }, crList.map(x => ({
          label: 'Sacrificar ' + C[x.id].name, id: x.id, value: x.uid, score: (x.token ? 20 : 0) - this.stats(x).p
        })));
        this.flush();
        return true;
      }
      if (a.kind === 'l84_quina_sac') {
        const frogs = this.P(pl).field.filter(x => isFrog(this, x));
        const srcRef = { uid: c.uid, id: c.id, instance: c.instance, pl };
        this.ask(pl, C[c.id].name + ' · sacrificar Rana', 'Elige una Rana para sacrificar como coste.', { kind: 'l84_quina_sac', srcRef }, frogs.map(x => ({
          label: 'Sacrificar ' + C[x.id].name, id: x.id, value: x.uid, score: x.token ? 20 : 5
        })));
        this.flush();
        return true;
      }
      if (a.kind === 'l84_leafkin_burn') {
        const pws = Math.max(0, this.stats(c).p);
        const srcRef = { uid: c.uid, id: c.id, instance: c.instance, pl, l84LastP: pws };
        if (target === 'P0' || target === 'P1') {
          const tPl = target === 'P0' ? 0 : 1;
          if (this.playerHexproof && this.playerHexproof(tPl)) return false;
          if (this.crime) this.crime(pl, [target]);
          this.q.push({ pl, src: srcRef, ops: [{ k: 'mech', a: 'l84LeafkinResolve', tPl }], name: C[c.id].name });
          this.flush();
          return true;
        }
        const choices = [];
        if (!this.playerHexproof || !this.playerHexproof(1 - pl)) choices.push({ label: 'Rival (' + this.who(1 - pl) + ')', value: 1 - pl, score: 20 });
        if (!this.playerHexproof || !this.playerHexproof(pl)) choices.push({ label: 'Tú (' + this.who(pl) + ')', value: pl, score: -20 });
        this.ask(pl, C[c.id].name + ' · daño', 'Elige al jugador objetivo.', { kind: 'l84_leafkin_burn', srcRef }, choices);
        this.flush();
        return true;
      }
    }
    return B.useAbility.apply(this, arguments);
  };

  /* ── 12. Operaciones AV_OPS del lote 084 ── */
  AV.l84SweetsPump = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const x = countFoods(g, pl);
    if (x <= 0) return;
    for (const cr of g.creatures(pl)) {
      g.op({ k: 'pump', w: 't', p: x, t: x }, { pl, src: ctx.src, targets: [cr.uid] });
    }
    g.log("Night of the Sweets' Revenge da +" + x + "/+" + x + ' a tus criaturas.');
  };

  AV.l84SweettoothCh3 = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'own' }, 0, []);
    if (!legal.length) return;
    g.ask(pl, 'Welcome to Sweettooth · capítulo III', 'Elige una criatura propia objetivo para recibir contadores +1/+1.', { kind: 'l84_sweettooth_ch3' }, g.targetChoices(pl, legal, true));
  };

  AV.l84DreyleaderEtb = function (o, ctx) {
    const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
    if (!src || isBlanked(g, src)) return;
    const cnt = g.P(pl).field.filter(x => x.uid !== src.uid && (isSquirrel(g, x) || isFood(x))).length;
    if (cnt > 0) g.addCounters(src, cnt);
  };

  AV.l84UnluckyAsk = function (o, ctx) {
    const g = this, pl = ctx.pl, src = ctx.src && g.current(ctx.src);
    if (!src) return;
    g.ask(pl, C[src.id].name, '¿Buscas una tierra básica y barajas ' + C[src.id].name + ' en su biblioteca?', {
      kind: 'l84_unlucky_opt', srcRef: { uid: src.uid, id: src.id, instance: src.instance, pl: src.pl }
    }, [
      { label: 'Buscar tierra básica y barajarlo', value: true, score: 8 },
      { label: 'No hacerlo', value: false, score: 2 }
    ]);
  };

  AV.l84Craterhoof = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const n = g.creatures(pl).length;
    if (n <= 0) return;
    for (const c of g.creatures(pl)) {
      g.op({ k: 'pump', w: 't', p: n, t: n, kw: ['trample'] }, { pl, src: ctx.src, targets: [c.uid] });
    }
  };

  AV.l84OwlbearCub = function (o, ctx) {
    const g = this, pl = ctx.pl, def = 1 - pl, p = g.P(pl);
    if (g.lands(def).length < 8) return;
    const top = p.lib.splice(0, 8);
    if (!top.length) return;
    const crs = top.filter(c => C[c.id] && C[c.id].type === 'creature');
    if (!crs.length) {
      g.shuffle(top);
      p.lib.push(...top);
      return;
    }
    const choices = crs.map(c => ({
      label: 'Poner girada y atacando: ' + C[c.id].name,
      id: c.id,
      value: c.uid,
      score: (C[c.id].p || 0) + (C[c.id].t || 0) + 5
    }));
    choices.push({ label: 'No poner ninguna', value: null, score: 0 });
    g.ask(pl, "Owlbear Cub · Mama's Coming", 'Puedes poner una criatura de las 8 primeras cartas girada y atacando.', {
      kind: 'l84_owlbear_cub', cards: top
    }, choices);
  };

  AV.l84CabbageCombatSac = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const foods = g.P(pl).field.filter(x => isFood(x));
    if (!foods.length) return;
    if (foods.length === 1) { g.sacrifice([foods[0]]); return; }
    g.ask(pl, 'The Cabbage Merchant', 'Debes sacrificar una Comida.', { kind: 'l84_cabbage_sac' }, foods.map(f => ({
      label: 'Sacrificar ' + C[f.id].name, id: f.id, value: f.uid, score: 1
    })));
  };

  AV.l84MichelangeloTrig = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'own' }, 0, []);
    if (!legal.length) return;
    g.ask(pl, 'Michelangelo, the Heart', 'Elige una criatura objetivo que controlas para +1/+1 y crear una Comida.', {
      kind: 'l84_michelangelo_tg'
    }, g.targetChoices(pl, legal, true));
  };

  AV.l84EarthKingRamp = function (o, ctx) {
    const g = this, pl = ctx.pl, rem = o.n || 0;
    if (rem <= 0) return;
    const basics = basicLandsInLib(g, pl);
    if (!basics.length) { g.shuffle(g.P(pl).lib); return; }
    g.ask(pl, 'The Earth King', 'Busca hasta ' + rem + ' tierra(s) básica(s) y ponlas giradas.', {
      kind: 'l84_earth_king', rem
    }, [...new Map(basics.map(c => [c.id, c])).values()].map(c => ({
      label: 'Poner girada: ' + C[c.id].name, id: c.id, value: c.uid, score: 10
    })).concat([{ label: 'Dejar de buscar', value: null, score: 0 }]));
  };

  AV.l84BindToLife = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    const milled = g.millCards ? g.millCards(pl, 7) : p.lib.splice(0, 7);
    if (!g.millCards && milled.length) {
      p.grave.push(...milled);
      g.emit({ t: 'mill', pl, ids: milled.map(c => c.id) });
    }
    const uids = new Set(milled.map(x => x.uid));
    const crs = p.grave.filter(x => uids.has(x.uid) && C[x.id] && C[x.id].type === 'creature');
    if (!crs.length) return;
    g.ask(pl, 'Bind to Life', 'Elige una carta de criatura molida para ponerla en el campo de batalla.', {
      kind: 'l84_bind_to_life'
    }, crs.map(c => ({
      label: 'Poner en el campo: ' + C[c.id].name, id: c.id, value: c.uid, score: (C[c.id].p || 0) + 10
    })));
  };

  AV.l84HeroicFeastTrig = function (o, ctx) {
    const g = this, pl = ctx.pl, rem = o.n || 0;
    const legal = g.legal(pl, { tg: 'own' }, 0, []);
    if (rem <= 0 || !legal.length) return;
    g.ask(pl, 'Heroic Feast', 'Elige hasta ' + rem + ' criatura(s) propia(s) distinta(s).', {
      kind: 'l84_heroic_pick', rem, picked: []
    }, g.targetChoices(pl, legal, true).concat([{ label: 'Terminar', value: null, score: 0 }]));
  };

  AV.l84ShriekmawEtb = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'c' }, 0, []).filter(u => {
      const cr = g.find(u);
      return cr && !g.permanentType(cr, 'artifact') && !((C[cr.id].el || '').includes('N'));
    });
    if (!legal.length) return;
    g.ask(pl, 'Shriekmaw', 'Elige una criatura objetivo que no sea artefacto ni negra.', {
      kind: 'l84_shriekmaw_tg'
    }, g.targetChoices(pl, legal, false));
  };

  AV.l84LeafkinResolve = function (o, ctx) {
    const g = this, pl = ctx.pl, src = ctx.src && (g.current(ctx.src) || ctx.src);
    const dmg = src ? (g.current(src) ? Math.max(0, g.stats(src).p) : (src.l84LastP || 0)) : 0;
    if (dmg > 0) g.damageToPlayer(o.tPl, dmg, pl, src);
  };

  AV.l84RisenReefTrig = function (o, ctx) {
    const g = this, pl = ctx.pl, p = g.P(pl);
    if (!p.lib.length) return;
    const top = p.lib[0];
    if (C[top.id] && C[top.id].type === 'land') {
      g.ask(pl, 'Risen Reef', 'Mira ' + C[top.id].name + ': ¿ponerla girada en el campo o en tu mano?', {
        kind: 'l84_risen_reef', uid: top.uid
      }, [
        { label: 'Poner girada en el campo', id: top.id, value: 'field', score: 12 },
        { label: 'Poner en la mano', id: top.id, value: 'hand', score: 4 }
      ]);
      return;
    }
    p.lib.shift();
    p.hand.push(top);
    g.log('Risen Reef pone ' + C[top.id].name + ' en tu mano.');
  };

  AV.l84SpitebellowsLtb = function (o, ctx) {
    const g = this, pl = ctx.pl;
    const legal = g.legal(pl, { tg: 'c' }, 0, []);
    if (!legal.length) return;
    g.ask(pl, 'Spitebellows', 'Elige una criatura objetivo para hacerle 6 puntos de daño.', {
      kind: 'l84_spitebellows_tg', srcRef: ctx.src
    }, g.targetChoices(pl, legal, false));
  };

  AV.l84EarthCult = function (o, ctx) {
    const g = this, pl = ctx.pl, opp = 1 - pl;
    const roll = 1 + Math.floor(g.random() * 20);
    g.log('Earth-Cult Elemental tira d20 = ' + roll + '.');
    const queue = roll <= 9
      ? [{ pl, rem: 1 }, { pl: opp, rem: 1 }]
      : roll <= 19
        ? [{ pl: opp, rem: 1 }]
        : [{ pl: opp, rem: 2 }];
    runEarthCultNext(g, queue);
  };

  function runEarthCultNext(g, queue) {
    while (queue.length) {
      const head = queue[0];
      const field = g.P(head.pl).field;
      if (!field.length || head.rem <= 0) { queue.shift(); continue; }
      if (field.length <= head.rem) {
        g.sacrifice(field.slice());
        queue.shift();
        continue;
      }
      g.ask(head.pl, 'Earth-Cult Elemental', 'Elige ' + head.rem + ' permanente(s) propio(s) para sacrificar.', {
        kind: 'l84_earth_cult', queue
      }, field.map(x => ({
        label: 'Sacrificar ' + C[x.id].name, id: x.id, value: x.uid,
        score: x.token ? 10 : (C[x.id].type === 'land' ? 2 : -1)
      })));
      return;
    }
  }

  /* ── 13. Resolución de decisiones serializables ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !String(q.action && q.action.kind || '').startsWith('l84_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action, v = ch.value, pl = q.pl, p = this.P(pl);
    this.s.pending = null;

    switch (a.kind) {
      case 'l84_sweettooth_ch3': {
        const cr = this.find(v);
        if (cr) {
          const cnt = 1 + countFoods(this, pl);
          this.addCounters(cr, cnt);
        }
        break;
      }
      case 'l84_quina_sac': {
        const frog = this.find(v);
        if (frog) {
          this.sacrifice([frog]);
          const qn = this.current(a.srcRef);
          if (qn) this.q.push({ pl, src: qn, ops: [{ k: 'ctr', n: 1, w: 'self' }], name: C[qn.id].name });
        }
        break;
      }
      case 'l84_unlucky_opt': {
        if (!v) break;
        const basics = basicLandsInLib(this, pl);
        if (basics.length) {
          const uniq = [...new Map(basics.map(c => [c.id, c])).values()];
          if (uniq.length === 1) {
            const picked = basics[0];
            p.lib = p.lib.filter(x => x.uid !== picked.uid);
            this.enter(pl, picked, { tapped: true });
            const srcPerm = this.current(a.srcRef);
            putCardInOwnerLib(this, srcPerm);
            this.shuffle(p.lib);
            break;
          }
          this.ask(pl, 'Unlucky Cabbage Merchant · tierra básica', 'Elige la carta de tierra básica para poner en el campo girada.', {
            kind: 'l84_unlucky_land', srcRef: a.srcRef
          }, uniq.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: 10 })).concat([{ label: 'No elegir ninguna', value: null, score: 0 }]));
        } else {
          const srcPerm = this.current(a.srcRef);
          putCardInOwnerLib(this, srcPerm);
          this.shuffle(p.lib);
        }
        break;
      }
      case 'l84_unlucky_land': {
        if (v != null) {
          const ix = p.lib.findIndex(x => x.uid === v);
          if (ix >= 0) {
            const [land] = p.lib.splice(ix, 1);
            this.enter(pl, land, { tapped: true });
          }
        }
        const srcPerm = this.current(a.srcRef);
        putCardInOwnerLib(this, srcPerm);
        this.shuffle(p.lib);
        break;
      }
      case 'l84_owlbear_cub': {
        const cards = (a.cards || []).slice();
        if (v != null) {
          const ix = cards.findIndex(x => x.uid === v);
          if (ix >= 0) {
            const [chosen] = cards.splice(ix, 1);
            const entered = this.enter(pl, chosen, { tapped: true });
            if (entered) {
              entered.tapped = true;
              if (this.s.phase === 'combat' && Array.isArray(this.s.attackers)) {
                this.s.attackers.push(entered.uid);
              }
            }
          }
        }
        if (cards.length) {
          this.shuffle(cards);
          p.lib.push(...cards);
        }
        break;
      }
      case 'l84_cabbage_color': {
        if (v) this.poolMana(pl, v, 1);
        break;
      }
      case 'l84_cabbage_sac': {
        const fd = this.find(v);
        if (fd) this.sacrifice([fd]);
        break;
      }
      case 'l84_michelangelo_tg': {
        const cr = this.find(v);
        if (cr) {
          this.addCounters(cr, 1);
          this.createTokens(pl, 'bt_food', 1);
        }
        break;
      }
      case 'l84_earth_king': {
        let finished = v == null;
        if (!finished) {
          const ix = p.lib.findIndex(x => x.uid === v);
          if (ix >= 0) {
            const [land] = p.lib.splice(ix, 1);
            this.enter(pl, land, { tapped: true });
          }
          const nextRem = (a.rem || 1) - 1;
          const basics = nextRem > 0 ? basicLandsInLib(this, pl) : [];
          if (nextRem > 0 && basics.length) {
            this.ask(pl, 'The Earth King', 'Busca hasta ' + nextRem + ' tierra(s) básica(s) más.', {
              kind: 'l84_earth_king', rem: nextRem
            }, [...new Map(basics.map(c => [c.id, c])).values()].map(c => ({
              label: 'Poner girada: ' + C[c.id].name, id: c.id, value: c.uid, score: 10
            })).concat([{ label: 'Dejar de buscar', value: null, score: 0 }]));
            break;
          }
          finished = true;
        }
        if (finished) this.shuffle(p.lib);
        break;
      }
      case 'l84_bind_to_life': {
        if (v != null) {
          const ix = p.grave.findIndex(x => x.uid === v);
          if (ix >= 0) {
            const [card] = p.grave.splice(ix, 1);
            this.enter(pl, card, { fromGrave: true });
          }
        }
        break;
      }
      case 'l84_heroic_pick': {
        const picked = (a.picked || []).slice();
        if (v != null && !picked.includes(v)) picked.push(v);
        const rem = v == null ? 0 : (a.rem || 1) - 1;
        const avail = rem > 0 ? this.legal(pl, { tg: 'own' }, 0, picked).filter(u => !picked.includes(u)) : [];
        if (rem > 0 && avail.length) {
          this.ask(pl, 'Heroic Feast', 'Elige hasta ' + rem + ' criatura(s) propia(s) más.', {
            kind: 'l84_heroic_pick', rem, picked
          }, this.targetChoices(pl, avail, true).concat([{ label: 'Terminar', value: null, score: 0 }]));
          break;
        }
        for (const u of picked) {
          const cr = this.find(u);
          if (cr) this.addCounters(cr, 1);
        }
        break;
      }
      case 'l84_ashnod_sac': {
        const cr = this.find(v);
        if (cr) {
          this.sacrifice([cr]);
          this.poolMana(pl, 'C', 2);
          this.log(this.who(pl) + " sacrifica " + C[cr.id].name + " con Ashnod's Altar (+{C}{C}).");
        }
        break;
      }
      case 'l84_shriekmaw_tg': {
        const cr = this.find(v);
        if (cr) {
          if (this.crime) this.crime(pl, [cr.uid]);
          if (this.destroyPermanents) this.destroyPermanents([cr]);
          else if (!this.kw(cr, 'indestructible')) this.die([cr]);
        }
        break;
      }
      case 'l84_leafkin_burn': {
        const tPl = v;
        if (tPl === 0 || tPl === 1) {
          if (this.crime) this.crime(pl, ['P' + tPl]);
          this.q.push({ pl, src: a.srcRef, ops: [{ k: 'mech', a: 'l84LeafkinResolve', tPl }], name: 'Leafkin Avenger' });
        }
        break;
      }
      case 'l84_risen_reef': {
        if (!p.lib.length) break;
        const card = p.lib.shift();
        if (v === 'field' && C[card.id] && C[card.id].type === 'land') {
          this.enter(pl, card, { tapped: true });
        } else {
          p.hand.push(card);
        }
        break;
      }
      case 'l84_spitebellows_tg': {
        const cr = this.find(v);
        if (cr) {
          if (this.crime) this.crime(pl, [cr.uid]);
          this.hurt(cr, 6, false, pl, a.srcRef);
        }
        break;
      }
      case 'l84_earth_cult': {
        const perm = this.find(v);
        if (perm) this.sacrifice([perm]);
        const queue = (a.queue || []).map(x => Object.assign({}, x));
        if (queue.length) {
          queue[0].rem = Math.max(0, (queue[0].rem || 1) - 1);
          if (queue[0].rem <= 0) queue.shift();
          runEarthCultNext(this, queue);
        }
        break;
      }
    }

    this.flush();
    if (!inner && !this.s.pending && this.continueAfterChoice) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
