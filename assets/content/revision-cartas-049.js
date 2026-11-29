/* Cartas revisadas en la v0.2.49. Conserva los IDs y sus impresiones. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const effect = (a, settings) => ({ k: 'revision', a, ...settings });
  function update(id, text, fx) {
    Object.assign(C[id], { text, tx: text, fx });
  }

  const rocks = ['c1_084', 'c1_085', 'c24_045', 'c7_045', 'c7_047', 'c24_003', 'c24_004', 'c24_042',
    'c24_062', 'mox41_charcoal_diamond', 'c24_049', 'c24_050', 'c24_051', 'c24_061', 'c7_012', 'c35_chromatic_lantern'];
  for (const id of rocks) C[id].manualDeviceMana = true;
  for (const [id, colors] of [['c1_084', 'CMN'], ['c1_085', 'CNF']]) {
    const { mana, ...rest } = C[id].mech;
    C[id].mech = { ...rest, deviceMana: { colors, pain: true } };
  }

  update('c24_101', 'Roba tres cartas. Después descarta dos cartas, a menos que elijas descartar una carta de artefacto.',
    [{ k: 'draw', n: 3 }, effect('thirst')]);
  update('mox41_c14_brainstorm', 'Roba tres cartas. Pon dos cartas de tu mano en la parte superior de tu biblioteca en el orden que quieras.',
    [{ k: 'draw', n: 3 }, effect('brainstorm')]);
  update('mox41_c14_frantic_search', 'Roba dos cartas y descarta dos. Endereza hasta tres tierras.',
    [{ k: 'draw', n: 2 }, { k: 'mech', a: 'c35Discard' }, { k: 'mech', a: 'c35Discard' }, effect('untapLands', { limit: 3 })]);
  update('mox41_rapid_hybridization', 'Destruye la criatura objetivo. No puede ser regenerada. Su controlador crea una ficha de criatura Rana Lagarto verde 3/3.',
    [effect('destroyAndToken', { id: 'mox41_tok_frog_lizard', noRegen: true })]);
  update('mox41_resculpt', 'Exilia el artefacto o criatura objetivo. Su controlador crea una ficha de criatura Elemental azul y roja 4/4.',
    [effect('exileAndToken', { id: 'mox41_tok_elem44' })]);
  update('mox41_compelling_deterrence', 'Devuelve el permanente objetivo que no sea tierra a la mano de su propietario. Después ese jugador descarta una carta si tú controlas un Zombi.',
    [effect('compellingDeterrence')]);
  for (const id of ['mox41_tok_frog_lizard', 'mox41_tok_elem44']) C[id].faceKind = 'token-summary';
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
