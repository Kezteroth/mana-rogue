/* Revisión individual de cartas — Lote v0.2.59 (8 últimas de C22 + 17 primeras de C1) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 1. Gratuitous Violence — comprobada con daño de criaturas (x2) vs no criaturas */
  /* 2. Unnatural Growth — al comienzo de CADA combate (propio o rival, incluidos extras) */
  patch('c22_unnatural_growth', d => {
    d.mech = { unnaturalGrowth59: true };
    delete d.fx;
  });

  /* 3. World War Hulk — Saga con capítulos II y III con objetivo real */
  patch('c22_world_war_hulk', d => {
    d.etb = [];
    delete d.fx;
    d.mech = {
      saga: [
        [{ k: 'mech', a: 'l59WwhCh1' }],
        [{ k: 'mech', a: 'l59WwhCh2' }],
        [{ k: 'mech', a: 'l59WwhCh3' }]
      ]
    };
  });

  /* 4. Hulk, Always Angry — ETB destruye todos los artefactos respetando indestructible */
  patch('c22_hulk_always_angry', d => {
    d.kw = ['trample', 'mustattack'];
    d.etb = [{ k: 'mech', a: 'l59DestroyAllArtifacts' }];
    d.mech = {};
    delete d.fx;
  });

  /* 5. Bruce Banner // The Incredible Hulk */
  patch('c22_bruce_banner', d => {
    d.mech = { bruceBanner59: true };
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [
        {
          kind: 'l59BruceDrawX',
          l59Sorcery: true,
          label: '{X}{X}, {T}: Robar X cartas (solo como conjuro)',
          text: '{X}{X}, {T}: Roba X cartas. Activa solo como conjuro.'
        },
        {
          cost: '2FFVV',
          kind: 'l59BruceTransform',
          l59Sorcery: true,
          label: '{2}{R}{R}{G}{G}: Transformar en The Incredible Hulk',
          text: '{2}{R}{R}{G}{G}: Transforma a Bruce Banner. Activa solo como conjuro.'
        }
      ]
    };
  });

  patch('c22_bruce_banner__b', d => {
    d.kw = ['reach', 'trample'];
    d.mech = { hulkEnrage59: true };
    delete d.fx;
  });

  /* 6. Wolverine, Best There Is */
  patch('c22_wolverine_best_there_is', d => {
    d.mech = { wolvDouble59: true, wolvEnd59: true };
    delete d.abilities;
    delete d.fx;
    d.col = {
      abilities: [
        {
          cost: '1V',
          kind: 'l59WolvRegen',
          label: '{1}{G}: Regenerar a Wolverine',
          text: '{1}{G}: Regenera a Wolverine.'
        }
      ]
    };
  });

  /* 7. Hulk, Brutal Brawler — disparo en pila cuando ataca */
  patch('c22_hulk_brutal_brawler', d => {
    d.kw = ['mustattack'];
    d.mech = { hulkBrutal59: true };
    delete d.fx;
  });

  /* 8. Earth's Mightiest Heroes — Teamwork 5 opcional y selección real de criaturas */
  patch('c22_earth_s_mightiest_heroes', d => {
    d.mech = { emh59: true };
    delete d.ops;
    d.fx = [{ k: 'mech', a: 'l59EarthsMightiest' }];
  });

  /* 9 (C1 #1). Feast of Sanity — respeta Rebatir y solo gana 1 vida al resolver */
  patch('c1_030', d => {
    d.mech = { feastSanity59: true };
    delete d.fx;
  });

  /* 17 (C1 #9). Prison Break — exige criatura en cementerio para ser lanzable */
  patch('c1_072', d => {
    d.mech = Object.assign({}, d.mech || {}, { discardCast: { cost: '3B' }, prisonBreak59: true });
  });

  /* 23 (C1 #15). Baron Strucker, HYDRA Overlord — disparo opcional ("puedes") 1/turno */
  patch('c1_005', d => {
    d.mech = {
      reduce: [{ f: { sub: 'Villano' }, n: 1 }],
      baronStrucker59: true
    };
    delete d.fx;
  });

  /* 24 (C1 #16). Roxxon Brutes — 2.º robo con soporte Rebatir + mantiene basic landcycling */
  patch('c1_077', d => {
    const handSpec = (d.mech && d.mech.hand) || {
      cost: '2',
      label: 'Desde la mano · 2, descartarla: busca una tierra básica',
      ops: [{ k: 'mech', a: 'searchToHand', f: { basic: true } }]
    };
    d.mech = { hand: handSpec, roxxon59: true };
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
