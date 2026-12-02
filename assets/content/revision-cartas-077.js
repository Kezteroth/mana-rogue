/* Parches de contenido para el Lote v0.2.77 (2 últimas cartas de C8: Ghalta + 23 primeras de C9: Arahbo).
 * Ajusta únicamente propiedades de las cartas auditadas conservando IDs y alias. */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  // 1 (C8). Lumbering Worldwagon (mox41_c8_lumbering_worldwagon): */4, Vehículo Tripular 4, ETB/ataque buscar básica opcional.
  if (C.mox41_c8_lumbering_worldwagon) {
    const d = C.mox41_c8_lumbering_worldwagon;
    d.p = 0;
    d.t = 4;
    delete d.atk;
    d.mech = { crew24: 4, worldwagon77: true };
    d.tx = 'La fuerza de este Vehículo es igual al número de tierras que controlas. Siempre que este Vehículo entre o ataque, puedes buscar en tu biblioteca una carta de tierra básica, ponerla en el campo de batalla girada y luego barajar. Tripular 4.';
    d.text = d.tx;
  }

  // 2 (C8). Radagast of Rhosgobel (mox41_radagast_of_rhosgobel): primer hechizo de criatura cada turno -{2} y con destello, respetando blanked.
  if (C.mox41_radagast_of_rhosgobel) {
    const d = C.mox41_radagast_of_rhosgobel;
    d.mech = { radagast77: true };
    d.tx = 'El primer hechizo de criatura que lances cada turno cuesta {2} menos lanzarlo y puedes lanzarlo como si tuviera la habilidad de destello.';
    d.text = d.tx;
  }

  // 5 (C9). Intangible Virtue (mox41_c9_intangible_virtue): migrar a st.anthem para respetar blanked.
  if (C.mox41_c9_intangible_virtue) {
    const d = C.mox41_c9_intangible_virtue;
    if (d.mech) delete d.mech.tokenLord35;
    d.st = Object.assign({}, d.st || {}, {
      anthem: { f: { token: true }, p: 1, t: 1, kw: ['vigilance'] }
    });
  }

  // 8 (C9). King of the Pride (mox41_c9_king_of_the_pride): migrar a st.anthem para respetar blanked.
  if (C.mox41_c9_king_of_the_pride) {
    const d = C.mox41_c9_king_of_the_pride;
    if (d.mech) delete d.mech.lord;
    d.st = Object.assign({}, d.st || {}, {
      anthem: { f: { sub: 'Gato', other: true }, p: 2, t: 1 }
    });
  }

  // 12 (C9). Hinterland Sanctifier (mox41_c9_hinterland_sanctifier): migrar a allyEtb para respetar blanked.
  if (C.mox41_c9_hinterland_sanctifier) {
    const d = C.mox41_c9_hinterland_sanctifier;
    if (d.mech) delete d.mech.soulWarden35;
    d.allyEtb = { f: { other: true }, ops: [{ k: 'gain', n: 1 }] };
  }

  // 16 (C9). Spiritcall Enthusiast // Scrollboost: preparado respeta blanked; Scrollboost respeta hexproof/shroud/ward.
  if (C.mox41_spiritcall_enthusiast) {
    const d = C.mox41_spiritcall_enthusiast;
    if (d.mech) delete d.mech.spiritcallPrep;
    d.mech = Object.assign({}, d.mech || {}, { spiritcallPrep77: true });
  }
  if (C.mox41_prep_scrollboost) {
    const d = C.mox41_prep_scrollboost;
    d.mech = Object.assign({}, d.mech || {}, { scrollboost77: true });
  }

  // 20 (C9). Hour of Reckoning (mox41_hour_of_reckoning): Convocar real girando criaturas + destruir respeta indestructible/regeneración.
  if (C.mox41_hour_of_reckoning) {
    const d = C.mox41_hour_of_reckoning;
    d.mech = { convoke77: true };
    d.tx = 'Convocar (Tus criaturas pueden ayudar a lanzar este hechizo. Cada criatura que gires mientras lo lanzas paga {1} o un maná de su color). Destruye todas las criaturas que no sean ficha.';
    d.text = d.tx;
  }

  // 21 (C9). Authority of the Consuls (mox41_c9_authority_of_the_consuls): migrar a authority77 para respetar blanked.
  if (C.mox41_c9_authority_of_the_consuls) {
    const d = C.mox41_c9_authority_of_the_consuls;
    if (d.mech) delete d.mech.authority35;
    d.mech = Object.assign({}, d.mech || {}, { authority77: true });
  }

  // 22 (C9). Brimaz, King of Oreskos (mox41_c9_brimaz_king_of_oreskos): legendario, ficha Gato Soldado 1/1 vigilancia al atacar y al bloquear.
  if (C.mox41_c9_brimaz_king_of_oreskos) {
    const d = C.mox41_c9_brimaz_king_of_oreskos;
    d.legendary = true;
    delete d.atk;
    d.mech = { brimaz77: true };
    d.tx = 'Vigilancia. Siempre que Brimaz ataque, crea una ficha de criatura Gato Soldado blanca 1/1 con vigilancia que está atacando. Siempre que Brimaz bloquee a una criatura, crea una ficha de criatura Gato Soldado blanca 1/1 con vigilancia que está bloqueando a esa criatura.';
    d.text = d.tx;
  }

  // 23 (C9). Jazal Goldmane (mox41_c9_jazal_goldmane): legendario + habilidad activada oficial.
  if (C.mox41_c9_jazal_goldmane) {
    C.mox41_c9_jazal_goldmane.legendary = true;
  }

  // 24 (C9). Felidar Retreat (mox41_c9_felidar_retreat): migrar a felidarRetreat77 para respetar blanked conservando c35_mox41_felidar.
  if (C.mox41_c9_felidar_retreat) {
    const d = C.mox41_c9_felidar_retreat;
    d.mech = Object.assign({}, d.mech || {});
    delete d.mech.felidarRetreat35;
    d.mech.felidarRetreat77 = true;
  }

  // 25 (C9). Adeline, Resplendent Cathar (c35_adeline_cathar): fuerza */4 respetando blanked (0/4) y ficha Humano 1/1 girada y atacando.
  if (C.c35_adeline_cathar) {
    const d = C.c35_adeline_cathar;
    d.p = 0;
    d.t = 4;
    d.mech = { adelinePower77: true, adelineAttack77: true };
    d.tx = 'Vigilancia. La fuerza de Adeline es igual al número de criaturas que controlas. Siempre que ataques, por cada oponente crea una ficha de criatura Humano blanca 1/1 girada y atacando a ese jugador.';
    d.text = d.tx;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
