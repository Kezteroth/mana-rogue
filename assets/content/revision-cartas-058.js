/* Revisión individual de cartas — Lote v0.2.58 (Siguientes 25 cartas de C22: Bruce Banner / Hulk) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 1. Bendición de la corriente vital */
  patch('c22_lifestream_s_blessing', d => {
    d.cost = '4VV';
    d.tg = null;
    d.foretell52 = '4V';
    d.mech = {};
    delete d.ops;
    d.fx = [{ k: 'mech', a: 'l58Lifestream' }];
  });

  /* 2. Profesor Hulk */
  patch('c22_professor_hulk', d => {
    d.kw = ['trample'];
    d.mech = { profHulk58: true };
    delete d.fx;
  });

  /* 3. Hulka, rompemuros */
  patch('c22_she_hulk_wallbreaker', d => {
    d.kw = ['trample'];
    d.mech = { wallbreaker58: true };
    delete d.fx;
  });

  /* 4. Abominación, devastador de mundos */
  patch('c22_abomination_world_ravager', d => {
    d.kw = ['menace', 'trample'];
    d.mech = { discardCast: { cost: '4F' }, abomWorldRavager58: true };
  });

  /* 5. Poderío primigenio */
  patch('c22_primal_might', d => {
    d.cost = 'V';
    d.tg = 'own';
    d.mech = { x: true };
    delete d.ops;
    d.fx = [{ k: 'mech', a: 'l58PrimalMight' }];
  });

  /* 6. Brawn, Amadeus Cho */
  patch('c22_brawn_amadeus_cho', d => {
    d.cost = '1[VM]';
    d.etb = [{ k: 'draw', n: 1 }];
    d.mech = {};
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [{
        l58BaseCost: '4[VM]',
        l58Discount: '3[VM]',
        l58Once: true,
        l58Sorcery: true,
        l58Powerup: true,
        kind: 'l58BrawnPu',
        label: 'Potenciar {4}{G/U}: +1/+1 por cada carta en mano',
        text: 'Potenciar {4}{G/U} (cuesta {3}{G/U} menos si entró este turno; una vez y como conjuro): Pon un contador +1/+1 sobre esta criatura por cada carta en tu mano.'
      }]
    };
  });

  /* 7. Aplauso atronador de Hulk */
  patch('c22_hulk_s_thunderclap', d => {
    d.cost = '1V';
    d.tg = 'own';
    d.mech = { thunderclap58: true };
    delete d.ops;
    d.fx = [{ k: 'mech', a: 'l58Thunderclap' }];
  });

  /* 8. Amuleto Konstrari */
  patch('c22_konstrari_charm', d => {
    d.cost = 'FV';
    d.tg = null;
    d.mech = {};
    delete d.modes;
    delete d.ops;
    if (d.col) delete d.col.modes;
    d.fx = [{ k: 'mech', a: 'l58Konstrari' }];
  });

  /* 9. Pelea épica */
  patch('c22_epic_fight', d => {
    d.cost = '2V';
    d.tg = null;
    d.mech = { epicFight58: true };
    delete d.modes;
    delete d.ops;
    if (d.col) delete d.col.modes;
    d.fx = [{ k: 'mech', a: 'l58EpicFight' }];
  });

  /* 10. Grotesco gamma */
  patch('c22_gamma_grotesque', d => {
    d.kw = ['vigilance'];
    d.mech = {};
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [{
        l58BaseCost: '4VV',
        l58Discount: '2V',
        l58Once: true,
        l58Sorcery: true,
        l58Powerup: true,
        kind: 'l58GrotesquePu',
        label: 'Potenciar {4}{G}{G}: +1/+1×3 y roba por contadores',
        text: 'Potenciar {4}{G}{G} (cuesta {2}{G} menos si entró este turno; una vez y como conjuro): Pon tres contadores +1/+1 sobre esta criatura y luego roba una carta por cada criatura que controles con un contador.'
      }]
    };
  });

  /* 11. Origen de Hulk */
  patch('c22_origin_of_the_hulk', d => {
    d.cost = '2V';
    d.etb = [];
    delete d.fx;
    if (d.col) delete d.col.chapters;
    d.mech = {
      saga: [
        [{ k: 'token', id: 'c22_tok_citizen', n: 1 }],
        [{ k: 'mech', a: 'l58OriginCh2' }],
        [{ k: 'mech', a: 'l58OriginCh3' }]
      ]
    };
  });

  /* 12. Abominación, bruto irradiado */
  patch('c22_abomination_irradiated_brute', d => {
    d.kw = ['trample'];
    d.mech = { abomIrradiated58: true };
    delete d.fx;
  });

  /* 13. Abominación, titán aterrador */
  patch('c22_abomination_terrifying_titan', d => {
    d.cost = '3[FV]';
    d.kw = ['trample'];
    d.mech = {};
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [{
        l58BaseCost: '5[FV][FV]',
        l58Discount: '3[FV]',
        l58Once: true,
        l58Sorcery: true,
        l58Powerup: true,
        kind: 'l58TitanPu',
        label: 'Potenciar {5}{R/G}{R/G}: +1/+1 y lucha',
        text: 'Potenciar {5}{R/G}{R/G} (cuesta {3}{R/G} menos si entró este turno; una vez y como conjuro): Pon un contador +1/+1 y lucha con hasta una criatura objetivo que controle un oponente.'
      }]
    };
  });

  /* 14. Furia de los descendientes */
  patch('c22_descendants_fury', d => {
    d.mech = { descendantsFury58: true };
    delete d.fx;
  });

  /* 15. Fuerza del vigor */
  patch('c22_force_of_vigor', d => {
    d.cost = '2VV';
    d.tg = null;
    d.mech = { forceVigor58: true };
    delete d.ops;
    d.fx = [{ k: 'mech', a: 'l58ForceVigor' }];
  });

  /* 16. Zona de carga */
  patch('c22_loading_zone', d => {
    d.cost = '3V';
    d.mech = { loadingZone58: true, warp: 'V' };
    delete d.fx;
  });

  /* 17. Hulka, defensora de jade */
  patch('c22_she_hulk_jade_defender', d => {
    d.kw = ['reach', 'trample'];
    d.mech = {};
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [{
        l58BaseCost: '4VV',
        l58Discount: '3V',
        l58Once: true,
        l58Sorcery: true,
        l58Powerup: true,
        kind: 'l58JadePu',
        label: 'Potenciar {4}{G}{G}: destruye artefacto/encantamiento y +1/+1',
        text: 'Potenciar {4}{G}{G} (cuesta {3}{G} menos si entró este turno; una vez y como conjuro): Destruye hasta un artefacto o encantamiento objetivo y pon un contador +1/+1.'
      }]
    };
  });

  /* 18. Hulka, Jennifer Walters */
  patch('c22_she_hulk_jennifer_walters', d => {
    d.kw = ['trample'];
    d.mech = {};
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [{
        cost: '2F',
        l58SacLand: true,
        kind: 'l58JenniferSacLand',
        label: '{2}{R}, Sacrificar tierra: roba y +1/+1',
        text: '{2}{R}, Sacrificar una tierra: Roba una carta y pon un contador +1/+1 sobre esta criatura.'
      }]
    };
  });

  /* 19. Wolverine, garras fuera */
  patch('c22_wolverine_claws_out', d => {
    d.kw = [];
    d.mech = { wolvAttack58: true, wolvUnblockedDmg58: true };
    delete d.fx;
  });

  /* 20. Doc Samson, superpsiquiatra */
  patch('c22_doc_samson_super_psychiatrist', d => {
    d.kw = d.kw || [];
    d.mech = { docSamson58: true };
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [{
        tap: true,
        kind: 'l58DocSamsonMana',
        label: '{T}: Agrega X manás de cualquier un color',
        text: '{T}: Agrega X manás de cualquier un color, donde X es la fuerza de Doc Samson.'
      }]
    };
  });

  /* 21. Hulk Rojo */
  patch('c22_red_hulk', d => {
    d.kw = ['reach', 'trample'];
    d.mech = { redHulk58: true };
    delete d.fx;
  });

  /* 22. Escamas endurecidas */
  patch('c22_hardened_scales', d => {
    d.mech = { scales58: true };
    delete d.fx;
  });

  /* 23. Evolución ramificada */
  patch('c22_branching_evolution', d => {
    d.mech = { branching58: true };
    delete d.fx;
  });

  /* 24. Hulk, el más fuerte que existe */
  patch('c22_hulk_strongest_there_is', d => {
    d.kw = ['trample'];
    d.etb = [];
    d.mech = { hulkStrongest58: true, l58EnterCounters: 1 };
    delete d.fx;
  });

  /* 25. El Cristal de la Tierra */
  patch('c22_the_earth_crystal', d => {
    d.mech = { earthCrystal58: true, greenDiscount58: 1 };
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [{
        cost: '4VV',
        tap: true,
        kind: 'l58EarthCrystalDist',
        label: '{4}{G}{G}, {T}: Reparte dos +1/+1 entre 1 o 2 propias',
        text: '{4}{G}{G}, {T}: Reparte dos contadores +1/+1 entre una o dos criaturas objetivo que controles.'
      }]
    };
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
