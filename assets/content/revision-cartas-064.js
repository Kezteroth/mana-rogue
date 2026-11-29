/* Revisión individual de cartas — Lote v0.2.64 (23 últimas de C3: cierre 50/50 + 2 primeras de C4) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 2 (C3). Dynamite Diver — al morir hace 1 daño a cualquier objetivo con soporte de Rebatir */
  patch('c24_060', d => {
    if (d.mech && Array.isArray(d.mech.on)) {
      for (const trig of d.mech.on) {
        if (trig.when === 'dies') {
          trig.ops = [{ k: 'mech', a: 'l64DiverTarget' }];
        }
      }
    }
  });

  /* 4 (C3). Golem Foundry — quitar 3 contadores de carga es coste de activación (no se duplica al copiar) */
  patch('c24_064', d => {
    if (d.mech && Array.isArray(d.mech.abilities) && d.mech.abilities[0]) {
      d.mech.abilities[0].costRemoveCharge64 = 3;
      d.mech.abilities[0].ops = [{ k: 'mech', a: 'cpTokens', token: 'golem' }];
    }
  });

  /* 6 (C3). Rimefire Torque — quitar 3 contadores de carga es coste de activación (no se duplica al copiar) */
  patch('c24_068', d => {
    if (d.mech && Array.isArray(d.mech.abilities) && d.mech.abilities[0]) {
      d.mech.abilities[0].costRemoveCharge64 = 3;
      d.mech.abilities[0].ops = [{ k: 'mech', a: 'cpCopyNext' }];
    }
  });

  /* 8 (C3). Sky Cycle — ETB hace 2×Vehículos daños a hasta una criatura con soporte de Rebatir */
  patch('c24_070', d => {
    if (d.mech && Array.isArray(d.mech.on)) {
      for (const trig of d.mech.on) {
        if (trig.when === 'enter') {
          trig.ops = [{ k: 'mech', a: 'l64SkyCycleTarget' }];
        }
      }
    }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
