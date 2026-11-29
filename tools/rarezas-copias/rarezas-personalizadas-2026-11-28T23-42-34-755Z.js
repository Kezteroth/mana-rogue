/* Rarezas personalizadas de los Sobres C.
 * GENERADO por tools/simulador-rarezas.cjs (botón «Aplicar al juego»). No lo edites a mano: usa el simulador.
 * Se carga después de todo el contenido y antes del motor (assets/index.html).
 * Para cada carta fija la rareza del sobre (rarities, la que usa MR.packRarity al abrir sobres) y la de la
 * propia carta (r / mythic). Si una carta aparece en varios sobres, su rareza de carta cambia en todos ellos.
 */
(function (MR) {
  'use strict';
  const RAREZAS = /*RAREZAS-INICIO*/{
  "c1": {
    "c1_053": "U",
    "mox41_c1_lethal_scheme": "U",
    "mox41_dark_deed": "U",
    "mox41_withering_torment": "C",
    "c1_080": "C",
    "c1_036": "C",
    "c1_045": "C",
    "c1_079": "C",
    "mox41_doom_s_time_platform": "U",
    "c1_033": "U",
    "c1_071": "U",
    "mox41_bedevil": "U",
    "c1_094": "U",
    "c1_081": "U",
    "c1_007": "C",
    "c1_073": "C"
  }
}/*RAREZAS-FIN*/;
  const NIVEL = { C: 1, U: 2, R: 3, M: 3 };
  for (const [pk, cartas] of Object.entries(RAREZAS)) {
    const sobre = MR.PACKS && MR.PACKS[pk];
    if (!sobre) continue;
    sobre.rarities = sobre.rarities || {};
    for (const [id, v] of Object.entries(cartas)) {
      const carta = MR.CARDS && MR.CARDS[id];
      if (!carta || !NIVEL[v]) continue;
      sobre.rarities[id] = v;
      carta.r = NIVEL[v];
      carta.mythic = v === 'M';
    }
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
