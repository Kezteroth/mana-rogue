#!/usr/bin/env node
/* Imágenes provisionales neutras de las cartas auxiliares de reliquias (relic25_card_NNN y fichas relic25_*).
 *   node tools/generar_reliquias.cjs */
const fs = require('fs'), path = require('path');
const MR = require('../tests/load.cjs'), C = MR.CARDS;
const out = path.join(__dirname, '../assets/art/cards/relic25'); fs.mkdirSync(out, { recursive: true });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const PIP = { S: '#efe6c6', M: '#7fb2e5', N: '#7a6f80', F: '#e0745a', V: '#7fbf6a' };
const TYPE = { creature: 'Criatura', artifact: 'Artefacto', enchantment: 'Encantamiento', instant: 'Instantáneo', sorcery: 'Conjuro' };
const wrap = (t, n) => { const words = String(t).split(/\s+/), lines = []; let cur = ''; for (const w of words) { if ((cur + ' ' + w).trim().length > n) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; } if (cur.trim()) lines.push(cur.trim()); return lines; };
let n = 0;
for (const d of Object.values(C)) {
  if (!d.relicCard && d.id !== 'relic25_angel') continue;
  const pc = MR.parseCost(d.cost || ''), pips = [];
  let x = 440; const toks = (pc.g ? [String(pc.g)] : []).concat(pc.c.map(e => Array.isArray(e) ? e.join('') : e));
  for (const t of toks.reverse()) { const col = PIP[t] || '#c9c9c9'; pips.push(`<circle cx="${x}" cy="58" r="17" fill="${col}" stroke="#222" stroke-width="2"/>` + (/\d/.test(t) ? `<text x="${x}" y="66" font-size="22" text-anchor="middle" font-weight="700" fill="#222">${t}</text>` : '')); x -= 38; }
  const tl = (d.legendary ? 'Legendario ' : '') + (d.cardTypes || [d.type]).map(t => TYPE[t] || t).join(' ') + ((d.types || []).length ? ' — ' + d.types.join(' ') : '') + (d.token ? ' (ficha)' : '');
  const body = wrap(d.tx || '', 36).slice(0, 12).map((l, i) => `<text x="44" y="${430 + 23 * i}" font-size="19" fill="#2b2b2b">${esc(l)}</text>`).join('');
  const pt = d.p != null ? `<rect x="372" y="628" width="96" height="40" rx="10" fill="#e9e9e9" stroke="#444" stroke-width="2"/><text x="420" y="656" font-size="26" font-weight="700" text-anchor="middle" fill="#222">${d.p}/${d.t}</text>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700" width="500" height="700"><rect width="500" height="700" rx="26" fill="#2f3237"/><rect x="16" y="16" width="468" height="668" rx="18" fill="#d9d9d4"/>`
    + `<rect x="26" y="30" width="448" height="56" rx="10" fill="#efefea" stroke="#777" stroke-width="2"/><text x="40" y="67" font-size="27" font-weight="700" font-family="Georgia,serif" fill="#1d1d1d">${esc(d.name)}</text>${pips.join('')}`
    + `<rect x="26" y="98" width="448" height="252" rx="8" fill="#c4c4bd"/><text x="250" y="240" font-size="64" text-anchor="middle" fill="#a3a39c" font-family="Georgia,serif">RELIQUIA</text><text x="250" y="292" font-size="18" text-anchor="middle" fill="#8b8b84">imagen provisional</text>`
    + `<rect x="26" y="362" width="448" height="40" rx="8" fill="#efefea" stroke="#777" stroke-width="2"/><text x="40" y="389" font-size="19" font-weight="700" fill="#2b2b2b">${esc(tl)}</text>`
    + `<rect x="26" y="410" width="448" height="210" rx="8" fill="#f4f4ef"/>${body}${pt}</svg>`;
  fs.writeFileSync(path.join(out, d.id + '.svg'), svg); n++;
}
console.log(n + ' imágenes en assets/art/cards/relic25');
