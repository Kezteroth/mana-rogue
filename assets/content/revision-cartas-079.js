/* Parches de auditoría individual para el Lote v0.2.79 (cierre de C11: Smaug, 25 cartas).
 * Preserva IDs, artes e impresiones originales; actualiza únicamente definiciones divergentes. */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  function patchCard(id, patch) {
    const c = C[id];
    if (!c) return;
    for (const [k, v] of Object.entries(patch)) {
      if (k === 'mech' && v && typeof v === 'object' && !Array.isArray(v)) {
        c.mech = Object.assign({}, c.mech || {}, v);
      } else {
        c[k] = v;
      }
    }
  }

  // 2. Drakuseth, Maw of Flames: Legendaria + al atacar, 4 daños a cualquier objetivo y 3 a cada uno de hasta otros 2
  patchCard('mox41_c11_drakuseth_maw_of_flames', {
    legendary: true,
    atk: [],
    mech: { l79Drakuseth: true },
    tx: 'Vuela. Siempre que Drakuseth ataque, hace 4 puntos de daño a cualquier objetivo y 3 puntos de daño a cada uno de hasta otros dos objetivos.',
    text: 'Vuela. Siempre que Drakuseth ataque, hace 4 puntos de daño a cualquier objetivo y 3 puntos de daño a cada uno de hasta otros dos objetivos.'
  });

  // 5. Ruby Medallion: respeta blanked y evalúa color rojo del hechizo además del coste impreso
  patchCard('c35_ruby_medallion', {
    mech: { l79RubyMedallion: true }
  });
  if (C.c35_ruby_medallion && C.c35_ruby_medallion.mech) {
    delete C.c35_ruby_medallion.mech.medallion35;
  }

  // 7. Hellkite Tyrant: al dañar en combate roba artefactos preservando propietario y mareo; 20+ artefactos en mantenimiento gana
  patchCard('mox41_hellkite_tyrant', {
    hit: [{ k: 'mech', a: 'l79HellkiteSteal' }],
    upkeep: [{ k: 'mech', a: 'l79HellkiteWin' }]
  });

  // 8. Mirrorwing Dragon: copia instantáneos/conjuros que hagan objetivo solo a este Dragón por cada otra criatura propia elegible
  patchCard('mox41_mirrorwing_dragon', {
    mech: { l79Mirrorwing: true },
    tx: 'Vuela. Siempre que un jugador lance un hechizo de instantáneo o conjuro que haga objetivo solo a esta criatura, ese jugador copia ese hechizo por cada otra criatura que controle a la que el hechizo pueda hacer objetivo. Cada copia hace objetivo a una de esas criaturas distinta.',
    text: 'Vuela. Siempre que un jugador lance un hechizo de instantáneo o conjuro que haga objetivo solo a esta criatura, ese jugador copia ese hechizo por cada otra criatura que controle a la que el hechizo pueda hacer objetivo. Cada copia hace objetivo a una de esas criaturas distinta.'
  });

  // 9. Siege Dragon: ETB destruye Muros rivales respetando indestructible; al atacar sin Muros rivales hace 2 daños a no-voladoras rivales
  patchCard('mox41_siege_dragon', {
    etb: [{ k: 'mech', a: 'l79SiegeEtb' }],
    atk: [{ k: 'mech', a: 'l79SiegeAtk' }]
  });

  // 10. Scourge of the Throne: Dethrone + primer ataque del turno contra líder en vidas endereza atacantes y da combate extra (respeta blanked)
  patchCard('mox41_scourge_of_the_throne', {
    mech: { l79ScourgeThrone: true }
  });
  if (C.mox41_scourge_of_the_throne && C.mox41_scourge_of_the_throne.mech) {
    delete C.mox41_scourge_of_the_throne.mech.scourgeThrone35;
  }

  // 11. Scourge of Valkas: propio u otro Dragón que entre hace X daño a cualquier objetivo; {R}: +1/+0 hasta el final del turno
  patchCard('mox41_c11_scourge_of_valkas', {
    etb: [],
    mech: {
      l79ScourgeValkas: true,
      abilities: [
        { label: '+1/+0 hasta fin de turno', cost: 'F', ops: [{ k: 'pump', w: 'self', p: 1, t: 0 }] }
      ]
    },
    tx: 'Vuela. Siempre que esta criatura u otro Dragón entre bajo tu control, hace X puntos de daño a cualquier objetivo, donde X es la cantidad de Dragones que controlas. {F}: Esta criatura obtiene +1/+0 hasta el final del turno.',
    text: 'Vuela. Siempre que esta criatura u otro Dragón entre bajo tu control, hace X puntos de daño a cualquier objetivo, donde X es la cantidad de Dragones que controlas. {F}: Esta criatura obtiene +1/+0 hasta el final del turno.'
  });

  // 12. Flameshadow Conjuring: respeta blanked, apila múltiples copias y exilia al paso final con exileFromPlay
  patchCard('mox41_flameshadow_conjuring', {
    mech: { l79Flameshadow: true }
  });
  if (C.mox41_flameshadow_conjuring && C.mox41_flameshadow_conjuring.mech) {
    delete C.mox41_flameshadow_conjuring.mech.flameshadow35;
  }

  // 13. Dragon Tempest: el Dragón entrante es la fuente del daño X a cualquier objetivo y respeta Rebatir
  if (C.mox41_c11_dragon_tempest && C.mox41_c11_dragon_tempest.b2 && Array.isArray(C.mox41_c11_dragon_tempest.b2.on)) {
    C.mox41_c11_dragon_tempest.b2.on = [
      { when: 'allyEnter', f: { kw: 'flying' }, ops: [{ k: 'mech', a: 'hasteIt' }] },
      { when: 'allyEnter', f: { sub: 'Dragón' }, ops: [{ k: 'mech', a: 'l79DragonEnterBurn', sourceName: 'Dragon Tempest' }] }
    ];
  }

  // 14. Spit Flame: dispara por cada copia en tu cementerio al entrar un Dragón bajo tu control
  patchCard('mox41_c11_spit_flame', {
    mech: { l79SpitFlame: true }
  });

  // 15. Rain of Riches: ETB 2 Tesoros + primer hechizo de cada turno con maná de Tesoro gana Cascada
  patchCard('mox41_rain_of_riches', {
    mech: { l79RainOfRiches: true },
    tx: 'Cuando entre, crea dos fichas de Tesoro. El primer hechizo que lances cada turno en el que se haya gastado maná de un Tesoro para lanzarlo tiene Cascada.',
    text: 'Cuando entre, crea dos fichas de Tesoro. El primer hechizo que lances cada turno en el que se haya gastado maná de un Tesoro para lanzarlo tiene Cascada.'
  });

  // 17. Nogi, Draco-Zealot: Legendaria, descuento {1} a Dragones (blanked-safe) y con 3+ Dragones se vuelve Dragón 5/5 base volador
  patchCard('mox41_c11_nogi_draco_zealot', {
    legendary: true,
    atk: [],
    mech: { l79Nogi: true },
    tx: 'Los hechizos de Dragón que lances cuestan {1} menos. Siempre que Nogi ataque, si controlas tres o más Dragones, hasta el final del turno Nogi se convierte en un Dragón con fuerza y resistencia base 5/5 y gana la habilidad de volar.',
    text: 'Los hechizos de Dragón que lances cuestan {1} menos. Siempre que Nogi ataque, si controlas tres o más Dragones, hasta el final del turno Nogi se convierte en un Dragón con fuerza y resistencia base 5/5 y gana la habilidad de volar.'
  });
  if (C.mox41_c11_nogi_draco_zealot && C.mox41_c11_nogi_draco_zealot.mech) {
    delete C.mox41_c11_nogi_draco_zealot.mech.tribeDiscount35;
  }

  // 18. Cavern-Hoard Dragon: respeta blanked en el trigger de daño de combate
  patchCard('c35_cavern_hoard_dragon', {
    hit: [{ k: 'mech', a: 'l79CavernTreasures' }]
  });

  // 19. Dragonhawk, Fate's Tempest: Legendaria + impulso exilio X (criaturas fuerza >= 4) jugable hasta tu próximo paso final + 2 daño por cada exiliada
  patchCard('mox41_c11_dragonhawk_fate_s_tempest', {
    legendary: true,
    etb: [{ k: 'mech', a: 'l79DragonhawkExile' }],
    atk: [],
    mech: { l79Dragonhawk: true },
    tx: 'Vuela. Siempre que Dragonhawk entre o ataque, exilia las X cartas superiores de tu biblioteca, donde X es la cantidad de criaturas que controlas con fuerza de 4 o más. Puedes jugar esas cartas hasta tu próximo paso final. Al comienzo de tu próximo paso final, Dragonhawk hace 2 puntos de daño a cada oponente por cada una de esas cartas que siga exiliada.',
    text: 'Vuela. Siempre que Dragonhawk entre o ataque, exilia las X cartas superiores de tu biblioteca, donde X es la cantidad de criaturas que controlas con fuerza de 4 o más. Puedes jugar esas cartas hasta tu próximo paso final. Al comienzo de tu próximo paso final, Dragonhawk hace 2 puntos de daño a cada oponente por cada una de esas cartas que siga exiliada.'
  });

  // 22. Ran and Shaw: Firebending 2 real (hasta fin de combate) + copia no legendaria solo si se lanzó con 3+ Dragones/Lecciones en cementerio
  patchCard('mox41_ran_and_shaw', {
    etb: [{ k: 'mech', a: 'l79RanShawEtb' }],
    atk: [],
    mech: Object.assign({}, (C.mox41_ran_and_shaw && C.mox41_ran_and_shaw.mech) || {}, { l79RanShaw: true }),
    tx: 'Vuela, firebending 2 (cuando ataque, agrega {F}{F} que se vacía al final del combate). Cuando Ran and Shaw entren, si los lanzaste y hay tres o más cartas de Dragón o Lección en tu cementerio, crea una ficha copia de Ran and Shaw, excepto que no es legendaria. {3}{F}: Los Dragones que controlas obtienen +2/+0 hasta el final del turno.',
    text: 'Vuela, firebending 2 (cuando ataque, agrega {F}{F} que se vacía al final del combate). Cuando Ran and Shaw entren, si los lanzaste y hay tres o más cartas de Dragón o Lección en tu cementerio, crea una ficha copia de Ran and Shaw, excepto que no es legendaria. {3}{F}: Los Dragones que controlas obtienen +2/+0 hasta el final del turno.'
  });

  // 23. Smaug the Magnificent: trigger de ataque respeta blanked y Rebatir
  patchCard('b2_rojo_30', {
    atk: [],
    mech: { l79Smaug: true }
  });

  // 25. Desert Were-Worm: cuenta solo Montañas reales, endereza solo atacantes (1/turno) y respeta blanked
  patchCard('mox41_desert_were_worm', {
    mech: { l79DesertWereWorm: true }
  });
  if (C.mox41_desert_were_worm && C.mox41_desert_were_worm.mech) {
    delete C.mox41_desert_were_worm.mech.desertWereWorm35;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
