/* Simulador headless de expediciones Mana Rogue (equilibrio; Rush por defecto desde v0.2.92).
 * Juega expediciones completas con la IA en ambos lados: mazo automático, mapa, tienda, eventos, reliquias y duelos.
 *
 * Uso: node tools/simular-expedicion.cjs <nExpediciones> [política] [opciones]
 *   política: normal | vendedor | safe | hoard | agresivo | random | nolevel | ignora   (por defecto normal)
 *   --clasico            expediciones del modo clásico (por defecto Rush)
 *   --hilos N            hilos de trabajo (worker_threads); por defecto min(8, núcleos-1)
 *   --salida f.jsonl     una línea JSON por expedición, escrita según terminan (por defecto stdout)
 *   --resumen f.md       resumen Markdown (por defecto a stderr)
 *   --comparar <ruta>    juega las MISMAS semillas también con otra copia del juego (p. ej. ../ManaRogue-base-091)
 *                        y muestra las dos columnas en el resumen
 *   --comparar-sin-alivio compara esta misma copia con/sin el piloto previo a Smaug (mismas semillas)
 *   --reliquias a,b      reliquias iniciales          --semilla S   semilla base (por defecto 1000)
 *   --personajes a,b     personajes (también CHARS=)  --alientos N  alientos fijos (también HEARTS=)
 * Compatibilidad: la forma antigua `<n> <política> <rush 0|1> [reliquias|-] [semilla]` sigue funcionando.
 * Cada expedición usa un RNG propio derivado de su semilla, así que la misma semilla da la misma expedición. */
'use strict';
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

let MR, Run, Duel, STARTERS, CARDS, RELICS, PACKS, parseCost, isRemoval;
let POLICY = 'normal', RUSH = true, START_RELIC = null;
function init(o) {
  MR = require(path.join(o.root, 'tests/load.cjs'));
  ({ Run, Duel, STARTERS, CARDS, RELICS, PACKS, parseCost, isRemoval } = MR);
  if (o.noRelief && Run.alivioSmaug) Run.alivioSmaugEnabled = false;
  POLICY = o.policy; RUSH = o.rush; START_RELIC = o.relics;
  if (o.hearts) process.env.HEARTS = String(o.hearts);
}

/* RNG de las decisiones del jugador simulado (mulberry32), reiniciado por expedición. */
let rngState = 1;
function rnd() { let t = rngState = (rngState + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

/* ── utilidades de valoración ── */
const colsOf = d => MR.cardColorsOf ? MR.cardColorsOf(d) : [...new Set(String(d.el || '').split('').filter(c => 'SMNFV'.includes(c)))];
const mv = d => d.type === 'land' ? 0 : parseCost(d.cost || '').mv;
function cardValue(d) {
  if (!d || d.type === 'land') return 0;
  let v = (d.r || 1) * 2 + (d.mythic ? 3 : 0);
  if (d.type === 'creature') v += 1 + Math.min(3, ((d.p || 0) + (d.t || 0)) / 3);
  try { if (isRemoval(d)) v += 2.5; } catch (e) {}
  const m = mv(d); if (m >= 6) v -= (m - 5) * 1.2; if (m <= 1 && d.type === 'creature') v -= 0.5;
  return v;
}

/* Restricción deseada por reliquias de mazo */
function deckConstraint(run) {
  const has = id => run.relics.includes(id);
  const out = [];
  for (const [id, c] of [['rel_pureza_blanca', 'S'], ['rel_mente_azul', 'M'], ['rel_pacto_negro', 'N'], ['rel_furia_roja', 'F'], ['rel_raiz_verde', 'V']]) if (has(id)) out.push({ kind: 'mono', color: c, id });
  if (has('relic25_022')) out.push({ kind: 'mvMax', id: 'relic25_022' });
  if (has('relic25_023')) out.push({ kind: 'mvMin', id: 'relic25_023' });
  if (has('relic25_021')) out.push({ kind: 'colorless', id: 'relic25_021' });
  return out;
}
function fits(d, con) {
  if (!con) return true;
  const cs = colsOf(d);
  if (con.kind === 'mono') return cs.length === 1 && cs[0] === con.color;
  if (con.kind === 'mvMax') return mv(d) <= 3;
  if (con.kind === 'mvMin') return mv(d) >= 4;
  if (con.kind === 'colorless') return cs.length === 0;
  return true;
}

function buildDeck(run, stats) {
  const nonLandTarget = RUSH ? run.deckSize : run.deckSize - Math.round(run.deckSize * 0.4);
  const maxC = Run.maxCopies ? Run.maxCopies(run) : 4;
  const entries = run.col.filter(e => CARDS[e.id] && CARDS[e.id].type !== 'land');
  // pesos de color de la colección
  const w = {};
  for (const e of entries) { const d = CARDS[e.id]; for (const c of colsOf(d)) w[c] = (w[c] || 0) + Math.max(0, cardValue(d)); }
  const colors = Object.keys(w).sort((a, b) => w[b] - w[a]);
  const tryBuild = (allowed, con) => {
    const cand = entries.filter(e => { const d = CARDS[e.id]; return colsOf(d).every(c => allowed.includes(c)) && fits(d, con); })
      .sort((a, b) => cardValue(CARDS[b.id]) - cardValue(CARDS[a.id]));
    const pick = [], cnt = {};
    for (const e of cand) { if (pick.length >= nonLandTarget) break; if ((cnt[e.id] || 0) >= maxC) continue; cnt[e.id] = (cnt[e.id] || 0) + 1; pick.push(e.k); }
    return pick;
  };
  let chosen = null, conUsed = null;
  // Si una reliquia de mazo es alcanzable, el jugador la persigue (si POLICY no es 'ignora')
  if (POLICY !== 'ignora') {
    for (const con of deckConstraint(run)) {
      const allowed = con.kind === 'mono' ? [con.color] : con.kind === 'colorless' ? [] : colors.slice(0, 2);
      const p = tryBuild(allowed, con);
      const need = RUSH ? nonLandTarget : nonLandTarget - 2; // en clásico admite 2 tierras extra
      if (p.length >= need) { chosen = p; conUsed = con; break; }
    }
  }
  if (!chosen) {
    for (let k = 1; k <= Math.min(5, colors.length); k++) {
      const p = tryBuild(colors.slice(0, Math.max(2, k)), null);
      chosen = p; if (p.length >= nonLandTarget) break;
    }
  }
  run.deck = chosen.slice(0, nonLandTarget);
  for (const e of 'SMNFV') run.basics[e] = 0;
  if (RUSH) {
    // completar no-tierras si faltan (rellenar con cualquier carta)
    if (run.deck.length < run.deckSize) for (const e of entries) { if (run.deck.length >= run.deckSize) break; if (!run.deck.includes(e.k)) run.deck.push(e.k); }
  }
  Run.autoFill(run);
  if (!Run.deckValid(run)) { stats.invalidDeck = (stats.invalidDeck || 0) + 1; }
  stats.deckCon = conUsed ? conUsed.id : null;
  return conUsed;
}

/* ── valoración de reliquias (heurística de un jugador razonable) ── */
const RELIC_PREF = {
  rel_rey_juegos_3: 10, rel_rey_juegos_2: 8, rel_rey_juegos_1: 6, rel_interes_compuesto: 7, rel_boostermania: 7,
  rel_chatarra_valiosa: 7, rel_scalper: 5, rel_gemelas: 5, rel_ticket_ensueno: 6, rel_2x1: 5, rel_consistencia: 5,
  rel_por_la_casa: 4, rel_pura_cremita: 4, rel_diezmo_sagrado: 5, rel_bendicion_luz: 5, rel_beca_academica: 5,
  rel_garras_goreclaw: 5, rel_intocable: 4, relic25_007: 6, relic25_009: 5, relic25_012: 4, relic25_014: 3,
  rel_impuesto_funebre: 4, rel_corazon_herrero: 3, rel_apuesta_fuego: 3, rel_victoria_relampago: 3, rel_convergencia: 3,
  rel_rompe_limites: 4, rel_oraculo: 2, rel_michis: 2, rel_amiga_ghalta: 2, relic25_024: 4,
  rel_pureza_blanca: 4, rel_mente_azul: 4, rel_pacto_negro: 4, rel_furia_roja: 4, rel_raiz_verde: 4,
  relic25_021: 2, relic25_022: 4, relic25_023: 3
};
const relicScore = (run, id) => {
  let s = RELIC_PREF[id] != null ? RELIC_PREF[id] : 3;
  const r = RELICS[id];
  if (r && r.run && r.run.deckReward && r.run.deckReward.kind === 'mono') {
    const cnt = run.col.filter(e => CARDS[e.id] && CARDS[e.id].type !== 'land' && colsOf(CARDS[e.id]).length === 1 && colsOf(CARDS[e.id])[0] === r.run.deckReward.color).length;
    s = cnt >= run.deckSize * 0.7 ? 7 : cnt >= run.deckSize * 0.5 ? 4 : 1;
  }
  if (POLICY === 'random') s = rnd() * 10;
  return s;
};
const bestRelic = (run, ids) => ids.filter(id => RELICS[id] && !run.relics.includes(id)).sort((a, b) => relicScore(run, b) - relicScore(run, a))[0];

/* ── decisiones de cartas ── */
function deckColorsSet(run) { const s = new Set(); for (const k of run.deck) { const e = run.col.find(x => x.k === k); if (e) for (const c of colsOf(CARDS[e.id])) s.add(c); } return s; }
function cardFit(run, id) { const d = CARDS[id]; if (!d) return -99; const set = deckColorsSet(run); const off = colsOf(d).filter(c => !set.has(c)).length; return cardValue(d) - off * 4; }

/* ── contabilidad ── */
function newStats(run, ch) {
  return { ch, won: false, actReached: 0, wins: 0, losses: 0, duels: 0, goldIn: {}, goldOut: {}, relics: [], relicSrc: {}, relicGold: {}, relicTrig: {},
    payLines: {}, maxGold: 0, endGold: 0, shopLevel: 1, colSize: 0, turns: [], errors: [], events: {}, nodes: {}, invalidDeck: 0, kingCard: null, deckConWins: {} };
}
const addIn = (st, k, v) => { if (v) st.goldIn[k] = (st.goldIn[k] || 0) + v; };
const addOut = (st, k, v) => { if (v) st.goldOut[k] = (st.goldOut[k] || 0) + v; };

function wrapLedger(st) {
  const orig = Run.commitLedger;
  Run.commitLedger = function (run, txId, delta, meta) {
    const r = orig.apply(this, arguments);
    if (r.ok && meta && meta.kind !== undefined) {
      if (r.delta > 0) addIn(st, 'ledger:' + meta.kind, r.delta); else addOut(st, 'ledger:' + meta.kind, -r.delta);
    } else if (r.ok && meta && meta.node === undefined && meta.won === undefined) {
      if (r.delta > 0) addIn(st, 'ledger:otro', r.delta); else addOut(st, 'ledger:otro', -r.delta);
    }
    return r;
  };
  return () => { Run.commitLedger = orig; };
}

/* ── duelo ── */
function playDuel(run, st) {
  const n = Run.node(run, run.node);
  const cfg = Run.duelConfig(run, n);
  cfg.players[0].ai = true;
  const g = new Duel(cfg);
  if (run.kingImprints && g.s.players[0]) g.s.players[0].kingImprints = Object.values(run.kingImprints);
  if (!g.s.runRecords) { g.s.runRecords = {}; }
  g.observeRunBoard();
  let w = null, gg = g;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { w = MR.AI.simulate(gg, 60); break; } catch (e) {
      st.errors.push(String(e.message || e).slice(0, 120)); w = null;
      cfg.seed = (cfg.seed * 31 + 7) % 0x7fffffff + 1; gg = new Duel(cfg);
      if (run.kingImprints && gg.s.players[0]) gg.s.players[0].kingImprints = Object.values(run.kingImprints);
      gg.s.runRecords = {}; gg.observeRunBoard();
    }
  }
  const g2 = gg;
  const won = w === 0;
  st.duels++;
  const life = g2.P(0).life;
  const rec = g2.s.runRecords || {};
  if (w === null) st.unfinished = (st.unfinished || 0) + 1;
  const goldBefore = run.gold;
  const type = run.activeEventDuel ? run.activeEventDuel.kind : n.type;
  st.turns.push({ act: run.map.act, type, won, turns: g2.s.turn, life, w, foe: (Run.foeInfo(run, n) || {}).id, rg: rec.relicGold || null, cols: (rec.playedColors||[]).length });
  for (const [rid, v] of Object.entries(rec.relicGold || {})) { st.relicTrig[rid] = (st.relicTrig[rid] || 0) + (rec.relicTriggers || {})[rid] || 0; }
  // Invariante de la Fase 1 (v0.2.93): lo cobrado es lo que la pantalla muestra (quoteReward con los registros del duelo).
  let quoted = null, quotedLines = null;
  try { const q = Run.quoteReward(JSON.parse(JSON.stringify(run)), Run.node(run, run.node), won, g2.s.turn, g2.s.tally[0], life, rec); quoted = q.total; quotedLines = q.lines; } catch (e) { quoted = null; }
  const res = Run.duelEnded(run, won, g2.s.turn, g2.s.tally[0], life, rec);
  const pay = run.lastPay || { lines: [] };
  if (quoted != null) { st.payChecks = (st.payChecks || 0) + 1; if (quoted !== pay.total) { st.payMismatch = (st.payMismatch || 0) + 1; (st.payDiff ||= []).push({ quoted: quotedLines, paid: pay.lines }); } }
  for (const l of pay.lines || []) {
    let key = String(l[0]).replace(/\s*\(.*\)$/, '').replace(/[0-9]+/g, '#');
    st.payLines[key] = (st.payLines[key] || 0) + (l[1] || 0);
    const rel = Object.values(RELICS).find(r => String(l[0]).includes(r.name));
    if (rel) st.relicGold[rel.id] = (st.relicGold[rel.id] || 0) + l[1];
  }
  addIn(st, won ? 'duelo:victoria' : 'duelo:consuelo', run.gold - goldBefore);
  if (won) { st.wins++; if (st.deckCon) st.deckConWins[st.deckCon] = (st.deckConWins[st.deckCon] || 0) + 1; } else st.losses++;
  return { won, res };
}

/* ── tienda ── */
function goldOf(run) { return run.gold || 0; }
function shopVisit(run, st) {
  const sh = run.shop; if (!sh) return;
  const spend = (kind, fn) => { const b = run.gold; const ok = fn(); if (ok && b > run.gold) addOut(st, kind, b - run.gold); return ok; };
  const reserve = POLICY === 'hoard' ? 99999 : 0;
  // 1) vender sobrantes (política vendedor / normal vende duplicados fuera de color)
  if (!sh.minor && Run.sellableSpareCards && (POLICY === 'vendedor' || POLICY === 'normal')) {
    const set = deckColorsSet(run);
    for (const e of Run.sellableSpareCards(run).slice()) {
      const d = CARDS[e.id]; if (!d) continue;
      const off = colsOf(d).some(c => !set.has(c));
      if (POLICY === 'vendedor' || off || Run.owned(run, e.id) > 4) {
        const b = run.gold; const r = Run.sellSpareCard(run, e.k); if (r.ok) { addIn(st, 'venta:sobrante', run.gold - b); st.sold = (st.sold || 0) + 1; }
      }
    }
  }
  if (sh.minor) {
    if (run.hearts < run.heartsMax) Run.merchantFreeRest(run);
    // v0.2.94: solo el Buhonero compra cartas (pocas, baratas y con presupuesto). Vende primero las más caras.
    if (Run.sellableChallas && (POLICY === 'vendedor' || POLICY === 'normal')) {
      const set = deckColorsSet(run);
      const price = e => Run.merchantBuyPrice ? Run.merchantBuyPrice(run, e.id).base : 1;
      const list = Run.sellableChallas(run).filter(e => {
        const d = CARDS[e.id]; if (!d) return false;
        return POLICY === 'vendedor' || colsOf(d).some(c => !set.has(c)) || Run.owned(run, e.id) > 4;
      }).sort((x, y) => price(y) - price(x));
      for (const e of list) {
        if (Run.merchantCanBuy && Run.merchantCanBuy(run) <= 0) break;
        const b = run.gold; const r = Run.sellChalla(run, e.k); if (r.ok) { addIn(st, 'venta:buhonero', run.gold - b); st.sold = (st.sold || 0) + 1; }
      }
    }
    for (let i = 0; i < (sh.cards || []).length; i++) { const it = sh.cards[i]; if (!it.sold && cardFit(run, it.id) > 6 && run.gold - it.price > 60 + reserve) spend('tienda:carta', () => Run.buy(run, 'cards', i)); }
    return;
  }
  // 2) reliquias
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < (sh.relics || []).length; i++) {
      const it = sh.relics[i];
      if (it.sold || run.relics.includes(it.id)) continue;
      const sc = relicScore(run, it.id);
      if (sc >= 4 && run.gold >= it.price + reserve * 0) {
        if (spend('tienda:reliquia', () => Run.buy(run, 'relics', i))) { st.relics.push(it.id); st.relicSrc[it.id] = 'tienda'; resolvePending(run, st); }
      }
    }
    // 3) subir nivel de tienda (si hay oro suficiente y colchón)
    if (POLICY !== 'nolevel' && Run.canUpgradeShop && Run.canUpgradeShop(run) && run.gold >= Run.shopLevelUpPrice(run) + (POLICY === 'agresivo' ? 0 : 40)) {
      const b = run.gold; const r = Run.upgradeShop(run); if (r.ok) addOut(st, 'tienda:nivel', b - run.gold);
    }
  }
  // 4) cartas sueltas buenas y afines
  for (let i = 0; i < (sh.cards || []).length; i++) { const it = sh.cards[i]; if (!it.sold && cardFit(run, it.id) > 6.5 && run.gold - it.price >= 40) spend('tienda:carta', () => Run.buy(run, 'cards', i)); }
  for (let i = 0; i < (sh.specialLands || []).length; i++) { const it = sh.specialLands[i]; const d = CARDS[it.id]; const set = deckColorsSet(run); if (!it.sold && d && String(d.el || '').split('').filter(c => set.has(c)).length >= 2 && run.gold - it.price >= 60) spend('tienda:tierra', () => Run.buy(run, 'specialLands', i)); }
  // 5) sobres: premium primero si sobra oro, luego el propio/afín
  for (let i = 0; i < (sh.premiumPacks || []).length; i++) { const it = sh.premiumPacks[i]; if (!it.sold && run.gold - it.price >= 80) spend('tienda:sobre_premium', () => Run.buy(run, 'premiumPacks', i)); }
  for (let i = 0; i < (sh.packs || []).length; i++) { const it = sh.packs[i]; if (!it.sold && run.gold - it.price >= 80) spend('tienda:sobre', () => Run.buy(run, 'packs', i)); }
  // 6) reroll gratis / si sobra mucho oro
  if (Run.rerollPrice(run) === 0 && Run.canReroll(run)) { Run.reroll(run); st.freeRerolls = (st.freeRerolls || 0) + 1;
    for (let i = 0; i < (sh.cards || []).length; i++) { const it = run.shop.cards[i]; if (it && !it.sold && cardFit(run, it.id) > 6.5 && run.gold - it.price >= 40) spend('tienda:carta', () => Run.buy(run, 'cards', i)); } }
}

function resolvePending(run, st) {
  const p = run.pendingRelicPick; if (!p) return;
  if (p.kind === 'dream_ticket') {
    const set = deckColorsSet(run);
    const pool = Object.values(CARDS).filter(d => MR.collectible(d) && d.type !== 'land' && colsOf(d).every(c => set.has(c)) && !d.exclusive);
    const best = pool.sort((a, b) => cardValue(b) - cardValue(a))[0] || Object.values(CARDS).find(d => MR.collectible(d) && d.type !== 'land');
    Run.resolveDreamTicket(run, best.id);
  } else if (p.kind === 'king_imprint') {
    const el = Run.kingEligibleCards(run, p.maxMv).filter(e => CARDS[e.id].type !== 'land');
    const best = el.sort((a, b) => cardValue(CARDS[b.id]) - cardValue(CARDS[a.id]))[0];
    if (best) { const r = Run.resolveKingImprint(run, best.k); if (r.ok) st.kingCard = (st.kingCard ? st.kingCard + '+' : '') + CARDS[best.id].name; }
    else run.pendingRelicPick = null;
  }
}

/* ── eventos ── */
function doEvent(run, st) {
  const ev = run.event; if (!ev) { Run.leave(run); return; }
  st.events[ev.kind] = (st.events[ev.kind] || 0) + 1;
  const R = (a, b, c) => Run.resolveEvent(run, a, b, c);
  const spares = () => (Run.pulverizeEligible ? Run.pulverizeEligible(run) : []).sort((a, b) => cardValue(CARDS[a.id]) - cardValue(CARDS[b.id]));
  let r;
  switch (ev.kind) {
    case 'forge': {
      const set = deckColorsSet(run);
      const land = (ev.landOffer || []).find(id => String(CARDS[id].el || '').split('').filter(c => set.has(c)).length >= 2);
      r = land && run.gold >= ev.upgradeCost + 30 ? R('upgradeLand', land) : R('rebalance'); break;
    }
    case 'altar': {
      const best = (ev.cards || []).slice().sort((a,b)=>cardFit(run,b)-cardFit(run,a))[0];
      const sp = best && Run.eventTradeCards ? Run.eventTradeCards(run,best,true).sort((a,b)=>cardFit(run,a.id)-cardFit(run,b.id)) : spares();
      r = sp.length && best ? R('sacrifice',sp[0].k,best) : R('skip'); break;
    }
    case 'bonfire': r = R(run.hearts < run.heartsMax ? 'heal' : 'buff'); break;
    case 'wandering': {
      const best = (ev.cards || []).slice().sort((a,b)=>cardFit(run,b)-cardFit(run,a))[0];
      const trade = best && ev.tradeDiscount && Run.eventTradeCards?.(run,best,true)
        ?.slice().sort((a,b)=>cardFit(run,a.id)-cardFit(run,b.id))
        .find(e=>cardFit(run,best)>cardFit(run,e.id)+2);
      r = best && cardFit(run,best)>5 && trade && run.gold>=ev.cost-ev.tradeDiscount+40 ? R('trade',best,trade.k)
        : best && cardFit(run,best)>5 && run.gold>=70 ? R('buy',best) : R('skip'); break;
    }
    case 'pact': {
      const worth = ev.relic && relicScore(run,ev.relic)>=4;
      const mode = worth && ev.buyout && run.gold>=ev.buyout+55 && run.hearts<=2 ? 'buyout' : worth ? 'accept' : 'skip';
      r=R(mode);
      if (r.ok && mode!=='skip' && ev.relic) { st.relics.push(ev.relic); st.relicSrc[ev.relic]='pacto'; resolvePending(run,st); }
      break;
    }
    case 'lost_pack': r = ev.packs && ev.packs.length ? R('pack', ev.packs[0]) : R('gold'); break;
    case 'rift': {
      if (ev.tacticalLife && run.hearts<=1 && !run.eventBuff) r=R('tactical');
      if (!r?.ok) r=R(run.gold>=20 ? 'risk' : 'safe');
      break;
    }
    case 'library': { const best = (ev.cards || []).sort((a, b) => cardFit(run, b) - cardFit(run, a))[0]; r = best ? R('take', best) : R('skip'); break; }
    case 'sanctuary': {
      const sp = spares();
      if (Run.eventTransformChoices) {
        const fits=sp.slice(0,3).flatMap(e=>Run.eventTransformChoices(run,e.k).map(id=>({e,id,plus:cardFit(run,id)-cardFit(run,e.id)})))
          .sort((a,b)=>b.plus-a.plus);
        if (fits[0]?.plus>=1) r=R('transform',fits[0].e.k,fits[0].id);
      }
      if (!r?.ok) r=sp.length ? R('remove',sp[0].k) : R('skip');
      break;
    }
    case 'shadow_dealer': {
      const myth = Run.mythicColEntries(run).filter(e => !run.deck.includes(e.k));
      if (myth.length && POLICY !== 'safe') { R('accept'); r = R('bet', myth[0].k); st.shadow = (st.shadow || 0) + 1; R('finish'); } else r = R('skip');
      break;
    }
    case 'relic_ground': {
      const risk = ev.riskRelic && relicScore(run, ev.riskRelic) > relicScore(run, ev.freeRelic || '') && run.gold >= 60;
      const id = risk ? ev.riskRelic : ev.freeRelic;
      r = id ? R(risk ? 'takeRisk' : 'takeFree') : R('skip');
      if (r.ok && id) { st.relics.push(id); st.relicSrc[id] = risk ? 'suelo-cofre' : 'suelo'; resolvePending(run, st); }
      break;
    }
    case 'relic_guardian': case 'one_shot_challenge': {
      r = Run.deckValid(run) ? R('fight') : R('skip');
      if (r.startDuel) {
        const relic = ev.relic;
        const { won } = playDuel(run, st);
        st.events[ev.kind + (won ? ':ganado' : ':perdido')] = (st.events[ev.kind + (won ? ':ganado' : ':perdido')] || 0) + 1;
        if (won && ev.kind === 'relic_guardian' && relic) { st.relics.push(relic); st.relicSrc[relic] = 'guardián'; resolvePending(run, st); }
        if (run.state === 'reward') doReward(run, st);
      }
      break;
    }
    case 'pulverizer_station': {
      const sp = spares();
      if (sp.length >= 8) {
        const keys = sp.slice(0,10).map(e=>e.k);
        const willUseRarity = POLICY === 'mitico' || (!!Run.pulverizerRewardPool && !!run.pulverizeBuff);
        const viable = !willUseRarity || !Run.pulverizerRewardPool || Run.pulverizerRewardPool(run,keys.length).length;
        if (viable) r=R('pulverize',keys,willUseRarity ? 'rarity':'buff');
        if (r?.ok) st.pulverized=(st.pulverized||0)+1;
      }
      if (!r || !r.ok) r = R('skip');
      break;
    }
    default: r = R('skip');
  }
  if (run.state === 'event') { const x = Run.resolveEvent(run, 'skip'); if (!x.ok) { run.event = null; Run.leave(run); } }
  const action = run.resolvedEvents?.[ev.nodeId]?.action;
  if (action) st.events[ev.kind + ':' + action] = (st.events[ev.kind + ':' + action] || 0) + 1;
}

function doReward(run, st) {
  const o = run.offer; if (!o) { Run.finishReward(run); return; }
  if (o.cards && o.cards.length) { const best = o.cards.slice().sort((a, b) => cardFit(run, b) - cardFit(run, a))[0]; if (cardFit(run, best) > 3 || !run.relics.includes('rel_chatarra_valiosa')) Run.takeCard(run, best); }
  if (o.relics && o.relics.length) { const best = bestRelic(run, o.relics); if (best && Run.takeRelic(run, best)) { st.relics.push(best); st.relicSrc[best] = Run.node(run, run.node)?.type || 'recompensa'; resolvePending(run, st); } }
  if (o.pack) Run.takePack(run);
  Run.finishReward(run);
  if (run.state === 'shop') { shopVisit(run, st); Run.closeShop(run); }
}

/* ── mapa ── */
const PREF = { normal: { duel: 3, elite: 2, event: 3, forge: 2, lands: 2, sanctuary: 2, rest: 2, shop: 3, merchant: 3, boss: 9, treasure: 4 },
  safe: { duel: 3, elite: 0.3, event: 3, forge: 2, lands: 2, sanctuary: 2, rest: 4, shop: 3, merchant: 3, boss: 9 } };
function chooseNode(run, st, avoid) {
  let av = Run.available(run).filter(id => id !== avoid); if (!av.length) av = Run.available(run);
  const pref = PREF[POLICY] || PREF.normal;
  let best = null, bs = -1;
  for (const id of av) { const n = Run.node(run, id); let s = (pref[n.type] || 1) + rnd() * 2; if (n.type === 'elite' && run.hearts <= 1) s -= 3; if (n.type === 'rest' && run.hearts < run.heartsMax) s += 3; if (s > bs) { bs = s; best = id; } }
  return best;
}

function playRun(ch, seed) {
  rngState = (seed ^ 0x9E3779B9) >>> 0;
  const run = Run.create(ch, seed, { rush: RUSH });
  run.expeditionId = 'sim' + seed;
  const st = newStats(run, ch);
  const unwrap = wrapLedger(st);
  try {
    run.reveal = []; run.firstDeck = false;
    if (process.env.HEARTS) { run.hearts = run.heartsMax = +process.env.HEARTS; }
    if (START_RELIC) for (const id of START_RELIC) { Run.gainRelic(run, id); st.relics.push(id); st.relicSrc[id] = 'inicio'; resolvePending(run, st); }
    let guard = 0, avoid = null;
    while (!['won', 'lost'].includes(run.state) && guard++ < 400) {
      if (run.pendingRelicPick) { resolvePending(run, st); continue; }
      st.maxGold = Math.max(st.maxGold, run.gold);
      if (run.state === 'map') {
        buildDeck(run, st);
        // tienda del mapa (siempre disponible): visitar si hay oro
        if (run.gold >= 80 && Run.openShop(run)) { shopVisit(run, st); Run.closeShop(run); buildDeck(run, st); }
        const id = chooseNode(run, st, avoid); avoid = null;
        if (!id) break;
        const nn = Run.node(run, id);
        if (nn.routes && nn.routes.length > 1) Run.pickRoute(run, id, Math.floor(rnd() * nn.routes.length));
        const relief = Run.alivioSmaug?.(run, id);
        if (relief) {
          const heartsBefore = run.hearts;
          const choice = relief.heal && (run.hearts <= 1 || !relief.card) ? 'heal' : relief.card ? 'card' : 'skip';
          const result = Run.takeAlivioSmaug(run, id, choice);
          if (!result) { st.errors.push('No se pudo resolver el alivio de Smaug'); break; }
          if (choice === 'card') buildDeck(run, st);
          st.alivioSmaug = { ...result, heartsBefore, heartsAfter: run.hearts,
            usedInDeck: result.card ? Run.inDeck(run, result.card) > 0 : null };
        }
        if (!Run.enter(run, id)) { st.errors.push('enter fail ' + nn.type + ' valid=' + Run.deckValid(run)); break; }
        st.nodes[nn.type] = (st.nodes[nn.type] || 0) + 1;
        continue;
      }
      if (run.state === 'duel') { const nodeId = run.node; const { won } = playDuel(run, st); if (!won && run.state === 'map') avoid = nodeId; continue; }
      if (run.state === 'reward') { doReward(run, st); continue; }
      if (run.state === 'shop') { shopVisit(run, st); Run.closeShop(run); continue; }
      if (run.state === 'event') { const nodeId = run.node; doEvent(run, st); if (run.state === 'map' && run.node == null && run.pos !== nodeId && !run.path.includes(nodeId)) avoid = nodeId; continue; }
      if (run.state === 'rest') { Run.rest(run, run.hearts < run.heartsMax ? 'heal' : 'study'); continue; }
      if (run.state === 'treasure') { const best = bestRelic(run, run.offer.relics || []); if (best) { Run.gainRelic(run, best); st.relics.push(best); st.relicSrc[best] = 'tesoro'; } Run.leave(run); continue; }
      st.errors.push('estado desconocido ' + run.state); break;
    }
  } catch (e) { st.errors.push('EXC ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); }
  unwrap();
  st.won = run.state === 'won';
  st.actReached = run.map ? run.map.act : 0;
  st.endGold = run.gold; st.shopLevel = run.shopLevel; st.colSize = run.col.length; st.hearts = run.hearts;
  st.finalRelics = run.relics.slice();
  return st;
}

/* ── orquestación: opciones, hilos, JSONL y resumen ── */
function parseArgs(argv) {
  const o = { n: 20, policy: 'normal', rush: true, relics: null, seed: 1000, threads: 0, out: null, summary: null, compare: null, compareNoRelief: false, chars: null, hearts: null };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => argv[++i];
    if (a === '--clasico') o.rush = false;
    else if (a === '--rush') o.rush = true;
    else if (a === '--hilos') o.threads = +next();
    else if (a === '--salida') o.out = next();
    else if (a === '--resumen') o.summary = next();
    else if (a === '--comparar') o.compare = path.resolve(next());
    else if (a === '--comparar-sin-alivio') o.compareNoRelief = true;
    else if (a === '--reliquias') o.relics = next().split(',');
    else if (a === '--semilla') o.seed = +next();
    else if (a === '--personajes') o.chars = next().split(',');
    else if (a === '--alientos') o.hearts = +next();
    else pos.push(a);
  }
  if (pos[0]) o.n = +pos[0] || o.n;
  if (pos[1]) o.policy = pos[1];
  if (pos[2] === '0' || pos[2] === '1') o.rush = pos[2] === '1';          // forma antigua
  if (pos[3] && pos[3] !== '-') o.relics = pos[3].split(',');
  if (pos[4]) o.seed = +pos[4] || o.seed;
  if (!o.chars && process.env.CHARS) o.chars = process.env.CHARS.split(',');
  if (!o.hearts && process.env.HEARTS) o.hearts = +process.env.HEARTS;
  if (!o.threads) o.threads = Math.max(1, Math.min(8, require('os').cpus().length - 1));
  return o;
}

function runJob(job) {
  const t0 = Date.now();
  const st = playRun(job.ch, job.seed);
  st.seed = job.seed; st.idx = job.idx; st.version = MR.VERSION; st.rush = RUSH; st.policy = POLICY; st.ms = Date.now() - t0;
  if (job.tag) st.tag = job.tag;
  return st;
}

if (!isMainThread) {
  init(workerData);
  parentPort.on('message', job => {
    if (!job) { process.exit(0); }
    let st;
    try { st = runJob(job); } catch (e) { st = { idx: job.idx, seed: job.seed, ch: job.ch, tag: job.tag, errors: ['WORKER ' + String(e && e.stack || e).slice(0, 300)], turns: [], goldIn: {}, goldOut: {} }; }
    parentPort.postMessage(st);
  });
} else if (require.main === module) {
  main(parseArgs(process.argv.slice(2)));
}

function main(o) {
  const root = path.join(__dirname, '..');
  const sides = [{ tag: 'actual', root }];
  if (o.compare) sides.push({ tag: 'base', root: o.compare });
  if (o.compareNoRelief) {
    if (o.compare) throw new Error('Usa solo una de --comparar o --comparar-sin-alivio');
    sides.push({ tag: 'sin alivio', root, noRelief: true });
  }
  // Personajes: los de la copia actual (en --comparar, los comunes a ambas copias se eligen igual).
  init(Object.assign({ root }, { policy: o.policy, rush: o.rush, relics: o.relics }));
  if (o.compareNoRelief && !Run.alivioSmaug) throw new Error('El piloto debe estar cargado desde assets/index.html');
  const chars = o.chars || Object.keys(STARTERS);
  const version = MR.VERSION;
  const jobs = [];
  for (let i = 0; i < o.n; i++) for (const s of sides) jobs.push({ idx: i, ch: chars[i % chars.length], seed: o.seed + i * 7919, tag: s.tag, root: s.root });
  const out = o.out ? require('fs').createWriteStream(o.out) : process.stdout;
  const results = [];
  const t0 = Date.now();
  let done = 0;
  const write = st => {
    results.push(st);
    out.write(JSON.stringify(st) + '\n');
    done++;
    if (o.out && process.stderr.isTTY) process.stderr.write('\r' + done + '/' + jobs.length + ' expediciones');
  };
  const finish = () => {
    const md = summarize(results, o, version, Date.now() - t0);
    const end = () => { if (o.summary) require('fs').writeFileSync(o.summary, md); else process.stderr.write('\n' + md); };
    if (o.out) out.end(end); else end();
  };

  // Hilo único sin comparación: en este mismo proceso (más fácil de depurar).
  if (o.threads <= 1 && sides.length === 1) { for (const j of jobs) write(runJob(j)); return finish(); }

  // Un grupo de hilos por copia del juego; cada hilo carga su copia y pide trabajos de su cola.
  let alive = 0;
  for (const s of sides) {
    const queue = jobs.filter(j => j.tag === s.tag);
    const nThreads = Math.max(1, Math.round(o.threads / sides.length));
    for (let k = 0; k < Math.min(nThreads, queue.length); k++) {
      const w = new Worker(__filename, { workerData: { root: s.root, policy: o.policy, rush: o.rush, relics: o.relics, hearts: o.hearts, noRelief: s.noRelief } });
      alive++;
      const feed = () => w.postMessage(queue.length ? queue.shift() : null);
      w.on('message', st => { write(st); feed(); });
      w.on('error', e => { process.stderr.write('\nHilo con error: ' + (e && e.stack || e) + '\n'); });
      w.on('exit', () => { if (--alive === 0) finish(); });
      feed();
    }
  }
}

/* ── resumen Markdown (indicadores del plan de ruta Rush) ── */
function kpis(a) {
  const n = a.length || 1, avg = f => a.reduce((s, x) => s + (f(x) || 0), 0) / n;
  const sumObj = (x, pre) => Object.entries(x || {}).filter(([k]) => k.startsWith(pre)).reduce((s, [, v]) => s + v, 0);
  const duels = a.flatMap(x => x.turns || []);
  const wr = f => { const d = duels.filter(f); return d.length ? (100 * d.filter(t => t.won).length / d.length).toFixed(1) + '% (' + d.length + ')' : '—'; };
  return {
    'Expediciones': a.length,
    'Expediciones ganadas': (100 * a.filter(x => x.won).length / n).toFixed(1) + '%',
    'Mueren en el Acto I': (100 * a.filter(x => !x.won && (x.actReached || 0) === 0).length / n).toFixed(1) + '%',
    'Alivio de Smaug: aliento / carta / ninguno': ['heal', 'card', 'skip'].map(c => a.filter(x => x.alivioSmaug?.choice === c).length).join(' / '),
    'Alivio de Smaug: cartas que entran al mazo': a.filter(x => x.alivioSmaug?.usedInDeck).length,
    'Jefe Acto I': wr(t => t.type === 'boss' && t.act === 0),
    'Jefe Acto II': wr(t => t.type === 'boss' && t.act === 1),
    'Jefe Acto III': wr(t => t.type === 'boss' && t.act === 2),
    'Élites': wr(t => t.type === 'elite'),
    'Duelos normales': wr(t => t.type === 'duel'),
    'Oro por duelos': avg(x => sumObj(x.goldIn, 'duelo:')).toFixed(0),
    'Oro por ventas': avg(x => sumObj(x.goldIn, 'venta:')).toFixed(0),
    // Ingresos = duelos + movimientos del libro (ventas, interés, chatarra…); ventas = cartas y reliquias vendidas.
    'Ventas / ingresos': (() => { const sales = x => ['ledger:sell_spare', 'ledger:challa', 'ledger:sell_relic'].reduce((t, k) => t + ((x.goldIn || {})[k] || 0), 0);
      const v = a.reduce((t, x) => t + sales(x), 0), all = a.reduce((t, x) => t + sumObj(x.goldIn, 'duelo:') + sumObj(x.goldIn, 'ledger:'), 0);
      return all ? (100 * v / all).toFixed(1) + ' %' : '—'; })(),
    'Ingresos totales': avg(x => sumObj(x.goldIn, 'duelo:') + sumObj(x.goldIn, 'ledger:')).toFixed(0),
    'Oro final (mediana)': (() => { const v = a.map(x => x.endGold || 0).sort((p, q) => p - q); return v.length ? String(v[Math.floor(v.length / 2)]) : '—'; })(),
    'Oro final': avg(x => x.endGold).toFixed(0),
    'Reliquias': avg(x => (x.relics || []).length).toFixed(1),
    'Nivel de tienda': avg(x => x.shopLevel).toFixed(1),
    'Turnos por duelo': (duels.reduce((s, t) => s + (t.turns || 0), 0) / (duels.length || 1)).toFixed(1),
    'Duelos sin terminar': a.reduce((s, x) => s + (x.unfinished || 0), 0),
    'Errores': a.reduce((s, x) => s + (x.errors || []).length, 0),
    'Pago == pantalla': (() => { const n = a.reduce((s, x) => s + (x.payChecks || 0), 0), bad = a.reduce((s, x) => s + (x.payMismatch || 0), 0); return n ? (100 * (n - bad) / n).toFixed(1) + ' % de ' + n : '—'; })(),
    'ms por expedición': avg(x => x.ms).toFixed(0)
  };
}
function summarize(results, o, version, ms) {
  const tags = o.compareNoRelief ? ['actual', 'sin alivio'] : o.compare ? ['actual', 'base'] : ['actual'];
  const cols = tags.map(t => kpis(results.filter(r => (r.tag || 'actual') === t).sort((x, y) => x.idx - y.idx)));
  const vers = tags.map(t => (results.find(r => (r.tag || 'actual') === t) || {}).version || '?');
  let md = '## Simulación de expediciones · ' + (o.rush ? 'Rush' : 'clásico') + ' · política ' + o.policy + '\n\n';
  md += o.n + ' expediciones por copia · semilla ' + o.seed + ' · ' + o.threads + ' hilos · ' + (ms / 1000).toFixed(1) + ' s' + (o.relics ? ' · reliquias ' + o.relics.join(',') : '') + '\n\n';
  md += '| Indicador | ' + tags.map((t, i) => t + ' (' + vers[i] + ')').join(' | ') + ' |\n|---|' + tags.map(() => '---:').join('|') + '|\n';
  for (const k of Object.keys(cols[0])) md += '| ' + k + ' | ' + cols.map(c => c[k]).join(' | ') + ' |\n';
  if (tags.length > 1) {
    const by = t => new Map(results.filter(r => r.tag === t).map(r => [r.idx, r]));
    const A = by(tags[0]), B = by(tags[1]);
    let same = 0, diff = 0;
    for (const [i, r] of A) { const b = B.get(i); if (!b) continue; if (!!r.won === !!b.won && r.actReached === b.actReached) same++; else diff++; }
    md += '\nSemillas emparejadas con el mismo desenlace (ganada y acto): ' + same + ' · distinto: ' + diff + '\n';
  }
  return md;
}

module.exports = { parseArgs, kpis, summarize };
