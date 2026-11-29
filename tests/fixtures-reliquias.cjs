/* Reliquias SOLO de prueba. Las reliquias antiguas se retiraron del juego (v0.2.14), pero varias pruebas
 * de motor las usaban como atajo para dar contadores a Dinosaurios o resiliencia a Zombis. Estas fichas
 * reproducen esos efectos para seguir probando las mecánicas; no existen en el juego real. */
module.exports = function (MR) {
  const relic = MR.add.relic;
  if (!MR.RELICS.t_sol_prueba) relic('t_sol_prueba', 'Prueba: contador a Dinosaurios', '☀️', 'Solo pruebas.', { st: { etbCounter: { f: { sub: 'Dinosaurio' }, n: 1 } }, starter: true });
  if (!MR.RELICS.t_horda_prueba) relic('t_horda_prueba', 'Prueba: resiliencia a Zombis', '🧟', 'Solo pruebas.', { starter: true, st: { anthem: { f: { sub: 'Zombi' }, kw: ['undying'] } } });
  return MR;
};
