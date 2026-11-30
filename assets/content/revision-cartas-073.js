/* Revisión individual de cartas — Lote v0.2.73 */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  /* Dwarven Mattock (mox41_dwarven_mattock, C12): «Equipped creature gets +2/+2 and has ward {1}. Equip {3}».
   * La versión actual daba +2/+2 pero no la protección {1} (wardFor solo lee el equipo del bloque b1).
   * Se conserva su efecto al entrar (equipar a un Enano propio) y el equipo pasa al bloque b1 con ward 1. */
  const m = C.mox41_dwarven_mattock;
  if (m) {
    m.b1 = Object.assign({}, m.b1, { equip: { cost: 3, p: 2, t: 2, ward: 1 } });
    if (m.mech) delete m.mech.equip;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
