/* Mana Rogue — registro de contenido.
 *
 * Este archivo NO contiene cartas: define los catálogos y la API MR.add.* con la que los archivos
 * de assets/content/ incorporan cartas, reliquias, personajes, sobres y actos, uno a uno.
 * MR.validate() revisa todo el contenido cargado y devuelve la lista de errores (vacía = correcto).
 * Guía completa: GUIA-INCORPORACION.md
 *
 * ── Carta ──────────────────────────────────────────────────────────────────────────────
 *   MR.add.card(id, nombre, tipo, coste, { … })
 *   tipo   'creature' | 'sorcery' | 'instant' | 'enchantment'   (tierras: MR.add.land; fichas: MR.add.token)
 *   coste  p. ej. '2VV' (número = genérico, letras = elemento S M N F V)
 *   p, t   fuerza y resistencia          sub  subtipo (tribu)
 *   kw     palabras clave (ver KW)       r    rareza 1 común · 2 poco común · 3 rara
 *   g      glifo de la ilustración       img  ilustración opcional ('art/cartas/x.jpg')
 *   tx     texto de reglas visible (debe describir lo que hacen los campos de abajo)
 *   tg     objetivos: 'c' criatura · 'own' tuya · 'opp' rival · 'any' criatura o jugador ·
 *          'grave' criatura de tu cementerio · {s:'opp',minP:4} con filtro · [a, b] dos objetivos
 *   fx     efecto del hechizo            etb  al entrar          dies  al morir
 *   atk    al atacar                     hit  al dañar al rival  upkeep / end
 *   allyEtb / allyDies {f,ops,self}      onCast {ops} (al lanzar un hechizo que no sea criatura)
 *   st     estáticas: anthem {f,p,t,kw} · counterBonus · etbCounter {f,n}
 *   less   {n, f} cuesta n menos si el primer objetivo cumple el filtro f
 *
 * ── Operaciones (campo k) ──────────────────────────────────────────────────────────────
 *   dmg gain lose drain draw discard mill destroy bounce pump ctr token summon conjure fight
 *   raise reanim look ramp tap edict
 *   w = a quién: t · t2 (objetivos) · self · it (la que disparó) · you · opp · own · ownOther ·
 *                opps · all · rndOpp
 *   Filtros f: { sub, token, other, attacking }
 */
(function (MR) {
  'use strict';

  const ELEMENTS = {
    S: { name: 'Blanco', color: '#f2d27a', basic: 'mtg_plains' },
    M: { name: 'Azul', color: '#62b6ff', basic: 'mtg_island' },
    N: { name: 'Negro', color: '#b48cf2', basic: 'mtg_swamp' },
    F: { name: 'Rojo', color: '#ff7a55', basic: 'mtg_mountain' },
    V: { name: 'Verde', color: '#7fd66b', basic: 'mtg_forest' }
  };
  const ELS = 'SMNFV';
  const BASIC = {}; for (const e of ELS) BASIC[e] = ELEMENTS[e].basic;

  const KW = {
    indestructible: { n: 'Indestructible', i: '🛡️', d: 'El daño letal y destruir no la destruyen; resistencia 0 y sacrificios siguen aplicándose.' },
    double: { n: 'Daña dos veces', i: '⚔️', d: 'Hace daño en el paso de primer golpe y en el normal.' },
    flash: { n: 'Destello', i: '✨', d: 'Puede lanzarse en las ventanas de instantáneos del prototipo.' },
    hexproof: { n: 'Antimaleficio', i: '🔒', d: 'Tus oponentes no pueden hacerle objetivo.' },
    cantblock: { n: 'No bloquea', i: '🚫', d: 'Esta criatura no puede bloquear.' },
    mustattack: { n: 'Debe atacar', i: '⚔️', d: 'Ataca cada combate si puede.' },
    flying: { n: 'Vuela', i: '🕊️', d: 'Solo pueden bloquearla criaturas con Vuela o Alcance.' },
    reach: { n: 'Alcance', i: '🏹', d: 'Puede bloquear criaturas con Vuela.' },
    skulk: { n: 'Escurridizo', i: '◈', d: 'Las criaturas con mayor fuerza no pueden bloquearla.' },
    haste: { n: 'Prisa', i: '⚡', d: 'Puede atacar el turno en que entra.' },
    trample: { n: 'Arrolla', i: '🐾', d: 'El daño sobrante al bloqueador pasa al jugador.' },
    vigilance: { n: 'Vigilancia', i: '👁️', d: 'Atacar no la gira.' },
    lifelink: { n: 'Vínculo vital', i: '❤️', d: 'El daño que hace también te cura.' },
    deathtouch: { n: 'Toque mortal', i: '☠️', d: 'Cualquier daño que haga a una criatura la destruye.' },
    first: { n: 'Primer golpe', i: '🗡️', d: 'Hace su daño de combate antes que las demás.' },
    defender: { n: 'Defensor', i: '🏰', d: 'No puede atacar.' },
    menace: { n: 'Amenaza', i: '‼️', d: 'Solo puede ser bloqueada por dos o más criaturas.' },
    unblockable: { n: 'Escurridiza', i: '👻', d: 'No puede ser bloqueada.' },
    decay: { n: 'Efímera', i: '⌛', d: 'No puede bloquear. Si ataca, se sacrifica al final del combate.' },
    undying: { n: 'Resiliencia', i: '↩️', d: 'Si muere sin contadores +1/+1, regresa con un contador +1/+1.' },
    afflict: { n: 'Afligir 3', i: '💀', d: 'Cuando es bloqueada, el jugador defensor pierde 3 vidas por cada instancia de afligir 3.' },
    evolve: { n: 'Evolucionar', i: '🌱', d: 'Cuando otra criatura tuya entra con mayor fuerza o resistencia, recibe un contador +1/+1 si la comparación sigue cumpliéndose al resolver.' }
  };
  const OPS = ['dmg', 'gain', 'lose', 'drain', 'draw', 'discard', 'mill', 'destroy', 'bounce', 'pump', 'ctr', 'token', 'summon', 'conjure', 'fight', 'raise', 'reanim', 'look', 'ramp', 'tap', 'edict', 'basic_search', 'discover', 'pantlaza', 'ancestry', 'itzquinth', 'exile_link', 'evolve', 'archghoul', 'undying', 'endless_ranks', 'grimgrin_attack', 'necro_copy', 'monarch_return', 'col', 'b1', 'b2', 'mech', 'tribal', 'revision', 'vamp53', 'zombi54'];
  const WHO = ['t', 't2', 'self', 'it', 'you', 'opp', 'own', 'ownOther', 'opps', 'all', 'rndOpp'];
  const TYPES = ['land', 'creature', 'sorcery', 'instant', 'enchantment', 'artifact'];
  const NODES = ['duel', 'elite', 'shop', 'rest', 'treasure'];

  /* Catálogos. STARTERS, FOES y BOSSES son vistas de CHARACTERS (jugables, rivales, jefes por acto). */
  const CARDS = {}, RELICS = {}, CHARACTERS = {}, PACKS = {}, FOCUS = {}, STARTERS = {}, FOES = {}, BOSSES = [], ACTS = [];
  const FOCUS_KEYS = ['type', 'sub', 'el', 'kw', 'op', 'removal', 'minMv', 'maxMv', 'r'], FOCUS_MIN = 3;
  const dupes = [];
  const put = (cat, name, id, d) => { if (cat[id]) dupes.push(`${name} «${id}» está definido dos veces`); cat[id] = d; return d; };

  const add = {
    card(id, name, type, cost, o) {
      const d = Object.assign({ id, name, type, cost: cost || '', r: 1 }, o || {});
      if (d.el == null) d.el = [...new Set(d.cost.replace(/[0-9\[\]]/g, '').split(''))].join('');
      if (type === 'creature') d.kw = d.kw || [];
      return put(CARDS, 'La carta', id, d);
    },
    land(id, name, el, g, o) { return add.card(id, name, 'land', '', Object.assign({ el, g, r: 1 }, o || {})); },
    token(id, name, el, sub, p, t, g, kw) { return add.card(id, name, 'creature', '', { el, sub, p, t, g, kw: kw || [], r: 0, token: true }); },
    relic(id, name, g, tx, o) { return put(RELICS, 'La reliquia', id, Object.assign({ id, name, g, tx, tier: 1 }, o || {})); },
    /* Personaje: jugable (playable), rival (tiers) y/o jefe (boss:{act,life,relics}). */
    character(id, o) {
      const d = put(CHARACTERS, 'El personaje', id, Object.assign({ id, g: '👤', img: '', el: '' }, o));
      if (d.playable) STARTERS[id] = d;
      if (d.tiers) { d.t = d.tiers; FOES[id] = d; }
      if (d.boss) BOSSES[d.boss.act] = Object.assign(d, { life: d.boss.life, relics: d.boss.relics || [], title: d.boss.title || 'Jefe' });
      return d;
    },
    /* Sobre: common/rare son listas de ids; auto:{el,sub} las rellena solas con las cartas que encajen. */
    pack(id, o) { return put(PACKS, 'El sobre', id, Object.assign({ id, g: '🎴', img: '', size: 5, price: (MR.ECONOMY && MR.ECONOMY.packPrice) || 28, common: [], rare: [] }, o)); },
    /* Sobre de expansión (B2, B3…): une cada carta generada con sus reglas (MR.<CODE>_RULES o MR.RULES por rulesKey),
     * marca set/<code>Member, señala como pendientes (pending) las que no tienen reglas o conservan {todo} y crea el
     * sobre pk_<code> con 5 comunes + 2 poco comunes + 1 rara/mítica (mítica con peso 0,5). Lo genera
     * tools/generar_sobre.py; o sobrescribe cualquier opción del sobre. */
    set(code, list, o) {
      const low = code.toLowerCase(), R = Object.assign({}, MR.RULES || {}, MR[code + '_RULES'] || {}), ids = [];
      for (const d of list) {
        const rules = R[d.rulesKey] || {}, card = Object.assign({}, d, rules, { set: code, [low + 'Member']: true }, o && o.character ? { exclusive: code } : {});
        delete card.todo; if (d.back) card.back = Object.assign({}, d.back, rules.back || {});
        const fx = Object.assign({}, rules.b2 || {}, rules.mech || {});
        if (d.x) card.mech = Object.assign({}, rules.mech || {}, rules.mech && rules.mech.x != null ? {} : { x: { counters: d.type === 'creature' && !fx.noXCounters, times: d.xTimes || 1 } });
        if (fx.modes) { card.col = Object.assign({}, rules.col || {}, { modes: fx.modes.map(m => ({ label: m.label, target: m.tg, score: m.score || 5 })) }); card.fx = [{ k: 'mech', a: 'mode' }]; }
        if ((!R[d.rulesKey] || rules.todo) && !/^Sin habilidades/.test(d.tx || '')) card.pending = true;
        add.card(d.id, d.name, d.type, d.cost, card); ids.push(d.id);
        /* cara B de una carta que se transforma: carta propia <id>__b (no coleccionable); sus reglas van en rules.back */
        if (d.back && !d.back.adventure) { const b = d.back, br = rules.back || {};
          add.card(d.id + '__b', d.name + ' · B', b.type, b.cost || '', Object.assign({ backOf: d.id, set: code, r: 0, el: b.el || d.el, g: d.g, p: b.p, t: b.t, types: b.types, sub: b.sub, legendary: b.legendary, cardTypes: b.cardTypes, tx: d.tx, displayName: d.displayName + ' · B', imageKey: d.imageKey + '__b', faceImage: d.faceImage.replace('.svg', '__b.svg'), img: d.img.replace('.svg', '__b.svg'), faceKind: 'placeholder' }, br)); }
      }
      const L = list.map(d => CARDS[d.id]);
      /* Sobre de personaje (C1…): o.character = id de la carta del personaje. Sus cartas son exclusivas: solo salen en su sobre
       * o como recompensa al vencer a ese personaje; no entran en monocolor, tienda ni sobres genéricos. */
      const ch = o && o.character, opts = Object.assign({}, o || {}); delete opts.packId; delete opts.character;
      return add.pack(o && o.packId ? o.packId : 'pk_' + low, Object.assign({ name: code, sub: `Sobre ${code} · ${list.length} cartas · 8 por apertura`, g: '🃏', el: 'SMNFV', size: 8, price: (MR.ECONOMY && MR.ECONOMY.packPrice) || 28, alwaysInShop: !ch, set: code,
        slots: [['common', 5], ['uncommon', 2], ['premium', 1]], mythicWeight: 0.5, common: L.filter(d => d.r < 3).map(d => d.id), rare: L.filter(d => d.r === 3).map(d => d.id) },
        ch ? { personal: true, type: 'character', characterCardId: ch, exclusive: true, sub: `Sobre de personaje ${code} · ${list.length} cartas · 8 por apertura` } : {}, opts));
    },
    /* Tienda bonus: un enfoque de género. f es el filtro de cartas (ver focusMatch). */
    focus(id, o) { return put(FOCUS, 'La tienda bonus', id, Object.assign({ id, g: '🛒', tx: '', f: {} }, o)); },
    act(o) { ACTS.push(Object.assign({ tier: ACTS.length, life: 20, eliteLife: 24, foes: [], elites: [], eliteRelics: [] }, o)); return o; }
  };

  const expand = list => list.flatMap(([id, n]) => Array(n).fill(id));
  const hasCardType = (d, type) => !!d && (d.type === type || (d.cardTypes || []).includes(type));
  const hasSubtype = (d, sub) => (d.types || [d.sub]).includes(sub);
  /* Coste: número genérico y letras de color; [SM] es un símbolo híbrido (se paga con S o con M) y en c aparece como ['S','M']. */
  function parseCost(cost) {
    cost = cost || '';
    const g = +(cost.match(/^[0-9]+/) || [0])[0], c = [];
    for (const m of cost.replace(/^[0-9]+/, '').matchAll(/\[([A-Z]+)\]|([A-Z])/g)) c.push(m[1] ? m[1].split('') : m[2]);
    return { g, c, mv: g + c.length };
  }
  const mv = id => CARDS[id].manaValue ?? parseCost(CARDS[id].cost).mv;
  // La rareza puede depender del sobre sin duplicar reglas ni alterar otros catálogos.
  const packRarity = (p,id) => { const d=CARDS[id]||{},v=p&&p.rarities&&p.rarities[id]; return v?{r:{C:1,U:2,R:3,M:3}[v],mythic:v==='M'}:{r:d.r,mythic:!!d.mythic}; };
  const collectible = d => d.r > 0 && !d.token && !d.basic;
  /* ¿Es una respuesta (quita o neutraliza una criatura rival)? La tienda garantiza una. */
  const isRemoval = d => [].concat(d.fx || [], d.type === 'creature' ? d.etb || [] : []).some(o => o.k === 'destroy' || o.k === 'fight' || o.k === 'edict' || ((o.k === 'dmg' || o.k === 'bounce') && (o.w === 't' || o.w === 'opps')));

  /* ¿Encaja una carta en el filtro de una tienda bonus? Todos los campos presentes deben cumplirse.
   *   type / sub / el / kw / r : valor o lista de valores     op: operación (o lista) que la carta usa en cualquier efecto
   *   removal: true            : es una respuesta             minMv / maxMv: coste total mínimo o máximo */
  const allOps = d => [].concat(d.fx || [], d.etb || [], d.dies || [], d.atk || [], d.hit || [], d.upkeep || [], d.end || [], (d.allyEtb || {}).ops || [], (d.allyDies || {}).ops || [], (d.onCast || {}).ops || []);
  function focusMatch(f, d) {
    const any = (want, has) => [].concat(want).some(x => [].concat(has).includes(x));
    if (f.type && ![].concat(f.type).some(type => hasCardType(d, type))) return false;
    if (f.sub && !any(f.sub, (d.sub || '').split(/[ ,·]+/).concat(d.sub || ''))) return false;
    if (f.el && !any(f.el, (d.el || '').split(''))) return false;
    if (f.kw && !any(f.kw, d.kw || [])) return false;
    if (f.r && !any(f.r, d.r)) return false;
    if (f.op && !any(f.op, allOps(d).map(o => o.k))) return false;
    if (f.removal && !isRemoval(d)) return false;
    const m = parseCost(d.cost).mv;
    if (f.minMv != null && m < f.minMv) return false;
    if (f.maxMv != null && m > f.maxMv) return false;
    return true;
  }
  const focusCards = id => Object.values(CARDS).filter(d => collectible(d) && !d.exclusive && focusMatch(FOCUS[id].f, d)).map(d => d.id);
  /* Una tienda bonus solo se ofrece cuando hay al menos FOCUS_MIN cartas que encajan (así se pueden dejar preparadas). */
  const activeFocus = () => Object.keys(FOCUS).filter(id => focusCards(id).length >= FOCUS_MIN);

  /* Contenido de un sobre ya resuelto: { common:[ids], rare:[ids] } sin repetidos ni cartas inexistentes. */
  /* names: lista de nombres de carta. Cada nombre que exista como carta coleccionable entra solo en el sobre
   * (r1 → common, r2-3 → rare); los que aún no existen quedan pendientes (packPending). */
  const byName = name => { const ds = Object.values(CARDS).filter(d => collectible(d) && d.name.toLowerCase() === name.toLowerCase()); return (ds.find(d => d.id.startsWith('col_')) || ds[0] || null); };
  const packPending = p => (p.names || []).filter(n => !byName(n));
  function packLists(p) {
    let common = (p.common || []).slice(), rare = (p.rare || []).slice();
    for (const n of p.names || []) { const d = (p.b1Printings || []).map(id=>CARDS[id]).find(d=>d && d.name===n) || byName(n); if (d && !common.includes(d.id) && !rare.includes(d.id)) (d.r >= 2 ? rare : common).push(d.id); }
    if (p.auto) for (const d of Object.values(CARDS)) {
      if (!collectible(d) || common.includes(d.id) || rare.includes(d.id)) continue;
      if (d.set && p.set !== d.set) continue;   // los sobres de expansión (B2, B3…) no se mezclan en los sobres automáticos
      if (p.auto.el != null && !(d.el.length && d.el.split('').every(e => p.auto.el.includes(e)))) continue;
      if (p.auto.sub && !MR.hasSubtype(d, p.auto.sub)) continue;
      if (p.auto.type && d.type !== p.auto.type) continue;
      (d.r >= 2 ? rare : common).push(d.id);
    }
    const uniq = l => [...new Set(l)].filter(id => CARDS[id]);
    rare = uniq(rare); common = uniq(common).filter(id => !rare.includes(id));
    return { common, rare };
  }

  /* ── validador: se ejecuta en las pruebas, en tools/validar.cjs y al arrancar la app ── */
  function validate() {
    const E = dupes.slice(), err = m => E.push(m);
    const checkOps = (where, ops) => {
      if (ops == null) return;
      if (!Array.isArray(ops)) return err(`${where}: las operaciones deben ser una lista [ {k:…}, … ]`);
      ops.forEach((o, i) => {
        if (!OPS.includes(o.k)) err(`${where}: operación desconocida «${o.k}»`);
        if (o.w && !WHO.includes(o.w)) err(`${where}: destinatario desconocido w:«${o.w}»`);
        if (['token', 'summon', 'conjure'].includes(o.k) && !CARDS[o.id]) err(`${where}: crea la carta inexistente «${o.id}»`);
        if (['dmg', 'gain', 'lose', 'drain', 'mill', 'ctr', 'token', 'look', 'discard'].includes(o.k) && !Number.isInteger(o.n) && o.n !== 'X' && !(o.n && typeof o.n === 'object')) err(`${where}: «${o.k}» necesita n entero, 'X' o una cantidad dinámica ({count:…}, {counters:true}…)`);
        if (o.k === 'look' && i !== ops.length - 1) err(`${where}: «look» debe ser la última operación`);
        for (const k of o.kw || []) if (!KW[k]) err(`${where}: palabra clave desconocida «${k}»`);
      });
    };
    const checkHooks = (where, d) => {
      for (const h of ['fx', 'etb', 'dies', 'atk', 'hit', 'onPlayerDamage', 'upkeep', 'end', 'start', 'onGain', 'onDraw']) checkOps(`${where}.${h}`, d[h]);
      for (const h of ['allyEtb', 'allyDies', 'allyHit', 'onCast']) if (d[h]) checkOps(`${where}.${h}`, d[h].ops);
      const a = d.st && d.st.anthem; if (a) for (const k of a.kw || []) if (!KW[k]) err(`${where}: palabra clave desconocida «${k}»`);
    };
    const checkDeck = (where, list, size) => {
      if (!Array.isArray(list)) return err(`${where}: falta la lista de mazo`);
      const n = {};
      for (const [id, k] of list) { if (!CARDS[id]) { err(`${where}: carta inexistente «${id}»`); continue; } if (CARDS[id].token) err(`${where}: «${id}» es una ficha`); n[id] = (n[id] || 0) + k; }
      for (const id of Object.keys(n)) if (!CARDS[id].basic && n[id] > 4) err(`${where}: más de 4 copias de «${id}»`);
      const total = Object.values(n).reduce((a, b) => a + b, 0);
      if (size && total !== size) err(`${where}: tiene ${total} cartas y debe tener ${size}`);
    };

    for (const d of Object.values(CARDS)) {
      const w = `Carta «${d.id}»`;
      if (!/^[a-z0-9_]+$/i.test(d.id)) err(`${w}: el id solo admite letras, números y _`);
      if (!d.name) err(`${w}: falta el nombre`);
      if (!TYPES.includes(d.type)) err(`${w}: tipo desconocido «${d.type}»`);
      if (!/^[0-9]*[SMNFV]*(\[[SMNFV]{2}\])*$/.test(d.cost)) err(`${w}: coste mal escrito «${d.cost}» (número, letras S M N F V y híbridos [SM])`);
      for (const e of d.el) if (!ELEMENTS[e]) err(`${w}: elemento desconocido «${e}»`);
      if (![0, 1, 2, 3].includes(d.r)) err(`${w}: rareza r debe ser 0-3`);
      if (d.mythic && d.r !== 3) err(`${w}: una mítica debe tener r: 3`);
      if (d.type === 'creature' && !(Number.isInteger(d.p) && Number.isInteger(d.t))) err(`${w}: una criatura necesita p y t enteros`);
      if ((d.type === 'sorcery' || d.type === 'instant') && !(Array.isArray(d.fx) && d.fx.length)) err(`${w}: un hechizo necesita fx`);
      if (d.type === 'land' && !d.el && !(d.mech && (d.mech.mana || d.mech.deviceMana || d.mech.fetchBasic || d.mech.noMana))) err(`${w}: una tierra necesita una habilidad de maná o una habilidad para buscar tierras`);
      for (const k of d.kw || []) if (!KW[k]) err(`${w}: palabra clave desconocida «${k}»`);
      const tg = d.tg ? (Array.isArray(d.tg) ? d.tg : [d.tg]) : [];
      for (const t of tg) if (!['graveAny', 'grave_card_any', 'perm', 'ownPerm', 'c', 'own', 'opp', 'any', 'grave', 'opp_perm', 'player', 'artifact_enchantment', 'artifact_creature', 'own_artifact_creature', 'creature_enchantment', 'c_pt4', 'nonland_perm', 'c_nonenchant', 'artifact', 'artifact_creature_land', 'grave_spell', 'grave_permanent', 'opp_creature_enchantment', 'own_artifact', 'own_artifact_token', 'enchantment', 'nonland', 'opp_artifact_creature', 'land'].includes(typeof t === 'string' ? t : t.s)) err(`${w}: objetivo desconocido`);
      const uses = [].concat(d.fx || [], d.etb || []).some(o => o.w === 't' || ['fight', 'raise', 'reanim'].includes(o.k));
      if (uses && !tg.length) err(`${w}: usa un objetivo (w:'t') pero no declara tg`);
      if (!d.faceImage && !(d.faceKind === 'card-summary' && CARDS[d.backOf])) err(`${w}: falta faceImage (imagen completa de la carta)`);
      if (!d.g && !d.img) err(`${w}: necesita un glifo g o una ilustración img`);
      checkHooks(w, d);
    }
    for (const e of ELS) if (!CARDS[BASIC[e]] || !CARDS[BASIC[e]].basic) err(`Falta la tierra básica de ${ELEMENTS[e].name} («${BASIC[e]}»)`);
    for (const d of Object.values(RELICS)) {
      const w = `Reliquia «${d.id}»`;
      if (!d.name || !d.tx) err(`${w}: falta nombre o texto`);
      if (![1, 2, 3].includes(d.tier)) err(`${w}: tier debe ser 1-3`);
      checkHooks(w, d);
    }
    for (const d of Object.values(PACKS)) {
      const w = `Sobre «${d.id}»`;
      for (const id of (d.common || []).concat(d.rare || [])) { if (!CARDS[id]) err(`${w}: carta inexistente «${id}»`); else if (!collectible(CARDS[id])) err(`${w}: «${id}» es una ficha o una tierra básica`); }
      const l = packLists(d);
      if (l.common.length + l.rare.length < d.size + 3) err(`${w}: necesita al menos ${d.size + 3} cartas distintas (tiene ${l.common.length + l.rare.length})`);
      if (!d.name) err(`${w}: falta el nombre`);
      if (d.slots) {
        if (!Array.isArray(d.slots)) err(`${w}: slots debe ser una lista [[tier, n], …]`);
        else {
          let n = 0; for (const [t, k] of d.slots) { if (!['common', 'uncommon', 'premium'].includes(t)) err(`${w}: casilla desconocida «${t}» (common, uncommon, premium)`); if (!Number.isInteger(k) || k < 1) err(`${w}: la casilla ${t} necesita un número entero`); n += k; }
          if (n !== d.size) err(`${w}: las casillas suman ${n} pero size es ${d.size}`);
          const t = { common: 0, uncommon: 0, premium: 0 }; for (const id of l.common.concat(l.rare)) t[CARDS[id].r >= 3 ? 'premium' : CARDS[id].r === 2 ? 'uncommon' : 'common']++;
          for (const [tier, k] of d.slots) if (t[tier] < k) err(`${w}: pide ${k} ${tier} pero solo tiene ${t[tier]} cartas de esa rareza`);
        }
      }
    }
    for (const d of Object.values(FOCUS)) {
      const w = `Tienda bonus «${d.id}»`;
      if (!d.name) err(`${w}: falta el nombre`);
      for (const k of Object.keys(d.f || {})) if (!FOCUS_KEYS.includes(k)) err(`${w}: campo de filtro desconocido «${k}»`);
      for (const t of [].concat((d.f || {}).type || [])) if (!TYPES.includes(t)) err(`${w}: tipo desconocido «${t}»`);
      for (const k of [].concat((d.f || {}).kw || [])) if (!KW[k]) err(`${w}: palabra clave desconocida «${k}»`);
      for (const k of [].concat((d.f || {}).op || [])) if (!OPS.includes(k)) err(`${w}: operación desconocida «${k}»`);
    }
    if (activeFocus().length < 5) err(`Hacen falta al menos 5 tiendas bonus activas (con ${FOCUS_MIN} o más cartas); hay ${activeFocus().length}`);
    for (const d of Object.values(CHARACTERS)) {
      const w = `Personaje «${d.id}»`;
      if (!d.name) err(`${w}: falta el nombre`);
      for (const e of d.el || '') if (!ELEMENTS[e]) err(`${w}: elemento desconocido «${e}»`);
      if (d.pack && !PACKS[d.pack]) err(`${w}: sobre inexistente «${d.pack}»`);
      if (d.playable) {
        if (d.deck) checkDeck(`${w} (mazo inicial)`, d.deck, 20);   // desde C1 los jugables empiezan sin mazo; el clásico se usa como mazo de rival
        if (d.relic && !RELICS[d.relic]) err(`${w}: reliquia inicial inexistente «${d.relic}»`);   // las reliquias ya no se asignan a personajes salvo configuración explícita
        if (!d.pack) err(`${w}: un personaje jugable necesita un sobre personal (pack)`);
        for (const p of d.startPacks || []) if (!PACKS[p]) err(`${w}: sobre inicial inexistente «${p}»`);
        for (const id of d.signature || []) if (!CARDS[id]) err(`${w}: carta distintiva inexistente «${id}»`);
        if (!d.path || !d.pitch) err(`${w}: faltan path (nombre de la senda) o pitch (descripción)`);
      }
      if (d.tiers) { if (d.tiers.length !== 3) err(`${w}: tiers necesita 3 niveles`); else d.tiers.forEach((t, i) => checkDeck(`${w} (nivel ${i})`, d.independentTiers ? t : d.tiers.slice(0, i + 1).flat(), 20 + 5 * i)); }
      if (d.boss) { checkDeck(`${w} (mazo de jefe)`, d.deck); for (const r of d.boss.relics || []) if (!RELICS[r]) err(`${w}: reliquia inexistente «${r}»`); }
      if (!d.playable && !d.tiers && !d.boss) err(`${w}: no es jugable, ni rival (tiers), ni jefe (boss)`);
    }
    if (!Object.keys(STARTERS).length) err('No hay ningún personaje jugable');
    if (!ACTS.length) err('No hay ningún acto');
    ACTS.forEach((a, i) => {
      const w = `Acto ${i + 1}`;
      if (!a.name) err(`${w}: falta el nombre`);
      if (!BOSSES[i]) err(`${w}: no tiene jefe (un personaje con boss:{act:${i}})`);
      if (!Array.isArray(a.rows) || !a.rows.length) err(`${w}: faltan las filas del mapa (rows)`);
      else { a.rows.forEach((r, k) => { if (r.length !== 3) err(`${w}: la fila ${k} debe tener 3 nodos`); for (const t of r) if (!NODES.includes(t)) err(`${w}: tipo de nodo desconocido «${t}»`); }); if (!a.rows[0].every(t => t === 'duel')) err(`${w}: la primera fila debe ser de duelos`); }
      for (const f of (a.foes || []).concat(a.elites || [])) if (!FOES[f]) err(`${w}: rival inexistente «${f}» (debe ser un personaje con tiers)`);
      if (!(a.foes || []).length) err(`${w}: necesita rivales (foes)`);
      if (a.rows && a.rows.flat().includes('elite') && !(a.elites || []).length) err(`${w}: hay nodos élite pero ningún rival en elites`);
      for (const r of a.eliteRelics || []) if (!RELICS[r]) err(`${w}: reliquia inexistente «${r}»`);
    });
    return E;
  }

  Object.assign(MR, { packRarity, packPending, FOCUS, FOCUS_MIN, focusMatch, focusCards, activeFocus, ELEMENTS, ELS, KW, OPS, CARDS, RELICS, CHARACTERS, PACKS, STARTERS, FOES, BOSSES, ACTS, BASIC, add, validate, expand, parseCost, mv, collectible, isRemoval, packLists, hasCardType, hasSubtype });
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
