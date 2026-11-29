/* Expediciones 2.0 — Economía 2.0, Ledger idempotente, Mapa DAG 3×8, Sobres 2.0 y 9 Eventos atómicos.
 * Extiende MR.Run manteniendo compatibilidad con guardados legacy (mapVersion !== 2).
 */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, PACKS, STARTERS, FOES, BOSSES, ACTS, BASIC, ELS, parseCost, collectible, isRemoval, packLists, Run } = MR;
  if (!Run) return;
  if (typeof MR.syncEconomyPrices === 'function') MR.syncEconomyPrices();

  const CFG = () => MR.BALANCE_CONFIG || MR.ECONOMY || {};
  const roundHalfUp = x => Math.floor(x + 0.5);
  const baseName = id => ((CARDS[id] && CARDS[id].name) || String(id)).split(/\s*\/\/\s*/)[0].trim().toLowerCase();

  /* ── 1. LEDGER IDEMPOTENTE ── */
  Run.commitLedger = function (run, txId, delta, meta) {
    run.ledger = run.ledger || {};
    if (run.ledger[txId]) return { ok: false, duplicate: true, gold: run.gold };
    const amt = Math.trunc(Number(delta) || 0);
    if (amt < 0 && (run.gold || 0) + amt < 0) return { ok: false, insufficient: true, gold: run.gold };
    run.gold = Math.max(0, (run.gold || 0) + amt);
    run.ledger[txId] = { delta: amt, at: Date.now(), meta: meta || null };
    return { ok: true, gold: run.gold, delta: amt };
  };

  /* ── 2. SISTEMA DE PUNTOS Y MONEDAS: 1 punto = 1 moneda, 50 base por ganar + acciones y hazañas ── */
  Run.quoteReward = function (run, n, won, turns, tally, life, duelRecords) {
    const type = (n && n.type) || 'duel';
    const P = MR.pointsOf(tally || {}, duelRecords || {});

    if (!won) {
      const keep = turns && turns >= 2 ? Math.max(10, Math.min(25, Math.floor(P.total / 2))) : 0;
      return {
        points: keep,
        base: 0,
        bonusK: 0,
        multiplier: 1,
        lines: keep ? [['Consuelo por tus puntos del duelo', keep]] : [],
        total: keep
      };
    }

    const baseWin = 50;
    const lines = [['🏆 Victoria (base)', baseWin]];
    let gold = baseWin;

    if (type === 'elite') { lines.push(['⚔️ Bono: Rival Élite', 12]); gold += 12; }
    else if (type === 'boss') { lines.push(['👑 Bono: Jefe derrotado', 25, 0, true]); gold += 25; }

    for (const row of P.lines) {
      lines.push(row);
      gold += row[1];
    }

    if (life != null && life >= 20) { lines.push(['🛡️ Bono: Victoria intacta (20+ vidas)', 8]); gold += 8; }
    if (turns && turns <= 5) { lines.push(['⚡ Bono: Victoria relámpago (≤5 turnos)', 10]); gold += 10; }

    // Reliquias con multiplicador de oro
    for (const r of run.relics || []) {
      if (!RELICS[r]) continue;
      const rm = RELICS[r].run;
      if (rm && rm.gold) {
        const extra = Math.round(gold * (rm.gold - 1));
        if (extra) { lines.push([RELICS[r].name, extra]); gold += extra; }
      }
    }

    return { points: gold, base: baseWin, bonusK: gold - baseWin, multiplier: 1, lines, total: gold };
  };

  Run.payout = function (run, n, won, turns, tally, life, duelRecords) {
    return Run.quoteReward(run, n, won, turns, tally, life, duelRecords);
  };

  /* ── 3. CREACIÓN DE RUN CON ORO INICIAL 35 Y ESQUEMA 2.0 ── */
  const origCreate = Run.create;
  Run.create = function (charId, seed, opts) {
    const run = origCreate.call(Run, charId, seed, opts);
    const cfg = CFG();
    run.gold = cfg.startGold != null ? cfg.startGold : 35;
    run.economyVersion = cfg.version || 3;
    run.mapVersion = 2;
    run.ledger = {};
    run.resolvedEvents = {};
    run.eventBuff = null;
    run.curses = [];
    run.map = Run.genMap(run, 0);
    return run;
  };

  /* Migración segura: preserva guardados legacy sin borrarlos ni romperlos. */
  const origMigrate = Run.migrate;
  Run.migrate = function (run) {
    const out = origMigrate.call(Run, run);
    if (!out) return null;
    out.ledger = out.ledger || {};
    out.resolvedEvents = out.resolvedEvents || {};
    out.curses = out.curses || [];
    if (out.map && out.map.mapVersion === 2) out.mapVersion = 2;
    return out;
  };

  /* ── 4. MAPA DAG 3 ACTOS × 8 FILAS CON VALIDACIÓN DFS/BFS ── */
  const ROW_WEIGHTS = {
    1: [['event', 45], ['forge', 25], ['lands', 30]],
    4: [['sanctuary', 30], ['event', 35], ['rest', 35]],
    5: [['duel', 60], ['elite', 40]]
  };

  function pickWeighted(run, pairs) {
    return Run.weighted(run, pairs, x => x[1])[0];
  }

  function buildCandidateMap(run, act) {
    const A = ACTS[act] || ACTS[0];
    const cfg = CFG();
    const arenaEnabled = !!(cfg.flags && cfg.flags.expeditionArena);
    const foePool = Run.shuffle(run, (A.foes || Object.keys(FOES)).filter(id => id !== run.starter && FOES[id]));
    const elitePool = Run.shuffle(run, (A.elites || A.foes || Object.keys(FOES)).filter(id => id !== run.starter && FOES[id]));
    let fi = 0, ei = 0, actHasShadow = false;

    // 8 filas (0..7):
    // 0: Normal (3) | 1: Evento/Forja/Tierras (3) | 2: Normal/Mod (3) | 3: Tienda principal (2)
    // 4: Santuario/Evento/Descanso (3) | 5: Desafío (3, ≥1 normal) | 6: Mercader menor + descanso (2) | 7: Jefe (1)
    const rowSpecs = [];

    // Fila 0: Combate normal
    rowSpecs.push(['duel', 'duel', 'duel']);

    // Fila 1: Evento / Forja / Tierras (al menos 2 tipos distintos)
    const r1 = [pickWeighted(run, ROW_WEIGHTS[1]), pickWeighted(run, ROW_WEIGHTS[1]), pickWeighted(run, ROW_WEIGHTS[1])];
    if (new Set(r1).size < 2) r1[2] = r1[0] === 'event' ? 'lands' : 'event';
    rowSpecs.push(r1);

    // Fila 2: Combate normal (70% estándar, 30% con modificador)
    rowSpecs.push(['duel', 'duel', 'duel']);

    // Fila 3: Tienda principal garantizada
    rowSpecs.push(['shop', 'shop']);

    // Fila 4: Santuario / Evento / Campamento (al menos 2 tipos distintos)
    const r4 = [pickWeighted(run, ROW_WEIGHTS[4]), pickWeighted(run, ROW_WEIGHTS[4]), pickWeighted(run, ROW_WEIGHTS[4])];
    if (new Set(r4).size < 2) r4[2] = r4[0] === 'rest' ? 'sanctuary' : 'rest';
    rowSpecs.push(r4);

    // Fila 5: Desafío (normal / élite; Arena opcional solo en acto II detrás de flag; siempre ≥1 normal)
    let r5;
    if (act === 1 && arenaEnabled) {
      r5 = ['duel', 'elite', 'arena'];
      Run.shuffle(run, r5);
    } else {
      r5 = ['duel', pickWeighted(run, ROW_WEIGHTS[5]), pickWeighted(run, ROW_WEIGHTS[5])];
      if (!r5.includes('elite')) r5[2] = 'elite';
      Run.shuffle(run, r5);
    }
    rowSpecs.push(r5);

    // Fila 6: Mercader menor garantizado + descanso gratuito
    rowSpecs.push(['merchant', 'merchant']);

    // Fila 7: Jefe de acto
    rowSpecs.push(['boss']);

    const nodes = [];
    const byRow = [];
    rowSpecs.forEach((types, r) => {
      const rowNodes = [];
      types.forEach((type, c) => {
        const n = { id: `${act}-${r}-${c}`, row: r, col: c, cols: types.length, type, next: [] };
        if (type === 'duel') {
          n.foe = foePool[fi++ % foePool.length];
          if (r === 2 && Run.rnd(run) < 0.30) n.modifier = Run.pickOne(run, ['bounty', 'aggro', 'arcane']);
        } else if (type === 'elite') {
          n.foe = elitePool[ei++ % elitePool.length];
          if (A.eliteRelics && A.eliteRelics.length) n.relic = Run.pickOne(run, A.eliteRelics);
        } else if (type === 'event') {
          if (!actHasShadow && Run.rnd(run) < 0.14) {
            n.eventKind = 'shadow_dealer';
            actHasShadow = true;
          } else {
            n.eventKind = Run.pickOne(run, r === 1
              ? ['altar', 'wandering', 'lost_pack', 'rift', 'library']
              : ['bonfire', 'pact', 'lost_pack', 'library', 'altar']);
          }
        } else if (type === 'forge') {
          n.eventKind = 'forge';
        } else if (type === 'lands') {
          n.eventKind = 'lands';
        } else if (type === 'sanctuary') {
          n.eventKind = 'sanctuary';
        }
        nodes.push(n);
        rowNodes.push(n);
      });
      byRow.push(rowNodes);
    });

    // Conectar aristas DAG: primero 2 rutas completas de referencia (izq y der), luego cruces |colA - colB| <= 1
    const link = (a, b) => { if (a && b && !a.next.includes(b.id)) a.next.push(b.id); };
    for (let r = 0; r < byRow.length - 1; r++) {
      const cur = byRow[r], nxt = byRow[r + 1];
      if (nxt.length === 1) {
        for (const a of cur) link(a, nxt[0]);
        continue;
      }
      // Ruta de referencia izquierda y derecha
      link(cur[0], nxt[0]);
      link(cur[cur.length - 1], nxt[nxt.length - 1]);
      // Conectar cada nodo de cur con su columna proporcional y posible vecino <= 1
      for (let i = 0; i < cur.length; i++) {
        const mapped = Math.min(nxt.length - 1, Math.round((i / Math.max(1, cur.length - 1)) * (nxt.length - 1)));
        link(cur[i], nxt[mapped]);
        const delta = Run.rnd(run) < 0.5 ? -1 : 1;
        const side = mapped + delta;
        if (side >= 0 && side < nxt.length && Math.abs(side - mapped) <= 1 && Run.rnd(run) < 0.7) {
          link(cur[i], nxt[side]);
        }
      }
      // Garantizar que cada nodo de nxt tenga al menos 1 entrada
      for (let j = 0; j < nxt.length; j++) {
        const target = nxt[j];
        if (!cur.some(a => a.next.includes(target.id))) {
          const parentIdx = Math.min(cur.length - 1, Math.round((j / Math.max(1, nxt.length - 1)) * (cur.length - 1)));
          link(cur[parentIdx], target);
        }
      }
    }

    // Evitar mismo rival consecutivo en aristas directas
    for (const n of nodes) {
      if (!n.foe) continue;
      for (const nid of n.next) {
        const m = nodes.find(x => x.id === nid);
        if (m && m.foe && m.foe === n.foe) {
          const alt = foePool.find(id => id !== n.foe);
          if (alt) m.foe = alt;
        }
      }
    }

    const map = { act, mapVersion: 2, rows: rowSpecs.length, nodes };
    for (const n of nodes) Run.ensureRoutes(run, n, A);
    return map;
  }

  Run.validateMap = function (map) {
    if (!map || !Array.isArray(map.nodes) || map.rows !== 8) return { ok: false, reason: 'rows' };
    const byId = new Map(map.nodes.map(n => [n.id, n]));
    const starts = map.nodes.filter(n => n.row === 0);
    const bosses = map.nodes.filter(n => n.row === 7 && n.type === 'boss');
    if (!starts.length || bosses.length !== 1) return { ok: false, reason: 'endpoints' };

    // Garantías de filas obligatorias
    if (!map.nodes.filter(n => n.row === 3).every(n => n.type === 'shop')) return { ok: false, reason: 'shop_row' };
    if (!map.nodes.filter(n => n.row === 5).some(n => n.type === 'duel')) return { ok: false, reason: 'normal_row6' };
    if (!map.nodes.filter(n => n.row === 6).every(n => n.type === 'merchant')) return { ok: false, reason: 'merchant_row' };
    if (map.act === 0 && map.nodes.some(n => n.type === 'arena')) return { ok: false, reason: 'arena_act1' };

    // BFS desde fila 0: todos los nodos alcanzables y sin ciclos (row siempre crece en +1)
    const reachable = new Set();
    const q = [...starts];
    for (const s of starts) reachable.add(s.id);
    while (q.length) {
      const cur = q.shift();
      for (const nid of cur.next) {
        const nxt = byId.get(nid);
        if (!nxt || nxt.row !== cur.row + 1) return { ok: false, reason: 'bad_edge' };
        if (!reachable.has(nid)) { reachable.add(nid); q.push(nxt); }
      }
    }
    if (reachable.size !== map.nodes.length) return { ok: false, reason: 'unreachable' };

    // DFS inverso desde jefe: todos los nodos tienen camino al jefe
    const canReachBoss = new Set([bosses[0].id]);
    for (let r = 6; r >= 0; r--) {
      for (const n of map.nodes.filter(x => x.row === r)) {
        if (n.next.some(nid => canReachBoss.has(nid))) canReachBoss.add(n.id);
      }
    }
    if (canReachBoss.size !== map.nodes.length) return { ok: false, reason: 'dead_end' };
    return { ok: true };
  };

  Run.genMap = function (run, act) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const cand = buildCandidateMap(run, act);
      if (Run.validateMap(cand).ok) return cand;
    }
    return buildCandidateMap(run, act);
  };

  /* ── 5. SOBRES 2.0: APERTURA DATA-DRIVEN CON DEDUPLICACIÓN Y FALLBACKS ── */
  const origOpenPack = Run.openPack;
  Run.openPack = function (run, packId) {
    const pack = PACKS[packId];
    if (!pack) return [];
    const family = pack.family || (pack.mono ? 'mono' : (pack.personal || pack.type === 'character') ? 'character' : 'basicB');
    if (family === 'character') return origOpenPack.call(Run, run, packId);

    const usedNames = new Set();
    const deckEls = new Set(((STARTERS[run && run.starter] && STARTERS[run.starter].el) || 'SMNFV').split(''));
    if (run) for (const e of Object.keys(Run.deckColors(run))) deckEls.add(e);

    const pickFrom = (pool, allowDupBasic, weightFn) => {
      const avail = pool.filter(id => CARDS[id] && (allowDupBasic || !usedNames.has(baseName(id))));
      if (!avail.length) return null;
      const chosen = Run.weighted(run, avail, weightFn || (id => (run && Run.owned(run, id) >= Run.COPIES ? 0.15 : 1)));
      if (!allowDupBasic) usedNames.add(baseName(chosen));
      return chosen;
    };

    const pulls = [];
    if (family === 'lands') {
      // SOLO tierras dobles oficiales (0 básicas, 0 otros tipos de tierra)
      const duals = Object.values(CARDS).filter(d => d && d.dualPack20 && d.type === 'land');
      const dC = duals.filter(d => (d.r || 1) === 1).map(d => d.id);
      const dU = duals.filter(d => (d.r || 1) === 2).map(d => d.id);
      const dR = duals.filter(d => (d.r || 1) >= 3 && !d.mythic).map(d => d.id);
      const dM = duals.filter(d => !!d.mythic).map(d => d.id);
      const dAll = duals.map(d => d.id);

      // Afinidad suave hacia los colores del mazo del jugador
      const dualWeight = id => {
        const el = (CARDS[id] && CARDS[id].el) || '';
        const hits = [...el].filter(ch => deckEls.has(ch)).length;
        const ownedPen = (run && Run.owned(run, id) >= Run.COPIES) ? 0.2 : 1;
        return (hits === 2 ? 3.0 : hits === 1 ? 1.5 : 0.6) * ownedPen;
      };

      // 4 Comunes (tierras dobles giradas)
      for (let i = 0; i < 4; i++) {
        const x = pickFrom(dC, false, dualWeight) || pickFrom(dAll, false, dualWeight);
        if (x) pulls.push(x);
      }
      // 2 Poco comunes (tierras dobles giradas +1 vida)
      for (let i = 0; i < 2; i++) {
        const x = pickFrom(dU, false, dualWeight) || pickFrom(dC, false, dualWeight) || pickFrom(dAll, false, dualWeight);
        if (x) pulls.push(x);
      }
      // 1 Rara garantizada (checkland o painland)
      const r1 = pickFrom(dR, false, dualWeight) || pickFrom(dAll, false, dualWeight);
      if (r1) pulls.push(r1);
      // 1 Especial: 20% Mítica (shockland) / 80% Rara (checkland o painland)
      const roll = Run.rnd(run);
      const spec = (roll < 0.20 && pickFrom(dM, false, dualWeight))
        || pickFrom(dR, false, dualWeight)
        || pickFrom(dAll, false, dualWeight);
      if (spec) pulls.push(spec);
      return pulls.slice(0, 8);
    }

    if (family === 'mono') {
      const el = (pack.el || 'S')[0];
      const pool = Object.values(CARDS).filter(d => d && collectible(d) && !d.token && !d.backOf && !d.adventureOf && d.type !== 'land' && d.el === el);
      const cPool = pool.filter(d => (d.r || 1) === 1).map(d => d.id);
      const uPool = pool.filter(d => (d.r || 1) === 2).map(d => d.id);
      const rPool = pool.filter(d => (d.r || 1) >= 3 && !d.mythic).map(d => d.id);
      const mPool = pool.filter(d => d.mythic).map(d => d.id);
      const allIds = pool.map(d => d.id);
      for (let i = 0; i < 5; i++) pulls.push(pickFrom(cPool, false) || pickFrom(uPool, false) || pickFrom(allIds, false));
      for (let i = 0; i < 2; i++) pulls.push(pickFrom(uPool, false) || pickFrom(cPool, false) || pickFrom(allIds, false));
      const prem = (Run.rnd(run) < 0.125 && pickFrom(mPool, false)) || pickFrom(rPool, false) || pickFrom(uPool, false) || pickFrom(allIds, false);
      pulls.push(prem);
      return pulls.filter(Boolean).slice(0, 8);
    }

    if (family === 'staples') {
      const lists = packLists(pack);
      const allIds = lists.common.concat(lists.rare).filter(id => CARDS[id] && CARDS[id].type !== 'land');
      const cPool = allIds.filter(id => (CARDS[id].r || 1) === 1);
      const uPool = allIds.filter(id => (CARDS[id].r || 1) === 2);
      const rPool = allIds.filter(id => (CARDS[id].r || 1) >= 3 && !CARDS[id].mythic);
      const mPool = allIds.filter(id => CARDS[id].mythic);
      const affW = id => {
        const d = CARDS[id];
        const inCol = !d.el || d.el.split('').every(e => deckEls.has(e));
        return (inCol ? 3 : 1) * (run && Run.owned(run, id) >= Run.COPIES ? 0.15 : 1);
      };
      for (let i = 0; i < 4; i++) pulls.push(pickFrom(cPool, false, affW) || pickFrom(uPool, false, affW) || pickFrom(allIds, false, affW));
      for (let i = 0; i < 3; i++) pulls.push(pickFrom(uPool, false, affW) || pickFrom(cPool, false, affW) || pickFrom(allIds, false, affW));
      const prem = (Run.rnd(run) < 0.05 && pickFrom(mPool, false, affW)) || pickFrom(rPool, false, affW) || pickFrom(uPool, false, affW) || pickFrom(allIds, false, affW);
      pulls.push(prem);
      return pulls.filter(Boolean).slice(0, 8);
    }

    // family === 'random' (o 'basicB' fallback): 5 C + 2 U + 1 R/M con afinidad 60/30/10
    const lists = packLists(pack);
    const allIds = lists.common.concat(lists.rare).filter(id => CARDS[id] && !CARDS[id].basic);
    const pickAffinity = tierIds => {
      const roll = Run.rnd(run);
      const compat = tierIds.filter(id => CARDS[id].el && CARDS[id].el.split('').every(e => deckEls.has(e)));
      const colorless = tierIds.filter(id => !CARDS[id].el);
      if (roll < 0.60 && compat.length) return pickFrom(compat, false) || pickFrom(tierIds, false);
      if (roll >= 0.90 && colorless.length) return pickFrom(colorless, false) || pickFrom(tierIds, false);
      return pickFrom(tierIds, false);
    };
    const cPool = allIds.filter(id => (CARDS[id].r || 1) === 1);
    const uPool = allIds.filter(id => (CARDS[id].r || 1) === 2);
    const rPool = allIds.filter(id => (CARDS[id].r || 1) >= 3 && !CARDS[id].mythic);
    const mPool = allIds.filter(id => CARDS[id].mythic);
    for (let i = 0; i < 5; i++) pulls.push(pickAffinity(cPool) || pickAffinity(uPool) || pickFrom(allIds, false));
    for (let i = 0; i < 2; i++) pulls.push(pickAffinity(uPool) || pickAffinity(cPool) || pickFrom(allIds, false));
    const prem = (Run.rnd(run) < 0.125 && pickAffinity(mPool)) || pickAffinity(rPool) || pickAffinity(uPool) || pickFrom(allIds, false);
    pulls.push(prem);
    return pulls.filter(Boolean).slice(0, 8);
  };

  /* ── 6. TIENDA PRINCIPAL (FILA 4) Y MERCADER MENOR (FILA 7) ── */
  function pickPackByFamily(run, family, usedIds) {
    const used = new Set(usedIds || []);
    const deckEls = new Set(((STARTERS[run.starter] && STARTERS[run.starter].el) || '').split(''));
    for (const e of Object.keys(Run.deckColors(run))) deckEls.add(e);

    if (family === 'lands') return !used.has('pk_tierras') && PACKS.pk_tierras ? 'pk_tierras' : null;
    if (family === 'staples') return !used.has('pk_staples') && PACKS.pk_staples ? 'pk_staples' : null;
    if (family === 'random') return !used.has('pk_aleatorio') && PACKS.pk_aleatorio ? 'pk_aleatorio' : null;
    if (family === 'mono') {
      const monos = Object.values(PACKS).filter(p => p && p.mono && !used.has(p.id));
      if (!monos.length) return null;
      const aff = monos.filter(p => deckEls.has((p.el || '')[0]));
      return Run.pickOne(run, aff.length ? aff : monos).id;
    }
    // character o basicB -> sobres C ordenados por afinidad (60% compatibles, 30% parciales, 10% exploratorios)
    const chars = Object.values(PACKS).filter(p => p && (p.personal || p.type === 'character') && !used.has(p.id));
    if (!chars.length) return null;
    const w = p => {
      const els = (p.el || '').split('');
      const hits = els.filter(e => deckEls.has(e)).length;
      if (els.length && hits === els.length) return 60;
      if (hits > 0) return 30;
      return 10;
    };
    return Run.weighted(run, chars, w).id;
  }

  function pickShopPacks20(run, count) {
    const act = Math.max(0, Math.min(2, (run.map && run.map.act) || 0));
    const weights = ((CFG().shopPackWeights || [])[act]) || { character: 40, basicB: 15, lands: 20, mono: 15, staples: 5, random: 5 };
    const packs = [];
    const usedFamilies = new Set();

    // Slot 1 garantizado: sobre temático afín (personaje propio)
    const mine = Run.personalPack(run);
    if (mine && PACKS[mine]) { packs.push(mine); usedFamilies.add('character'); }

    // Slot 2 garantizado: Tierras si el mazo es multicolor o tiene pocas no-básicas, si no Monocolor
    const nonBasicCount = Run.deckIds(run).filter(id => CARDS[id] && CARDS[id].type === 'land' && !CARDS[id].basic).length;
    const needFixing = Object.keys(Run.deckColors(run)).length >= 2 && nonBasicCount < 2;
    const slot2Fam = needFixing ? 'lands' : 'mono';
    const s2 = pickPackByFamily(run, slot2Fam, packs);
    if (s2) { packs.push(s2); usedFamilies.add(slot2Fam); }

    // Slots flexibles restantes según pesos del acto sin repetir familia
    const entries = Object.entries(weights);
    while (packs.length < count) {
      const avail = entries.filter(([f]) => !usedFamilies.has(f));
      const pool = avail.length ? avail : entries;
      const fam = Run.weighted(run, pool, x => x[1])[0];
      const pid = pickPackByFamily(run, fam, packs);
      if (!pid) break;
      packs.push(pid);
      usedFamilies.add(fam);
    }
    return packs;
  }

  const origGenShop = Run.genShop;
  Run.genShop = function (run, focus, options) {
    const sh = origGenShop.call(Run, run, focus, options);
    const cfg = CFG();
    // Fijar precios exactos sin ruido aleatorio (±1 antiguo)
    for (const it of sh.cards || []) {
      if (CARDS[it.id]) it.price = Run.cardPrice(it.id);
    }
    if (!options || !options.randomSingles) {
      const packIds = pickShopPacks20(run, 4);
      sh.packs = packIds.map(id => ({ id, price: PACKS[id].price, sold: false }));
    }
    for (const it of sh.relics || []) {
      if (RELICS[it.id]) it.price = RELICS[it.id].price || cfg.relics.normal;
    }
    sh.economyVersion = cfg.version || 3;
    sh.serviceUsed = false;
    return sh;
  };

  /* Mercader menor (Fila 7): 1 sobre flexible + 2 singles U (30 oro) + descanso gratuito no acumulable. */
  Run.genMerchant = function (run) {
    const cfg = CFG();
    const act = Math.max(0, Math.min(2, (run.map && run.map.act) || 0));
    const weights = ((cfg.shopPackWeights || [])[act]) || { character: 35, lands: 15, mono: 15, staples: 15, random: 20 };
    const fam = Run.weighted(run, Object.entries(weights), x => x[1])[0];
    const packId = pickPackByFamily(run, fam, []) || Run.personalPack(run);
    const uPool = Run.pool(run).filter(x => (x.d.r || 1) === 2);
    const cards = [];
    for (let k = 0; k < 2; k++) {
      const cand = uPool.filter(x => !cards.includes(x.d.id));
      if (!cand.length) break;
      cards.push(Run.weighted(run, cand, x => x.w).d.id);
    }
    return {
      minor: true,
      focus: null,
      cards: cards.map(id => ({ id, price: cfg.cards[2] || 30, sold: false, tag: 'afín' })),
      packs: packId && PACKS[packId] ? [{ id: packId, price: PACKS[packId].price, sold: false }] : [],
      relics: [],
      freeRestUsed: false,
      serviceUsed: false,
      rerolls: 0,
      maxRerolls: 1,
      economyVersion: cfg.version || 3
    };
  };

  /* Reroll: máx. 2 por visita (15 → 25), cambia solo singles sin reponer productos vendidos ni activar bonus. */
  Run.rerollPrice = function (run) {
    const cfg = CFG();
    const list = cfg.rerolls || [15, 25];
    const n = (run.shop && run.shop.rerolls) || 0;
    return list[Math.min(n, list.length - 1)];
  };

  Run.canReroll = function (run) {
    const sh = run.shop;
    if (!sh || run.state !== 'shop') return false;
    const maxR = sh.maxRerolls != null ? sh.maxRerolls : (CFG().maxRerollsPerVisit || 2);
    return (sh.rerolls || 0) < maxR && run.gold >= Run.rerollPrice(run);
  };

  Run.reroll = function (run) {
    if (!Run.canReroll(run)) return false;
    const sh = run.shop, price = Run.rerollPrice(run);
    const tx = Run.commitLedger(run, `reroll:${run.node || 'map'}:${sh.rerolls || 0}:${Date.now()}`, -price, { kind: 'reroll' });
    if (!tx.ok) return false;
    const count = sh.minor ? 2 : 5;
    const exclude = sh.cards.map(it => it.id);
    const eligible = Object.values(CARDS).filter(d => collectible(d) && !d.exclusive && d.type !== 'land' && Run.owned(run, d.id) < Run.COPIES && (!sh.minor || (d.r || 1) === 2));
    const fresh = eligible.filter(d => !exclude.includes(d.id));
    const pool = fresh.length >= count ? fresh : eligible;
    const rw = Run.rarityWeights(run, 0);
    const nextIds = [];
    while (nextIds.length < count) {
      const cand = pool.filter(d => !nextIds.includes(d.id));
      if (!cand.length) break;
      nextIds.push(Run.weighted(run, cand, d => rw[Math.max(0, (d.r || 1) - 1)]).id);
    }
    sh.cards = nextIds.map(id => ({ id, price: Run.cardPrice(id), sold: false, tag: '' }));
    // Refrescar sobres no vendidos y no regalo
    if (Array.isArray(sh.packs) && sh.packs.length) {
      const oldPackIds = sh.packs.map(p => p.id);
      const keepIdx = [];
      const refreshIdx = [];
      sh.packs.forEach((p, idx) => {
        if (p.sold || p.gift) keepIdx.push(idx);
        else refreshIdx.push(idx);
      });
      if (refreshIdx.length) {
        const usedIds = keepIdx.map(idx => sh.packs[idx].id);
        const freshPacks = sh.minor
          ? refreshIdx.map(() => {
              const fam = Run.pickOne(run, ['character', 'mono', 'lands', 'staples', 'random']);
              const pid = pickPackByFamily(run, fam, usedIds.concat(oldPackIds)) || pickPackByFamily(run, fam, usedIds);
              if (pid) usedIds.push(pid);
              return pid;
            }).filter(Boolean)
          : (() => {
              const picked = pickShopPacks20(run, refreshIdx.length + oldPackIds.length)
                .filter(id => !usedIds.includes(id));
              const diff = picked.filter(id => !oldPackIds.includes(id));
              const out = diff.concat(picked.filter(id => !diff.includes(id))).slice(0, refreshIdx.length);
              while (out.length < refreshIdx.length) {
                const fam = Run.pickOne(run, ['character', 'mono', 'lands', 'staples', 'random']);
                const pid = pickPackByFamily(run, fam, usedIds.concat(out)) || pickPackByFamily(run, fam, out);
                if (!pid) break;
                out.push(pid);
              }
              return out;
            })();
        refreshIdx.forEach((slotIdx, k) => {
          const pid = freshPacks[k];
          if (pid && PACKS[pid]) {
            const prev = sh.packs[slotIdx];
            sh.packs[slotIdx] = {
              id: pid,
              price: prev && prev.markup ? Math.round(PACKS[pid].price * 1.15) : PACKS[pid].price,
              sold: false,
              markup: !!(prev && prev.markup)
            };
          }
        });
      }
    }
    // Refrescar reliquias no vendidas y no bloqueadas (conserva las bloqueadas con candado)
    if (Array.isArray(sh.relics) && sh.relics.length) {
      const cfg = CFG();
      const oldRelicIds = sh.relics.map(r => r.id);
      const kept = sh.relics.filter(r => r.sold || r.locked);
      const need = sh.relics.length - kept.length;
      if (need > 0) {
        const keptIds = new Set(kept.map(r => r.id));
        const pool = Run.relicChoices(run, need + oldRelicIds.length + 4).filter(id => !keptIds.has(id));
        const fresh = pool.filter(id => !oldRelicIds.includes(id)).concat(pool.filter(id => oldRelicIds.includes(id)));
        let fk = 0;
        sh.relics = sh.relics.map(r => {
          if (r.sold || r.locked) return r;
          const nid = fresh[fk++];
          if (!nid || !RELICS[nid]) return r;
          return { id: nid, price: RELICS[nid].price || (cfg.relics && cfg.relics.normal) || 55, sold: false, locked: false };
        });
      }
    }
    sh.randomSingles = true;
    sh.rerolls = (sh.rerolls || 0) + 1;
    return true;
  };

  /* Servicios de tienda / santuario: eliminar carta (30 oro) o transformar carta (40 oro) con protección de mazo legal. */
  Run.removableCards = function (run) {
    // Nunca permitir romper la capacidad de armar un mazo legal (las básicas son ilimitadas, pero no dejar 0 cartas no-tierra)
    if (run.col.length <= 1) return [];
    return run.col.filter(e => CARDS[e.id] && CARDS[e.id].type !== 'land');
  };

  Run.removeCardFromRun = function (run, colKey, goldCost, txId) {
    const idx = run.col.findIndex(e => e.k === colKey);
    if (idx < 0 || run.col.length <= 1) return { ok: false, reason: 'No puedes retirar esa carta.' };
    if (goldCost > 0) {
      const tx = Run.commitLedger(run, txId || `rm:${colKey}:${Date.now()}`, -goldCost, { kind: 'remove', colKey });
      if (!tx.ok) return { ok: false, reason: 'Oro insuficiente.' };
    }
    const [removed] = run.col.splice(idx, 1);
    const di = run.deck.indexOf(colKey);
    if (di >= 0) {
      run.deck.splice(di, 1);
      // Rellenar automáticamente con una tierra básica si el mazo quedó bajo deckSize
      Run.autoFill(run);
    }
    return { ok: true, removedId: removed.id };
  };

  Run.transformCardInRun = function (run, colKey, goldCost, txId) {
    const entry = run.col.find(e => e.k === colKey);
    if (!entry || !CARDS[entry.id]) return { ok: false, reason: 'Carta no encontrada.' };
    const oldCard = CARDS[entry.id];
    const pool = Run.pool(run).filter(x => x.d.id !== oldCard.id && x.d.type === oldCard.type && Math.abs((x.d.r || 1) - (oldCard.r || 1)) <= 1);
    const fallback = Run.pool(run).filter(x => x.d.id !== oldCard.id && x.d.type !== 'land');
    const cand = pool.length ? pool : fallback;
    if (!cand.length) return { ok: false, reason: 'No hay reemplazo disponible.' };
    if (goldCost > 0) {
      const tx = Run.commitLedger(run, txId || `tr:${colKey}:${Date.now()}`, -goldCost, { kind: 'transform', colKey });
      if (!tx.ok) return { ok: false, reason: 'Oro insuficiente.' };
    }
    const picked = Run.weighted(run, cand, x => x.w).d;
    entry.id = picked.id;
    return { ok: true, fromId: oldCard.id, toId: picked.id };
  };

  /* ── 7. LOS 9 EVENTOS ATÓMICOS DE EXPEDICIONES 2.0 ── */
  Run.genEvent = function (run, n) {
    const kind = n.eventKind || (n.type === 'forge' ? 'forge' : n.type === 'lands' ? 'lands' : n.type === 'sanctuary' ? 'sanctuary' : 'library');
    const deckEls = new Set(((STARTERS[run.starter] && STARTERS[run.starter].el) || '').split(''));
    for (const e of Object.keys(Run.deckColors(run))) deckEls.add(e);

    if (kind === 'forge' || kind === 'lands') {
      const nonBasics = Object.values(CARDS).filter(d => d && d.type === 'land' && !d.basic && !d.token && !d.backOf && Run.owned(run, d.id) < Run.COPIES);
      const aff = nonBasics.filter(d => !d.el || d.el.split('').some(e => deckEls.has(e)));
      const landOffer = (aff.length ? aff : nonBasics).slice(0, 3).map(d => d.id);
      return {
        nodeId: n.id, kind: 'forge', title: 'Forja de maná',
        desc: 'Estabiliza tu base de maná sin alterar el tamaño legal del mazo.',
        landOffer, upgradeCost: (CFG().services && CFG().services.upgradeLand) || 25, resolved: false
      };
    }
    if (kind === 'altar') {
      const pool = Run.pool(run).filter(x => (x.d.r || 1) <= 2 && x.d.type !== 'land');
      const cards = [];
      for (let i = 0; i < 3; i++) {
        const c = pool.filter(x => !cards.includes(x.d.id));
        if (!c.length) break;
        cards.push(Run.weighted(run, c, x => x.w).d.id);
      }
      return {
        nodeId: n.id, kind: 'altar', title: 'Altar del sacrificio',
        desc: 'Retira una carta no-tierra de tu colección para elegir 1 de estas 3 cartas C/U, o rechaza.',
        cards, resolved: false
      };
    }
    if (kind === 'bonfire') {
      return {
        nodeId: n.id, kind: 'bonfire', title: 'Hoguera arcana',
        desc: 'Recibe un beneficio temporal para tu próximo combate o recupera un aliento.',
        resolved: false
      };
    }
    if (kind === 'wandering') {
      const pool = Run.pool(run).filter(x => (x.d.r || 1) === 2 && x.d.type !== 'land');
      const cards = [];
      for (let i = 0; i < 3; i++) {
        const c = pool.filter(x => !cards.includes(x.d.id));
        if (!c.length) break;
        cards.push(Run.weighted(run, c, x => x.w).d.id);
      }
      return {
        nodeId: n.id, kind: 'wandering', title: 'Mercader errante',
        desc: 'Paga 30 oro por una carta infrecuente a elección, o conserva tu oro.',
        cost: (CFG().services && CFG().services.wanderingMerchant) || 30,
        cards, resolved: false
      };
    }
    if (kind === 'pact') {
      const rel = Run.relicChoices(run, 1)[0] || null;
      return {
        nodeId: n.id, kind: 'pact', title: 'Pacto de poder',
        desc: 'Acepta una reliquia poderosa a cambio de una maldición explícita en tu próximo duelo (−3 vidas iniciales), o rechaza.',
        relic: rel, curse: { id: 'blood_pact', label: 'Empiezas el próximo duelo con −3 vidas', lifeDelta: -3 },
        resolved: false
      };
    }
    if (kind === 'lost_pack') {
      const packs = [];
      for (let i = 0; i < 3; i++) {
        const pid = pickPackByFamily(run, 'character', packs);
        if (pid) packs.push(pid);
      }
      return {
        nodeId: n.id, kind: 'lost_pack', title: 'Expansión perdida',
        desc: 'Elige 1 sobre de personaje entre 3 opciones afines, o toma 25 oro (no ambos).',
        packs, goldAlt: 25, resolved: false
      };
    }
    if (kind === 'rift') {
      return {
        nodeId: n.id, kind: 'rift', title: 'Falla en el portal',
        desc: 'Arriesga 20 oro (50% ganar 60 oro / 50% perder 20 oro) o toma la opción segura de 15 oro.',
        riskCost: 20, riskWin: 60, safeGold: 15, resolved: false
      };
    }
    if (kind === 'sanctuary') {
      return {
        nodeId: n.id, kind: 'sanctuary', title: 'Santuario',
        desc: 'Depura tu colección: elimina 1 carta no-tierra gratis o transforma 1 carta en otra de función similar.',
        resolved: false
      };
    }
    // Default: Biblioteca (prioriza removal/draw/ramp)
    const missingPool = Run.pool(run).filter(x => MR.stapleTags && MR.stapleTags(x.d).length > 0);
    const srcPool = missingPool.length >= 3 ? missingPool : Run.pool(run);
    const cards = [];
    for (let i = 0; i < 3; i++) {
      const c = srcPool.filter(x => !cards.includes(x.d.id));
      if (!c.length) break;
      cards.push(Run.weighted(run, c, x => x.w).d.id);
    }
    return {
      nodeId: n.id, kind: 'library', title: 'Biblioteca',
      desc: 'Elige 1 de 3 cartas funcionales compatibles para tu colección, o continúa sin llevar ninguna.',
      cards, resolved: false
    };
  };

  Run.resolveEvent = function (run, action, arg1, arg2) {
    const ev = run.event;
    if (!ev || ev.resolved) return { ok: false, msg: 'Evento ya resuelto.' };
    const txPrefix = `ev:${run.expeditionId || run.seed}:${ev.nodeId}`;

    if (action === 'skip') {
      ev.resolved = true;
      run.resolvedEvents[ev.nodeId] = { kind: ev.kind, action: 'skip' };
      Run.leave(run);
      return { ok: true, msg: 'Continúas tu camino.' };
    }

    if (ev.kind === 'forge') {
      if (action === 'rebalance') {
        Run.autoFill(run);
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'forge', action: 'rebalance' };
        Run.leave(run);
        return { ok: true, msg: 'Base de tierras básicas ajustada gratis.' };
      }
      if (action === 'upgradeLand' && ev.landOffer.includes(arg1)) {
        const tx = Run.commitLedger(run, txPrefix + ':land', -ev.upgradeCost, { land: arg1 });
        if (!tx.ok) return { ok: false, msg: 'No tienes oro suficiente.' };
        Run.gainCard(run, arg1);
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'forge', action: 'upgradeLand', card: arg1 };
        Run.leave(run);
        return { ok: true, msg: `${CARDS[arg1].name} añadida a tu colección.` };
      }
    }

    if (ev.kind === 'altar' && action === 'sacrifice') {
      const colKey = +arg1, pickId = arg2;
      if (!ev.cards.includes(pickId)) return { ok: false, msg: 'Carta inválida.' };
      const rm = Run.removeCardFromRun(run, colKey, 0);
      if (!rm.ok) return { ok: false, msg: rm.reason };
      Run.gainCard(run, pickId);
      ev.resolved = true;
      run.resolvedEvents[ev.nodeId] = { kind: 'altar', removed: rm.removedId, gained: pickId };
      Run.leave(run);
      return { ok: true, msg: `Sacrificaste ${CARDS[rm.removedId].name} y obtuviste ${CARDS[pickId].name}.` };
    }

    if (ev.kind === 'bonfire') {
      if (action === 'heal') {
        run.hearts = Math.min(run.heartsMax, run.hearts + 1);
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'bonfire', action: 'heal' };
        Run.leave(run);
        return { ok: true, msg: 'Recuperas 1 aliento.' };
      }
      if (action === 'buff') {
        run.eventBuff = { id: 'bonfire_life', label: '+4 vidas iniciales en el próximo combate', lifeDelta: 4 };
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'bonfire', action: 'buff' };
        Run.leave(run);
        return { ok: true, msg: 'Bendición activa: +4 vidas iniciales en tu próximo combate.' };
      }
    }

    if (ev.kind === 'wandering' && action === 'buy' && ev.cards.includes(arg1)) {
      const tx = Run.commitLedger(run, txPrefix + ':buy', -ev.cost, { card: arg1 });
      if (!tx.ok) return { ok: false, msg: 'No tienes 30 oro.' };
      Run.gainCard(run, arg1);
      ev.resolved = true;
      run.resolvedEvents[ev.nodeId] = { kind: 'wandering', card: arg1 };
      Run.leave(run);
      return { ok: true, msg: `Compraste ${CARDS[arg1].name}.` };
    }

    if (ev.kind === 'pact' && action === 'accept' && ev.relic && RELICS[ev.relic]) {
      Run.gainRelic(run, ev.relic);
      run.curses = run.curses || [];
      run.curses.push(ev.curse);
      ev.resolved = true;
      run.resolvedEvents[ev.nodeId] = { kind: 'pact', relic: ev.relic };
      Run.leave(run);
      return { ok: true, msg: `Obtuviste ${RELICS[ev.relic].name} bajo maldición.` };
    }

    if (ev.kind === 'lost_pack') {
      if (action === 'pack' && ev.packs.includes(arg1)) {
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'lost_pack', pack: arg1 };
        Run.leave(run);
        Run.grantPack(run, arg1);
        return { ok: true, msg: `Recibiste sobre ${PACKS[arg1].name}.` };
      }
      if (action === 'gold') {
        Run.commitLedger(run, txPrefix + ':gold', ev.goldAlt, { kind: 'lost_pack' });
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'lost_pack', gold: ev.goldAlt };
        Run.leave(run);
        return { ok: true, msg: `+${ev.goldAlt} oro.` };
      }
    }

    if (ev.kind === 'rift') {
      if (action === 'safe') {
        Run.commitLedger(run, txPrefix + ':safe', ev.safeGold, { kind: 'rift' });
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'rift', action: 'safe', gold: ev.safeGold };
        Run.leave(run);
        return { ok: true, msg: `Opción segura: +${ev.safeGold} oro.` };
      }
      if (action === 'risk') {
        if (run.gold < ev.riskCost) return { ok: false, msg: 'Necesitas al menos 20 oro para arriesgar.' };
        const win = Run.rnd(run) < 0.5;
        const delta = win ? ev.riskWin : -ev.riskCost;
        Run.commitLedger(run, txPrefix + ':risk', delta, { kind: 'rift', win });
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'rift', action: 'risk', win, delta };
        Run.leave(run);
        return { ok: true, msg: win ? `¡Portal favorable! +${ev.riskWin} oro.` : `El portal absorbe ${ev.riskCost} oro.` };
      }
    }

    if (ev.kind === 'library' && action === 'take' && ev.cards.includes(arg1)) {
      Run.gainCard(run, arg1);
      ev.resolved = true;
      run.resolvedEvents[ev.nodeId] = { kind: 'library', card: arg1 };
      Run.leave(run);
      return { ok: true, msg: `${CARDS[arg1].name} añadida a tu colección.` };
    }

    if (ev.kind === 'sanctuary') {
      if (action === 'remove') {
        const rm = Run.removeCardFromRun(run, +arg1, 0);
        if (!rm.ok) return { ok: false, msg: rm.reason };
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'sanctuary', action: 'remove', card: rm.removedId };
        Run.leave(run);
        return { ok: true, msg: `${CARDS[rm.removedId].name} retirada de tu expedición.` };
      }
      if (action === 'transform') {
        const tr = Run.transformCardInRun(run, +arg1, 0);
        if (!tr.ok) return { ok: false, msg: tr.reason };
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'sanctuary', action: 'transform', from: tr.fromId, to: tr.toId };
        Run.leave(run);
        return { ok: true, msg: `${CARDS[tr.fromId].name} se transformó en ${CARDS[tr.toId].name}.` };
      }
    }

    return { ok: false, msg: 'Acción no válida.' };
  };

  /* ── 8. INTEGRAR NUEVOS TIPOS DE NODO EN enter / leave / duelConfig / duelEnded ── */
  const origEnter = Run.enter;
  Run.enter = function (run, id) {
    if (!Run.available(run).includes(id)) return false;
    const n = Run.node(run, id);
    if (!n) return false;
    if (n.type === 'merchant') {
      run.node = id;
      run.state = 'shop';
      run.shop = Run.genMerchant(run);
      return true;
    }
    if (['event', 'forge', 'lands', 'sanctuary'].includes(n.type)) {
      run.node = id;
      run.event = Run.genEvent(run, n);
      run.state = 'event';
      return true;
    }
    return origEnter.call(Run, run, id);
  };

  const origLeave = Run.leave;
  Run.leave = function (run) {
    run.event = null;
    return origLeave.call(Run, run);
  };

  const origDuelConfig = Run.duelConfig;
  Run.duelConfig = function (run, n) {
    const cfg = origDuelConfig.call(Run, run, n);
    // Aplicar bendición de Hoguera arcana o maldición de Pacto de poder para este duelo
    if (run.eventBuff && run.eventBuff.lifeDelta) {
      cfg.players[0].life = Math.max(1, cfg.players[0].life + run.eventBuff.lifeDelta);
    }
    if (run.curses && run.curses.length) {
      for (const c of run.curses) if (c.lifeDelta) cfg.players[0].life = Math.max(1, cfg.players[0].life + c.lifeDelta);
    }
    return cfg;
  };

  const origDuelEnded = Run.duelEnded;
  Run.duelEnded = function (run, won, turns, tally, life, duelRecords) {
    // Consumir bendición / maldición de un solo combate
    run.eventBuff = null;
    run.curses = [];
    const n = Run.node(run, run.node);
    const beforeGold = run.gold || 0;
    const txId = `${run.expeditionId || run.seed}:${(n && n.id) || 'duel'}:${won ? 'win' : 'loss'}:${run.stats.wins}:${run.stats.losses}`;
    const res = origDuelEnded.call(Run, run, won, turns, tally, life, duelRecords);
    // Registrar en ledger idempotente (revertir si ya existía el mismo txId)
    const delta = (run.gold || 0) - beforeGold;
    run.gold = beforeGold;
    Run.commitLedger(run, txId, delta, { node: n && n.id, won });
    return res;
  };

  /* Descanso gratuito del Mercader menor (Fila 7, no acumulable por visita) */
  Run.merchantFreeRest = function (run) {
    const sh = run.shop;
    if (!sh || !sh.minor || sh.freeRestUsed) return false;
    sh.freeRestUsed = true;
    run.hearts = Math.min(run.heartsMax, run.hearts + 1);
    return true;
  };

  /* ═══════════════════════════════════════════════════════════════════════════
   * EXPEDICIONES 2.1 — Fix Mercader de Challas, Sujeto de las Sombras,
   * Rivales Ocultos (Scout con oro) y 17 Reliquias Nuevas (incl. Rey de los Juegos)
   * ═══════════════════════════════════════════════════════════════════════════ */

  /* ── A. HELPERS DE RELIQUIAS Y COPIAS SIN LÍMITE (Rompe los límites) ── */
  Run.hasRelic = function (run, id) {
    return !!(run && Array.isArray(run.relics) && run.relics.includes(id));
  };
  Run.hasRunRelic = function (run, key) {
    return !!(run && Array.isArray(run.relics) && run.relics.some(r => RELICS[r] && RELICS[r].run && RELICS[r].run[key]));
  };
  Run.maxCopies = function (run) {
    return Run.hasRunRelic(run, 'unlimitedCopies') ? 99 : Run.COPIES;
  };

  // Sobrescribir toggle y gainCard para respetar "Rompe los límites"
  const origToggle = Run.toggle;
  Run.toggle = function (run, key) {
    if (!Run.hasRunRelic(run, 'unlimitedCopies')) return origToggle.call(Run, run, key);
    const i = run.deck.indexOf(key);
    if (i >= 0) { run.deck.splice(i, 1); return ''; }
    const e = run.col.find(x => x.k === key);
    if (!e) return 'Carta no encontrada.';
    if (Run.deckCount(run) >= run.deckSize) return `Tu mazo ya tiene ${run.deckSize} cartas.`;
    run.deck.push(key);
    return '';
  };

  const origGainCard = Run.gainCard;
  Run.gainCard = function (run, id) {
    if (!Run.hasRunRelic(run, 'unlimitedCopies')) return origGainCard.call(Run, run, id);
    const e = Run.addCard(run, id);
    if (Run.deckCount(run) < run.deckSize) run.deck.push(e.k);
    return e;
  };

  /* ── B. FIX MERCADER DE RUTA (AVANCE DE MAPA + COMPRA DE CHALLAS + SOBRES CAROS) ── */
  Run.closeShop = function (run) {
    const n = run.node && Run.node(run, run.node);
    if (n && (n.type === 'shop' || n.type === 'merchant')) return Run.leave(run);
    run.state = 'map';
  };

  Run.genMerchant = function (run) {
    const cfg = CFG();
    const act = Math.max(0, Math.min(2, (run.map && run.map.act) || 0));
    const weights = ((cfg.shopPackWeights || [])[act]) || { character: 35, lands: 15, mono: 15, staples: 15, random: 20 };
    const packIds = [];
    for (let k = 0; k < 2; k++) {
      const fam = Run.weighted(run, Object.entries(weights), x => x[1])[0];
      const pid = pickPackByFamily(run, fam, packIds) || Run.personalPack(run);
      if (pid && PACKS[pid] && !packIds.includes(pid)) packIds.push(pid);
    }
    const uPool = Run.pool(run).filter(x => (x.d.r || 1) === 2);
    const cards = [];
    for (let k = 0; k < 2; k++) {
      const cand = uPool.filter(x => !cards.includes(x.d.id));
      if (!cand.length) break;
      cards.push(Run.weighted(run, cand, x => x.w).d.id);
    }
    const markup = 15; // Sobres más caros que en la tienda normal
    return {
      minor: true,
      focus: null,
      buyBudget: 15,      // Oro máximo fijo que el mercader tiene para comprarte challas
      buyBudgetMax: 15,
      boughtCount: 0,
      cards: cards.map(id => ({ id, price: (cfg.cards && cfg.cards[2]) || 30, sold: false, tag: 'afín' })),
      packs: packIds.map(id => ({ id, price: (PACKS[id].price || 55) + markup, sold: false, markup: true })),
      relics: [],
      freeRestUsed: false,
      serviceUsed: false,
      rerolls: 0,
      maxRerolls: 1,
      economyVersion: cfg.version || 3
    };
  };

  /* Solo se pueden vender cartas de tu colección que NO están en tu mazo activo (nunca rompe el mazo legal). */
  Run.sellableChallas = function (run) {
    if (!run || !Array.isArray(run.col)) return [];
    const inDeckKeys = new Set(run.deck || []);
    return run.col.filter(e => !inDeckKeys.has(e.k) && CARDS[e.id] && !CARDS[e.id].basic);
  };

  Run.sellChalla = function (run, colKey) {
    const sh = run && run.shop;
    if (!sh || !sh.minor) return { ok: false, reason: 'Solo el mercader ambulante compra challas.' };
    if ((sh.buyBudget || 0) <= 0) return { ok: false, reason: 'El mercader ya no tiene más oro para comprar cartas.' };
    if ((run.deck || []).includes(colKey)) return { ok: false, reason: 'No puedes vender una carta que está en tu mazo activo.' };
    const idx = run.col.findIndex(e => e.k === colKey);
    if (idx < 0) return { ok: false, reason: 'Carta no encontrada en tu colección.' };
    const [removed] = run.col.splice(idx, 1);
    sh.buyBudget -= 1;
    sh.boughtCount = (sh.boughtCount || 0) + 1;
    Run.commitLedger(run, `challa:${run.node || 'm'}:${colKey}:${Date.now()}`, 1, { kind: 'challa', card: removed.id });
    return { ok: true, cardId: removed.id, budgetLeft: sh.buyBudget };
  };

  /* ── C. EVENTO RARO: EL SUJETO DE LAS SOMBRAS (ESTILO INSCRYPTION) ── */
  Run.mythicColEntries = function (run) {
    if (!run || !Array.isArray(run.col)) return [];
    return run.col.filter(e => CARDS[e.id] && CARDS[e.id].mythic);
  };

  const origGenEvent = Run.genEvent;
  Run.genEvent = function (run, n) {
    if (n && n.eventKind === 'shadow_dealer') {
      return {
        nodeId: n.id,
        kind: 'shadow_dealer',
        title: 'El Sujeto de las Sombras',
        desc: 'En la penumbra tras una mesa de piedra solo brillan dos ojos y se extienden unas manos pálidas. «Muéstrame tus míticas... y hagamos un trato.»',
        accepted: false,
        outcome: null,
        resolved: false
      };
    }
    return origGenEvent.call(Run, run, n);
  };

  const origResolveEvent = Run.resolveEvent;
  Run.resolveEvent = function (run, action, arg1, arg2) {
    const ev = run && run.event;
    if (ev && ev.kind === 'shadow_dealer') {
      if (action === 'skip' || action === 'finish') {
        ev.resolved = true;
        run.resolvedEvents[ev.nodeId] = { kind: 'shadow_dealer', outcome: ev.outcome || 'declined' };
        Run.leave(run);
        return { ok: true, msg: ev.outcome ? 'Dejas atrás la mesa de piedra.' : 'Rechazas el trato y sigues tu camino.' };
      }
      if (action === 'accept' && !ev.accepted && !ev.resolved) {
        ev.accepted = true;
        return { ok: true, msg: 'El sujeto extiende sus manos sobre la mesa de piedra...' };
      }
      if (action === 'bet' && ev.accepted && !ev.resolved) {
        const colKey = +arg1;
        const entry = run.col.find(e => e.k === colKey && CARDS[e.id] && CARDS[e.id].mythic);
        if (!entry) return { ok: false, msg: 'Elige una carta mítica válida.' };
        const cardId = entry.id;
        const win = Run.rnd(run) < 0.5;
        ev.resolved = true;
        if (win) {
          Run.addCard(run, cardId);
          ev.outcome = {
            won: true,
            cardId,
            quote: '«Buen trato.»',
            detail: `Duplicó ${CARDS[cardId].name} y la añadió a tu colección.`
          };
          return { ok: true, msg: `«Buen trato.» Duplicaste ${CARDS[cardId].name}.` };
        } else {
          Run.removeCardFromRun(run, colKey, 0);
          Run.commitLedger(run, `shadow:${run.expeditionId || run.seed}:${ev.nodeId}:loss`, 2, { kind: 'shadow_break', card: cardId });
          ev.outcome = {
            won: false,
            cardId,
            gold: 2,
            quote: '«¡JAJAJAJAJA! ¡Qué delicia escucharla romperse! Toma tus dos monedas de oro...»',
            detail: `${CARDS[cardId].name} fue destruida por esta expedición. Recibes +2 monedas de oro.`
          };
          return { ok: true, msg: `¡Rompió ${CARDS[cardId].name}! Recibes +2 🪙.` };
        }
      }
      return { ok: false, msg: 'Acción no válida.' };
    }
    return origResolveEvent.call(Run, run, action, arg1, arg2);
  };

  /* ── D. RIVALES OCULTOS + PAGAR ORO PARA REVELAR (Y RELIQUIA ORBE DEL ORÁCULO) ── */
  Run.isScouted = function (run, nodeId) {
    if (!run) return false;
    if (Run.hasRunRelic(run, 'freeScout')) return true;
    return !!(run.scouted && run.scouted[nodeId]);
  };
  Run.scoutCost = function (run, n) {
    if (!n) return 8;
    return n.type === 'boss' || !(n.routes && n.routes.length > 1) ? 5 : 8;
  };
  Run.scoutNode = function (run, nodeId) {
    const n = Run.node(run, nodeId);
    if (!n) return { ok: false, reason: 'Nodo inválido.' };
    if (Run.isScouted(run, nodeId)) return { ok: true, free: true };
    const cost = Run.scoutCost(run, n);
    const tx = Run.commitLedger(run, `scout:${run.expeditionId || run.seed}:${nodeId}`, -cost, { kind: 'scout', nodeId });
    if (!tx.ok) return { ok: false, reason: `Necesitas ${cost} monedas para revelar a los rivales.` };
    run.scouted = run.scouted || {};
    run.scouted[nodeId] = true;
    return { ok: true, cost };
  };

  /* ── E. 17 RELIQUIAS NUEVAS: TIENDA, REROLLS, COMPRAS, SOBRES, DUAL Y SALÓN DE LA FAMA ── */
  const isCatCard = d => {
    if (!d || d.type === 'land') return false;
    const subs = [d.sub || ''].concat(d.types || []).join(' ').toLowerCase();
    const tx = ((d.tx || '') + ' ' + (d.oracle || '') + ' ' + (d.name || '')).toLowerCase();
    return /(gato|gatos|cat|cats|felino)/.test(subs) || /(cat|cats|gato|gatos)/.test(tx);
  };
  const isEquipCard = d => {
    if (!d || d.type === 'land') return false;
    const subs = [d.sub || ''].concat(d.types || []).join(' ').toLowerCase();
    const tx = ((d.tx || '') + ' ' + (d.oracle || '')).toLowerCase();
    return /(equipo|equipment)/.test(subs) || /equip|equipar/.test(tx);
  };

  function applyShopRelics21(run, sh, isReroll) {
    if (!sh || sh.minor) return sh;
    const existingIds = new Set((sh.cards || []).map(it => it.id));
    const allCand = Object.values(CARDS).filter(d => collectible(d) && !d.exclusive && d.type !== 'land' && !existingIds.has(d.id));

    // Los Michis: +1 carta de gatos/apoyos
    if (Run.hasShopRelic(run, 'extraCats')) {
      const cats = allCand.filter(isCatCard);
      if (cats.length) {
        const c = Run.pickOne(run, cats);
        sh.cards.push({ id: c.id, price: Run.cardPrice(c.id), sold: false, tag: 'bonus' });
        existingIds.add(c.id);
      }
    }
    // Corazón de herrero: +1 carta de Equipos
    if (Run.hasShopRelic(run, 'extraEquipment')) {
      const equips = allCand.filter(d => !existingIds.has(d.id) && isEquipCard(d));
      if (equips.length) {
        const c = Run.pickOne(run, equips);
        sh.cards.push({ id: c.id, price: Run.cardPrice(c.id), sold: false, tag: 'bonus' });
        existingIds.add(c.id);
      }
    }
    // Pura cremita: al menos 1 carta rara o mítica en tienda y reroll
    if (Run.hasShopRelic(run, 'guaranteedRare')) {
      const hasRare = sh.cards.some(it => CARDS[it.id] && ((CARDS[it.id].r || 1) >= 3 || CARDS[it.id].mythic));
      if (!hasRare) {
        const rares = allCand.filter(d => !existingIds.has(d.id) && ((d.r || 1) >= 3 || d.mythic));
        if (rares.length) {
          const c = Run.pickOne(run, rares);
          sh.cards.push({ id: c.id, price: Run.cardPrice(c.id), sold: false, tag: 'bonus' });
          existingIds.add(c.id);
        }
      }
    }
    // Scalper: +1 plaza de sobre
    const targetPacks = 4 + (Run.hasShopRelic(run, 'extraPackSlot') ? 1 : 0);
    if (!isReroll) {
      while ((sh.packs || []).length < targetPacks) {
        const curIds = sh.packs.map(p => p.id);
        const fam = Run.pickOne(run, ['character', 'mono', 'lands', 'staples', 'random']);
        const pid = pickPackByFamily(run, fam, curIds);
        if (!pid || !PACKS[pid]) break;
        sh.packs.push({ id: pid, price: PACKS[pid].price, sold: false });
      }
    }
    // Boostermania: sobres de personaje pueden aparecer como sobres adicionales con baja frecuencia (25%)
    if (Run.hasShopRelic(run, 'boostermania') && Run.rnd(run) < 0.25) {
      const curIds = (sh.packs || []).map(p => p.id);
      const pid = pickPackByFamily(run, 'character', curIds);
      if (pid && PACKS[pid]) {
        sh.packs.push({ id: pid, price: PACKS[pid].price, sold: false, boosterBonus: true });
      }
    }
    return sh;
  }

  const prevGenShop20 = Run.genShop;
  Run.genShop = function (run, focus, options) {
    const sh = prevGenShop20.call(Run, run, focus, options);
    return applyShopRelics21(run, sh, !!(options && options.randomSingles));
  };

  /* La primera va por la casa: 1er reroll gratis por tienda */
  const prevRerollPrice20 = Run.rerollPrice;
  Run.rerollPrice = function (run) {
    const sh = run && run.shop;
    if (sh && (sh.rerolls || 0) === 0 && Run.hasShopRelic(run, 'freeReroll')) return 0;
    return prevRerollPrice20.call(Run, run);
  };

  const prevReroll20 = Run.reroll;
  Run.reroll = function (run) {
    const ok = prevReroll20.call(Run, run);
    if (ok && run.shop) applyShopRelics21(run, run.shop, true);
    return ok;
  };

  /* 2x1 (mismo tipo/subtipo) + Salieron gemelas (15% copia extra sin repetir sorteo) */
  function pickSameTypeCard(run, boughtId) {
    const d = CARDS[boughtId];
    if (!d) return null;
    const subs = (d.types && d.types.length ? d.types : d.sub ? [d.sub] : []).map(x => String(x).toLowerCase());
    const all = Object.values(CARDS).filter(c => c && c.id !== boughtId && collectible(c) && !c.exclusive && c.type !== 'land');
    if (subs.length) {
      const sameSub = all.filter(c => {
        const cs = (c.types && c.types.length ? c.types : c.sub ? [c.sub] : []).map(x => String(x).toLowerCase());
        return cs.some(s => subs.includes(s));
      });
      if (sameSub.length) return Run.pickOne(run, sameSub).id;
    }
    const sameType = all.filter(c => c.type === d.type);
    if (sameType.length) return Run.pickOne(run, sameType).id;
    return all.length ? Run.pickOne(run, all).id : null;
  }

  const origBuy = Run.buy;
  Run.buy = function (run, kind, idx) {
    const it = run.shop && run.shop[kind] && run.shop[kind][idx];
    if (!it || it.sold || run.gold < it.price) return false;
    const ok = origBuy.call(Run, run, kind, idx);
    if (!ok) return false;
    if (kind === 'cards') {
      // 2x1 por tipo/subtipo
      if (Run.hasShopRelic(run, 'buyOneGetSameType') && !it.extra) {
        const extra = pickSameTypeCard(run, it.id);
        if (extra) {
          Run.gainCard(run, extra);
          it.extra = extra;
          run.shop.lastExtra = extra;
        }
      }
      // Salieron gemelas (15% al comprar carta suelta; no repite sorteo)
      if (Run.hasRunRelic(run, 'twinChance') && Run.rnd(run) < 0.15) {
        Run.addCard(run, it.id);
        it.twinned = true;
      }
    }
    return true;
  };

  /* Salieron gemelas en apertura de sobres (15% por carta, sin repetir sorteo) */
  const origGrantPack = Run.grantPack;
  Run.grantPack = function (run, packId) {
    const beforeLen = (run.col || []).length;
    const res = origGrantPack.call(Run, run, packId);
    if (Run.hasRunRelic(run, 'twinChance')) {
      const added = run.col.slice(beforeLen);
      const twins = [];
      for (const e of added) {
        if (CARDS[e.id] && !CARDS[e.id].basic && Run.rnd(run) < 0.15) {
          Run.addCard(run, e.id);
          twins.push(e.id);
        }
      }
      if (twins.length) run.lastTwins = (run.lastTwins || []).concat(twins);
    }
    return res;
  };

  /* Efectos al adquirir reliquias: Scalper, Gana consistencia, Ticket de ensueño, Rey de los juegos 1/2/3 */
  const origGainRelic = Run.gainRelic;
  Run.gainRelic = function (run, id) {
    const had = run.relics.includes(id);
    origGainRelic.call(Run, run, id);
    if (had || !RELICS[id]) return;
    const r = RELICS[id];
    // Scalper: añade plaza de sobre a la tienda actual de inmediato
    if (r.shop && r.shop.extraPackSlot && run.shop && !run.shop.minor) {
      const curIds = (run.shop.packs || []).map(p => p.id);
      const pid = pickPackByFamily(run, Run.pickOne(run, ['character', 'mono', 'staples', 'random']), curIds);
      if (pid && PACKS[pid]) run.shop.packs.push({ id: pid, price: PACKS[pid].price, sold: false });
    }
    // Gana consistencia: -10 tamaño de mazo exigido (mínimo 20)
    if (r.run && r.run.deckSizeDelta) {
      run.deckSize = Math.max(20, (run.deckSize || 20) + r.run.deckSizeDelta);
      // Si el mazo actual supera el nuevo tamaño, recortar tierras básicas sobrantes primero
      while (Run.deckCount(run) > run.deckSize) {
        const bKey = ELS.split('').find(e => (run.basics[e] || 0) > 0);
        if (bKey) { run.basics[bKey]--; continue; }
        if (run.deck.length) run.deck.pop();
        else break;
      }
    }
    // Ticket de ensueño: abrir selector de cualquier carta del juego
    if (r.run && r.run.dreamTicket) {
      run.pendingRelicPick = { kind: 'dream_ticket', relicId: id };
    }
    // Rey de los juegos I, II y III: abrir selector de carta de la colección para imprimir
    if (r.run && r.run.kingLevel) {
      run.pendingRelicPick = {
        kind: 'king_imprint',
        relicId: id,
        level: r.run.kingLevel,
        maxMv: r.run.kingMaxMv,
        everyMain1: !!r.run.everyMain1
      };
    }
  };

  Run.resolveDreamTicket = function (run, cardId) {
    if (!run || !run.pendingRelicPick || run.pendingRelicPick.kind !== 'dream_ticket') return { ok: false, reason: 'Sin Ticket activo.' };
    if (!CARDS[cardId] || !collectible(CARDS[cardId])) return { ok: false, reason: 'Carta no válida.' };
    const relicId = run.pendingRelicPick.relicId;
    Run.gainCard(run, cardId);
    // Consumir la reliquia
    run.relics = (run.relics || []).filter(r => r !== relicId);
    run.pendingRelicPick = null;
    return { ok: true, cardId };
  };

  Run.kingEligibleCards = function (run, maxMv) {
    if (!run || !Array.isArray(run.col)) return [];
    return run.col.filter(e => {
      const d = CARDS[e.id];
      if (!d || d.basic) return false;
      const mv = d.type === 'land' ? 0 : parseCost(d.cost || '').mv;
      return mv <= (maxMv != null ? maxMv : 99);
    });
  };

  Run.resolveKingImprint = function (run, colKey) {
    const p = run && run.pendingRelicPick;
    if (!p || p.kind !== 'king_imprint') return { ok: false, reason: 'Sin selección activa.' };
    const entry = run.col.find(e => e.k === +colKey);
    if (!entry || !CARDS[entry.id]) return { ok: false, reason: 'Carta no encontrada.' };
    const d = CARDS[entry.id];
    const mv = d.type === 'land' ? 0 : parseCost(d.cost || '').mv;
    if (mv > p.maxMv) return { ok: false, reason: `La carta debe tener coste ${p.maxMv} o menos.` };
    // Retirar de la colección (y del mazo si estaba en él, rellenando con básicas)
    const rm = Run.removeCardFromRun(run, +colKey, 0);
    if (!rm.ok) return { ok: false, reason: rm.reason };
    run.kingImprints = run.kingImprints || {};
    run.kingImprints[p.relicId] = {
      relicId: p.relicId,
      level: p.level,
      everyMain1: !!p.everyMain1,
      cardId: d.id,
      cardName: d.name
    };
    run.pendingRelicPick = null;
    return { ok: true, cardId: d.id, cardName: d.name, level: p.level };
  };

  /* Apuesta con fuego: duplica monedas base por victoria */
  const prevQuoteReward20 = Run.quoteReward;
  Run.quoteReward = function (run, n, won, turns, tally, life, duelRecords) {
    const q = prevQuoteReward20.call(Run, run, n, won, turns, tally, life, duelRecords);
    if (won && Run.hasRunRelic(run, 'doubleBaseGold')) {
      const extraBase = q.base || 50;
      if (extraBase > 0) {
        q.lines.push(['Apuesta con fuego (×2 base)', extraBase]);
        q.total += extraBase;
      }
    }
    return q;
  };

  /* Apuesta con fuego (máx 10 vidas) + pasar cartas impresas de Rey de los juegos al duelo */
  const prevDuelConfig20 = Run.duelConfig;
  Run.duelConfig = function (run, n) {
    const cfg = prevDuelConfig20.call(Run, run, n);
    if (Run.hasRunRelic(run, 'maxLife10')) {
      cfg.players[0].life = Math.min(10, cfg.players[0].life);
    }
    const imprints = run.kingImprints ? Object.values(run.kingImprints) : [];
    if (imprints.length) cfg.players[0].kingImprints = imprints;
    return cfg;
  };

  /* Incluir carta impresa en Run.build para el Salón de la Fama */
  const origBuild = Run.build;
  Run.build = function (run) {
    const b = origBuild.call(Run, run);
    if (run.kingImprints) {
      for (const rel of b.relics || []) {
        const imp = run.kingImprints[rel.id];
        if (imp) {
          rel.imprintCardId = imp.cardId;
          rel.imprintCardName = imp.cardName;
          rel.text = `Carta impresa: ${imp.cardName}. ${rel.text}`;
        }
      }
    }
    return b;
  };

  /* ── F. HOOKS EN DUEL: ELLA ES MI AMIGA GHALTA (+0/+2 DINOSAURIOS) Y REY DE LOS JUEGOS ── */
  if (MR.Duel && MR.Duel.prototype) {
    const DP = MR.Duel.prototype;
    // Extender relicMatch para soportar subtipos (ej. Dinosaurio)
    const origRelicMatch = DP.relicMatch;
    DP.relicMatch = function (f, c) {
      if (f && f.sub) {
        const d = CARDS[c.id];
        if (!d) return false;
        const target = String(f.sub).toLowerCase();
        const subs = [d.sub || ''].concat(d.types || []).map(x => String(x).toLowerCase());
        const matchSub = subs.some(s => s === target || (target === 'dinosaurio' && (s === 'dinosaur' || s === 'dinosaurio')));
        if (!matchSub) return false;
      }
      return origRelicMatch ? origRelicMatch.call(this, f, c) : true;
    };

    // Rey de los juegos I, II y III: poner carta impresa en juego al iniciar Main Phase 1
    const origFinishStartTurn = DP.finishStartTurn;
    DP.finishStartTurn = function (pl) {
      const out = origFinishStartTurn.call(this, pl);
      if (this.s.phase === 'main1' && this.s.active === pl && this.s.winner === null) {
        const p = this.P(pl);
        const imprints = (p && p.kingImprints) || (pl === 0 && MR.App && MR.App.run && MR.App.run.kingImprints ? Object.values(MR.App.run.kingImprints) : null);
        if (imprints && imprints.length && p._kingTurn !== this.s.turn) {
          p._kingTurn = this.s.turn;
          p._kingDone = p._kingDone || {};
          for (const imp of imprints) {
            if (!imp.cardId || !CARDS[imp.cardId]) continue;
            if (!imp.everyMain1 && p._kingDone[imp.relicId]) continue;
            p._kingDone[imp.relicId] = true;
            const d = CARDS[imp.cardId];
            const card = this.mk(imp.cardId);
            card.kingImprint = imp.relicId;
            if (['creature', 'artifact', 'enchantment', 'land'].includes(d.type)) {
              const perm = this.enter(pl, card, {});
              if (perm) {
                perm.kingImprint = imp.relicId;
                this.log(`👑 Rey de los juegos: ${d.name} entra al campo de batalla.`);
              }
            } else {
              // Si es instantáneo o conjuro, se añade a la mano listo para usar
              p.hand.push(card);
              this.log(`👑 Rey de los juegos: ${d.name} llega a tu mano.`);
            }
          }
          if (this.flush) this.flush();
        }
      }
      return out;
    };
  }

})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
