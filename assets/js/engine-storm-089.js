/* v0.2.89 — Motor de soporte para cartas nuevas de C3 (Iron Man) y C4 (Da Vinci).
 * Las mecánicas de las 50 cartas de C2 (Storm) se implementan en assets/js/engine-lote-089.js.
 * 100 % serializable en JSON (sobrevive a Duel.restore(JSON.parse(JSON.stringify(g.s)))). */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const AV = (MR.AV_OPS = MR.AV_OPS || {});

  const B = {
    die: P.die
  };

  function makeToken(g, pl, id, n, extra) {
    const def = C[id];
    if (!def) return [];
    const count = Math.max(0, n | 0);
    if (!count) return [];
    if (extra && extra.copyOf && typeof g.copyTokens === 'function') {
      const target = g.current ? g.current(extra.copyOf) : g.find(extra.copyOf);
      if (target) return g.copyTokens(pl, target, count) || [];
    }
    if (typeof g.createTokens === 'function') {
      return g.createTokens(pl, id, count) || [];
    }
    return [];
  }

  function resolveTokenId(preferred, fallbacks) {
    for (const id of [preferred].concat(fallbacks || [])) {
      if (C[id]) return id;
    }
    return null;
  }

  // Marionette Apprentice: cuando otra criatura o artefacto propio va al cementerio, cada oponente pierde 1 vida
  if (typeof B.die === 'function') {
    P.die = function (list) {
      const arr = Array.isArray(list) ? list : (list ? [list] : []);
      const dying = arr
        .filter(c => c && c.id && C[c.id] && c.pl != null && (this.isCreature(c) || this.permanentType(c, 'artifact')))
        .map(c => ({ uid: c.uid, ownerPl: c.pl }));
      const res = B.die.apply(this, arguments);
      for (const item of dying) {
        const marionettes = (this.P(item.ownerPl).field || []).filter(
          x => x.uid !== item.uid && !this.blanked(x) && C[x.id] && C[x.id].mech && C[x.id].mech.c89Marionette
        );
        if (marionettes.length) {
          const opp = 1 - item.ownerPl;
          if (typeof this.lose === 'function') this.lose(opp, marionettes.length);
          else {
            this.P(opp).life -= marionettes.length;
            this.emit && this.emit({ t: 'life', pl: opp, n: -marionettes.length });
          }
        }
      }
      return res;
    };
  }

  // Operaciones AV_OPS (firma estándar de engine-avanzado: function(o, ctx, pl, src, t) con this = Duel)
  AV.c89CreateTreasure = function (o, ctx, pl) {
    const owner = pl != null ? pl : (ctx && ctx.pl);
    const tid = resolveTokenId('ct_treasure', ['b2t_treasure', 't_treasure']);
    if (tid && owner != null) makeToken(this, owner, tid, (o && o.n) || 1);
  };

  AV.c89CreateServo = function (o, ctx, pl) {
    const owner = pl != null ? pl : (ctx && ctx.pl);
    const tid = resolveTokenId('ct_robot', ['b2t_thopter', 'b2t_soldier', 'b2t_human', 'ct_treasure']);
    if (tid && owner != null) makeToken(this, owner, tid, (o && o.n) || 1);
  };

  AV.c89NoxiousGearhulk = function (o, ctx, pl, src, t) {
    const owner = pl != null ? pl : (ctx && ctx.pl);
    const target = t || (ctx && ctx.targets && this.find(ctx.targets[0]));
    if (!target || target.pl == null) return;
    const st = this.stats ? this.stats(target) : { t: (C[target.id] && C[target.id].t) || 0 };
    if (!this.kw || !this.kw(target, 'indestructible')) {
      this.die([target]);
    }
    if (st.t > 0 && owner != null && this.gain) this.gain(owner, st.t);
  };

  AV.c89KuldothaRebirth = function (o, ctx, pl) {
    const owner = pl != null ? pl : (ctx && ctx.pl);
    if (owner == null) return;
    const p = this.P(owner);
    const art = (p.field || []).find(c => this.permanentType(c, 'artifact'));
    if (art && typeof this.sacrifice === 'function') this.sacrifice([art]);
    const tid = resolveTokenId('ct_goblin', ['b3t_goblin', 'b2t_soldier', 'b2t_human']);
    if (tid) makeToken(this, owner, tid, 3);
  };

  AV.c89GleefulDemolition = function (o, ctx, pl, src, t) {
    const owner = pl != null ? pl : (ctx && ctx.pl);
    const target = t || (ctx && ctx.targets && this.find(ctx.targets[0]));
    if (!target) return;
    const own = target.pl === owner;
    if (!this.kw || !this.kw(target, 'indestructible')) {
      this.die([target]);
    }
    if (own && owner != null) {
      const tid = resolveTokenId('ct_goblin', ['b3t_goblin', 'b2t_soldier', 'b2t_human']);
      if (tid) makeToken(this, owner, tid, 3);
    }
  };

  AV.c89TransformSelf = function (o, ctx, pl, src) {
    const self = src || (ctx && ctx.src && this.current ? this.current(ctx.src) : null);
    if (!self || !o || !o.to || !C[o.to]) return;
    self.id = o.to;
    self.transformed = true;
    this.emit && this.emit({ t: 'transform', uid: self.uid, id: o.to });
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
