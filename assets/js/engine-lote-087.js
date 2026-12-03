/* Reglas y resoluciones individuales v0.2.87 (cierre C18 Bard + 33 C19 Krenko + 5 C20 Loki). */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C, AV_OPS: AV, parseCost } = MR;
  if (!Duel || !C || !AV) return;
  const P = Duel.prototype;
  const F = d => (MR.fxData ? MR.fxData(d) : ((d && d.mech) || {}));

  const HOOKS = [
    'launch', 'playable', 'counterOptions', 'canExternal', 'castExternal',
    'enter', 'die', 'sacrifice', 'bounce', 'exilePermanent', 'exileFromPlay',
    'stats', 'kw', 'canBlock', 'manaSources',
    'abilities', 'abilityCost', 'abilityTargets', 'abilityOK', 'useAbility',
    'beginCombat', 'declareAttackers', 'finishStartTurn',
    'hurt', 'damageToPlayer', 'advanceEndStep', 'cleanup', 'chooseExtra', 'advCard'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));
  const isCrit = (g, c) => !!(c && C[c.id] && c.pl != null && g.isCreature(c));
  const hasTypeSafe = (g, c, sub) => !!(c && C[c.id] && c.pl != null && (g.hasType ? g.hasType(c, sub) : MR.hasSubtype(C[c.id], sub)));
  const isHuman = (g, c) => hasTypeSafe(g, c, 'Humano');
  const isGoblin = (g, c) => hasTypeSafe(g, c, 'Trasgo');
  const isOrc = (g, c) => hasTypeSafe(g, c, 'Orco');
  const isVillain = (g, c) => hasTypeSafe(g, c, 'Villano');
  const isLegendaryCrit = (g, c) => !!(isCrit(g, c) && C[c.id].legendary && !c.notLegendary);
  const isCardArtifact = d => !!(d && (d.type === 'artifact' || (Array.isArray(d.cardTypes) && d.cardTypes.includes('artifact'))));
  const isCardCreature = d => !!(d && (d.type === 'creature' || (Array.isArray(d.cardTypes) && d.cardTypes.includes('creature'))));
  const isCardGoblin = (g, pl, d) => !!(d && (g.cardHasType ? g.cardHasType(pl, d, 'Trasgo') : MR.hasSubtype(d, 'Trasgo')));
  const isMountain = d => !!(d && ((d.el || '').includes('F') || (Array.isArray(d.landTypes) && d.landTypes.includes('Mountain')) || /montaña|mountain/i.test(d.name || '')));

  const PENNANT_TYPES = ['Elemental', 'Elfo', 'Hada', 'Gigante', 'Trasgo', 'Kithkin', 'Tritón', 'Pueblo-árbol'];

  function countAllCounters87(c) {
    let sum = Math.max(0, c.counters || 0) + (c.m11 || 0) + (c.shield || 0) + (c.stun || 0) + (c.finality ? 1 : 0);
    if (Array.isArray(c.counterKw)) sum += c.counterKw.length;
    if (c.c35Hope) sum += c.c35Hope;
    if (c.namedCounters && typeof c.namedCounters === 'object') {
      for (const v of Object.values(c.namedCounters)) sum += Math.max(0, v || 0);
    }
    return sum;
  }

  function isModified87(g, c) {
    if (!isCrit(g, c)) return false;
    if (countAllCounters87(c) > 0) return true;
    const pl = c.pl;
    for (const p of g.s.players) {
      for (const att of p.field) {
        if (!att.attached || att.attached.uid !== c.uid) continue;
        const ad = C[att.id];
        if (!ad) continue;
        const isEquip = ad.type === 'artifact' && ((F(ad).equip) || (ad.types || []).includes('Equipo'));
        const isAura = ad.type === 'enchantment' && ((F(ad).aura) || (ad.types || []).includes('Aura'));
        if ((isEquip || isAura) && att.pl === pl) return true;
      }
    }
    return false;
  }

  function becomeMonarch87(g, pl) {
    if (pl == null) return;
    if (g.s.monarch !== pl) {
      g.s.monarch = pl;
      g.emit({ t: 'monarch', pl });
      g.log(g.who(pl) + ' se convierte en el monarca.');
    }
  }

  function hasElixir87(g, pl) {
    if (g._l87ElixirGuard) return false;
    g._l87ElixirGuard = true;
    try {
      const p = g.P(pl);
      return !!(p && p.field.some(x => F(C[x.id]).l87ElixirHaste && !isBlanked(g, x)));
    } finally {
      g._l87ElixirGuard = false;
    }
  }

  function hasCauldron87(g, pl) {
    if (g._l87CaulManaGuard) return false;
    g._l87CaulManaGuard = true;
    try {
      const p = g.P(pl);
      return !!(p && p.field.some(x => F(C[x.id]).l87Cauldron && !isBlanked(g, x)));
    } finally {
      g._l87CaulManaGuard = false;
    }
  }

  function delneyDoubleQueue87(g, pl, qStart, powerFn) {
    if (g._l87DupGuard) return;
    const added = g.q.slice(qStart);
    if (!added.length) return;
    const delneys = g.P(pl).field.filter(d => F(C[d.id]).l87Delney && !isBlanked(g, d)).length;
    if (!delneys) return;
    g._l87DupGuard = true;
    try {
      for (const item of added) {
        if (!item || item.pl !== pl || item.spell || item.fromSpell || item.activated || item.oncePerTurn || !item.src || item.src.uid == null) continue;
        let pw = null;
        if (typeof powerFn === 'function') pw = powerFn(item.src);
        if (pw == null) {
          const live = g.find(item.src.uid);
          if (live && live.pl === pl && g.isCreature(live)) pw = g.stats(live).p;
        }
        if (pw == null || pw > 2) continue;
        for (let k = 0; k < delneys; k++) {
          const dup = Object.assign({}, item);
          if (Array.isArray(item.ops)) dup.ops = item.ops.slice();
          if (Array.isArray(item.targets)) dup.targets = item.targets.slice();
          g.q.push(dup);
        }
      }
    } finally {
      g._l87DupGuard = false;
    }
  }

  /* ── 1. Combate: Sting first strike vs Trasgo/Orco, Goblin King mountainwalk, Delney evasión ── */
  function inGoblinOrOrcCombat87(g, c) {
    if (!isCrit(g, c) || !g.s.blocks) return false;
    const eqGobOrc = u => {
      const o = g.find(u);
      return o && (isGoblin(g, o) || isOrc(g, o));
    };
    const asAtk = g.s.blocks[c.uid];
    if (Array.isArray(asAtk) && asAtk.some(eqGobOrc)) return true;
    for (const [auStr, bs] of Object.entries(g.s.blocks)) {
      if (Array.isArray(bs) && bs.includes(c.uid) && eqGobOrc(+auStr)) return true;
    }
    return false;
  }

  function hasSymMountainwalk87(g, c) {
    if (!isCrit(g, c) || isBlanked(g, c) || !isGoblin(g, c)) return false;
    for (const side of [0, 1]) {
      for (const k of g.P(side).field) {
        if (k.uid !== c.uid && F(C[k.id]).l87GoblinKing && !isBlanked(g, k)) return true;
      }
    }
    return false;
  }

  P.kw = function (c, k) {
    if (k === 'first' && isCrit(this, c) && !isBlanked(this, c)) {
      const hasSting = this.P(c.pl).field.some(eq =>
        F(C[eq.id]).l87StingFirstStrike && !isBlanked(this, eq) && eq.attached && eq.attached.uid === c.uid
      );
      if (hasSting && inGoblinOrOrcCombat87(this, c)) return true;
    }
    if (k === 'mountainwalk' && hasSymMountainwalk87(this, c)) return true;
    return B.kw ? B.kw.apply(this, arguments) : false;
  };

  P.canBlock = function (b, a) {
    if (B.canBlock && !B.canBlock.apply(this, arguments)) return false;
    if (!a || !b || !this.isCreature(a) || !this.isCreature(b)) return true;
    if (this.P(a.pl).field.some(d => F(C[d.id]).l87Delney && !isBlanked(this, d))) {
      if (this.stats(a).p <= 2 && this.stats(b).p >= 3) return false;
    }
    if (hasSymMountainwalk87(this, a) || this.kw(a, 'mountainwalk')) {
      if (this.lands(b.pl).some(l => isMountain(C[l.id]))) return false;
    }
    return true;
  };

  /* ── 2. Estadísticas: Goblin King (+1/+1 todos otros Trasgos), Katara base P/T X/X, Garrison blanked ── */
  P.stats = function (c) {
    const s = B.stats ? B.stats.apply(this, arguments) : { p: 0, t: 0 };
    if (!c || !C[c.id] || c.pl == null || !this.isCreature(c)) return s;
    const d = C[c.id];
    if (c.l87BasePT && c.l87BasePT.turn === this.s.turn) {
      s.p += c.l87BasePT.p - (d.p || 0);
      s.t += c.l87BasePT.t - (d.t || 0);
    }
    if (F(d).minasGarrison35 && isBlanked(this, c)) {
      s.p = Math.max(0, s.p - this.P(c.pl).hand.length + (d.p || 0));
    }
    if (isGoblin(this, c)) {
      let kingBonus = 0;
      for (const side of [0, 1]) {
        for (const k of this.P(side).field) {
          if (k.uid !== c.uid && F(C[k.id]).l87GoblinKing && !isBlanked(this, k)) kingBonus++;
        }
      }
      if (kingBonus > 0) { s.p += kingBonus; s.t += kingBonus; }
    }
    return s;
  };

  /* ── 3. Maná: White Lotus Tile (creatureTypes + blanked), Howlsquad Max Speed, Elixir haste maná ── */
  P.manaSources = function (pl, costObj) {
    const p = this.P(pl);
    const savedSick = [];
    if (hasElixir87(this, pl) && p) {
      for (const cr of p.field) {
        if (cr.sick && this.isCreature(cr)) {
          savedSick.push(cr);
          cr.sick = false;
        }
      }
    }
    let list;
    try {
      list = (B.manaSources ? B.manaSources.apply(this, arguments) : []).slice();
    } finally {
      for (const cr of savedSick) cr.sick = true;
    }

    for (const wlt of p.field) {
      if (!F(C[wlt.id]).l87WhiteLotusTile || isBlanked(this, wlt) || wlt.tapped) continue;
      const counts = {};
      for (const cr of this.creatures(pl)) {
        const subs = this.creatureTypes ? this.creatureTypes(cr) : (C[cr.id].types || []);
        for (const sb of subs) counts[sb] = (counts[sb] || 0) + 1;
      }
      const mx = Object.values(counts).reduce((a, b) => Math.max(a, b), 0);
      if (mx > 0) {
        const ex = list.find(x => x.uid === wlt.uid);
        if (ex) { ex.colors = 'SMNFV'; ex.n = mx; }
        else list.push({ uid: wlt.uid, card: wlt, c: wlt, colors: 'SMNFV', n: mx });
      }
    }

    const speed = p.speed || 0;
    if (speed >= 4) {
      const goblins = p.field.filter(x => isGoblin(this, x)).length;
      if (goblins > 0) {
        for (const hs of p.field) {
          if (!F(C[hs.id]).l87Howlsquad || isBlanked(this, hs) || hs.tapped) continue;
          if (hs.sick && !this.kw(hs, 'haste') && !hasElixir87(this, pl)) continue;
          const ex = list.find(x => x.uid === hs.uid);
          if (ex) { ex.colors = 'F'; ex.n = goblins; }
          else list.push({ uid: hs.uid, card: hs, c: hs, colors: 'F', n: goblins });
        }
      }
    }
    return list;
  };

  /* ── 4. External casting: Voice of Victory bloqueo, Conspicuous Snoop tope, Rundvelt exilio ── */
  function oppNoCastActive87(g, pl) {
    if (g.s.active === pl) return false;
    return g.P(g.s.active).field.some(s => (F(C[s.id]).l87VoiceVictory || (F(C[s.id]).static && F(C[s.id]).static.oppNoCastYourTurn)) && !isBlanked(g, s));
  }

  function snoopCanCastTop87(g, pl, uid) {
    const p = g.P(pl);
    if (!p || !p.lib.length || p.lib[0].uid !== uid) return false;
    if (oppNoCastActive87(g, pl)) return false;
    if (!p.field.some(s => F(C[s.id]).l87Snoop && !isBlanked(g, s))) return false;
    const card = p.lib[0], d = C[card.id];
    if (!isCardGoblin(g, pl, d) || d.type === 'land') return false;
    const canTiming = d.type === 'instant' || (d.kw || []).includes('flash') ? g.canInstant(pl) : g.canAct(pl);
    if (!canTiming) return false;
    if (g.specs(d).length && !g.optionalTargets(d) && !g.legal(pl, d, 0, []).length) return false;
    return g.payment(pl, g.spellCost(pl, d, { zone: 'library', targets: [] })) !== null;
  }

  function rundveltCanCastExile87(g, pl, uid) {
    const p = g.P(pl);
    if (!p || !p.exile || oppNoCastActive87(g, pl)) return false;
    const card = p.exile.find(x => x.uid === uid && x.l87HordemasterPl === pl && x.l87HordemasterUntil != null && g.s.turn <= x.l87HordemasterUntil);
    if (!card) return false;
    const d = C[card.id];
    if (!isCardCreature(d) || !isCardGoblin(g, pl, d)) return false;
    const canTiming = (d.kw || []).includes('flash') ? g.canInstant(pl) : g.canAct(pl);
    if (!canTiming) return false;
    if (g.specs(d).length && !g.optionalTargets(d) && !g.legal(pl, d, 0, []).length) return false;
    return g.payment(pl, g.spellCost(pl, d, { zone: 'exile', targets: [] })) !== null;
  }

  P.canExternal = function (pl, uid, zone) {
    if (oppNoCastActive87(this, pl)) return false;
    if (zone === 'library' && snoopCanCastTop87(this, pl, uid)) return true;
    if (zone === 'exile' && rundveltCanCastExile87(this, pl, uid)) return true;
    return B.canExternal ? B.canExternal.apply(this, arguments) : false;
  };

  P.castExternal = function (pl, uid, zone, target) {
    if (oppNoCastActive87(this, pl)) return false;
    if (zone === 'library' && snoopCanCastTop87(this, pl, uid)) {
      const card = this.P(pl).lib[0];
      const targets = target != null ? [target] : [];
      return this.launch(pl, { card, zone: 'library', targets });
    }
    if (zone === 'exile' && rundveltCanCastExile87(this, pl, uid)) {
      const card = this.P(pl).exile.find(x => x.uid === uid);
      const targets = target != null ? [target] : [];
      return this.launch(pl, { card, zone: 'exile', targets });
    }
    return B.castExternal ? B.castExternal.apply(this, arguments) : false;
  };

  /* ── 5. Habilidades activadas: Waterbend, Skirk, Torch Courier, Patriar, Pennant, Bombard, Krenko, Taunter, Elixir, Trashmaster, Pashalik, Hobgoblin, Goro-Goro, Cauldron, Snoop, Marvin ── */
  function ownL87Abilities87(g, c) {
    const out = [];
    if (!c || !C[c.id]) return out;
    const f = F(C[c.id]);
    if (f.l87KataraWaterbend) {
      out.push({ kind: 'l87_katara_waterbend', cost: { g: 0, c: [] }, label: 'Waterbend {X}: criaturas base X/X (tu turno)' });
    }
    if (f.l87SkirkProspector) {
      out.push({ kind: 'l87_skirk_sac', cost: { g: 0, c: [] }, label: 'Sacrificar Trasgo: agrega {F}' });
    }
    if (f.l87TorchCourier) {
      out.push({ kind: 'l87_torch_courier', cost: { g: 0, c: [] }, target: 'c', notSelf: true, label: 'Sacrificar: otra criatura objetivo gana prisa' });
    }
    if (f.l87PatriarSeal) {
      out.push({ kind: 'l87_patriar_untap', cost: { g: 1, c: [] }, tap: true, target: 'own_leg', label: '{1}, {T}: enderezar criatura legendaria tuya' });
    }
    if (f.l87DawnPennant) {
      out.push({ kind: 'l87_pennant_sac', cost: { g: 2, c: [] }, tap: true, label: '{2}, {T}, sacrificar: devolver carta elegida del cementerio' });
    }
    if (f.l87GoblinBombardment) {
      out.push({ kind: 'l87_bombard_sac', cost: { g: 0, c: [] }, target: 'any', label: 'Sacrificar criatura: 1 daño a cualquier objetivo' });
    }
    if (f.l87Krenko) {
      out.push({ kind: 'l87_krenko_tap', cost: { g: 0, c: [] }, tap: true, label: '{T}: crea X Trasgos 1/1' });
    }
    if (f.l87BrashTaunter) {
      out.push({ kind: 'l87_brash_fight', cost: { g: 2, c: ['F'] }, tap: true, target: 'c', notSelf: true, label: '{2}{F}, {T}: luchar contra otra criatura' });
    }
    if (f.l87ElixirUntap) {
      out.push({ kind: 'l87_elixir_untap', cost: { g: 1, c: [] }, tap: true, target: 'c', label: '{1}, {T}: enderezar criatura objetivo' });
    }
    if (f.l87Trashmaster) {
      out.push({ kind: 'l87_trashmaster', cost: { g: 0, c: [] }, target: 'artifact', label: 'Sacrificar Trasgo: destruir artefacto objetivo' });
    }
    if (f.l87Pashalik) {
      out.push({ kind: 'l87_pashalik_act', cost: { g: 3, c: ['F'] }, label: '{3}{F}, sacrificar Trasgo: crea dos Trasgos 1/1' });
    }
    if (f.l87HobgoblinBanditLord) {
      out.push({ kind: 'l87_hobgoblin_burn', cost: { g: 0, c: ['F'] }, tap: true, target: 'any', label: '{F}, {T}: daño igual a Trasgos entrados este turno' });
    }
    if (f.l87GoroGoro) {
      out.push({ kind: 'l87_gorogoro_haste', cost: { g: 0, c: ['F'] }, label: '{F}: tus criaturas ganan prisa' });
      out.push({ kind: 'l87_gorogoro_dragon', cost: { g: 3, c: ['F', 'F'] }, label: '{3}{F}{F}: Espíritu dragón 5/5 vuela' });
    }
    if (f.l87Cauldron) {
      out.push({ kind: 'l87_cauldron_tap', cost: { g: 0, c: [] }, tap: true, label: '{T}: exiliar carta de un cementerio' });
    }
    return out;
  }

  function directAbilitiesOfCard87(g, synthCard) {
    const out = [];
    const base = B.abilities ? B.abilities.call(g, synthCard) : [];
    for (const a of base) out.push(Object.assign({}, a));
    for (const a of ownL87Abilities87(g, synthCard)) out.push(a);
    return out;
  }

  P.abilities = function (c) {
    const list = (B.abilities ? B.abilities.apply(this, arguments) : []).slice();
    if (!c || !C[c.id]) return list;
    const f = F(C[c.id]);
    for (const a of ownL87Abilities87(this, c)) list.push(a);

    /* Conspicuous Snoop: habilidades activadas de la carta Trasgo en la cima */
    if (f.l87Snoop && c.pl != null && !isBlanked(this, c) && !this._l87SnoopGuard) {
      this._l87SnoopGuard = true;
      try {
        const p = this.P(c.pl);
        const top = p && p.lib && p.lib[0];
        if (top && C[top.id] && isCardGoblin(this, c.pl, C[top.id])) {
          const synth = { uid: c.uid, instance: c.instance, id: top.id, pl: c.pl, tapped: c.tapped, sick: c.sick, counters: c.counters };
          for (const ab of directAbilitiesOfCard87(this, synth)) {
            list.push(Object.assign({}, ab, { label: (ab.label || C[top.id].name) + ' (Snoop)' }));
          }
        }
      } finally {
        this._l87SnoopGuard = false;
      }
    }

    /* Marvin, Murderous Mimic: habilidades activadas de otras criaturas tuyas sin el mismo nombre */
    if (f.l87Marvin && c.pl != null && !isBlanked(this, c) && !this._l87MarvinGuard) {
      this._l87MarvinGuard = true;
      try {
        for (const ally of this.creatures(c.pl)) {
          if (ally.uid === c.uid || C[ally.id].name === C[c.id].name) continue;
          const synth = { uid: c.uid, instance: c.instance, id: ally.id, pl: c.pl, tapped: c.tapped, sick: c.sick, counters: c.counters };
          for (const ab of directAbilitiesOfCard87(this, synth)) {
            list.push(Object.assign({}, ab, { label: (ab.label || C[ally.id].name) + ' (Marvin)' }));
          }
        }
      } finally {
        this._l87MarvinGuard = false;
      }
    }

    /* Agatha's Soul Cauldron: criaturas tuyas con +1/+1 tienen habilidades activadas de cartas de criatura exiliadas */
    if (c.pl != null && this.isCreature(c) && (c.counters || 0) > 0 && !this._l87CaulGuard) {
      this._l87CaulGuard = true;
      try {
        for (const caul of this.P(c.pl).field) {
          if (!F(C[caul.id]).l87Cauldron || isBlanked(this, caul)) continue;
          for (const exId of (caul.c35Exiled || [])) {
            const ed = C[exId];
            if (!ed || !isCardCreature(ed)) continue;
            const synth = { uid: c.uid, instance: c.instance, id: exId, pl: c.pl, tapped: c.tapped, sick: c.sick, counters: c.counters };
            for (const ab of directAbilitiesOfCard87(this, synth)) {
              list.push(Object.assign({}, ab, { label: (ab.label || ed.name) + ' (Caldero)' }));
            }
          }
        }
      } finally {
        this._l87CaulGuard = false;
      }
    }

    return list;
  };

  P.abilityCost = function (c, a) {
    const cost = B.abilityCost ? B.abilityCost.apply(this, arguments) : { g: 0, c: [] };
    if (c && c.pl != null && this.isCreature(c) && Array.isArray(cost.c) && cost.c.length && hasCauldron87(this, c.pl)) {
      return Object.assign({}, cost, { g: (cost.g || 0) + cost.c.length, c: [] });
    }
    return cost;
  };

  P.abilityTargets = function (c, a) {
    if (!c || !a) return B.abilityTargets ? B.abilityTargets.apply(this, arguments) : [];
    const pl = c.pl;
    if (a.target === 'own_leg') {
      return this.creatures(pl).filter(x => C[x.id].legendary && !x.notLegendary).map(x => x.uid);
    }
    if (a.kind && String(a.kind).startsWith('l87_') && a.target) {
      const list = this.legal(pl, { tg: a.target }, 0, []);
      return a.notSelf ? list.filter(u => u !== c.uid) : list;
    }
    return B.abilityTargets ? B.abilityTargets.apply(this, arguments) : [];
  };

  function waterbendHelpers87(g, pl) {
    return g.P(pl).field.filter(x => !x.tapped && (g.isCreature(x) || g.permanentType(x, 'artifact')));
  }

  function maxWaterbendX87(g, pl) {
    const helpers = waterbendHelpers87(g, pl);
    const nonHelperMana = (g.manaSources(pl, { g: 1, c: [] }) || []).filter(m => !m.card || (!g.isCreature(m.card) && !g.permanentType(m.card, 'artifact')));
    let maxMana = nonHelperMana.reduce((sum, m) => sum + (m.n || 1), 0);
    const pool = g.P(pl).manaPool || {};
    for (const v of Object.values(pool)) maxMana += (v || 0);
    const cap = helpers.length + maxMana + 10;
    let best = 0;
    for (let x = 1; x <= Math.min(cap, 30); x++) {
      let ok = false;
      for (let t = Math.min(x, helpers.length); t >= 0; t--) {
        const rem = x - t;
        const tappedFlags = [];
        const chosen = helpers.slice(0, t);
        for (const h of chosen) { tappedFlags.push(h.tapped); h.tapped = true; }
        const canPay = rem === 0 || g.payment(pl, { g: rem, c: [] }) !== null;
        chosen.forEach((h, i) => { h.tapped = tappedFlags[i]; });
        if (canPay) { ok = true; break; }
      }
      if (ok) best = x;
      else break;
    }
    return best;
  }

  function executeWaterbend87(g, pl, x) {
    const helpers = waterbendHelpers87(g, pl);
    // Prefer tapping sick creatures or non-mana helpers first so mana lands stay available
    const orderedHelpers = helpers.slice().sort((a, b) => {
      const aMana = !!(F(C[a.id]).mana || F(C[a.id]).deviceMana || F(C[a.id]).l87WhiteLotusTile || C[a.id].mana);
      const bMana = !!(F(C[b.id]).mana || F(C[b.id]).deviceMana || F(C[b.id]).l87WhiteLotusTile || C[b.id].mana);
      return Number(aMana) - Number(bMana) || Number(!!b.sick) - Number(!!a.sick);
    });
    let chosenTap = 0;
    let found = false;
    for (let t = Math.min(x, orderedHelpers.length); t >= 0; t--) {
      const chosen = orderedHelpers.slice(0, t);
      const prev = chosen.map(h => h.tapped);
      chosen.forEach(h => { h.tapped = true; });
      const rem = x - t;
      const can = rem === 0 || g.payment(pl, { g: rem, c: [] }) !== null;
      chosen.forEach((h, i) => { h.tapped = prev[i]; });
      if (can) { chosenTap = t; found = true; break; }
    }
    if (!found) return false;
    for (const h of orderedHelpers.slice(0, chosenTap)) {
      h.tapped = true;
      g.emit({ t: 'tap', uid: h.uid });
    }
    const rem = x - chosenTap;
    if (rem > 0 && !g.pay(pl, { g: rem, c: [] })) return false;
    for (const cr of g.creatures(pl)) {
      cr.l87BasePT = { p: x, t: x, turn: g.s.turn };
    }
    g.log(`Katara (Waterbend {${x}}): tus criaturas tienen fuerza/resistencia base ${x}/${x} hasta el final del turno.`);
    return true;
  }

  P.abilityOK = function (c, a, k) {
    if (c && a && String(a.kind || '').startsWith('l87_')) {
      const pl = c.pl;
      if (isBlanked(this, c)) return false;
      const elixir = hasElixir87(this, pl);
      if (a.tap && (c.tapped || (this.isCreature(c) && c.sick && !this.kw(c, 'haste') && !elixir))) return false;
      if (!this.canInstant(pl)) return false;
      const cost = this.abilityCost(c, a);
      switch (a.kind) {
        case 'l87_katara_waterbend':
          return this.s.active === pl && maxWaterbendX87(this, pl) >= 1;
        case 'l87_skirk_sac':
          return this.creatures(pl).some(x => isGoblin(this, x));
        case 'l87_torch_courier':
          return this.abilityTargets(c, a).length > 0;
        case 'l87_patriar_untap':
          return this.abilityTargets(c, a).length > 0 && this.payment(pl, cost) !== null;
        case 'l87_pennant_sac': {
          const p = this.P(pl);
          const chosen = c.l87PennantType || 'Trasgo';
          return p.grave.some(g => C[g.id] && MR.hasSubtype(C[g.id], chosen)) && this.payment(pl, cost) !== null;
        }
        case 'l87_bombard_sac':
          return this.creatures(pl).length > 0 && this.abilityTargets(c, a).length > 0;
        case 'l87_krenko_tap':
          return true;
        case 'l87_brash_fight':
          return this.abilityTargets(c, a).length > 0 && this.payment(pl, cost) !== null;
        case 'l87_elixir_untap':
          return this.abilityTargets(c, a).length > 0 && this.payment(pl, cost) !== null;
        case 'l87_trashmaster':
          return this.creatures(pl).some(x => isGoblin(this, x)) && this.abilityTargets(c, a).length > 0;
        case 'l87_pashalik_act':
          return this.creatures(pl).some(x => isGoblin(this, x)) && this.payment(pl, cost) !== null;
        case 'l87_hobgoblin_burn':
          return this.abilityTargets(c, a).length > 0 && this.payment(pl, cost) !== null;
        case 'l87_gorogoro_haste':
          return this.payment(pl, cost) !== null;
        case 'l87_gorogoro_dragon':
          return (this.s.attackers || []).some(u => {
            const atk = this.find(u);
            return atk && atk.pl === pl && isModified87(this, atk);
          }) && this.payment(pl, cost) !== null;
        case 'l87_cauldron_tap':
          return this.s.players.some(p => p.grave.length > 0);
      }
    }

    if (c && hasElixir87(this, c.pl) && c.sick && this.isCreature(c) && !this._l87ElixirCheck) {
      this._l87ElixirCheck = true;
      c.sick = false;
      try {
        return B.abilityOK ? B.abilityOK.apply(this, arguments) : false;
      } finally {
        c.sick = true;
        this._l87ElixirCheck = false;
      }
    }
    return B.abilityOK ? B.abilityOK.apply(this, arguments) : false;
  };

  function resolvePennantReturn87(g, pl, cardUid) {
    const p = g.P(pl);
    const ix = p.grave.findIndex(x => x.uid === cardUid);
    if (ix >= 0) {
      const card = p.grave.splice(ix, 1)[0];
      p.hand.push(card);
      g.emit({ t: 'draw', pl, uid: card.uid, id: card.id, from: 'grave' });
    }
  }

  P.useAbility = function (pl, ref, k, target) {
    const c = typeof ref === 'number' ? this.find(ref) : this.current(ref);
    const list = c ? this.abilities(c) : [];
    const a = list[k];
    if (!c || !a) return B.useAbility ? B.useAbility.apply(this, arguments) : false;

    if (String(a.kind || '').startsWith('l87_')) {
      if (!this.abilityOK(c, a, k)) return false;
      const p = this.P(pl);
      if (a.target && target == null) {
        const tgList = this.abilityTargets(c, a);
        if (tgList.length) {
          this.ask(pl, C[c.id].name + ' · objetivo', 'Elige el objetivo de la habilidad.', {
            kind: 'l87_act_target', source: { uid: c.uid, instance: c.instance }, k
          }, this.targetChoices(pl, tgList, a.target === 'own' || a.target === 'own_leg'));
          return true;
        }
      }
      const cost = this.abilityCost(c, a);

      switch (a.kind) {
        case 'l87_katara_waterbend': {
          const maxX = maxWaterbendX87(this, pl);
          if (maxX < 1) return false;
          if (pl !== 0 || p.ai) {
            executeWaterbend87(this, pl, maxX);
            this.flush();
            return true;
          }
          const choices = [];
          for (let x = Math.min(maxX, 20); x >= 1; x--) {
            choices.push({ label: `Waterbend {${x}} (base ${x}/${x})`, value: x, score: x });
          }
          this.ask(pl, 'Katara · Waterbend {X}', 'Elige el valor de X (puedes girar criaturas y artefactos para ayudar a pagarlo).', { kind: 'l87_katara_x' }, choices);
          return true;
        }
        case 'l87_skirk_sac': {
          const gobs = this.creatures(pl).filter(x => isGoblin(this, x));
          if (!gobs.length) return false;
          if (gobs.length === 1 || pl !== 0 || p.ai) {
            const pick = gobs[0];
            (this.sacrifice ? this.sacrifice([pick]) : this.die([pick]));
            this.poolMana(pl, 'F', 1);
            this.flush();
            return true;
          }
          this.ask(pl, 'Skirk Prospector', 'Elige un Trasgo que sacrificar para agregar {F}.', { kind: 'l87_skirk_pick' },
            gobs.map(g => ({ label: `Sacrificar ${C[g.id].name}`, id: g.id, value: g.uid, score: g.token ? 10 : 1 }))
          );
          return true;
        }
        case 'l87_torch_courier': {
          const t = target != null ? this.find(target) : null;
          if (!t || t.uid === c.uid) return false;
          (this.sacrifice ? this.sacrifice([c]) : this.die([c]));
          if (!t.tkw.includes('haste')) t.tkw.push('haste');
          this.flush();
          return true;
        }
        case 'l87_patriar_untap': {
          const t = target != null ? this.find(target) : null;
          if (!t || !this.pay(pl, cost)) return false;
          c.tapped = true; this.emit({ t: 'tap', uid: c.uid });
          if (t.tapped) { t.tapped = false; this.emit({ t: 'untap', uid: t.uid }); }
          this.flush();
          return true;
        }
        case 'l87_pennant_sac': {
          const chosen = c.l87PennantType || 'Trasgo';
          const matches = p.grave.filter(x => C[x.id] && MR.hasSubtype(C[x.id], chosen));
          if (!matches.length || !this.pay(pl, cost)) return false;
          c.tapped = true; this.emit({ t: 'tap', uid: c.uid });
          (this.sacrifice ? this.sacrifice([c]) : this.die([c]));
          if (matches.length === 1 || pl !== 0 || p.ai) {
            resolvePennantReturn87(this, pl, matches[0].uid);
            this.flush();
            return true;
          }
          this.ask(pl, 'Dawn-Blessed Pennant', `Elige una carta ${chosen} de tu cementerio para devolver a tu mano.`, { kind: 'l87_pennant_grave' },
            matches.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 5 }))
          );
          return true;
        }
        case 'l87_bombard_sac': {
          const own = this.creatures(pl);
          if (!own.length) return false;
          const fireBombard = victim => {
            const srcRef = { uid: c.uid, instance: c.instance, id: c.id, pl };
            (this.sacrifice ? this.sacrifice([victim]) : this.die([victim]));
            if (target === 'P0' || target === 'P1' || target === 'p0' || target === 'p1') {
              const tpl = Number(String(target).slice(1));
              this.damageToPlayer(tpl, 1, pl, srcRef);
            } else {
              const tc = this.find(target);
              if (tc) this.hurt(tc, 1, false, pl, srcRef);
            }
          };
          if (own.length === 1 || pl !== 0 || p.ai) {
            const victim = own.slice().sort((x, y) => this.stats(x).p - this.stats(y).p)[0];
            fireBombard(victim);
            this.flush();
            return true;
          }
          this.ask(pl, 'Goblin Bombardment', 'Elige la criatura que sacrificarás para hacer 1 punto de daño.', {
            kind: 'l87_bombard_pick', src: { uid: c.uid, instance: c.instance, id: c.id, pl }, target
          }, own.map(x => ({ label: `Sacrificar ${C[x.id].name}`, id: x.id, value: x.uid, score: x.token ? 10 : 1 })));
          return true;
        }
        case 'l87_krenko_tap': {
          c.tapped = true; this.emit({ t: 'tap', uid: c.uid });
          const n = p.field.filter(x => isGoblin(this, x)).length;
          if (n > 0) this.createTokens(pl, 'ct_goblin', n);
          this.flush();
          return true;
        }
        case 'l87_brash_fight': {
          const t = target != null ? this.find(target) : null;
          if (!t || t.uid === c.uid || !this.pay(pl, cost)) return false;
          c.tapped = true; this.emit({ t: 'tap', uid: c.uid });
          const sp = Math.max(0, this.stats(c).p), tp = Math.max(0, this.stats(t).p);
          if (sp > 0) {
            const dealtA = this.hurt(t, sp, this.kw(c, 'deathtouch'), pl, c) || 0;
            if (dealtA > 0 && this.kw(c, 'lifelink')) this.gain(pl, dealtA);
          }
          if (tp > 0) {
            const dealtB = this.hurt(c, tp, this.kw(t, 'deathtouch'), t.pl, t) || 0;
            if (dealtB > 0 && this.kw(t, 'lifelink')) this.gain(t.pl, dealtB);
          }
          this.flush();
          return true;
        }
        case 'l87_elixir_untap': {
          const t = target != null ? this.find(target) : null;
          if (!t || !this.pay(pl, cost)) return false;
          c.tapped = true; this.emit({ t: 'tap', uid: c.uid });
          if (t.tapped) { t.tapped = false; this.emit({ t: 'untap', uid: t.uid }); }
          this.flush();
          return true;
        }
        case 'l87_trashmaster': {
          const art = target != null ? this.find(target) : null;
          const gobs = this.creatures(pl).filter(x => isGoblin(this, x));
          if (!art || !gobs.length) return false;
          if (gobs.length === 1 || pl !== 0 || p.ai) {
            (this.sacrifice ? this.sacrifice([gobs[0]]) : this.die([gobs[0]]));
            if (!this.kw(art, 'indestructible')) this.die([art]);
            this.flush();
            return true;
          }
          this.ask(pl, 'Goblin Trashmaster', 'Elige un Trasgo que sacrificar para destruir el artefacto objetivo.', {
            kind: 'l87_trash_pick', target
          }, gobs.map(x => ({ label: `Sacrificar ${C[x.id].name}`, id: x.id, value: x.uid, score: x.token ? 10 : 1 })));
          return true;
        }
        case 'l87_pashalik_act': {
          const gobs = this.creatures(pl).filter(x => isGoblin(this, x));
          if (!gobs.length) return false;
          if (gobs.length === 1 || pl !== 0 || p.ai) {
            if (!this.pay(pl, cost)) return false;
            (this.sacrifice ? this.sacrifice([gobs[0]]) : this.die([gobs[0]]));
            this.createTokens(pl, 'ct_goblin', 2);
            this.flush();
            return true;
          }
          this.ask(pl, 'Pashalik Mons', 'Elige un Trasgo que sacrificar como coste de la habilidad.', {
            kind: 'l87_pashalik_sac_pick', cost
          }, gobs.map(x => ({ label: `Sacrificar ${C[x.id].name}`, id: x.id, value: x.uid, score: x.token ? 10 : 1 })));
          return true;
        }
        case 'l87_hobgoblin_burn': {
          if (!this.pay(pl, cost)) return false;
          c.tapped = true; this.emit({ t: 'tap', uid: c.uid });
          const n = ((this.s.l87GoblinsEnteredTurn || {})[this.s.turn] || {})[pl] || 0;
          if (n > 0) {
            if (target === 'P0' || target === 'P1') this.damageToPlayer(Number(target.slice(1)), n, pl, c);
            else {
              const tc = this.find(target);
              if (tc) this.hurt(tc, n, false, pl, c);
            }
          }
          this.flush();
          return true;
        }
        case 'l87_gorogoro_haste': {
          if (!this.pay(pl, cost)) return false;
          for (const cr of this.creatures(pl)) if (!cr.tkw.includes('haste')) cr.tkw.push('haste');
          this.flush();
          return true;
        }
        case 'l87_gorogoro_dragon': {
          if (!this.pay(pl, cost)) return false;
          this.createTokens(pl, 'token_dragon_spirit_55_r', 1);
          this.flush();
          return true;
        }
        case 'l87_cauldron_tap': {
          const allGrave = [];
          for (const side of [pl, 1 - pl]) {
            for (const gx of this.P(side).grave) allGrave.push({ side, card: gx });
          }
          if (!allGrave.length) return false;
          c.tapped = true; this.emit({ t: 'tap', uid: c.uid });
          c.c35Exiled = c.c35Exiled || [];
          const runExile = pickEntry => {
            const gr = this.P(pickEntry.side).grave;
            const ix = gr.findIndex(x => x.uid === pickEntry.card.uid);
            if (ix < 0) return;
            const [exiled] = gr.splice(ix, 1);
            this.P(pickEntry.side).exile.push(exiled);
            this.emit({ t: 'exile', pl: pickEntry.side, uid: exiled.uid, id: exiled.id });
            if (isCardCreature(C[exiled.id])) {
              c.c35Exiled.push(exiled.id);
              const allies = this.creatures(pl);
              if (allies.length === 1 || pl !== 0 || p.ai) {
                const best = allies.slice().sort((x, y) => this.stats(y).p - this.stats(x).p)[0];
                if (best) this.addCounters(best, 1);
              } else if (allies.length > 1) {
                this.ask(pl, "Agatha's Soul Cauldron", 'Pon un contador +1/+1 sobre una criatura objetivo que controlas.', { kind: 'l87_cauldron_ctr' },
                  allies.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 5 }))
                );
              }
            }
          };
          if (pl !== 0 || p.ai) {
            const crEntry = allGrave.find(e => isCardCreature(C[e.card.id])) || allGrave[0];
            runExile(crEntry);
            this.flush();
            return true;
          }
          this.ask(pl, "Agatha's Soul Cauldron", 'Elige una carta de un cementerio para exiliar.', {
            kind: 'l87_cauldron_grave', caulRef: { uid: c.uid, instance: c.instance }
          }, allGrave.map(e => ({
            label: `${C[e.card.id].name}${e.side === pl ? '' : ' (rival)'}`,
            id: e.card.id,
            value: { side: e.side, uid: e.card.uid },
            score: isCardCreature(C[e.card.id]) ? 10 : 1
          })));
          return true;
        }
      }
    }

    if (c && hasElixir87(this, c.pl) && c.sick && this.isCreature(c) && !this._l87ElixirCheck) {
      this._l87ElixirCheck = true;
      c.sick = false;
      try {
        return B.useAbility ? B.useAbility.apply(this, arguments) : false;
      } finally {
        c.sick = true;
        this._l87ElixirCheck = false;
      }
    }
    return B.useAbility ? B.useAbility.apply(this, arguments) : false;
  };

  /* ── 6. Entradas: Goblin counter, Pennant type/trigger, Faramir MV 4+ legendary, Denizen, Octobot once, Delney ETB ── */
  P.enter = function (pl, card, opt) {
    const qStart = this.q.length;
    const isPennant = !!(card && C[card.id] && F(C[card.id]).l87DawnPennant);
    const presetPennant = opt && opt.l87PennantType;
    const c = B.enter ? B.enter.apply(this, arguments) : null;
    if (!c) return c;

    if (isGoblin(this, c)) {
      const m = this.s.l87GoblinsEnteredTurn || (this.s.l87GoblinsEnteredTurn = {});
      const t = m[this.s.turn] || (m[this.s.turn] = {});
      t[pl] = (t[pl] || 0) + 1;
    }

    if (isPennant) {
      if (presetPennant) {
        c.l87PennantType = presetPennant;
      } else if (!c.l87PennantType) {
        const counts = {};
        for (const t of PENNANT_TYPES) counts[t] = 0;
        const pool = this.P(pl).field.concat(this.P(pl).hand || [], this.P(pl).lib || []);
        for (const x of pool) {
          for (const t of PENNANT_TYPES) if (C[x.id] && MR.hasSubtype(C[x.id], t)) counts[t]++;
        }
        const best = PENNANT_TYPES.slice().sort((a, b) => counts[b] - counts[a] || (a === 'Trasgo' ? -1 : b === 'Trasgo' ? 1 : 0))[0];
        if (pl !== 0 || this.P(0).ai) {
          c.l87PennantType = best;
        } else {
          this.ask(pl, 'Dawn-Blessed Pennant · tipo', 'Elige un tipo de criatura.', {
            kind: 'l87_pennant_type', src: { uid: c.uid, instance: c.instance }
          }, PENNANT_TYPES.map(t => ({ label: `${t} (${counts[t]})`, value: t, score: counts[t] * 5 + (t === 'Trasgo' ? 2 : 0) })));
        }
      }
    }

    // Dawn-Blessed Pennant: cualquier permanente del tipo elegido que entre -> +1 vida
    for (const penn of this.P(pl).field) {
      if (!F(C[penn.id]).l87DawnPennant || isBlanked(this, penn)) continue;
      const chosen = penn.l87PennantType || 'Trasgo';
      if (hasTypeSafe(this, c, chosen)) {
        this.q.push({ pl, src: penn, ops: [{ k: 'gain', n: 1 }], name: C[penn.id].name });
      }
    }

    // Faramir, Steward of Gondor: criatura legendaria con MV >= 4 entra -> te conviertes en el monarca
    if (isLegendaryCrit(this, c) && (parseCost(C[c.id].cost || '').mv || 0) >= 4) {
      for (const far of this.P(pl).field) {
        if (!F(C[far.id]).l87FaramirSteward || isBlanked(this, far)) continue;
        this.q.push({ pl, src: far, ops: [{ k: 'mech', a: 'l87BecomeMonarch' }], name: C[far.id].name });
      }
    }

    // Foundry Street Denizen: otra criatura roja que controlas entra -> +1/+0 hasta EOT
    if (this.isCreature(c) && (C[c.id].el || '').includes('F')) {
      for (const fd of this.P(pl).field) {
        if (fd.uid !== c.uid && F(C[fd.id]).l87FoundryDenizen && !isBlanked(this, fd)) {
          this.q.push({ pl, src: fd, ops: [{ k: 'pump', w: 'self', p: 1, t: 0 }], name: C[fd.id].name });
        }
      }
    }

    // Flying Octobot: otro Villano que controlas entra -> +1/+1 una vez por turno
    if (isVillain(this, c)) {
      for (const oct of this.P(pl).field) {
        if (oct.uid !== c.uid && F(C[oct.id]).l87Octobot && !isBlanked(this, oct) && oct.l87OctoTurn !== this.s.turn) {
          oct.l87OctoTurn = this.s.turn;
          this.q.push({ pl, src: oct, oncePerTurn: true, ops: [{ k: 'ctr', n: 1, w: 'self' }], name: C[oct.id].name });
        }
      }
    }

    delneyDoubleQueue87(this, pl, qStart);
    return c;
  };

  /* ── 7. Salidas del campo y muertes: Suki, Pashalik Mons, Rundvelt Hordemaster, Delney ── */
  function fireSukiLTB87(g, leftInfos) {
    for (const info of leftInfos) {
      if (g.s.active !== info.pl) continue;
      for (const suki of g.P(info.pl).field) {
        if (suki.uid === info.uid || !F(C[suki.id]).l87SukiLeave || isBlanked(g, suki)) continue;
        if (suki.l87SukiTurn === g.s.turn) continue;
        suki.l87SukiTurn = g.s.turn;
        g.q.push({ pl: info.pl, src: suki, oncePerTurn: true, ops: [{ k: 'token', id: 'b3t_ally', n: 1 }], name: C[suki.id].name });
      }
    }
  }

  function snapFieldList87(g, list) {
    return (list || []).map(c => g.current(c)).filter(Boolean).map(c => ({
      uid: c.uid,
      instance: c.instance,
      id: c.id,
      pl: c.pl,
      p: g.isCreature(c) ? g.stats(c).p : null,
      goblin: isGoblin(g, c),
      blanked: isBlanked(g, c),
      pashalik: !!(F(C[c.id]).l87Pashalik && !isBlanked(g, c)),
      rundvelt: !!(F(C[c.id]).l87Rundvelt && !isBlanked(g, c))
    }));
  }

  P.die = function (list) {
    const qStart = this.q.length;
    const infos = snapFieldList87(this, list);
    const pMap = new Map(infos.map(x => [x.uid, x.p]));
    const r = B.die ? B.die.apply(this, arguments) : undefined;
    if (infos.length) {
      fireSukiLTB87(this, infos);
      for (const d of infos) {
        if (!d.goblin) continue;
        const pl = d.pl;
        const pList = this.P(pl).field.filter(x => F(C[x.id]).l87Pashalik && !isBlanked(this, x));
        if (d.pashalik) pList.push({ uid: d.uid, instance: d.instance, id: d.id, pl });
        for (const pa of pList) {
          this.q.push({ pl, src: { uid: pa.uid, instance: pa.instance, id: pa.id, pl }, ops: [{ k: 'mech', a: 'l87PashalikDmg' }], name: C[pa.id].name });
        }
        const rList = this.P(pl).field.filter(x => F(C[x.id]).l87Rundvelt && !isBlanked(this, x));
        if (d.rundvelt) rList.push({ uid: d.uid, instance: d.instance, id: d.id, pl });
        for (const rv of rList) {
          this.q.push({ pl, src: { uid: rv.uid, instance: rv.instance, id: rv.id, pl }, ops: [{ k: 'mech', a: 'l87RundveltExile' }], name: C[rv.id].name });
        }
      }
      for (const side of [0, 1]) delneyDoubleQueue87(this, side, qStart, src => pMap.get(src.uid));
    }
    return r;
  };

  for (const ltbHook of ['sacrifice', 'bounce', 'exilePermanent', 'exileFromPlay']) {
    P[ltbHook] = function (list) {
      const argList = Array.isArray(list) ? list : (list ? [list] : []);
      const qStart = this.q.length;
      const infos = snapFieldList87(this, argList);
      const pMap = new Map(infos.map(x => [x.uid, x.p]));
      const r = B[ltbHook] ? B[ltbHook].apply(this, arguments) : undefined;
      if (infos.length && ltbHook !== 'sacrifice') {
        fireSukiLTB87(this, infos);
        for (const side of [0, 1]) delneyDoubleQueue87(this, side, qStart, src => pMap.get(src.uid));
      }
      return r;
    };
  }

  /* ── 8. Combate: Legion Warboss / Howlsquad en beginCombat, Mentor / Shared Animosity en declareAttackers ── */
  P.beginCombat = function (pl) {
    const qStart = this.q.length;
    const r = B.beginCombat ? B.beginCombat.apply(this, arguments) : false;
    if (!r) return r;
    for (const cr of this.P(pl).field) {
      const f = F(C[cr.id]);
      if (isBlanked(this, cr)) continue;
      if (f.l87LegionWarboss) {
        this.q.push({ pl, src: cr, ops: [{ k: 'mech', a: 'l87CombatGoblin', haste: true }], name: C[cr.id].name });
      }
      if (f.l87Howlsquad) {
        this.q.push({ pl, src: cr, ops: [{ k: 'mech', a: 'l87CombatGoblin', haste: false }], name: C[cr.id].name });
      }
    }
    delneyDoubleQueue87(this, pl, qStart);
    if (this.q.length && !this.s.pending) this.flush();
    return r;
  };

  P.declareAttackers = function (pl, uids) {
    const reqUids = (uids || []).slice();
    for (const c of this.creatures(pl)) {
      if (c.l87MustAttackTurn === this.s.turn && !reqUids.includes(c.uid) && !c.tapped && !this.kw(c, 'defender') && (!c.sick || this.kw(c, 'haste'))) {
        reqUids.push(c.uid);
      }
    }
    const qStart = this.q.length;
    const r = B.declareAttackers ? B.declareAttackers.call(this, pl, reqUids) : false;
    const atks = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
    if (atks.length > 0) {
      for (const wb of atks) {
        if (F(C[wb.id]).l87LegionWarboss && !isBlanked(this, wb)) {
          this.q.push({ pl, src: wb, ops: [{ k: 'mech', a: 'l87Mentor', atkUids: atks.map(a => a.uid) }], name: C[wb.id].name });
        }
      }
      const saList = this.P(pl).field.filter(x => F(C[x.id]).l87SharedAnimosity && !isBlanked(this, x));
      if (saList.length && atks.length >= 2) {
        for (const a of atks) {
          const subs = this.creatureTypes ? this.creatureTypes(a) : (C[a.id].types || []);
          const shared = atks.filter(o => o.uid !== a.uid && subs.some(sb => hasTypeSafe(this, o, sb))).length;
          if (shared > 0) this.op({ k:'pump', w:'t', p: shared * saList.length, t: 0 }, { pl, src: a, targets: [a.uid] });
        }
      }
    }
    delneyDoubleQueue87(this, pl, qStart);
    if (r && this.q.length && !this.s.pending) this.flush();
    return r;
  };

  /* ── 9. Daño: Brash Taunter (daño real > 0 + blanked + Delney), Monarca robo por daño de combate ── */
  P.hurt = function (c, n, dt, fromPl, src) {
    const qStart = this.q.length;
    const dealt = B.hurt ? B.hurt.apply(this, arguments) : 0;
    if (c && dealt > 0 && isCrit(this, c) && F(C[c.id]).l87BrashTaunter && !isBlanked(this, c)) {
      this.q.push({ pl: c.pl, src: c, ops: [{ k: 'mech', a: 'l87BrashReflect', amt: dealt }], name: C[c.id].name });
      delneyDoubleQueue87(this, c.pl, qStart);
    }
    return dealt;
  };

  P.damageToPlayer = function (targetPl, n, fromPl, source) {
    const qStart = this.q.length;
    const dealt = B.damageToPlayer ? B.damageToPlayer.apply(this, arguments) : 0;
    if (dealt > 0 && this._b2Combat && this.s.monarch === targetPl && fromPl != null && fromPl !== targetPl && source && this.isCreature(source)) {
      becomeMonarch87(this, fromPl);
    }
    for (const side of [0, 1]) delneyDoubleQueue87(this, side, qStart);
    return dealt;
  };

  /* ── 10. Paso inicial, paso final (Monarca, Faramir, Mobilize sacrificio) y limpieza ── */
  P.finishStartTurn = function (i) {
    const qStart = this.q.length;
    const r = B.finishStartTurn ? B.finishStartTurn.apply(this, arguments) : undefined;
    delneyDoubleQueue87(this, i, qStart);
    return r;
  };

  if (Array.isArray(MR.END_STAGES)) {
    MR.END_STAGES.push({
      id: 'lote087_end',
      order: 25,
      run(i) {
        const qStart = this.q.length;
        // CR 724.2: Al comienzo del paso final del monarca, ese jugador roba una carta.
        if (this.s.monarch === i) this.draw(i, 1);
        // Faramir, Steward of Gondor: al comienzo de tu paso final, si eres el monarca, crea dos Soldados 1/1
        for (const far of this.P(i).field) {
          if (F(C[far.id]).l87FaramirSteward && !isBlanked(this, far) && this.s.monarch === i) {
            this.q.push({ pl: i, src: far, ops: [{ k: 'token', id: 'b2t_soldier', n: 2 }], name: C[far.id].name });
          }
        }
        delneyDoubleQueue87(this, i, qStart);
        // Mobilize: sacrificar al comienzo del próximo paso final
        const toSac = this.s.players.flatMap(p => p.field).filter(c => c.l87SacEndTurn != null && c.l87SacEndTurn <= this.s.turn);
        if (toSac.length) (this.sacrifice ? this.sacrifice(toSac) : this.die(toSac));
      }
    });
  }

  P.cleanup = function (i) {
    for (const p of this.s.players) {
      for (const c of p.field) {
        delete c.l87BasePT;
        delete c.l87MustAttackTurn;
      }
    }
    return B.cleanup ? B.cleanup.apply(this, arguments) : undefined;
  };

  /* ── 11. Operaciones AV_OPS del lote 087 ── */
  Object.assign(AV, {
    l87BecomeMonarch(o, ctx) {
      becomeMonarch87(this, ctx.pl);
    },

    l87BoromirHope(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const top6 = p.lib.splice(0, Math.min(6, p.lib.length));
      if (!top6.length) return;
      const isMatch = x => C[x.id] && (MR.hasSubtype(C[x.id], 'Humano') || isCardArtifact(C[x.id]));
      const matches = top6.filter(isMatch);
      if (!matches.length) {
        g.shuffle(top6);
        p.lib.push(...top6);
        return;
      }
      if (pl !== 0 || p.ai) {
        const hit = matches.slice().sort((a, b) => (parseCost(C[b.id].cost || '').mv || 0) - (parseCost(C[a.id].cost || '').mv || 0))[0];
        p.hand.push(hit);
        g.emit({ t: 'draw', pl, uid: hit.uid, id: hit.id });
        const rest = top6.filter(x => x.uid !== hit.uid);
        g.shuffle(rest);
        p.lib.push(...rest);
        return;
      }
      g.ask(pl, "Boromir, Gondor's Hope", 'Puedes elegir una carta de Humano o artefacto para ponerla en tu mano.', {
        kind: 'l87_boromir_pick', top6: top6.map(c => ({ uid: c.uid, card: c }))
      }, matches.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: 5 + (parseCost(C[c.id].cost || '').mv || 0) }))
        .concat([{ label: 'No poner ninguna en la mano', value: null, score: 0 }]));
    },

    l87MinasGarrisonAtk(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const untH = g.creatures(pl).filter(c => !c.tapped && isHuman(g, c));
      if (!untH.length) return;
      if (pl !== 0 || p.ai) {
        for (const h of untH) { h.tapped = true; g.emit({ t: 'tap', uid: h.uid }); }
        g.draw(pl, untH.length);
        return;
      }
      g.ask(pl, 'Minas Tirith Garrison', 'Puedes girar cualquier cantidad de Humanos enderezados y robar una carta por cada uno.', {
        kind: 'l87_minas_tap', count: 0
      }, untH.map(h => ({ label: `Girar ${C[h.id].name}`, id: h.id, value: h.uid, score: 5 }))
        .concat([{ label: 'Terminar y robar 0 cartas', value: '__done__', score: 0 }]));
    },

    l87Mobilize(o, ctx) {
      const g = this, pl = ctx.pl, n = o.n || 2;
      const made = g.createTokens(pl, 'token_warrior_red', n);
      for (const m of (made || [])) {
        m.tapped = true;
        m.l87SacEndTurn = g.s.turn;
        if (g.s.attackers && !g.s.attackers.includes(m.uid)) g.s.attackers.push(m.uid);
      }
    },

    l87CombatGoblin(o, ctx) {
      const g = this, pl = ctx.pl;
      const made = g.createTokens(pl, 'ct_goblin', 1);
      for (const m of (made || [])) {
        if (o.haste && !m.tkw.includes('haste')) m.tkw.push('haste');
        m.l87MustAttackTurn = g.s.turn;
      }
    },

    l87Mentor(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const wb = ctx.src && g.find(ctx.src.uid);
      if (!wb || !g.isCreature(wb)) return;
      const wp = g.stats(wb).p;
      const cands = (o.atkUids || []).map(u => g.find(u)).filter(x => x && x.pl === pl && x.uid !== wb.uid && g.stats(x).p < wp);
      if (!cands.length) return;
      if (cands.length === 1 || pl !== 0 || p.ai) {
        const best = cands.slice().sort((a, b) => g.stats(a).p - g.stats(b).p)[0];
        g.addCounters(best, 1);
        return;
      }
      g.ask(pl, 'Mentor', 'Pon un contador +1/+1 sobre una criatura atacante objetivo con menor fuerza.', {
        kind: 'l87_mentor_pick'
      }, cands.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 5 })));
    },

    l87MuxusEtb(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const top6 = p.lib.splice(0, Math.min(6, p.lib.length));
      if (!top6.length) return;
      const enterList = [], rest = [];
      for (const c of top6) {
        const d = C[c.id];
        if (d && isCardCreature(d) && isCardGoblin(g, pl, d) && (parseCost(d.cost || '').mv || 0) <= 5) enterList.push(c);
        else rest.push(c);
      }
      const entered = enterList.map(c => g.enter(pl, c, {})).filter(Boolean);
      if (entered.length && g.completeBatch) g.completeBatch(entered);
      g.shuffle(rest);
      p.lib.push(...rest);
    },

    l87BrashReflect(o, ctx) {
      const g = this, pl = ctx.pl, src = ctx.src;
      if (o.amt > 0) g.damageToPlayer(1 - pl, o.amt, pl, src);
    },

    l87PashalikDmg(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      const src = ctx.src;
      if (pl !== 0 || p.ai) {
        const foe = g.creatures(1 - pl).find(c => !g.kw(c, 'hexproof') && g.stats(c).t - (c.damage || 0) <= 1);
        if (foe) g.hurt(foe, 1, false, pl, src);
        else g.damageToPlayer(1 - pl, 1, pl, src);
        return;
      }
      const tg = g.legal(pl, { tg: 'any' }, 0, []);
      g.ask(pl, 'Pashalik Mons', 'Elige cualquier objetivo para hacer 1 punto de daño.', {
        kind: 'l87_pashalik_dmg_tg', src
      }, g.targetChoices(pl, tg, false));
    },

    l87RundveltExile(o, ctx) {
      const g = this, pl = ctx.pl, p = g.P(pl);
      if (!p.lib.length) return;
      const card = p.lib.shift();
      p.exile = p.exile || [];
      p.exile.push(card);
      g.emit({ t: 'exile', pl, uid: card.uid, id: card.id });
      const d = C[card.id];
      if (d && isCardCreature(d) && isCardGoblin(g, pl, d)) {
        card.l87HordemasterPl = pl;
        card.l87HordemasterUntil = g.s.active === pl ? g.s.turn + 2 : g.s.turn + 1;
      }
    },

    l87EnforcersPing(o, ctx) {
      const g = this, pl = ctx.pl;
      const src = (ctx.src && g.find(ctx.src.uid)) || ctx.src;
      const dealt = g.damageToPlayer(1 - pl, 1, pl, src) || 0;
      if (dealt > 0 && src && g.kw(src, 'lifelink')) g.gain(pl, dealt);
    },

    l87SlayerBots(o, ctx) {
      const g = this, pl = ctx.pl, opp = 1 - pl, p = g.P(pl);
      const foes = g.creatures(opp).filter(c => !g.kw(c, 'hexproof'));
      if (!foes.length) return;
      const applyStun = foe => {
        foe.tapped = true;
        foe.stun = (foe.stun || 0) + 1;
        g.emit({ t: 'tap', uid: foe.uid });
      };
      if (foes.length === 1 || pl !== 0 || p.ai) {
        const best = foes.filter(c => !c.tapped).sort((a, b) => g.stats(b).p - g.stats(a).p)[0] || foes[0];
        applyStun(best);
        return;
      }
      g.ask(pl, 'Alchemax Slayer-Bots', 'Elige una criatura objetivo del oponente para girarla y ponerle un contador de aturdimiento.', {
        kind: 'l87_slayer_stun'
      }, foes.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: c.tapped ? 1 : 5 + g.stats(c).p })));
    }
  });

  /* ── 12. Elecciones interactivas (JSON serializables) ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind || '').startsWith('l87_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices && q.choices[index];
    if (!Number.isInteger(index) || !ch || ch.disabled) return false;
    const a = q.action, v = ch.value, pl = q.pl, p = this.P(pl);
    this.s.pending = null;

    switch (a.kind) {
      case 'l87_boromir_pick': {
        const cards = (a.top6 || []).map(x => x.card);
        const chosen = v != null ? cards.find(c => c.uid === v) : null;
        if (chosen) {
          p.hand.push(chosen);
          this.emit({ t: 'draw', pl, uid: chosen.uid, id: chosen.id });
        }
        const rest = cards.filter(c => !chosen || c.uid !== chosen.uid);
        this.shuffle(rest);
        p.lib.push(...rest);
        break;
      }
      case 'l87_minas_tap': {
        if (v === '__done__') {
          if (a.count > 0) this.draw(pl, a.count);
          break;
        }
        const h = this.find(v);
        let nextCount = a.count || 0;
        if (h && !h.tapped) {
          h.tapped = true;
          this.emit({ t: 'tap', uid: h.uid });
          nextCount++;
        }
        const rem = this.creatures(pl).filter(c => !c.tapped && isHuman(this, c));
        if (rem.length) {
          this.ask(pl, 'Minas Tirith Garrison', `Humanos girados: ${nextCount}. Puedes girar otro o terminar.`, {
            kind: 'l87_minas_tap', count: nextCount
          }, rem.map(x => ({ label: `Girar ${C[x.id].name}`, id: x.id, value: x.uid, score: 5 }))
            .concat([{ label: `Terminar y robar ${nextCount} carta(s)`, value: '__done__', score: 1 }]));
          return true;
        }
        if (nextCount > 0) this.draw(pl, nextCount);
        break;
      }
      case 'l87_act_target': {
        this.useAbility(pl, a.source, a.k, v);
        return true;
      }
      case 'l87_katara_x': {
        executeWaterbend87(this, pl, v);
        break;
      }
      case 'l87_pennant_type': {
        const src = a.src && this.current(a.src);
        if (src) src.l87PennantType = v;
        break;
      }
      case 'l87_pennant_grave': {
        resolvePennantReturn87(this, pl, v);
        break;
      }
      case 'l87_skirk_pick': {
        const g = this.find(v);
        if (g) {
          (this.sacrifice ? this.sacrifice([g]) : this.die([g]));
          this.poolMana(pl, 'F', 1);
        }
        break;
      }
      case 'l87_bombard_pick': {
        const victim = this.find(v);
        const srcRef = a.src;
        if (victim) {
          (this.sacrifice ? this.sacrifice([victim]) : this.die([victim]));
          if (a.target === 'P0' || a.target === 'P1' || a.target === 'p0' || a.target === 'p1') {
            this.damageToPlayer(Number(String(a.target).slice(1)), 1, pl, srcRef);
          } else {
            const tc = this.find(a.target);
            if (tc) this.hurt(tc, 1, false, pl, srcRef);
          }
        }
        break;
      }
      case 'l87_trash_pick': {
        const g = this.find(v), art = this.find(a.target);
        if (g) (this.sacrifice ? this.sacrifice([g]) : this.die([g]));
        if (art && !this.kw(art, 'indestructible')) this.die([art]);
        break;
      }
      case 'l87_pashalik_sac_pick': {
        const g = this.find(v);
        if (g && this.pay(pl, a.cost)) {
          (this.sacrifice ? this.sacrifice([g]) : this.die([g]));
          this.createTokens(pl, 'ct_goblin', 2);
        }
        break;
      }
      case 'l87_mentor_pick': {
        const t = this.find(v);
        if (t) this.addCounters(t, 1);
        break;
      }
      case 'l87_pashalik_dmg_tg': {
        if (v === 'P0' || v === 'P1') this.damageToPlayer(Number(v.slice(1)), 1, pl, a.src);
        else {
          const tc = this.find(v);
          if (tc) this.hurt(tc, 1, false, pl, a.src);
        }
        break;
      }
      case 'l87_cauldron_grave': {
        const caul = a.caulRef && this.current(a.caulRef);
        const side = v && v.side, uid = v && v.uid;
        if (caul && side != null) {
          const gr = this.P(side).grave;
          const ix = gr.findIndex(x => x.uid === uid);
          if (ix >= 0) {
            const [exiled] = gr.splice(ix, 1);
            this.P(side).exile.push(exiled);
            this.emit({ t: 'exile', pl: side, uid: exiled.uid, id: exiled.id });
            if (isCardCreature(C[exiled.id])) {
              caul.c35Exiled = caul.c35Exiled || [];
              caul.c35Exiled.push(exiled.id);
              const allies = this.creatures(pl);
              if (allies.length === 1) {
                this.addCounters(allies[0], 1);
              } else if (allies.length > 1) {
                this.ask(pl, "Agatha's Soul Cauldron", 'Pon un contador +1/+1 sobre una criatura objetivo que controlas.', { kind: 'l87_cauldron_ctr' },
                  allies.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 5 }))
                );
                return true;
              }
            }
          }
        }
        break;
      }
      case 'l87_cauldron_ctr': {
        const t = this.find(v);
        if (t) this.addCounters(t, 1);
        break;
      }
      case 'l87_slayer_stun': {
        const foe = this.find(v);
        if (foe) {
          foe.tapped = true;
          foe.stun = (foe.stun || 0) + 1;
          this.emit({ t: 'tap', uid: foe.uid });
        }
        break;
      }
    }

    this.runStack();
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
