'use strict';
/* Mana Rogue v0.2.91 — Suite DOM síncrona: Assets (27), Modal Tienda 2 pestañas + silueta negra,
 * Pestañas de Tienda 1–6, Pantalla de victoria con bonos de reliquias y Borrado de partidas guardadas. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require(process.env.MANAROGUE_DOM_MODULE || 'linkedom');

const M = require('./load.cjs');
const { window } = parseHTML('<html><body><div id="app"></div><div id="overlay" hidden></div><div id="fx"></div><div id="toast"></div></body></html>');
const { document } = window;
window.MR = M;
window.innerWidth = 393;
window.innerHeight = 852;
window.scrollTo = () => {};
window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 80, height: 100 });
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return window.innerWidth; } });
Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return 60; } });
Object.defineProperty(window.HTMLElement.prototype, 'scrollHeight', { configurable: true, get() { return 400; } });
Object.defineProperty(window.HTMLElement.prototype, 'scrollTop', {
  configurable: true,
  get() { return this._scrollTop || 0; },
  set(v) { this._scrollTop = v; }
});

const timers = new Map();
let nextTimerId = 1;
const errors = [];
const saved = new Map();
const localStorage = {
  getItem: k => saved.has(k) ? saved.get(k) : null,
  setItem: (k, v) => saved.set(k, String(v)),
  removeItem: k => saved.delete(k)
};
const timer = (fn, ms) => {
  const id = nextTimerId++;
  timers.set(id, fn);
  return id;
};
const clearTimer = id => timers.delete(id);
const flushTimers = (maxRounds = 12) => {
  for (let i = 0; i < maxRounds && timers.size; i++) {
    const entries = [...timers.entries()];
    timers.clear();
    for (const [, fn] of entries) fn();
  }
};
const context = vm.createContext({
  window,
  document,
  localStorage,
  setTimeout: timer,
  clearTimeout: clearTimer,
  console: { log: console.log, error: e => errors.push(String(e)) }
});
for (const f of ['ui-core.js', 'arte.js', 'ui-duel.js', 'ui-packs.js', 'ui-run.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', f), 'utf8'), context);
}

const { UI, App, Run, Duel } = M;
UI.fast = true;
UI.sfx.on = false;
UI.init();

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('PASS 091-dom:', name);
  } catch (e) {
    failed++;
    console.error('FAIL 091-dom:', name, '\n', e.stack);
  } finally {
    UI.stopDuel();
    UI.closeModal();
  }
}

const click = el => {
  assert(el, 'Elemento clickeable ausente');
  assert(!el.disabled, 'Elemento deshabilitado');
  el.dispatchEvent(new window.Event('click', { bubbles: true }));
};

try {
  /* 1. Los 27 assets visuales existen en disco y MR.ART los resuelve */
  test('4.1 Verificación en disco de los 27 assets visuales y claves MR.ART', () => {
    const assets27 = [
      // 15 reliquias nuevas
      'art/relics/rel_pureza_blanca.png',
      'art/relics/rel_mente_azul.png',
      'art/relics/rel_pacto_negro.png',
      'art/relics/rel_furia_roja.png',
      'art/relics/rel_raiz_verde.png',
      'art/relics/rel_convergencia.webp',
      'art/relics/rel_bendicion_luz.png',
      'art/relics/rel_diezmo_sagrado.png',
      'art/relics/rel_beca_academica.png',
      'art/relics/rel_impuesto_funebre.png',
      'art/relics/rel_garras_goreclaw.webp',
      'art/relics/rel_victoria_relampago.png',
      'art/relics/rel_intocable.webp',
      'art/relics/rel_interes_compuesto.webp',
      'art/relics/rel_chatarra_valiosa.png',
      // 2 iconos UI
      'art/mtrogue/reroll.webp',
      'art/mtrogue/shop_panel.webp',
      // 6 niveles de tienda
      'art/fx/shop_level_1.webp',
      'art/fx/shop_level_2.webp',
      'art/fx/shop_level_3.webp',
      'art/fx/shop_level_4.webp',
      'art/fx/shop_level_5.webp',
      'art/fx/shop_level_6.webp',
      // 4 eventos
      'art/mtrogue/event_relic_ground.webp',
      'art/mtrogue/event_relic_guardian.webp',
      'art/mtrogue/event_one_shot.webp',
      'art/mtrogue/event_pulverizer.webp'
    ];
    assert.equal(assets27.length, 27);
    for (const rel of assets27) {
      const abs = path.join(__dirname, '../assets', rel);
      assert(fs.existsSync(abs), `Asset faltante: ${rel}`);
      assert(fs.statSync(abs).size > 0, `Asset vacío: ${rel}`);
    }
    assert.equal(UI.art('ui.shop_panel'), 'art/mtrogue/shop_panel.webp');
    assert.equal(UI.art('event.relic_ground'), 'art/mtrogue/event_relic_ground.webp');
    assert.equal(UI.art('event.relic_guardian'), 'art/mtrogue/event_relic_guardian.webp');
    assert.equal(UI.art('event.one_shot'), 'art/mtrogue/event_one_shot.webp');
    assert.equal(UI.art('event.pulverizer'), 'art/mtrogue/event_pulverizer.webp');
  });

  test('4.1b Los 14 eventos muestran una ilustración en la interfaz real', () => {
    const names = {
      forge: 'forge', altar: 'altar', bonfire: 'bonfire', wandering: 'wandering',
      pact: 'pact', lost_pack: 'lost_pack', rift: 'rift', sanctuary: 'sanctuary', library: 'library',
      shadow_dealer: 'shadow', relic_ground: 'relic_ground', relic_guardian: 'relic_guardian',
      one_shot_challenge: 'one_shot', pulverizer_station: 'pulverizer'
    };
    const testRun = App.run = Run.create('doom', 10101, { rush: true });
    testRun.reveal = [];
    testRun.firstDeck = false;
    testRun.state = 'event';
    for (const [kind, filename] of Object.entries(names)) {
      const relative = 'art/mtrogue/event_' + filename + '.webp';
      const node = { id: 'fixture-' + kind, type: 'event', eventKind: kind };
      testRun.event = Run.genEvent(testRun, node);
      UI.go();
      const panel = document.querySelector('.duel-reward .flow-panel');
      const matches = panel && panel.querySelectorAll('img[src="' + relative + '"]');
      assert.equal(matches?.length, 1, 'Se renderiza una sola ilustración para ' + kind);
      assert(fs.existsSync(path.join(__dirname, '../assets', relative)), relative);
      assert(document.querySelector('[data-a^="evAct:"]'), 'La ilustración no reemplaza las decisiones: ' + kind);
    }
    testRun.event = Run.genEvent(testRun, { id: 'fixture-lands', type: 'lands' });
    UI.go();
    assert(document.querySelector('.event-landscape img[src$="event_forge.webp"]'), 'Tierras y Forja comparten pantalla');
  });

  /* 2. Botón permanente de Nivel de Tienda en HUD + modal de 2 pestañas + silueta brightness(0) */
  test('4.2 Botón HUD de nivel de tienda, modal 2 pestañas y silueta negra de próxima tienda', () => {
    const r = App.run = Run.create('doom', 9201);
    Run.useClassicDeck(r);
    r.reveal = [];
    r.firstDeck = false;
    r.state = 'map';
    r.shopLevel = 2;
    r.gold = 500;
    App.slot = 0;
    UI.go();

    const hudBtn = document.querySelector('.runbar [data-a="shopLevelInfo:current"]');
    assert(hudBtn, 'Debe mostrarse el botón de nivel de tienda en runBar');
    assert(hudBtn.textContent.includes('Nv.2'));
    click(hudBtn);

    const modal = document.querySelector('#overlay .shop-lvl-modal');
    assert(modal, 'Debe abrirse el modal .shop-lvl-modal');
    assert(!document.querySelector('#overlay .shop-next-silhouette'), 'Pestaña actual muestra ilustración de frente sin silueta');
    const curImg = document.querySelector('#overlay .shop-lvl-preview img');
    assert(curImg && curImg.getAttribute('src').includes('shop_level_2.webp'));
    assert(modal.textContent.includes('Tienda actual'));

    click(document.querySelector('#overlay [data-a="shopLevelInfo:next"]'));
    const silBox = document.querySelector('#overlay .shop-next-silhouette img');
    assert(silBox && silBox.getAttribute('src').includes('shop_level_3.webp'), 'Pestaña siguiente muestra silueta del nivel 3');
    const nextText = document.querySelector('#overlay .shop-lvl-modal').textContent;
    assert(nextText.includes('150'), 'Muestra el coste de mejora a Nv.3');
    assert(nextText.includes('Transmutador'), 'Muestra los desbloqueos del Nivel 3');

    const fxCss = fs.readFileSync(path.join(__dirname, '../assets/css/fx-071.css'), 'utf8');
    assert(/\.shop-next-silhouette\s+img\s*\{[^}]*filter:\s*brightness\(0\)/.test(fxCss), 'fx-071.css debe aplicar filter: brightness(0) a .shop-next-silhouette img');
  });

  /* 3. Tienda Nivel 6 en DOM: pestañas Sobres+Premium, Tierras, Servicios y Reroll */
  test('4.3 Tienda Nv.6 renderiza reroll con descuento e icono, Sobres Premium, Tierras y Servicios', () => {
    const r = App.run = Run.create('doom', 9202);
    Run.useClassicDeck(r);
    r.reveal = [];
    r.firstDeck = false;
    r.state = 'shop';
    r.gold = 3000;
    r.shopLevel = 6;
    r.node = r.map.nodes[0].id;
    r.shop = Run.genShop(r);
    Run.gainRelic(r, 'rel_intocable');
    const extraId = Object.keys(M.CARDS).find(id => M.CARDS[id] && M.collectible(M.CARDS[id]) && M.CARDS[id].type !== 'land');
    Run.gainCard(r, extraId);
    UI.go();

    const rerollBtn = document.querySelector('.shop [data-a="shopReroll"]');
    assert(rerollBtn && rerollBtn.textContent.includes('24'), 'Reroll en Nv.6 muestra precio descontado (24)');
    assert(rerollBtn.querySelector('img[src*="reroll.webp"]'), 'Botón reroll usa art/mtrogue/reroll.webp');

    click(document.querySelector('.shop [data-a="shopTab:packs"]'));
    assert(document.querySelector('.shop .shop-subsec-title')?.textContent.includes('Sobres Premium'));
    assert(document.querySelector('.shop [data-a^="buy:premiumPacks:"]'), 'Sección Sobres Premium renderizada');

    click(document.querySelector('.shop [data-a="shopTab:lands"]'));
    assert(document.querySelector('.shop [data-a^="buy:specialLands:"]'), 'Mercado de tierras especiales renderizado');

    click(document.querySelector('.shop [data-a="shopTab:services"]'));
    assert(document.querySelector('.shop [data-a="shopSvcModal:transmute"]'), 'Botón Transmutador visible');
    assert(document.querySelector('.shop [data-a="shopSvcModal:clone"]'), 'Botón Clonador visible en Nv.6');
    assert(document.querySelector('.shop [data-a^="shopSellRelic:"]'), 'Venta de reliquias visible');
    // v0.2.94: la tienda ya no compra cartas (solo el Buhonero): se explica en lugar de ofrecer la venta.
    assert(!document.querySelector('.shop [data-a^="shopSellSpare:"]'), 'Sin venta de sobrantes en la tienda');
    assert(document.querySelector('.shop .shop-no-spares'), 'Aviso de que vende al Buhonero');
  });

  /* 4. Pantalla de victoria desglosa oro de reliquias, sobres extra y Gana consistencia */
  test('4.4 Pantalla de victoria muestra desglose de reliquias y líneas bonus', () => {
    const r = App.run = Run.create('doom', 9203);
    Run.useClassicDeck(r);
    r.relics = ['rel_bendicion_luz', 'rel_convergencia', 'rel_consistencia'];
    const g = new Duel({
      seed: 44,
      players: [
        { name: 'Doom', deck: Array(60).fill('mtg_plains'), relics: r.relics },
        { name: 'Foe', deck: Array(60).fill('mtg_swamp'), ai: true, relics: [] }
      ]
    });
    g.keep();
    for (let k = 0; k < 40 && g.s.pending; k++) g.autoChoose();
    g.gain(0, 2);
    for (const ch of ['S', 'M', 'N', 'F', 'V']) {
      const c = Object.values(M.CARDS).find(d => d && M.collectible(d) && d.type !== 'land' && M.cardColorsOf(d).includes(ch));
      g.emit({ t: 'cast', pl: 0, id: c.id, land: false });
      g.emit({ t: 'cast', pl: 0, id: c.id, land: false });
    }
    g.s.winner = 0;
    g.s.why = 'Victoria de prueba';
    UI.startDuel(g, {
      title: 'Prueba',
      quoteReward: (won, turns, tally, life, rec) => Run.quoteReward(r, r.map.nodes.find(nd => nd.foe), won, turns, tally, life, rec)
    });
    flushTimers();

    const endCard = document.querySelector('#overlay .endcard.won');
    assert(endCard, 'Debe mostrarse .endcard.won al terminar el duelo');
    assert(endCard.textContent.includes('Bendición de la luz'), 'Desglose incluye Bendición de la luz');
    assert(endCard.textContent.includes('Convergencia'), 'Desglose incluye Convergencia');
    assert(endCard.textContent.includes('Sobres obtenidos'), 'Muestra sobres bonus obtenidos');
    assert(endCard.textContent.includes('Gana consistencia'), 'Muestra copia bonus de Gana consistencia');
  });

  /* 5. Botones de borrado explícito de partida guardada (ranuras + duelo libre) con confirmación */
  test('4.5 Borrado explícito de ranura de expedición y duelo libre con modal de confirmación y actualización inmediata', () => {
    // Expedición en ranura 0
    const r = App.run = Run.create('doom', 9204);
    Run.useClassicDeck(r);
    r.reveal = [];
    r.firstDeck = false;
    App.practice = null;
    App.duel = null;
    App.slot = 0;
    assert(App.save(), 'Debe guardar ranura 0');

    UI.actions.savedRuns();
    const delBtn = document.querySelector('[data-a="confirmDeleteSlot:0:0"]');
    assert(delBtn, 'Ranura ocupada 0 debe mostrar botón Borrar');
    click(delBtn);
    assert(document.querySelector('#overlay').textContent.includes('¿Borrar partida guardada?'));
    click(document.querySelector('#overlay [data-a="deleteSlot:0:0"]'));
    assert.equal(App.load(0), null, 'La ranura 0 debe eliminarse de localStorage');
    assert(!document.querySelector('[data-a="confirmDeleteSlot:0:0"]'), 'La UI se actualiza de inmediato al borrar ranura');
    assert(document.querySelector('[data-a="slotNew:0"]'), 'Ranura 0 pasa a estar Libre en el DOM');

    // Duelo libre guardado
    const g = new Duel({
      seed: 55,
      players: [
        { name: 'Doom', deck: Array(60).fill('mtg_plains'), relics: [] },
        { name: 'Foe', deck: Array(60).fill('mtg_swamp'), ai: true, relics: [] }
      ]
    });
    g.keep();
    App.run = null;
    App.slot = null;
    App.practice = { starter: 'doom', foe: 'grimgrin' };
    App.duel = g;
    assert(App.save(), 'Debe guardar duelo libre');
    UI.home();

    const delPr = document.querySelector('[data-a="confirmDeleteSlot:practice:0"]');
    assert(delPr, 'Duelo libre guardado debe mostrar botón de borrado en inicio');
    click(delPr);
    click(document.querySelector('#overlay [data-a="deleteSlot:practice:0"]'));
    assert.equal(App.load('practice'), null, 'Duelo libre debe eliminarse de localStorage');
    assert(!document.querySelector('[data-a="resume:practice"]'), 'Botón de continuar duelo libre desaparece de inmediato');
  });

  assert.deepEqual(errors, [], 'Cero errores de consola en DOM rework');
} finally {
  UI.stopDuel();
  timers.clear();
}

console.log(JSON.stringify({ rework091DomTests: passed + failed, passed, failed }));
if (failed) process.exit(1);
