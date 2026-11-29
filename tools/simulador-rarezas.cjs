#!/usr/bin/env node
'use strict';
/**
 * ============================================================================
 *  MANA ROGUE · SIMULADOR DE RAREZAS (Sobres C)
 * ============================================================================
 *  Programa de escritorio (servidor local + página en el navegador) para configurar la rareza de las cartas
 *  de los Sobres C: Mítica (M) · Rara (R) · Poco común (U) · Común (C).
 *
 *  - Lee en tiempo real la carpeta del juego (todos los Sobres C actuales y futuros).
 *  - Arrastra las cartas entre filas (o usa los botones M/R/U/C de cada carta).
 *  - «Aplicar al juego» guarda los cambios en assets/content/rarezas-personalizadas.js, lo registra en
 *    assets/index.html (una sola vez) y ejecuta la validación del juego. No toca ningún otro archivo.
 *    Antes de escribir guarda una copia en tools/rarezas-copias/.
 *  - También puede exportar los cambios como .md o .json.
 *
 *  Cómo funcionan las rarezas en el juego: al abrir un sobre se usa MR.packRarity(sobre, carta), que da
 *  prioridad al mapa `rarities` del sobre (M/R/U/C) y si no existe usa la rareza de la carta (`r`, `mythic`).
 *  El archivo generado fija ambas cosas: `rarities[carta]` en el sobre y `r`/`mythic` en la carta.
 *
 *  USO (Windows):   simulador_rarezas.bat          (doble clic, en la carpeta del juego)
 *              o:   node tools/simulador-rarezas.cjs ["C:\ruta\a\ManaRogue"]
 *  Se abre en http://127.0.0.1:4321 · Ctrl+C para cerrar.
 * ============================================================================
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { exec, execFile } = require('node:child_process');

const PORT = Number(process.env.PORT) || 4321;
const OVERRIDE_REL = 'content/rarezas-personalizadas.js';
const OVERRIDE_TAG = `<script src="${OVERRIDE_REL}"></script>`;
const DATA_START = '/*RAREZAS-INICIO*/';
const DATA_END = '/*RAREZAS-FIN*/';
const TIERS = ['M', 'R', 'U', 'C'];

function resolveProjectDir() {
  const candidates = [process.argv[2], process.cwd(), path.resolve(__dirname, '..'), __dirname].filter(Boolean);
  for (const dir of candidates) {
    const abs = path.resolve(dir);
    if (fs.existsSync(path.join(abs, 'assets', 'index.html'))) return abs;
  }
  return null;
}

const PROJECT_DIR = resolveProjectDir();
if (!PROJECT_DIR) {
  console.error('No se encontró la carpeta del juego (debe contener assets/index.html).');
  console.error('Uso: node tools/simulador-rarezas.cjs "C:\\ruta\\a\\ManaRogue"');
  process.exit(1);
}
const ASSETS = path.join(PROJECT_DIR, 'assets');
const OVERRIDE_PATH = path.join(ASSETS, OVERRIDE_REL);
const BACKUP_DIR = path.join(PROJECT_DIR, 'tools', 'rarezas-copias');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml'
};

/* ── rarezas personalizadas ya aplicadas (lee el bloque de datos del archivo generado) ── */
function readApplied() {
  if (!fs.existsSync(OVERRIDE_PATH)) return {};
  const src = fs.readFileSync(OVERRIDE_PATH, 'utf8');
  const a = src.indexOf(DATA_START), b = src.indexOf(DATA_END);
  if (a < 0 || b < 0) return {};
  try { return JSON.parse(src.slice(a + DATA_START.length, b)) || {}; } catch (e) { return {}; }
}

/* ── catálogo base: el juego SIN las rarezas personalizadas (para saber la rareza original de cada carta) ── */
function loadGameCatalog() {
  const html = fs.readFileSync(path.join(ASSETS, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/gi)].map(m => m[1])
    // Solo hace falta el núcleo de datos: ns, cards y el contenido. Ni motor, ni interfaz, ni el archivo generado.
    .filter(src => src === 'js/ns.js' || src === 'js/cards.js' || (src.startsWith('content/') && src !== OVERRIDE_REL));

  const sandbox = {
    document: { baseURI: 'http://localhost/', documentElement: { style: { setProperty() {} }, classList: { add() {} } },
      querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: () => {} },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    navigator: {}, location: { search: '', href: 'http://localhost/' },
    console: { log() {}, warn() {}, error() {} },
    Math, JSON, Object, Array, Map, Set, WeakMap, WeakSet, Number, String, Boolean, Date, RegExp, Error, TypeError, Promise, Symbol,
    setTimeout, clearTimeout, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  const errors = [];
  for (const rel of scripts) {
    const full = path.join(ASSETS, rel);
    if (!fs.existsSync(full)) { errors.push(`${rel}: no existe`); continue; }
    try { vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: rel }); }
    catch (e) { errors.push(`${rel}: ${e.message}`); }
  }

  const MR = sandbox.MR || {};
  const CARDS = MR.CARDS || {}, PACKS = MR.PACKS || {};
  const packLists = typeof MR.packLists === 'function' ? MR.packLists : null;

  // Misma regla que MR.packRarity (assets/js/cards.js)
  function baseRarity(pack, cardId) {
    const v = pack && pack.rarities && pack.rarities[cardId];
    if (v && TIERS.includes(String(v).toUpperCase())) return String(v).toUpperCase();
    const d = CARDS[cardId] || {};
    if (d.mythic) return 'M';
    return d.r >= 3 ? 'R' : d.r === 2 ? 'U' : 'C';
  }
  function image(d) {
    for (const rel of [d.faceImage, d.img]) {
      if (!rel) continue;
      const clean = String(rel).replace(/^\/+/, '');
      if (fs.existsSync(path.join(ASSETS, clean))) return '/assets/' + clean;
    }
    return '';
  }

  const packEntries = Object.entries(PACKS)
    .filter(([key, p]) => p && (/^c\d+$/i.test(key) || /^C\d+$/i.test(p.code || '')))
    .sort((a, b) => Number((a[0].match(/\d+/) || [999])[0]) - Number((b[0].match(/\d+/) || [999])[0]));

  const inPacks = {};   // cardId -> [packId…] (para avisar de cartas repetidas en varios sobres)
  const packs = packEntries.map(([key, p]) => {
    const ids = new Set();
    for (const id of p.b1Printings || []) ids.add(id);
    if (packLists) { const L = packLists(p); for (const arr of Object.values(L)) if (Array.isArray(arr)) for (const id of arr) ids.add(id); }
    for (const id of Object.keys(p.rarities || {})) ids.add(id);
    const cards = [...ids].filter(id => CARDS[id]).map(id => {
      const d = CARDS[id];
      (inPacks[id] = inPacks[id] || []).push(key);
      return { id, name: d.displayName || d.name || id, rarity: baseRarity(p, id), type: d.type || '', cost: d.cost != null ? String(d.cost) : '', el: d.el || '', img: image(d) };
    }).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    return { id: key, code: (p.code || key).toUpperCase(), name: p.name || key.toUpperCase(),
      cover: p.img && fs.existsSync(path.join(ASSETS, p.img)) ? '/assets/' + p.img : '', cards };
  });
  for (const pack of packs) for (const c of pack.cards) c.otherPacks = (inPacks[c.id] || []).filter(k => k !== pack.id);

  const html2 = fs.readFileSync(path.join(ASSETS, 'index.html'), 'utf8');
  return {
    projectDir: PROJECT_DIR, loadedAt: new Date().toISOString(), version: MR.VERSION || '',
    totalPacks: packs.length, packs, applied: readApplied(), registered: html2.includes(OVERRIDE_TAG), loadErrors: errors
  };
}

/* ── aplicar: escribe el archivo generado, lo registra en index.html y valida ── */
function sanitizeOverrides(raw, catalog) {
  const out = {}, packById = new Map(catalog.packs.map(p => [p.id, p]));
  for (const [pk, cards] of Object.entries(raw || {})) {
    const pack = packById.get(pk); if (!pack || !cards || typeof cards !== 'object') continue;
    const base = new Map(pack.cards.map(c => [c.id, c.rarity]));
    for (const [id, v] of Object.entries(cards)) {
      const t = String(v).toUpperCase();
      if (!base.has(id) || !TIERS.includes(t) || base.get(id) === t) continue;   // sin cambio real: no se guarda
      (out[pk] = out[pk] || {})[id] = t;
    }
  }
  return out;
}

function buildOverrideFile(overrides) {
  const json = JSON.stringify(overrides, null, 2);
  return `/* Rarezas personalizadas de los Sobres C.
 * GENERADO por tools/simulador-rarezas.cjs (botón «Aplicar al juego»). No lo edites a mano: usa el simulador.
 * Se carga después de todo el contenido y antes del motor (assets/index.html).
 * Para cada carta fija la rareza del sobre (rarities, la que usa MR.packRarity al abrir sobres) y la de la
 * propia carta (r / mythic). Si una carta aparece en varios sobres, su rareza de carta cambia en todos ellos.
 */
(function (MR) {
  'use strict';
  const RAREZAS = ${DATA_START}${json}${DATA_END};
  const NIVEL = { C: 1, U: 2, R: 3, M: 3 };
  for (const [pk, cartas] of Object.entries(RAREZAS)) {
    const sobre = MR.PACKS && MR.PACKS[pk];
    if (!sobre) continue;
    sobre.rarities = sobre.rarities || {};
    for (const [id, v] of Object.entries(cartas)) {
      const carta = MR.CARDS && MR.CARDS[id];
      if (!carta || !NIVEL[v]) continue;
      sobre.rarities[id] = v;
      carta.r = NIVEL[v];
      carta.mythic = v === 'M';
    }
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
`;
}

function registerInIndex() {
  const indexPath = path.join(ASSETS, 'index.html');
  const html = fs.readFileSync(indexPath, 'utf8');
  if (html.includes(OVERRIDE_TAG)) return false;
  const engineTag = '<script src="js/engine.js"></script>';
  if (!html.includes(engineTag)) throw new Error('No se encontró js/engine.js en assets/index.html para registrar el archivo.');
  fs.writeFileSync(indexPath, html.replace(engineTag, OVERRIDE_TAG + '\n' + engineTag), 'utf8');
  return true;
}

let validation = { running: false, done: false, ok: null, exitCode: null, tail: '', at: null };
function runValidation() {
  validation = { running: true, done: false, ok: null, exitCode: null, tail: '', at: new Date().toISOString() };
  execFile(process.execPath, [path.join(PROJECT_DIR, 'tools', 'validar.cjs'), '--fichas-estrictas'],
    { cwd: PROJECT_DIR, maxBuffer: 32 * 1024 * 1024, timeout: 10 * 60 * 1000 }, (err, stdout, stderr) => {
      const text = String(stdout || '') + String(stderr || '');
      const lines = text.split(/\r?\n/).filter(Boolean);
      const errorLines = lines.filter(l => /✗|error|Error|FAIL/.test(l)).slice(0, 15);
      validation = { running: false, done: true, ok: !err, exitCode: err ? (err.code ?? 1) : 0,
        tail: (errorLines.length ? errorLines : lines.slice(-4)).join('\n'), at: validation.at };
    });
}

function applyOverrides(raw) {
  const catalog = loadGameCatalog();
  const overrides = sanitizeOverrides(raw, catalog);
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  let backup = null;
  if (fs.existsSync(OVERRIDE_PATH)) {
    backup = path.join(BACKUP_DIR, 'rarezas-personalizadas-' + new Date().toISOString().replace(/[:.]/g, '-') + '.js');
    fs.copyFileSync(OVERRIDE_PATH, backup);
  }
  fs.writeFileSync(OVERRIDE_PATH, buildOverrideFile(overrides), 'utf8');
  const registered = registerInIndex();
  runValidation();
  const total = Object.values(overrides).reduce((n, o) => n + Object.keys(o).length, 0);
  return { ok: true, total, registeredNow: registered, backup: backup ? path.relative(PROJECT_DIR, backup) : null, overrides };
}

/* ── página ── */
const APP_HTML = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mana Rogue · Simulador de Rarezas (Sobres C)</title>
<style>
  :root { --bg:#0e1117; --panel:#161b24; --border:#2a3342; --text:#eef2f8; --mute:#94a3b8; --accent:#f5c542; --ok:#22c55e; --pend:#f59e0b; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: system-ui,-apple-system,'Segoe UI',Roboto,sans-serif; background:var(--bg); color:var(--text); display:flex; flex-direction:column; min-height:100vh; }
  header { position:sticky; top:0; z-index:50; background:rgba(14,17,23,.96); backdrop-filter:blur(8px); border-bottom:1px solid var(--border); padding:10px 18px; display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
  .brand { font-weight:800; font-size:16px; color:var(--accent); margin-right:6px; }
  select, input[type="search"], button { background:var(--panel); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:7px 11px; font-size:13px; }
  select { min-width:250px; cursor:pointer; }
  input[type="search"] { width:210px; }
  button { cursor:pointer; font-weight:600; transition:transform 80ms ease, border-color 120ms ease; }
  button:hover:not(:disabled) { border-color:var(--accent); }
  button:active:not(:disabled) { transform:scale(.97); }
  button:disabled { opacity:.45; cursor:default; }
  button.primary { background:linear-gradient(135deg,#d97706,#f59e0b); color:#111; border-color:#fbbf24; }
  button.apply { background:linear-gradient(135deg,#15803d,#22c55e); color:#06140b; border-color:#4ade80; }
  button.danger { border-color:#ef4444; color:#fca5a5; }
  .spacer { flex:1; }
  .pill { font-size:12px; color:var(--mute); background:var(--panel); border:1px solid var(--border); padding:6px 10px; border-radius:999px; }
  .pill b { color:var(--accent); }
  .pill.pend b { color:var(--pend); }
  .notice { margin:10px 18px 0; padding:9px 12px; border-radius:10px; font-size:13px; border:1px solid var(--border); background:var(--panel); display:none; white-space:pre-wrap; }
  .notice.on { display:block; }
  .notice.ok { border-color:#166534; background:#0f2417; color:#bbf7d0; }
  .notice.err { border-color:#7f1d1d; background:#2a1111; color:#fecaca; }
  .notice.info { border-color:#78350f; background:#2a1d0a; color:#fde68a; }
  main { padding:14px 18px 40px; display:flex; flex-direction:column; gap:12px; flex:1; }
  .tier-row { display:grid; grid-template-columns:145px 1fr; min-height:162px; background:var(--panel); border:1px solid var(--border); border-radius:12px; overflow:hidden; transition:border-color 120ms, box-shadow 120ms; }
  .tier-row.drag-over { border-color:var(--accent); box-shadow:0 0 0 2px rgba(245,197,66,.35); }
  .tier-label { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; padding:12px 10px; text-align:center; font-weight:800; color:#0b0e14; user-select:none; }
  .tier-row[data-tier="M"] .tier-label { background:linear-gradient(160deg,#fb923c,#ea580c); }
  .tier-row[data-tier="R"] .tier-label { background:linear-gradient(160deg,#fde047,#ca8a04); }
  .tier-row[data-tier="U"] .tier-label { background:linear-gradient(160deg,#7dd3fc,#0284c7); }
  .tier-row[data-tier="C"] .tier-label { background:linear-gradient(160deg,#cbd5e1,#64748b); }
  .tier-code { font-size:24px; line-height:1; }
  .tier-name { font-size:13px; text-transform:uppercase; letter-spacing:.04em; }
  .tier-count { margin-top:4px; font-size:12px; background:rgba(0,0,0,.25); color:#fff; padding:2px 8px; border-radius:999px; }
  .tier-cards { padding:10px; display:flex; flex-wrap:wrap; align-content:flex-start; gap:10px; min-height:150px; }
  .card-tile { position:relative; width:110px; border-radius:9px; background:#0d1118; border:2px solid #2b3446; overflow:hidden; cursor:grab; user-select:none; transition:transform 100ms, border-color 120ms, box-shadow 120ms; }
  .card-tile:hover { transform:translateY(-3px); border-color:var(--accent); z-index:5; }
  .card-tile.dragging { opacity:.4; cursor:grabbing; }
  .card-tile.changed { border-color:var(--ok); box-shadow:0 0 0 2px rgba(34,197,94,.35); }
  .card-tile.pending { border-color:var(--pend); box-shadow:0 0 0 2px rgba(245,158,11,.45); }
  .card-tile img { display:block; width:100%; aspect-ratio:5/7; object-fit:cover; background:#141923; pointer-events:none; }
  .card-fallback { width:100%; aspect-ratio:5/7; display:flex; align-items:center; justify-content:center; padding:8px; text-align:center; font-size:11px; color:var(--mute); background:#141923; }
  .card-caption { padding:4px 5px 2px; font-size:11px; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; background:#10151f; }
  .quick { display:grid; grid-template-columns:repeat(4,1fr); background:#10151f; padding:2px 4px 5px; gap:3px; }
  .quick button { padding:2px 0; font-size:10px; border-radius:5px; font-weight:800; }
  .quick button.on { color:#0b0e14; border-color:transparent; }
  .quick button.on[data-t="M"] { background:#fb923c; } .quick button.on[data-t="R"] { background:#fde047; }
  .quick button.on[data-t="U"] { background:#7dd3fc; } .quick button.on[data-t="C"] { background:#cbd5e1; }
  .change-badge { position:absolute; top:4px; left:4px; color:#fff; font-size:10px; font-weight:800; padding:2px 5px; border-radius:5px; box-shadow:0 2px 6px rgba(0,0,0,.5); background:rgba(22,163,74,.94); }
  .pending .change-badge { background:rgba(217,119,6,.96); }
  .multi-badge { position:absolute; bottom:46px; right:4px; background:rgba(15,23,42,.9); color:#fde68a; font-size:10px; padding:1px 5px; border-radius:5px; border:1px solid rgba(253,230,138,.4); }
  .reset-one { position:absolute; top:4px; right:4px; width:20px; height:20px; padding:0; border-radius:50%; background:rgba(15,23,42,.88); color:#fff; border:1px solid rgba(255,255,255,.3); font-size:11px; display:flex; align-items:center; justify-content:center; }
  #zoom-preview { position:fixed; right:20px; bottom:20px; width:260px; border-radius:12px; overflow:hidden; border:2px solid var(--accent); background:#0b0e14; box-shadow:0 16px 40px rgba(0,0,0,.75); pointer-events:none; z-index:100; display:none; }
  #zoom-preview img { width:100%; display:block; }
  #zoom-preview .zp-meta { padding:8px 10px; font-size:12px; background:#111622; }
  footer { padding:10px 18px; font-size:12px; color:var(--mute); border-top:1px solid var(--border); display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; }
  .legend span { display:inline-block; margin-left:10px; }
  .dot { display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:4px; vertical-align:-1px; }
</style>
</head>
<body>
<header>
  <span class="brand">✦ Mana Rogue · Rarezas</span>
  <select id="packSelect" title="Elige un Sobre C"></select>
  <input id="searchInput" type="search" placeholder="Buscar carta por nombre o ID...">
  <button id="reloadBtn" title="Vuelve a leer la carpeta del juego">🔄 Recargar carpeta</button>
  <button id="resetPackBtn" class="danger" title="Devuelve todas las cartas de este sobre a su rareza original del juego">↩ Rarezas originales del sobre</button>
  <span class="spacer"></span>
  <span class="pill" id="appliedPill">Aplicados: <b>0</b></span>
  <span class="pill pend" id="pendingPill">Sin aplicar: <b>0</b></span>
  <button id="discardBtn" title="Deshace los cambios que aún no has aplicado">✕ Descartar</button>
  <button id="applyBtn" class="apply" title="Guarda los cambios en el juego y ejecuta la validación">✔ Aplicar al juego</button>
  <button id="exportMdBtn" class="primary">💾 .md</button>
  <button id="exportJsonBtn">📄 .json</button>
</header>
<div id="notice" class="notice"></div>

<main id="board">
  <section class="tier-row" data-tier="M"><div class="tier-label"><span class="tier-code">M</span><span class="tier-name">Mítica</span><span class="tier-count" id="cnt-M">0</span></div><div class="tier-cards" id="zone-M"></div></section>
  <section class="tier-row" data-tier="R"><div class="tier-label"><span class="tier-code">R</span><span class="tier-name">Rara</span><span class="tier-count" id="cnt-R">0</span></div><div class="tier-cards" id="zone-R"></div></section>
  <section class="tier-row" data-tier="U"><div class="tier-label"><span class="tier-code">U</span><span class="tier-name">Poco común</span><span class="tier-count" id="cnt-U">0</span></div><div class="tier-cards" id="zone-U"></div></section>
  <section class="tier-row" data-tier="C"><div class="tier-label"><span class="tier-code">C</span><span class="tier-name">Común</span><span class="tier-count" id="cnt-C">0</span></div><div class="tier-cards" id="zone-C"></div></section>
</main>

<div id="zoom-preview"><img id="zp-img" alt=""><div class="zp-meta" id="zp-meta"></div></div>

<footer>
  <span id="folderInfo">Conectando con la carpeta del juego...</span>
  <span class="legend"><span><i class="dot" style="background:#22c55e"></i>cambio aplicado</span><span><i class="dot" style="background:#f59e0b"></i>sin aplicar</span><span>Arrastra las cartas o usa M/R/U/C</span></span>
</footer>

<script>
(() => {
  const LABEL = { M: 'Mítica', R: 'Rara', U: 'Poco común', C: 'Común' };
  const TIERS = ['M', 'R', 'U', 'C'];
  let catalog = null, currentPackId = null, dragged = null;
  let applied = {};   // lo que ya está en el juego (archivo generado)
  let working = {};   // lo que se ve ahora: aplicado + cambios sin aplicar
  const $ = id => document.getElementById(id);
  const clone = o => JSON.parse(JSON.stringify(o || {}));

  function notice(kind, text) { const n = $('notice'); n.className = 'notice on ' + kind; n.textContent = text; }
  function clearNotice() { $('notice').className = 'notice'; }

  const get = (map, pk, id) => (map[pk] && map[pk][id]) || null;
  function effective(pk, card) { return get(working, pk, card.id) || card.rarity; }
  function appliedRarity(pk, card) { return get(applied, pk, card.id) || card.rarity; }
  function setRarity(pk, card, t) {
    working[pk] = working[pk] || {};
    if (t === card.rarity) delete working[pk][card.id]; else working[pk][card.id] = t;
    if (!Object.keys(working[pk]).length) delete working[pk];
    render();
  }
  function diffList(map) {
    const out = [];
    if (!catalog) return out;
    for (const pack of catalog.packs) for (const card of pack.cards) {
      const to = get(map, pack.id, card.id);
      if (to && to !== card.rarity) out.push({ packId: pack.id, packCode: pack.code, packName: pack.name, cardId: card.id, cardName: card.name, from: card.rarity, to });
    }
    return out;
  }
  function pendingCount() {
    if (!catalog) return 0;
    let n = 0;
    for (const pack of catalog.packs) for (const card of pack.cards) if (effective(pack.id, card) !== appliedRarity(pack.id, card)) n++;
    return n;
  }

  function render() {
    if (!catalog) return;
    const pack = catalog.packs.find(p => p.id === currentPackId) || catalog.packs[0];
    if (!pack) return;
    currentPackId = pack.id;
    const q = $('searchInput').value.trim().toLowerCase();
    const buckets = { M: [], R: [], U: [], C: [] };
    for (const card of pack.cards) {
      if (q && !card.name.toLowerCase().includes(q) && !card.id.toLowerCase().includes(q)) continue;
      buckets[effective(pack.id, card)].push(card);
    }
    for (const tier of TIERS) {
      const zone = $('zone-' + tier);
      $('cnt-' + tier).textContent = String(buckets[tier].length);
      zone.innerHTML = '';
      for (const card of buckets[tier]) zone.appendChild(tile(pack, card, tier));
    }
    $('appliedPill').innerHTML = 'Aplicados: <b>' + diffList(applied).length + '</b>';
    const pend = pendingCount();
    $('pendingPill').innerHTML = 'Sin aplicar: <b>' + pend + '</b>';
    $('applyBtn').disabled = pend === 0;
    $('discardBtn').disabled = pend === 0;
  }

  function tile(pack, card, tier) {
    const isPending = tier !== appliedRarity(pack.id, card);
    const changed = tier !== card.rarity;
    const el = document.createElement('div');
    el.className = 'card-tile' + (isPending ? ' pending' : changed ? ' changed' : '');
    el.draggable = true;
    if (card.img) { const img = document.createElement('img'); img.src = card.img; img.alt = card.name; img.loading = 'lazy'; el.appendChild(img); }
    else { const fb = document.createElement('div'); fb.className = 'card-fallback'; fb.textContent = card.name; el.appendChild(fb); }
    if (changed || isPending) {
      const badge = document.createElement('span'); badge.className = 'change-badge';
      badge.textContent = card.rarity + ' → ' + tier + (isPending ? ' •' : '');
      el.appendChild(badge);
    }
    if (changed) {
      const undo = document.createElement('button'); undo.className = 'reset-one'; undo.title = 'Volver a ' + LABEL[card.rarity] + ' (original)'; undo.textContent = '↺';
      undo.addEventListener('click', e => { e.stopPropagation(); setRarity(pack.id, card, card.rarity); });
      el.appendChild(undo);
    }
    if (card.otherPacks && card.otherPacks.length) {
      const m = document.createElement('span'); m.className = 'multi-badge'; m.textContent = '+' + card.otherPacks.length + ' sobre' + (card.otherPacks.length > 1 ? 's' : '');
      m.title = 'También está en: ' + card.otherPacks.join(', ').toUpperCase() + '. La rareza de la carta cambia en todos.';
      el.appendChild(m);
    }
    const cap = document.createElement('div'); cap.className = 'card-caption'; cap.title = card.name + ' (' + card.id + ')'; cap.textContent = card.name; el.appendChild(cap);
    const quick = document.createElement('div'); quick.className = 'quick';
    for (const t of TIERS) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.t = t; b.title = LABEL[t];
      if (t === tier) b.className = 'on';
      b.addEventListener('click', e => { e.stopPropagation(); if (t !== tier) setRarity(pack.id, card, t); });
      quick.appendChild(b);
    }
    el.appendChild(quick);
    el.addEventListener('dragstart', e => { dragged = { packId: pack.id, card }; el.classList.add('dragging'); $('zoom-preview').style.display = 'none'; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', card.id); });
    el.addEventListener('dragend', () => { el.classList.remove('dragging'); dragged = null; document.querySelectorAll('.tier-row.drag-over').forEach(r => r.classList.remove('drag-over')); });
    el.addEventListener('mouseenter', () => {
      if (dragged || !card.img) return;
      $('zp-img').src = card.img;
      $('zp-meta').innerHTML = '<b></b><br><span style="color:#94a3b8"></span>';
      $('zp-meta').querySelector('b').textContent = card.name;
      $('zp-meta').querySelector('span').textContent = card.id + ' · ' + LABEL[tier] + (changed ? ' (original: ' + LABEL[card.rarity] + ')' : '') + (isPending ? ' · sin aplicar' : '');
      $('zoom-preview').style.display = 'block';
    });
    el.addEventListener('mouseleave', () => { $('zoom-preview').style.display = 'none'; });
    return el;
  }

  for (const row of document.querySelectorAll('.tier-row')) {
    const tier = row.dataset.tier;
    row.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; row.classList.add('drag-over'); });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', e => { e.preventDefault(); row.classList.remove('drag-over'); if (dragged) setRarity(dragged.packId, dragged.card, tier); });
  }

  async function api(url, opts) {
    const res = await fetch(url, Object.assign({ headers: { 'X-Simulador': '1', 'Content-Type': 'application/json' } }, opts || {}));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || ('Error ' + res.status));
    return data;
  }

  async function fetchCatalog(keepWorking) {
    $('folderInfo').textContent = 'Leyendo la carpeta del juego...';
    const data = await api('/api/catalog?t=' + Date.now());
    const pend = keepWorking ? diffList(working) : null;
    catalog = data; applied = clone(data.applied); working = clone(data.applied);
    if (pend) for (const c of pend) { working[c.packId] = working[c.packId] || {}; working[c.packId][c.cardId] = c.to; }
    const prev = currentPackId;
    $('packSelect').innerHTML = catalog.packs.map(p => '<option value="' + p.id + '">' + p.name + ' (' + p.cards.length + ' cartas)</option>').join('');
    currentPackId = prev && catalog.packs.some(p => p.id === prev) ? prev : (catalog.packs[0] && catalog.packs[0].id);
    $('packSelect').value = currentPackId;
    $('folderInfo').textContent = 'Carpeta: ' + catalog.projectDir + ' · v' + catalog.version + ' · ' + catalog.totalPacks + ' Sobres C · leída ' + new Date(catalog.loadedAt).toLocaleTimeString();
    if (catalog.loadErrors && catalog.loadErrors.length) notice('err', 'Algunos archivos del juego no se pudieron leer:\n' + catalog.loadErrors.slice(0, 5).join('\n'));
    render();
  }

  async function pollValidation() {
    for (let i = 0; i < 300; i++) {
      await new Promise(r => setTimeout(r, 1500));
      const v = await api('/api/validation');
      if (v.done) {
        if (v.ok) notice('ok', '✔ Cambios aplicados y validación del juego correcta (node tools/validar.cjs --fichas-estrictas).');
        else notice('err', '✗ Cambios aplicados, pero la validación del juego falló (código ' + v.exitCode + '):\n' + v.tail + '\nRevisa los cambios o restaura el sobre y vuelve a aplicar.');
        return;
      }
    }
  }

  function download(filename, content, mime) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: mime })); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }
  function markdown() {
    const changes = diffList(working);
    const lines = ['# Rarezas personalizadas — Mana Rogue (Sobres C)', '', '- **Generado:** ' + new Date().toISOString().slice(0, 16).replace('T', ' '),
      '- **Carpeta:** ' + catalog.projectDir, '- **Cambios respecto a las rarezas originales:** ' + changes.length, '',
      '> Se aplican con el botón «Aplicar al juego» del simulador (assets/content/rarezas-personalizadas.js). Códigos: M Mítica, R Rara, U Poco común, C Común.', ''];
    if (!changes.length) lines.push('_Sin cambios respecto a las rarezas originales del juego._');
    const byPack = new Map();
    for (const c of changes) { if (!byPack.has(c.packId)) byPack.set(c.packId, []); byPack.get(c.packId).push(c); }
    for (const [pk, items] of byPack) {
      const pack = catalog.packs.find(p => p.id === pk);
      lines.push('## ' + pack.name + ' (' + pk + ')', '', '| Carta | ID | Original | Nueva |', '|---|---|---|---|');
      for (const it of items) lines.push('| ' + it.cardName + ' | ' + it.cardId + ' | ' + LABEL[it.from] + ' (' + it.from + ') | **' + LABEL[it.to] + '** (' + it.to + ') |');
      const dist = { M: 0, R: 0, U: 0, C: 0 }; for (const c of pack.cards) dist[effective(pk, c)]++;
      lines.push('', '**Distribución del sobre:** Míticas ' + dist.M + ' · Raras ' + dist.R + ' · Poco comunes ' + dist.U + ' · Comunes ' + dist.C, '');
    }
    return lines.join('\n');
  }

  $('packSelect').addEventListener('change', () => { currentPackId = $('packSelect').value; render(); });
  $('searchInput').addEventListener('input', render);
  $('reloadBtn').addEventListener('click', () => fetchCatalog(true).catch(err => notice('err', err.message)));
  $('resetPackBtn').addEventListener('click', () => {
    if (!working[currentPackId]) return;
    if (!confirm('¿Devolver todas las cartas de este sobre a su rareza original del juego? (Se aplicará al pulsar «Aplicar al juego».)')) return;
    delete working[currentPackId]; render();
  });
  $('discardBtn').addEventListener('click', () => { working = clone(applied); clearNotice(); render(); });
  $('applyBtn').addEventListener('click', async () => {
    const n = pendingCount(); if (!n) return;
    if (!confirm('¿Aplicar ' + n + ' cambio(s) de rareza al juego?\n\nSe guardan en assets/content/rarezas-personalizadas.js (con copia de seguridad) y se ejecuta la validación del juego.')) return;
    $('applyBtn').disabled = true;
    try {
      const r = await api('/api/apply', { method: 'POST', body: JSON.stringify({ overrides: working }) });
      applied = clone(r.overrides); working = clone(r.overrides); render();
      notice('info', '⏳ ' + r.total + ' rareza(s) personalizada(s) guardadas' + (r.registeredNow ? ' y archivo registrado en assets/index.html' : '') + (r.backup ? ' · copia: ' + r.backup : '') + '. Validando el juego...');
      pollValidation().catch(err => notice('err', err.message));
    } catch (err) { notice('err', 'No se pudo aplicar: ' + err.message); render(); }
  });
  $('exportMdBtn').addEventListener('click', () => download('Rarezas-ManaRogue-' + new Date().toISOString().slice(0, 10) + '.md', markdown(), 'text/markdown;charset=utf-8'));
  $('exportJsonBtn').addEventListener('click', () => download('Rarezas-ManaRogue-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ generatedAt: new Date().toISOString(), projectDir: catalog.projectDir, changes: diffList(working) }, null, 2), 'application/json;charset=utf-8'));
  window.addEventListener('beforeunload', e => { if (pendingCount()) { e.preventDefault(); e.returnValue = ''; } });

  fetchCatalog(false).catch(err => { $('folderInfo').textContent = 'Error: ' + err.message; notice('err', err.message); });
})();
</script>
</body>
</html>`;

/* ── servidor (solo 127.0.0.1) ── */
function sendJson(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/' || pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(APP_HTML);
  }
  if (pathname.startsWith('/api/')) {
    // Cabecera propia: otra web abierta en el navegador no puede llamar a la API (exigiría CORS, que no se permite).
    if (req.headers['x-simulador'] !== '1') return sendJson(res, 403, { error: 'Petición no permitida' });
    if (pathname === '/api/catalog' && req.method === 'GET') {
      try { return sendJson(res, 200, loadGameCatalog()); } catch (e) { return sendJson(res, 500, { error: e.message }); }
    }
    if (pathname === '/api/validation' && req.method === 'GET') return sendJson(res, 200, validation);
    if (pathname === '/api/apply' && req.method === 'POST') {
      if (validation.running) return sendJson(res, 409, { error: 'La validación anterior aún no ha terminado' });
      let body = '';
      req.on('data', ch => { body += ch; if (body.length > 2e6) { req.destroy(); } });
      req.on('end', () => {
        try {
          const data = JSON.parse(body || '{}');
          return sendJson(res, 200, applyOverrides(data.overrides));
        } catch (e) { return sendJson(res, 400, { error: e.message }); }
      });
      return;
    }
    return sendJson(res, 404, { error: 'No encontrado' });
  }
  if (pathname.startsWith('/assets/')) {
    const full = path.resolve(ASSETS, pathname.slice('/assets/'.length));
    if (!full.startsWith(ASSETS + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'max-age=300' });
    return fs.createReadStream(full).pipe(res);
  }
  res.writeHead(404); res.end('No encontrado');
});

function openBrowser(url) {
  if (process.env.NO_OPEN === '1') return;
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

/* ¿Hay ya un simulador de rarezas escuchando en ese puerto? */
function isOurSimulator(port) {
  return new Promise(resolve => {
    const req = http.get({ host: '127.0.0.1', port, path: '/api/validation', headers: { 'X-Simulador': '1' }, timeout: 1500 }, res => {
      let body = '';
      res.on('data', ch => { body += ch; });
      res.on('end', () => { try { const j = JSON.parse(body); resolve(res.statusCode === 200 && 'running' in j && 'done' in j); } catch (e) { resolve(false); } });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

let port = PORT;
server.on('error', async e => {
  if (e.code !== 'EADDRINUSE') { console.error(e.message); process.exit(1); }
  // Si el simulador ya está abierto (por ejemplo, de un doble clic anterior) solo se abre en el navegador.
  if (await isOurSimulator(port)) {
    const url = `http://127.0.0.1:${port}`;
    console.log(`El simulador de rarezas ya está abierto en ${url}. Se abre en el navegador.`);
    openBrowser(url);
    process.exit(0);
  }
  // El puerto lo usa otro programa: se prueba el siguiente.
  if (port < PORT + 20) { port++; server.listen(port, '127.0.0.1'); return; }
  console.error(`No hay ningún puerto libre entre ${PORT} y ${PORT + 20}. Cierra algún programa o usa:  set PORT=5000 && node tools/simulador-rarezas.cjs`);
  process.exit(1);
});

server.listen(port, '127.0.0.1');
server.on('listening', () => {
  const url = `http://127.0.0.1:${port}`;
  console.log('======================================================');
  console.log('  Mana Rogue · Simulador de Rarezas (Sobres C)');
  console.log('======================================================');
  console.log('  Carpeta del juego :', PROJECT_DIR);
  console.log('  Abierto en        :', url);
  console.log('  Los cambios solo se escriben al pulsar «Aplicar al juego».');
  console.log('  Ctrl+C para cerrar.');
  console.log('======================================================');
  openBrowser(url);
});
