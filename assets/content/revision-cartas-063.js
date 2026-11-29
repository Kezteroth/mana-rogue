/* Revisión individual de cartas — Lote v0.2.63 (21 últimas de C2: cierre 50/50 + 4 primeras de C3) */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};

  function patch(id, fn) {
    if (C[id]) fn(C[id]);
  }

  /* 5 (C2, C3, C4). Sewer-veillance Cam — ETB y LTB con soporte de Rebatir */
  patch('c24_040', d => {
    if (d.mech && Array.isArray(d.mech.on)) {
      for (const trig of d.mech.on) {
        if (trig.when === 'enter' || trig.when === 'leaves') {
          trig.ops = [{ k: 'mech', a: 'l63SewerTarget' }];
        }
      }
    }
  });

  /* 9 (C2). Triplicate Titan — crea los 3 Gólems en un solo lote simultáneo (CR 614.1) */
  patch('c24_048', d => {
    if (d.mech && Array.isArray(d.mech.on)) {
      for (const trig of d.mech.on) {
        if (trig.when === 'dies') {
          trig.ops = [{ k: 'mech', a: 'l63TriplicateTokens' }];
        }
      }
    }
  });

  /* 10 (C2, C4). Saheeli, the Sun's Brilliance — corrige texto/efecto (no roba al sacrificar) */
  patch('c24_005', d => {
    if (d.mech && Array.isArray(d.mech.abilities) && d.mech.abilities[0]) {
      const ab = d.mech.abilities[0];
      ab.label = 'UR, girar: copiar otra criatura o artefacto (artefacto, prisa; se sacrifica al final)';
      if (Array.isArray(ab.ops) && ab.ops[0]) {
        delete ab.ops[0].drawOnSac;
      }
    }
    d.tx = '{U}{R}, {T}: Crea una ficha copia de otra criatura o artefacto objetivo que controlas, excepto que es un artefacto además de sus otros tipos y gana prisa. Sacrifícala al comienzo del próximo paso final.';
    d.text = d.tx;
  });

  /* 13 (C2). Galactus, Devourer of Worlds — ETB exilia permanente objetivo con soporte de Rebatir */
  patch('c24_019', d => {
    if (d.mech && Array.isArray(d.mech.on)) {
      for (const trig of d.mech.on) {
        if (trig.when === 'enter') {
          trig.ops = [{ k: 'mech', a: 'l63GalactusExile' }];
        }
      }
    }
  });

  /* 21 (C2). Tony Stark // The Invincible Iron Man — cara B modal lanzable directamente desde la mano */
  patch('c24_046', d => {
    d.back = { modal: true, cost: '4MF' };
  });

  /* 25 (C3). Captain America's Motorcycle — ETB con soporte de Rebatir */
  patch('c24_055', d => {
    if (d.mech && Array.isArray(d.mech.on)) {
      for (const trig of d.mech.on) {
        if (trig.when === 'enter') {
          trig.ops = [{ k: 'mech', a: 'l63MotoPump' }];
        }
      }
    }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
