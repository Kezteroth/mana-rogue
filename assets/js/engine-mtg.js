/* Operaciones para el demo exacto de Pantlaza. Todas las decisiones y la cola son JSON serializable.
 * No sustituye al motor de prioridad/pila completo de Magic: conserva las ventanas del prototipo. */
(function (MR) {
  'use strict';
  const { Duel, CARDS, parseCost, hasSubtype } = MR, P = Duel.prototype;
  const base = { enter: P.enter, die: P.die, bounce: P.bounce, canAttack: P.canAttack, canBlock: P.canBlock, sba: P.sba };
  const mv = id => parseCost(CARDS[id].cost).mv;
  const tribes = d => d.types || [d.sub];
  P.current = function (ref) { const c = ref && this.find(ref.uid); return c && (!ref.instance || c.instance === ref.instance) ? c : null; };

  P.enter = function (i, card, opt) {
    opt = Object.assign({}, opt); const d = CARDS[card.id], own = this.lands(i);
    if (d.tappedUnlessBasics != null) opt.tapped = own.filter(c => CARDS[c.id].basic).length < d.tappedUnlessBasics;
    if (d.tappedUnlessTypes) opt.tapped = !own.some(c => (CARDS[c.id].landTypes || []).some(t => d.tappedUnlessTypes.includes(t)));
    if (d.type === 'creature' && this.sources(1 - i).some(s => s.d.st && s.d.st.oppCreaturesTapped)) opt.tapped = true;
    const c = base.enter.call(this, i, card, opt);
    c.instance = this.s.instanceSeq = (this.s.instanceSeq || 0) + 1;
    if (d.type === 'creature') for (const e of this.creatures(i)) {
      if (e.uid === c.uid || !this.kw(e, 'evolve')) continue;
      const a = this.stats(e), b = this.stats(c);
      if (b.p > a.p || b.t > a.t) this.q.push({ pl: i, src: e, it: c, ops: [{ k: 'evolve' }], name: CARDS[e.id].name });
    }
    return c;
  };
  P.die = function (list) {
    for (const c of list) if (CARDS[c.id].type === 'creature') c.lastStats = this.stats(c);
    base.die.call(this, list);
    for (const c of list) if (!this.current(c)) this.returnLinked(c.instance || c.uid);
  };
  P.bounce = function (c) { if (CARDS[c.id].type === 'creature') c.lastStats = this.stats(c); base.bounce.call(this, c); this.returnLinked(c.instance || c.uid); };
  P.exilePermanent = function (c, src) {
    if (!src || !this.current(src) || !c || CARDS[c.id].type === 'land') return;
    const p = this.P(c.pl); if (CARDS[c.id].type === 'creature') c.lastStats = this.stats(c);
    p.field = p.field.filter(x => x.uid !== c.uid); this.leaveCombat(c.uid);
    if (!c.token) { const owner = c.owner == null ? c.pl : c.owner; this.P(owner).exile.push({ uid: c.uid, id: c.id, linked: src.instance || src.uid, owner }); }
    this.emit({ t: 'exile', uid: c.uid, id: c.id, pl: c.pl }); this.returnLinked(c.instance || c.uid);
    this.log(CARDS[c.id].name + ' queda exiliado hasta que ' + CARDS[src.id].name + ' salga del campo.');
  };
  P.returnLinked = function (uid) {
    for (let i = 0; i < 2; i++) {
      const p = this.P(i), back = (p.exile || []).filter(c => c.linked === uid);
      p.exile = (p.exile || []).filter(c => c.linked !== uid);
      for (const c of back) this.enter(i, this.mk(c.id), {});
    }
  };
  P.canAttack = function (c) { return base.canAttack.call(this, c) && this.lands(c.pl).length >= (CARDS[c.id].minCombatLands || 0); };
  P.canBlock = function (b, a) { return !!b && base.canBlock.call(this, b, a) && this.lands(b.pl).length >= (CARDS[b.id].minCombatLands || 0); };
  P.sba = function () {
    base.sba.call(this); if (this.s.winner !== null || this.s.pending) return;
    for (let i = 0; i < 2; i++) {
      const groups = {};
      for (const c of this.P(i).field) if (CARDS[c.id].legendary && !c.notLegendary) { const name=c.cpName24||CARDS[c.id].name; (groups[name] || (groups[name] = [])).push(c); }
      for (const list of Object.values(groups)) if (list.length > 1) {
        this.ask(i, 'Regla de leyendas', 'Elige qué permanente legendario conservar.', { kind: 'legend', uids: list.map(c => c.uid) }, list.map(c => ({ label: CARDS[c.id].name, id: c.id, value: c.uid, score: this.stats(c).p + this.stats(c).t }))); return;
      }
    }
  };

  /* Tierras y Lorekeeper: el maná de la criatura solo vale para hechizos Dinosaurio o habilidades activadas de una fuente Dinosaurio. */
  P.payment = function (i, cost) {
    const sources = this.lands(i).filter(c => !c.tapped);
    if (cost.dinosaurMana) for (const c of this.creatures(i)) if (CARDS[c.id].dinosaurMana && !c.tapped && (!c.sick || this.kw(c, 'haste'))) sources.push(c);
    const colors = c => this.manaColors ? this.manaColors(c) : CARDS[c.id].dinosaurMana ? 'SMNFV' : CARDS[c.id].el;
    if (sources.length < cost.g + cost.c.length) return null;
    const supply = {}; for (const l of sources) for (const e of colors(l)) supply[e] = (supply[e] || 0) + 1;
    const search = (n, used) => {
      if (n === cost.c.length) {
        const left = sources.filter(l => !used.includes(l.uid)); if (left.length < cost.g) return null;
        left.sort((a, b) => colors(a).length - colors(b).length || (supply[colors(b)[0]] || 0) - (supply[colors(a)[0]] || 0));
        return used.concat(left.slice(0, cost.g).map(l => l.uid));
      }
      const options = sources.filter(l => !used.includes(l.uid) && colors(l).includes(cost.c[n])).sort((a, b) => colors(a).length - colors(b).length);
      const seen = new Set();
      for (const c of options) { if (seen.has(c.id)) continue; seen.add(c.id); const out = search(n + 1, used.concat(c.uid)); if (out) return out; }
      return null;
    };
    return search(0, []);
  };
  P.pay = function (i, cost) { const pay = this.payment(i, cost); if (pay === null) return false; for (const uid of pay) { this.find(uid).tapped = true; this.emit({ t: 'tap', uid }); } return true; };
  P.ask = function (pl, title, text, action, choices) { this.s.pending = { type: 'choice', pl, title, text, action, choices }; };
  P.beginDiscover = function (pl, n) {
    const p = this.P(pl), skipped = []; let found = null;
    while (p.lib.length) { const c = p.lib.shift(); if (CARDS[c.id].type !== 'land' && mv(c.id) <= n) { found = c; break; } skipped.push(c); }
    this.emit({ t: 'reveal', pl, ids: skipped.concat(found ? [found] : []).map(c => c.id) });
    if (!found) { this.shuffle(skipped); p.lib.push(...skipped); this.log('Descubrir ' + n + ': no hay una carta válida.'); return; }
    this.freeChoice(pl, found, skipped, 'discover', n);
  };
  P.canCastFree = function (i, d) {
    const sp = this.specs(d); if (this.optionalTargets(d) || !sp.length) return d.type !== 'land';
    const first = this.legal(i, d, 0, []); return first.some(t => !sp[1] || this.legal(i, d, 1, [t]).length);
  };
  P.freeChoice = function (pl, card, skipped, mode, n) {
    const d = CARDS[card.id], cast = this.canCastFree(pl, d);
    this.ask(pl, mode === 'discover' ? 'Descubrir ' + n : "Descendants' Path", mode === 'discover' ? 'Lanza la carta gratis o ponla en tu mano. El resto vuelve al fondo al azar.' : 'Comparte un tipo con una criatura que controlas. El color no importa. Puedes lanzarla gratis; si no, va al fondo.',
      { kind: 'free', card, skipped, mode, n, targets: [] }, [
        { label: 'Lanzar gratis · ' + d.name, id: card.id, value: 'cast', disabled: !cast, score: cast ? 20 : -1 },
        { label: mode === 'discover' ? 'Poner en mi mano' : 'Poner en el fondo', value: 'decline', score: 1 }
      ]);
  };
  P.selectFreeTargets = function (pl, a) {
    const d = CARDS[a.card.id], slot = a.targets.length, sp = this.specs(d);
    if (!sp[slot]) { this.completeFree(pl, a, true); return; }
    const legal = this.legal(pl, d, slot, a.targets);
    if (!legal.length) { this.completeFree(pl, a, this.optionalTargets(d)); return; }
    const choices = legal.map(uid => { const c = typeof uid === 'number' ? this.find(uid) : null; return { label: c ? CARDS[c.id].name : (uid === 'P' + pl ? 'Tú' : 'Rival'), id: c && c.id, value: uid, score: c ? (c.pl === pl && slot === 0 && sp.length > 1 ? 10 + this.stats(c).p : c.pl !== pl ? 10 + this.stats(c).p : 0) : uid === 'P' + pl ? 0 : 20 }; });
    if (this.optionalTargets(d)) choices.push({ label: 'Sin objetivo', value: null, score: 0 });
    this.ask(pl, 'Objetivo · ' + d.name, 'Elige un objetivo válido para la carta lanzada gratis.', Object.assign({}, a, { kind: 'free_target' }), choices);
  };
  P.completeFree = function (pl, a, cast) {
    const p = this.P(pl); this.shuffle(a.skipped); p.lib.push(...a.skipped);
    if (!cast) { if (a.mode === 'discover') p.hand.push(a.card); else { p.lib.push(a.card); this.emit({ t: 'tobottom', pl, id: a.card.id, uid: a.card.uid }); } return; }
    const d = CARDS[a.card.id];
    this.emit({ t: 'cast', pl, uid: a.card.uid, id: a.card.id, targets: a.targets });
    this.log(d.name + ' se lanza sin pagar su coste de maná.'); this.pts(pl, d.type === 'creature' ? 'summon' : 'spell', 1, a.card.uid);
    if (d.type === 'creature' || d.type === 'enchantment' || d.type === 'artifact') this.enter(pl, a.card, { targets: a.targets });
    else { this.resolve({ pl, src: null, ops: d.fx, targets: a.targets, spell: true }); p.grave.push(a.card); }
    if (d.type !== 'creature') for (const s of this.sources(pl)) if (s.d.onCast) this.q.push({ pl, src: s.c, relic: s.relic, ops: s.d.onCast.ops, name: s.d.name });
  };
  P.extraOp = function (o, ctx) {
    const pl = ctx.pl, p = this.P(pl), live = this.current(ctx.src), src = live || ctx.src;
    if (o.k === 'exile_link') { this.exilePermanent(this.find(ctx.targets[0]), ctx.src); return; }
    if (o.k === 'evolve') {
      if (!live) return; const other = this.current(ctx.it), a = this.stats(live), b = other ? this.stats(other) : ctx.it && ctx.it.lastStats;
      if (b && (b.p > a.p || b.t > a.t)) this.addCounters(live, 1); return;
    }
    if (o.k === 'basic_search') {
      const zone = this.basicSearchZone ? this.basicSearchZone(pl) : p.lib;
      const seen = new Set(), choices = [];
      for (const c of zone) if (CARDS[c.id].basic && !seen.has(c.id)) { seen.add(c.id); choices.push({ label: CARDS[c.id].name, id: c.id, value: c.uid, score: 2 + (this.colorNeeds(pl)[CARDS[c.id].el] || 0) }); }
      choices.push({ label: 'No encontrar tierra · barajar', value: null, score: -1 });
      this.ask(pl, 'Busca una tierra básica', 'Entra girada. Después se baraja la biblioteca.', { kind: 'search' }, choices); return;
    }
    if (o.k === 'pantlaza' || o.k === 'discover') {
      if (o.k === 'pantlaza') { const used = this.s.discoverUsed || {}; if (used[src.instance || src.uid] === this.s.turn) return; }
      const it = o.k === 'pantlaza' ? ctx.it || src : src;
      const current = this.current(it), t = current ? this.stats(current).t : it && it.lastStats ? it.lastStats.t : it ? this.stats(it).t : 0;
      this.ask(pl, o.k === 'pantlaza' ? 'Pantlaza · descubrir ' + t : 'Dinosaur Egg · descubrir ' + t, o.k === 'pantlaza' ? 'Puedes descubrir o esperar a otro Dinosaurio este turno.' : 'Puedes descubrir usando la resistencia que tenía el Huevo antes de morir.', { kind: 'discover_confirm', n: t, source: o.k === 'pantlaza' ? src.instance || src.uid : null }, [{ label: 'Descubrir ' + t, value: true, score: 10 }, { label: 'No descubrir', value: false, score: 0 }]); return;
    }
    if (o.k === 'ancestry') {
      if (!p.lib.length) return;
      const c = p.lib.shift(), d = CARDS[c.id]; this.emit({ t: 'reveal', pl, ids: [c.id], reason: 'ancestry' }); this.log("Descendants' Path revela " + d.name + '.');
      if (d.type === 'creature' && this.creatures(pl).some(x => this.allTypes && this.allTypes(pl) || d.changeling || (this.creatureTypes ? this.creatureTypes(x) : tribes(CARDS[x.id])).some(t => t && (this.cardHasType ? this.cardHasType(pl,d,t) : tribes(d).includes(t))))) this.freeChoice(pl, c, [], 'path', mv(c.id));
      else { const why = d.type !== 'creature' ? 'La carta revelada no es una criatura.' : 'No comparte un tipo de criatura con una criatura que controlas. El avatar no es una criatura en el campo; el color no importa.'; this.log(why + ' ' + d.name + ' va al fondo.'); this.emit({ t: 'ancestry_miss', pl, id: c.id, why });
        this.ask(pl, "Descendants' Path · " + d.name, why + ' Va al fondo de tu biblioteca.', { kind: 'path_bottom', card: c }, [{ label: 'Enviar al fondo', id: c.id, value: 'bottom', score: 1 }]); } return;
    }
    if (o.k === 'itzquinth') {
      const can = this.payment(pl, { g: 2, c: [] }) !== null;
      this.ask(pl, 'Itzquinth · pagar {2}', 'Si pagas, eliges un Dinosaurio tuyo y otra criatura. Solo el Dinosaurio elegido hace daño.', { kind: 'itz_pay', source: ctx.src.uid }, [{ label: 'Pagar 2 manás', value: true, disabled: !can, score: this.creatures(1 - pl).length ? 10 : -1 }, { label: 'No pagar', value: false, score: 0 }]);
    }
  };
  P.itzSelect = function (pl, source, own) {
    let list = own == null ? this.creatures(pl).filter(c => this.hasType ? this.hasType(c,'Dinosaurio') : hasSubtype(CARDS[c.id], 'Dinosaurio')) : this.creatures(1 - pl).concat(this.creatures(pl)).filter(c => c.uid !== own);
    if (!list.length) return;
    this.ask(pl, 'Itzquinth · ' + (own == null ? 'tu Dinosaurio' : 'otra criatura'), own == null ? 'Elige quién hace daño.' : 'Elige quién recibe el daño.', { kind: own == null ? 'itz_own' : 'itz_other', source, own }, list.map(c => ({ label: CARDS[c.id].name, id: c.id, value: c.uid, score: own == null ? this.stats(c).p : c.pl !== pl ? 10 + this.stats(c).p : -10 })));
  };
  P.forageOptions = function (uid) {
    const src = this.find(uid); if (!src || !CARDS[src.id].forage) return [];
    const options = []; for (const p of this.s.players) for (const c of p.exile || []) if (c.linked === (src.instance || uid)) options.push({ c, cost: { g: mv(c.id), c: ['S'], dinosaurMana: true } });
    return options;
  };
  P.canActivate = function (uid) { const src = this.find(uid); return !!src && this.canInstant(src.pl) && this.forageOptions(uid).some(x => this.payment(src.pl, x.cost) !== null); };
  P.activate = function (pl, uid) {
    const src = this.find(uid); if (!src || src.pl !== pl || !this.canActivate(uid)) return false;
    this.ask(pl, 'Bronzebeak Foragers · habilidad', 'Paga X más un maná blanco. La carta exiliada va al cementerio de su propietario y ganas X vidas.', { kind: 'forage', source: uid }, this.forageOptions(uid).map(x => ({ label: CARDS[x.c.id].name + ' · X = ' + x.cost.g, id: x.c.id, value: x.c.uid, disabled: this.payment(pl, x.cost) === null, score: x.cost.g })));
    return true;
  };
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending; if (!q || q.type !== 'choice' || !Number.isInteger(index) || !q.choices[index] || q.choices[index].disabled) return false;
    const a = q.action, value = q.choices[index].value, pl = q.pl, p = this.P(pl); this.s.pending = null;
    if (a.kind === 'discover_confirm' && value) { if (a.source != null) { if (!this.s.discoverUsed) this.s.discoverUsed = {}; this.s.discoverUsed[a.source] = this.s.turn; } this.beginDiscover(pl, a.n); }
    else if (a.kind === 'free') { if (value === 'cast') this.selectFreeTargets(pl, a); else this.completeFree(pl, a, false); }
    else if (a.kind === 'free_target') { if (value == null) this.completeFree(pl, a, true); else { a.targets.push(value); this.selectFreeTargets(pl, a); } }
    else if (a.kind === 'path_bottom') { p.lib.push(a.card); this.emit({ t: 'tobottom', pl, id: a.card.id, uid: a.card.uid }); }
    else if (a.kind === 'search') { const zone = this.basicSearchZone ? this.basicSearchZone(pl) : p.lib; const k = zone.findIndex(c => c.uid === value); if (k >= 0) this.enter(pl, zone.splice(k, 1)[0], { tapped: true }); this.shuffle(zone); }
    else if (a.kind === 'itz_pay' && value) { if (!this.pay(pl, { g: 2, c: [] })) { this.s.pending = q; return false; } this.itzSelect(pl, a.source, null); }
    else if (a.kind === 'itz_own') this.itzSelect(pl, a.source, value);
    else if (a.kind === 'itz_other') { const own = this.find(a.own), other = this.find(value); if (own && other) { const n = Math.max(0, this.stats(own).p); const dealt = this.hurt(other, n, this.kw(own, 'deathtouch'), pl) || 0; if (this.kw(own, 'lifelink')) this.gain(pl, dealt); } }
    else if (a.kind === 'forage') { const x = this.forageOptions(a.source).find(x => x.c.uid === value); if (x && this.pay(pl, x.cost)) { const owner = this.P(x.c.owner); owner.exile = owner.exile.filter(c => c.uid !== value); owner.grave.push({ uid: x.c.uid, id: x.c.id }); this.gain(pl, x.cost.g); } }
    else if (a.kind === 'legend') this.die(a.uids.filter(uid => uid !== value).map(uid => this.find(uid)).filter(Boolean));
    if (!inner) this.continueAfterChoice(); return true;
  };
  P.autoChoose = function (inner) {
    const q = this.s.pending; if (!q) return false;
    let ok = false;
    if (q.type === 'pick') {
      ok = this.choose(q.ok.findIndex(Boolean), inner);
    } else {
      const options = (q.choices || []).map((c, k) => ({ c, k })).filter(x => !x.c.disabled).sort((a, b) => (b.c.score || 0) - (a.c.score || 0));
      ok = options.length ? this.chooseExtra(options[0].k, inner) : false;
    }
    if (!ok && this.s.pending === q) {
      this.s.pending = null;
      if (!inner) this.continueAfterChoice();
      return true;
    }
    return ok;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
