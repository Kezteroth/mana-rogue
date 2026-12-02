/* Ajustes de definiciones para el Lote v0.2.83 (cierre C14 Vivi Ornitier, 25 cartas). */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 1. Third Path Iconoclast: ficha artefacto Soldado incoloro 1/1 (b3t_artsoldier). */
  patch('c35_third_path_icono', d => {
    d.mech = Object.assign({}, d.mech, { l83ThirdPathIcono: true });
    delete d.mech.spellTok35;
    d.tx = 'Siempre que lances un hechizo que no sea de criatura, crea una ficha de criatura artefacto Soldado incolora 1/1.';
    d.text = d.tx;
  });

  /* 2. Fiery Inscription: al entrar, el Anillo te tienta; 2 daños en instantáneo o conjuro. */
  patch('mox41_c14_fiery_inscription', d => {
    d.etb = [{ k: 'mech', a: 'tempt' }];
    d.mech = Object.assign({}, d.mech, { l83FieryInscription: true });
    delete d.mech.spellBurn35;
    d.tx = 'Cuando este encantamiento entre al campo de batalla, el Anillo te tienta. Siempre que lances un hechizo de instantáneo o conjuro, este encantamiento hace 2 puntos de daño a cada oponente.';
    d.text = d.tx;
  });

  /* 3. Stormcatch Mentor: quita 'haste' duplicado, destreza real (+1/+1) y reductor {1}. */
  patch('c35_stormcatch_mentor', d => {
    d.kw = ['haste'];
    d.mech = Object.assign({}, d.mech, { l83Prowess: true, l83SpellDiscount: 1 });
    delete d.mech.spellDiscount35;
    d.tx = 'Prisa, destreza. Los hechizos de instantáneo y conjuro que lances te cuestan {1} menos.';
    d.text = d.tx;
  });

  /* 4. Coruscation Mage y su ficha de Descendencia: respeta spellBurn35: 1 por compatibilidad con test_fichas_050.cjs,
   *    pero engine-lote-083 encola el disparo en pila respetando blanked y no copiando. */
  for (const id of ['mox41_c14_coruscation_mage', 'token_coruscation_mage']) {
    patch(id, d => {
      d.mech = Object.assign({}, d.mech, { l83Coruscation: true });
    });
  }

  /* 5. Harnesser of Storms: no criatura o Nutria, 1/turno por instancia, puedes exiliar y jugar este turno. */
  patch('mox41_c14_harnesser_of_storms', d => {
    d.mech = Object.assign({}, d.mech, { l83Harnesser: true });
    delete d.mech.harnesser35;
    d.tx = 'Siempre que lances un hechizo que no sea de criatura o un hechizo de Nutria, puedes exiliar la primera carta de tu biblioteca. Hasta el final del turno, puedes jugar esa carta. Esta habilidad solo se dispara una vez por turno.';
    d.text = d.tx;
  });

  /* 6. Fire Magic: Tiered ({0} / +{2} / +{5}) elegido al lanzar con reductores/coste real aplicado. */
  patch('mox41_fire_magic', d => {
    d.mech = Object.assign({}, d.mech, { l83FireMagic: true });
    d.fx = [{ k: 'mech', a: 'l83FireMagicResolve' }];
    d.tx = 'Escalonado (Elige un coste adicional.) • Fire — {0}: Fire Magic hace 1 daño a cada criatura. • Fira — {2}: hace 2 daños a cada criatura. • Firaga — {5}: hace 3 daños a cada criatura.';
    d.text = d.tx;
  });

  /* 7. Iguana Parrot: vuela, vigilancia, destreza en pila (respeta blanked y copias). */
  patch('mox41_iguana_parrot', d => {
    d.kw = ['flying', 'vigilance'];
    d.mech = Object.assign({}, d.mech, { l83Prowess: true });
    delete d.mech.prowess35;
    d.tx = 'Vuela, vigilancia, destreza.';
    d.text = d.tx;
  });

  /* 8. Prismari Charm: Vigilar 2 + robar, 1 daño a 1-2 objetivos cualesquiera, o devolver permanente no tierra. */
  patch('mox41_prismari_charm', d => {
    d.mech = Object.assign({}, d.mech, { l83PrismariCharm: true });
    d.fx = [{ k: 'mech', a: 'l83PrismariSurveilDraw' }];
    d.col = Object.assign({}, d.col, {
      modes: [
        { label: 'Vigilar 2 y luego robar 1 carta', score: 8, ops: [{ k: 'mech', a: 'l83PrismariSurveilDraw' }] },
        { label: '1 daño a uno o dos objetivos cualesquiera', score: 7, ops: [{ k: 'mech', a: 'l83PrismariPingResolve' }] },
        { label: 'Devolver permanente objetivo que no sea tierra a la mano de su propietario', target: 'nonland_perm', score: 9, ops: [{ k: 'bounce', w: 't' }] }
      ]
    });
    d.tx = 'Elige uno: • Vigila 2, luego roba una carta. • Prismari Charm hace 1 daño a uno o dos objetivos cualesquiera. • Devuelve el permanente objetivo que no sea tierra a la mano de su propietario.';
    d.text = d.tx;
  });

  /* 9. Muse Seeker: Opus comprueba maná gastado >= 5 al lanzar, no valor de maná impreso. */
  patch('mox41_muse_seeker', d => {
    d.mech = Object.assign({}, d.mech, { l83MuseSeeker: true });
    delete d.mech.museSeeker35;
    d.tx = 'Opus — Siempre que lances un hechizo de instantáneo o conjuro, roba una carta. Luego descarta una carta a menos que se hayan gastado cinco o más manás para lanzar ese hechizo.';
    d.text = d.tx;
  });

  /* 10. Goblin Glasswright // Craft with Pride: se mantiene comportamiento preparado/conjuro ya válido en base. */

  /* 11. Mizzix's Mastery: objetivo único en cementerio o Sobrecarga {5}{F}{F}{F}, lanza copias gratis, se exilia. */
  patch('mox41_mizzix_s_mastery', d => {
    d.mech = Object.assign({}, d.mech, { l83MizzixMastery: true });
    d.fx = [{ k: 'mech', a: 'l83MizzixResolve' }];
    d.tx = 'Exilia la carta objetivo de instantáneo o conjuro de tu cementerio. Por cada carta exiliada así, cópiala y puedes lanzar la copia sin pagar su coste de maná. Exilia Mizzix\'s Mastery. Sobrecarga {5}{F}{F}{F}.';
    d.text = d.tx;
  });

  /* 12. Archmage Emeritus: Magecraft (al lanzar o copiar instantáneo/conjuro). */
  patch('mox41_archmage_emeritus', d => {
    d.mech = Object.assign({}, d.mech, { l83Magecraft: 'draw' });
    delete d.mech.archmageEmeritus35;
    d.tx = 'Habilidad de mago — Siempre que lances o copies un hechizo de instantáneo o conjuro, roba una carta.';
    d.text = d.tx;
  });

  /* 13. Rionya, Fire Dancer: objetivo otra criatura al comienzo del combate, 1+N copias sin tope de 6, exilio al final. */
  patch('mox41_rionya_fire_dancer', d => {
    d.legendary = true;
    d.mech = Object.assign({}, d.mech, { l83Rionya: true });
    delete d.mech.rionya35;
    d.col = Object.assign({}, d.col, { combat: 'l83_rionya_combat' });
    d.tx = 'Al comienzo del combate en tu turno, crea X fichas que son copias de otra criatura objetivo que controlas, donde X es 1 más el número de instantáneos y conjuros que hayas lanzado este turno. Ganan prisa. Exílialas al comienzo del próximo paso final.';
    d.text = d.tx;
  });

  /* 14. Veyran, Voice of Duality: Magecraft +1/+1 (lanzar o copiar) y duplica disparadores en instantáneo/conjuro. */
  patch('c35_veyran', d => {
    d.legendary = true;
    d.mech = Object.assign({}, d.mech, { l83Veyran: true, l83Magecraft: 'veyranPump' });
    delete d.mech.veyranDouble35;
    delete d.mech.veyranPump35;
  });

  /* 15. Galvanic Iteration (c35_desperate_ritual): copia próximo instantáneo/conjuro este turno + Retrospectiva {1}{M}{F}. */
  patch('c35_desperate_ritual', d => {
    d.fx = [{ k: 'mech', a: 'cpCopyNext' }];
    d.col = Object.assign({}, d.col, { flashback: { g: 1, c: ['M', 'F'] } });
    d.tx = 'Cuando lances tu próximo hechizo de instantáneo o conjuro este turno, cópialo. Puedes elegir nuevos objetivos para la copia. Retrospectiva {1}{M}{F}.';
    d.text = d.tx;
  });

  /* 16. Gale, Waterdeep Prodigy: hasta 1 carta del otro tipo desde cementerio al lanzar de mano + exilio al ir a cementerio. */
  patch('mox41_gale_waterdeep_prodigy', d => {
    d.legendary = true;
    d.mech = Object.assign({}, d.mech, { l83Gale: true });
    delete d.mech.gale35;
    d.tx = 'Siempre que lances un instantáneo o conjuro desde tu mano, puedes lanzar hasta una carta objetivo del otro tipo desde tu cementerio. Si un hechizo lanzado así fuera a ir a tu cementerio, exílialo en su lugar. Elige un Trasfondo (sin efecto en 1v1).';
    d.text = d.tx;
  });

  /* 17. Ashling, Flame Dancer: legendaria, conserva maná rojo, Magecraft 1.ª/2.ª/3.ª resolución en este turno. */
  patch('mox41_c14_ashling_flame_dancer', d => {
    d.legendary = true;
    d.mech = Object.assign({}, d.mech, { l83KeepRedMana: true, l83Magecraft: 'ashling' });
    delete d.mech.spellBurn35;
    delete d.mech.birgi35;
    d.tx = 'No pierdes maná rojo sin gastar al terminar pasos y fases. Habilidad de mago — Siempre que lances o copies un instantáneo o conjuro, descarta una carta y luego roba una carta. Si es la segunda vez que se resuelve este turno, hace 2 daños a cada oponente y a cada criatura que controle. Si es la tercera vez, agrega {F}{F}{F}{F}.';
    d.text = d.tx;
  });

  /* 18. Drake Hatcher: destreza, contadores de incubación por daño real y activación con coste de retirar 3 contadores. */
  patch('mox41_drake_hatcher', d => {
    d.kw = ['vigilance'];
    delete d.hit;
    d.mech = Object.assign({}, d.mech, {
      l83Prowess: true,
      l83DrakeHatcher: true,
      act: [{
        cost: '0',
        l83NeedIncub3: true,
        label: 'Retirar 3 contadores de incubación: crea un Draco 2/2 azul con vuela',
        ops: [{ k: 'token', id: 'mox41_tok_drake22', n: 1 }]
      }]
    });
    delete d.mech.prowess35;
    d.tx = 'Vigilancia, destreza. Siempre que esta criatura haga daño de combate a un jugador, pon esa cantidad de contadores de incubación sobre ella. Retirar 3 contadores de incubación de esta criatura: crea una ficha de criatura Draco azul 2/2 con la habilidad de volar.';
    d.text = d.tx;
  });

  /* 19. Caldera Pyremaw: objetivo oponente en pila, +1/+1 y daño igual a su fuerza al resolver. */
  patch('mox41_caldera_pyremaw', d => {
    d.kw = ['flying'];
    d.mech = Object.assign({}, d.mech, { l83CalderaPyremaw: true });
    delete d.mech.calderaPyremaw35;
    d.tx = 'Vuela. Siempre que lances un hechizo de instantáneo o conjuro, pon un contador +1/+1 sobre esta criatura. Luego hace daño igual a su fuerza al oponente objetivo.';
    d.text = d.tx;
  });

  /* 20. Will of the Jeskai: elige modo al lanzar (o ambos si controlas comandante), rueda opcional, retrospectiva. */
  patch('mox41_will_of_the_jeskai', d => {
    d.mech = Object.assign({}, d.mech, { l83WillJeskai: true });
    d.fx = [{ k: 'mech', a: 'l83WillJeskaiResolve' }];
    d.tx = 'Elige uno. Si controlas un comandante al lanzar este hechizo, puedes elegir ambos en su lugar. • Cada jugador puede descartar su mano y robar cinco cartas. • Cada carta de instantáneo y conjuro en tu cementerio gana retrospectiva hasta el final del turno por su coste de maná.';
    d.text = d.tx;
  });

  /* 21. Vivi Ornitier: habilidad {0} sin girarse ni requerir campo sin mareo, conserva maná sobrante y excluye copias. */
  patch('b3_azul_rojo_12', d => {
    d.mech = Object.assign({}, d.mech, { l83Vivi: true });
  });

  /* 22. Electro, Assaulting Battery: conserva maná rojo, agrega {F} al lanzar inst/conj, LTB pagar {X} -> X daños a jugador objetivo. */
  patch('mox41_electro_assaulting_battery', d => {
    d.legendary = true;
    d.kw = ['flying'];
    d.mech = Object.assign({}, d.mech, { l83KeepRedMana: true, l83Electro: true });
    delete d.mech.electro35;
    d.tx = 'Vuela. No pierdes maná rojo sin gastar al terminar pasos y fases. Siempre que lances un instantáneo o conjuro, agrega {F}. Cuando Electro deje el campo de batalla, puedes pagar {X}; cuando lo hagas, hace X daños al jugador objetivo.';
    d.text = d.tx;
  });

  /* 23. Prismari Pianist: ficha Elemental azul y roja 1/1 (token_elemental_11_ur), o 3 si VM >= 5 incluyendo X. */
  patch('mox41_prismari_pianist', d => {
    d.mech = Object.assign({}, d.mech, { l83PrismariPianist: true });
    delete d.mech.prismariPianist35;
    d.tx = 'Siempre que lances un hechizo de instantáneo o conjuro, crea una ficha de criatura Elemental azul y roja 1/1. Si el valor de maná de ese hechizo es 5 o mayor, crea tres de esas fichas en su lugar.';
    d.text = d.tx;
  });

  /* 24. Flashback: objetivo grave_spell en cementerio gana retrospectiva por su coste de maná hasta el final del turno. */
  patch('mox41_flashback', d => {
    d.tg = 'grave_spell';
    d.mech = Object.assign({}, d.mech, { l83FlashbackSpell: true });
    d.fx = [{ k: 'mech', a: 'l83GrantFlashbackTarget' }];
    d.tx = 'La carta objetivo de instantáneo o conjuro en tu cementerio gana retrospectiva hasta el final del turno. El coste de retrospectiva es igual a su coste de maná.';
    d.text = d.tx;
  });

  /* 25. Thor, Guardian of Midgard: daño no de combate, opcional ('puedes'), sin tope de 4, jugable este turno. */
  patch('mox41_thor_guardian_of_midgard', d => {
    d.legendary = true;
    d.kw = ['flying'];
    d.mech = Object.assign({}, d.mech, { l83ThorMidgard: true });
    delete d.mech.thorMidgard35;
    d.tx = 'Vuela. Siempre que una fuente que controlas haga daño que no sea de combate a un oponente, puedes exiliar esa cantidad de cartas de la parte superior de tu biblioteca. Puedes jugar esas cartas este turno.';
    d.text = d.tx;
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
