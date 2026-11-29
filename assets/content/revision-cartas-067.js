/* Revisión individual de cartas — Lote v0.2.67 (cierre C5 50/50 + primeras 5 de C6) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  /* 6 (C5). Flaming Tyrannosaurus (c5_050): el contador +1/+1 depende de resolver el disparo Paradox (si se contrarresta por Rebatir, no pone contador, CR 702.21a) */
  if (C.c5_050 && C.c5_050.mech && Array.isArray(C.c5_050.mech.on)) {
    for (const trig of C.c5_050.mech.on) {
      if (trig.when === 'castNotFromHand') {
        trig.ops = [
          {
            k: 'mech',
            a: 'c5Target',
            tg: 'any',
            then: [
              { k: 'mech', a: 'c5Damage', n: 3 },
              { k: 'ctr', w: 'self', n: 1 }
            ]
          }
        ];
      }
    }
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
