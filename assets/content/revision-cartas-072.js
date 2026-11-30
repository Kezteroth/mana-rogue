/* Revisión individual de cartas — Lote v0.2.72 */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  /* Dragon Egg (mox41_dragon_egg, C11): al morir creaba la ficha bt_dragon («Escorpión Dragón» 4/4 con vuelo y prisa).
   * Oracle: «create a 2/2 red Dragon creature token with flying and "{R}: This token gets +1/+0 until end of turn."».
   * Esa ficha ya existe en el catálogo como upd022_dragon (Dragón 2/2, vuelo, {R}: +1/+0). */
  if (C.mox41_dragon_egg && C.upd022_dragon && C.upd022_dragon.token) {
    C.mox41_dragon_egg.dies = [{ k: 'token', id: 'upd022_dragon', n: 1 }];
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
