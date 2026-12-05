/* Mana Rogue v0.2.97 — una sola expedición.
 * La antigua «Expedición Rush» pasa a llamarse solo «Expedición» y la clásica ya no se puede empezar
 * (las clásicas guardadas se pueden terminar). Aquí solo se quita «Rush» del texto de las cartas que lo nombraban
 * como modo de juego (Akroma's Will: «en 1v1 Rush sin comandante» → «en 1v1 sin comandante»).
 */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};
  const fix = s => (typeof s === 'string' ? s.replace(/\b1v1 Rush\b/g, '1v1') : s);
  for (const d of Object.values(C)) {
    if (!d) continue;
    if (typeof d.tx === 'string' && d.tx.includes('1v1 Rush')) d.tx = fix(d.tx);
    if (typeof d.text === 'string' && d.text.includes('1v1 Rush')) d.text = fix(d.text);
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
