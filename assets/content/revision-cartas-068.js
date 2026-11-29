/* Revisión individual de cartas — Lote v0.2.68 (25 cartas de C6 · Capitán América) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  /* 7 (C6). Hawkeye, Master Marksman (c6_021): texto Oracle completo de Scryfall */
  if (C.c6_021) {
    const hawkeyeOracle =
      'Reach, first strike\n' +
      'Trick Arrows — Whenever Hawkeye becomes tapped, you may pay {1} up to three times. When you do, choose up to that many —\n' +
      '• Net — Target creature can\'t block this turn.\n' +
      '• Explosive — Hawkeye deals 2 damage to target player.\n' +
      '• Boomerang — Discard a card, then draw a card.';
    C.c6_021.tx = hawkeyeOracle;
    C.c6_021.oracle = hawkeyeOracle;
  }

  /* 9 (C6). Hero in Training (c6_023): alinear sourceUrl con impresión MSC/840 usada en printing/arte */
  if (C.c6_023) {
    C.c6_023.sourceUrl = 'https://scryfall.com/card/msc/840/hero-in-training';
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
