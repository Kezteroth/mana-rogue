/* Revisión individual de cartas — Lote v0.2.61 (3 últimas de C1: cierre 50/50 + 22 primeras de C2) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 1 (C1). Doom's Time Platform — objetivo obligatorio si existe y lanzamiento opcional al retirar el último contador */
  patch('mox41_doom_s_time_platform', d => {
    d.tx = 'Siempre que ataques, exilia la carta que no sea tierra objetivo de tu cementerio con dos contadores de tiempo sobre ella. Si no tiene suspender, gana suspender (al comienzo de tu mantenimiento, quita un contador de tiempo; cuando quites el último, puedes lanzarla sin pagar su coste de maná; si es criatura, tiene prisa).';
    d.text = d.tx;
  });

  /* 22 (C2). Mirage Mirror — restringe explícitamente el objetivo a artefacto, criatura, encantamiento o tierra */
  patch('c24_029', d => {
    if (d.mech && Array.isArray(d.mech.abilities) && d.mech.abilities[0]) {
      d.mech.abilities[0].filter24 = {
        or: [
          { type: 'artifact' },
          { type: 'creature' },
          { type: 'enchantment' },
          { type: 'land' }
        ]
      };
    }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
