/* Cláusulas cotejadas en la revisión de cartas v0.2.47. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  for (const id of ['mox41_infernal_grasp', 'mox41b_c20_infernal_grasp', 'mox41b_terminate', 'mox41_c10_hero_s_downfall']) C[id].tg = 'c';
  C.mox41b_terminate.fx = [{ k: 'destroy', w: 't', noRegen: true }];
  C.mox41_c13_sign_in_blood.tg = 'player';
  C.mox41_c13_sign_in_blood.text = C.mox41_c13_sign_in_blood.tx = 'El jugador objetivo roba dos cartas y pierde 2 vidas.';
  C.mox41_c13_sign_in_blood.fx = [{ k: 'tribal', a: 'signInBlood' }];
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
