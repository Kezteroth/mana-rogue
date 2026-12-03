/* Pruebas v0.2.89 — Redistribución C2 (Storm), C3 (Iron Man), C4 (Da Vinci) y retirada de Ultron. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const MR = require('./load.cjs');

const assetsDir = path.resolve(__dirname, '../assets');

// 1. Validación estructural completa (ignora cartas dummy auxiliares inyectadas en tests 074/075 en mismo proceso)
const errs = MR.validate().filter(e => !/Carta «l7[45]_aux_/.test(e));
assert.deepEqual(errs, [], 'MR.validate() no debe reportar errores: ' + errs.join('; '));

// 2. Ultron retirado como personaje y rival (su carta histórica c24_074 se conserva)
assert.equal(MR.CHARACTERS.ultron, undefined, 'Ultron no debe existir en MR.CHARACTERS');
assert.equal(MR.STARTERS.ultron, undefined, 'Ultron no debe existir en MR.STARTERS');
assert.equal(MR.FOES.ultron, undefined, 'Ultron no debe existir en MR.FOES');
for (const act of MR.ACTS) {
  assert.ok(!(act.foes || []).includes('ultron'), 'Ultron no debe aparecer en act.foes');
  assert.ok(!(act.elites || []).includes('ultron'), 'Ultron no debe aparecer en act.elites');
}
assert.ok(MR.CARDS.c24_074, 'La carta histórica c24_074 debe conservarse para compatibilidad');

// 3. Storm en C2: solo personaje jugable, NO rival
assert.ok(MR.CHARACTERS.storm, 'Storm debe existir en MR.CHARACTERS');
assert.ok(MR.STARTERS.storm, 'Storm debe existir en MR.STARTERS');
assert.equal(MR.FOES.storm, undefined, 'Storm NO debe ser rival todavía');
assert.equal(MR.CHARACTERS.storm.pack, 'c2', 'Storm debe usar el sobre c2');
assert.deepEqual(MR.CHARACTERS.storm.startPacks, ['c2', 'c2'], 'Storm debe iniciar con dos sobres c2');
assert.equal(MR.PACKS.c2.img, 'art/packs/c2.webp');
assert.ok(fs.existsSync(path.join(assetsDir, MR.PACKS.c2.img)), 'Debe existir art/packs/c2.webp');
assert.ok(fs.existsSync(path.join(assetsDir, MR.CHARACTERS.storm.img)), 'Debe existir art/portraits/storm.webp');

// 4. Iron Man en C3 (manteniendo portada base c3.webp) y Da Vinci en C4 (manteniendo c4.webp)
assert.equal(MR.CHARACTERS.ironman.pack, 'c3', 'Iron Man debe pasar al sobre c3');
assert.deepEqual(MR.CHARACTERS.ironman.startPacks, ['c3', 'c3']);
assert.equal(MR.PACKS.c3.img, 'art/packs/c3.webp', 'C3 debe conservar art/packs/c3.webp');
assert.equal(MR.CHARACTERS.davinci.pack, 'c4', 'Da Vinci debe seguir en c4');
assert.equal(MR.PACKS.c4.img, 'art/packs/c4.webp', 'C4 debe conservar art/packs/c4.webp');

// 5. Exactamente 50 cartas por sobre en C2, C3 y C4 con artes locales válidos
for (const pkId of ['c2', 'c3', 'c4']) {
  const pk = MR.PACKS[pkId];
  assert.ok(pk, `Debe existir MR.PACKS.${pkId}`);
  assert.equal(pk.b1Printings.length, 50, `Sobre ${pkId} debe tener 50 cartas`);
  for (const cid of pk.b1Printings) {
    const d = MR.CARDS[cid];
    assert.ok(d, `Carta ${cid} de ${pkId} debe existir en MR.CARDS`);
    assert.ok(fs.existsSync(path.join(assetsDir, d.faceImage)), `Falta arte local de ${cid}: ${d.faceImage}`);
  }
}

// 6. Prueba de duelo + serialización JSON con Storm, Force of Nature y Tony Stark
assert.ok(MR.CARDS.c89_storm_force_of_nature, 'Debe existir Storm, Force of Nature');
assert.ok(MR.CARDS.c89_tony_stark && MR.CARDS.c89_tony_stark__b, 'Debe existir Tony Stark // The Invincible Iron Man');
assert.ok(MR.CARDS.c89_baleful_strix, 'Debe existir Baleful Strix');
assert.ok(MR.CARDS.c89_thran_dynamo, 'Debe existir Thran Dynamo');
assert.ok(MR.CARDS.c89_molten_gatekeeper, 'Debe existir Molten Gatekeeper');

const deck0 = MR.expand(MR.CHARACTERS.storm.deck);
const deck1 = MR.CHARACTERS.ironman.deck
  ? MR.expand(MR.CHARACTERS.ironman.deck)
  : (MR.CHARACTERS.ironman.tiers ? MR.expand(MR.CHARACTERS.ironman.tiers[0]) : deck0.slice());
const d1 = new MR.Duel({
  seed: 89,
  first: 0,
  players: [
    { name: 'Storm', deck: deck0 },
    { name: 'Iron Man', deck: deck1 }
  ]
});
const snap = JSON.parse(JSON.stringify(d1.s));
const d2 = MR.Duel.restore(snap);
assert.equal(d2.s.turn, d1.s.turn, 'El duelo con Storm debe restaurarse limpiamente desde JSON');

console.log('✓ test_c2_c3_c4_storm_089: OK (C2 Storm · C3 Iron Man · C4 Da Vinci · sin Ultron)');
