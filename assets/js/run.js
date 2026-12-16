/* Mana Rogue — expedición (roguelike): personaje, colección, mazo, sobres, mapa de rutas, recompensas y tienda.
 *
 * Reglas de construcción
 *   · El mazo empieza en 20 cartas y crece con la ruta: +1 por duelo ganado, +2 por jefe, hasta 30.
 *   · Debe tener exactamente run.deckSize cartas para entrar a un duelo.
 *   · Máximo 4 copias de cada carta. Las tierras básicas son gratuitas e ilimitadas.
 *
 * Principio heredado del diseño de referencia: la campaña es la autoridad. Sobres, compras y recompensas
 * se adjudican y se guardan aquí; la interfaz solo las presenta (run.reveal es la cola de sobres por mostrar).
 */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, CHARACTERS, PACKS, STARTERS, FOES, BOSSES, ACTS, BASIC, ELS, expand, parseCost, collectible, isRemoval, packLists } = MR;
  const DECK_MIN = 20, DECK_MAX = 30, COPIES = 4, HEARTS = 3, COLS = 3;
  const EXTRA_PREMIUM_CHANCE = 0.10;
  const PRICE = MR.ECONOMY.cards, RELIC_PRICE = MR.RELIC_BASE_PRICE;
  const CHALLENGES = 5, ELITE_CHALLENGES = 3, SPIN_SLOTS = 9;
  const DEFAULT_ROWS = [['duel', 'duel', 'duel'], ['duel', 'duel', 'treasure'], ['duel', 'elite', 'rest'], ['duel', 'duel', 'treasure'], ['rest', 'duel', 'elite']];

  function packGroups(pack) {
    const lists = packLists(pack);
    const groups = { common: [], uncommon: [], premium: [] };
    for (const id of lists.common.concat(lists.rare)) groups[Run.tierOf(id, pack)].push(id);
    return groups;
  }

  const Run = {
    DECK_MIN, DECK_MAX, COPIES,

    rnd(run) { let t = run.seed = (run.seed + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
    int(run, n) { return Math.floor(Run.rnd(run) * n); },
    pickOne(run, a) { return a[Run.int(run, a.length)]; },
    shuffle(run, a) { for (let i = a.length - 1; i > 0; i--) { const j = Run.int(run, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    weighted(run, items, w) {
      const ws = items.map(w), total = ws.reduce((a, b) => a + b, 0);
      if (total <= 0) return items.length ? Run.pickOne(run, items) : null;
      let roll = Run.rnd(run) * total;
      for (let i = 0; i < items.length; i++) { roll -= ws[i]; if (roll <= 0) return items[i]; }
      return items[items.length - 1];
    },

    /* Nueva expedición: mazo inicial del personaje, su reliquia y sus sobres iniciales ya abiertos. */
    create(charId, seed, opts) {
      const profileId = opts && opts.profileId ? opts.profileId : null;
      const randomStarterPack = !!(opts && opts.randomStarterPack);
      const ch = MR.resolveStarter ? MR.resolveStarter(charId, profileId) : STARTERS[charId];
      const rush = !!(opts && opts.rush);
      const run = {
        v: 2, rush, dinosaurRoster26: true, seed: (seed >>> 0) || 1, starter: charId, profileId: ch.profileId || null, randomStarterPack, passiveId: ch.passiveId || null,
        hearts: HEARTS, heartsMax: HEARTS, gold: 0, relics: ch.relic && RELICS[ch.relic] ? [ch.relic] : [],
        col: [], deck: [], basics: { S: 0, M: 0, N: 0, F: 0, V: 0 }, basicIds: MR.basicIdsForChar ? MR.basicIdsForChar(charId) : {}, seq: 0, seen: 0, deckSize: DECK_MIN,
        act: 0, map: null, pos: null, path: [], state: 'map', node: null, offer: null, shop: null, reveal: [],
        stats: { wins: 0, losses: 0, turns: 0, packs: 0, encounters: 0 }
      };
      /* Inicio sin mazo armado: si el personaje tiene perfil con carta garantizada y no se marcó «Sobre inicial al azar»,
       * garantiza su carta correspondiente; si no, una mítica al azar del sobre del personaje (o rara si no tiene míticas). */
      const own = PACKS[ch.pack] ? packLists(PACKS[ch.pack]) : { common: [], rare: [] }, all = own.common.concat(own.rare);
      const best = all.filter(id => MR.packRarity(PACKS[ch.pack],id).mythic), rares = all.filter(id => MR.packRarity(PACKS[ch.pack],id).r === 3);
      const guaranteedStar = (!randomStarterPack && ch.signatureCardId && CARDS[ch.signatureCardId]) ? ch.signatureCardId : null;
      const star = guaranteedStar || Run.pickOne(run, best.length ? best : rares.length ? rares : all);
      if (star) { run.deck.push(Run.addCard(run, star).k); run.reveal.push({ pack: ch.pack, cards: [star], fresh: [true], star: true }); }
      run.seen = run.seq;
      const charEls = ((PACKS[ch.pack] && PACKS[ch.pack].el) || '').split('').filter(e => PACKS['pk_mono_' + e]);
      const monoPool = charEls.length ? charEls.map(e => 'pk_mono_' + e) : Run.shopPacks('mono');
      const bonusPack = monoPool.length ? Run.pickOne(run, monoPool) : Run.pickOne(run, Run.shopPacks('exp'));
      for (const p of [ch.pack, ch.pack, bonusPack]) if (p && PACKS[p]) Run.grantPack(run, p);
      run.deck = run.deck.slice(0, star ? 1 : 0);   // solo la mítica viene seleccionada; el resto lo arma el jugador
      if (run.rush) {
        const w = {};
        for (const e of run.col) {
          const d = CARDS[e.id];
          if (d && d.type !== "land" && d.cost) for (const c of parseCost(d.cost).c) w[c] = (w[c] || 0) + 1;
        }
        let keys = Object.keys(w);
        if (!keys.length) keys = (ch.el || "V").split("");
        const total = keys.reduce((n, e) => n + (w[e] || 1), 0);
        let free = Run.rushLandMax(run);
        while (free > 0) {
          let best = keys[0], bs = -1e9;
          for (const e of keys) {
            const sc = (w[e] || 1) / total - run.basics[e] / Math.max(1, Run.basicsCount(run));
            if (sc > bs) { bs = sc; best = e; }
          }
          run.basics[best]++; free--;
        }
      }
      run.firstDeck = true;
      run.map = Run.genMap(run, 0);
      return run;
    },
    /* Lista clásica del personaje (su antiguo mazo inicial, hoy su mazo de rival): añade sus cartas a la colección y arma
     * con ella el mazo, básicas incluidas. Útil para pruebas y para quien quiera empezar con la lista exacta. */
    useClassicDeck(run) {
      const ch = STARTERS[run.starter]; if (!ch.deck) return false;
      run.deck = []; run.basics = { S: 0, M: 0, N: 0, F: 0, V: 0 };
      for (const [id, n] of ch.deck) {
        if (CARDS[id].basic) { run.basics[CARDS[id].el] += n; run.basicIds[CARDS[id].el] = id; }
        else for (let k = 0; k < n; k++) { const free = run.col.find(e => e.id === id && !run.deck.includes(e.k)); run.deck.push((free || Run.addCard(run, id)).k); }
      }
      if (run.rush) {
        const cap = Run.rushLandMax(run);
        while (Run.basicsCount(run) > cap) {
          const mx = ELS.split("").sort((a, b) => run.basics[b] - run.basics[a])[0];
          if (!mx || run.basics[mx] <= 0) break;
          run.basics[mx]--;
        }
        Run.autoFill(run);
        for (const e of run.col) {
          if (run.deck.length >= run.deckSize) break;
          if (!run.deck.includes(e.k) && Run.inDeck(run, e.id) < COPIES) run.deck.push(e.k);
        }
      }
      run.seen = run.seq; run.firstDeck = false; return true;
    },
    /* Adapta una partida guardada al contenido actual (cartas o reliquias retiradas, mapas antiguos). */
    migrate(run) {
      if (MR.migrateRunAliases) MR.migrateRunAliases(run);
      if(run&&!run.dinosaurRoster26){
        const rename=o=>{if(!o||typeof o!=='object')return;for(const [k,v] of Object.entries(o)){if(v==='pantlaza'&&['id','starter','foe','foeId','characterId','defeatedFoe'].includes(k))o[k]='ghalta';else if(v==='pk_pantlaza'&&['pack','id'].includes(k))o[k]='pk_ghalta';else if(v&&typeof v==='object')rename(v);}};rename(run);run.dinosaurRoster26=true;
      }
      if (run && run.starter === 'wilhelt') run.starter = 'grimgrin';
      if (!run || run.v !== 2 || !STARTERS[run.starter]) return null;
      run.basicIds = run.basicIds || {};
      for (const e of Object.keys(run.basicIds)) if (!CARDS[run.basicIds[e]] || !CARDS[run.basicIds[e]].basic) delete run.basicIds[e];
      if (MR.basicIdsForChar) { const tb = MR.basicIdsForChar(run.starter); for (const e of Object.keys(tb)) if (!run.basicIds[e]) run.basicIds[e] = tb[e]; }
      run.col = run.col.filter(e => CARDS[e.id] && !CARDS[e.id].token && !CARDS[e.id].basic);
      const keys = new Set(run.col.map(e => e.k));
      run.deck = run.deck.filter(k => keys.has(k));
      /* Reliquias retiradas: se quitan del inventario, de la tienda y de las recompensas sin tocar monedas, mazo ni colección. */
      const hadRetired = run.relics.some(r => !RELICS[r]);
      run.relics = [...new Set(run.relics.filter(r => RELICS[r]))];
      /* atributos derivados: los alientos máximos se recalculan con las reliquias que quedan (la antigua «Corazón» sumaba uno) */
      if (hadRetired) { run.heartsMax = HEARTS + run.relics.reduce((n, r) => n + ((RELICS[r].run || {}).hearts || 0), 0); run.hearts = Math.min(run.hearts, run.heartsMax); }
      if (run.shop && run.shop.relics) run.shop.relics = run.shop.relics.filter(i => RELICS[i.id]);
      if (run.shop && run.shop.economyVersion !== MR.ECONOMY.version) {
        for (const it of run.shop.cards || []) if (!it.sold && CARDS[it.id]) it.price = Run.cardPrice(it.id);
        for (const it of run.shop.packs || []) if (!it.sold && PACKS[it.id]) it.price = PACKS[it.id].price;
        for (const it of run.shop.relics || []) if (!it.sold && RELICS[it.id]) it.price = RELICS[it.id].price;
        run.shop.economyVersion = MR.ECONOMY.version;
      }
      if (run.offer && run.offer.relics) run.offer.relics = run.offer.relics.filter(r => RELICS[r]);
      if (run.map) for (const n of run.map.nodes) if (n.relic && !RELICS[n.relic]) delete n.relic;
      run.reveal = (run.reveal || []).filter(r => PACKS[r.pack] && r.cards.every(id => CARDS[id]));
      if (run.map) for (const n of run.map.nodes) { if (n.routes && n.routes.some(r => !FOES[r.foe] || (r.focus && !MR.FOCUS[r.focus]))) delete n.routes; if (n.focus && !MR.FOCUS[n.focus]) delete n.focus; }
      if (run.shop && run.shop.focus && !MR.FOCUS[run.shop.focus]) run.shop = null;
      if (run.offer && run.offer.focus && !MR.FOCUS[run.offer.focus]) run.offer.focus = null;
      run.stats.packs = run.stats.packs || 0;
      const nodesOk = run.map && run.map.act < ACTS.length && BOSSES[run.map.act] && run.map.nodes.every(n => (!n.foe || FOES[n.foe]) && (!n.relic || RELICS[n.relic]));
      const offerOk = !run.offer || ((run.offer.cards || []).every(id => CARDS[id]) && (run.offer.relics || []).every(r => RELICS[r]) && (!run.offer.pack || PACKS[run.offer.pack]));
      const shopOk = !run.shop || (run.shop.cards.every(i => CARDS[i.id]) && run.shop.relics.every(i => RELICS[i.id]) && (run.shop.packs || []).every(i => PACKS[i.id]));
      if (!nodesOk) { run.act = Math.min(run.act, ACTS.length - 1); run.map = Run.genMap(run, run.act); run.pos = null; run.path = []; run.node = null; run.offer = null; run.shop = null; run.state = 'map'; }
      else if (!offerOk || !shopOk) { run.offer = null; run.shop = null; run.node = null; run.state = 'map'; }
      if (run.shop) Run.syncShopPacks(run);
      return run;
    },
    duelOk(s) { if (MR.migrateDuelAliases) MR.migrateDuelAliases(s); if (s && s.players) for (const p of s.players) p.relics = (p.relics || []).filter(r => RELICS[r]); return !!s && s.v === 2 && s.players.every(p => p.relics.every(r => RELICS[r]) && p.lib.concat(p.hand, p.grave, p.field, p.exile || []).every(c => CARDS[c.id])) && (s.stack || []).every(a => CARDS[a.card.id]); },

    /* ── colección y mazo ── */
    addCard(run, id) { const e = { k: ++run.seq, id }; run.col.push(e); return e; },
    owned(run, id) { return run.col.filter(e => e.id === id).length; },
    inDeck(run, id) { return run.col.filter(e => e.id === id && run.deck.includes(e.k)).length; },
    basicsCount(run) { return ELS.split('').reduce((n, e) => n + run.basics[e], 0); },
    rushLandMax(run) {
      const sz = Math.max(DECK_MIN, Math.min(DECK_MAX, (run && run.deckSize) || DECK_MIN));
      return 10 + Math.round(((sz - DECK_MIN) / (DECK_MAX - DECK_MIN)) * 5);
    },
    landDeckIds(run) {
      const ids = [];
      for (const e of ELS) for (let n = 0; n < (run.basics[e] || 0); n++) ids.push((run.basicIds || {})[e] || BASIC[e]);
      return ids;
    },
    deckCount(run) { return run.rush ? run.deck.length : (run.deck.length + Run.basicsCount(run)); },
    deckIds(run) {
      const ids = run.deck.map(k => run.col.find(e => e.k === k).id);
      if (!run.rush) for (const e of ELS) for (let n = 0; n < run.basics[e]; n++) ids.push((run.basicIds || {})[e] || BASIC[e]);
      return ids;
    },
    deckValid(run) {
      if (run.rush) {
        const bc = Run.basicsCount(run);
        return run.deck.length === run.deckSize && bc >= 1 && bc <= Run.rushLandMax(run);
      }
      return Run.deckCount(run) === run.deckSize;
    },
    /* Alterna una copia concreta de la colección. Devuelve '' si todo fue bien o el motivo del rechazo. */
    toggle(run, k) {
      const i = run.deck.indexOf(k);
      if (i >= 0) { run.deck.splice(i, 1); return ''; }
      const e = run.col.find(x => x.k === k); if (!e) return 'Carta desconocida.';
      if (Run.deckCount(run) >= run.deckSize) return `El mazo ya tiene ${run.deckSize} cartas. Saca una antes.`;
      if (Run.inDeck(run, e.id) >= COPIES) return `Máximo ${COPIES} copias de cada carta.`;
      run.deck.push(k); return '';
    },
    setBasic(run, el, delta) {
      const n = run.basics[el] + delta;
      if (n < 0) return '';
      if (run.rush) {
        const cap = Run.rushLandMax(run);
        if (delta > 0 && Run.basicsCount(run) >= cap) return `El mazo de tierras admite hasta ${cap} tierras básicas.`;
        run.basics[el] = n; return '';
      }
      if (delta > 0 && Run.deckCount(run) >= run.deckSize) return `El mazo ya tiene ${run.deckSize} cartas.`;
      run.basics[el] = n; return '';
    },
    deckColors(run) {
      const w = {}; for (const id of Run.deckIds(run)) if (CARDS[id].type !== 'land') for (const e of parseCost(CARDS[id].cost).c) w[e] = (w[e] || 0) + 1;
      return w;
    },
    /* Reparte el mismo número de básicas: demanda del mazo activo, no del personaje
       ni de la colección. Cada símbolo híbrido cuenta solo una vez en total. */
    basicRebalance(run) {
      const keys = [...ELS];
      const count = Run.basicsCount(run);
      const weights = Object.fromEntries(keys.map(e => [e, 0]));
      const active = new Set(run.deck);
      for (const entry of run.col) {
        const d = CARDS[entry.id];
        if (!active.has(entry.k) || !d || d.type === 'land') continue;
        for (const symbol of parseCost(d.cost).c) {
          const colors = [].concat(symbol).filter(e => keys.includes(e));
          for (const e of colors) weights[e] += 1 / colors.length;
        }
      }
      if (!keys.some(e => weights[e])) {
        for (const e of keys) weights[e] = run.basics[e] || 0;
      }
      const total = keys.reduce((sum, e) => sum + weights[e], 0);
      const allocation = Object.fromEntries(keys.map(e => [e, 0]));
      if (!total) return allocation;
      // Reserve one source where possible, then fill the largest proportional deficits.
      const wanted = keys.filter(e => weights[e] > 0).sort((a, b) => weights[b] - weights[a]);
      for (const e of wanted.slice(0, count)) allocation[e] = 1;
      for (let i = Math.min(count, wanted.length); i < count; i++) {
        const best = wanted.reduce((a, e) => (weights[e] * count / total - allocation[e] >
          weights[a] * count / total - allocation[a] ? e : a));
        allocation[best]++;
      }
      return allocation;
    },
    deckTribes(run) { const w = {}; for (const id of Run.deckIds(run)) if (CARDS[id].sub) w[CARDS[id].sub] = (w[CARDS[id].sub] || 0) + 1; return w; },
    /* Rellena los huecos con tierras básicas repartidas según los colores del mazo. */
    autoFill(run) {
      let free = run.rush ? (Run.rushLandMax(run) - Run.basicsCount(run)) : (run.deckSize - Run.deckCount(run)); if (free <= 0) return 0;
      const w = Run.deckColors(run); let keys = Object.keys(w);
      if (!keys.length) keys = STARTERS[run.starter].el.split('');
      const total = keys.reduce((n, e) => n + (w[e] || 1), 0), added = free;
      while (free > 0) {
        let best = keys[0], bs = -1e9;
        for (const e of keys) { const sc = (w[e] || 1) / total - run.basics[e] / Math.max(1, Run.basicsCount(run)); if (sc > bs) { bs = sc; best = e; } }
        run.basics[best]++; free--;
      }
      return added;
    },

    /* ── sobres ── */
    tierOf(id, pack) {
      const { r } = MR.packRarity(pack, id);
      return r >= 3 ? 'premium' : r === 2 ? 'uncommon' : 'common';
    },
    cardWeight(run, pack, id) {
      const rarity = MR.packRarity(pack, id);
      const rarityWeight = !pack.slots && rarity.r === 3 ? 0.45 : rarity.mythic ? (pack.mythicWeight ?? 0.5) : 1;
      const ownedWeight = run && Run.owned(run, id) >= COPIES ? 0.05 : 1;
      return rarityWeight * ((pack.weights || {})[id] || 1) * ownedWeight;
    },
    openPack(run, packId) {
      const pack = PACKS[packId], groups = packGroups(pack), used = new Set();
      const isCheap = id => CARDS[id].type === 'creature' && parseCost(CARDS[id].cost).mv <= 3;
      const pick = (pool, matches = () => true) => {
        const available = pool.filter(id => !used.has(id) && matches(id));
        if (!available.length) return null;
        const id = Run.weighted(run, available, id => Run.cardWeight(run, pack, id));
        used.add(id);
        return id;
      };
      const primary = pick(groups.premium);
      const bonus = groups.premium.length >= 2 && pack.size >= 2 && Run.rnd(run) < EXTRA_PREMIUM_CHANCE
        ? pick(groups.premium) : null;
      const premiums = [bonus, primary].filter(Boolean);
      const lower = groups.common.concat(groups.uncommon);
      let need = Math.max(0, 2 - premiums.filter(isCheap).length);
      const slots = pack.slots
        ? pack.slots.filter(([tier]) => tier !== 'premium').flatMap(([tier, count]) => Array(count).fill(tier))
        : Array(pack.size - 1).fill('lower');
      if (bonus) {
        const commonSlot = slots.lastIndexOf('common');
        slots.splice(commonSlot < 0 ? slots.length - 1 : commonSlot, 1);
      }
      if (!primary) slots.push('lower');
      const pulls = slots.map(tier => {
        const pool = groups[tier] || lower;
        const cheap = need > 0 && pick(pool, isCheap);
        if (cheap) { need--; return cheap; }
        return pick(pool) || pick(lower);
      }).filter(Boolean);
      return Run.shuffle(run, pulls).concat(premiums);
    },
    /* Adjudica un sobre: las cartas entran ya en la colección y el sobre queda en cola para mostrarse. */
    grantPack(run, packId) {
      const cards = Run.openPack(run, packId), had = new Set(run.col.map(e => e.id));
      const fresh = cards.map(id => !had.has(id));
      for (const id of cards) Run.gainCard(run, id);
      run.reveal.push({ pack: packId, cards, fresh }); run.stats.packs = (run.stats.packs || 0) + 1;
      return cards;
    },
    /* Probabilidades para el visor de sobres. */
    packOdds(packId) {
      const pack = PACKS[packId], groups = packGroups(pack);
      const weight = id => Run.cardWeight(null, pack, id);
      const total = groups.premium.reduce((sum, id) => sum + weight(id), 0);
      const mythicWeight = groups.premium.filter(id => MR.packRarity(pack, id).mythic)
        .reduce((sum, id) => sum + weight(id), 0);
      return {
        size: pack.size, slots: pack.slots, groups,
        common: groups.common.concat(groups.uncommon), rare: groups.premium,
        mythic: total ? mythicWeight / total : 0,
        extraPremium: groups.premium.length >= 2 && pack.size >= 2 ? EXTRA_PREMIUM_CHANCE : 0
      };
    },
    personalPack(run) { return STARTERS[run.starter].pack; },

    /* ── mapa ── */
    genMap(run, act) {
      const A = ACTS[act], nodes = [], rows = (A.rows || DEFAULT_ROWS).concat([['boss']]);
      const foes = Run.shuffle(run, A.foes.filter(id => id !== run.starter)); let fi = 0;
      rows.forEach((pool, r) => {
        Run.shuffle(run, pool.slice()).forEach((type, c) => {
          const n = { id: `${act}-${r}-${c}`, row: r, col: type === 'boss' ? 1 : c, type, next: [] };
          if (type === 'duel') n.foe = foes[fi++ % foes.length];
          if (type === 'elite') { n.foe = Run.pickOne(run, A.elites.filter(id => id !== run.starter)); if (A.eliteRelics.length) n.relic = Run.pickOne(run, A.eliteRelics); }
          nodes.push(n);
        });
      });
      const row = r => nodes.filter(n => n.row === r);
      for (let r = 0; r < rows.length - 1; r++) {
        const nxt = row(r + 1);
        for (const n of row(r)) {
          if (nxt.length === 1) { n.next.push(nxt[0].id); continue; }
          n.next.push(nxt[n.col].id);
          const side = n.col + (Run.rnd(run) < 0.5 ? -1 : 1);
          if (side >= 0 && side < COLS && Run.rnd(run) < 0.65) n.next.push(nxt[side].id);
        }
      }
      const map = { act, rows: rows.length, nodes };
      for (const n of nodes) Run.ensureRoutes(run, n, A);
      return map;
    },
    /* ── desafíos (5 por duelo, como las rutas del roguelike de referencia) ──
     * Cada nodo de duelo ofrece varios rivales; cada uno anuncia la tienda bonus que se abre si lo vences. */
    ensureRoutes(run, n, A) {
      if (!['duel', 'elite', 'boss'].includes(n.type)) return;
      A = A || ACTS[n.id ? +n.id.split('-')[0] : run.map.act];
      const focus = Run.shuffle(run, MR.activeFocus());
      if (n.type === 'boss') { if (!n.focus) n.focus = focus[0] || null; return; }
      if (n.routes && n.routes.length) return;
      /* Los personajes jugables también son rivales (salvo el que estás jugando). */
      const pool = (n.type === 'elite' ? A.elites : A.foes.concat(Object.keys(STARTERS).filter(id => FOES[id]))).filter(id => id !== run.starter), k = n.type === 'elite' ? ELITE_CHALLENGES : CHALLENGES;
      const foes = Run.shuffle(run, [...new Set(pool)].filter(f => FOES[f]));
      if (n.foe && foes.includes(n.foe)) { foes.splice(foes.indexOf(n.foe), 1); foes.unshift(n.foe); }
      n.routes = foes.slice(0, k).map((foe, i) => ({ foe, focus: focus[i % Math.max(1, focus.length)] || null }));
      if (!n.routes.some((r, i) => i === n.pick)) { n.pick = 0; n.foe = n.routes[0].foe; n.focus = n.routes[0].focus; }
    },
    pickRoute(run, id, k) {
      const n = Run.node(run, id); if (!n || !n.routes || !n.routes[k] || !Run.available(run).includes(id)) return false;
      n.pick = k; n.foe = n.routes[k].foe; n.focus = n.routes[k].focus; return true;
    },
    node(run, id) { return run.map.nodes.find(n => n.id === id); },
    available(run) {
      if (run.state !== 'map') return [];
      if (!run.pos) return run.map.nodes.filter(n => n.row === 0).map(n => n.id);
      return Run.node(run, run.pos).next;
    },

    /* ── rivales ── */
    enemyTier(run) { const act = (run.map && run.map.act != null) ? run.map.act : (run.act || 0); return Math.max(0, Math.min(2, act)); },
    foeInfo(run, n) {
      if (n.type === 'boss') {
        // v0.2.94: cada jefe puede fijar su nivel (bossTier, 0–2); por defecto el 3 (tier 2). Smaug usa el nivel 2.
        const b = BOSSES[run.map.act], bt = b.bossTier != null ? b.bossTier : 2;
        const deck = bt !== 2 && b.tiers && b.tiers[bt] ? b.tiers[bt] : b.deck;
        const rl = b.rushLandDecks && b.rushLandDecks[bt] ? expand(b.rushLandDecks[bt]) : null;
        return { id:b.id, name:b.name, g:b.g, img:b.img, el:b.el, tier:bt, life:20, relics:[], deck:expand(deck), rushLandDeck:rl, title:b.title+' · Nivel '+(bt+1), pack:b.pack };
      }
      const f = FOES[n.foe], tier = n.enemyTier == null ? Run.enemyTier(run) : n.enemyTier;
      const rl = f.rushLandDecks && f.rushLandDecks[tier] ? expand(f.rushLandDecks[tier]) : null; return { id:f.id, name:f.name, g:f.g, img:f.img, el:f.el, tier, life:f.tierLife[tier], relics:[], deck:expand(f.tiers[tier]), rushLandDeck:rl, title:(n.type==='elite'?'Élite':'Duelo')+' · Nivel '+(tier+1), pack:f.pack };
    },
    /* v0.2.62: desde la 0.2.41 las listas de personajes y rivales son solo hechizos y sus tierras viven en
     * rushLandDecks. Estas ayudas devuelven las tierras de un mazo que no trae las suyas, para que el Duelo libre
     * y los rivales de la expedición clásica no jueguen sin tierras. No consumen la semilla de la expedición. */
    landsFor(list, ids, el, charId) {
      if (Array.isArray(list) && list.length) {
        const out = (Array.isArray(list[0]) ? expand(list) : list.slice()).filter(id => CARDS[id]);
        if (out.length) return out;
      }
      const w = {};
      for (const id of ids || []) {
        const d = CARDS[id];
        if (d && d.type !== 'land' && d.cost) for (const e of parseCost(d.cost).c) if (typeof e === 'string' && ELS.includes(e)) w[e] = (w[e] || 0) + 1;
      }
      let keys = Object.keys(w);
      if (!keys.length) keys = (el || '').split('').filter(e => ELS.includes(e));
      if (!keys.length) keys = ['V'];
      const own = (charId && MR.basicIdsForChar) ? MR.basicIdsForChar(charId) || {} : {};
      const total = keys.reduce((n, e) => n + (w[e] || 1), 0), counts = {}, out = [];
      let free = Run.rushLandMax({ deckSize: (ids || []).length });
      while (free-- > 0) {
        let best = keys[0], bs = -1e9;
        for (const e of keys) { const sc = (w[e] || 1) / total - (counts[e] || 0) / Math.max(1, out.length); if (sc > bs) { bs = sc; best = e; } }
        counts[best] = (counts[best] || 0) + 1;
        out.push(CARDS[own[best]] ? own[best] : BASIC[best]);
      }
      return out;
    },
    needsLands(ids) {
      const lands = (ids || []).filter(id => CARDS[id] && CARDS[id].type === 'land').length;
      return lands < Math.ceil((ids || []).length * 0.25);
    },
    /* Mazo de tierras aparte para el Duelo libre (formato Rush). Sin lista propia y con básicas en el mazo,
     * se deja que el motor las separe como siempre (undefined). */
    practiceLands(src, ids, charId) {
      const list = src && src.rushLandDecks && (src.rushLandDecks[0] || null);
      if (list && list.length) return Run.landsFor(list, ids, src.el, charId);
      if ((ids || []).some(id => CARDS[id] && CARDS[id].basic)) return undefined;
      return Run.landsFor(null, ids, src && src.el, charId);
    },
    /* Rival de la expedición clásica: sus hechizos más sus tierras barajadas en la biblioteca. */
    classicFoeDeck(foe) {
      const ids = foe.deck.slice();
      return Run.needsLands(ids) ? ids.concat(Run.landsFor(foe.rushLandDeck, ids, foe.el, foe.id)) : ids;
    },
    rushEnemyDecks(run, foe) {
      if (Array.isArray(foe.rushLandDeck) && foe.rushLandDeck.length && foe.deck.length >= DECK_MIN) {
        return { deck: foe.deck.slice(), landDeck: foe.rushLandDeck.slice() };
      }
      const spells = [], basics = [];
      for (const id of foe.deck) {
        if (CARDS[id] && CARDS[id].basic) basics.push(id);
        else if (CARDS[id]) spells.push(id);
      }
      const tier = foe.tier != null ? foe.tier : 0; // 0 = Nivel 1, 1 = Nivel 2, 2 = Nivel 3 / Jefe
      const targetMain = Math.max(DECK_MIN, foe.deck.length);
      const targetLands = Run.rushLandMax({ deckSize: targetMain });
      const main = spells.slice();
      if (main.length < targetMain) {
        const counts = {};
        for (const id of main) counts[id] = (counts[id] || 0) + 1;
        const pool = [];
        const packObj = foe.pack && PACKS[foe.pack] ? PACKS[foe.pack] : null;
        const rarityOf = id => {
          if (packObj) return MR.packRarity(packObj, id);
          const d = CARDS[id] || {};
          return { r: d.r || 1, mythic: !!d.mythic };
        };
        const maxExtraR = tier === 0 ? 1 : tier === 1 ? 2 : 3;
        const allowMythic = tier >= 2;
        const addPool = (id, enforceRarity) => {
          const d = CARDS[id];
          if (!d || d.basic || d.token) return;
          if (enforceRarity) {
            const rar = rarityOf(id);
            if (rar.mythic && !allowMythic) return;
            if ((rar.r || 1) > maxExtraR) return;
          }
          if (!pool.includes(id)) pool.push(id);
        };
        const fObj = FOES[foe.id];
        // Solo usar tiers <= tier actual para respetar la curva Nivel 1 / 2 / 3
        if (fObj && Array.isArray(fObj.tiers)) {
          for (let ti = 0; ti <= Math.min(tier, fObj.tiers.length - 1); ti++) {
            for (const id of expand(fObj.tiers[ti])) addPool(id, true);
          }
        }
        if (packObj) {
          const pl = packLists(packObj);
          const src = tier >= 2 ? pl.common.concat(pl.rare) : pl.common;
          for (const id of src) addPool(id, true);
        }
        // Fallback: comunes/poco comunes del propio mazo base (nunca duplicar raras/míticas en Nivel 1)
        for (const id of spells) addPool(id, true);
        const pickFrom = (filterFn) => {
          const cands = pool.filter(filterFn);
          if (!cands.length) return null;
          return cands[Run.int(run, cands.length)];
        };
        const nonRareSpells = spells.filter(id => { const r = rarityOf(id); return !r.mythic && (r.r || 1) <= maxExtraR && !CARDS[id].legendary; });
        const fallbackSpells = nonRareSpells.length ? nonRareSpells : spells;
        let guard = 0;
        while (main.length < targetMain && guard++ < 200) {
          const picked =
            (tier === 0 ? pickFrom(id => (counts[id] || 0) < COPIES && !CARDS[id].legendary && (parseCost(CARDS[id].cost).mv <= 4)) : null) ||
            pickFrom(id => (counts[id] || 0) < COPIES && !CARDS[id].legendary) ||
            pickFrom(id => (counts[id] || 0) < COPIES) ||
            (fallbackSpells.length ? fallbackSpells[main.length % fallbackSpells.length] : null);
          if (!picked) break;
          main.push(picked);
          counts[picked] = (counts[picked] || 0) + 1;
        }
      }
      // Build landDeck of targetLands (10..15) preserving enemy color ratio
      const basicByEl = {};
      const w = {};
      for (const id of basics) {
        const el = CARDS[id].el;
        if (el) { basicByEl[el] = id; w[el] = (w[el] || 0) + 1; }
      }
      if (!Object.keys(w).length) {
        for (const id of main) if (CARDS[id].type !== "land" && CARDS[id].cost) for (const e of parseCost(CARDS[id].cost).c) w[e] = (w[e] || 0) + 1;
      }
      let keys = Object.keys(w);
      if (!keys.length) keys = (foe.el || "V").split("");
      const total = keys.reduce((n, e) => n + (w[e] || 1), 0);
      const landCounts = {};
      for (const e of keys) landCounts[e] = 0;
      const landDeck = [];
      let rem = targetLands;
      while (rem > 0) {
        let best = keys[0], bs = -1e9;
        for (const e of keys) {
          const sc = (w[e] || 1) / total - landCounts[e] / Math.max(1, landDeck.length);
          if (sc > bs) { bs = sc; best = e; }
        }
        landCounts[best]++;
        landDeck.push(basicByEl[best] || BASIC[best]);
        rem--;
      }
      return { deck: main, landDeck };
    },
    duelConfig(run, n) {
      const ch = (MR.activeStarter ? MR.activeStarter(run) : null) || STARTERS[run.starter], foe = Run.foeInfo(run, n);
      const enemyRush = run.rush ? Run.rushEnemyDecks(run, foe) : null;
      return {
        seed: Run.int(run, 0x7fffffff) + 1, first: 0, rush: !!run.rush,
        players: [
          { name: ch.name, glyph: ch.g, img: ch.img, deck: Run.deckIds(run), landDeck: run.rush ? Run.landDeckIds(run) : undefined, life: 20, hand: 5, relics: run.relics.filter(r => RELICS[r] && !RELICS[r].run), commander: ch.characterCardId || null },
          { name: foe.name, glyph: foe.g, img: foe.img, deck: enemyRush ? enemyRush.deck : Run.classicFoeDeck(foe), landDeck: enemyRush ? enemyRush.landDeck : undefined, life: foe.life, hand: 5, relics: foe.relics, ai: true, commander: (CHARACTERS[foe.id] || {}).characterCardId || null }
        ]
      };
    },

    /* ── avanzar por la ruta ── */
    enter(run, id) {
      if (!Run.available(run).includes(id)) return false;
      const n = Run.node(run, id);
      if ((n.type === 'duel' || n.type === 'elite' || n.type === 'boss') && !Run.deckValid(run)) return false;
      if (n.type === 'duel' || n.type === 'elite') n.enemyTier = Run.enemyTier(run);
      run.node = id;
      if (n.type === 'shop') { run.state = 'shop'; run.shop = Run.genShop(run); }
      else if (n.type === 'rest') run.state = 'rest';
      else if (n.type === 'treasure') { run.state = 'treasure'; run.offer = { relics: Run.relicChoices(run, 2) }; }
      else run.state = 'duel';
      return true;
    },
    leave(run) {         // nodo resuelto: vuelve al mapa (o pasa de acto / termina)
      const n = Run.node(run, run.node);
      run.pos = run.node; run.path.push(run.node); run.node = null; run.offer = null; run.shop = null;
      if (n.type === 'boss') {
        if (run.map.act >= ACTS.length - 1) { run.state = 'won'; return; }
        run.act = run.map.act + 1; run.map = Run.genMap(run, run.act); run.pos = null; run.path = [];
      }
      run.state = 'map';
    },
    /* Desglose de monedas de un duelo: puntos recolectados + premios de victoria + reliquias. */
    payout(run, n, won, turns, tally, life, duelRecords) {
      const P = MR.pointsOf(tally || {}), lines = P.lines.map(l => [l[0], l[1]]);
      if (!won) { const keep = Math.max(turns && turns >= 2 ? 6 : 0, Math.floor(P.total / 2)); return { lines: keep ? [['Puntos recolectados (consuelo por derrota)', keep]] : [], total: keep }; }
      lines.push([n.type === 'boss' ? 'Jefe derrotado' : n.type === 'elite' ? 'Élite derrotado' : 'Victoria', n.type === 'boss' ? 50 : n.type === 'elite' ? 28 : 12]);
      if (turns && turns <= 11) lines.push(['Duelo rápido', 8]);
      if (life != null && life >= 20) lines.push(['Sin perder vidas', 6]);
      let total = lines.reduce((s, l) => s + l[1], 0);
      for (const r of run.relics) { if (!RELICS[r]) continue; const m = RELICS[r].run; if (m && m.gold) { const b = Math.round(total * (m.gold - 1)); if (b) { lines.push([RELICS[r].name, b]); total += b; } } }
      return { lines, total };
    },
    build(run) {
      return {
        deck: Run.deckIds(run).filter(id => CARDS[id]).map(id => ({ id, name: CARDS[id].name, land: CARDS[id].type === 'land' })),
        relics: run.relics.filter(id => RELICS[id]).map(id => ({ id, name: RELICS[id].name, text: RELICS[id].tx }))
      };
    },
    summary(run) {
      const won = run.state === 'won';
      const build = (won && run.winningBuild) || Run.build(run);
      return {
        id: run.expeditionId, date: Date.now(), won, heroId: run.starter, profileId: run.profileId || null, hero: ((MR.activeStarter && MR.activeStarter(run)) || STARTERS[run.starter]).name,
        act: ACTS[run.map.act].name, foe: build.foe || null,
        wins: run.stats.wins, losses: run.stats.losses, turns: run.stats.turns, records: { ...run.records },
        deck: build.deck, relics: build.relics
      };
    },
    duelEnded(run, won, turns, tally, life, duelRecords) {
      // v0.2.93: se pasan los registros del duelo; sin ellos las reliquias acumuladoras, Convergencia y Gana consistencia
      // salían en pantalla (quoteReward con s.runRecords) pero no se cobraban.
      const n = Run.node(run, run.node), pay = Run.payout(run, n, won, turns, tally, life, duelRecords);
      const records = run.records ||= {};
      const marks = duelRecords || {};
      records.damage = (records.damage || 0) + (marks.damage || 0);
      records.bestHit = Math.max(records.bestHit || 0, marks.bestHit || 0);
      records.bestDuelDamage = Math.max(records.bestDuelDamage || 0, marks.damage || 0);
      records.healing = (records.healing || 0) + (tally?.heal || 0);
      records.bestHealing = Math.max(records.bestHealing || 0, tally?.heal || 0);
      records.widest = Math.max(records.widest || 0, marks.widest || 0);
      records.tokens = (records.tokens || 0) + (tally?.token || 0);
      records.spells = (records.spells || 0) + (tally?.spell || 0);
      records.duelGold = (records.duelGold || 0) + pay.total;
      if (won && turns) records.fastestWin = Math.min(records.fastestWin || turns, turns);
      if (marks.largest) {
        const score = c => c.p + c.t;
        const previous = records.largest;
        if (!previous || score(marks.largest) > score(previous) || (score(marks.largest) === score(previous) && marks.largest.p > previous.p)) records.largest = marks.largest;
      }
      run.stats.turns += turns || 0; run.gold += pay.total; run.lastPay = pay;
      if (!won) {
        run.stats.losses++; run.hearts--;
        if (run.hearts <= 0) { run.state = 'lost'; return; }
        run.node = null; run.state = 'map'; return;      // puede reintentar el nodo
      }
      run.stats.wins++;
      if (n.type !== 'boss') run.stats.encounters = (run.stats.encounters || 0) + 1;
      const boss = n.type === 'boss', elite = n.type === 'elite', foe = Run.foeInfo(run, n);
      if (boss && run.map.act === ACTS.length - 1) run.winningBuild = { ...Run.build(run), foe: foe.name };
      const generic = Run.genericPack(run); if (generic) Run.grantPack(run, generic);
      const spin = Run.spin(run, foe);
      const gold = pay.total;
      const before = run.deckSize;
      const beforeLandCap = run.rush ? Run.rushLandMax(run) : 0;
      run.deckSize = Math.min(DECK_MAX, run.deckSize + (boss ? 2 : 1));
      if (run.rush && Run.rushLandMax(run) > beforeLandCap) Run.autoFill(run);
      run.offer = {
        gold, tally: pay.lines, grew: run.deckSize - before, cards: PACKS[foe.pack] && PACKS[foe.pack].exclusive ? Run.packChoices(run, foe.pack, 3, boss || elite ? 2 : 0) : Run.cardChoices(run, 3, boss || elite ? 2 : 0),
        relics: boss ? Run.relicChoices(run, 3) : elite ? Run.relicChoices(run, 2) : null,
        pack: boss ? Run.personalPack(run) : elite ? (PACKS[foe.pack] ? foe.pack : Run.personalPack(run)) : null,
        tookCard: false, tookRelic: false, tookPack: false, generic, spin, focus: n.focus || null
      };
      run.state = 'reward';
    },

    /* ── recompensas: azar dirigido por el mazo que estás jugando ── */
    affinity(run, d) {
      const el = new Set(STARTERS[run.starter].el.split('')); for (const e of Object.keys(Run.deckColors(run))) el.add(e);
      if (Run.owned(run, d.id) >= COPIES) return 0;
      const inColor = d.el.length > 0 && d.el.split('').every(e => el.has(e));
      let w = d.type === 'land' ? (inColor ? 0.6 : 0) : inColor ? 5 : 0.5;
      if (d.sub && (Run.deckTribes(run)[d.sub] || 0) >= 2) w *= 2;
      return w;
    },
    /* Cartas que pueden salir sueltas (tienda, elecciones). Las exclusivas de un sobre de personaje (C1…) no salen. */
    pool(run) { return Object.values(CARDS).filter(d => collectible(d) && !d.exclusive).map(d => ({ d, w: Run.affinity(run, d) })).filter(x => x.w > 0); },
    /* Elección al vencer a un personaje con sobre exclusivo: cartas de su sobre. */
    packChoices(run, packId, n, bias) {
      const L = packLists(PACKS[packId]), rw = Run.rarityWeights(run, bias), out = [], pool = L.common.concat(L.rare).filter(id => Run.owned(run, id) < COPIES);
      for (let k = 0; k < n; k++) { const cand = pool.filter(id => !out.includes(id)); if (!cand.length) break; out.push(Run.weighted(run, cand, id => rw[CARDS[id].r - 1] * (CARDS[id].mythic ? 0.5 : 1))); }
      return out;
    },
    rarityWeights(run, bias) { const rw = [[72, 24, 4], [55, 33, 12], [38, 40, 22]][Math.min(2, run.map.act)].slice(); if (bias) { rw[0] = 0; rw[2] *= 2; } return rw; },
    cardChoices(run, n, bias, exclude) {
      const out = [], rw = Run.rarityWeights(run, bias), pool = Run.pool(run).filter(x => !(exclude || []).includes(x.d.id));
      for (let k = 0; k < n; k++) {
        const cand = pool.filter(x => !out.includes(x.d.id)); if (!cand.length) break;
        out.push(Run.weighted(run, cand, x => x.w * rw[x.d.r - 1]).d.id);
      }
      return out;
    },
    relicChoices(run, n) {
      const act = run.map.act;
      /* Reliquias elegibles: no repetidas, disponibles en este acto (tier) y con sus requisitos (p. ej. sobres de personaje).
       * Peso uniforme por defecto; weight lo ajusta por reliquia. */
      const hasChar = Object.values(PACKS).some(p => p.type === 'character');
      const pool = Object.values(RELICS).filter(r => !r.starter && !run.relics.includes(r.id) && r.tier <= act + 2 && (r.needs !== 'characterPack' || hasChar)), out = [];
      for (let k = 0; k < n; k++) { const cand = pool.filter(r => !out.includes(r.id)); if (!cand.length) break; out.push(Run.weighted(run, cand, r => r.weight == null ? 1 : r.weight).id); }
      return out;
    },
    gainRelic(run, id) {
      if (run.relics.includes(id)) return;
      run.relics.push(id);
      const r = RELICS[id].run;
      if (r && r.hearts) { run.heartsMax += r.hearts; run.hearts = run.heartsMax; }
      if (run.shop && RELICS[id].shop && RELICS[id].shop.characterPack) Run.syncShopPacks(run);
    },
    /* La carta ganada entra directa al mazo si hay hueco y no supera las 4 copias. */
    gainCard(run, id) {
      const e = Run.addCard(run, id);
      if (Run.deckCount(run) < run.deckSize && Run.inDeck(run, id) < COPIES) run.deck.push(e.k);
      return e;
    },
    takeCard(run, id) { const o = run.offer; if (!o || o.tookCard || !o.cards.includes(id)) return false; o.tookCard = true; o.takenCard = id; Run.gainCard(run, id); return true; },
    takeRelic(run, id) { const o = run.offer; if (!o || o.tookRelic || !o.relics || !o.relics.includes(id)) return false; o.tookRelic = true; o.takenRelic = id; Run.gainRelic(run, id); return true; },
    /* Sobre genérico de cada victoria: uno de los sobres no personales, con preferencia por los colores del mazo. */
    genericPack(run) {
      const col = Run.deckColors(run), list = Object.values(PACKS).filter(p => !p.personal && packLists(p).common.length + packLists(p).rare.length >= p.size);
      const p = Run.weighted(run, list, x => (x.alwaysInShop ? 2 : 1) * ((x.el || '').split('').some(e => col[e]) ? 3 : 1));
      return p ? p.id : null;
    },
    /* Ruleta de premio: una tira de cartas del mazo del rival vencido; la ganadora se adjudica ya (la interfaz solo la anima). */
    spin(run, foe) {
      let pool = [...new Set((foe.deck || []).filter(id => CARDS[id] && collectible(CARDS[id])))];
      if (pool.length < 3) pool = pool.concat(Run.cardChoices(run, 6 - pool.length, 0, pool));
      if (!pool.length) return null;
      const cards = []; Run.shuffle(run, pool);
      for (let i = 0; i < SPIN_SLOTS; i++) cards.push(pool[i % pool.length]);
      const win = Run.weighted(run, cards.map((_, i) => i), i => [0, 5, 3, 1.5][CARDS[cards[i]].r] || 1);
      Run.gainCard(run, cards[win]);
      return { cards, win, foe: foe.name, seen: false };
    },
    /* Tras el botín: se cierra el nodo y, si la ruta lo prometía, se abre su tienda bonus. */
    finishReward(run) {
      const o = run.offer, focus = o && o.focus && MR.FOCUS[o.focus] ? o.focus : null;
      Run.leave(run);
      if (focus && run.state === 'map') { run.shop = Run.genShop(run, focus); run.state = 'shop'; }
    },
    /* La tienda de la etapa está siempre disponible desde el mapa; se renueva al completar el siguiente nodo. */
    openShop(run) {
      if (run.state !== 'map') return false;
      if (!run.shop || (run.shop.packAct != null && run.shop.packAct !== run.map.act)) run.shop = Run.genShop(run);
      Run.syncShopPacks(run);
      run.state = 'shop'; return true;
    },
    closeShop(run) {
      const n = run.node && Run.node(run, run.node);
      if (n && n.type === 'shop') return Run.leave(run);
      run.state = 'map';
    },
    takePack(run) { const o = run.offer; if (!o || o.tookPack || !o.pack) return false; o.tookPack = true; Run.grantPack(run, o.pack); return true; },

    /* ── tienda: 3 sueltas afines al mazo + 1 general + 1 respuesta garantizada, 3 sobres y 2 reliquias ── */
    /* Tienda de la etapa. Sin focus: 3 sueltas afines + 1 general + 1 respuesta garantizada.
     * Con focus (tienda bonus de la ruta ganada): 6 sueltas del enfoque elegido.
     * Siempre: 3 sobres y 2 reliquias. Se reserva el sobre propio en la primera tienda del acto o con la reliquia. */
    cardPrice(id) { return CARDS[id].mythic ? PRICE.mythic : PRICE[CARDS[id].r]; },
    genShop(run, focus, options) {
      options = options || {};
      const price = id => Run.cardPrice(id) + Run.int(run, 3) - 1, rw = Run.rarityWeights(run, 0);
      const eligible = Object.values(CARDS).filter(d => collectible(d) && !d.exclusive && Run.owned(run, d.id) < COPIES);
      const any = eligible.filter(d => d.type !== 'land');
      let ids = [], tags = [];
      if (options.randomSingles) {
        const identity = d => (d.name || d.id).split(/\s*\/\/\s*/)[0].trim().toLowerCase();
        const previous = new Set((options.excludeCards || []).map(id => CARDS[id]).filter(Boolean).map(identity));
        const fresh = eligible.filter(d => !previous.has(identity(d)));
        // A reroll is a general offer. Never carry over the route's tribal bonus.
        const pool = new Set(fresh.map(identity)).size >= 5 ? fresh : eligible;
        while (ids.length < 5) {
          const seen = new Set(ids.map(id => identity(CARDS[id])));
          const d = Run.weighted(run, pool.filter(d => !seen.has(identity(d))), d => rw[d.r - 1]);
          if (!d) break; ids.push(d.id); tags.push('');
        }
      } else if (focus && MR.FOCUS[focus]) {
        const pool = MR.focusCards(focus).map(id => CARDS[id]).filter(d => Run.owned(run, d.id) < COPIES);
        while (ids.length < 6) {
          const d = Run.weighted(run, pool.filter(x => !ids.includes(x.id)), x => rw[Math.max(0, x.r - 1)] * (Run.affinity(run, x) > 0 ? 2 : 1));
          if (!d) break; ids.push(d.id); tags.push('bonus');
        }
        for (const id of Run.cardChoices(run, 6 - ids.length, 0, ids)) { ids.push(id); tags.push('afín'); }
      } else {
        ids = Run.cardChoices(run, 3, 0); tags = ids.map(() => 'afín');
        const general = Run.weighted(run, any.filter(d => !ids.includes(d.id)), d => rw[d.r - 1]); if (general) { ids.push(general.id); tags.push(''); }
        const answers = Run.pool(run).filter(x => isRemoval(x.d) && !ids.includes(x.d.id));
        const answer = Run.weighted(run, answers.length ? answers : any.filter(d => isRemoval(d) && !ids.includes(d.id)).map(d => ({ d, w: 1 })), x => x.w * rw[x.d.r - 1]);
        if (answer) { ids.push(answer.d.id); tags.push('respuesta'); }
      }
      const mine = Run.personalPack(run), act = run.map.act;
      const first = !options.randomSingles && run.giftAct !== act;
      if (first) run.giftAct = act;
      // El resto de huecos se reparte entre sobres de expansión y de color.
      const personalOffer = first || Run.hasShopRelic(run, 'characterPack') ? mine : null;
      const packs = personalOffer ? [personalOffer] : [], exp = Run.shopPacks('exp'), mono = Run.shopPacks('mono');
      while (packs.length < 3) {
        const a = exp.filter(id => !packs.includes(id)), b = mono.filter(id => !packs.includes(id));
        const list = Run.rnd(run) < 0.7 ? (a.length ? a : b) : (b.length ? b : a); if (!list.length) break;
        packs.push(list[Run.int(run, list.length)]);
      }
      return {
        focus: !options.randomSingles && focus && MR.FOCUS[focus] ? focus : null,
        randomSingles: !!options.randomSingles,
        cards: ids.map((id, i) => ({ id, price: price(id), sold: false, tag: tags[i] || '' })),
        packs: packs.filter(id => PACKS[id]).map(id => ({ id, price: PACKS[id].price, sold: false })),
        relics: Run.relicChoices(run, 2).map(id => ({ id, price: RELICS[id].price || RELIC_PRICE + (RELICS[id].tier - 1) * 30, sold: false })),
        economyVersion: MR.ECONOMY.version, rerolls: 0, packAct: act, personalOffer
      };
    },
    /* Refrescar renueva las singles, sin el bonus de victoria. Las reliquias bloqueadas se conservan. */
    /* Sobres que puede ofrecer la tienda: 'exp' = sobres C de personaje (o expansiones), 'mono' = monocolor. */
    shopPacks(kind) {
      if (kind === 'mono') return Object.values(PACKS).filter(p => p && p.mono).map(p => p.id);
      const exp = Object.values(PACKS).filter(p => p && p.alwaysInShop && !p.mono).map(p => p.id);
      return exp.length ? exp : Object.values(PACKS).filter(p => p && !p.mono && (p.personal || p.type === 'character')).map(p => p.id);
    },
    hasShopRelic(run, key) { return run.relics.some(r => RELICS[r] && RELICS[r].shop && RELICS[r].shop[key]); },
    syncShopPacks(run) {
      const shop = run.shop, mine = Run.personalPack(run), act = run.map.act;
      shop.packs ||= [];
      const isPersonal = it => PACKS[it.id]?.personal || PACKS[it.id]?.type === 'character';
      if (shop.packAct == null) {
        // Las tiendas antiguas solo marcaban el acto en la expedición.
        shop.packAct = act;
        const first = !shop.rerolls && (run.giftAct !== act || shop.packs.some(isPersonal));
        if (first) run.giftAct = act;
        shop.personalOffer = first ? mine : null;
      }
      if (Run.hasShopRelic(run, 'characterPack')) shop.personalOffer = mine;
      if (!shop.personalOffer || !PACKS[mine] || shop.packs.some(it => it.id === mine)) return;
      const slot = shop.packs.findIndex(it => !it.sold && isPersonal(it));
      const replacement = { id: mine, price: PACKS[mine].price, sold: false };
      if (slot >= 0) shop.packs[slot] = replacement;
      else if (shop.packs.length < 3) shop.packs.push(replacement);
      else {
        const lastOpen = shop.packs.map(it => !it.sold).lastIndexOf(true);
        if (lastOpen >= 0) shop.packs[lastOpen] = replacement;
      }
    },
    rerollPrice(run) { const n = (run.shop && run.shop.rerolls) || 0; return n < MR.ECONOMY.rerolls.length ? MR.ECONOMY.rerolls[n] : Math.min(80, 60 + 10 * (n - MR.ECONOMY.rerolls.length + 1)); },
    reroll(run) {
      const old = run.shop, price = Run.rerollPrice(run);
      if (run.state !== 'shop' || !old || run.gold < price) return false;
      const kept = old.relics.filter(it => it.locked && !it.sold);
      const next = Run.genShop(run, null, { randomSingles:true, excludeCards:old.cards.map(it=>it.id) });
      next.relics = kept.concat(next.relics.filter(it => !kept.some(k => k.id === it.id))).slice(0, Math.max(2, kept.length));
      next.rerolls = (old.rerolls || 0) + 1;
      run.gold -= price; run.shop = next;
      return true;
    },
    lockRelic(run, idx) { const it = run.shop && run.shop.relics[idx]; if (!it || it.sold) return false; it.locked = !it.locked; return true; },
    buy(run, kind, idx) {
      const it = run.shop && run.shop[kind] && run.shop[kind][idx];
      if (!it || it.sold || run.gold < it.price) return false;
      run.gold -= it.price; it.sold = true;
      if (kind === 'cards') {
        Run.gainCard(run, it.id);
        /* Dos por uno: una carta extra aleatoria del mismo conjunto que las cartas sueltas; se guarda junto a la compra */
        if (Run.hasShopRelic(run, 'extraCard') && !it.extra) { const extra = Run.cardChoices(run, 1, 0, [it.id])[0]; if (extra) { Run.gainCard(run, extra); it.extra = extra; run.shop.lastExtra = extra; } }
      } else if (kind === 'packs') Run.grantPack(run, it.id); else Run.gainRelic(run, it.id);
      return true;
    },
    rest(run, choice) {
      if (run.state !== 'rest') return false;
      if (choice === 'heal') { run.hearts = Math.min(run.heartsMax, run.hearts + 1); Run.leave(run); }
      else { run.offer = { gold: 0, grew: 0, cards: Run.cardChoices(run, 3, 1), relics: null, pack: null, tookCard: false, tookRelic: false, tookPack: false, study: true }; run.state = 'reward'; }
      return true;
    }
  };

  MR.Run = Run;
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
