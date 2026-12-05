/* Mana Rogue v0.2.93 — Fase 1 del plan de ruta Rush: errores críticos del motor y de la IA.
 *
 * 1.2 Vinebred Brawler («debe ser bloqueada si es posible», mech.l86MustBeBlocked, engine-lote-086.js):
 *     AI.chooseBlocks no conocía la obligación y declareBlockers rechazaba su bloqueo, así que el duelo se trababa
 *     (y el rescate de la interfaz, declareBlockers(1, {}), también era ilegal). AI.legalBlocks(g, i, map) completa
 *     cualquier mapa de bloqueos con los bloqueos obligatorios; AI.chooseBlocks y recoverAI (ui-duel.js) lo usan.
 * 1.3 Turnos propios: g.s.turn cuenta los turnos de ambos jugadores. observeRunBoard guarda en s.runRecords quién
 *     empezó (first) para que Run.ownTurns (run-expediciones-20.js) cuente solo los turnos del jugador.
 * 1.4 La IA proponía jugar cartas que el motor rechaza («Acción ilegal … play … targets []»): AI.apply marca esa
 *     carta como no jugable durante el resto del turno y AI.next ya no la vuelve a proponer. La causa encontrada
 *     (pago con Fanatic of Rhonas) se corrige en 1.5c; la marca queda como red de seguridad.
 * 1.5 «reading 'field'»: daño de Electro sin jugador durante el combate (a), operación suelta de Glóin tras
 *     Rebatir (b) y desglose de maná de Fanatic of Rhonas en el pago interno (c).
 *
 * Todo lo que se guarda es JSON (s.runRecords.first, s.aiSkipPlay093) y sobrevive a Duel.restore.
 */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C, AI } = MR;
  if (!Duel || !Duel.prototype || !AI) return;
  const P = Duel.prototype;
  const F = d => (MR.fxData ? MR.fxData(d) : ((d && d.mech) || {}));
  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));

  /* ── 1.2 Bloqueos obligatorios ─────────────────────────────────────────────────────────── */
  const mustBeBlocked = (g, a) => !!(a && C[a.id] && F(C[a.id]).l86MustBeBlocked && !isBlanked(g, a));

  /* Devuelve un mapa { atacante: [bloqueadores] } legal según la regla de engine-lote-086: cada atacante que
   * «debe ser bloqueado» recibe un bloqueador si alguna criatura puede bloquearlo y no está ya bloqueando a otro
   * atacante obligatorio. Prefiere un bloqueador libre; si no hay, retira uno de un atacante normal.
   * Entre los candidatos elige el que sobrevive y el de menor valor. No toca el mapa recibido. */
  function legalBlocks(g, i, map) {
    const s = g.s, out = {};
    for (const [k, bs] of Object.entries(map || {})) if (Array.isArray(bs) && bs.length) out[k] = bs.slice();
    if (!s || !Array.isArray(s.attackers)) return out;
    const owner = () => {
      const o = {};
      for (const [k, bs] of Object.entries(out)) for (const bu of bs) o[bu] = +k;
      return o;
    };
    const score = (a, b) => {
      let r = { kills: false, dies: false };
      try { if (AI.duel) r = AI.duel(g, a, b) || r; } catch (e) { /* valoración opcional */ }
      const val = AI.val ? AI.val(g, b) : 0;
      return (r.kills ? 1000 : 0) - (r.dies ? 100 : 0) + val;   // menor es mejor: sobrevive, mata, vale poco
    };
    for (const au of s.attackers) {
      const a = g.find(au);
      if (!mustBeBlocked(g, a) || (out[au] && out[au].length)) continue;
      const capable = g.creatures(i).filter(b => !b.tapped && !g.kw(b, 'decay') && g.canBlock(b, a));
      if (!capable.length) continue;
      const own = owner();
      const free = capable.filter(b => own[b.uid] == null);
      const stealable = capable.filter(b => own[b.uid] != null && !mustBeBlocked(g, g.find(own[b.uid])));
      const pool = (free.length ? free : stealable).sort((x, y) => score(a, x) - score(a, y));
      if (!pool.length) continue;                       // todos bloquean ya a otro atacante obligatorio: legal
      const need = g.kw(a, 'menace') ? 2 : 1;
      const picked = pool.slice(0, need);
      for (const b of picked) {
        const prev = own[b.uid];
        if (prev == null) continue;
        out[prev] = out[prev].filter(x => x !== b.uid);
        const pa = g.find(prev);
        if (!out[prev].length || (pa && g.kw(pa, 'menace') && out[prev].length < 2)) delete out[prev];
      }
      out[au] = picked.map(b => b.uid);
    }
    return out;
  }
  AI.legalBlocks = legalBlocks;

  const prevChooseBlocks = AI.chooseBlocks;
  AI.chooseBlocks = function (g, i) {
    const map = prevChooseBlocks.apply(this, arguments);
    return legalBlocks(g, i, map);
  };

  /* ── 1.3 Quién empezó el duelo (para contar turnos propios) ─────────────────────────────── */
  if (typeof P.observeRunBoard === 'function') {
    const prevObserve = P.observeRunBoard;
    P.observeRunBoard = function () {
      const r = prevObserve.apply(this, arguments);
      const rec = this.s && this.s.runRecords;
      if (rec && rec.first == null && this.s.first != null) rec.first = this.s.first;
      return r;
    };
  }

  /* ── 1.4 La IA no insiste con una carta que el motor rechaza ──────────────────────────────── */
  const prevApply = AI.apply, prevNext = AI.next;
  const skipped = g => {
    const sk = g && g.s && g.s.aiSkipPlay093;
    return sk && sk.turn === g.s.turn ? sk.uids : [];
  };
  /* Propuesta de AI.next sin las cartas rechazadas este turno: se apartan de la mano mientras la IA decide
   * y se devuelven a su posición original (orden de la mano intacto). */
  function nextWithout(self, args, g, i) {
    const skip = skipped(g);
    if (!skip.length) return prevNext.apply(self, args);
    const hand = g.P(i).hand, hidden = [];
    for (let k = 0; k < hand.length; k++) if (skip.includes(hand[k].uid)) hidden.push([k, hand[k]]);
    for (let k = hidden.length - 1; k >= 0; k--) hand.splice(hidden[k][0], 1);
    try { return prevNext.apply(self, args); }
    finally { for (const [k, c] of hidden) hand.splice(k, 0, c); }
  }
  AI.next = function (g, i) { return nextWithout(this, arguments, g, i); };
  /* Si el motor rechaza una carta, se marca para el resto del turno y se aplica la siguiente mejor acción
   * (como mucho una vez por carta de la mano). Antes: simulate() lanzaba «Acción ilegal» y la interfaz repetía
   * la misma propuesta hasta 25 veces antes de recoverAI. */
  AI.apply = function (g, i, a) {
    if (prevApply.apply(this, arguments)) return true;
    // La acción terminó el duelo a mitad (p. ej. un disparo al atacar deja al rival sin vidas): el motor devuelve
    // false porque la partida ya acabó, pero no es una jugada ilegal.
    if (g && g.s && g.s.winner !== null && g.s.phase === 'over') return true;
    if (!a || a.type !== 'play' || a.uid == null || !g || !g.s || !g.P(i)) return false;
    let sk = g.s.aiSkipPlay093;
    if (!sk || sk.turn !== g.s.turn) sk = g.s.aiSkipPlay093 = { turn: g.s.turn, uids: [] };
    if (sk.uids.includes(a.uid) || sk.uids.length > g.P(i).hand.length + 2) return false;
    sk.uids.push(a.uid);
    const b = AI.next(g, i);
    if (!b || (b.type === 'play' && sk.uids.includes(b.uid))) return false;
    return AI.apply(g, i, b);
  };

  /* ── 1.5 Excepciones «Cannot read properties of undefined (reading 'field')» ─────────────── */
  const isPl = x => x === 0 || x === 1;

  /* a) Electro, Assaulting Battery muere en combate y su habilidad de «deja el campo» hace daño a un jugador
   *    mientras aún se resuelve el daño de combate (_b2Combat). La fuente es una referencia { uid, id, instance }
   *    sin jugador ni carta en el campo: no es daño de combate de una criatura aliada, así que no dispara
   *    «siempre que una criatura que controlas haga daño de combate a un jugador». */
  if (typeof P.avCombatHit === 'function') {
    const prevHit = P.avCombatHit;
    P.avCombatHit = function (atk) {
      if (!atk || !isPl(atk.pl)) return;
      return prevHit.apply(this, arguments);
    };
  }

  /* b) Glóin (engine-lote-081) encolaba tras pagar Rebatir la operación suelta { k, a, targetUid, goadPl } en
   *    lugar de una habilidad { pl, src, ops }: flush la trataba como habilidad sin jugador (1 - undefined) y,
   *    además, la incitación nunca se aplicaba. Se envuelve cualquier operación suelta de queuedOps. */
  const wrapQueued = (list, pl) => Array.isArray(list) ? list.map(t =>
    t && !Array.isArray(t.ops) && typeof t.k === 'string'
      ? { pl: isPl(t.goadPl) ? t.goadPl : pl, src: null, name: 'Efecto pendiente', ops: [t] }
      : t) : list;
  if (typeof P.offerWard === 'function') {
    const prevWard = P.offerWard;
    P.offerWard = function (pl, target, after) {
      if (after && after.kind === 'queuedOps') {
        after = Object.assign({}, after, { paid: wrapQueued(after.paid, pl), declined: wrapQueued(after.declined, pl) });
        return prevWard.call(this, pl, target, after);
      }
      return prevWard.apply(this, arguments);
    };
  }
  /* Red de seguridad: una habilidad en cola sin jugador válido no puede ofrecer respuesta (engine-cementerio-055). */
  if (typeof P.offerAbilityResponse55 === 'function') {
    const prevOffer = P.offerAbilityResponse55;
    P.offerAbilityResponse55 = function (t) {
      if (t && !isPl(t.pl)) return false;
      return prevOffer.apply(this, arguments);
    };
  }

  /* c) Fanatic of Rhonas (engine-lote-062) reparte su maná en entradas «cpMana:<uid>:k». P.pay (engine-artifices-024)
   *    paga esas entradas aparte y el resto con _cpSkipMana24 activo, pero el desglose del Fanatic seguía
   *    apareciendo en ese pago interno: pedía otra vez su maná, el pago fallaba y la IA veía «jugable» una carta
   *    que el motor rechazaba (p. ej. Altar of the Goyf). Con _cpSkipMana24 no se ofrece ninguna entrada cp*. */
  if (typeof P.manaSources === 'function') {
    const prevSources = P.manaSources;
    P.manaSources = function () {
      const out = prevSources.apply(this, arguments);
      if (!this._cpSkipMana24 || !Array.isArray(out)) return out;
      return out.filter(x => !(x && typeof x.uid === 'string' && /^cp(Mana|Improvise):/.test(x.uid)));
    };
  }

  MR.lote093 = { legalBlocks, mustBeBlocked, wrapQueued };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
