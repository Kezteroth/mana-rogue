/* Análisis de una simulación de tools/simular-expedicion.cjs. Uso: node tools/analizar-simulacion.cjs <salida.jsonl|.json> */
const MR = require(require('path').join(__dirname, '../tests/load.cjs'));
const { RELICS } = MR;
const f = process.argv[2];
/* Acepta el JSON antiguo (arreglo) o el JSONL de v0.2.92 (una expedición por línea); TAG=base filtra en --comparar. */
const raw = require('fs').readFileSync(require('path').resolve(f), 'utf8').trim();
let a = raw.startsWith('[') ? JSON.parse(raw) : raw.split('\n').map(l => l.trim()).filter(Boolean).map(l => JSON.parse(l));
a = a.filter(s => (s.tag || 'actual') === (process.env.TAG || 'actual'));
const avg = (xs) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
const fmt = x => (Math.round(x * 10) / 10).toString();
const R = a.length;
console.log('== ' + f + ' · ' + R + ' expediciones');
console.log('Victorias de expedición:', a.filter(s => s.won).length, '(' + fmt(100 * a.filter(s => s.won).length / R) + '%)');
const acts = [0, 0, 0]; for (const s of a) acts[s.actReached]++; console.log('Acto alcanzado (0/1/2):', acts.join(' / '));
console.log('Duelos por expedición:', fmt(avg(a.map(s => s.duels))), ' victorias', fmt(avg(a.map(s => s.wins))), ' derrotas', fmt(avg(a.map(s => s.losses))));
// winrate por acto y tipo
const wr = {};
for (const s of a) for (const t of s.turns) { const k = 'A' + (t.act + 1) + ' ' + t.type; wr[k] = wr[k] || [0, 0, 0]; wr[k][0]++; if (t.won) wr[k][1]++; wr[k][2] += t.turns; }
console.log('Winrate por acto/nodo:'); for (const k of Object.keys(wr).sort()) console.log('  ', k.padEnd(26), wr[k][0], 'duelos ·', fmt(100 * wr[k][1] / wr[k][0]) + '% ·', 'turnos medios', fmt(wr[k][2] / wr[k][0]));
// winrate por personaje
const byCh = {}; for (const s of a) { byCh[s.ch] = byCh[s.ch] || [0, 0, 0]; byCh[s.ch][0] += s.wins; byCh[s.ch][1] += s.losses; byCh[s.ch][2] += s.won ? 1 : 0; }
console.log('Por personaje (duelos G-P · exp ganadas):', Object.entries(byCh).map(([k, v]) => k + ' ' + v[0] + '-' + v[1] + (v[2] ? '★' + v[2] : '')).join(', '));
// oro
const sum = (key) => { const o = {}; for (const s of a) for (const [k, v] of Object.entries(s[key])) o[k] = (o[k] || 0) + v; return o; };
const gin = sum('goldIn'), gout = sum('goldOut');
console.log('Ingresos medios por expedición:'); for (const [k, v] of Object.entries(gin).sort((x, y) => y[1] - x[1])) console.log('  ', k.padEnd(28), fmt(v / R));
console.log('Gastos medios por expedición:'); for (const [k, v] of Object.entries(gout).sort((x, y) => y[1] - x[1])) console.log('  ', k.padEnd(28), fmt(v / R));
const pl = sum('payLines'); const totalDuels = a.reduce((s, x) => s + x.wins, 0);
console.log('Líneas de pago (media por victoria):'); for (const [k, v] of Object.entries(pl).sort((x, y) => y[1] - x[1]).slice(0, 30)) console.log('  ', k.slice(0, 46).padEnd(48), fmt(v / totalDuels));
console.log('Oro final medio', fmt(avg(a.map(s => s.endGold))), '· máx. medio', fmt(avg(a.map(s => s.maxGold))), '· nivel tienda medio', fmt(avg(a.map(s => s.shopLevel))), '· colección', fmt(avg(a.map(s => s.colSize))));
const lv = {}; for (const s of a) lv[s.shopLevel] = (lv[s.shopLevel] || 0) + 1; console.log('Nivel de tienda final:', JSON.stringify(lv));
// reliquias
const src = {}; const cnt = {}; for (const s of a) { for (const id of s.relics) { cnt[id] = (cnt[id] || 0) + 1; const k = s.relicSrc[id]; src[k] = (src[k] || 0) + 1; } }
console.log('Reliquias por expedición:', fmt(avg(a.map(s => s.relics.length))), ' fuentes', JSON.stringify(src));
const rg = sum('relicGold');
console.log('Oro de reliquias (total por reliquia / expediciones que la tuvieron):');
for (const [k, v] of Object.entries(rg).sort((x, y) => y[1] - x[1])) console.log('  ', (RELICS[k] ? RELICS[k].name : k).padEnd(28), fmt(v / (cnt[k] || 1)), ' (n=' + (cnt[k] || 0) + ')');
const ev = sum('events'); console.log('Eventos:', JSON.stringify(ev));
const nodes = sum('nodes'); console.log('Nodos visitados:', JSON.stringify(nodes));
const errs = {}; for (const s of a) for (const e of s.errors) { const k = e.slice(0, 70); errs[k] = (errs[k] || 0) + 1; } console.log('Errores:', JSON.stringify(errs));
console.log('Duelos sin terminar (60 turnos):', a.reduce((s, x) => s + (x.unfinished || 0), 0), '· vendidas', fmt(avg(a.map(s => s.sold || 0))), '· pulverizado', a.reduce((s, x) => s + (x.pulverized || 0), 0), '· sombras', a.reduce((s, x) => s + (x.shadow || 0), 0));
const kings = a.filter(s => s.kingCard).map(s => s.kingCard); if (kings.length) console.log('Rey de los juegos impresos:', kings.join(' | '));
const dc = sum('deckConWins'); console.log('Victorias con mazo restringido por reliquia:', JSON.stringify(dc));
