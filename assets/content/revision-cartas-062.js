/* Saneamiento v0.2.62: datos y ajustes de las 20 discrepancias detectadas sobre el lote v0.2.57. */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  // 5. Fanatic of Rhonas (+ ficha eternizada): exponer las dos habilidades de maná impresas
  const fanAbilities = [
    { kind: 'floatFanatic1_62', label: '{T}: Agrega {G}', cost: '', tap: true, isMana: true },
    { kind: 'floatFanatic4_62', label: 'Feroz · {T}: Agrega {G}{G}{G}{G} (fuerza 4+)', cost: '', tap: true, isMana: true, ferocious62: true }
  ];
  if (C.mox41b_c21_fanatic_of_rhonas) {
    C.mox41b_c21_fanatic_of_rhonas.col = { abilities: fanAbilities.map(a => ({ ...a })) };
  }
  if (C.c21t_fanatic_rhonas) {
    C.c21t_fanatic_rhonas.col = { abilities: fanAbilities.map(a => ({ ...a })) };
  }

  // 10. Tarmogoyf Nest: la habilidad pertenece a la tierra encantada (desactivar la del Aura)
  if (C.mox41b_c21_tarmogoyf_nest) {
    C.mox41b_c21_tarmogoyf_nest.mech.tarmogoyfNest62 = true;
  }

  // 21. Colossal Collision: resolución parcial CR 608.2b si uno de los objetivos deja de ser legal
  if (C.c22_colossal_collision) {
    C.c22_colossal_collision.mech = Object.assign({}, C.c22_colossal_collision.mech || {}, { partialResolve62: true });
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
