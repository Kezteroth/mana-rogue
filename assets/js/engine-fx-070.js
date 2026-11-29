/* Mana Rogue v0.2.70 — Eventos informativos para animaciones (tormenta, copia, aterrizaje, sacrificio, reanimar, proliferar).
 * Solo añade metadatos o eventos en g.fx (nunca muta reglas ni rompe la serialización JSON de g.s).
 */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;

  /* ── 1. Marcar cartas con tormenta (Sección E) ── */
  const STORM_IDS = ['c35_grapeshot', 'mox41_c14_grapeshot', 'mox41_haze_of_rage', 'mox41_empty_the_warrens'];
  for (const id of STORM_IDS) {
    if (C[id]) C[id].storm = true;
  }
  for (const d of Object.values(C)) {
    if (!d || d.storm) continue;
    if (d.mech && d.mech.storm51) { d.storm = true; continue; }
    const fxStr = d.fx ? JSON.stringify(d.fx) : '';
    if (fxStr.includes('mox41HazeOfRage') || fxStr.includes('mox41EmptyWarrens') || fxStr.includes('c35Grapeshot')) {
      d.storm = true;
    }
  }

  MR.isStormCard = function (cardOrId) {
    const d = typeof cardOrId === 'string' ? C[cardOrId] : (cardOrId && C[cardOrId.id]) || cardOrId;
    return !!(d && d.storm);
  };

  const B = {};
  for (const k of ['emit', 'afterCast', 'copyTokens', 'enter', 'sacrifice', 'op']) {
    if (typeof P[k] === 'function') B[k] = P[k];
  }

  /* ── 2. Sacrificio (Sección I): marca cause:'sacrifice' en el evento die ── */
  if (B.sacrifice) {
    P.sacrifice = function (list) {
      const sac = this._fxSac070 || (this._fxSac070 = new Set());
      for (const c of list || []) if (c && c.uid != null) sac.add(c.uid);
      const depth = (this._fxSacDepth070 || 0) + 1;
      this._fxSacDepth070 = depth;
      try {
        return B.sacrifice.call(this, list);
      } finally {
        this._fxSacDepth070--;
        if (this._fxSacDepth070 <= 0) {
          this._fxSacDepth070 = 0;
          this._fxSac070 = null;
        }
      }
    };
  }

  if (B.emit) {
    P.emit = function (e) {
      if (e && e.t === 'die' && this._fxSac070 && this._fxSac070.has(e.uid)) {
        e.cause = 'sacrifice';
      }
      if (e && e.t === 'trig' && this._fxLandfallUid070 != null && e.kind == null) {
        const perm = e.uid != null && this.find ? this.find(e.uid) : null;
        const d = perm && C[perm.id];
        if (d && ((d.col && d.col.landfall) || (d.mech && (d.mech.landfallTok35 || d.mech.mox41FelidarLandfall)) || /\blandfall\b|aterrizaje/i.test(d.tx || ''))) {
          e.kind = 'landfall';
          e.land = this._fxLandfallUid070;
        }
      }
      return B.emit.call(this, e);
    };
  }

  /* ── 3. Tormenta al lanzar hechizo (Sección E) ── */
  if (B.afterCast) {
    P.afterCast = function (pl, a, opts) {
      const res = B.afterCast.call(this, pl, a, opts);
      const card = (a && a.card) || a;
      const d = card && C[card.id];
      if (d && d.storm) {
        const key = this.s.turn + ':' + pl;
        const count = Math.max(1, (this.s.c35SpellsTurn && this.s.c35SpellsTurn[key]) || 1);
        this.s.stormCastTurn = this.s.stormCastTurn || {};
        this.s.stormCastTurn[key] = count;
        this.emit({ t: 'storm', pl, id: card.id, uid: card.uid, count });
      }
      return res;
    };
  }

  /* ── 4. Copia de permanentes (Sección G) ── */
  if (B.copyTokens) {
    P.copyTokens = function (pl, target, n) {
      const made = B.copyTokens.call(this, pl, target, n);
      if (Array.isArray(made) && made.length) {
        this.emit({
          t: 'copy',
          pl,
          src: target && target.uid != null ? target.uid : null,
          srcId: target && target.id ? target.id : (made[0] && made[0].id),
          made: made.map(m => m.uid)
        });
      }
      return made;
    };
  }

  /* ── 5. Aterrizaje / landfall (Sección H) y reanimación desde cementerio (Sección I) ── */
  function hasLandfallDef(d) {
    if (!d) return false;
    if (d.col && d.col.landfall) return true;
    if (d.mech && (d.mech.landfallTok35 || d.mech.mox41FelidarLandfall || d.mech.springheartLandfall)) return true;
    return /\blandfall\b|aterrizaje/i.test((d.tx || '') + ' ' + (d.text || ''));
  }

  if (B.enter) {
    P.enter = function (i, c, opts) {
      const d = c && C[c.id];
      const isLand = !!(d && d.type === 'land');
      const prevLand = this._fxLandfallUid070;
      if (isLand && c) this._fxLandfallUid070 = c.uid;
      let res;
      try {
        res = B.enter.call(this, i, c, opts);
      } finally {
        this._fxLandfallUid070 = prevLand;
      }
      if (res && opts && (opts.from === 'grave' || opts.fromGrave || opts.reanimate)) {
        this.emit({ t: 'reanimate', pl: i, uid: res.uid, id: res.id });
      }
      if (isLand && res) {
        const field = (this.P && this.P(i) && this.P(i).field) || [];
        const sources = field.filter(s => s && s.uid !== res.uid && hasLandfallDef(C[s.id]));
        if (sources.length) {
          this.emit({ t: 'landfall', pl: i, land: res.uid, sources: sources.map(s => s.uid) });
        }
      }
      return res;
    };
  }

  /* ── 6. Proliferar (Sección I) ── */
  if (B.op) {
    P.op = function (o, ctx) {
      if (o && o.k === 'mech' && o.a === 'proliferate') {
        const pl = ctx && ctx.pl != null ? ctx.pl : this.s.active;
        const targets = [];
        for (const p of this.s.players || []) {
          for (const c of p.field || []) {
            const pos = c.pl === pl && ((c.counters || 0) > 0 || (c.avGrowth || 0) > 0 || (c.avCounters && Object.values(c.avCounters).some(v => v > 0)));
            const neg = c.pl !== pl && (c.counters || 0) < 0;
            if (pos || neg) targets.push(c.uid);
          }
        }
        const out = B.op.call(this, o, ctx);
        if (targets.length) this.emit({ t: 'proliferate', pl, targets });
        return out;
      }
      return B.op.call(this, o, ctx);
    };
  }

  MR.FX_EVENTS_070 = true;
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
