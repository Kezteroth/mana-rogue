/* Selecciones previas al pago y marcas de combate de la expedición. */
(function (MR) {
  'use strict';
  const { Duel, CARDS } = MR;
  const P = Duel.prototype;
  const beforeCommit = new Set([
    'col_ability', 'col_ability_target',
    'b2_ability_sac', 'c5_wayta1', 'c5_wayta2', 'forage', 'cp24_crew', 'cp24_station',
    'free_target'
  ]);
  const castingZones = new Set(['hand', 'grave', 'exile', 'library']);
  P.canCancelChoice = function (pl) {
    const q = this.s.pending;
    if (this.s.winner !== null || q?.type !== 'choice' || q.pl !== pl) return false;
    const { kind, a } = q.action || {};
    if (typeof kind !== 'string') return false;
    const declaring = kind === 'mech' || kind.startsWith('col_cast_');
    return beforeCommit.has(kind) || (declaring && castingZones.has(a?.zone));
  };
  P.cancelChoice = function (pl) {
    if (!this.canCancelChoice(pl)) return false;
    const { action } = this.s.pending;
    this.s.pending = null;
    if (action.kind === 'free_target') this.completeFree(pl, action, false);
    this.continueAfterChoice();
    return true;
  };

  function ensureRecords(g) {
    if (!g.s.runRecords) g.s.runRecords = {};
    const stats = g.s.runRecords;
    if (stats.deckColors == null && g.P && g.P(0)) {
      const p0 = g.P(0), cols = new Set();
      const all = (p0.hand || []).concat(p0.lib || [], p0.field || [], p0.grave || [], p0.exile || []);
      for (const c of all) {
        const d = c && CARDS[c.id]; if (!d) continue;
        const src = String(d.el || '') + String(d.cost || '');
        for (const ch of src) if ('SMNFV'.includes(ch)) cols.add(ch);
      }
      stats.deckColors = cols.size;
    }
    return stats;
  }

  // Rastrea robos por turno, cartas jugadas por tipo/subtipo y hechizos por turno.
  const origEmit = P.emit;
  P.emit = function (ev) {
    const res = origEmit.call(this, ev);
    if (!ev || ev.pl !== 0 || !this.s) return res;
    if (ev.t === 'draw' && this.s.phase !== 'mulligan' && this.s.turn > 0) {
      const stats = ensureRecords(this);
      if (stats.turnDrawTurn !== this.s.turn) { stats.turnDrawTurn = this.s.turn; stats.turnDrawCount = 0; }
      stats.turnDrawCount = (stats.turnDrawCount || 0) + 1;
      stats.maxTurnDraw = Math.max(stats.maxTurnDraw || 0, stats.turnDrawCount);
    } else if (ev.t === 'cast' && ev.id && CARDS[ev.id]) {
      const stats = ensureRecords(this), d = CARDS[ev.id];
      const tc = stats.typeCounts || (stats.typeCounts = {});
      if (d.type && d.type !== 'land') tc[d.type] = (tc[d.type] || 0) + 1;
      if (MR.hasCardType && MR.hasCardType(d, 'artifact') && d.type !== 'artifact') tc.artifact = (tc.artifact || 0) + 1;
      if (MR.hasCardType && MR.hasCardType(d, 'enchantment') && d.type !== 'enchantment') tc.enchantment = (tc.enchantment || 0) + 1;
      const subs = d.sub || d.types || [];
      if (subs.length) {
        const sc = stats.subtypeCounts || (stats.subtypeCounts = {});
        for (const sub of subs) if (sub) sc[sub] = (sc[sub] || 0) + 1;
      }
      if (!ev.land && d.type !== 'land') {
        if (stats.turnCastTurn !== this.s.turn) { stats.turnCastTurn = this.s.turn; stats.turnCastCount = 0; }
        stats.turnCastCount = (stats.turnCastCount || 0) + 1;
        stats.maxTurnCasts = Math.max(stats.maxTurnCasts || 0, stats.turnCastCount);
      }
    }
    return res;
  };

  // Algunas fuentes son pérdida de vidas. Solo el daño de jugador acreditado al
  // aventurero se registra como daño infligido, sin autodaño enemigo.
  const damage = P.damageToPlayer, check = P.sba;
  P.damageToPlayer = function (target, amount, source, ...rest) {
    const before = this.P(target).life;
    const result = damage.call(this, target, amount, source, ...rest);
    if (target === 1 && source === 0) {
      const dealt = Math.max(0, before - this.P(target).life);
      const stats = ensureRecords(this);
      stats.damage = (stats.damage || 0) + dealt;
      stats.bestHit = Math.max(stats.bestHit || 0, dealt);
    }
    return result;
  };
  P.observeRunBoard = function () {
    const stats = ensureRecords(this);
    const creatures = this.creatures(0);
    stats.widest = Math.max(stats.widest || 0, creatures.length);
    stats.maxGrave = Math.max(stats.maxGrave || 0, (this.P(0).grave || []).length);
    for (const card of creatures) {
      const { p, t } = this.stats(card);
      if (t <= 0) continue;
      const d = CARDS[card.id] || {};
      const baseP = Number(d.p) || 0, baseT = Number(d.t) || 0;
      const boost = Math.max(0, p - baseP) + Math.max(0, t - baseT);
      stats.maxStat = Math.max(stats.maxStat || 0, p, t);
      stats.maxBoost = Math.max(stats.maxBoost || 0, boost);
      const best = stats.largest;
      if (!best || p + t > best.p + best.t || (p + t === best.p + best.t && p > best.p)) {
        stats.largest = { id: card.id, name: card.cpName24 || d.name, p, t };
      }
    }
  };
  P.sba = function () {
    this.observeRunBoard();
    return check.call(this);
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
