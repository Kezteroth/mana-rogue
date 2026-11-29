/* Personajes jugables y rivales de C6 (Capitán América) y C7 (Nick Fury), con 3 niveles (20/25/30). */
(function(MR){'use strict';
const D={
  capitanamerica:{
    id:'capitanamerica',
    name:'Capitán América',
    el:'SMF',
    g:'🛡️',
    img:'art/portraits/capitanamerica.webp',
    sub:'Héroes Jeskai, Teamwork y liderazgo táctico',
    pitch:'Héroes Jeskai, Teamwork y liderazgo táctico',
    playable:true,
    /* Tier 1 (20): 12 hechizos (exactamente 2 raras no míticas, 0 míticas) + 8 tierras
       Tier 2 (25): 15 hechizos (>=2 míticas distintas) + 10 tierras
       Tier 3 (30): 18 hechizos (todos raros o míticos) + 12 tierras */
    tiers:[
      [
        ['c6_001',2],['c6_023',2],['c6_033',1],['c6_035',1],['c6_036',1],
        ['c6_009',1],['c6_042',1],['c6_044',1],['c6_012',1],['c6_014',1],
        ['mtg_plains',4],['mtg_island',2],['mtg_mountain',2]
      ],
      [
        ['c6_001',2],['c6_002',1],['c6_008',1],['c6_009',1],['c6_023',1],
        ['c6_034',1],['c6_038',1],['c6_042',1],['c6_014',1],['c6_013',1],
        ['c6_017',1],['c6_011',1],['c6_010',1],['c6_004',1],
        ['mtg_plains',5],['mtg_island',2],['mtg_mountain',2],['c6_005',1]
      ],
      [
        ['c6_011',2],['c6_010',2],['c6_004',2],['c6_019',2],['c6_012',1],
        ['c6_013',1],['c6_014',2],['c6_017',1],['c6_026',1],['c6_040',1],
        ['c6_045',1],['c6_046',1],['c6_048',1],
        ['mtg_plains',5],['mtg_island',3],['mtg_mountain',3],['c6_005',1]
      ]
    ],
    deck:[
      ['c6_001',2],['c6_023',2],['c6_033',1],['c6_035',1],['c6_036',1],
      ['c6_009',1],['c6_042',1],['c6_044',1],['c6_012',1],['c6_014',1],
      ['mtg_plains',4],['mtg_island',2],['mtg_mountain',2]
    ],
    independentTiers:true,
    tierLife:[10,20,20],
    pack:'c6',
    path:'Héroes Jeskai, Teamwork y liderazgo táctico',
    characterCardId:'c6_011',
    startPacks:['c6','c6'],
    signature:['c6_011']
  },
  nickfury:{
    id:'nickfury',
    name:'Nick Fury',
    el:'SMNFV',
    g:'🦅',
    img:'art/portraits/nickfury.webp',
    sub:'Escuadrón S.H.I.E.L.D., Power-up y sinergia multicolor',
    pitch:'Escuadrón S.H.I.E.L.D., Power-up y sinergia multicolor',
    playable:true,
    /* Tier 1 (20): 12 hechizos (exactamente 2 raras no míticas, 0 míticas) + 8 tierras
       Tier 2 (25): 15 hechizos (>=2 míticas distintas) + 10 tierras
       Tier 3 (30): 18 hechizos (todos raros o míticos) + 12 tierras */
    tiers:[
      [
        ['c7_002',2],['c7_009',2],['c7_019',1],['col_msh_142',1],['c7_037',1],
        ['c7_012',1],['c7_045',1],['c7_047',1],['c7_007',1],['c7_020',1],
        ['mtg_plains',4],['mtg_island',2],['mtg_mountain',1],['mtg_forest',1]
      ],
      [
        ['c7_002',1],['c7_009',1],['c7_001',1],['c7_012',2],['c7_018',1],
        ['c7_043',1],['c7_007',1],['c7_020',1],['c7_026',1],['c7_027',1],
        ['c7_041',1],['c7_033',1],['c7_011',1],['c7_014',1],
        ['mtg_plains',3],['mtg_island',2],['mtg_mountain',2],['mtg_forest',2],['mtg_swamp',1]
      ],
      [
        ['c7_033',2],['c7_011',2],['c7_014',2],['c7_023',1],['c7_006',1],
        ['c7_007',1],['c7_020',1],['c7_026',1],['c7_027',1],['c7_032',1],
        ['c7_040',1],['c7_041',1],['c7_042',1],['c24_049',2],
        ['mtg_plains',3],['mtg_island',3],['mtg_mountain',2],['mtg_forest',3],['mtg_swamp',1]
      ]
    ],
    deck:[
      ['c7_002',2],['c7_009',2],['c7_019',1],['col_msh_142',1],['c7_037',1],
      ['c7_012',1],['c7_045',1],['c7_047',1],['c7_007',1],['c7_020',1],
      ['mtg_plains',4],['mtg_island',2],['mtg_mountain',1],['mtg_forest',1]
    ],
    independentTiers:true,
    tierLife:[10,20,20],
    pack:'c7',
    path:'Escuadrón S.H.I.E.L.D., Power-up y sinergia multicolor',
    characterCardId:'c7_033',
    startPacks:['c7','c7'],
    signature:['c7_033']
  }
};
MR.add.character('capitanamerica',D.capitanamerica);
MR.add.character('nickfury',D.nickfury);
})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
