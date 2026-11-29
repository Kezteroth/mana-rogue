/* Revisión individual de cartas — Lote v0.2.65 (20 últimas de C4: cierre 50/50 + 5 primeras de C5) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 2 (C4). Iron Spider, Stark Upgrade — quitar dos contadores +1/+1 es coste de activación (no se duplica al copiar) */
  patch('c24_087', d => {
    if (d.mech && Array.isArray(d.mech.abilities) && d.mech.abilities[1]) {
      d.mech.abilities[1].costRemoveArtCounters65 = 2;
      d.mech.abilities[1].ops = [{ k: 'draw', n: 1 }];
    }
  });

  /* 11 (C4). Thought Monitor — restaura palabra clave faltante: volar (flying) */
  patch('c24_104', d => {
    d.kw = [...new Set((d.kw || []).concat('flying'))];
  });

  /* 18 (C4). Mm'menon, Uthros Exile — el disparo al entrar un artefacto respeta Rebatir al elegir objetivo */
  patch('c24_091', d => {
    if (d.mech && Array.isArray(d.mech.on)) {
      for (const trig of d.mech.on) {
        if (trig.when === 'permEnter') {
          trig.ops = [{ k: 'mech', a: 'l65MmExileTarget' }];
        }
      }
    }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
