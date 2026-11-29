#!/usr/bin/env python3
"""Elimina de forma segura los archivos de arte huérfanos de cartas B1/B2/B3/Merfolk/Namor eliminadas en v0.2.36."""
import subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NODE_CODE = r"""
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync('assets/index.html', 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => 'assets/' + m[1]);
const ctx = { window: {}, console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Set, Map, parseInt, parseFloat, isNaN, isFinite };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const s of scripts) {
  if (s.includes('ui-') || s.includes('main.js') || s.includes('audio') || s.includes('vfx')) continue;
  vm.runInContext(fs.readFileSync(s, 'utf8'), ctx, { filename: s });
}
const M = ctx.MR, used = new Set();
const add = p => { if (typeof p === 'string' && p.startsWith('art/')) used.add(p.replace(/^art\//, '')); };
for (const c of Object.values(M.CARDS)) if (c) { add(c.faceImage); add(c.img); add(c.art); }
for (const p of Object.values(M.CARD_FACES || {})) add(p);
for (const pk of Object.values(M.PACKS)) if (pk) { add(pk.img); add(pk.coverImage); }
for (const ch of Object.values(M.CHARACTERS)) if (ch) { add(ch.img); add(ch.portrait); }
for (const st of Object.values(M.STARTERS)) if (st) { add(st.img); add(st.portrait); }
for (const f of Object.values(M.FOES)) if (f) { add(f.img); add(f.portrait); }
for (const r of Object.values(M.RELICS)) if (r) { add(r.img); add(r.icon); }
for (const dir of ['assets/js', 'assets/css']) {
  for (const fn of fs.readdirSync(dir)) {
    const full = path.join(dir, fn);
    if (fs.statSync(full).isFile()) {
      for (const m of fs.readFileSync(full, 'utf8').matchAll(/art\/[A-Za-z0-9_.\-\/]+\.(?:webp|png|jpg|jpeg|svg)/g)) used.add(m[0].replace(/^art\//, ''));
    }
  }
}
let n = 0, b = 0;
function clean(dir, base) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name), rel = path.join(base, e.name);
    if (e.isDirectory()) { clean(full, rel); if (!fs.readdirSync(full).length) fs.rmdirSync(full); }
    else if (!used.has(rel)) { b += fs.statSync(full).size; fs.unlinkSync(full); n++; }
  }
}
clean('assets/art/cards', 'cards');
clean('assets/art/packs', 'packs');
for (const f of ['assets/art/namor.webp', 'assets/art/portraits/namor.webp']) {
  if (fs.existsSync(f)) { b += fs.statSync(f).size; fs.unlinkSync(f); n++; }
}
console.log('Limpieza completada:', n, 'archivos eliminados (' + (b/1024/1024).toFixed(2) + ' MB ahorrados).');
"""
res = subprocess.run(["node", "-e", NODE_CODE], cwd=str(ROOT))
sys.exit(res.returncode)
