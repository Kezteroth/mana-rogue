/* Revisión individual de cartas — Lote v0.2.74 (25 cartas de C7 · Nick Fury) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  /* c7_015: Echo, Perceptive Prodigy (MSH #51)
   * Oracle: Vigilance // {1}, {T}: Copy target activated or triggered ability you control
   * from a creature source. You may choose new targets for the copy. (Mana abilities can't be targeted.) */
  if (C.c7_015) {
    const echoText = "Vigilance\n{1}, {T}: Copy target activated or triggered ability you control from a creature source. You may choose new targets for the copy. (Mana abilities can't be targeted.)";
    C.c7_015.tx = echoText;
    C.c7_015.oracle = echoText;
    C.c7_015.mech = Object.assign({}, C.c7_015.mech, {
      echoCopy74: true,
      abilities: [
        {
          label: '1, girar: copiar habilidad de criatura',
          cost: '1',
          tap: true,
          need24: 'cameraWindow',
          ops: [{ k: 'mech', a: 'h34EchoCopy' }]
        }
      ]
    });
  }

  /* c7_019: Helicarrier Strike (MSH #15)
   * Solo puede hacer objetivo a una criatura atacante o bloqueadora (mantiene tg: 'c' + filtro combate). */
  if (C.c7_019) {
    C.c7_019.mech = Object.assign({}, C.c7_019.mech, {
      combatCreatureTarget74: true
    });
  }

  /* c7_025: Iron Fist, Hero for Hire (MSC #692)
   * Prowess funciona por P.afterCast (prowess69), quitando el disparador muerto castNoncreature. */
  if (C.c7_025) {
    C.c7_025.mech = Object.assign({}, C.c7_025.mech, {
      prowess69: true
    });
    delete C.c7_025.mech.on;
  }

  /* c7_050: White Tiger, Ava Ayala (MSH #196) y ficha The Tiger God (c7t_tiger_god, TMSH #15) */
  if (C.c7_050) {
    const wtText = 'Power-up — {5}{G}: Put a +1/+1 counter on White Tiger and create The Tiger God, a legendary 4/4 green Cat God creature token with "The Tiger God can\'t be blocked by more than one creature." (Activate each power-up ability only once. Reduce the cost by her mana cost if she entered this turn.)';
    C.c7_050.tx = wtText;
    C.c7_050.oracle = wtText;
  }
  if (C.c7t_tiger_god) {
    C.c7t_tiger_god.mech = Object.assign({}, C.c7t_tiger_god.mech, {
      maxBlockers74: 1
    });
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
