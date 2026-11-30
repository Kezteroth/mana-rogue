/* Lote v0.2.73 — «Destruye» respeta indestructible y regeneración.
 * Siete efectos de engine-c8-c19-035.js llamaban a die() directamente: destruían permanentes indestructibles
 * (p. ej. Darksteel Plate) y no permitían regenerar. Ahora pasan por destroyPermanents(); lo que el texto hace
 * siempre (fichas, Mapas, pérdida de vida, tierra) se mantiene aunque el objetivo sobreviva.
 * Generous Gift, Rapid Hybridization y Feed the Swarm ya usan destroyAndToken/feed (lotes 048-049); sus manejadores
 * antiguos se corrigen igual por coherencia. */
(function (MR) {
  'use strict';
  const AV = MR.AV_OPS, C = MR.CARDS, parseCost = MR.parseCost;
  if (!AV) return;
  const target = (g, ctx) => g.find((ctx.targets || [])[0]);
  const destroyed = (g, t, noRegen) => { g.destroyPermanents([t], !!noRegen); return !g.current(t); };

  // Generous Gift: destruye el permanente objetivo; su controlador crea un Elefante 3/3.
  AV.mox41GenerousGift = function (o, ctx) { const g = this, t = target(g, ctx); if (!t) return; const pl = t.pl; destroyed(g, t); g.createTokens(pl, 'mox41_tok_elephant', 1); };
  // Stroke of Midnight: destruye el permanente objetivo que no sea tierra; su controlador crea un Humano 1/1.
  AV.mox41StrokeOfMidnight = function (o, ctx) { const g = this, t = target(g, ctx); if (!t) return; const pl = t.pl; destroyed(g, t); g.createTokens(pl, 'b2t_human', 1); };
  // Get Lost: destruye; su controlador crea dos Mapas.
  AV.mox41GetLost = function (o, ctx) { const g = this, t = target(g, ctx); if (!t) return; const pl = t.pl; destroyed(g, t); g.createTokens(pl, 'mox41_tok_map', 2); };
  // Rapid Hybridization: destruye y no se puede regenerar; su controlador crea un Rana Lagarto 3/3.
  AV.mox41RapidHybrid = function (o, ctx) { const g = this, t = target(g, ctx); if (!t) return; const pl = t.pl; destroyed(g, t, true); g.createTokens(pl, 'mox41_tok_frog_lizard', 1); };
  // Feed the Swarm: destruye; pierdes vidas igual a su valor de maná.
  AV.mox41FeedTheSwarm = function (o, ctx) { const g = this, pl = ctx.pl, t = target(g, ctx); if (!t) return; const mv = parseCost((C[t.id] && C[t.id].cost) || '').mv || 0; destroyed(g, t); if (mv > 0) g.lose(pl, mv); };
  // Erode: destruye; su controlador puede buscar una tierra básica y ponerla girada.
  AV.mox41Erode = function (o, ctx) { const g = this, t = target(g, ctx); if (!t) return; const pl = t.pl; destroyed(g, t); g.op({ k: 'ramp', n: 1, tapped: true }, { pl, src: ctx.src, targets: [] }); };
  // Saw in Half: destruye; SOLO si muere así, su controlador crea dos copias con la mitad de F/R.
  AV.mox41SawInHalf = function (o, ctx) {
    const g = this, t = target(g, ctx); if (!t) return;
    const pl = t.pl, st = g.stats(t), hp = Math.max(1, Math.ceil(st.p / 2)), ht = Math.max(1, Math.ceil(st.t / 2)), tid = t.id;
    if (!destroyed(g, t)) { g.log(C[tid].name + ' no muere: Saw in Half no crea copias.'); return; }
    const made = g.createTokens(pl, tid, 2);
    for (const m of (made || [])) m.c35BasePT = { p: hp, t: ht };
    g.log('Saw in Half divide a ' + C[tid].name + ' en dos copias ' + hp + '/' + ht + '.');
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
