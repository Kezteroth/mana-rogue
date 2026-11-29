/* Reglas comprobadas para las cartas de fichas de la v0.2.51. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const revision = a => ({ k: 'revision', a });
  C.mox41_c9_hop_to_it.text = C.mox41_c9_hop_to_it.tx = 'Crea tres fichas de criatura Conejo blancas 1/1.';
  C.mox41_c9_hop_to_it.fx = [{ k: 'token', id: 'b3t_rabbit', n: 3 }];
  const storm = C.mox41_c14_stormsplitter;
  storm.text = storm.tx = 'Prisa. Cuando lanzas un instantáneo o conjuro, crea una ficha que copia esta criatura. Exilia esa ficha al comienzo del próximo paso final.';
  delete storm.mech.spellTok35;
  storm.mech.stormsplitter51 = true;

  const preacher = C.mox41_c13_preacher_of_the_schism;
  preacher.text = preacher.tx = 'Toque mortal. Cuando ataca al jugador con más vidas o empatado por más vidas, crea una ficha de Vampiro blanca 1/1 con vínculo vital. Si tú tienes más vidas o estás empatado, roba una carta y pierde una vida.';
  preacher.mech = { ...preacher.mech, preacher51: true };
  preacher.atk = [revision('preacher')];

  C.mox41_c9_leonin_warleader.text = C.mox41_c9_leonin_warleader.tx =
    'Cuando ataca, crea dos fichas de Gato blancas 1/1 con vínculo vital que entran giradas y atacando.';
  C.mox41_c9_leonin_warleader.atk = [revision('leoninCats')];
  C.mox41_empty_the_warrens.mech = { ...C.mox41_empty_the_warrens.mech, storm51: true };
  C.mox41_empty_the_warrens.fx = [{ k: 'token', id: 'ct_goblin', n: 2 }];
  C.mox41_subterranean_tremors.fx = [revision('subterraneanTremors')];
  C.mox41b_martial_coup.fx = [revision('martialCoup')];
  C.mox41b_secure_the_wastes.fx = [revision('secureWastes')];

  const vigor = C.mox41_primal_vigor;
  vigor.st = { primalVigor51: true };
  delete vigor.mech.tokenMult35;
  C.col_msh_7.typeCycle = { cost: '2', label: 'Ciclo de tierra básica' };
  C.mox41b_generous_ent.typeCycle = { cost: '1', types: ['Forest'], label: 'Ciclo de Bosque' };
  C.mox41_c9_cat_collector.text = C.mox41_c9_cat_collector.tx;
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
