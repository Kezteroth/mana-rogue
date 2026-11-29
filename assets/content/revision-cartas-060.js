/* Revisión individual de cartas — Lote v0.2.60 (25 últimas cartas pendientes de C1: cierre 50/50) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 3 (C1). Too Evil to Stay Dead — comprueba objetivo legal y Trabajo en equipo 4 real */
  patch('c1_091', d => {
    d.mech = { tooEvil60: true };
    delete d.ops;
    d.fx = [{ k: 'mech', a: 'l60TooEvil' }];
  });

  /* 5 (C1). Bullseye, Death Dealer — coste opcional/activado antes de objetivo + Rebatir */
  patch('c1_007', d => {
    d.etb = [{ k: 'mech', a: 'l60BullseyeEtb' }];
    d.mech = { bullseye60: true };
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [
        {
          cost: '3',
          tap: true,
          kind: 'l60BullseyeAct',
          label: '{3}, {T}, Sacrificar artefacto o descartar no-tierra: 2 daños',
          text: '{3}, {T}, Sacrificar un artefacto o descartar una carta que no sea tierra: Bullseye hace 2 daños a cualquier objetivo.'
        }
      ]
    };
  });

  /* 7 (C1). Reanimate — exige criatura objetivo en algún cementerio antes de lanzar */
  patch('mox41_reanimate', d => {
    d.mech = Object.assign({}, d.mech || {}, { reanimate60: true });
  });

  /* 8 (C1). Lethal Scheme — Convocar real (coloreado/genérico) + confabular por convocante */
  patch('mox41_c1_lethal_scheme', d => {
    d.tg = 'c';
    d.mech = { lethalScheme60: true };
    delete d.ops;
    d.fx = [{ k: 'mech', a: 'l60LethalScheme' }];
  });

  /* 11 (C1). Norman Osborn // Green Goblin — confabula al infligir daño de combate a un jugador */
  patch('c1_070', d => {
    d.mech = Object.assign({}, d.mech || {}, { norman60: true });
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
