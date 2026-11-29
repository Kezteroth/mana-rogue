/* Reglas de motor para el Lote v0.2.67 (cierre C5 50/50 + primeras 5 de C6) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};

  const HOOKS = [
    'canAttack', 'canBlock', 'die', 'useAbility', 'extraOp', 'chooseExtra', 'spellCost',
    'costOf', 'avCombatHit', 'h34TeamworkTap', 'cpManaDefs', 'draw'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const ORIG_C5_FIGHT = AV.c5Fight;
  const ORIG_C5_DAMAGE = AV.c5Damage;
  const ORIG_C5_DESTROY = AV.c5Destroy;
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  function ref67(c) {
    if (!c) return null;
    return { uid: c.uid, id: c.id, pl: c.pl, instance: c.instance };
  }

  function suspendProp(obj, prop, restores) {
    if (!obj || !obj[prop]) return;
    const prev = obj[prop];
    obj[prop] = typeof prev === 'number' ? 0 : false;
    restores.push(() => { obj[prop] = prev; });
  }

  function suspendFx(d, prop, restores) {
    if (!d) return;
    suspendProp(F(d), prop, restores);
    suspendProp(d.mech, prop, restores);
  }

  function withRestores(restores, fn) {
    try {
      return fn();
    } finally {
      for (let i = restores.length - 1; i >= 0; i--) restores[i]();
    }
  }

  /* ── 1, 5 & 23 (C5/C6). Topiary Stomper, Wayward Swordtooth y Ant-Man respetan blanked en canAttack/canBlock ── */
  P.canAttack = function (c) {
    if (c && this.blanked && this.blanked(c)) {
      const d = C[c.id];
      const restores = [];
      suspendProp(d, 'minCombatLands', restores);
      suspendFx(d, 'cityCreature26', restores);
      if (restores.length) return withRestores(restores, () => B.canAttack.apply(this, arguments));
    }
    return B.canAttack.apply(this, arguments);
  };

  P.canBlock = function (b, a) {
    const bBlank = !!(b && this.blanked && this.blanked(b));
    const aBlank = !!(a && this.blanked && this.blanked(a));
    if (bBlank || aBlank) {
      const restores = [];
      if (bBlank) {
        const db = C[b.id];
        suspendProp(db, 'minCombatLands', restores);
        suspendFx(db, 'cityCreature26', restores);
      }
      if (aBlank) suspendFx(C[a.id], 'antManEvade34', restores);
      if (restores.length) return withRestores(restores, () => B.canBlock.apply(this, arguments));
    }
    return B.canBlock.apply(this, arguments);
  };

  /* ── 6 (C5). Flaming Tyrannosaurus (c5_050): snapshot de fuerza y vínculo vital al morir ── */
  P.die = function (list) {
    const snaps = {};
    for (const c of (list || [])) {
      if (!c || !this.current || !this.current(c)) continue;
      if ((F(C[c.id]).on || []).some(t => Array.isArray(t.ops) && t.ops.some(o => o && o.a === 'c5DeathDamage'))) {
        snaps[c.uid] = {
          p: this.isCreature(c) ? Math.max(0, this.stats(c).p) : 0,
          ll: !!(this.kw && this.kw(c, 'lifelink'))
        };
      }
    }
    const qBefore = this.q.length;
    const r = B.die.apply(this, arguments);
    if (Object.keys(snaps).length && this.q.length > qBefore) {
      for (let i = qBefore; i < this.q.length; i++) {
        const t = this.q[i];
        const snap = t && t.src && snaps[t.src.uid];
        if (!snap || !Array.isArray(t.ops)) continue;
        t.ops = t.ops.map(o => o && o.a === 'c5DeathDamage'
          ? Object.assign({}, o, { n67: snap.p, ll67: snap.ll })
          : o);
      }
    }
    return r;
  };

  AV.c5DeathDamage = function (o, c, pl, s) {
    const n = o && o.n67 != null
      ? o.n67
      : ((c && c.it && c.it.p) || (s && this.current(s) && this.stats(s).p) || 0);
    const hasLl = !!((o && o.ll67) || (s && this.kw && this.kw(s, 'lifelink')));
    if (n > 0) {
      const dealt = this.damageToPlayer(1 - pl, n, pl, s) || 0;
      if (hasLl && dealt > 0) this.gain(pl, dealt);
    }
  };

  /* ── 7 & 16 (C5). Apex Altisaur (c5_001) y Sauron, Dino Devotee (c5_034): Rebatir y resolución limpia ── */
  AV.l67Saurian = function (o) {
    const t = this.find(o.target);
    if (t) this.cpCounter(t, 'saurian', 1);
  };

  /* ── 17 (C5). Wayta, Trainer Prodigy (c5_045): c5Fight respeta Rebatir al luchar contra criatura rival ── */
  AV.c5Fight = function (o, c, pl, s) {
    if (o && !o.warded67) {
      const b = this.find(o.v);
      const actorPl = pl != null ? pl : (s && s.pl);
      if (b && actorPl != null && b.pl !== actorPl) {
        if (this.crime) this.crime(actorPl, [b.uid]);
        if (this.offerWard && this.wardFor && this.wardFor(actorPl, b.uid)) {
          this.offerWard(actorPl, b.uid, {
            kind: 'queuedOps',
            paid: [{
              pl: actorPl,
              src: ref67(s),
              targets: [b.uid],
              ops: [{ k: 'mech', a: 'c5Fight', u: o.u, v: o.v, warded67: true }],
              name: s && C[s.id] ? C[s.id].name : 'Wayta, Trainer Prodigy'
            }],
            declined: []
          });
          return;
        }
      }
    }
    return ORIG_C5_FIGHT.apply(this, arguments);
  };

  /* ── 20 (C5). Zacama, Primal Calamity (c5_049): habilidades activadas {2}{R} y {2}{G} respetan Rebatir ── */
  P.useAbility = function () {
    const prev = this._l67InAbility;
    this._l67InAbility = true;
    try {
      return B.useAbility.apply(this, arguments);
    } finally {
      this._l67InAbility = prev;
    }
  };

  AV.c5Damage = function (o, c, pl, s, t) {
    if (o && !o.warded67 && this._l67InAbility && t && t.pl !== pl &&
        this.offerWard && this.wardFor && this.wardFor(pl, t.uid)) {
      this.offerWard(pl, t.uid, {
        kind: 'queuedOps',
        paid: [{
          pl,
          src: ref67(s),
          targets: [t.uid],
          ops: [Object.assign({}, o, { warded67: true })],
          name: s && C[s.id] ? C[s.id].name : 'Zacama, Primal Calamity'
        }],
        declined: []
      });
      return;
    }
    return ORIG_C5_DAMAGE.apply(this, arguments);
  };

  AV.c5Destroy = function (o, c, pl, s, t) {
    if (o && !o.warded67 && this._l67InAbility && t && t.pl !== pl &&
        this.offerWard && this.wardFor && this.wardFor(pl, t.uid)) {
      this.offerWard(pl, t.uid, {
        kind: 'queuedOps',
        paid: [{
          pl,
          src: ref67(s),
          targets: [t.uid],
          ops: [Object.assign({}, o, { warded67: true })],
          name: s && C[s.id] ? C[s.id].name : 'Zacama, Primal Calamity'
        }],
        declined: []
      });
      return;
    }
    return ORIG_C5_DESTROY.apply(this, arguments);
  };

  /* ── 13 (C5). Pantlaza, Sun-Favored: normaliza resistencia negativa a 0 al descubrir (CR 107.1b) ── */
  P.extraOp = function (o, ctx) {
    if (o && o.k === 'pantlaza') {
      const pl = ctx.pl;
      const live = this.current(ctx.src);
      const src = live || ctx.src;
      const used = this.s.discoverUsed || {};
      if (used[src.instance || src.uid] === this.s.turn) return;
      const it = ctx.it || src;
      const current = this.current(it);
      const rawT = current ? this.stats(current).t : it && it.lastStats ? it.lastStats.t : it ? this.stats(it).t : 0;
      const t = Math.max(0, rawT);
      this.ask(
        pl,
        'Pantlaza · descubrir ' + t,
        'Puedes descubrir o esperar a otro Dinosaurio este turno.',
        { kind: 'discover_confirm', n: t, source: src.instance || src.uid },
        [
          { label: 'Descubrir ' + t, value: true, score: 10 },
          { label: 'No descubrir', value: false, score: 0 }
        ]
      );
      return;
    }
    return B.extraOp.apply(this, arguments);
  };

  /* ── 7, 10 & 16 (C5). Apex Altisaur, Etali (pila tras elecciones c5_*) y Sauron (c5_saurian + Rebatir) ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (q && q.type === 'choice' && q.action && q.action.kind === 'c5_apex') {
      if (!Number.isInteger(index)) return false;
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      const a = q.action;
      const v = ch.value;
      const pl = q.pl;
      this.s.pending = null;
      if (v != null) {
        if (this.crime) this.crime(pl, [v]);
        const t = this.find(v);
        if (t && t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
          this.offerWard(pl, v, {
            kind: 'queuedOps',
            paid: [{
              pl,
              src: a.ref || null,
              targets: [v],
              ops: [{ k: 'mech', a: 'c5Fight', u: a.ref && a.ref.uid, v, warded67: true }],
              name: 'Apex Altisaur'
            }],
            declined: []
          });
        } else {
          this.c5Fight(this.current(a.ref), t);
        }
      }
      this.flush();
      if (!inner && !this.s.pending && this.continueAfterChoice) this.continueAfterChoice();
      return true;
    }

    if (q && q.type === 'choice' && q.action && q.action.kind === 'c5_saurian') {
      if (!Number.isInteger(index)) return false;
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      const v = ch.value;
      const pl = q.pl;
      this.s.pending = null;
      if (v != null) {
        if (this.crime) this.crime(pl, [v]);
        const t = this.find(v);
        if (t && t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
          this.offerWard(pl, v, {
            kind: 'queuedOps',
            paid: [{
              pl,
              src: null,
              targets: [v],
              ops: [{ k: 'mech', a: 'l67Saurian', target: v }],
              name: 'Sauron, Dino Devotee'
            }],
            declined: []
          });
        } else if (t) {
          this.cpCounter(t, 'saurian', 1);
        }
      }
      this.flush();
      if (!inner && !this.s.pending && this.continueAfterChoice) this.continueAfterChoice();
      return true;
    }

    const isC5 = !!(q && q.type === 'choice' && q.action && String(q.action.kind || '').startsWith('c5_'));
    const ok = B.chooseExtra.apply(this, arguments);
    if (isC5 && ok && !inner && !this.s.pending && this.s.winner === null && this.continueAfterChoice) {
      this.continueAfterChoice();
    }
    return ok;
  };

  /* ── 11 (C5). Ghalta, Primal Hunger (col_fdn_222): calcula reducción con las criaturas del lanzador aunque no sea su turno ── */
  P.spellCost = function (pl, d, a) {
    const prev = this._l67CostPl;
    this._l67CostPl = pl;
    try {
      return B.spellCost.apply(this, arguments);
    } finally {
      this._l67CostPl = prev;
    }
  };

  P.costOf = function (d, targets) {
    if (this._l67CostPl != null && this._l67CostPl !== this.s.active &&
        d && d.col && (d.col.discount === 'sum' || d.col.discount === 'max')) {
      const prevActive = this.s.active;
      this.s.active = this._l67CostPl;
      try {
        return B.costOf.apply(this, arguments);
      } finally {
        this.s.active = prevActive;
      }
    }
    return B.costOf.apply(this, arguments);
  };

  /* ── 12 & 23 (C5/C6). Gishath y Ant-Man respetan blanked al dañar jugador en combate ── */
  P.avCombatHit = function (c, def, n) {
    const cBlank = !!(c && this.blanked && this.blanked(c));
    const restores = [];
    if (cBlank) suspendFx(C[c.id], 'antManTreasure34', restores);
    const qBefore = this.q.length;
    withRestores(restores, () => B.avCombatHit.apply(this, arguments));
    if (cBlank && this.q.length > qBefore) {
      const head = this.q.slice(0, qBefore);
      const tail = this.q.slice(qBefore).filter(t => {
        if (!t || !Array.isArray(t.ops) || !t.ops.some(o => o && o.a === 'c5Gishath')) return true;
        return !(t.src && t.src.uid === c.uid);
      });
      this.q.splice(0, this.q.length, ...head, ...tail);
    }
  };

  /* ── 21 (C6). Agent Maria Hill (c6_001): teamworkTap respeta blanked ── */
  P.h34TeamworkTap = function (c) {
    if (c && F(C[c.id]).mariaHill34 && this.blanked && this.blanked(c)) {
      const restores = [];
      suspendFx(C[c.id], 'mariaHill34', restores);
      if (restores.length) return withRestores(restores, () => B.h34TeamworkTap.apply(this, arguments));
    }
    return B.h34TeamworkTap.apply(this, arguments);
  };

  /* ── 24 (C6). Avengers Tower (c6_005): aporta maná de cualquier color para hechizos y habilidades de Héroe ── */
  P.cpManaDefs = function (pl, cost, existing) {
    const out = B.cpManaDefs.apply(this, arguments);
    if (!Array.isArray(out)) return out;
    for (const x of out) {
      if (!x || !x.m || !x.m.tribal || !x.m.tribalColors) continue;
      const d = cost && cost.spellId && C[cost.spellId];
      const spellMatch = !!(d && this.cardHasType && this.cardHasType(pl, d, x.m.tribal));
      const abSrc = cost && cost.b2uid != null ? this.find(cost.b2uid) : null;
      const abMatch = !!(abSrc
        ? (this.hasType && this.hasType(abSrc, x.m.tribal))
        : (cost && cost.b2src && C[cost.b2src] && this.cardHasType && this.cardHasType(pl, C[cost.b2src], x.m.tribal)));
      if (spellMatch || abMatch) {
        x.colors = [...new Set((x.colors || '') + x.m.tribalColors)].join('');
      }
    }
    return out;
  };

  /* ── 25 (C6). Black Widow, Agile Avenger (c6_006): respeta blanked en el 2.º robo del rival ── */
  P.draw = function (pl, n) {
    const opp = 1 - pl;
    const marked = [];
    for (const c of this.P(opp).field) {
      if (F(C[c.id]).blackWidow34 && this.blanked && this.blanked(c) && !c._h34Blanked) {
        c._h34Blanked = true;
        marked.push(c);
      }
    }
    try {
      return B.draw.apply(this, arguments);
    } finally {
      for (const c of marked) delete c._h34Blanked;
    }
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
