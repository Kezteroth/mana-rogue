/* Mana Rogue v0.2.92 — Caché de consulta del motor (rendimiento, sobre todo en Rush).
 *
 * Problema medido: ~20 módulos de lote envuelven P.stats() por encima de engine-consultas.js, y cada capa vuelve a
 * llamar a sources() y blanked(), que recorren todo el campo. Una sola llamada externa a stats() producía ~10
 * sources() y ~225 blanked() en Rush (150 en clásico): coste cuadrático en permanentes.
 *
 * Solución: mientras dura una llamada EXTERNA a stats(), kw() o blanked() —consultas de solo lectura— se memoriza
 * blanked(c) por objeto de permanente y sources(i) por jugador. Al salir de la consulta la caché se descarta, así
 * que nunca sobrevive a un cambio de estado. No escribe nada en this.s: guardado y Duel.restore no cambian.
 *
 * ORDEN DE CARGA: este archivo debe ser la ÚLTIMA envoltura de stats/kw/blanked/sources. Va en assets/index.html
 * inmediatamente antes de run.js (después de engine-fx-070.js). Los engine-lote-NNN.js nuevos se siguen
 * registrando antes de engine-fx-070.js, como indica AGENTS.md. tests/test_rendimiento_092.cjs lo comprueba.
 *
 * Desactivar (pruebas de equivalencia): MR.QUERY_CACHE = false.
 */
(function (MR) {
  'use strict';
  const { Duel } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const B = { stats: P.stats, kw: P.kw, blanked: P.blanked, sources: P.sources };
  if (MR.QUERY_CACHE === undefined) MR.QUERY_CACHE = true;

  // Abre un ámbito de consulta si no hay uno abierto. Devuelve true si esta llamada es la dueña del ámbito.
  function open(g) {
    if (g._qc092 || MR.QUERY_CACHE === false) return false;
    g._qc092 = { blanked: new Map(), sources: [null, null], inBlanked: 0 };
    return true;
  }

  P.stats = function () {
    const own = open(this);
    try { return B.stats.apply(this, arguments); } finally { if (own) this._qc092 = null; }
  };

  P.kw = function () {
    const own = open(this);
    try { return B.kw.apply(this, arguments); } finally { if (own) this._qc092 = null; }
  };

  /* blanked() anidado dentro de otro blanked() (p. ej. la guarda de The Wondrous Wasp en engine-heroes-034.js)
   * puede devolver un valor provisional: esos resultados no se memorizan. */
  P.blanked = function (c) {
    const own = open(this), q = this._qc092;
    try {
      if (!q || !c || q.inBlanked) {
        if (q) q.inBlanked++;
        try { return B.blanked.call(this, c); } finally { if (q) q.inBlanked--; }
      }
      let r = q.blanked.get(c);
      if (r === undefined) {
        q.inBlanked++;
        try { r = B.blanked.call(this, c); } finally { q.inBlanked--; }
        q.blanked.set(c, r);
      }
      return r;
    } finally { if (own) this._qc092 = null; }
  };

  /* sources() solo se memoriza dentro de un ámbito ya abierto; siempre se devuelve una copia del arreglo. */
  P.sources = function (i) {
    const q = this._qc092;
    if (!q || q.inBlanked || (i !== 0 && i !== 1)) return B.sources.call(this, i);
    let r = q.sources[i];
    if (!r) { r = B.sources.call(this, i); q.sources[i] = r.slice(); return r; }
    return r.slice();
  };

  MR.rendimiento092 = { base: B };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
