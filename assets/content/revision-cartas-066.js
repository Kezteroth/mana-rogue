/* Revisión individual de cartas — Lote v0.2.66 (siguientes 25 cartas de C5: Pantlaza) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function markReviewed(id) {
    return C[id] || null;
  }

  /* 4 (C5). Hulking Raptor — normaliza col.ward "2" -> { mana: 2 } */
  if (C.c5_015 && C.c5_015.col) {
    C.c5_015.col.ward = { mana: 2 };
  }

  /* Lote 066: las 25 cartas auditadas conservan sus definiciones, P/T, costes y fichas oficiales;
   * las correcciones de reglas (Dinosaur Egg, Hulking Raptor, Itzquinth, Otepec Huntmaster,
   * Raging Regisaur, Raging Swordtooth, Scion of Calamity y Sunfrill Imitator) residen en engine-lote-066.js. */
  [
    'mtg_descendants_path', 'mtg_dinosaur_egg', 'c5_012', 'c5_015',
    'mtg_itzquinth_firstborn_of_gishath', 'mtg_ixallis_lorekeeper', 'mtg_jungle_shrine',
    'c5_019', 'mtg_kinjallis_sunwing', 'c5_021', 'c5_022', 'c5_023', 'c5_025',
    'c5_026', 'c5_028', 'c5_029', 'c5_030', 'c5_032', 'c5_033',
    'mtg_savage_stomp', 'c5_036', 'c5_037', 'c5_038', 'c5_039', 'c5_040'
  ].forEach(markReviewed);
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
