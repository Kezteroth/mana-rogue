/* Mana Rogue — motor de duelo.
 *
 * Independiente de la interfaz y determinista por semilla. El estado (this.s) es JSON puro, así
 * que guardar y restaurar es trivial. Cada acción pública es atómica y deja en this.fx una lista
 * de eventos ({t:'draw'|'cast'|'enter'|'dmg'|'die'|'strikes'|...}) que la interfaz anima.
 *
 * Estructura del turno (las fases avanzan solas siempre que no haya nada que decidir):
 *   inicio (enderezar, mantenimiento, robar) → main1 → combate (bloqueo → trucos → daño) → main2 → fin
 */
(function (MR) {
  'use strict';
  const { CARDS, RELICS, parseCost } = MR;
  const HAND_MAX = 7;
  const END_STAGES = MR.END_STAGES = [];

  function deckCreatureTypes(ids) {
    const counts = new Map();
    for (const id of ids) {
      const card = CARDS[id];
      if (!MR.hasCardType(card, 'creature') || card.token) continue;
      for (const type of new Set(card.types || [card.sub])) {
        if (type) counts.set(type, (counts.get(type) || 0) + 1);
      }
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
  }

  class Duel {
    /* cfg: { seed, first, players:[{name, glyph, deck:[ids], life, hand, relics:[ids], ai}] } */
    constructor(cfg) {
      this.fx = []; this.q = [];
      if (!cfg) return;
      const s = this.s = {
        v: 2, seed: (cfg.seed >>> 0) || 1, n: 1, turn: 0, first: cfg.first || 0, active: cfg.first || 0,
        rush: !!cfg.rush,
        phase: 'mulligan', step: null, winner: null, why: '', players: [], attackers: [], blocks: {}, blocked: {},
        pending: null, resume: null, log: [], mull: [0, 0], tally: [{}, {}], queue: []
      };
      this.q = s.queue;
      cfg.players.forEach(p => {
        let life = p.life || 20, hand = p.hand || 5;
        const relics = [...new Set((p.relics || []).filter(r => RELICS[r]))];   // reliquias retiradas o repetidas no cuentan
        for (const r of relics) { const d = RELICS[r]; if (d.life) life += d.life; if (d.hand) hand += d.hand; }
        let mainIds = (p.deck || []).slice();
        let landIds = Array.isArray(p.landDeck) ? p.landDeck.slice() : [];
        if (s.rush && !landIds.length) {
          // Separar tierras básicas automáticamente para rivales/mazos estándar en modo Rush sin reducir el mazo principal
          const origLen = mainIds.length;
          const basics = [], rest = [];
          for (const id of mainIds) {
            if (CARDS[id] && CARDS[id].basic) basics.push(id);
            else rest.push(id);
          }
          if (basics.length && rest.length) {
            const targetMain = Math.max(20, origLen);
            const nonLeg = rest.filter(id => !(CARDS[id] && CARDS[id].legendary));
            const srcPool = nonLeg.length ? nonLeg : rest;
            mainIds = rest.slice();
            let k = 0;
            while (mainIds.length < targetMain) mainIds.push(srcPool[k++ % srcPool.length]);
            const clamped = Math.max(20, Math.min(30, targetMain));
            const targetLands = 10 + Math.round(((clamped - 20) / 10) * 5);
            landIds = [];
            for (let j = 0; j < targetLands; j++) landIds.push(basics[j % basics.length]);
          }
        }
        s.players.push({
          name: p.name, glyph: p.glyph || '', img: p.img || '', ai: !!p.ai, life, life0: life, handSize: Math.min(HAND_MAX, hand), commander: p.commander || null,
          relics, deckCreatureTypes: deckCreatureTypes(mainIds), lib: mainIds.map(id => this.mk(id)), landLib: landIds.map(id => this.mk(id)), hand: [], grave: [], field: [], exile: [], landPlayed: false
        });
      });
      for (const p of s.players) {
        this.shuffle(p.lib);
        if (p.landLib && p.landLib.length) this.shuffle(p.landLib);
        for (let k = 0; k < p.handSize && p.lib.length; k++) p.hand.push(p.lib.shift());
      }
    }
    static restore(s) {
      if (!s || s.v !== 2) throw new Error('Guardado incompatible');
      const g = new Duel(); g.s = JSON.parse(JSON.stringify(s)); g.s.queue = g.s.queue || []; g.q = g.s.queue;
      let needsLandChoice = false;
      for (const [pl, p] of g.s.players.entries()) {
        p.exile ||= []; p.landLib ||= [];
        for (const c of p.field) {
          const tokenId = c.token && c.offspringToken && CARDS[c.id]?.offspringTokenId;
          if (!tokenId) continue;
          c.id = tokenId;
          delete c.c35BasePT;
          delete c.offspringToken;
        }
        if (p.deckCreatureTypes) continue;
        const cards = p.lib.concat(p.hand, p.grave, p.field, p.exile);
        p.deckCreatureTypes = deckCreatureTypes(cards.filter(c => !c.token && (c.owner ?? c.pl ?? pl) === pl).map(c => c.originalCardId || c.id));
        if (g.s.winner !== null) continue;
        for (const c of p.field) {
          const d = CARDS[c.id];
          if (d?.b1?.chooseType !== 'deckLand' || c.chosenType !== undefined) continue;
          g.q.push({ pl, src: c, ops: [{ k: 'b1', a: 'init' }], name: d.name });
          needsLandChoice = true;
        }
      }
      // Recover a 0.2.18 final-step choice whose continuation was never consumed.
      const oldChoice = g.s.pending && g.s.pending.action;
      const oldEndTarget = oldChoice && oldChoice.kind === 'b2_target' && oldChoice.c && oldChoice.c.src &&
        ((CARDS[oldChoice.c.src.id] || {}).mech || {}).on && CARDS[oldChoice.c.src.id].mech.on.some(t =>
          ['yourEnd','eachEnd','oppEnd'].includes(t.when) && (t.ops || []).some(o => JSON.stringify(o) === JSON.stringify(oldChoice.o)));
      const oldScorpionConnive = oldChoice && oldChoice.kind === 'av_connive' &&
        !!(g.s.avDeaths || {})[g.s.turn] && g.P(g.s.active).field.some(c => c.id === 'c1_079');
      if (g.s.b2EndPending != null && (oldEndTarget || oldScorpionConnive) && g.s.phase === 'main2' && g.s.b2EndPending === g.s.active) {
        g.s.endStep = { pl:g.s.active, turn:g.s.turn, done:['advanced-exile','advanced-end','generic-end'] };
        g.s.phase = 'end'; g.s.step = null;
      }
      delete g.s.b2EndPending;
      const interrupted = g.s.pending;
      const cast = interrupted?.action?.a;
      if (interrupted?.action?.kind === 'mech' && interrupted.action.m === 'migration26'
          && CARDS[cast?.card?.id] && !MR.mech.of(CARDS[cast.card.id]).migration26) {
        // El coste erróneo quedó guardado antes de pagar. Continúa con el hechizo real.
        g.s.pending = null;
        const hand = g.P(interrupted.pl).hand;
        if (cast.zone === 'hand') cast.card = hand.find(card => card.uid === cast.card.uid) || cast.card;
        g.launch(interrupted.pl, cast);
      }
      if (needsLandChoice && !g.s.pending) g.flush();
      return g;
    }

    /* ── utilidades ── */
    mk(id) { return { uid: this.s.n++, id }; }
    random() { const s = this.s; let t = s.seed = (s.seed + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    P(i) { return this.s.players[i]; }
    who(i) { return i === 0 ? 'Tú' : this.P(1).name; }
    log(t) { const l = this.s.log; l.push(t); if (l.length > 60) l.shift(); }
    emit(e) { this.fx.push(e); }
    takeFx() { const f = this.fx; this.fx = []; return f; }
    find(uid) { for (let i = 0; i < 2; i++) { const c = this.P(i).field.find(x => x.uid === uid); if (c) return c; } return null; }
    creatures(i) { return this.P(i).field.filter(c => CARDS[c.id].type === 'creature'); }
    lands(i) { return this.P(i).field.filter(c => CARDS[c.id].type === 'land'); }

    /* Fuentes de habilidades de un jugador: sus permanentes y sus reliquias. */
    sources(i) {
      const out = this.P(i).field.map(c => ({ d: CARDS[c.id], c }));
      for (const r of this.P(i).relics) out.push({ d: RELICS[r], c: null, relic: r });
      return out;
    }
    match(f, c, src) {
      if (!f) return true;
      const d = CARDS[c.id];
      if (d.type !== 'creature') return false;
      if (f.sub && !MR.hasSubtype(d, f.sub)) return false;
      if (f.token !== undefined && !!c.token !== f.token) return false;
      if (f.other && src && src.uid === c.uid) return false;
      if (f.attacking && !this.s.attackers.includes(c.uid)) return false;
      return true;
    }
    matchCard(f, id) {
      if (!f) return true;
      const d = CARDS[id];
      if (f.or) return f.or.some(x => this.matchCard(x, id));
      if (f.type && ![].concat(f.type).some(t => MR.hasCardType(d, t))) return false;
      if (f.sub && !MR.hasSubtype(d, f.sub)) return false;
      return true;
    }
    stats(c) {
      const d = CARDS[c.id];
      let p = d.p + c.counters + c.tp, t = d.t + c.counters + c.tt;
      for (const s of this.sources(c.pl)) { const a = s.d.st && s.d.st.anthem; if (a && this.match(a.f, c, s.c)) { p += a.p || 0; t += a.t || 0; } }
      return { p, t };
    }
    kw(c, k) {
      const d = CARDS[c.id];
      if (d.kw && d.kw.includes(k)) return true;
      if (c.tkw && c.tkw.includes(k)) return true;
      for (const s of this.sources(c.pl)) { const a = s.d.st && s.d.st.anthem; if (a && a.kw && a.kw.includes(k) && this.match(a.f, c, s.c)) return true; }
      return false;
    }
    kws(c) { return Object.keys(MR.KW).filter(k => this.kw(c, k)); }

    /* Recolector de puntos: cada acción suma a la cuenta del jugador (ver MR.POINTS). uid = de dónde sale la chispa. */
    pts(pl, kind, n, uid) {
      const s = this.s; if (!s.tally) s.tally = [{}, {}];
      if (s.phase === 'mulligan' || !(n > 0)) return;
      const rec = pl === 0 ? s.runRecords : null;
      const before = MR.pointsOf(s.tally[pl], rec).total;
      s.tally[pl][kind] = (s.tally[pl][kind] || 0) + n;
      const gained = MR.pointsOf(s.tally[pl], rec).total - before;
      if (gained > 0) this.emit({ t: 'pts', pl, kind, n: gained, uid: uid == null ? null : uid });
    }
    /* ── vida, daño, contadores ── */
    finish(w, why) {
      const s = this.s; if (s.winner !== null) return;
      s.winner = w; s.phase = 'over'; s.step = null; s.pending = null; s.resume = null; s.why = why; this.q.length = 0;
      delete s.endStep;
      this.log(w === 0 ? 'Victoria. ' + why : w === 1 ? 'Derrota. ' + why : 'Empate.');
      this.emit({ t: 'over', w });
    }
    checkLife() {
      if (this.s.winner !== null) return;
      const dead = [0, 1].filter(i => this.P(i).life <= 0);
      if (dead.length === 2) this.finish(2, 'Ambos jugadores han caído.');
      else if (dead.length) this.finish(1 - dead[0], dead[0] === 0 ? 'Tus vidas llegaron a 0.' : 'Las vidas del rival llegaron a 0.');
    }
    hit(i, n) { if (n <= 0) return; this.P(i).life -= n; this.emit({ t: 'life', pl: i, n: -n }); this.pts(1 - i, 'dmg', n); }
    gain(i, n) { if (n <= 0) return; this.P(i).life += n; this.emit({ t: 'life', pl: i, n }); this.pts(i, 'heal', n); }
    hurt(c, n, deathtouch) { if(this.replaceCreatureDamage)n=this.replaceCreatureDamage(c,n); if (n <= 0) return; c.damage += n; if (deathtouch) c.dt = true; this.emit({ t: 'dmg', uid: c.uid, n }); return n; }
    addCounters(c, n) {
      if (n > 0) for (const s of this.sources(c.pl)) { const b = s.d.st && s.d.st.counterBonus; if (b) n += b; }
      c.counters += n; this.emit({ t: 'ctr', uid: c.uid, n }); this.pts(c.pl, 'ctr', n, c.uid);
    }
    draw(i, n) {
      for (let k = 0; k < (n || 1); k++) {
        const p = this.P(i);
        if (!p.lib.length) { this.finish(1 - i, i === 0 ? 'Tu biblioteca se agotó.' : 'La biblioteca rival se agotó.'); return; }
        const c = p.lib.shift(); p.hand.push(c); this.emit({ t: 'draw', pl: i, uid: c.uid, id: c.id });
      }
    }

    /* ── zonas ── */
    enter(i, card, opt) {
      opt = opt || {};
      const d = CARDS[card.id];
      const c = { uid: card.uid, id: card.id, pl: i, tapped: !!(d.tapped || opt.tapped), sick: true, counters: opt.counters || 0, damage: 0, tp: 0, tt: 0, tkw: [], token: !!opt.token, stun: 0 };
      if (opt.riotHaste56) c.riotHaste56 = true;
      this.P(i).field.push(c);
      this.emit({ t: 'enter', uid: c.uid, pl: i, id: c.id, token: c.token });
      if (c.token) this.pts(i, 'token', 1, c.uid);
      if (d.type === 'creature') {
        let n = 0;
        for (const s of this.sources(i)) { const e = s.d.st && s.d.st.etbCounter; if (e && this.match(e.f, c, s.c)) n += e.n; }
        if (n) this.addCounters(c, n);
        for (const s of this.sources(i)) {
          const a = s.d.allyEtb;
          if (a && !(s.c && s.c.uid === c.uid) && this.match(a.f, c, s.c)) this.q.push({ pl: i, src: s.c, relic: s.relic, ops: a.ops, it: c, name: s.d.name });
        }
      }
      if (d.etb) this.q.push({ pl: i, src: c, ops: d.etb, targets: opt.targets || [], name: d.name });
      return c;
    }
    leaveCombat(uid) {
      const s = this.s;
      s.attackers = s.attackers.filter(x => x !== uid);
      for (const a of Object.keys(s.blocks)) { s.blocks[a] = s.blocks[a].filter(x => x !== uid); }
      delete s.blocks[uid];
    }
    die(list) {
      const snap = [this.sources(0), this.sources(1)];
      for (const c of list) {
        const p = this.P(c.pl), k = p.field.indexOf(c);
        if (k < 0) continue;
        p.field.splice(k, 1); this.leaveCombat(c.uid);
        const d = CARDS[c.id];
        if (!c.token) this.P(c.owner == null ? c.pl : c.owner).grave.push({ uid: c.uid, id: c.id, owner: c.owner == null ? c.pl : c.owner });
        this.emit({ t: 'die', uid: c.uid, pl: c.pl, id: c.id });
        if (CARDS[c.id].type === 'creature') this.pts(1 - c.pl, 'kill', 1, c.uid);
        this.log(`${d.name} ${d.type === 'creature' ? 'muere' : 'es destruido'}.`);
        if (d.dies) this.q.push({ pl: c.pl, src: c, ops: d.dies, name: d.name });
        if (d.type === 'creature') for (const s of snap[c.pl]) {
          const a = s.d.allyDies; if (!a) continue;
          if (s.c && s.c.uid === c.uid && !a.self) continue;
          if (this.match(a.self && s.c && s.c.uid === c.uid ? Object.assign({}, a.f, { token: undefined }) : a.f, c, null)) this.q.push({ pl: c.pl, src: s.c, relic: s.relic, ops: a.ops, it: c, name: s.d.name });
        }
      }
    }
    regenerate(c) {
      const shield = c.regen56;
      if (shield?.turn === this.s.turn && shield.remaining > 0) shield.remaining--;
      else if (c.regenShield === this.s.turn) delete c.regenShield;
      else return false;
      c.tapped = true;
      c.damage = 0;
      delete c.dt;
      this.leaveCombat(c.uid);
      this.emit({ t: 'tap', uid: c.uid });
      return true;
    }
    destroyPermanents(perms, noRegen = false) {
      const destroyed = perms.filter(c => this.current(c) && !this.kw(c, 'indestructible') && (noRegen || !this.regenerate(c)));
      if (destroyed.length) this.die(destroyed);
    }
    bounce(c) {
      const p = this.P(c.pl), k = p.field.indexOf(c); if (k < 0) return;
      p.field.splice(k, 1); this.leaveCombat(c.uid);
      if (!c.token) this.P(c.owner == null ? c.pl : c.owner).hand.push({ uid: c.uid, id: c.id, owner: c.owner == null ? c.pl : c.owner });
      this.emit({ t: 'bounce', uid: c.uid, pl: c.pl, id: c.id, token: c.token });
    }
    /* Acciones basadas en estado: criaturas con daño letal o resistencia 0. */
    sba() {
      for (let g = 0; g < 30; g++) {
        const dead = [];
        for (let i = 0; i < 2; i++) for (const c of this.creatures(i)) {
          const t = this.stats(c).t;
          if (t <= 0 || ((c.damage >= t || (c.dt && c.damage > 0)) && !this.kw(c, 'indestructible') && !this.regenerate(c))) dead.push(c);
        }
        if (!dead.length) break;
        this.die(dead);
      }
      this.checkLife();
    }
    /* Resuelve la cola de habilidades disparadas hasta vaciarla (o hasta que haya una decisión). */
    flush() {
      for (let g = 0; g < 300; g++) {
        this.sba();
        if (this.s.winner !== null) { this.q.length = 0; return; }
        if (this.s.pending) {
          if (this.P(this.s.pending.pl).ai && this.autoChoose) { if (!this.autoChoose(true)) this.s.pending = null; continue; }
          return;
        }
        if (this.offerAbilityResponse55?.(this.q[0])) continue;
        const t = this.q.shift();
        if (!t) {
          if (this.resumeAbility55?.()) continue;
          return;
        }
        this.resolve(t);
      }
    }
    resolve(t) {
      const ctx = { pl: t.pl, src: t.src, targets: t.targets || [], it: t.it, x: t.x || 0, kicked: !!t.kicked, mode: t.mode, zone: t.zone };
      if (!t.spell && !t.announced) this.emit({ t: 'trig', uid: t.src ? t.src.uid : null, relic: t.relic || null, pl: t.pl, name: t.name });
      for (let k = 0; k < t.ops.length; k++) {
        if (this.s.winner !== null) return;
        this.op(t.ops[k], ctx);
        if (this.s.pending) {
          if (k + 1 < t.ops.length) this.q.unshift(Object.assign({}, t, { ops: t.ops.slice(k + 1), announced: true }));
          return;
        }
      }
    }
    pick(w, ctx) {
      const r = { perms: [], players: [] };
      const add = x => { if (x == null) return; if (typeof x === 'string') r.players.push(+x[1]); else { const c = this.find(x); if (c) r.perms.push(c); } };
      switch (w) {
        case 't': add(ctx.targets[0]); break;
        case 't2': add(ctx.targets[1]); break;
        case 'self': if (ctx.src) add(ctx.src.uid); break;
        case 'it': if (ctx.it) add(ctx.it.uid); break;
        case 'you': r.players.push(ctx.pl); break;
        case 'opp': r.players.push(1 - ctx.pl); break;
        case 'own': r.perms = this.creatures(ctx.pl); break;
        case 'ownOther': r.perms = this.creatures(ctx.pl).filter(c => !ctx.src || c.uid !== ctx.src.uid); break;
        case 'opps': r.perms = this.creatures(1 - ctx.pl); break;
        case 'all': r.perms = this.creatures(0).concat(this.creatures(1)); break;
        case 'rndOpp': { const cs = this.creatures(1 - ctx.pl); if (cs.length) r.perms.push(cs[Math.floor(this.random() * cs.length)]); else r.players.push(1 - ctx.pl); break; }
      }
      return r;
    }
    op(o, ctx) {
      const pl = ctx.pl, me = this.P(pl);
      switch (o.k) {
        case 'dmg': { const r = this.pick(o.w, ctx); for (const c of r.perms) this.hurt(c, o.n); for (const i of r.players) this.hit(i, o.n); break; }
        case 'gain': this.gain(pl, o.n); break;
        case 'lose': this.hit(o.w === 'opp' ? 1 - pl : pl, o.n); break;
        case 'drain': this.hit(1 - pl, o.n); this.gain(pl, o.n); break;
        case 'draw': this.draw(pl, o.n || 1); break;
        case 'discard': {
          const h = this.P(1 - pl).hand;
          for (let k = 0; k < o.n && h.length; k++) { const x = h.splice(Math.floor(this.random() * h.length), 1)[0]; this.P(1 - pl).grave.push(x); this.emit({ t: 'discard', pl: 1 - pl, uid: x.uid, id: x.id }); }
          break;
        }
        case 'mill': { const i = o.w === 'opp' ? 1 - pl : pl; this.millCards(i, o.n); break; }
        case 'destroy': this.destroyPermanents(this.pick(o.w,ctx).perms, o.noRegen); break;
        case 'bounce': for (const c of this.pick(o.w, ctx).perms) this.bounce(c); break;
        case 'pump': for (const c of this.pick(o.w, ctx).perms) {
          c.tp += o.p || 0; c.tt += o.t || 0;
          if (o.kw) for (const k of o.kw) if (!c.tkw.includes(k)) c.tkw.push(k);
          this.emit({ t: 'pump', uid: c.uid, p: o.p || 0, tt: o.t || 0 });
        } break;
        case 'ctr': for (const c of this.pick(o.w, ctx).perms) this.addCounters(c, o.n); break;
        case 'token': for (let k = 0; k < o.n; k++) this.enter(pl, this.mk(o.id), { token: true }); break;
        case 'summon': this.enter(pl, this.mk(o.id), {}); break;
        case 'conjure': { const c = this.mk(o.id); me.hand.push(c); this.emit({ t: 'draw', pl, uid: c.uid, id: c.id }); break; }
        case 'fight': {
          const a = this.pick('t', ctx).perms[0], b = this.pick('t2', ctx).perms[0];
          if (a && b) {
            const pa = Math.max(0, this.stats(a).p), pb = Math.max(0, this.stats(b).p);
            this.emit({ t: 'strikes', hits: [{ from: a.uid, to: b.uid, n: pa }, { from: b.uid, to: a.uid, n: pb }] });
            const da = this.hurt(b, pa, this.kw(a, 'deathtouch'), a.pl, a) || 0, db = this.hurt(a, pb, this.kw(b, 'deathtouch'), b.pl, b) || 0;
            if (this.kw(a, 'lifelink')) this.gain(a.pl, da); if (this.kw(b, 'lifelink')) this.gain(b.pl, db);
          }
          break;
        }
        case 'raise': case 'reanim': {
          const k = me.grave.findIndex(c => c.uid === ctx.targets[0]); if (k < 0) break;
          const c = me.grave.splice(k, 1)[0];
          if (o.k === 'raise') { me.hand.push(c); this.emit({ t: 'draw', pl, uid: c.uid, id: c.id, from: 'grave' }); }
          else this.enter(pl, c, {});
          break;
        }
        case 'look': this.look(pl, o.n, o.f); break;
        case 'ramp': {
          const zone = this.basicSearchZone(pl);
          const basics = zone.filter(c => CARDS[c.id] && CARDS[c.id].basic);
          if (!basics.length) break;
          if (pl === 0 && !this.P(0).ai && this.ask) {
            const byId = new Map();
            for (const c of basics) if (!byId.has(c.id)) byId.set(c.id, c);
            const opts = [...byId.values()].map(c => ({ label: CARDS[c.id].name, id: c.id, value: c.id, score: 10 }));
            this.ask(0, 'Buscar tierra básica', `Elige una tierra básica${o.toHand ? ' para tu mano' : (!o.untapped ? ' (entra girada)' : '')}.`, { kind: 'core_ramp_pick', pl: 0, toHand: !!o.toHand, untapped: !!o.untapped }, opts);
            break;
          }
          const need = this.colorNeeds(pl);
          let best = -1, bs = -1;
          zone.forEach((c, k) => { const d = CARDS[c.id]; if (!d || !d.basic) return; const sc = 1 + (need[d.el] || 0); if (sc > bs) { bs = sc; best = k; } });
          if (best >= 0) {
            const c = zone.splice(best, 1)[0];
            if (o.toHand) { me.hand.push(c); this.emit({ t: 'draw', pl, uid: c.uid, id: c.id }); }
            else this.enter(pl, c, { tapped: !o.untapped });
            this.shuffle(zone);
          }
          break;
        }
        case 'tap': for (const c of this.pick(o.w, ctx).perms) { c.tapped = true; if (o.stun) c.stun = 1; this.emit({ t: 'tap', uid: c.uid }); } break;
        case 'edict': {
          const cs = this.creatures(1 - pl); if (!cs.length) break;
          const val = c => { const s = this.stats(c); return s.p + s.t; };
          this.die([cs.slice().sort((a, b) => val(a) - val(b))[0]]);
          break;
        }
        default: if (this.extraOp) this.extraOp(o, ctx); break;
      }
    }
    /* Cuánto necesita cada color un jugador: colores de su mano que sus tierras aún no producen. */
    colorNeeds(i) {
      const have = {}, need = {};
      for (const l of this.lands(i)) for (const e of CARDS[l.id].el) have[e] = (have[e] || 0) + 1;
      for (const c of this.P(i).hand.concat(this.P(i).lib)) for (const e of parseCost(CARDS[c.id].cost).c) need[e] = (need[e] || 0) + 1;
      for (const e of Object.keys(need)) need[e] = need[e] / (1 + (have[e] || 0) * 3);
      return need;
    }

    /* ── decisiones pendientes: elegir una carta entre varias ── */
    look(pl, n, f) {
      const p = this.P(pl), cards = p.lib.splice(0, n);
      if (!cards.length) return;
      const ok = cards.map(c => this.matchCard(f, c.id));
      this.s.pending = { type: 'pick', pl, cards, ok, optional: !!f };
      if (p.ai) {
        const lands = this.lands(pl).length + p.hand.filter(c => CARDS[c.id].type === 'land').length;
        let best = -1, bs = -1;
        cards.forEach((c, k) => { if (!ok[k]) return; const d = CARDS[c.id]; const sc = d.type === 'land' ? (lands < 4 ? 20 : 1) : 5 + parseCost(d.cost).mv; if (sc > bs) { bs = sc; best = k; } });
        this.choose(best, true);
      }
    }
    choose(k, inner) {
      const q = this.s.pending;
      if (q && q.type !== 'pick') return this.chooseExtra ? this.chooseExtra(k) : false;
      if (!q || q.type !== 'pick') return false;
      if (k === -1 ? !q.optional && q.ok.some(Boolean) : !q.ok[k]) return false;
      const p = this.P(q.pl);
      if (k >= 0) { const c = q.cards.splice(k, 1)[0]; p.hand.push(c); this.emit({ t: 'draw', pl: q.pl, uid: c.uid, id: c.id }); }
      this.shuffle(q.cards); p.lib.push(...q.cards);
      this.s.pending = null;
      if (inner) return true;
      this.continueAfterChoice();
      return true;
    }
    continueAfterChoice() {
      this.flush();
      if (this.s.pending || this.s.winner !== null) return;
      if (this.s.endStep) return this.advanceEndStep();
      const resume = this.s.resume; this.s.resume = null;
      if (resume === 'first') this.startTurn(this.s.first);
      else if (resume === 'turnDraw') this.finishStartTurn(this.s.active);
      else if (resume === 'enterMain1' || this.s.phase === 'begin') { if (this.clearMana) this.clearMana(); this.s.phase = 'main1'; this.emit({ t: 'phase', p: 'main1' }); }
    }

    /* ── apertura ── */
    mulligan(i) {
      const s = this.s, p = this.P(i);
      if (s.phase !== 'mulligan' || s.mull[i]) return false;
      const n = p.hand.length; p.lib.push(...p.hand); p.hand = []; this.shuffle(p.lib);
      for (let k = 0; k < n; k++) p.hand.push(p.lib.shift());
      s.mull[i] = 1; this.emit({ t: 'mull', pl: i }); this.log(`${this.who(i)}: mulligan gratuito.`);
      return true;
    }
    keep() {
      const s = this.s; if (s.phase !== 'mulligan') return false;
      s.phase = 'begin';
      for (const i of [s.first, 1 - s.first]) for (const r of this.P(i).relics) { const d = RELICS[r]; if (d.start) this.q.push({ pl: i, relic: r, ops: d.start, name: d.name }); }
      this.flush();
      if (s.winner !== null) return true;
      if (s.pending) { s.resume = 'first'; return true; }
      this.startTurn(s.first); return true;
    }

    /* ── turno ── */
    startTurn(i) {
      const s = this.s; if (s.winner !== null) return;
      s.active = i; s.turn++; s.phase = 'begin'; s.step = null; s.attackers = []; s.blocks = {}; s.blocked = {};
      const p = this.P(i); p.landPlayed = false;
      for (const c of p.field) { if (c.stun) c.stun = 0; else if (!(this.noUntap ? this.noUntap(c) : CARDS[c.id].noUntap)) c.tapped = false; c.sick = false; }
      this.emit({ t: 'turn', pl: i, n: s.turn }); this.log(`— Turno ${s.turn} · ${this.who(i)} —`);
      for (const src of this.sources(i)) if (src.d.upkeep) this.q.push({ pl: i, src: src.c, relic: src.relic, ops: src.d.upkeep, name: src.d.name });
      this.flush(); if (s.winner !== null) return;
      if (s.pending) { s.resume = 'turnDraw'; return; }
      this.finishStartTurn(i);
    }
    finishStartTurn(i) {
      if (this.clearMana) this.clearMana();
      const s = this.s;
      if (s.turn > 1) this.draw(i, 1);
      this.flush();
      if (s.winner !== null) return;
      if (s.pending) { s.resume = 'enterMain1'; return; }
      if (this.clearMana) this.clearMana();
      s.phase = 'main1'; this.emit({ t: 'phase', p: 'main1' });
    }
    canAct(i) { const s = this.s; return s.winner === null && !s.pending && s.active === i && (s.phase === 'main1' || s.phase === 'main2'); }
    canInstant(i) { const s = this.s; return this.canAct(i) || (s.winner === null && !s.pending && s.phase === 'combat' && s.step === 'tricks'); }

    /* ── maná: las tierras se giran solas buscando una combinación legal ── */
    costOf(d, targets) {
      const pc = parseCost(d.cost); let g = pc.g;
      if (d.less && typeof targets?.[0] === 'number') {
        const uid = targets[0];
        if (d.less.graveMv != null) {
          const card = this.P(this._costPl ?? this.s.active).grave.find(c => c.uid === uid);
          if (card && MR.mv(card.id) <= d.less.graveMv) g = Math.max(0, g - d.less.n);
        } else {
          const c = this.find(uid);
          if (c && this.match(d.less.f, c, null)) g = Math.max(0, g - d.less.n);
        }
      }
      return { g, c: pc.c, dinosaurMana: d.type === 'creature' && MR.hasSubtype(d, 'Dinosaurio') };
    }
    payment(i, cost) {
      const lands = this.lands(i).filter(c => !c.tapped);
      if (lands.length < cost.g + cost.c.length) return null;
      const supply = {}; for (const l of lands) for (const e of CARDS[l.id].el) supply[e] = (supply[e] || 0) + 1;
      const flex = l => CARDS[l.id].el.length;
      const search = (n, used) => {
        if (n === cost.c.length) {
          const left = lands.filter(l => !used.includes(l.uid));
          if (left.length < cost.g) return null;
          left.sort((a, b) => flex(a) - flex(b) || (supply[CARDS[b.id].el[0]] || 0) - (supply[CARDS[a.id].el[0]] || 0));
          return used.concat(left.slice(0, cost.g).map(l => l.uid));
        }
        const opts = lands.filter(l => !used.includes(l.uid) && CARDS[l.id].el.includes(cost.c[n])).sort((a, b) => flex(a) - flex(b));
        const seen = new Set();
        for (const l of opts) { if (seen.has(l.id)) continue; seen.add(l.id); const r = search(n + 1, used.concat(l.uid)); if (r) return r; }
        return null;
      };
      return search(0, []);
    }
    manaInfo(i) { const ls = this.lands(i); return { total: ls.length, free: ls.filter(l => !l.tapped).map(l => this.manaColors ? this.manaColors(l) || 'C' : CARDS[l.id].el) }; }

    /* ── objetivos ── */
    specs(d) { return d.tg ? (Array.isArray(d.tg) ? d.tg : [d.tg]) : []; }
    legal(i, d, slot, chosen) {
      const raw = this.specs(d)[slot]; if (!raw) return [];
      const sp = typeof raw === 'string' ? { s: raw } : raw, out = [];
      const add = pl => { for (const c of this.creatures(pl)) { if (sp.minP != null && this.stats(c).p < sp.minP) continue; if (sp.sub && !MR.hasSubtype(CARDS[c.id], sp.sub)) continue; if (chosen && chosen.includes(c.uid)) continue; out.push(c.uid); } };
      switch (sp.s) {
        case 'c': add(1 - i); add(i); break;
        case 'own': add(i); break;
        case 'opp': add(1 - i); break;
        case 'any': add(1 - i); add(i); out.push('P' + (1 - i), 'P' + i); break;
        case 'grave': for (const c of this.P(i).grave) if (CARDS[c.id].type === 'creature') out.push(c.uid); break;
        case 'opp_perm': for (const c of this.P(1 - i).field) if (CARDS[c.id].type !== 'land') out.push(c.uid); break;
      }
      return out;
    }
    /* Los objetivos de "al entrar" son opcionales: la criatura puede jugarse sin ellos. */
    optionalTargets(d) { return d.type === 'creature' || d.type === 'enchantment' || d.type === 'artifact'; }

    /* ── Expedición Rush: mazo de tierras básicas separado ── */
    basicSearchZone(pl) {
      const p = this.P(pl);
      return (this.s.rush && Array.isArray(p.landLib)) ? p.landLib : p.lib;
    }
    millCards(pl, n) {
      const p = this.P(pl), out = [];
      for (let k = 0; k < (n || 0); k++) {
        const hasMain = p.lib.length > 0;
        const hasLand = this.s.rush && Array.isArray(p.landLib) && p.landLib.length > 0;
        if (!hasMain && !hasLand) break;
        const fromLand = hasLand && (!hasMain || this.random() < 0.5);
        const card = fromLand ? p.landLib.shift() : p.lib.shift();
        if (card) { card.graveTurn = this.s.turn; p.grave.push(card); out.push(card); }
      }
      if (out.length) this.emit({ t: 'mill', pl, ids: out.map(c => c.id) });
      return out;
    }
    canPlayRushLand(i) {
      const p = this.P(i);
      if (!this.s.rush || !p || !p.landLib || !p.landLib.length) return false;
      if (!this.canAct(i)) return false;
      if (this.c5LandWindow) return !!this.c5LandWindow(i, () => true, false);
      return !p.landPlayed;
    }
    playRushLand(i) {
      if (!this.canPlayRushLand(i)) return false;
      const p = this.P(i);
      const exec = () => {
        const card = p.landLib.shift();
        if (!card) return false;
        p.landPlayed = true;
        this.emit({ t: 'cast', pl: i, uid: card.uid, id: card.id, land: true, rushLand: true });
        this.enter(i, card, {});
        this.log(`${this.who(i)} juega ${CARDS[card.id].name} del mazo de tierras.`);
        this.flush();
        return true;
      };
      if (this.c5LandWindow) return !!this.c5LandWindow(i, exec, true);
      return exec();
    }

    /* ── jugar cartas ── */
    playable(i, uid) {
      const p = this.P(i), card = p.hand.find(c => c.uid === uid); if (!card) return false;
      const d = CARDS[card.id];
      if (d.type === 'land') return this.canAct(i) && !p.landPlayed;
      if (!(d.type === 'instant' ? this.canInstant(i) : this.canAct(i))) return false;
      const sp = this.specs(d);
      if (sp.length && !this.optionalTargets(d)) {
        const t0 = this.legal(i, d, 0, []); if (!t0.length) return false;
        if (sp[1] && !this.legal(i, d, 1, []).length) return false;
        return t0.some(t => this.payment(i, this.costOf(d, [t])) !== null);
      }
      return this.payment(i, this.costOf(d, [])) !== null;
    }
    play(i, uid, targets) {
      targets = targets || [];
      if (!this.playable(i, uid)) return false;
      const p = this.P(i), card = p.hand.find(c => c.uid === uid), d = CARDS[card.id];
      if (d.type === 'land') {
        const idx = p.hand.indexOf(card), prevPlayed = p.landPlayed;
        p.hand.splice(idx, 1); p.landPlayed = true;
        try {
          this.emit({ t: 'cast', pl: i, uid, id: card.id, land: true });
          this.enter(i, card, {}); this.pts(i, 'land', 1, uid); this.flush(); return true;
        } catch (err) {
          if (!this.find(uid) && !p.hand.includes(card)) p.hand.splice(idx, 0, card);
          p.landPlayed = prevPlayed;
          throw err;
        }
      }
      const sp = this.specs(d);
      for (let k = 0; k < sp.length; k++) {
        if (targets[k] == null) { if (this.optionalTargets(d)) { targets = targets.slice(0, k); break; } return false; }
        if (!this.legal(i, d, k, targets.slice(0, k)).includes(targets[k])) return false;
      }
      const pay = this.payment(i, this.costOf(d, targets)); if (!pay) return false;
      if (!this.pay(i, this.costOf(d, targets))) return false;
      p.hand.splice(p.hand.indexOf(card), 1);
      this.emit({ t: 'cast', pl: i, uid, id: card.id, targets: targets.slice() });
      this.log(`${this.who(i)} ${d.type === 'creature' ? 'invoca' : 'lanza'} ${d.name}.`);
      this.pts(i, d.type === 'creature' ? 'summon' : 'spell', 1, d.type === 'creature' ? uid : null);
      if (d.type === 'creature' || d.type === 'enchantment' || d.type === 'artifact') this.enter(i, card, { targets });
      else { this.resolve({ pl: i, src: null, ops: d.fx || [], targets, spell: true }); p.grave.push(card); }
      if (d.type !== 'creature') for (const s of this.sources(i)) if (s.d.onCast) this.q.push({ pl: i, src: s.c, relic: s.relic, ops: s.d.onCast.ops, name: s.d.name });
      this.flush(); return true;
    }

    /* ── combate ── */
    canAttack(c) { return (this.isCreature ? this.isCreature(c) : CARDS[c.id].type === 'creature') && !c.tapped && (!c.sick || this.kw(c, 'haste')) && !this.kw(c, 'defender'); }
    attackersAvail(i) { return this.P(i).field.filter(c => this.canAttack(c)); }
    declareAttackers(i, uids) {
      const s = this.s;
      if (!this.canAct(i) || s.phase !== 'main1' || new Set(uids).size !== uids.length) return false;
      const cs = uids.map(u => this.find(u));
      if (cs.some(c => !c || c.pl !== i || !this.canAttack(c))) return false;
      if (this.clearMana) this.clearMana();
      if (!uids.length) { s.phase = 'main2'; this.emit({ t: 'phase', p: 'main2' }); return true; }
      s.phase = 'combat'; s.step = 'block'; s.blockPriorityPassed = false; s.attackers = uids.slice(); s.blocks = {}; s.blocked = {};
      s.decayedAttackers = cs.filter(c => this.kw(c, 'decay')).map(c => ({ uid: c.uid, instance: c.instance }));
      for (const c of cs) if (!this.kw(c, 'vigilance')) c.tapped = true;
      const attackLives = s.players.map(p => p.life);
      const attackPower = cs.reduce((total, c) => total + this.stats(c).p, 0);
      this.emit({ t: 'attack', pl: i, uids: uids.slice() });
      this.log(`${this.who(i)} ataca con ${uids.length} criatura${uids.length > 1 ? 's' : ''}.`);
      for (const c of cs) {
        const d = CARDS[c.id];
        if (d.atk) this.q.push({ pl: i, src: c, ops: d.atk, name: d.name,
          it: d.mech?.preacher51 ? { attackLives } : d.mech?.pack52 ? { attackPower } : undefined });
      }
      this.flush();
      if (s.winner === null && !s.attackers.length) this.endCombat();
      return true;
    }
    canBlock(b, a) {
      if (!a || !b || !(this.isCreature ? this.isCreature(b) : CARDS[b.id].type === 'creature') || b.tapped || this.kw(b, 'decay')) return false;
      if (this.kw(a, 'unblockable')) return false;
      if (this.kw(a, 'flying') && !this.kw(b, 'flying') && !this.kw(b, 'reach')) return false;
      return true;
    }
    blockersAvail(i) { return this.creatures(i).filter(b => !b.tapped && !this.kw(b, 'decay') && this.s.attackers.some(a => this.canBlock(b, this.find(a)))); }
    declareBlockers(i, map) {
      const s = this.s;
      if (s.phase !== 'combat' || s.step !== 'block' || i !== 1 - s.active || s.pending) return false;
      const used = new Set(), clean = {};
      for (const [k, bs] of Object.entries(map || {})) {
        const a = this.find(+k);
        if (!s.attackers.includes(+k) || !a || !Array.isArray(bs)) return false;
        if (!bs.length) continue;
        for (const u of bs) { const b = this.find(u); if (used.has(u) || !b || b.pl !== i || !this.canBlock(b, a)) return false; used.add(u); }
        if (bs.length === 1 && this.kw(a, 'menace')) return false;
        clean[+k] = bs.slice();
      }
      s.blocks = clean; s.blocked = {}; for (const k of Object.keys(clean)) s.blocked[k] = true;
      if (this.clearMana) this.clearMana();
      delete s.blockPriorityPassed;
      s.step = 'tricks';
      this.emit({ t: 'blocks', map: JSON.parse(JSON.stringify(clean)) });
      const n = Object.keys(clean).length;
      this.log(n ? `${this.who(i)} bloquea ${n} atacante${n > 1 ? 's' : ''}.` : `${this.who(i)} no bloquea.`);
      return true;
    }
    /* Un paso de daño por llamada (primer golpe y luego daño normal). Devuelve true mientras siga el combate. */
    combatDamage() {
      const s = this.s;
      if (s.phase !== 'combat' || (s.step !== 'tricks' && s.step !== 'second') || s.pending) return false;
      const inCombat = s.attackers.concat(...Object.values(s.blocks)).map(u => this.find(u)).filter(Boolean);
      if (s.step === 'tricks' && inCombat.some(c => this.kw(c, 'first') || this.kw(c, 'double'))) {
        this.strike(c => this.kw(c, 'first') || this.kw(c, 'double'));
        if (this.clearMana) this.clearMana();
        s.step = 'second'; this.flush();
        if (s.winner === null && !s.attackers.length) this.endCombat();
        return true;
      }
      this.strike(c => !c.struck || this.kw(c, 'double')); this.flush();
      if (s.winner === null) this.endCombat();
      return true;
    }
    strike(pred) {
      const s = this.s, def = 1 - s.active, hits = [];
      for (const au of s.attackers) {
        const a = this.find(au); if (!a) continue;
        const bs = (s.blocks[au] || []).map(u => this.find(u)).filter(Boolean);
        const ap = Math.max(0, this.stats(a).p), adt = this.kw(a, 'deathtouch'), tr = this.kw(a, 'trample');
        if (pred(a) && ap > 0) {
          if (!s.blocked[au]) hits.push({ from: a, pl: def, n: ap });
          else {
            let rem = ap;
            bs.forEach((b, k) => {
              const lethal = adt ? 1 : Math.max(0, this.stats(b).t - b.damage);
              const give = (k === bs.length - 1 && !tr) ? rem : Math.min(rem, lethal);
              if (give > 0) { hits.push({ from: a, to: b, n: give, dt: adt }); rem -= give; }
            });
            if (rem > 0 && tr) hits.push({ from: a, pl: def, n: rem });
          }
        }
        for (const b of bs) if (pred(b)) { const bp = Math.max(0, this.stats(b).p); if (bp > 0) hits.push({ from: b, to: a, n: bp, dt: this.kw(b, 'deathtouch') }); }
        if (pred(a)) a.struck = true;
        for (const b of bs) if (pred(b)) b.struck = true;
      }
      if (!hits.length) return;
      this.emit({ t: 'strikes', hits: hits.map(h => ({ from: h.from.uid, to: h.to ? h.to.uid : null, pl: h.pl, n: h.n })) });
      for (const h of hits) {
        let dealt = h.n;
        if (h.to) dealt = this.hurt(h.to, h.n, h.dt, h.from.pl, h.from) || 0;
        else {
          dealt = this.damageToPlayer ? this.damageToPlayer(h.pl, h.n, h.from.pl, h.from) : (this.hit(h.pl, h.n), h.n); const d = CARDS[h.from.id]; if (d.hit) this.q.push({ pl: h.from.pl, src: h.from, ops: d.hit, name: d.name });
          for (const src of this.sources(h.from.pl)) if (src.d.allyHit && this.match(src.d.allyHit.f, h.from, src.c)) this.q.push({ pl: h.from.pl, src: src.c, ops: src.d.allyHit.ops, it: h.from, name: src.d.name });
        }
        if (this.kw(h.from, 'lifelink')) this.gain(h.from.pl, dealt);
      }
    }
    endCombat() {
      const s = this.s;
      const gone = s.decayedAttackers ? s.decayedAttackers.map(ref => this.current(ref)).filter(Boolean)
        : s.attackers.map(uid => this.find(uid)).filter(c => c && this.kw(c, 'decay'));
      delete s.decayedAttackers;
      for (let i = 0; i < 2; i++) for (const c of this.P(i).field) delete c.struck;
      s.attackers = []; s.blocks = {}; s.blocked = {}; s.step = null;
      this.emit({ t: 'combatEnd' });
      if (gone.length) { this.sacrifice(gone); this.flush(); }
      if (s.winner !== null) return;
      s.phase = 'main2'; this.emit({ t: 'phase', p: 'main2' });
    }

    /* ── fin de turno ── */
    endTurn(i) {
      const s = this.s; if (!this.canAct(i)) return false;
      if (this.clearMana) this.clearMana();
      s.endStep = { pl:i, turn:s.turn, done:[] }; s.phase = 'end'; s.step = null;
      this.emit({ t:'phase', p:'end' });
      return this.advanceEndStep();
    }
    handLimit(i) { return HAND_MAX; }
    advanceEndStep() {
      const s = this.s, end = s.endStep;
      if (!end || s.pending || s.winner !== null || this._ending) return false;
      this._ending = true;
      try {
        for (const stage of END_STAGES.slice().sort((a,b)=>a.order-b.order)) {
          if (end.done.includes(stage.id)) continue;
          // Record before enqueueing so decisions and reloads cannot repeat a stage.
          end.done.push(stage.id); stage.run.call(this,end.pl); this.flush();
          if (s.pending || s.winner !== null) return true;
        }
        return this.finishEndStep(end.pl);
      } finally { this._ending = false; }
    }
    finishEndStep(i) {
      const s = this.s;
      const p = this.P(i);
      if (p.hand.length > this.handLimit(i)) {
        if (!p.ai) { s.phase = 'discard'; this.emit({ t: 'phase', p: 'discard' }); return true; }
        while (p.hand.length > this.handLimit(i)) {
          const x = p.hand.slice().sort((a, b) => parseCost(CARDS[b.id].cost).mv - parseCost(CARDS[a.id].cost).mv)[0];
          this.discard(i,x.uid,true); this.flush();
          if (s.pending || s.winner !== null) return true;
        }
      }
      delete s.endStep;
      this.cleanup(i); return true;
    }
    discard(i, uid, inner) {
      const s = this.s, p = this.P(i), k = p.hand.findIndex(c => c.uid === uid);
      if (k < 0 || (!inner && (s.phase !== 'discard' || s.active !== i))) return false;
      const c = p.hand.splice(k, 1)[0]; p.grave.push(c); this.emit({ t: 'discard', pl: i, uid: c.uid, id: c.id });
      if (!inner && p.hand.length <= this.handLimit(i)) {
        this.flush();
        if (!s.pending && s.winner === null) { delete s.endStep; this.cleanup(i); }
      }
      return true;
    }
    cleanup(i) {
      delete this.s.b2EndPending;
      for (const p of this.s.players) for (const c of p.field) { c.damage = 0; c.dt = false; c.tp = 0; c.tt = 0; c.tkw = []; }
      this.emit({ t: 'phase', p: 'end' });
      this.startTurn(1 - i);
    }
  }

  /* Puntos por acción y bonos por hazañas. Cada punto vale 1 moneda en la tienda. */
  MR.POINTS = {
    dmg: [0.6, 18, 'Daño al rival'],
    summon: [2, 10, 'Criaturas invocadas'],
    spell: [2, 8, 'Hechizos lanzados'],
    kill: [2, 8, 'Criaturas rivales derrotadas'],
    token: [1, 6, 'Fichas creadas'],
    ctr: [1, 6, 'Contadores +1/+1'],
    heal: [0.5, 5, 'Vidas ganadas']
  };
  const TYPE_LABELS = { instant: 'instantáneos', sorcery: 'conjuros', artifact: 'artefactos', enchantment: 'encantamientos' };
  MR.pointsOf = function (tally, records) {
    const t = tally || {}, r = records || {};
    const lines = []; let total = 0;
    const add = (label, pts, count, epic) => {
      const v = Math.floor(pts);
      if (v > 0) { lines.push(epic ? [label, v, count || 0, true] : [label, v, count || 0]); total += v; }
    };

    // 1. Puntos base por acciones del duelo
    for (const [k, [each, cap, label]] of Object.entries(MR.POINTS)) {
      const raw = t[k] || 0;
      const v = Math.min(cap, Math.floor(raw * each));
      if (v > 0) add(`${label} (${raw})`, v, raw);
    }

    // 2. Bonos por hitos y locuras
    const dmg = Math.max(t.dmg || 0, r.damage || 0);
    if (dmg >= 100) add(`🔥 Locura: 100+ daño al rival (${dmg})`, 35, dmg, true);
    else if (dmg >= 50) add(`🔥 Locura: 50+ daño al rival (${dmg})`, 25, dmg, true);
    else if (dmg >= 30) add(`⚔️ Bono: Asalto devastador (${dmg} daño)`, 10, dmg);

    const summon = t.summon || 0;
    if (summon >= 10) add(`🔥 Locura: Ejército imparable (${summon} criaturas)`, 22, summon, true);
    else if (summon >= 5) add(`🐾 Bono: Despliegue (${summon} criaturas)`, 8, summon);

    const token = t.token || 0;
    if (token >= 10) add(`🔥 Locura: Enjambre de fichas (${token} fichas)`, 25, token, true);
    else if (token >= 5) add(`✨ Bono: Generador de fichas (${token} fichas)`, 8, token);

    // 5+ cartas del mismo tipo (no criatura) o misma tribu
    let bestSymCount = 0, bestSymName = '';
    for (const [tp, lbl] of Object.entries(TYPE_LABELS)) {
      const n = (r.typeCounts && r.typeCounts[tp]) || 0;
      if (n > bestSymCount) { bestSymCount = n; bestSymName = lbl; }
    }
    if (r.subtypeCounts) {
      for (const [sub, n] of Object.entries(r.subtypeCounts)) {
        if (n > bestSymCount) { bestSymCount = n; bestSymName = sub; }
      }
    }
    if (bestSymCount >= 10) add(`🔥 Locura: Maestría (${bestSymCount} de ${bestSymName})`, 20, bestSymCount, true);
    else if (bestSymCount >= 5) add(`🎯 Bono: Sinergia (${bestSymCount} de ${bestSymName})`, 10, bestSymCount);

    // Robar varias cartas en el mismo turno
    const maxDraw = r.maxTurnDraw || 0;
    if (maxDraw >= 5) add(`🔥 Locura: Robo desatado (${maxDraw} cartas en 1 turno)`, 22, maxDraw, true);
    else if (maxDraw >= 3) add(`📖 Bono: Flujo de cartas (${maxDraw} cartas en 1 turno)`, 8, maxDraw);

    // Aumentar estadísticas / criatura colosal (incl. 3 dígitos >= 100)
    const maxStat = Math.max(r.maxStat || 0, r.largest ? Math.max(r.largest.p || 0, r.largest.t || 0) : 0);
    const maxBoost = r.maxBoost || 0;
    if (maxStat >= 100) add(`🔥 Locura: Criatura de 3 dígitos (${maxStat}+ P/R)`, 30, maxStat, true);
    else if (maxStat >= 20 || maxBoost >= 10) add(`🔥 Locura: Titán desatado (${maxStat} P/R)`, 20, maxStat, true);
    else if (maxBoost >= 5 || maxStat >= 10) add(`💪 Bono: Criatura potenciada (${maxStat} P/R)`, 8, maxStat);

    // Mazo multicolor (> 2 colores)
    const colors = r.deckColors || 0;
    if (colors >= 4) add(`🌈 Bono: Dominio multicolor (${colors} colores)`, 15, colors);
    else if (colors === 3) add('🌈 Bono: Mazo tricolor (3 colores)', 8, 3);

    // Otros bonos lógicos: tormenta de hechizos, cementerio, bajas, curación
    const maxCasts = r.maxTurnCasts || 0;
    if (maxCasts >= 4) add(`🔥 Locura: Tormenta arcana (${maxCasts} hechizos en 1 turno)`, 20, maxCasts, true);

    const maxGrave = r.maxGrave || 0;
    if (maxGrave >= 15) add(`🔥 Locura: Abismo del cementerio (${maxGrave} cartas)`, 20, maxGrave, true);
    else if (maxGrave >= 8) add(`🪦 Bono: Cementerio cargado (${maxGrave} cartas)`, 8, maxGrave);

    const kills = t.kill || 0;
    if (kills >= 6) add(`💀 Bono: Limpieza de mesa (${kills} bajas)`, 12, kills);

    const heal = t.heal || 0;
    if (heal >= 15) add(`❤️ Bono: Vitalidad desbordante (+${heal} vidas)`, 12, heal);

    return { lines, total };
  };
  MR.Duel = Duel;
  END_STAGES.push({id:'base-end',order:40,run:function(i){for(const src of this.sources(i))if(src.d.end)this.q.push({pl:i,src:src.c,relic:src.relic,ops:src.d.end,name:src.d.name});}});
  MR.HAND_MAX = HAND_MAX;
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
