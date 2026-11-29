/* Reglas de motor para el Lote v0.2.63 (cierre C2 50/50 + primeras 4 cartas de C3) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};

  const HOOKS = [
    'cpCopyEffect', 'damageToPlayer', 'enter', 'kw',
    'resolve', 'abilityEffect', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const OLD_PLANETARIUM_TOP = AV.cpPlanetariumTop;

  function ref63(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }

  function mv63(id) {
    const d = C[id];
    if (!d || !d.cost || !MR.parseCost) return 0;
    return MR.parseCost(d.cost).mv || 0;
  }

  /* ── 1. Planetarium of Wan Shi Tong (c24_036) ──
   * Ignora carta superior si requiere objetivo obligatorio y no hay ninguno legal;
   * además dispara también al terminar vigilar clásico de B1 (b1_surveil / b1_surveil_order). */
  AV.cpPlanetariumTop = function (o, c, pl) {
    const card = (this.P(pl).lib || [])[0];
    if (!card || !C[card.id] || C[card.id].type === 'land') return;
    const d = C[card.id];
    if (this.specs(d).length && !this.optionalTargets(d) && !this.legal(pl, d, 0, []).length) {
      return;
    }
    if (OLD_PLANETARIUM_TOP) return OLD_PLANETARIUM_TOP.apply(this, arguments);
  };

  /* ── 3 y 10. Replicator (c24_038) y Saheeli, the Sun's Brilliance (c24_005) ──
   * CR 707.2 / CR 707.9a: las fichas copia heredan valores copiables de la ficha copiada
   * (incluido notLegendary y cardTypes: ['artifact']) y conservan copiable: true. */
  P.cpCopyEffect = function (pl, target, o) {
    if (!target) return [];
    const mods = target.cpCopiable24 ? clone(target.cpCopiable24) : {};
    if (target.notLegendary) mods.notLegendary = true;
    if (o.base) mods.base = clone(o.base);
    if (o.creature) mods.creature = true;
    if (o.artifact) mods.cardTypes = [...new Set((mods.cardTypes || []).concat('artifact'))];
    if (o.types) mods.types = [...new Set((mods.types || []).concat(o.types))];
    if (o.kw) mods.kw = [...new Set((mods.kw || []).concat(o.kw))];
    if (o.notLegendary) mods.notLegendary = true;
    if (o.leonardo) {
      Object.assign(mods, {
        base: { p: 0, t: 2 },
        creature: true,
        cardTypes: ['artifact'],
        types: ['Tóptero'],
        kw: ['flying'],
        copiable: true
      });
    }
    if (o.artifact || o.notLegendary || o.leonardo || target.cpCopiable24 || target.notLegendary) {
      mods.copiable = true;
    }
    const made = this.cpMake(pl, target.id, o.n || 1, mods, true);
    for (const x of made) {
      if (o.ultron && !this.isCreature(x)) {
        this.cpApplyMods(x, { base: { p: 2, t: 2 }, creature: true, types: ['Robot', 'Villano'] });
      }
      if (o.haste) x.tkw = [...new Set((x.tkw || []).concat('haste'))];
      if (o.sacEnd) x.b2sacEnd = this.s.turn;
      if (o.drawOnSac) x.cpDrawOnSac = true;
      if (o.tapped) x.tapped = true;
    }
    return made;
  };

  /* ── 7. Spire of Industry (c24_044) ──
   * "{T}, Pay 1 life" es pérdida/pago de vida, no daño (no activa avDamaged). */
  P.damageToPlayer = function (pl, n, from, src) {
    if (src && src.id === 'c24_044' && from === pl && n === 1) {
      return this.hit(pl, 1);
    }
    return B.damageToPlayer.apply(this, arguments);
  };

  /* ── 9. Triplicate Titan (c24_048) ──
   * Creación simultánea de las 3 fichas Gólem en un solo lote (compatible con Moonlit Meditation). */
  P.resolve = function (t) {
    if (t && !this._cpTokenChoice24 && !t.cpTokenDecided && (t.ops || []).some(o => o && o.k === 'mech' && o.a === 'l63TriplicateTokens')) {
      const pl = t.pl;
      const moon = this.cpMoonAuras ? this.cpMoonAuras(pl) : [];
      if (moon.length && MR.CP24 && MR.CP24.ask) {
        MR.CP24.ask(
          this,
          pl,
          'Moonlit Meditation',
          { kind: 'moon', t: clone(t) },
          moon.map(s => {
            const target = this.current(s.c.attached);
            return {
              label: 'Crear copias de ' + C[target.id].name,
              value: s.c.uid,
              id: target.id,
              score: mv63(target.id) + 2
            };
          }).concat([{ label: 'Crear las fichas originales', value: null, score: 3 }]),
          'Primer lote de fichas del turno: puedes reemplazarlo por copias del permanente encantado.'
        );
        return;
      }
    }
    return B.resolve.apply(this, arguments);
  };

  AV.l63TriplicateTokens = function (o, ctx, pl) {
    if (this._cpTokenChoice24 && this._cpTokenChoice24.aura) {
      this.cpMake(pl, MR.CP024_TOKENS.golemFly, 3, null, false);
      return;
    }
    const moons = this.cpMoonAuras ? this.cpMoonAuras(pl) : [];
    for (const s of moons) s.c.cpFirstTokenTurn = this.s.turn;
    const fxFn = MR.fxData || (d => (d && d.mech) || {});
    const dragonSwap = this.fxSources(pl).some(s => fxFn(s.d).dragonTokens24);
    const kindIds = [
      MR.CP024_TOKENS.golemFly,
      MR.CP024_TOKENS.golemVigilance,
      MR.CP024_TOKENS.golemTrample
    ];
    const made = [];
    this._cpTokenRaw24 = true;
    try {
      for (const rawId of kindIds) {
        const id = dragonSwap ? MR.CP024_TOKENS.dragon : rawId;
        const n = this.countTokens ? this.countTokens(pl, id, 1) : 1;
        for (let k = 0; k < n; k++) {
          made.push(this.enter(pl, this.mk(id), { token: true, doubled: true, chooseEtb: true }));
        }
      }
      if (this.completeBatch) this.completeBatch(made);
    } finally {
      this._cpTokenRaw24 = false;
    }
  };

  /* ── 13. Galactus, Devourer of Worlds (c24_019) ──
   * No está obligado a atacar si controlas una criatura llamada Silver Surfer, Galactus's Herald;
   * ETB respeta Rebatir al exiliar permanente rival. */
  P.kw = function (c, k) {
    if (k === 'mustattack' && c && c.id === 'c24_019' && !this.blanked(c)) {
      const hasSurfer = this.creatures(c.pl).some(x => (x.cpName24 || (C[x.id] && C[x.id].name)) === "Silver Surfer, Galactus's Herald");
      if (hasSurfer) return false;
    }
    return B.kw.apply(this, arguments);
  };

  AV.l63GalactusExile = function (o, ctx, pl, s) {
    const list = this.legal(pl, { tg: 'perm' }, 0, []);
    if (!list.length) return;
    this.ask(
      pl,
      'Galactus · exiliar permanente',
      'Elige un permanente objetivo para exiliarlo.',
      { kind: 'l63_galactus_target', pl, srcRef: ref63(s) },
      this.targetChoices(pl, list, false)
    );
  };

  /* ── 5. Sewer-veillance Cam (c24_040) ── */
  AV.l63SewerTarget = function (o, ctx, pl, s) {
    const list = this.legal(pl, { tg: 'c' }, 0, []);
    if (!list.length) return;
    this.ask(
      pl,
      'Sewer-veillance Cam · objetivo',
      'Puedes elegir una criatura objetivo para girarla o enderezarla.',
      { kind: 'l63_sewer_target', pl, srcRef: ref63(s) },
      this.targetChoices(pl, list, false).concat([{ label: 'No elegir objetivo', value: null, score: -5 }])
    );
  };

  /* ── 25. Captain America's Motorcycle (c24_055) ── */
  AV.l63MotoPump = function (o, ctx, pl, s) {
    const list = this.legal(pl, { tg: 'perm' }, 0, []).filter(u => {
      const x = this.find(u);
      return x && (this.isCreature(x) || this.hasType(x, 'Vehículo'));
    });
    if (!list.length) return;
    this.ask(
      pl,
      "Captain America's Motorcycle · objetivo",
      'Elige una criatura o Vehículo objetivo (+2/+0 hasta el final del turno).',
      { kind: 'l63_moto_target', pl, srcRef: ref63(s) },
      this.targetChoices(pl, list, true)
    );
  };

  /* ── 19. Panharmonicon (c24_034) ──
   * Duplica también disparos propios (p. ej. anyEnter) cuando entra un artefacto o criatura del rival. */
  P.enter = function (pl, card, opt) {
    const before = this.q.length;
    const c = B.enter.apply(this, arguments);
    if (c && (this.permanentType(c, 'artifact') || this.isCreature(c))) {
      const opp = 1 - pl;
      const fxFn = MR.fxData || (d => (d && d.mech) || {});
      const n = this.fxSources(opp).filter(s => fxFn(s.d).panharmonicon24).length;
      if (n > 0) {
        const additions = this.q.slice(before).filter(t => t.pl === opp && !t.relic && t.src && this.find(t.src.uid));
        for (let k = 0; k < n; k++) {
          for (const trig of additions) this.q.push(clone(trig));
        }
      }
    }
    return c;
  };

  function runAfterWard63(g, sub, pl, srcRef, t) {
    if (!t) return;
    if (sub === 'sewer') {
      g.b2op({ k: 'mech', a: 'tapOrUntap' }, { pl, src: srcRef, targets: [t.uid] });
    } else if (sub === 'exile') {
      g.exileFromPlay(t);
    } else if (sub === 'moto') {
      t.tp += 2;
      g.emit({ t: 'pump', uid: t.uid, p: 2, tt: 0 });
    }
  }

  P.abilityEffect = function (a, ctx) {
    if (a && a.kind === 'l63AfterWard') {
      const t = a.targetRef && (this.current(a.targetRef) || this.find(a.targetRef.uid));
      runAfterWard63(this, a.sub, ctx.pl, a.srcRef || ctx.src, t);
      return;
    }
    return B.abilityEffect.apply(this, arguments);
  };

  /* ── Elecciones L63 y enlace de Planetarium con Vigilar de B1 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (q && q.type === 'choice' && q.action && (q.action.kind === 'b1_surveil' || q.action.kind === 'b1_surveil_order')) {
      const pl = q.pl;
      const ok = B.chooseExtra.call(this, index, true);
      if (ok && (!this.s.pending || (this.s.pending.action && !['b1_surveil', 'b1_surveil_order'].includes(this.s.pending.action.kind)))) {
        const fxFn = MR.fxData || (d => (d && d.mech) || {});
        for (const s of this.fxSources(pl).filter(s => fxFn(s.d).planetarium24 && s.c.cpPlanetariumTurn !== this.s.turn)) {
          s.c.cpPlanetariumTurn = this.s.turn;
          this.q.push({ pl, src: s.c, ops: [{ k: 'mech', a: 'cpPlanetariumTop' }], name: s.d.name });
        }
        if (!inner && !this.s.pending) this.continueAfterChoice();
      }
      return ok;
    }

    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l63_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const ch = q.choices[index];
    if (!ch || ch.disabled) return false;
    const a = q.action;
    const v = ch.value;
    const pl = a.pl;
    this.s.pending = null;

    const subMap = {
      l63_sewer_target: 'sewer',
      l63_galactus_target: 'exile',
      l63_moto_target: 'moto'
    };
    const sub = subMap[a.kind];
    if (sub && v != null) {
      const t = this.find(v);
      if (t) {
        if (t.pl !== pl && this.offerWard) {
          if (this.offerWard(pl, t.uid, {
            kind: 'ability',
            a: { kind: 'l63AfterWard', sub, targetRef: ref63(t), srcRef: a.srcRef || null },
            ctx: { pl, src: a.srcRef || null, targets: [t.uid] }
          })) return true;
        }
        runAfterWard63(this, sub, pl, a.srcRef, t);
      }
    }

    if (!inner && !this.s.pending) this.continueAfterChoice();
    this.flush();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
