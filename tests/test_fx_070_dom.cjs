'use strict';
/* Mana Rogue v0.2.70 — Pruebas DOM y animaciones (Secciones C–J) con linkedom. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const M = require('./load.cjs');
const { CARDS: C, Duel } = M;

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log('PASS 070-fx:', name);
  } catch (e) {
    failed++;
    console.error('FAIL 070-fx:', name, '\n', e.stack);
  }
}

function bootDom(opts = {}) {
  const { window, document } = parseHTML('<!doctype html><html><body><div id="app"></div><div id="overlay"></div><div id="fx"></div></body></html>');

  const proto = window.Element.prototype;
  proto.getBoundingClientRect = function () {
    return { left: 120, top: 200, right: 200, bottom: 310, width: 80, height: 110 };
  };
  proto.animate = function () {
    return { finished: Promise.resolve(), playState: 'finished', pause() {}, play() {}, finish() {}, cancel() {} };
  };
  if (typeof window.getComputedStyle !== 'function') {
    window.getComputedStyle = () => ({ position: 'relative' });
  }

  const store = new Map(Object.entries(opts.storage || {}));
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: k => { store.delete(k); },
    clear: () => store.clear()
  };

  const sandbox = {
    window,
    document,
    localStorage,
    navigator: { vibrate: () => true },
    matchMedia: () => ({ matches: !!opts.reducedMotion }),
    getComputedStyle: window.getComputedStyle,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: fn => setTimeout(fn, 0),
    cancelAnimationFrame: id => clearTimeout(id),
    console,
    Math,
    Date,
    Set,
    Map,
    WeakMap,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Promise,
    JSON,
    RegExp,
    Error,
    MR: Object.assign({}, M)
  };
  sandbox.window.MR = sandbox.MR;
  sandbox.window.localStorage = localStorage;
  sandbox.window.matchMedia = sandbox.matchMedia;
  sandbox.window.innerWidth = 390;
  sandbox.window.innerHeight = 844;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  const uiFiles = ['js/arte.js', 'js/ui-core.js', 'js/ui-present.js', 'js/ui-duel.js', 'js/ui-fx-bus.js', 'js/ui-fx-070.js', 'js/ui-themes-070.js'];
  for (const rel of uiFiles) {
    const code = fs.readFileSync(path.join(ASSETS, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  sandbox.MR.UI.fast = true;
  return { sandbox, MR: sandbox.MR, UI: sandbox.MR.UI, document, localStorage };
}

function makeSimpleGame(seed = 42) {
  const deckA = Array(12).fill('mtg_plains').concat(Array(28).fill('c1_1'));
  const deckB = Array(12).fill('mtg_swamp').concat(Array(28).fill('c2_1'));
  const g = new Duel({
    players: [
      { name: 'Jugador', deck: deckA },
      { name: 'Rival', deck: deckB }
    ],
    seed
  });
  // Salir de mulligan a main1 para pruebas de tablero
  g.s.phase = 'main1';
  g.s.turn = 1;
  g.s.active = 0;
  return g;
}

async function runAll() {
  await test('D.1 Perfil FX fijo en Completo, ritmo Normal y limpieza de localStorage heredado', () => {
    const { UI, localStorage } = bootDom({
      storage: { 'mana-rogue-fx-quality': '0', 'mana-rogue-speed': '2', 'mana-rogue-pace-v2': 'agile' }
    });
    assert.equal(UI.fxProfile().name, 'Completo', 'Debe ignorar mana-rogue-fx-quality=0 y usar Completo');
    assert.equal(UI.speed, 1, 'UI.speed debe estar fijado en 1');
    assert.equal(UI.present.getPace(), 'normal', 'El ritmo debe estar fijado en normal');
    assert.equal(localStorage.getItem('mana-rogue-fx-quality'), null, 'Clave heredada fx-quality limpiada');
    assert.equal(localStorage.getItem('mana-rogue-speed'), null, 'Clave heredada speed limpiada');
    assert.equal(localStorage.getItem('mana-rogue-pace-v2'), null, 'Clave heredada pace-v2 limpiada');
  });

  await test('D.1 & J Menú de duelo y rendimiento sin los 3 selectores; Rendirse pide confirmación y Salir usa botón propio', () => {
    const { UI, document } = bootDom();
    const g = makeSimpleGame(11);
    UI.startDuel(g, { title: 'Prueba 070' });
    UI.actions.duelMenu();
    const menuHtml = document.getElementById('overlay').innerHTML;
    assert(!menuHtml.includes('cycleSpeedDuel'), 'No debe existir selector de velocidad en duelMenu');
    assert(!menuHtml.includes('cyclePaceDuel'), 'No debe existir selector de ritmo en duelMenu');
    assert(!menuHtml.includes('cycleFxDuel'), 'No debe existir selector de efectos en duelMenu');
    assert(menuHtml.includes('btn-exit') && menuHtml.includes('data-a="duelExit"'), 'Botón Salir presente');
    assert(menuHtml.includes('btn-surrender') && menuHtml.includes('data-a="confirmConcede"'), 'Botón Rendirse pide confirmación');

    UI.actions.confirmConcede();
    assert.equal(g.s.winner, null, 'Confirmar rendición no debe rendirse todavía');
    const confHtml = document.getElementById('overlay').innerHTML;
    assert(confHtml.includes('data-a="concede"') && confHtml.includes('data-a="duelMenu"'), 'Modal de confirmación tiene aceptar y cancelar');

    UI.actions.duelPerf();
    const perfHtml = document.getElementById('overlay').innerHTML;
    assert(!perfHtml.includes('setFxPerf'), 'No debe existir setFxPerf en duelPerf');
    assert(!perfHtml.includes('cycleSpeedPerf'), 'No debe existir cycleSpeedPerf en duelPerf');
  });

  await test('D.2 EVENT_TABLE tiene duraciones ampliadas y nuevas entradas 070', () => {
    const { UI } = bootDom();
    const T = UI.fxBus.EVENT_TABLE;
    assert(T.cast.duration >= 750);
    assert(T.die.duration >= 1100);
    assert(T.exile.duration >= 1050);
    assert(T.strikes.duration >= 650);
    assert(T.dmg.duration >= 550);
    assert(T.ctr.duration >= 450);
    assert(T.turn.duration >= 700);
    assert(T.storm && T.copy && T.landfall && T.proliferate && T.reanimate);
  });

  await test('C.1 Escudo de bloqueo y espada orientados hacia la línea de combate (.edge-top jugador, .edge-bottom rival)', () => {
    const { UI, document } = bootDom();
    const g = makeSimpleGame(22);
    const cId = Object.keys(C).find(id => C[id].type === 'creature' && !C[id].token);
    const p0 = g.enter(0, { id: cId, uid: g.s.n++ });
    const p1 = g.enter(1, { id: cId, uid: g.s.n++ });
    g.s.attackers = [p1.uid];
    g.s.blocks = { [p1.uid]: [p0.uid] };

    UI.startDuel(g, { title: 'Combate C.1' });
    const n0 = document.querySelector(`[data-uid="${p0.uid}"] .p-badge`);
    const n1 = document.querySelector(`[data-uid="${p1.uid}"] .p-badge`);
    assert(n0 && n0.classList.contains('edge-top') && n0.classList.contains('is-blocking'), 'Bloqueadora del jugador lleva .edge-top');
    assert(n1 && n1.classList.contains('edge-bottom') && n1.classList.contains('is-attacking'), 'Atacante del rival lleva .edge-bottom');
  });

  await test('C.2 Medallones de palabras clave con prioridad defensiva, tope 3 + "+N" y pulso al ganar habilidad', () => {
    const { UI, document } = bootDom();
    const g = makeSimpleGame(33);
    const cId = Object.keys(C).find(id => C[id].type === 'creature' && !C[id].token && !(C[id].kw || []).length);
    const perm = g.enter(0, { id: cId, uid: g.s.n++ });
    perm.tkw = ['haste', 'flying', 'deathtouch', 'hexproof', 'indestructible'];

    UI.startDuel(g, { title: 'Keywords C.2' });
    const meds = [...document.querySelectorAll(`[data-uid="${perm.uid}"] .p-kws .kw-med`)];
    assert.equal(meds.length, 4, '3 medallones visibles + 1 indicador +N');
    assert.equal(meds[0].dataset.kw, 'hexproof', 'Defensiva hexproof primero');
    assert.equal(meds[1].dataset.kw, 'indestructible', 'Defensiva indestructible segundo');
    assert.equal(meds[2].dataset.kw, 'deathtouch', 'deathtouch tercero');
    assert(meds[3].classList.contains('kw-more') && meds[3].textContent === '+2', 'Indicador +2 presente');

    const duelSrc = fs.readFileSync(path.join(ASSETS, 'js/ui-duel.js'), 'utf8');
    assert(duelSrc.includes('kw-gained') && duelSrc.includes('prevKws'), 'Detección de kw-gained presente en ui-duel.js');
  });

  await test('E. Tormenta: 3 hechizos + carta con tormenta emite evento storm=4 y muestra #storm-hud-0', async () => {
    const { UI, document } = bootDom();
    const g = makeSimpleGame(44);
    assert.equal(M.isStormCard('mox41_c14_grapeshot'), true);
    assert.equal(M.isStormCard('mox41_haze_of_rage'), true);
    assert.equal(M.isStormCard('mox41_empty_the_warrens'), true);

    g.s.active = 0;
    const key = g.s.turn + ':0';
    g.s.c35SpellsTurn = { [key]: 3 };
    const stormCard = { id: 'mox41_c14_grapeshot', uid: g.s.n++ };
    g.fx = [];
    g.afterCast(0, { card: stormCard, zone: 'hand' });
    const stormEv = g.fx.find(e => e.t === 'storm');
    assert(stormEv, 'Debe emitirse evento informativo storm');
    assert.equal(stormEv.count, 4, '3 hechizos previos + hechizo con tormenta = 4');

    UI.startDuel(g, { title: 'Tormenta E' });
    const hudStorm = document.getElementById('storm-hud-0');
    assert(hudStorm, 'Debe mostrarse #storm-hud-0 en el HUD');
    assert.equal(hudStorm.dataset.storm, '4', 'El contador HUD debe mostrar 4');

    await UI.fx070.playStorm(stormEv, g, {});
    assert.equal(document.getElementById('fx').children.length, 0, 'Sin nodos huérfanos en #fx tras playStorm');
  });

  await test('F. Contadores agrupados: 1 carta (1-4 y >=5), varias cartas y negativos, sin huérfanos en #fx', async () => {
    const { UI, document } = bootDom();
    const g = makeSimpleGame(55);
    const cId = Object.keys(C).find(id => C[id].type === 'creature' && !C[id].token);
    const pA = g.enter(0, { id: cId, uid: g.s.n++ });
    const pB = g.enter(0, { id: cId, uid: g.s.n++ });
    UI.startDuel(g, { title: 'Contadores F' });
    const ctx = {
      rectOfUid: uid => document.querySelector(`[data-uid="${uid}"]`)?.getBoundingClientRect() || { left: 120, top: 200, width: 80, height: 110 },
      nodeOf: uid => document.querySelector(`[data-uid="${uid}"]`)
    };

    await UI.fx070.playCounters([{ t: 'ctr', uid: pA.uid, n: 2 }], g, ctx);
    assert.equal(document.getElementById('fx').children.length, 0, 'Sin huérfanos tras 1 carta (1-4)');

    await UI.fx070.playCounters([{ t: 'ctr', uid: pA.uid, n: 6 }], g, ctx);
    assert.equal(document.getElementById('fx').children.length, 0, 'Sin huérfanos tras 1 carta (>=5)');

    await UI.fx070.playCounters([{ t: 'ctr', uid: pA.uid, n: 1 }, { t: 'ctr', uid: pB.uid, n: -2 }], g, ctx);
    assert.equal(document.getElementById('fx').children.length, 0, 'Sin huérfanos tras múltiples cartas');
  });

  await test('G, H, I. Eventos copy, landfall y cause:sacrifice + animaciones sin huérfanos en #fx', async () => {
    const { UI, document } = bootDom();
    const g = makeSimpleGame(66);
    const cId = Object.keys(C).find(id => C[id].type === 'creature' && !C[id].token);
    const lfId = Object.keys(C).find(id => C[id].col && C[id].col.landfall);
    const pA = g.enter(0, { id: cId, uid: g.s.n++ });
    if (lfId) g.enter(0, { id: lfId, uid: g.s.n++ });

    g.fx = [];
    const copies = g.copyTokens(0, pA, 2);
    assert.equal(copies.length, 2);
    const copyEv = g.fx.find(e => e.t === 'copy');
    assert(copyEv && copyEv.src === pA.uid && copyEv.made.length === 2, 'copyTokens emite evento copy');

    g.fx = [];
    g.enter(0, { id: 'mtg_plains', uid: g.s.n++ });
    const lfEv = g.fx.find(e => e.t === 'landfall');
    if (lfId) assert(lfEv && lfEv.sources.length >= 1, 'Entrar tierra con fuente landfall emite evento landfall');

    g.fx = [];
    g.sacrifice([pA]);
    const sacEv = g.fx.find(e => e.t === 'die' && e.uid === pA.uid);
    assert(sacEv && sacEv.cause === 'sacrifice', 'sacrifice marca cause:sacrifice en evento die');

    UI.startDuel(g, { title: 'FX G-I' });
    const ctx = {
      rectOfUid: () => ({ left: 120, top: 200, width: 80, height: 110 }),
      nodeOf: () => null
    };
    await UI.fx070.playCopy(copyEv, g, ctx);
    if (lfEv) await UI.fx070.playLandfall(lfEv, g, ctx);
    UI.fx070.playSacrifice({ r: { left: 120, top: 200, width: 80, height: 110 }, n: null });
    UI.fx070.playReanimate({ pl: 0 }, ctx);
    UI.fx070.playTransform({ uid: copies[0].uid }, ctx);
    UI.fx070.playProliferate({ targets: [copies[0].uid] }, ctx);
    UI.fx070.playBounce({ uid: copies[0].uid }, ctx);
    UI.fx070.playMill({ pl: 0, n: 3 });
    UI.fx070.playDiscard({ uid: copies[0].uid }, ctx);
    UI.fx070.playLifeDrain([{ t: 'life', pl: 1, n: -3 }, { t: 'life', pl: 0, n: 3 }]);

    await new Promise(r => setTimeout(r, 150));
    assert.equal(document.getElementById('fx').children.length, 0, 'Cero capas huérfanas en #fx tras todas las mecánicas');
  });


  await test('Tanda 3: las 34 claves están registradas en MR.ART, existen en assets/art/fx/, ui-packs usa halo_uncommon y clear() limpia #fx', () => {
    const { UI, document } = bootDom();
    const TANDA3_KEYS = [
      'ui.shop_level_1', 'ui.shop_level_2', 'ui.shop_level_3', 'ui.shop_level_4', 'ui.shop_level_5', 'ui.shop_level_6', 'ui.shop_level_7',
      'ui.shop_levelup', 'fx.shop_levelup', 'fx.halo_uncommon',
      'sys.surrender', 'sys.exit', 'ui.button_danger',
      'state.storm', 'fx.storm_cloud', 'fx.storm_bolt', 'fx.storm_ring',
      'fx.counter_plus', 'fx.counter_minus', 'fx.absorb_ring', 'fx.growth_burst', 'fx.wither',
      'fx.copy_mirror', 'fx.copy_split', 'fx.copy_sparkles',
      'fx.quake_cracks', 'fx.quake_debris', 'fx.landfall_pulse',
      'fx.sacrifice', 'fx.reanimate', 'fx.transform', 'fx.proliferate', 'fx.bounce',
      'ui.kw_plate'
    ];
    assert.equal(TANDA3_KEYS.length, 34);
    for (const k of TANDA3_KEYS) {
      const rel = M.ART && M.ART[k];
      assert(rel, `Falta clave ${k} en MR.ART`);
      const abs = path.join(ASSETS, rel);
      assert(fs.existsSync(abs) && fs.statSync(abs).size > 0, `Falta archivo físico ${rel} para ${k}`);
    }
    const packsSrc = fs.readFileSync(path.join(ASSETS, 'js/ui-packs.js'), 'utf8');
    assert(packsSrc.includes('fx.halo_uncommon') && packsSrc.includes('pack-halo-uncommon') && packsSrc.includes('pack-halo-rare') && packsSrc.includes('pack-halo-mythic'), 'ui-packs.js debe cubrir halos uncommon, rare y mythic');
    const runUiSrc = fs.readFileSync(path.join(ASSETS, 'js/ui-run.js'), 'utf8');
    assert(runUiSrc.includes('fx.halo_uncommon') && runUiSrc.includes('fx.halo_rare') && runUiSrc.includes('fx.halo_mythic'), 'ui-run.js debe renderizar halos azul, dorado y carmesí en la tienda');

    // Verificar cancelación inmediata con UI.fx070.clear()
    UI.fast = false;
    UI.fx070.playReanimate({ pl: 0, uid: 1 }, { rectOfUid: () => ({ left: 100, top: 200, width: 80, height: 110 }) });
    UI.fx070.playBounce({ pl: 0, uid: 1 }, { rectOfUid: () => ({ left: 100, top: 200, width: 80, height: 110 }) });
    assert(document.getElementById('fx').children.length >= 2, 'Los efectos deben montarse en #fx');
    UI.fx070.clear();
    assert.equal(document.getElementById('fx').children.length, 0, 'clear() debe cancelar y retirar inmediatamente todos los nodos de #fx');
    UI.fast = true;
  });


  await test('Selector de interfaz: 6 temas (2 previos + 4 nuevos), persistencia en localStorage y botón en menú principal', () => {
    const { UI, document, localStorage } = bootDom();
    assert(UI.themes && UI.themes.LIST.length === 6, 'Debe ofrecer exactamente 6 temas');
    const ids = UI.themes.LIST.map(x => x.id);
    for (const id of ['bronze', 'classic', 'obsidian', 'grimoire', 'crystal', 'runic']) {
      assert(ids.includes(id), `Falta tema ${id}`);
    }
    UI.themes.set('obsidian');
    assert.equal(document.documentElement.dataset.uiTheme, 'obsidian');
    assert.equal(localStorage.getItem('mana-rogue-ui-theme'), 'obsidian');

    UI.actions.uiThemeMenu();
    const html = document.getElementById('overlay').innerHTML;
    for (const id of ['bronze', 'classic', 'obsidian', 'grimoire', 'crystal', 'runic']) {
      assert(html.includes(`data-a="setUiTheme:${id}"`), `Modal de temas debe incluir ${id}`);
    }
    const runUiSrc = fs.readFileSync(path.join(ASSETS, 'js/ui-run.js'), 'utf8');
    assert(runUiSrc.includes('data-a="uiThemeMenu"'), 'Menú principal debe incluir botón uiThemeMenu');
    const themeCss = fs.readFileSync(path.join(ASSETS, 'css/themes-070.css'), 'utf8');

    // Verificar las 16 placas WebP a medida de los 4 temas nuevos en MR.ART, disco y CSS
    for (const id of ['obsidian', 'grimoire', 'crystal', 'runic']) {
      for (const plate of ['frame_modal', 'button_primary', 'button_secondary', 'phase_ribbon']) {
        const key = `theme.${id}.${plate}`;
        const rel = M.ART && M.ART[key];
        assert(rel, `Falta clave ${key} en MR.ART`);
        const abs = path.join(ASSETS, rel);
        assert(fs.existsSync(abs) && fs.statSync(abs).size > 0, `Falta archivo físico ${rel}`);
        assert(themeCss.includes(`art/fx/themes/${id}/${plate}.webp`), `Falta referencia CSS a ${id}/${plate}.webp`);
      }
    }

    for (const id of ['classic', 'obsidian', 'grimoire', 'crystal', 'runic']) {
      for (const sel of ['.sheet:not(.bare)', '#steps', '#primary.btn', '.giftribbon', '.pill.on', '.choice', '.shophead', '#toast']) {
        assert(themeCss.includes(`html[data-ui-theme="${id}"]`) && themeCss.includes(sel), `Falta cobertura de ${sel} en tema ${id}`);
      }
    }
  });


  await test('Regresión mano al atacar, halos de rareza en tienda y cinta de tema en banner()', () => {
    const duelSrc = fs.readFileSync(path.join(ASSETS, 'js/ui-duel.js'), 'utf8');
    assert(duelSrc.includes("if (zones.size) zones.add('#hand [data-k]');"), 'captureMotion debe incluir siempre #hand [data-k] para evitar falsos robos al atacar');
    assert(duelSrc.includes("fx.some(e => e.t === 'draw' && (e.pl === 0 || e.pl == null))"), 'flipIn solo debe dispararse cuando hay evento draw del jugador');
    assert(duelSrc.includes("UI.themes.plate('phase_ribbon')"), 'banner() debe usar la cinta phase_ribbon del tema activo');

    const runSrc = fs.readFileSync(path.join(ASSETS, 'js/ui-run.js'), 'utf8');
    assert(runSrc.includes('shop-card-wrap') && runSrc.includes('dCard.r === 2'), 'ui-run.js debe envolver cada carta con su halo de rareza (incluido r===2)');

    const mainSrc = fs.readFileSync(path.join(ASSETS, 'js/main.js'), 'utf8');
    assert(!mainSrc.includes("localStorage.getItem('mana-rogue-speed')"), 'main.js no debe aplicar velocidad heredada de localStorage');
  });

  console.log(JSON.stringify({ fx070DomTests: passed + failed, passed, failed }));
  process.exit(failed ? 1 : 0);
}

runAll().catch(err => {
  console.error(err);
  process.exit(1);
});
