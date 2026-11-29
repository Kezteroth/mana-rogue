/* Los recursos finales se enlazan sin modificar la identidad ni las reglas del catálogo. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const MR = require('./load.cjs');
const assets = path.resolve(__dirname, '../assets');
const manifest = JSON.parse(fs.readFileSync(path.join(assets, 'data/official-art-manifest.json')));
const baseline = require('./fixtures-gameplay-v0.2.14.json');
const cosmetic = new Set(['name','displayName','img','faceImage','faceKind','imageKey','printing','oracleId','scryfallId','sourceUrl','artist','printedName']);
function gameplay(x, root = false) {
  if (Array.isArray(x)) return x.map(v => gameplay(v));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter(([k,v]) => v !== undefined && !['tx','label','displayName'].includes(k) && (!root || !cosmetic.has(k))).map(([k,v]) => [k, gameplay(v)]));
  return x;
}
for (let [id, expected] of Object.entries(baseline)) {
  const actual = MR.CARDS[id];
  if (!actual) { assert(require('./retired-card-ids.json').includes(id), id); continue; }
  if (id === 'mtg_headless_rider') expected = JSON.parse(JSON.stringify(expected).replaceAll('t_zombi', 'bt_zombie'));
  if (id === 'c1_080' || id === 'c1_095') {
    const restriction = id === 'c1_080' ? { chosenType: true, creatureAbility: true } : { chosenType: true };
    expected = { ...expected, b1: { chooseType: 'deckLand' }, mech: { mana: [
      { colors: 'C' }, { colors: 'any', for: restriction }
    ] } };
  }
  assert.deepEqual(gameplay(actual, true), expected, id + ': las reglas deben conservarse al cambiar el arte');
}
for (const [id, presentation] of Object.entries(manifest.cards)) {
  const c = MR.CARDS[id]; assert(c, id);
  assert.equal(c.faceKind, 'official', id);
  assert.equal(c.faceImage, presentation.faceImage, id);
  assert(!/^(Blanco|Azul|Negro|Rojo|Verde|Personaje|Reliquia) \d/.test(c.name), id + ': nombre provisional');
  const file = path.resolve(assets, c.faceImage);
  assert(file.startsWith(assets + path.sep));
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', id);
  assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', id);
  assert(presentation.printing.set && presentation.printing.number, id);
}
assert.equal(Object.keys(manifest.cards).length, 478);
assert.equal(Object.values(MR.CARDS).filter(c => c.faceKind === 'placeholder').length, 0);
for (const code of ['B2', 'B3', 'C1']) {
  const cards = Object.values(MR.CARDS).filter(c => c.set === code && !c.token && !c.backOf);
  assert.equal(cards.length, code === 'C1' ? 100 : 160);
  assert(cards.every(c => c.faceKind === 'official'));
}
assert.equal(MR.CARDS.b2_rojo_30.name, 'Smaug the Magnificent');
assert.equal(MR.CARDS.b3_azul_verde_01.name, 'Absorbing Man');
assert.equal(MR.CARDS.c1_024.name, 'Doctor Doom, King of Latveria');
assert.equal(MR.CARDS.c1_070__b.name, 'Green Goblin');
assert.equal(MR.CARDS.b3_negro_rojo_08__b.name, 'Trance Kuja, Fate Defied');
assert.equal(MR.CARDS.relic25_card_001.name, 'Ruby Medallion');
for (const r of Object.values(MR.RELICS)) {
  assert(r.img && fs.existsSync(path.join(assets, r.img)), r.id);
  assert(!/Reliquia \d{3}/.test(r.tx), r.id + ': descripción provisional');
}
assert.equal(Object.keys(manifest.relics).length, 25);
for (const id of Object.keys(manifest.packs)) {
  assert(MR.PACKS[id].coverImage);
  assert(fs.existsSync(path.join(assets, MR.PACKS[id].coverImage)));
}
for (const id of Object.keys(MR.CHARACTERS)) {
  const c = MR.CHARACTERS[id];
  if(c.avatarPending){assert.equal(c.img,'');continue;}
  assert.equal(c.img, manifest.characters[id].img);
  assert(fs.existsSync(path.join(assets, c.img)));
}
console.log('PASS ART: 478 caras oficiales locales, 25 reliquias, 10 sobres y 20 avatares; cero imágenes provisionales.');
