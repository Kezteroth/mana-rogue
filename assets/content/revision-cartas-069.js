/* Revisión individual de cartas — Lote v0.2.69 (cierre C6 50/50 + primeras 8 de C7) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  /* 19 (C7). Agent of Atlas (c7_002): Prowess real al lanzar hechizos no de criatura */
  if (C.c7_002 && C.c7_002.mech) {
    delete C.c7_002.mech.on;
    C.c7_002.mech.prowess69 = true;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
