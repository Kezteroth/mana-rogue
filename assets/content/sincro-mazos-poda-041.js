/* v0.2.41: Sincroniza todos los mazos de personajes (Expedición, Rush niveles 1–3 y Jefes) con los sobres C1–C21 actualizados
 * y poda del catálogo (MR.CARDS / MR.CARD_FACES) todas las cartas eliminadas antes de reconstruir sobres monocolor y Sobres 2.0. */
(function (MR) {
  'use strict';

  const C = MR.CARDS || {};
  const PACKS = MR.PACKS || {};
  const CHARS = MR.CHARACTERS || {};

  const norm = s => (s || '').toLowerCase().replace(/\s*\/\/\s*/g, ' / ').replace(/[’'`]/g, "'").replace(/\s+/g, ' ').trim();

  // 1. Reunir el catálogo vigente de sobres C1–C21
  const cPackIds = new Set();
  const packPools = {};
  const packByName = {};
  const packByFront = {};

  for (let i = 1; i <= 21; i++) {
    const pid = 'c' + i;
    const pk = PACKS[pid];
    if (!pk) continue;
    const ids = (pk.b1Printings && pk.b1Printings.length)
      ? pk.b1Printings.slice()
      : [...new Set((pk.common || []).concat(pk.rare || []))];
    packPools[pid] = ids.filter(id => C[id]);
    packByName[pid] = {};
    packByFront[pid] = {};
    for (const id of packPools[pid]) {
      cPackIds.add(id);
      const n = norm(C[id].name);
      packByName[pid][n] = id;
      packByFront[pid][n.split(' / ')[0]] = id;
    }
  }

  // 2. Actualizar mazos (deck, tiers, t) y carta destacada de todos los personajes/jefes
  const rarityRank = (pk, id) => {
    const r = pk && pk.rarities && pk.rarities[id];
    if (r === 'C') return 1;
    if (r === 'U') return 2;
    if (r === 'R') return 3;
    if (r === 'M') return 4;
    const d = C[id];
    return d ? (d.mythic ? 4 : (d.r || 1)) : 2;
  };
  const mvOf = id => {
    const d = C[id];
    if (!d || !d.cost) return 0;
    const m = String(d.cost).match(/^(\d+)/);
    const num = m ? parseInt(m[1], 10) : 0;
    const syms = (String(d.cost).match(/[SMNFV]/g) || []).length;
    return num + syms;
  };

  function syncDeckList(arr, pkId, tierIdx) {
    if (!Array.isArray(arr) || !packPools[pkId]) return arr;
    const pk = PACKS[pkId];
    const pool = packPools[pkId];
    const nonLandPool = pool.filter(id => C[id] && C[id].type !== 'land' && !C[id].basic);
    const byName = packByName[pkId];
    const byFront = packByFront[pkId];

    const used = new Set();
    const out = [];
    const needReplace = [];

    for (const entry of arr) {
      if (!Array.isArray(entry)) continue;
      const [cid, qty] = entry;
      const d = C[cid];
      // Mantener tierras básicas intactas
      if (d && (d.basic || d.type === 'land' && /^land_/.test(cid))) {
        out.push([cid, qty]);
        continue;
      }
      // Si ya está en los sobres C1–C21 (preferentemente en el sobre propio), mantener
      if (cPackIds.has(cid) && pool.includes(cid)) {
        out.push([cid, qty]);
        used.add(cid);
        continue;
      }
      // Si la misma carta existe en el sobre propio con otro ID de impresión (clon/nuevo arte), migrarla
      if (d) {
        const n = norm(d.name);
        const mapped = byName[n] || byFront[n.split(' / ')[0]];
        if (mapped && !used.has(mapped)) {
          out.push([mapped, qty]);
          used.add(mapped);
          continue;
        }
      }
      // Si la carta ya no existe en el sobre C, marcar hueco para reemplazar por una carta vigente del mismo sobre
      needReplace.push({ idx: out.length, qty, oldR: d ? (d.mythic ? 4 : (d.r || 1)) : 2 });
      out.push(null);
    }

    // Ordenar candidatas disponibles según el nivel (tier 0: comunes/infrecuentes de coste bajo-medio; tier 2: raras/míticas)
    const maxR = tierIdx === 0 ? 2 : (tierIdx === 1 ? 3 : 4);
    const candidates = nonLandPool
      .filter(id => !used.has(id))
      .sort((a, b) => {
        const ra = rarityRank(pk, a), rb = rarityRank(pk, b);
        const penA = ra > maxR ? 20 : 0;
        const penB = rb > maxR ? 20 : 0;
        if (tierIdx === 0) return (penA + ra * 2 + mvOf(a)) - (penB + rb * 2 + mvOf(b));
        if (tierIdx === 2) return (rb - ra) || (mvOf(a) - mvOf(b));
        return (penA + Math.abs(ra - 2) * 3 + mvOf(a)) - (penB + Math.abs(rb - 2) * 3 + mvOf(b));
      });

    let cIdx = 0;
    for (const slot of needReplace) {
      let pick = null;
      while (cIdx < candidates.length) {
        const cand = candidates[cIdx++];
        if (!used.has(cand)) { pick = cand; break; }
      }
      if (!pick) pick = nonLandPool[slot.idx % nonLandPool.length];
      used.add(pick);
      out[slot.idx] = [pick, slot.qty];
    }
    return out.filter(Boolean);
  }

  for (const ch of Object.values(CHARS)) {
    if (!ch || !ch.pack || !packPools[ch.pack]) continue;
    // Actualizar characterCardId / featured si cambió de ID en el sobre
    for (const k of ['characterCardId', 'featured']) {
      if (ch[k] && !packPools[ch.pack].includes(ch[k]) && C[ch[k]]) {
        const n = norm(C[ch[k]].name);
        const mapped = packByName[ch.pack][n] || packByFront[ch.pack][n.split(' / ')[0]];
        if (mapped) ch[k] = mapped;
      }
    }
    if (Array.isArray(ch.tiers)) {
      ch.tiers = ch.tiers.map((t, i) => syncDeckList(t, ch.pack, i));
      ch.t = ch.tiers;
      ch.deck = ch.tiers[0];
    } else if (Array.isArray(ch.deck)) {
      ch.deck = syncDeckList(ch.deck, ch.pack, 0);
    }
  }

  // 3. Podar todas las cartas eliminadas/no usadas del catálogo (MR.CARDS y MR.CARD_FACES)
  const KEEP = new Set();
  for (const id of cPackIds) KEEP.add(id);

  // Mantener cartas en mazos/perfiles/tierras básicas/fichas/reliquias
  for (const ch of Object.values(CHARS)) {
    if (!ch) continue;
    if (ch.characterCardId && C[ch.characterCardId]) KEEP.add(ch.characterCardId);
    if (ch.featured && C[ch.featured]) KEEP.add(ch.featured);
    if (ch.basicIds) for (const bid of Object.values(ch.basicIds)) if (C[bid]) KEEP.add(bid);
    for (const arr of [ch.deck].concat(ch.tiers || [])) {
      if (!Array.isArray(arr)) continue;
      for (const e of arr) if (Array.isArray(e) && C[e[0]]) KEEP.add(e[0]);
    }
  }
  if (MR.CHAR_PROFILES) {
    for (const list of Object.values(MR.CHAR_PROFILES)) {
      for (const p of (list || [])) if (p.signatureCardId && C[p.signatureCardId]) KEEP.add(p.signatureCardId);
    }
  }
  for (const [id, d] of Object.entries(C)) {
    if (!d) continue;
    if (d.token || d.basic || d.relicCard || /^land_/.test(id) || /^basic_/.test(id)) KEEP.add(id);
  }
  // Conservar caras traseras / aventuras / hechizos preparados de las cartas en KEEP
  for (const cid of Array.from(KEEP)) {
    const d = C[cid];
    if (!d) continue;
    for (const suf of ['__b', '_back', '__prep', '__adv']) {
      if (C[cid + suf]) KEEP.add(cid + suf);
    }
    if (d.backId && C[d.backId]) KEEP.add(d.backId);
    if (d.flipId && C[d.flipId]) KEEP.add(d.flipId);
    if (d.col && d.col.prepared && typeof d.col.prepared === 'object' && d.col.prepared.spellId && C[d.col.prepared.spellId]) {
      KEEP.add(d.col.prepared.spellId);
    }
    /* 042-clean-prepared */
  }

  let pruned = 0;
  for (const cid of Object.keys(C)) {
    if (!KEEP.has(cid)) {
      delete C[cid];
      if (MR.CARD_FACES) delete MR.CARD_FACES[cid];
      pruned++;
    }
  }
  MR.PRUNED_COUNT_041 = pruned;
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
