#!/usr/bin/env node
/* Valida todo el contenido (cartas, reliquias, personajes, sobres, actos).   node tools/validar.cjs */
const MR = require('../tests/load.cjs');
const errs = MR.validate();
const fs = require('fs'), path = require('path'), assets = path.resolve(__dirname, '../assets');
const crypto = require('node:crypto');
for (const c of Object.values(MR.CARDS)) { if (c.faceKind === 'card-summary' && MR.CARDS[c.backOf]) continue; const full = path.resolve(assets, c.faceImage || ''); if (!full.startsWith(assets + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) errs.push(`Carta ${c.id}: falta la imagen completa local ${c.faceImage}`); }
const withoutPrint = Object.keys(MR.IMPRESIONES_FICHAS).filter(id => MR.CARDS[id].tokenArtPending);
for (const [id, art] of Object.entries(MR.FICHAS_SCRYFALL)) {
  const full = path.resolve(assets, art.faceImage || '');
  if (!full.startsWith(path.join(assets, 'art', 'cards', 'scryfall-tokens') + path.sep) ||
      !fs.existsSync(full) || !fs.statSync(full).isFile() ||
      crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex') !== art.sha256) {
    errs.push(`Ficha ${id}: el archivo local no coincide con la descarga de Scryfall`);
  }
}
if (withoutPrint.length) {
  const message = 'Fichas pendientes de descargar (' + withoutPrint.length + '): ' + withoutPrint.join(', ');
  if (process.argv.includes('--fichas-estrictas')) errs.push(message);
  else console.log(message);
}
// 0.2.73: las imágenes declaradas por sobres, reliquias y personajes deben existir (c2-c4 apuntaban a .png inexistentes).
for (const [kind, obj, keys] of [['Sobre', MR.PACKS, ['img', 'coverImage']], ['Reliquia', MR.RELICS, ['img']], ['Personaje', MR.CHARACTERS, ['img']]]) {
  for (const [id, o] of Object.entries(obj)) for (const k of keys) {
    const v = o[k];
    if (typeof v === 'string' && v && !/^(data:|https?:)/.test(v) && !fs.existsSync(path.resolve(assets, v))) errs.push(`${kind} ${id}: ${k} apunta a «${v}», que no existe`);
  }
}
const n = o => Object.keys(o).length;
console.log(`Contenido: ${n(MR.CARDS)} cartas · ${n(MR.RELICS)} reliquias · ${n(MR.CHARACTERS)} personajes (${n(MR.STARTERS)} jugables, ${n(MR.FOES)} rivales, ${MR.BOSSES.filter(Boolean).length} jefes) · ${n(MR.PACKS)} sobres · ${MR.ACTS.length} actos`);
for (const p of Object.values(MR.PACKS)) if (p.names) { const pend = MR.packPending(p); console.log(`Sobre ${p.name}: ${p.names.length - pend.length} de ${p.names.length} cartas disponibles${pend.length ? ` · ${pend.length} pendientes de incorporar` : ''}`); }
for (const p of Object.values(MR.PACKS)) if (p.set) { const L = Object.values(MR.CARDS).filter(d => d.set === p.set && !d.token && !d.b2Face && !d.backOf), pend = L.filter(d => d.pending).map(d => d.id); console.log(`Sobre ${p.name}: ${L.length} cartas · ${L.length - pend.length} con reglas${pend.length ? ` · ${pend.length} pendientes (${pend.slice(0, 8).join(', ')}${pend.length > 8 ? '…' : ''})` : ''}`); }
const act = MR.activeFocus();
console.log(`Tiendas bonus: ${act.length} activas (${act.join(', ')}) · preparadas sin cartas suficientes: ${Object.keys(MR.FOCUS).filter(f => !act.includes(f)).join(', ') || 'ninguna'}`);
if (errs.length) { console.log(`\n${errs.length} error(es):`); for (const e of errs) console.log('  ✗ ' + e); process.exit(1); }
require('../tests/test_reglas_tribales.cjs');
require('../tests/test_revision_cartas_046.cjs');
require('../tests/test_revision_cartas_047.cjs');
require('../tests/test_revision_cartas_048.cjs');
require('../tests/test_revision_cartas_049.cjs');
require('../tests/test_fichas_050.cjs');
require('../tests/test_revision_cartas_051.cjs');
require('../tests/test_revision_cartas_052.cjs');
require('../tests/test_revision_cartas_053.cjs');
require('../tests/test_revision_cartas_054.cjs');
require('../tests/test_revision_cartas_055.cjs');
require('../tests/test_revision_cartas_056.cjs');
require('../tests/test_revision_cartas_057.cjs');
require('../tests/test_revision_cartas_058.cjs');
require('../tests/test_revision_cartas_059.cjs');
require('../tests/test_revision_cartas_060.cjs');
require('../tests/test_revision_cartas_061.cjs');
require('../tests/test_revision_cartas_062.cjs');
require('../tests/test_revision_cartas_063.cjs');
require('../tests/test_revision_cartas_064.cjs');
require('../tests/test_revision_cartas_065.cjs');
require('../tests/test_revision_cartas_066.cjs');
require('../tests/test_revision_cartas_067.cjs');
require('../tests/test_revision_cartas_068.cjs');
require('../tests/test_revision_cartas_069.cjs');
require('../tests/test_revision_cartas_072.cjs');
require('../tests/test_revision_cartas_073.cjs');
require('../tests/test_revision_cartas_074.cjs');
require('../tests/test_revision_cartas_075.cjs');
require('../tests/test_revision_cartas_076.cjs');
require('../tests/test_revision_cartas_077.cjs');
require('../tests/test_revision_cartas_078.cjs');
require('../tests/test_revision_cartas_079.cjs');
require('../tests/test_revision_cartas_080.cjs');
require('../tests/test_revision_cartas_081.cjs');
require('../tests/test_revision_cartas_082.cjs');
require('../tests/test_revision_cartas_083.cjs');
require('../tests/test_revision_cartas_084.cjs');
require('../tests/test_revision_cartas_085.cjs');
require('../tests/test_revision_cartas_086.cjs');
require('../tests/test_revision_cartas_087.cjs');
require('../tests/test_revision_cartas_088.cjs');
require('../tests/test_c2_c3_c4_storm_089.cjs');
require('../tests/test_revision_cartas_089.cjs');
require('../tests/test_revision_cartas_090.cjs');
require('../tests/test_rendimiento_092.cjs');
require('../tests/test_fase1_093.cjs');
require('../tests/test_economia_094.cjs');
require('../tests/test_web_095_dom.cjs');
require('../tests/test_lote_096.cjs');
// Asíncrona: en proceso propio para que ninguna prueba posterior con process.exit la corte (falla → validar sale con error).
require('node:child_process').execFileSync(process.execPath, [require('node:path').join(__dirname, '../tests/test_habilidades_096_dom.cjs')], { stdio: 'inherit' });
// v0.2.97: carga la interfaz real en un MR propio; en proceso aparte para no contaminar a las siguientes.
require('node:child_process').execFileSync(process.execPath, [require('node:path').join(__dirname, '../tests/test_expedicion_097_dom.cjs')], { stdio: 'inherit' });
require('../tests/test_enganches_ui.cjs');
require('../tests/test_tienda_niveles_070.cjs');
require('../tests/test_rework_091.cjs');
require('../tests/test_rework_091_dom.cjs');
require('../tests/test_botin_102.cjs');
require('node:child_process').execFileSync(process.execPath, ['--test', require('node:path').join(__dirname, '../tests/test_eventos_102.cjs')], { stdio: 'inherit' });
require('node:child_process').execFileSync(process.execPath, ['--test', require('node:path').join(__dirname, '../tests/test_alivio_smaug_102.cjs')], { stdio: 'inherit' });
require('node:child_process').execFileSync(process.execPath, ['--test', require('node:path').join(__dirname, '../tests/test_alivio_smaug_102_dom.cjs')], { stdio: 'inherit' });
require('../tests/test_fx_070_dom.cjs');
// Pruebas en proceso propio: test_fx_070_dom termina con process.exit y cortaría las asíncronas registradas detrás.
// Si una falla, execFileSync lanza y validar.cjs sale con código distinto de 0.
const enProceso = f => require('node:child_process').execFileSync(process.execPath, [require('node:path').join(__dirname, '../tests', f)], { stdio: 'inherit' });
enProceso('test_fx_071_dom.cjs');
// 0.2.72: sucesoras de las 6 pruebas antiguas retiradas (conservan sus casos vigentes)
for (const f of ['test_legado_022_cartas.cjs', 'test_legado_024_artifices.cjs', 'test_legado_024_ui.cjs', 'test_legado_mana_ui.cjs', 'test_legado_026_dom.cjs', 'test_legado_017_dom.cjs']) enProceso(f);
// 0.2.73: sucesoras de las 22 pruebas antiguas (las lentas, con estreses de duelos IA, van solo en npm test)
for (const f of [
  'test_legado_023_animaciones.cjs',
  'test_legado_021_reliquias_dom.cjs',
  'test_legado_019_paso_final.cjs',
  'test_legado_016_mayhem.cjs',
  'test_legado_020_tienda.cjs',
  'test_legado_020_tienda_dom.cjs',
  'test_legado_018_pendientes_dom.cjs',
  'test_legado_029_expedicion.cjs',
  'test_legado_026_dinosaurios.cjs',
  'test_legado_cartas_completas.cjs',
  'test_legado_b1.cjs',
  'test_legado_b2.cjs',
  'test_legado_coleccion.cjs',
  'test_legado_grimgrin.cjs',
  'test_legado_pantlaza.cjs',
  'test_legado_034_heroes.cjs'
]) enProceso(f);
console.log('✓ Sin errores');
