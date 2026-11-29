/* Texto y configuración contrastados con las impresiones del sobre de Grimgrin. */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const op = (a, extra) => ({ k: 'zombi54', a, ...extra });
  const amass = n => op('amass', { n });
  function revise(id, text, fields) {
    Object.assign(C[id], { text, tx: text }, fields);
  }
  const zombie = { k: 'token', id: 'bt_zombie', n: 1 };
  C.mox41_c10_carrion_feeder.mech = { abilities: [{ cost: '', label: 'Sacrifica una criatura · Pon un contador +1/+1',
    sacrifice53: 'any', ops: [{ k: 'ctr', w: 'self', n: 1 }] }] };
  revise('mox41_c10_gray_merchant_of_asphodel', 'Al entrar, cada oponente pierde vidas iguales a tu devoción a negro. Ganas el total de vidas que perdieron así.', { etb: [op('merchant')] });
  revise('mox41_c10_lord_of_the_accursed', 'Tus otros Zombis obtienen +1/+1. {1}{B}, {T}: Todos los Zombis ganan amenaza hasta el final del turno.', {
    mech: { lord: { sub: 'Zombi', p: 1, t: 1 }, abilities: [{ cost: '1N', tap: true, label: 'Todos los Zombis ganan amenaza este turno', ops: [op('menaceAll')] }] }
  });
  C.mox41_fleshbag_marauder.etb = [op('fleshbag')];
  C.mox41_graf_harvest.mech = { lordAll: { sub: 'Zombi', kw: 'menace' }, abilities: [{ cost: '3N',
    label: 'Exilia una criatura de tu cementerio · Crea un Zombi 2/2', payment54: 'grave', ops: [zombie] }] };
  Object.assign(C.mtg_diregraf_captain, { allyDies: null, mech: { ...C.mtg_diregraf_captain.mech, death53: 'zombieTargetLoss' } });
  Object.assign(C.mox41_eternal_skylord, { etb: [amass(2)], mech: { herald54: ['flying'] } });
  revise('c35_gleaming_overseer', 'Al entrar, Enrola Zombis 1. Tus Zombis ficha tienen antimaleficio y amenaza.', {
    mech: { herald54: ['hexproof', 'menace'] }, etb: [amass(1)]
  });
  revise('mox41_c10_lazotep_plating', 'Enrola Zombis 1. Tú y los permanentes que controlas ganan antimaleficio hasta el final del turno.', {
    fx: [amass(1), op('plating')]
  });
  Object.assign(C.b1_fdc_120, { etb: null, allyEtb: null, mech: { ...C.b1_fdc_120.mech, noxious54: true } });
  C.mox41_lazotep_chancellor.mech = { chancellor54: true };
  C.b3_negro_08.dies = [{ k: 'mech', a: 'choose', options: [
    { label: '−1/−1 a una criatura rival', tg: 'opp', score: 6, ops: [{ k: 'pump', w: 't', p: -1, t: -1 }] },
    { label: 'Crear un Tesoro', score: 4, ops: [{ k: 'mech', a: 'treasure', n: 1 }] }
  ] }];
  revise('mox41_c10_ghoulish_procession', 'Cuando una o más criaturas que no sean ficha mueren, crea un Zombi negro 2/2 con Efímera. Solo se dispara una vez por turno.', { mech: { death53: 'procession54' } });
  C.mox41_c10_cryptbreaker.mech = { abilities: [
    { cost: '1N', tap: true, discard53: true, label: 'Gira y descarta una carta · Crea un Zombi 2/2', ops: [zombie] },
    { cost: '', payment54: 'zombies', label: 'Gira tres Zombis enderezados · Roba una carta y pierde 1 vida',
      ops: [{ k: 'draw', n: 1 }, { k: 'lose', n: 1 }] }
  ] };
  Object.assign(C.b3_negro_06, { dies: null, mech: { death53: 'midnight54' } });
  revise('mox41_c10_dreadhorde_invasion', 'En tu mantenimiento, pierdes 1 vida y Enrolas Zombis 1. Cada Zombi ficha propio que declares atacante con fuerza 6 o más gana vínculo vital hasta el final del turno.', {
    mech: { invasion54: true }, upkeep: [{ k: 'lose', n: 1 }, amass(1)]
  });
  Object.assign(C.mox41_plague_belcher, { allyDies: null, mech: { death53: 'zombieLoss' }, etb: [
    { k: 'mech', a: 'target', tg: 'own', text: 'Elige una criatura propia para ponerle dos contadores -1/-1.', then: [op('minusCounters')] }
  ] });
  revise('mox41_c10_death_baron', 'Tus Esqueletos y tus otros Zombis obtienen +1/+1 y tienen toque mortal.', { mech: { baron54: true } });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
