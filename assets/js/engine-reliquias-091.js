/* Mana Rogue — Motores del Rework de Reliquias en Duelo (v0.2.91):
 *   - Acumuladores en partida (Abono pa mi huerto, Chispas, Vuelven los muertos, Mejor ni lo intentes,
 *     Corazón de herrero, Bendición de la luz, Diezmo sagrado, Beca académica, Impuesto fúnebre, Garras de Goreclaw)
 *   - Tope por duelo por reliquia (200 de oro) para prevenir exploits infinitos; solo se cobran si ganas el duelo
 *   - Rastreo 100 % serializable en this.s.runRecords (sin romper Duel.restore):
 *       · playedColors (Convergencia: 5 colores jugados)
 *       · nonlandCastCounts (Gana consistencia: no-tierra jugada 2+ veces en el duelo)
 *       · _graveUids / _counteredUids / _normalDrawTurn / startLife0
 */
(function (MR) {
  'use strict';
  const { Duel, CARDS, RELICS } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;

  const isEquipmentCard = d => {
    if (!d || d.type === 'land') return false;
    if (MR.isEquipmentCard) return MR.isEquipmentCard(d);
    const subs = [d.sub || ''].concat(d.types || []).join(' ').toLowerCase();
    const tx = ((d.tx || '') + ' ' + (d.oracle || '')).toLowerCase();
    return /\b(equipo|equipment)\b/.test(subs) || /\bequip\b|\bequipar\b/.test(tx);
  };

  function cardColors(d) {
    if (MR.cardColorsOf) return MR.cardColorsOf(d);
    if (!d || d.type === 'land') return [];
    const cols = new Set();
    for (const ch of String(d.el || '')) if ('SMNFV'.includes(ch)) cols.add(ch);
    if (MR.parseCost && d.cost) for (const ch of (MR.parseCost(d.cost).c || [])) if ('SMNFV'.includes(ch)) cols.add(ch);
    return [...cols];
  }

  function ensureRec(g) {
    if (!g || !g.s) return null;
    if (!g.s.runRecords) g.s.runRecords = {};
    const rec = g.s.runRecords;
    const p0 = g.P && g.P(0);
    if (!rec.relicGold) rec.relicGold = {};
    if (!rec.relicTriggers) rec.relicTriggers = {};
    if (!Array.isArray(rec.playedColors)) rec.playedColors = [];
    if (!rec.nonlandCastCounts) rec.nonlandCastCounts = {};
    if (!Array.isArray(rec._graveUids)) rec._graveUids = p0 ? (p0.grave || []).map(c => c.uid) : [];
    if (!Array.isArray(rec._counteredUids)) rec._counteredUids = [];
    if (rec._normalDrawTurn == null) rec._normalDrawTurn = 0;
    if (rec.startLife0 == null && p0) rec.startLife0 = p0.life0 != null ? p0.life0 : (p0.life || 20);
    return rec;
  }

  function creditRelicGold(g, trigger, count) {
    const n = Math.max(0, Math.trunc(Number(count) || 0));
    if (!n || !g || !g.s || !g.P) return;
    const p0 = g.P(0);
    if (!p0 || !Array.isArray(p0.relics) || !p0.relics.length) return;
    const rec = ensureRec(g);
    for (const rid of p0.relics) {
      const def = RELICS[rid];
      const dg = def && def.duelGold;
      if (!dg || dg.trigger !== trigger) continue;
      const cap = dg.cap != null ? dg.cap : 200;
      const cur = rec.relicGold[rid] || 0;
      if (cur >= cap) continue;
      const add = Math.min(cap - cur, (dg.per || 0) * n);
      if (add > 0) {
        rec.relicGold[rid] = cur + add;
        rec.relicTriggers[rid] = (rec.relicTriggers[rid] || 0) + n;
      }
    }
  }

  function syncGraveLeave(g) {
    const rec = ensureRec(g);
    const p0 = g && g.P && g.P(0);
    if (!rec || !p0 || !Array.isArray(p0.grave)) return;
    const curUids = p0.grave.map(c => c.uid);
    const curSet = new Set(curUids);
    let leftCount = 0;
    for (const uid of rec._graveUids) {
      if (!curSet.has(uid)) leftCount++;
    }
    rec._graveUids = curUids;
    if (leftCount > 0) creditRelicGold(g, 'leaveGrave', leftCount);
  }

  function recordCountered(g, aOrUid, spellPl) {
    if (!g || spellPl !== 1) return;
    const rec = ensureRec(g);
    const uid = typeof aOrUid === 'number' ? aOrUid : (aOrUid && aOrUid.uid != null ? aOrUid.uid : aOrUid?.card?.uid);
    if (uid != null) {
      if (rec._counteredUids.includes(uid)) return;
      rec._counteredUids.push(uid);
    }
    creditRelicGold(g, 'counterSpell', 1);
  }

  const B = {
    resolve: P.resolve,
    op: P.op,
    abilityEffect: P.abilityEffect,
    enter: P.enter,
    hurt: P.hurt,
    hit: P.hit,
    damageToPlayer: P.damageToPlayer,
    gain: P.gain,
    draw: P.draw,
    sacrifice: P.sacrifice,
    counterSpell: P.counterSpell,
    emit: P.emit,
    flush: P.flush,
    sba: P.sba
  };

  P.resolve = function (t) {
    const prev = this._reworkSrcPl;
    if (t && t.pl != null) this._reworkSrcPl = t.pl;
    try { return B.resolve.apply(this, arguments); }
    finally { this._reworkSrcPl = prev; }
  };

  P.op = function (o, ctx) {
    const prevPl = this._reworkSrcPl;
    const prevOpK = this._reworkOpK;
    if (ctx && ctx.pl != null) this._reworkSrcPl = ctx.pl;
    if (o && o.k) this._reworkOpK = o.k;
    try { return B.op.apply(this, arguments); }
    finally { this._reworkSrcPl = prevPl; this._reworkOpK = prevOpK; }
  };

  if (B.abilityEffect) {
    P.abilityEffect = function (a, ctx) {
      const prev = this._reworkSrcPl;
      if (ctx && ctx.pl != null) this._reworkSrcPl = ctx.pl;
      try { return B.abilityEffect.apply(this, arguments); }
      finally { this._reworkSrcPl = prev; }
    };
  }

  P.enter = function (i, card, opt) {
    const perm = B.enter.apply(this, arguments);
    if (i === 0 && perm && this.s) {
      const d = CARDS[card.id];
      const isToken = !!(opt && opt.token) || !!perm.token || !!(d && d.token);
      if (d && d.type === 'land') {
        creditRelicGold(this, 'landfall', 1);
      }
      if (isToken) {
        creditRelicGold(this, 'createToken', 1);
      }
      if ((this.isCreature ? this.isCreature(perm) : (d && d.type === 'creature'))) {
        const st = this.stats ? this.stats(perm) : { p: (d && d.p) || 0 };
        if ((st && st.p || 0) >= 4) {
          creditRelicGold(this, 'bigCreatureEtb', 1);
        }
      }
    }
    return perm;
  };

  P.hurt = function (c, n, deathtouch, fromPl, src) {
    const res = B.hurt.apply(this, arguments);
    if (res > 0 && !this._b2Combat) {
      const okSrc = fromPl === 0 || (src && src.pl === 0) || (fromPl == null && !src && this._reworkSrcPl === 0);
      if (okSrc) creditRelicGold(this, 'noncombatDamage', 1);
    }
    return res;
  };

  if (B.damageToPlayer) {
    P.damageToPlayer = function (target, amount, source) {
      const before = this.P(target).life;
      this._reworkInDmgToPlayer = (this._reworkInDmgToPlayer || 0) + 1;
      try {
        const res = B.damageToPlayer.apply(this, arguments);
        const dealt = Math.max(0, before - this.P(target).life);
        if (dealt > 0 && !this._b2Combat) {
          const okSrc = source === 0 || (source && source.pl === 0) || (source == null && this._reworkSrcPl === 0);
          if (okSrc) creditRelicGold(this, 'noncombatDamage', 1);
        }
        return res;
      } finally {
        this._reworkInDmgToPlayer--;
      }
    };
  }

  P.hit = function (i, n) {
    const before = this.P(i) ? this.P(i).life : 0;
    const res = B.hit.apply(this, arguments);
    const dealt = this.P(i) ? Math.max(0, before - this.P(i).life) : 0;
    if (dealt > 0 && !this._b2Combat && !this._reworkInDmgToPlayer && this._reworkOpK !== 'lose' && this._reworkSrcPl === 0) {
      creditRelicGold(this, 'noncombatDamage', 1);
    }
    return res;
  };

  P.gain = function (i, n) {
    const before = this.P(i) ? this.P(i).life : 0;
    const res = B.gain.apply(this, arguments);
    const gained = this.P(i) ? this.P(i).life - before : 0;
    if (i === 0 && gained > 0) creditRelicGold(this, 'lifeGain', 1);
    return res;
  };

  P.draw = function (i, n) {
    const before = this.P(i) ? this.P(i).hand.length : 0;
    const res = B.draw.apply(this, arguments);
    const drawn = this.P(i) ? Math.max(0, this.P(i).hand.length - before) : 0;
    if (i === 0 && drawn > 0 && this.s && this.s.turn > 0 && this.s.phase !== 'mulligan') {
      const rec = ensureRec(this);
      let extra = drawn;
      // En el paso normal de robar de tu propio comienzo de turno, la 1.ª carta no es adicional
      if (this.s.active === 0 && this.s.phase === 'begin' && rec._normalDrawTurn !== this.s.turn) {
        rec._normalDrawTurn = this.s.turn;
        extra = Math.max(0, drawn - 1);
      }
      if (extra > 0) creditRelicGold(this, 'extraDraw', extra);
    }
    return res;
  };

  if (B.sacrifice) {
    P.sacrifice = function (list) {
      const p0Count = Array.isArray(list)
        ? list.filter(c => c && c.pl === 0 && (!this.current || this.current(c))).length
        : 0;
      const res = B.sacrifice.apply(this, arguments);
      if (p0Count > 0) creditRelicGold(this, 'sacrifice', p0Count);
      return res;
    };
  }

  if (B.counterSpell) {
    P.counterSpell = function (a) {
      const targetPl = a && a.pl;
      const uid = a && a.card && a.card.uid;
      const res = B.counterSpell.apply(this, arguments);
      if (res !== false && targetPl === 1) recordCountered(this, uid, targetPl);
      return res;
    };
  }

  P.emit = function (ev) {
    const res = B.emit.apply(this, arguments);
    if (!ev || !this.s) return res;
    if (ev.t === 'cast' && ev.pl === 0 && ev.id && CARDS[ev.id]) {
      const rec = ensureRec(this);
      const d = CARDS[ev.id];
      for (const col of cardColors(d)) {
        if (!rec.playedColors.includes(col)) rec.playedColors.push(col);
      }
      if (!ev.land && d.type !== 'land') {
        rec.nonlandCastCounts[d.id] = (rec.nonlandCastCounts[d.id] || 0) + 1;
        if (isEquipmentCard(d)) creditRelicGold(this, 'playEquipment', 1);
      }
    } else if (ev.t === 'counter' && ev.pl === 1) {
      recordCountered(this, ev.uid, ev.pl);
    }
    syncGraveLeave(this);
    return res;
  };

  P.flush = function () {
    const res = B.flush.apply(this, arguments);
    syncGraveLeave(this);
    return res;
  };

  P.sba = function () {
    const res = B.sba.apply(this, arguments);
    syncGraveLeave(this);
    return res;
  };

  MR.reworkDuelHelpers = { ensureRec, creditRelicGold, syncGraveLeave };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
