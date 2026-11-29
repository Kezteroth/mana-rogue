/* Reglas de las impresiones del lote de cementerio. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const op = (a, extra) => ({ k: 'mech', a, ...extra });
  const ability = (cost, label, action, extra) => ({ cost, label, grave55: action, ...extra });

  C.mox41_prized_amalgam.mech = { amalgam55: true };
  Object.assign(C.c35_scarab_god, {
    upkeep: [op('scarabUpkeep55')],
    mech: { scarab55: true },
    col: { ...C.c35_scarab_god.col, abilities: [ability('2MN', 'Exilia una criatura de un cementerio y copia como Zombi 4/4', 'scarab')] }
  });
  delete C.mtg_cemetery_reaper.activated;
  C.mtg_cemetery_reaper.col = { ...C.mtg_cemetery_reaper.col,
    abilities: [ability('2N', 'Gira y exilia una criatura de un cementerio para crear un Zombi', 'reaper', { tap: true })]
  };
  C.mox41_ghoulcaller_gisa.mech = { act: [{
    cost: 'N', tap: true, sacrifice53: 'other', useSacrificePower: true,
    label: 'Sacrifica otra criatura y crea tantos Zombis como su fuerza',
    ops: [op('gisaTokens55')]
  }] };
  C.mox41_c10_rooftop_storm.mech = { rooftop55: true };
  C.mox41_overcharged_amalgam.etb = [op('exploit55')];
  C.mox41_c10_necroduality.mech = { necro55: true };
  Object.assign(C.mox41_c10_gisa_the_hellraiser, {
    etb: null, col: { ...C.mox41_c10_gisa_the_hellraiser.col, ward: { mana: 2, life: 2 } },
    mech: { gisa55: true }
  });
  C.mox41_cursecloth_wrappings.mech = { lordAll: { sub: 'Zombi', p: 1, t: 1 } };
  C.mox41_cursecloth_wrappings.col = { ...C.mox41_cursecloth_wrappings.col,
    abilities: [ability('', 'Gira para conceder Embalsamar a una criatura de tu cementerio', 'wrappings', { tap: true })]
  };
  delete C.c21_evolving_wilds.mech.mana;
  Object.assign(C.mox41b_c21_graveshifter, { changeling: true, types: ['Cambiaformas'], sub: 'Cambiaformas' });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
