/* Datos de las cartas del segundo lote del sobre de Disa. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const op = a => ({ k: 'mech', a });
  Object.assign(C.c21_putrefy, {
    mech: {}, tg: 'artifact_creature', fx: [{ k: 'destroy', w: 't', noRegen: true }]
  });
  Object.assign(C.mox41b_c21_garruk_s_uprising, {
    etb: null, mech: { uprising56: true }
  });
  Object.assign(C.mox41b_stitch_together, { tg: 'grave', fx: [op('stitchTogether56')] });
  for (const id of ['c21_terramorphic_expanse', 'c21_fabled_passage']) delete C[id].mech.mana;
  Object.assign(C.c21_riveteers_overlook, { el: '', mech: { noMana: true } });
  C.c21_rhythm_wild.mech = { rhythm56: true };
  C.c21_altar_goyf.cardTypes = ['artifact', 'kindred'];
  Object.assign(C.mox41b_c21_sizzling_changeling, { types: ['Cambiaformas'], sub: 'Cambiaformas', changeling: true });
  C.c21_selvala.b1 = {};
  C.c21_selvala.mech = { selvala56: true };
  Object.assign(C.c21_selvala, {
    printing: { set: 'M3C', number: '246', foil: false },
    scryfallId: '819f30d8-6277-4811-b2c9-f78bc8f86fe7',
    sourceUrl: 'https://scryfall.com/card/m3c/246/selvala-heart-of-the-wilds',
    artist: 'Tyler Jacobson'
  });
  C.c21_selvala.col.abilities[0].isMana = true;
  C.mox41b_c21_ignoble_hierarch.col = { abilities: [{
    kind: 'floatIgnoble56', label: 'Girar · Agrega {B}, {R} o {G}', cost: '', tap: true, isMana: true
  }] };
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
