'use strict';
/* Mana Rogue v0.2.71 — halos sin borde de rareza, emblema y transformación de nivel de tienda,
 * presentación en grande (entradas y contadores sobre una sola carta) y selector tras la presentación. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const M = require('./load.cjs');
const { CARDS: C, Duel } = M;

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const src = rel => fs.readFileSync(path.join(ASSETS, rel), 'utf8');

let passed = 0;
let failed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log('PASS 071-fx:', name); }
  catch (e) { failed++; console.error('FAIL 071-fx:', name, '\n', e.stack); }
}

function bootDom(opts = {}) {
  const { window, document } = parseHTML('<!doctype html><html><body><div id="app"></div><div id="overlay"></div><div id="fx"></div></body></html>');
  const proto = window.Element.prototype;
  proto.getBoundingClientRect = function () { return { left: 120, top: 200, right: 200, bottom: 310, width: 80, height: 110 }; };
  proto.animate = function () { return { finished: Promise.resolve(), playState: 'finished', pause() {}, play() {}, finish() {}, cancel() {} }; };
  if (typeof window.getComputedStyle !== 'function') window.getComputedStyle = () => ({ position: 'relative' });
  const store = new Map();
  const localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); }, clear: () => store.clear() };
  const sandbox = {
    window, document, localStorage,
    navigator: { vibrate: () => true },
    matchMedia: () => ({ matches: !!opts.reducedMotion }),
    getComputedStyle: window.getComputedStyle,
    setTimeout, clearTimeout,
    requestAnimationFrame: fn => setTimeout(fn, 0), cancelAnimationFrame: id => clearTimeout(id),
    console, Math, Date, Set, Map, WeakMap, Array, Object, String, Number, Boolean, Promise, JSON, RegExp, Error,
    MR: Object.assign({}, M)
  };
  sandbox.window.MR = sandbox.MR;
  sandbox.window.localStorage = localStorage;
  sandbox.window.matchMedia = sandbox.matchMedia;
  sandbox.window.innerWidth = 390;
  sandbox.window.innerHeight = 844;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const rel of ['js/ui-core.js', 'js/arte.js', 'js/ui-present.js', 'js/ui-duel.js', 'js/ui-fx-bus.js', 'js/ui-fx-070.js', 'js/ui-themes-070.js', 'js/ui-fx-071.js', 'js/ui-packs.js']) {
    vm.runInContext(src(rel), ctx, { filename: rel });
  }
  sandbox.MR.UI.fast = opts.fast !== false;
  return { MR: sandbox.MR, UI: sandbox.MR.UI, document };
}

function makeGame(seed) {
  const g = new Duel({ players: [
    { name: 'Jugador', deck: Array(12).fill('mtg_plains').concat(Array(28).fill('c1_1')) },
    { name: 'Rival', deck: Array(12).fill('mtg_swamp').concat(Array(28).fill('c2_1')) }
  ], seed });
  g.s.phase = 'main1'; g.s.turn = 1; g.s.active = 0;
  return g;
}

async function runAll() {
  await test('1. Sin luz de rareza alrededor de la carta: el halo ilustrado queda a la vista (tienda y sobres)', () => {
    const css = src('css/style.css'), css70 = src('css/fx-070.css'), css71 = src('css/fx-071.css');
    assert(!/\.flip\.on\.r[23] \.card\s*\{[^}]*box-shadow/.test(css), 'style.css no debe pintar box-shadow de rareza en la carta del sobre');
    assert(!/\.flip\.on\.myth \.card\s*\{[^}]*box-shadow/.test(css), 'style.css no debe pintar box-shadow mítico en la carta del sobre');
    assert(!css70.includes('.flip.open'), 'ui-packs marca la carta girada con .on, no .open');
    assert(css70.includes('.flip.on .pack-halo'), 'El halo del sobre aparece al girar la carta (.flip.on)');
    assert(!/fx71(?:Img|PackHalo)Spin/.test(css70), 'Los marcos no giran');
    assert(css70.includes('.flip img.pack-halo-rare { filter:'));
    assert(css70.includes('.flip img.pack-halo-mythic { filter:'));
    assert(!css70.includes('img.pack-halo-uncommon { filter:'), 'El azul se conserva sin filtro');
    const run = src('js/ui-run.js');
    assert(run.includes("haloArt ? ' has-art' : ''"), 'El halo con ilustración lleva .has-art (sin el anillo CSS de reserva)');
    assert(css71.length > 0);
  });

  await test('1b. Un sobre revela los tres marcos ilustrados y no pone halo en comunes', () => {
    const { MR, UI, document } = bootDom();
    const p = MR.PACKS.c5, odds = MR.Run.packOdds('c5').groups;
    const cards = [odds.common[0], odds.uncommon[0],
      odds.premium.find(id => !MR.packRarity(p, id).mythic),
      odds.premium.find(id => MR.packRarity(p, id).mythic)];
    assert(cards.every(Boolean), 'C5 ofrece las cuatro rarezas de la prueba');
    UI.sfx.on = false;
    UI.openPacks([{ pack: 'c5', cards, fresh: cards.map(() => false) }], () => {});
    UI.actions.thTap();
    UI.actions.thSkip();
    const flips = [...document.querySelectorAll('#theatre .flip.on')];
    assert.equal(flips.length, 4);
    assert.equal(flips[0].querySelector('.pack-halo'), null);
    ['uncommon', 'rare', 'mythic'].forEach((rarity, i) => {
      const frame = flips[i + 1].querySelector('img.pack-halo-' + rarity);
      assert.equal(frame?.getAttribute('src'), 'art/fx/halo_uncommon.png');
    });
    assert.equal(document.querySelectorAll('#theatre .pk-burst').length, 0, 'Sin destellos al revelar');
  });

  await test('1c. Arrastrar el sobre inclina sin abrir; un toque abre y no salta', () => {
    const { UI, document } = bootDom({ fast: false });
    UI.sfx.on = false;
    const pack = 'pk_prem_rares', card = M.Run.packOdds(pack).groups.premium[0];
    UI.openPacks([{ pack, cards: [card], fresh: [false] }], () => {});
    const target = document.querySelector('.pk3d-target'), model = target.querySelector('.pk3d-model');
    assert.ok(model.querySelector('.pk3d-body .pk3d-fallback'), 'los sobres sin portada también tienen volumen');
    const fire = (type, x, y, pointerType = 'touch') => target.dispatchEvent(Object.assign(
      new document.defaultView.Event(type, { bubbles: true, cancelable: true }),
      { pointerType, pointerId: 1, button: 0, isPrimary: true, clientX: x, clientY: y }));
    fire('pointermove', 170, 210, 'mouse');
    assert.ok(model.classList.contains('tilting'));
    fire('pointerdown', 145, 215);
    fire('pointermove', 80, 235);
    assert.ok(parseFloat(model.style.getPropertyValue('--ry')) < 0);
    fire('pointermove', 205, 220);
    assert.ok(parseFloat(model.style.getPropertyValue('--ry')) > 0);
    fire('pointerup', 205, 220);
    fire('click', 205, 220);
    assert.ok(!model.classList.contains('ripping'), 'el clic sintético después del arrastre no abre');
    assert.ok(!model.classList.contains('tilting'), 'se centra al soltar');
    assert.ok(!document.querySelector('#th-open').hidden);
    fire('pointerdown', 145, 215);
    fire('pointerup', 145, 215);
    fire('click', 145, 215);
    assert.ok(model.classList.contains('ripping'), 'un toque sin arrastre abre el sobre');
    assert.ok(!document.querySelector('#th-skip').hidden);
    UI.actions.thTap();
    assert.equal(document.querySelectorAll('.flip.on').length, 0, 'un segundo toque no salta el giro');
    UI.actions.thSkip();
    assert.equal(document.querySelectorAll('.flip.on').length, 1);
  });

  await test('2. Banner de nivel con emblema grande, número, progresión 1..7 y botón de mejora', () => {
    const run = src('js/ui-run.js');
    for (const k of ['shop-lvl-badge', 'shop-lvl-emblem', 'shop-lvl-img', 'shop-lvl-text', 'shop-lvl-pips', 'shop-upgrade-btn']) assert(run.includes(k), `Falta ${k} en el banner`);
    assert(run.includes('UI.fx071.shopLevelUp(from, to)'), 'La tienda lanza la transformación del emblema al mejorar');
    assert(run.includes('shopLvlUpFx = { from: fromLvl, to: res.level }'), 'shopUpgrade recuerda el nivel anterior y el nuevo');
    const css71 = src('css/fx-071.css');
    assert(/\.shop-lvl-emblem\s*\{[^}]*width:\s*84px/.test(css71), 'El emblema del banner mide 84 px');
    const { MR } = bootDom();
    for (let i = 1; i <= 7; i++) assert(MR.ART && MR.ART['ui.shop_level_' + i], `Arte ui.shop_level_${i} registrado`);
  });

  await test('2b. Mejorar tienda: el emblema viejo se transforma en el nuevo, se puede saltar y deja el banner con su pulso', () => {
    const { UI, document } = bootDom({ fast: false });
    document.body.insertAdjacentHTML('beforeend', '<button class="shop-lvl-badge"><span class="shop-lvl-emblem"></span></button>');
    UI.fx071.shopLevelUp(2, 3);
    const st = document.querySelector('.fx71-lvl-stage');
    assert(st, 'Aparece el escenario de la mejora');
    assert(st.querySelector('.fx71-lvl-emb.old') && st.querySelector('.fx71-lvl-emb.new'), 'Emblema viejo y nuevo');
    assert(st.textContent.includes('Nivel 3'), 'El título anuncia el nivel nuevo');
    st.dispatchEvent(new document.defaultView.Event('click'));
    assert.equal(document.querySelector('.fx71-lvl-stage'), null, 'Un toque lo salta y limpia el escenario');
    assert(document.querySelector('.shop-lvl-badge').classList.contains('lvl-pop'), 'El banner hace su pulso');
    UI.fx071.clear();
  });

  await test('2c. En modo rápido o con movimiento reducido solo pulsa el banner', () => {
    for (const o of [{ fast: true }, { fast: false, reducedMotion: true }]) {
      const { UI, document } = bootDom(o);
      document.body.insertAdjacentHTML('beforeend', '<button class="shop-lvl-badge"><span class="shop-lvl-emblem"></span></button>');
      UI.fx071.shopLevelUp(1, 2);
      assert.equal(document.querySelector('.fx71-lvl-stage'), null);
      assert(document.querySelector('.shop-lvl-badge').classList.contains('lvl-pop'));
    }
  });

  await test('3. Las cartas que entran se presentan en grande con los efectos de invocación', () => {
    const duel = src('js/ui-duel.js');
    assert(duel.includes('if (land && !e.free)'), 'Solo las tierras saltan directo al campo');
    assert(duel.includes('const bigSummon = permanent && !land && !RM'), 'Los permanentes no tierra hacen la invocación sobre la carta grande');
    assert(/if \(bigSummon\) \{[\s\S]{0,400}D\.presented[\s\S]{0,400}impactFx\(nr, 'summon'/.test(duel), 'La invocación se pinta sobre la presentación y se recuerda la carta');
    assert(duel.includes('D.presented && D.presented.has(e.uid)'), 'Al aterrizar no se repite la invocación en la copia pequeña');
    assert(duel.includes('function isBossCard(d)'), 'Las cartas épicas llevan la presentación de jefe');
  });

  await test('3b. Contadores sobre una sola carta: presentación grande, el juego espera y no deja restos', async () => {
    const { UI, document } = bootDom({ fast: false });
    const g = makeGame(71);
    const cId = Object.keys(C).find(id => C[id].type === 'creature' && !C[id].token);
    const pA = g.enter(0, { id: cId, uid: g.s.n++ });
    const pB = g.enter(0, { id: cId, uid: g.s.n++ });
    UI.fast = true; UI.startDuel(g, { title: 'Contadores 071' }); UI.fast = false;
    const ctx = { rectOfUid: () => ({ left: 120, top: 200, width: 80, height: 110 }), nodeOf: uid => document.querySelector(`[data-uid="${uid}"]`) };
    assert(UI.fx070.playPostSync.fx071, 'playPostSync está enganchado por fx071');

    const p = UI.fx070.playPostSync([{ t: 'ctr', uid: pA.uid, n: 1 }, { t: 'ctr', uid: pA.uid, n: 1 }], g, ctx);
    const spot = document.querySelector('#fx .fx71-spot');
    assert(spot, 'La carta sale en grande');
    assert(spot.querySelector('.fx71-spot-card'), 'Con la carta presentada');
    assert(spot.textContent.includes('+2 contadores +1/+1'), 'Agrupa los contadores de la misma carta');
    assert.equal(getComputedStyleCheck(), true);
    await p;
    assert.equal(document.querySelector('.fx71-spot'), null, 'Se cierra al terminar');
    assert.equal(document.querySelectorAll('#fx .fx71-orb, #fx .fx71-ring, #fx .fx71-burst').length, 0, 'Sin orbes ni anillos huérfanos');

    const p2 = UI.fx070.playPostSync([{ t: 'ctr', uid: pA.uid, n: 1 }, { t: 'ctr', uid: pB.uid, n: 1 }], g, ctx);
    assert.equal(document.querySelector('.fx71-spot'), null, 'Con varias cartas sigue la animación de grupo');
    await p2;
    UI.fx071.clear();
  });

  await test('3c. clear() cancela la presentación y la transformación de tienda', () => {
    const { UI, document } = bootDom({ fast: false });
    const cId = Object.keys(C).find(id => C[id].type === 'creature' && !C[id].token);
    UI.fx071.spotlight(cId, { caption: 'x' });
    UI.fx071.shopLevelUp(1, 2);
    assert(document.querySelector('.fx71-spot') && document.querySelector('.fx71-lvl-stage'));
    UI.fx071.clear();
    assert.equal(document.querySelectorAll('.fx71-spot, .fx71-lvl-stage').length, 0);
    const duel = src('js/ui-duel.js');
    assert(/UI\.actions\.duelDone = \(\) => \{[^\n]*UI\.fx071\?\.clear\?\.\(\)/.test(duel), 'Terminar el duelo limpia la presentación grande');
    assert(/UI\.actions\.duelExit = \(\) => \{[^\n]*UI\.fx071\?\.clear\?\.\(\)/.test(duel), 'Salir del duelo limpia la presentación grande');
  });

  await test('4. Una decisión al entrar (Herald\'s Horn…) espera a que termine la presentación grande', () => {
    const duel = src('js/ui-duel.js');
    assert(!duel.includes('if (g.s.pending?.pl !== 0) {'), 'animate() ya no se salta la presentación cuando queda una decisión del jugador');
    assert(/function pump\(\)[\s\S]*showPick/.test(duel), 'El selector sigue saliendo desde pump()');
  });

  await test('Estado del duelo intacto: la presentación no escribe en g.s', async () => {
    const { UI, document } = bootDom({ fast: false });
    const g = makeGame(72);
    const cId = Object.keys(C).find(id => C[id].type === 'creature' && !C[id].token);
    const pA = g.enter(0, { id: cId, uid: g.s.n++ });
    UI.fast = true; UI.startDuel(g, { title: 'Estado 071' }); UI.fast = false;
    const before = JSON.stringify(g.s);
    await UI.fx070.playPostSync([{ t: 'ctr', uid: pA.uid, n: 6 }], g, { rectOfUid: () => null, nodeOf: () => null });
    assert.equal(JSON.stringify(g.s), before, 'g.s sin cambios');
    const r = Duel.restore(JSON.parse(JSON.stringify(g.s)));
    assert(r && r.s, 'El estado sigue siendo serializable');
    assert.equal(document.querySelectorAll('.fx71-spot').length, 0);
  });

  console.log(JSON.stringify({ fx071DomTests: passed + failed, passed, failed }));
  process.exit(failed ? 1 : 0);
}

function getComputedStyleCheck() {
  const css71 = src('css/fx-071.css');
  return /\.fx71-spot\s*\{[^}]*pointer-events:\s*auto/.test(css71);   // bloquea toques mientras dura
}

runAll().catch(err => { console.error(err); process.exit(1); });
