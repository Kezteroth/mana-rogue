/* Revisión individual de cartas — Lote v0.2.75 (10 últimas de C7 · Nick Fury + 15 primeras de C8 · Ghalta) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  /* c8: Garruk's Uprising y alias (p. ej. mox41_c15_garruk_s_uprising)
   * Migra el disparador ETB de criaturas con fuerza >=4 a garrukUprising75 para respetar blanked. */
  for (const d of Object.values(C)) {
    if (d && d.mech && d.mech.garrukUprising35) {
      delete d.mech.garrukUprising35;
      d.mech.garrukUprising75 = true;
    }
    if (d && d.mech && d.mech.beanstalk35) {
      delete d.mech.beanstalk35;
      d.mech.beanstalk75 = true;
    }
  }

  /* mox41_c8_poison_dart_frog (LCI #207)
   * Oracle: Alcance // {T}: Agrega un maná de cualquier color // {2}: Gana toque mortal hasta el final del turno.
   * No tiene toque mortal estático en el campo. */
  if (C.mox41_c8_poison_dart_frog) {
    const frog = C.mox41_c8_poison_dart_frog;
    const frogText = 'Alcance. {T}: Agrega un maná de cualquier color. {2}: Esta criatura gana toque mortal hasta el final del turno.';
    frog.kw = ['reach'];
    frog.tx = frogText;
    frog.text = frogText;
    frog.mech = Object.assign({}, frog.mech, { mana: 'SMNFV' });
    frog.col = Object.assign({}, frog.col, {
      abilities: [
        {
          label: '{2}: toque mortal hasta fin de turno',
          cost: '2',
          kind: 'l75_frog_dt'
        }
      ]
    });
  }

  /* mox41_c8_pathfinding_axejaw (LCI #206)
   * Oracle: Cuando esta criatura entre al campo de batalla, explora. */
  if (C.mox41_c8_pathfinding_axejaw) {
    const ax = C.mox41_c8_pathfinding_axejaw;
    const axText = 'Al entrar, explora (revela la carta superior de tu biblioteca; si es tierra ponla en tu mano; si no, pon un contador +1/+1 sobre esta criatura y déjala arriba o ponla en el cementerio).';
    ax.tx = axText;
    ax.text = axText;
    ax.etb = [{ k: 'mech', a: 'l75ExploreSelf' }];
  }

  /* mox41_c8_armored_kincaller (LCI #174 / J25 #630)
   * Oracle: Al entrar, puedes revelar una carta de Dinosaurio de tu mano. Si lo haces o controlas otro Dinosaurio, ganas 3 vidas. */
  if (C.mox41_c8_armored_kincaller) {
    const ak = C.mox41_c8_armored_kincaller;
    const akText = 'Al entrar, puedes revelar una carta de Dinosaurio de tu mano. Si lo haces o si controlas otro Dinosaurio, ganas 3 vidas.';
    ak.tx = akText;
    ak.text = akText;
    ak.etb = [{ k: 'mech', a: 'l75ArmoredKincaller' }];
  }

  /* mox41_c8_cavern_stomper (LCI #177)
   * Oracle: Al entrar, adivina 2. // {3}{G}: Esta criatura no puede ser bloqueada por criaturas con fuerza de 2 o menos este turno. */
  if (C.mox41_c8_cavern_stomper) {
    const cs = C.mox41_c8_cavern_stomper;
    const csText = 'Al entrar, adivina 2. {3}{G}: Esta criatura no puede ser bloqueada por criaturas con fuerza de 2 o menos este turno.';
    cs.tx = csText;
    cs.text = csText;
    cs.etb = [{ k: 'mech', a: 'scry', n: 2 }];
    cs.col = Object.assign({}, cs.col, {
      abilities: [
        {
          label: '{3}{G}: no bloqueable por fuerza ≤2 este turno',
          cost: '3V',
          kind: 'l75_stomper_evade'
        }
      ]
    });
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
