/* Mana Rogue — causa de cada salida del campo, para que la interfaz elija la animación (0.2.23).
 *
 * No cambia ninguna regla: solo añade el campo `cause` a los eventos que ya emite el motor.
 *   die   → cause: 'creature'  la mató el daño de una criatura (combate o lucha)            → se quiebra
 *                  'damage'    la mató daño que no es de combate (hechizo, habilidad, ping)  → explota
 *                  'destroy'   destrucción sin daño letal, sacrificio, resistencia 0…        → se desintegra
 *   exile → la interfaz la anima siempre como un agujero negro.
 *
 * Se carga la última de las capas del motor (después de engine-cartas-022.js) para ver todos los golpes.
 */
(function (MR) {
  'use strict';
  const C = MR.CARDS, P = MR.Duel.prototype;
  const B = {}; for (const k of ['emit', 'hurt', 'die']) B[k] = P[k];

  /* «strikes» se emite justo antes de que el combate o una lucha hagan daño: esos golpes son de criatura. */
  P.emit = function (e) {
    if (e && e.t === 'strikes') {
      const m = this._avStruck || (this._avStruck = new Map());
      for (const h of e.hits || []) if (h.to != null) m.set(h.to, (m.get(h.to) || 0) + 1);
    }
    if (e && e.t === 'die' && this._avCause && this._avCause.has(e.uid) && e.cause == null) e.cause = this._avCause.get(e.uid);
    return B.emit.call(this, e);
  };

  P.hurt = function (c, n, dt, pl, source) {
    let byCreature = false;
    const m = this._avStruck;
    if (c && m && m.get(c.uid) > 0) { byCreature = true; const k = m.get(c.uid) - 1; if (k > 0) m.set(c.uid, k); else m.delete(c.uid); }
    if (!byCreature && source && C[source.id] && this.current && this.current(source) && this.isCreature(source) && this.s.phase === 'combat') byCreature = true;
    const r = B.hurt.call(this, c, n, dt, pl, source);
    if (c && n > 0) c.hitBy = { kind: byCreature ? 'creature' : 'damage', turn: this.s.turn };
    return r;
  };

  P.die = function (list) {
    const cause = this._avCause || (this._avCause = new Map());
    for (const c of list || []) {
      if (!c || cause.has(c.uid)) continue;
      let k = 'destroy';
      try {
        const lethal = (c.damage || 0) > 0 && (c.dt || (this.isCreature(c) && c.damage >= this.stats(c).t));
        if (lethal && c.hitBy && c.hitBy.turn === this.s.turn) k = c.hitBy.kind;
      } catch (e) { /* carta ya fuera del campo */ }
      cause.set(c.uid, k);
    }
    const outer = !this._avDieDepth; this._avDieDepth = (this._avDieDepth || 0) + 1;
    try { return B.die.call(this, list); }
    finally { this._avDieDepth--; if (outer) { this._avCause = null; this._avStruck = null; } }
  };

  MR.CAUSAS = true;
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
