/* Consultas derivadas compartidas por una pasada de renderizado o una decisión de IA. */
(function (MR) {
  'use strict';
  const scopes = new WeakMap();
  const P = MR.Duel.prototype;
  const stats = P.stats, kw = P.kw, find = P.find;

  function cacheValue(map, key, read) {
    if (map.has(key)) return map.get(key);
    const value = read();
    map.set(key, value);
    return value;
  }

  MR.withDuelRead = function (duel, read) {
    if (scopes.has(duel)) return read();
    // Las acciones y las elecciones del motor se ejecutan fuera de este ámbito síncrono.
    scopes.set(duel, { stats: new WeakMap(), keywords: new WeakMap(), permanents: new Map() });
    try { return read(); } finally { scopes.delete(duel); }
  };

  P.stats = function (card) {
    const scope = scopes.get(this);
    if (!scope || !card || arguments.length !== 1) return stats.apply(this, arguments);
    return cacheValue(scope.stats, card, () => stats.call(this, card));
  };

  P.kw = function (card, key) {
    const scope = scopes.get(this);
    if (!scope || !card || arguments.length !== 2) return kw.apply(this, arguments);
    const keywords = cacheValue(scope.keywords, card, () => new Map());
    return cacheValue(keywords, key, () => kw.call(this, card, key));
  };

  P.find = function (uid) {
    const scope = scopes.get(this);
    if (!scope) return find.call(this, uid);
    return cacheValue(scope.permanents, uid, () => find.call(this, uid));
  };

  for (const key of ['next', 'chooseAttack', 'chooseBlocks', 'trick', 'wantsMulligan']) {
    const decide = MR.AI[key];
    MR.AI[key] = function (duel, ...args) {
      const read = () => MR.withDuelRead(duel, () => decide.call(this, duel, ...args));
      return MR.perf ? MR.perf.measure('ia', read) : read();
    };
  }
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
