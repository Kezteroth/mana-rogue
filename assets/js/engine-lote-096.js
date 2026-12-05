/* Mana Rogue v0.2.96 — combates adicionales, dados, habilidades visibles y equipos.
 *
 * 1. Fury of the Horde (CR 505.1a, 500.8): «después de esta fase principal hay una fase de combate adicional
 *    seguida de una fase principal adicional». Antes solo sumaba avExtraCombats, que se consume al TERMINAR un
 *    combate: lanzada en la fase principal 2 (lo normal, tras atacar) el combate extra nunca llegaba.
 *    Ahora: en la principal 2 la fase pasa a principal 1 (sigue siendo «esta» fase principal; luego vienen el
 *    combate adicional y la principal 2 como fase principal adicional). En la principal 1, s.l96CombatMain hace
 *    que tras el siguiente combate se vuelva a una fase principal (la adicional) antes del combate normal.
 *    Full Throttle (dos combates adicionales tras esta fase principal) en la principal 2: igual, con un combate
 *    seguido de otro. Limitación: queda una fase principal 2 al final que la carta no da.
 * 2. Dados: Earth-Cult Elemental y Delina, Wild Mage emiten { t:'roll', sides, n, name, outcome } ANTES del efecto.
 *    La tirada sale del mismo azar con semilla (g.random) y se reutiliza: el resultado no cambia.
 * 3. Habilidades activadas (useAbility): emiten { t:'ability', pl, uid, id, name } para que la interfaz las
 *    anuncie en primer plano; equipar emite además { t:'attach', uid, to }.
 * 4. IA y equipos: en la fase principal 1, si hay un equipo sin poner y una criatura que puede atacar este turno
 *    (o lo podría hacer con la prisa del equipo), la IA equipa antes de lanzar hechizos (antes se gastaba el maná
 *    y en un 25 % de los turnos el equipo se quedaba sin usar). Al elegir criatura prefiere la que puede atacar.
 * Todo el estado nuevo (s.l96CombatMain) es JSON.
 */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C, AI } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const AV = (MR.AV_OPS = MR.AV_OPS || {});
  const mechOf = d => (MR.mech && d ? MR.mech.of(d) : {}) || {};

  /* ── 1. Combate adicional seguido de fase principal adicional ─────────────────────────── */
  function addCombatThenMain(g, n, name) {
    if (!(n > 0)) return;
    if (g.s.phase === 'main2') {
      g.s.phase = 'main1';
      n--;
      g.log(name + ': tras esta fase principal hay un combate adicional y otra fase principal.');
    }
    if (n > 0) {
      g.s.l96CombatMain = (g.s.l96CombatMain || 0) + n;
      g.log(name + ': habrá un combate adicional seguido de otra fase principal.');
    }
  }

  if (typeof AV.l89FuryOfTheHorde === 'function') {
    const prevFury = AV.l89FuryOfTheHorde;
    AV.l89FuryOfTheHorde = function (o, ctx, pl) {
      if (this.s.active !== pl) return;
      const before = this.s.avExtraCombats || 0;
      const r = prevFury.apply(this, arguments);        // endereza a los que atacaron este turno
      if ((this.s.avExtraCombats || 0) > before) this.s.avExtraCombats--;   // el combate lo gestiona l96CombatMain
      addCombatThenMain(this, 1, 'Fury of the Horde');
      return r;
    };
  }

  if (typeof AV.l89FullThrottle === 'function') {
    const prevThrottle = AV.l89FullThrottle;
    AV.l89FullThrottle = function (o, ctx, pl) {
      const wasMain2 = this.s.active === pl && this.s.phase === 'main2';
      const r = prevThrottle.apply(this, arguments);    // suma 2 combates adicionales
      if (wasMain2 && (this.s.avExtraCombats || 0) > 0) {
        // Tras la principal 2 ya no hay combate que termine: se vuelve a la principal 1 y el primer combate
        // adicional es el siguiente; el segundo empieza al terminar ese.
        this.s.phase = 'main1';
        this.s.avExtraCombats--;
      }
      return r;
    };
  }

  const prevEndCombat = P.endCombat;
  P.endCombat = function () {
    const r = prevEndCombat.apply(this, arguments);
    if (this.s.winner === null && this.s.phase === 'main2' && (this.s.l96CombatMain || 0) > 0) {
      this.s.l96CombatMain--;
      this.s.phase = 'main1';
      this.log('Fase principal adicional.');
    }
    return r;
  };

  const prevStartTurn = P.startTurn;
  P.startTurn = function () {
    this.s.l96CombatMain = 0;
    return prevStartTurn.apply(this, arguments);
  };

  /* ── 2. Dados visibles ──────────────────────────────────────────────────────────────────── */
  // Se saca el número con el azar del duelo y se le devuelve el mismo valor a la siguiente llamada: la tirada
  // que hace el efecto original es exactamente la anunciada y la semilla avanza igual que antes.
  function preRoll(g, sides) {
    const r = g.random();
    return { r, n: 1 + Math.floor(r * sides) };
  }
  function withPresetRandom(g, values, fn) {
    const own = Object.prototype.hasOwnProperty.call(g, 'random');
    const orig = g.random;
    const queue = values.slice();
    g.random = function () { return queue.length ? queue.shift() : orig.apply(g, arguments); };
    try { return fn(); } finally { if (own) g.random = orig; else delete g.random; }
  }

  if (typeof AV.l84EarthCult === 'function') {
    const prevEarth = AV.l84EarthCult;
    AV.l84EarthCult = function (o, ctx) {
      const g = this, args = arguments;
      const { r, n } = preRoll(g, 20);
      const outcome = n <= 9 ? 'Cada jugador sacrifica un permanente'
        : n <= 19 ? 'Cada rival sacrifica un permanente' : 'Cada rival sacrifica dos permanentes';
      g.emit({ t: 'roll', pl: ctx.pl, sides: 20, n, name: 'Earth-Cult Elemental', id: 'mox41b_earth_cult_elemental',
        uid: ctx.src ? ctx.src.uid : null, outcome, ranges: ['1–9', '10–19', '20'] });
      return withPresetRandom(g, [r], () => prevEarth.apply(g, args));
    };
  }

  const prevChoose = P.chooseExtra;
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, kind = q && q.action && q.action.kind;
    if (q && q.type === 'choice' && (kind === 'l89_delina_target' || kind === 'l89_delina_reroll')) {
      const ch = q.choices && q.choices[index];
      const v = ch && !ch.disabled ? ch.value : null;
      const tuid = kind === 'l89_delina_target' ? v : (v ? q.action.targetUid : null);
      const t = tuid != null ? this.find(tuid) : null;
      if (t && t.pl === q.pl) {
        const g = this, args = arguments;
        const { r, n } = preRoll(g, 20);
        const tn = (C[t.id] && C[t.id].name) || 'la criatura';
        g.emit({ t: 'roll', pl: q.pl, sides: 20, n, name: 'Delina, Wild Mage', id: 'c89_delina_wild_mage',
          outcome: n >= 15 ? `Copia de ${tn} · puedes volver a tirar` : `Copia de ${tn}`, ranges: ['1–14', '15–20'] });
        return withPresetRandom(g, [r], () => prevChoose.apply(g, args));
      }
    }
    return prevChoose.apply(this, arguments);
  };

  /* ── 3 y 5. Habilidades activadas visibles y elección de criatura al equipar ───────────── */
  const cleanLabel = s => String(s || 'Habilidad').replace(/\{[^}]*\}/g, '').replace(/[\s·:,-]+$/g, '').trim() || 'Habilidad';
  const grantsHaste = c => !!((mechOf(C[c.id]).equip || {}).kw || []).includes('haste');
  function canSwing(g, t, haste) {
    if (!t || !g.isCreature(t) || t.tapped) return false;
    if (g.kw(t, 'defender')) return false;
    if (t.sick && !haste && !g.kw(t, 'haste')) return false;
    return true;
  }
  function scoreEquipTarget(g, eq, t) {
    const val = AI && AI.val ? AI.val(g, t) : (g.stats(t).p || 0);
    return val + (canSwing(g, t, grantsHaste(eq)) ? 40 : 0) + (g.kw(t, 'flying') ? 8 : 0) - (g.kw(t, 'defender') ? 40 : 0);
  }

  const prevUse = P.useAbility;
  P.useAbility = function (pl, source, k, target) {
    const c = this.current ? this.current(source) : null;
    const list = c ? this.abilities(c) : [];
    const a = list[k];
    if (!c || !a || a.kind === 'mana' || a.mana) return prevUse.apply(this, arguments);
    const ev = { t: 'ability', pl, uid: c.uid, id: c.id, name: cleanLabel(a.label), kind: a.kind || null, target: target != null ? target : null };
    this.emit(ev);
    const before = c.attached ? c.attached.uid : null;
    const r = prevUse.apply(this, arguments);
    const q = this.s.pending;
    const askedTarget = !!(q && q.action && q.action.kind === 'col_ability_target' && target == null);
    if (!r || askedTarget) {
      const ix = this.fx.indexOf(ev);
      if (ix >= 0) this.fx.splice(ix, 1);                // aún no se ha usado: se anunciará al elegir objetivo
      if (askedTarget && (a.kind === 'equip' || a.mechEquip)) {
        for (const ch of q.choices || []) {
          const t = ch.value != null ? this.find(ch.value) : null;
          if (t) ch.score = scoreEquipTarget(this, c, t);
        }
      }
      return r;
    }
    if ((a.kind === 'equip' || a.mechEquip) && c.attached && c.attached.uid !== before) {
      const t = this.find(c.attached.uid);
      this.emit({ t: 'attach', pl, uid: c.uid, id: c.id, to: c.attached.uid, toId: t ? t.id : null });
    }
    return r;
  };

  /* Etiqueta: «Equipar · {2}» repetía el coste, que la interfaz ya pinta aparte (UI.abilityMana). */
  const prevAbilities = P.abilities;
  P.abilities = function (c) {
    const out = prevAbilities.apply(this, arguments);
    if (Array.isArray(out)) {
      for (const a of out) {
        if (a && a.mechEquip && typeof a.label === 'string' && /^Equipar · (\{[^}]*\})+$/.test(a.label)) a.label = 'Equipar';
      }
    }
    return out;
  };

  /* ── 4. La IA equipa antes de lanzar hechizos si alguien puede atacar ─────────────────── */
  function equipPlan(g, i) {
    const s = g.s;
    if (s.phase !== 'main1' || s.active !== i || s.pending || s.winner !== null) return null;
    for (const c of g.P(i).field) {
      if (!mechOf(C[c.id]).equip) continue;
      if (c.attached && g.current(c.attached)) continue;
      if (g.blanked(c) || !g.canActivate(c.uid)) continue;
      if (g._aiSkipUids && g._aiSkipUids['ab:' + c.uid]) continue;
      if (((g._aiActCounts && g._aiActCounts[c.uid]) || 0) >= 2) continue;
      const abs = g.abilities(c), k = abs.findIndex(a => a.mechEquip || a.kind === 'equip');
      if (k < 0 || !g.abilityOK(c, abs[k], k)) continue;
      const haste = grantsHaste(c);
      if (!g.abilityTargets(c, abs[k]).some(u => canSwing(g, g.find(u), haste))) continue;
      return c;
    }
    return null;
  }
  if (AI && typeof AI.next === 'function') {
    const prevNext = AI.next;
    AI.next = function (g, i) {
      const a = prevNext.apply(this, arguments);
      if (!a || a.type !== 'play') return a;
      const card = g.P(i).hand.find(x => x.uid === a.uid);
      if (card && C[card.id] && C[card.id].type === 'land') return a;   // la tierra primero
      const eq = equipPlan(g, i);
      return eq ? { type: 'ability', uid: eq.uid } : a;
    };
  }

  MR.lote096 = { addCombatThenMain, preRoll, withPresetRandom, cleanLabel, canSwing, scoreEquipTarget, equipPlan };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
