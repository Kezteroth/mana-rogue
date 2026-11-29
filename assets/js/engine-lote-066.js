/* Reglas de motor para el Lote v0.2.66 (siguientes 25 cartas de C5: Pantlaza) */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};

  const HOOKS = ['wardFor', 'finishB1Ward', 'die', 'extraOp', 'continueAfterChoice', 'chooseExtra', 'emit'];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});
  const ORIG_C5_HASTE = AV.c5Haste;

  function refMatches(src, ref) {
    if (!src || !ref) return false;
    if (ref.instance != null && src.instance != null) return src.uid === ref.uid && src.instance === ref.instance;
    return src.uid === ref.uid;
  }

  /* ── Normalización de ward escalar (p. ej. Hulking Raptor "2", Cosmic Cube 2) ── */
  P.wardFor = function (pl, uid) {
    const w = B.wardFor.apply(this, arguments);
    if (typeof w === 'number') return { mana: w };
    if (typeof w === 'string' && /^\d+$/.test(w.trim())) return { mana: Number(w.trim()) };
    return w;
  };

  /* ── 1. Soporte queuedOps también en b1_ward (p. ej. Humano + otro Rebatir) ── */
  P.finishB1Ward = function (paid, after) {
    if (after && after.kind === 'queuedOps') {
      const list = paid ? after.paid : after.declined;
      if (Array.isArray(list) && list.length) this.q.unshift(...list);
      return;
    }
    return B.finishB1Ward.apply(this, arguments);
  };

  /* ── 2 (C5). Dinosaur Egg (mtg_dinosaur_egg): no dispara si está blanked y usa mínimo 0 ante resistencia negativa (CR 107.1b) ── */
  P.die = function (list) {
    const blankedEggs = (list || [])
      .filter(c => c && c.id === 'mtg_dinosaur_egg' && this.current && this.current(c) && this.blanked && this.blanked(c))
      .map(c => ({ uid: c.uid, instance: c.instance }));
    const qBefore = this.q.length;
    const r = B.die.apply(this, arguments);
    if (blankedEggs.length && this.q.length > qBefore) {
      const head = this.q.slice(0, qBefore);
      const tail = this.q.slice(qBefore).filter(t => {
        if (!t || !Array.isArray(t.ops) || !t.ops.some(o => o && o.k === 'discover')) return true;
        return !blankedEggs.some(ref => refMatches(t.src, ref));
      });
      this.q.splice(0, this.q.length, ...head, ...tail);
    }
    return r;
  };

  P.extraOp = function (o, ctx) {
    if (o && o.k === 'discover') {
      const pl = ctx.pl;
      const live = this.current(ctx.src);
      const src = live || ctx.src;
      const it = src;
      const current = this.current(it);
      const rawT = current ? this.stats(current).t : it && it.lastStats ? it.lastStats.t : it ? this.stats(it).t : 0;
      const t = Math.max(0, rawT);
      this.ask(
        pl,
        'Dinosaur Egg · descubrir ' + t,
        'Puedes descubrir usando la resistencia que tenía el Huevo antes de morir.',
        { kind: 'discover_confirm', n: t, source: null },
        [
          { label: 'Descubrir ' + t, value: true, score: 10 },
          { label: 'No descubrir', value: false, score: 0 }
        ]
      );
      return;
    }
    return B.extraOp.apply(this, arguments);
  };

  /* ── 4 (C5). Hulking Raptor (c5_015): agrega {G}{G} al pasar a main1 incluso si hubo elección pendiente en robo/mantenimiento ── */
  P.continueAfterChoice = function () {
    const wasBegin = this.s.phase === 'begin';
    const r = B.continueAfterChoice.apply(this, arguments);
    if (wasBegin && this.s.phase === 'main1' && this.s.winner === null) {
      const active = this.s.active;
      const srcs = this.fxSources(active).filter(s => F(s.d).firstMainMana26);
      let queued = false;
      for (const s of srcs) {
        if (s.c.c5ManaTurn !== this.s.turn) {
          s.c.c5ManaTurn = this.s.turn;
          this.q.push({
            pl: active,
            src: s.c,
            ops: [{ k: 'mech', a: 'addMana', colors: F(s.d).firstMainMana26 }],
            name: C[s.c.id] ? C[s.c.id].name : 'Hulking Raptor'
          });
          queued = true;
        }
      }
      if (queued) this.flush();
    }
    return r;
  };

  /* ── 5 (C5). Itzquinth, Firstborn of Gishath (mtg_itzquinth_firstborn_of_gishath): legalidad de objetivos y Rebatir ── */
  P.itzSelect = function (pl, source, own) {
    const list = own == null
      ? this.creatures(pl).filter(c =>
        (this.hasType ? this.hasType(c, 'Dinosaurio') : MR.hasSubtype(C[c.id], 'Dinosaurio')) &&
        !this.kw(c, 'shroud')
      )
      : this.legal(pl, { tg: 'c' }, 0, [own]).map(u => this.find(u)).filter(Boolean);
    if (!list.length) return;
    this.ask(
      pl,
      'Itzquinth · ' + (own == null ? 'tu Dinosaurio' : 'otra criatura'),
      own == null ? 'Elige quién hace daño.' : 'Elige quién recibe el daño.',
      { kind: own == null ? 'itz_own' : 'itz_other', source, own },
      list.map(c => ({
        label: C[c.id].name,
        id: c.id,
        value: c.uid,
        score: own == null ? this.stats(c).p : c.pl !== pl ? 10 + this.stats(c).p : -10
      }))
    );
  };

  AV.l66ItzDamage = function (o, c, pl) {
    const own = this.find(o.own);
    const other = this.find(o.other);
    if (!own || !other) return;
    const n = Math.max(0, this.stats(own).p);
    const dealt = this.hurt(other, n, this.kw(own, 'deathtouch'), pl, own) || 0;
    if (this.kw(own, 'lifelink') && dealt > 0) this.gain(pl, dealt);
  };

  /* ── 12 (C5). Otepec Huntmaster (c5_023): respeta Rebatir al hacer objetivo a un Dinosaurio rival ── */
  AV.c5Haste = function (o, c, pl, s, t) {
    if (!o.warded66 && t && t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, t.uid)) {
      this.offerWard(pl, t.uid, {
        kind: 'queuedOps',
        paid: [{
          pl,
          src: s ? { uid: s.uid, id: s.id, instance: s.instance, pl: s.pl } : null,
          targets: [t.uid],
          ops: [{ k: 'mech', a: 'c5Haste', warded66: true }],
          name: s && C[s.id] ? C[s.id].name : 'Otepec Huntmaster'
        }],
        declined: []
      });
      return;
    }
    return ORIG_C5_HASTE.apply(this, arguments);
  };

  /* ── 15 & 21 (C5). Raging Regisaur (c5_028) y Scion of Calamity (c5_036): c5_target respeta Rebatir y registra crimen ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (q && q.type === 'choice' && q.action && q.action.kind === 'itz_other') {
      if (!Number.isInteger(index)) return false;
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      const a = q.action;
      const value = ch.value;
      const pl = q.pl;
      this.s.pending = null;
      if (this.crime) this.crime(pl, [value]);
      const other = this.find(value);
      if (other && other.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, value)) {
        const src = this.find(a.source);
        this.offerWard(pl, value, {
          kind: 'queuedOps',
          paid: [{
            pl,
            src: src ? { uid: src.uid, id: src.id, instance: src.instance, pl: src.pl } : null,
            targets: [value],
            ops: [{ k: 'mech', a: 'l66ItzDamage', own: a.own, other: value }],
            name: 'Itzquinth, Firstborn of Gishath'
          }],
          declined: []
        });
      } else {
        AV.l66ItzDamage.call(this, { own: a.own, other: value }, null, pl);
      }
      if (!inner) this.continueAfterChoice();
      this.flush();
      return true;
    }

    if (q && q.type === 'choice' && q.action && q.action.kind === 'c5_target') {
      if (!Number.isInteger(index)) return false;
      const ch = q.choices && q.choices[index];
      if (!ch || ch.disabled) return false;
      const a = q.action;
      const v = ch.value;
      const pl = q.pl;
      this.s.pending = null;
      if (v != null) {
        if (this.crime) this.crime(pl, [v]);
        const t = typeof v === 'number' ? this.find(v) : null;
        if (t && t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
          this.offerWard(pl, v, {
            kind: 'queuedOps',
            paid: [{
              pl: a.c.pl,
              src: a.c.src,
              targets: [v],
              x: a.c.x || 0,
              it: a.c.it || null,
              kicked: !!a.c.kicked,
              ops: a.then || [],
              name: a.c.src && C[a.c.src.id] ? C[a.c.src.id].name : 'Habilidad'
            }],
            declined: []
          });
        } else {
          this.b2Continue(a.c, a.then || [], [v]);
        }
      }
      this.flush();
      if (!inner && !this.s.pending && this.continueAfterChoice) this.continueAfterChoice();
      return true;
    }

    return B.chooseExtra.apply(this, arguments);
  };

  /* ── 16 (C5). Raging Swordtooth (c5_029): el daño ETB respeta toque mortal y vínculo vital ── */
  AV.c5DamageOthers = function (o, c, pl, s) {
    const live = s && this.current(s);
    const src = live || s;
    const dt = !!(src && this.kw(src, 'deathtouch'));
    const ll = !!(src && this.kw(src, 'lifelink'));
    let total = 0;
    const all = this.s.players.flatMap(p => p.field).filter(x => this.isCreature(x) && (!src || x.uid !== src.uid));
    for (const x of all) {
      total += this.hurt(x, o.n, dt, pl, src) || 0;
    }
    if (ll && total > 0) this.gain(pl, total);
  };

  /* ── 22 (C5). Sunfrill Imitator (c5_037): no dispara si está blanked al atacar ── */
  P.emit = function (e) {
    if (e && e.t === 'attack') {
      const qBefore = this.q.length;
      const r = B.emit.apply(this, arguments);
      if (this.q.length > qBefore) {
        const head = this.q.slice(0, qBefore);
        const tail = this.q.slice(qBefore).filter(t => {
          if (!t || !Array.isArray(t.ops) || !t.ops.some(o => o && o.a === 'c5Imitate')) return true;
          const live = t.src && (this.current(t.src) || t.src);
          return !(live && this.blanked && this.blanked(live));
        });
        this.q.splice(0, this.q.length, ...head, ...tail);
      }
      return r;
    }
    return B.emit.apply(this, arguments);
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
