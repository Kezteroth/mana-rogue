/* Lectura del botín: no adjudica cartas, mueve oro, modifica el mazo ni usa la semilla. */
(function (MR) {
  'use strict';
  const { CARDS, STARTERS, RELICS, Run } = MR;
  const roleOf = d => {
    const tags = MR.stapleTags(d);
    return [tags.some(t => ['removal','interaction','boardwipe'].includes(t)) ? 'respuesta' : null,
      tags.includes('draw') ? 'robo' : null, tags.includes('ramp') ? 'maná' : null].filter(Boolean);
  };
  Run.lootOverview = function (run, packs) {
    const rows = new Map();
    for (const pack of packs || []) (pack.cards || []).forEach((id, i) => {
      if (!CARDS[id]) return;
      const row = rows.get(id) || { id, count: 0, fresh: false };
      row.count++; row.fresh ||= !!pack.fresh?.[i]; rows.set(id, row);
    });
    const items = [...rows.values()];
    const sorted = items.slice().sort((a,b) => Number(b.fresh)-Number(a.fresh) || CARDS[a.id].name.localeCompare(CARDS[b.id].name, 'es') || a.id.localeCompare(b.id));
    if (!run || !Array.isArray(run.col)) return {items: sorted, picks: []};
    const active = new Set(run.deck || []);
    const played = run.col.filter(e => active.has(e.k) && CARDS[e.id] && CARDS[e.id].type !== 'land');
    const count = new Map(), tribes = new Map(), roles = new Map();
    const typesOf = d => d.types || (d.sub ? d.sub.split(/[ ,·]+/).filter(Boolean) : []);
    const available = new Set(Object.keys(run.basics || {}).filter(c => run.basics[c] > 0));
    if (!available.size) for (const k of STARTERS[run.starter]?.el || '') available.add(k);
    for (const e of played) {
      const d = CARDS[e.id];
      count.set(e.id, (count.get(e.id)||0)+1);
      if (d.type === 'creature') for (const tribe of typesOf(d)) tribes.set(tribe,(tribes.get(tribe)||0)+1);
      for (const role of roleOf(d)) roles.set(role,(roles.get(role)||0)+1);
    }
    const rolesTarget = { respuesta: 3, robo: 2, maná: 2 };
    const max = Run.COPIES || 4;
    const picks = sorted.flatMap(row => {
      const d=CARDS[row.id], cost=MR.parseCost(d.cost), already=count.get(row.id)||0;
      if (d.type==='land' || d.basic || d.token || d.backOf || d.adventureOf || already>=max ||
          !cost.c.every(symbol => [].concat(symbol).some(c=>available.has(c)))) return [];
      const role = roleOf(d).filter(k=>(roles.get(k)||0)<rolesTarget[k])
        .sort((a,b)=>(roles.get(a)||0)-(roles.get(b)||0))[0];
      const tribe = d.type==='creature' ? typesOf(d).slice().sort((a,b)=>(tribes.get(b)||0)-(tribes.get(a)||0)).find(t=>(tribes.get(t)||0)>=2) : null;
      const cheap = cost.mv <= 3;
      const why = tribe ? 'Afinidad con '+tribe : role ? 'Aporta '+role : cheap ? 'Curva baja' : '';
      if (!why) return [];
      const score = (tribe ? 5 : 0) + (role ? 5+(rolesTarget[role]-(roles.get(role)||0)) : 0)
        + (cheap ? 2 : 0) + (row.fresh ? 1 : 0) - already;
      return [{ ...row, why, score }];
    }).sort((a,b)=>b.score-a.score||CARDS[a.id].name.localeCompare(CARDS[b.id].name,'es')||a.id.localeCompare(b.id)).slice(0,3);
    return {items: sorted,picks};
  };
  const market = new Set(['relic25_024','rel_michis','rel_scalper','rel_2x1','rel_por_la_casa','rel_pura_cremita','rel_interes_compuesto']);
  Run.lootRelicGroups = function (ids) {
    const groups = [{title:'Combate',ids:[]},{title:'Oro y botín',ids:[]},{title:'Tienda y servicios',ids:[]},{title:'Mazo y ruta',ids:[]}];
    for (const id of new Set(ids || [])) {
      const r = RELICS[id]; if (!r) continue;
      const e = r.run || {};
      let k = 0;
      if (market.has(id)) k=2;
      else if (e.unlimitedCopies || e.freeScout || e.dreamTicket) k=3;
      else if (e.deckReward || e.twinChance || e.consistencyCopy || e.winRandomCharPack || e.lowLifeWinGold || e.fastWinGold ||
        e.untouchedWinGold || e.fiveColorPlayReward || e.scrapBonus || /acumulas \d+ monedas/i.test(r.tx||'')) k=1;
      groups[k].ids.push(id);
    }
    for (const g of groups) g.ids.sort((a,b)=>RELICS[a].name.localeCompare(RELICS[b].name,'es'));
    return groups.filter(g=>g.ids.length);
  };
})(typeof window !== 'undefined' ? window.MR : require('./ns.js'));
