/* v0.2.40: Motor de reglas para Disa the Restless y el Sobre C21 (Lhurgoyfs, cementerio, cambiaformas y Jund). */
(function (MR) {
  'use strict';
  const P = MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS;
  const B = {};
  for (const k of [
    'stats', 'kw', 'kws', 'isCreature', 'permanentType', 'enter', 'die', 'op', 'chooseExtra',
    'abilities', 'abilityOK', 'useAbility', 'manaSources', 'pay', 'spellCost', 'legal',
    'avCombatHit', 'declareAttackers', 'afterCast', 'finishStartTurn', 'mill', 'discard',
    'canCastGrave', 'castGrave', 'gravePermission', 'b2GraveAbilities', 'b2UseGrave',
    'canExternal', 'castExternal', 'damageToPlayer', 'hurt', 'destroy', 'emit', 'sba', 'graveEvents'
  ]) B[k] = P[k];

  const M = d => (d && d.mech) || {};

  /* ───────── Contadores de cementerio y helpers Lhurgoyf / Changeling ───────── */
  function cardTypesInAllGraves(g) {
    const set = new Set();
    for (const pl of [0, 1]) {
      for (const c of g.P(pl).grave) {
        const d = C[c.id];
        if (!d) continue;
        const cts = Array.isArray(d.cardTypes) && d.cardTypes.length ? d.cardTypes : [d.type];
        for (const t of cts) if (t) set.add(t);
      }
    }
    return set.size;
  }
  function creaturesInAllGraves(g) {
    let n = 0;
    for (const pl of [0, 1]) {
      for (const c of g.P(pl).grave) {
        const d = C[c.id];
        if (d && (d.type === 'creature' || (d.cardTypes || []).includes('creature'))) n++;
      }
    }
    return n;
  }
  function maxPowerInAllGraves(g) {
    let best = 0;
    for (const pl of [0, 1]) {
      for (const c of g.P(pl).grave) {
        const d = C[c.id];
        if (!d || !(d.type === 'creature' || (d.cardTypes || []).includes('creature'))) continue;
        let p = d.p || 0;
        if (M(d).goyfTypes) p = cardTypesInAllGraves(g);
        else if (M(d).goyfCreatures) p = creaturesInAllGraves(g);
        if (p > best) best = p;
      }
    }
    return best;
  }
  function hasNexus(g, pl) {
    return g.P(pl).field.some(c => !g.blanked(c) && (M(C[c.id]).maskwoodNexus || (C[c.id]?.col?.nexus)));
  }
  function isLhurgoyfCard(g, pl, d) {
    if (!d) return false;
    if (d.changeling) return true;
    if ((d.types || []).includes('Lhurgoyf') || (d.sub || '').includes('Lhurgoyf')) return true;
    const isCrea = d.type === 'creature' || (d.cardTypes || []).includes('creature');
    if (isCrea && hasNexus(g, pl)) return true;
    return false;
  }
  function isLhurgoyfPerm(g, c) {
    if (!c) return false;
    if (c.mutavaultTurn === g.s.turn) return true;
    return g.hasType(c, 'Lhurgoyf');
  }
  function controlsLandType(g, pl, type) {
    return g.lands(pl).some(l => (C[l.id].landTypes || []).includes(type));
  }
  function controlsDisa(g, pl) {
    return g.P(pl).field.some(c => !g.blanked(c) && M(C[c.id]).disaRestless);
  }
  const konrads = (g, pl) => g.P(pl).field.filter(c => !g.blanked(c) && M(C[c.id]).syrKonrad);
  const triggerKonrad = (g, c) => g.q.push({ pl: c.pl, src: { id: c.id, uid: c.uid, pl: c.pl, instance: c.instance },
    ops: [{ k: 'mech', a: 'disa_konradDamage' }], name: C[c.id].name });

  P.graveEvents = function () {
    const previous = this.s.b1Graves;
    B.graveEvents.call(this);
    if (!previous) return;
    for (const pl of [0, 1]) {
      const removed = previous[pl].filter(uid => !this.s.b1Graves[pl].includes(uid));
      if (!removed.length) continue;
      for (const c of konrads(this, pl)) for (const uid of removed) triggerKonrad(this, c);
    }
  };

  /* Disa + Syr Konrad: cuando una carta entra al cementerio desde biblioteca/mano (no campo) */
  function onCardPutIntoGraveFromNonField(g, pl, card) {
    if (!card || card._disaSeen === g.s.turn + ':' + g.P(pl).grave.length) return;
    card._disaSeen = g.s.turn + ':' + g.P(pl).grave.length;
    card.graveTurn = g.s.turn;
    const d = C[card.id];
    if (!d) return;
    const isCrea = d.type === 'creature' || (d.cardTypes || []).includes('creature');
    if (isCrea) for (const side of [0, 1]) for (const c of konrads(g, side)) triggerKonrad(g, c);
    const isPerm = d.type !== 'instant' && d.type !== 'sorcery';
    if (isPerm && isLhurgoyfCard(g, pl, d) && controlsDisa(g, pl)) {
      const gr = g.P(pl).grave;
      const idx = gr.findIndex(x => x.uid === card.uid);
      if (idx >= 0) {
        const [moved] = gr.splice(idx, 1);
        g.log(`Disa pone ${d.name} del cementerio directo al campo de batalla.`);
        g.enter(pl, moved, { fromGrave: true });
      }
    }
  }

  function millWithTriggers(g, pl, n) {
    const p = g.P(pl);
    const milled = [];
    for (let i = 0; i < n; i++) {
      const hasMain = p.lib.length > 0;
      const hasLand = g.s.rush && Array.isArray(p.landLib) && p.landLib.length > 0;
      if (!hasMain && !hasLand) break;
      const fromLand = hasLand && (!hasMain || g.random() < 0.5);
      const card = fromLand ? p.landLib.shift() : p.lib.shift();
      card.graveTurn = g.s.turn;
      p.grave.push(card);
      milled.push(card);
      g.emit({ t: 'mill', pl, uid: card.uid, id: card.id });
      onCardPutIntoGraveFromNonField(g, pl, card);
    }
    return milled;
  }

  /* ───────── Mutavault como criatura 2/2 ───────── */
  P.isCreature = function (c) {
    if (c && c.mutavaultTurn === this.s.turn) return true;
    return B.isCreature.call(this, c);
  };

  /* ───────── Estadísticas dinámicas (Goyfs, Coram, Multani, Mutavault, Altar, Exaltado) ───────── */
  P.stats = function (c) {
    const st = B.stats.call(this, c);
    if (!c) return st;
    const d = C[c.id];
    if (!d) return st;
    const m = M(d);
    if (c.mutavaultTurn === this.s.turn) {
      st.p = Math.max(st.p, 2) + (c.counters || 0) + (c.tp || 0);
      st.t = Math.max(st.t, 2) + (c.counters || 0) + (c.tt || 0);
      return st;
    }
    if (m.goyfTypes) {
      const n = cardTypesInAllGraves(this);
      st.p += n;
      st.t += n;
    } else if (m.goyfCreatures === 'p1' && !this.blanked(c)) {
      const n = creaturesInAllGraves(this);
      st.p += n;
      st.t += n;
    } else if (m.goyfCreatures === 'eq' && !this.blanked(c)) {
      const n = creaturesInAllGraves(this);
      st.p += n;
      st.t += n;
    } else if (m.goyfCreatures === 'p4') {
      const n = creaturesInAllGraves(this);
      st.p += n;
    }
    if (m.coramUndertaker && this.s.active === c.pl && !this.blanked(c)) {
      st.p += maxPowerInAllGraves(this);
    }
    if (m.multaniLands && !this.blanked(c)) {
      const landCount = this.lands(c.pl).length + this.P(c.pl).grave.filter(x => C[x.id] && C[x.id].type === 'land').length;
      st.p += landCount;
      st.t += landCount;
    }
    return st;
  };

  /* ───────── Palabras clave dinámicas (Anger, Brawn, Altar of the Goyf) ───────── */
  P.kw = function (c, k) {
    if (B.kw.call(this, c, k)) return true;
    if (!c || !this.isCreature(c)) return false;
    const pl = c.pl;
    if (k === 'haste' && this.P(pl).grave.some(x => M(C[x.id]).graveGrant?.kw === 'haste') && controlsLandType(this, pl, 'Mountain')) return true;
    if (k === 'trample' && this.P(pl).grave.some(x => M(C[x.id]).graveGrant?.kw === 'trample') && controlsLandType(this, pl, 'Forest')) return true;
    if (k === 'trample' && isLhurgoyfPerm(this, c) && this.P(pl).field.some(x => !this.blanked(x) && M(C[x.id]).altarGoyf)) return true;
    return false;
  };
  P.kws = function (c) {
    const list = B.kws.call(this, c);
    for (const k of ['haste', 'trample']) {
      if (!list.includes(k) && this.kw(c, k)) list.push(k);
    }
    return list;
  };

  /* ───────── Interceptar emit(mill/discard) universal para Disa, Syr Konrad y Madness ───────── */
  if (B.emit) {
    P.emit = function (ev) {
      const res = B.emit.call(this, ev);
      if (ev && ['mill', 'discard', 'graveMove'].includes(ev.t) && ev.pl != null) {
        const gr = this.P(ev.pl).grave;
        let targets = [];
        if (Array.isArray(ev.uids)) {
          targets = ev.uids.map(uid => gr.find(x => x.uid === uid)).filter(Boolean);
        } else if (ev.uid != null) {
          const card = gr.find(x => x.uid === ev.uid);
          if (card) targets.push(card);
        } else if (Array.isArray(ev.ids) && ev.ids.length) {
          targets = gr.slice(-ev.ids.length);
        }
        for (const card of targets) {
          const d = C[card.id];
          if (ev.t === 'discard' && d && M(d).madness && this.payment(ev.pl, MR.parseCost(M(d).madness)) !== null) {
            card.madnessTurn = this.s.turn;
          }
          onCardPutIntoGraveFromNonField(this, ev.pl, card);
        }
      }
      return res;
    };
  }
  /* ───────── Interceptar mill y discard para Disa, Syr Konrad y Madness (Necrogoyf) ───────── */
  if (B.mill) {
    P.mill = function (pl, n) {
      const before = this.P(pl).grave.length;
      const res = B.mill.call(this, pl, n);
      const added = this.P(pl).grave.slice(before);
      for (const card of added) onCardPutIntoGraveFromNonField(this, pl, card);
      return res;
    };
  }
  if (B.discard) {
    P.discard = function (pl, uid, ...rest) {
      const before = this.P(pl).grave.length;
      const res = B.discard.call(this, pl, uid, ...rest);
      if (res) {
        const added = this.P(pl).grave.slice(before);
        for (const card of added) {
          const d = C[card.id];
          if (d && M(d).madness && this.payment(pl, MR.parseCost(M(d).madness)) !== null) {
            card.madnessTurn = this.s.turn;
          }
          onCardPutIntoGraveFromNonField(this, pl, card);
        }
      }
      return res;
    };
  }

  /* ───────── ETB: Pyrogoyf, Rhythm of the Wild (Riot), Springheart Nantuko (Landfall) ───────── */
  P.enter = function (pl, card, opts) {
    const res = B.enter.call(this, pl, card, opts);
    const perm = this.find(card.uid);
    if (!perm) return res;
    const d = C[perm.id];
    if (!d) return res;

    // Riot (Rhythm of the Wild) para criaturas no ficha
    if (!perm.token && this.isCreature(perm) && this.P(pl).field.some(x => !this.blanked(x) && M(C[x.id]).rhythmWild)) {
      this.ask(pl, 'Rhythm of the Wild · Disturbio', `Elige bonificación para ${d.name}:`, { kind: 'disa_riot', uid: perm.uid }, [
        { label: 'Contador +1/+1', value: 'ctr', score: 8 },
        { label: 'Prisa hasta fin de turno', value: 'haste', score: 9 }
      ]);
    }

    // Pyrogoyf: cuando Pyrogoyf u otro Lhurgoyf entra bajo tu control
    if (this.isCreature(perm) && isLhurgoyfPerm(this, perm)) {
      const pyros = this.P(pl).field.filter(x => !this.blanked(x) && M(C[x.id]).pyrogoyf);
      for (const _p of pyros) {
        this.q.push({ pl, src: perm, ops: [{ k: 'mech', a: 'disa_pyroDamage', srcUid: perm.uid }], name: 'Pyrogoyf' });
      }
    }

    // Springheart Nantuko: Landfall -> crea Insecto 1/1
    if (d.type === 'land') {
      const nantukos = this.P(pl).field.filter(x => !this.blanked(x) && M(C[x.id]).springheartNantuko);
      for (const nk of nantukos) {
        this.createTokens(pl, 'c21t_insect', 1, {});
        this.log('Springheart Nantuko crea un Insecto 1/1 por Aterrizaje.');
      }
    }

    // Tarmogoyf Nest (Aura): elegir tierra que controlas para encantar
    if (M(d).tarmogoyfNest) {
      const myLands = this.lands(pl);
      if (!myLands.length) {
        sacPerm(this, perm);
        this.log('Tarmogoyf Nest va al cementerio al no haber tierras que encantar.');
      } else if (myLands.length === 1) {
        perm.attachedTo = myLands[0].uid;
        this.log(`Tarmogoyf Nest encanta ${C[myLands[0].id].name}.`);
      } else {
        const opts = myLands.map(l => ({
          label: `${C[l.id].name}${l.tapped ? ' (girada)' : ''}`,
          id: l.id,
          value: l.uid,
          score: l.tapped ? 5 : 10
        }));
        this.ask(pl, 'Tarmogoyf Nest · Encantar tierra', 'Elige una tierra que controlas para encantar.', { kind: 'disa_nest_enchant', uid: perm.uid, pl }, opts);
      }
    }
    return res;
  };

  /* ───────── Die: Syr Konrad ───────── */
  P.die = function (cs) {
    const list = Array.isArray(cs) ? cs : (cs ? [cs] : []);
    const deadCreas = list.filter(x => x && this.current(x) && this.isCreature(x));
    const observers = konrads(this, 0).concat(konrads(this, 1));
    const res = B.die.call(this, cs);
    for (const dead of deadCreas) for (const c of observers) if (c.uid !== dead.uid) triggerKonrad(this, c);
    return res;
  };

  /* ───────── Regeneración (Mortivore) y Spore Frog (Fog) ───────── */
  if (B.destroy) {
    P.destroy = function (c, noRegen) {
      if (c && !noRegen && c.regenShield === this.s.turn) {
        c.regenShield = null;
        c.damage = 0;
        c.tapped = true;
        this.log(`${C[c.id].name} se regenera.`);
        return false;
      }
      return B.destroy.call(this, c, noRegen);
    };
  }
  if (B.damageToPlayer) {
    P.damageToPlayer = function (pl, amt, from, source, combat) {
      if ((combat || this._b2Combat) && this.s.fogTurn === this.s.turn) {
        this.log('Spore Frog previene el daño de combate este turno.');
        return 0;
      }
      return B.damageToPlayer.call(this, pl, amt, from, source, combat);
    };
  }

  /* ───────── Daño de combate a jugador: Disa (Tarmogoyf) & Barrowgoyf ───────── */
  if (B.avCombatHit) {
    P.avCombatHit = function (atk, damagedPl, dmg) {
      if (this.s.fogTurn === this.s.turn) return;
      const res = B.avCombatHit.call(this, atk, damagedPl, dmg);
      const pl = atk && atk.pl;
      if (pl != null && dmg > 0) {
        // Disa: una vez por combate cuando una o más criaturas hacen daño de combate a un jugador
        if (controlsDisa(this, pl) && this.s.disaTokenCombat !== this.s.turn + ':' + (this.s.avCombatN || 0)) {
          this.s.disaTokenCombat = this.s.turn + ':' + (this.s.avCombatN || 0);
          this.createTokens(pl, 'c21t_tarmogoyf', 1, {});
          this.log('Disa crea una ficha Tarmogoyf.');
        }
        // Barrowgoyf: muele X y opcionalmente devuelve una criatura de entre ellas
        if (atk && !this.blanked(atk) && M(C[atk.id]).barrowgoyf) {
          const milled = millWithTriggers(this, pl, dmg);
          const creas = milled.filter(x => this.P(pl).grave.some(g => g.uid === x.uid) && C[x.id] && (C[x.id].type === 'creature' || (C[x.id].cardTypes || []).includes('creature')));
          if (creas.length) {
            const opts = creas.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 10 + (C[x.id].p || 0) }));
            opts.push({ label: 'No tomar ninguna', value: null, score: 0 });
            this.ask(pl, 'Barrowgoyf', 'Puedes devolver una de las criaturas molidas a tu mano.', { kind: 'disa_regrow_uid', pl }, opts);
          }
        }
      }
      return res;
    };
  }

  /* ───────── Declarar atacantes: Coram, Exaltado, Altar of the Goyf ───────── */
  P.declareAttackers = function (pl, uids) {
    const res = B.declareAttackers.call(this, pl, uids);
    if (!res) return res;
    const atks = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
    // Coram ataca: cada jugador muele 1
    for (const a of atks) {
      if (!this.blanked(a) && M(C[a.id]).coramUndertaker) {
        millWithTriggers(this, 0, 1);
        millWithTriggers(this, 1, 1);
        this.log('Coram hace que cada jugador muela 1 carta.');
      }
    }
    return res;
  };

  /* ───────── Mantenimiento: The Soul Stone (canalizada) y Necrogoyf ───────── */
  P.finishStartTurn = function (pl) {
    const res = B.finishStartTurn.call(this, pl);
    // The Soul Stone canalizada: reanima criatura objetivo del cementerio
    for (const perm of this.P(pl).field) {
      if (!this.blanked(perm) && M(C[perm.id]).soulStone && perm.harnessed) {
        const creas = this.P(pl).grave.filter(x => C[x.id] && (C[x.id].type === 'creature' || (C[x.id].cardTypes || []).includes('creature')));
        if (creas.length) {
          const opts = creas.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 12 + (C[x.id].p || 0) }));
          this.ask(pl, 'The Soul Stone · ∞', 'Elige una criatura de tu cementerio para devolver al campo.', { kind: 'disa_reanimate', pl }, opts);
        }
      }
    }
    // Necrogoyf en cualquier lado: el jugador activo descarta 1 carta
    for (const side of [0, 1]) {
      const necros = this.P(side).field.filter(x => !this.blanked(x) && M(C[x.id]).necrogoyfUpkeep);
      for (const _n of necros) {
        const h = this.P(pl).hand;
        if (!h.length) continue;
        if (pl === 1) {
          this.discard(1, h[h.length - 1].uid);
        } else {
          const opts = h.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: 1 }));
          this.ask(0, 'Necrogoyf', 'Descarta una carta al comienzo de tu mantenimiento.', { kind: 'disa_discard', pl: 0 }, opts);
        }
      }
    }
    return res;
  };

  /* ───────── Cascada (Bloodbraid Challenger) y Coste gratis (Deflecting Swat) ───────── */
  P.spellCost = function (pl, d, ctx) {
    if (d && M(d).freeWithLegendary && this.P(pl).field.some(c => this.isCreature(c) && C[c.id]?.legendary)) {
      return { g: 0, c: [] };
    }
    return B.spellCost.call(this, pl, d, ctx);
  };
  P.afterCast = function (pl, a, ...rest) {
    const res = B.afterCast.call(this, pl, a, ...rest);
    const d = a && a.card ? C[a.card.id] : a;
    if (d && M(d).cascade) {
      const maxMv = M(d).cascade;
      const p = this.P(pl), exiled = [];
      let hit = null;
      while (p.lib.length) {
        const top = p.lib.shift();
        const td = C[top.id];
        const mv = td ? MR.parseCost(td.cost).mv : 99;
        if (td && td.type !== 'land' && mv < maxMv) { hit = top; break; }
        exiled.push(top);
      }
      if (exiled.length) {
        this.shuffle(exiled);
        for (const x of exiled) p.lib.push(x);
      }
      if (hit) {
        const td = C[hit.id];
        this.log(`Cascada revela ${td.name} y lo lanza gratis.`);
        if (this.launch && (td.type === 'instant' || td.type === 'sorcery')) {
          const launched = this.launch(pl, { card: hit, zone: 'exile', targets: [], free: true });
          if (!launched) p.lib.push(hit);
        } else if (td.type === 'creature' || td.type === 'artifact' || td.type === 'enchantment') {
          this.enter(pl, hit, {});
        } else {
          p.lib.push(hit);
        }
      } else {
        this.log('Cascada no encontró cartas no tierra de coste menor.');
      }
    }
    return res;
  };

  /* ───────── Fuentes de maná (Ignoble Hierarch, The Soul Stone, Mutavault, Myriad Landscape) ───────── */
  P.manaSources = function (pl, cost) {
    const out = B.manaSources.call(this, pl, cost || { g: 0, c: [] });
    for (const c of this.P(pl).field) {
      if (c.tapped || this.blanked(c)) continue;
      if (out.some(x => x.uid === c.uid)) continue;
      const m = M(C[c.id]);
      if (m.manaColors && (!this.isCreature(c) || !c.sick || this.kw(c, 'haste'))) {
        const cols = Array.isArray(m.manaColors) ? m.manaColors.join('') : String(m.manaColors);
        out.push({ uid: c.uid, colors: cols, card: c });
      } else if (m.soulStone) {
        out.push({ uid: c.uid, colors: 'N', card: c });
      } else if (m.mutavault || m.myriadLandscape) {
        out.push({ uid: c.uid, colors: 'C', card: c });
      }
    }
    return out;
  };

  /* ───────── Permisos de cementerio (Escape Bloodbraid, Madness Necrogoyf, Coram, Multani) ───────── */
  P.gravePermission = function (pl, card) {
    if (B.gravePermission && B.gravePermission.call(this, pl, card)) return true;
    const d = C[card.id];
    if (!d) return false;
    if (M(d).escape && this.P(pl).grave.length >= M(d).escape.exile + 1) return true;
    if (M(d).madness && card.madnessTurn === this.s.turn) return true;
    if (this.s.active === pl && card.graveTurn === this.s.turn && this.P(pl).field.some(x => !this.blanked(x) && M(C[x.id]).coramUndertaker) && this.s.coramCastTurn !== this.s.turn) return true;
    return false;
  };
  P.b2GraveAbilities = function (pl, uid) {
    const out = B.b2GraveAbilities ? B.b2GraveAbilities.call(this, pl, uid) : [];
    const card = this.P(pl).grave.find(x => x.uid === uid);
    if (!card) return out;
    const d = C[card.id];
    if (d && M(d).multaniLands && this.canAct(pl) && this.lands(pl).length >= 2 && this.payment(pl, MR.parseCost('1V')) !== null) {
      out.push({ k: 901, a: { label: '1G, devolver 2 tierras: Recuperar Multani a tu mano', disaMultani: true } });
    }
    if (d && /* 042-no-dead-fanatic */ M(d).fanaticRhonas35 && this.canAct(pl) && this.payment(pl, MR.parseCost('2VV')) !== null) {
      out.push({ k: 902, a: { label: '2GG, exiliar: Eternizar Fanatic of Rhonas (ficha 4/4)', disaEternalize: true } });
    }
    return out;
  };
  P.b2UseGrave = function (pl, uid, k) {
    if (k === 901) {
      const p = this.P(pl);
      const idx = p.grave.findIndex(x => x.uid === uid);
      if (idx < 0 || this.lands(pl).length < 2 || !this.pay(pl, MR.parseCost('1V'))) return false;
      const lands = this.lands(pl).slice(0, 2);
      for (const l of lands) {
        const fi = p.field.findIndex(x => x.uid === l.uid);
        if (fi >= 0) { p.field.splice(fi, 1); p.hand.push(l); }
      }
      const [m] = p.grave.splice(idx, 1);
      p.hand.push(m);
      this.log('Multani vuelve del cementerio a tu mano.');
      this.graveEvents();
      return true;
    }
    if (k === 902) {
      const p = this.P(pl);
      const idx = p.grave.findIndex(x => x.uid === uid);
      if (idx < 0 || !this.canAct(pl) || !this.pay(pl, MR.parseCost('2VV'))) return false;
      const [ex] = p.grave.splice(idx, 1);
      p.exile.push(ex);
      this.createTokens(pl, 'c21t_fanatic_rhonas', 1, {});
      this.log('Eternizar: Fanatic of Rhonas entra como ficha Zombi Serpiente Druida 4/4.');
      this.graveEvents();
      return true;
    }
    return B.b2UseGrave ? B.b2UseGrave.call(this, pl, uid, k) : false;
  };

  /* ───────── SBA: Tarmogoyf Nest (Aura) cae al cementerio si su tierra encantada sale del campo ───────── */
  P.sba = function () {
    if (B.sba) B.sba.call(this);
    let fell = false;
    for (const pl of [0, 1]) {
      const nests = this.P(pl).field.filter(x => M(C[x.id]).tarmogoyfNest);
      for (const nest of nests) {
        const pending = this.s.pending && this.s.pending.action && this.s.pending.action.kind === 'disa_nest_enchant' && this.s.pending.action.uid === nest.uid;
        if (pending) continue;
        const host = nest.attachedTo != null ? this.find(nest.attachedTo) : null;
        if (!host || host.pl !== pl || !this.P(pl).field.some(f => f.uid === host.uid)) {
          sacPerm(this, nest);
          this.log('Tarmogoyf Nest va al cementerio al perder su tierra encantada.');
          fell = true;
        }
      }
    }
    if (fell && B.sba) B.sba.call(this);
  };

  function normCost(cost) {
    if (!cost) return { g: 0, c: [] };
    return typeof cost === 'string' ? MR.parseCost(cost) : cost;
  }

  /* ───────── Habilidades activadas en campo (Fetchlands, Sakura, Spore Frog, Soul Stone, Nexus, Mortivore, Konrad, Nest, Mutavault, Nantuko) ───────── */
  P.abilities = function (c) {
    const out = B.abilities ? B.abilities.call(this, c) : [];
    if (!c || this.blanked(c)) return out;
    const m = M(C[c.id]);
    if (m.fetchBasic) out.push({ label: '{T}, sacrificar: Buscar tierra básica', disaKind: 'fetchBasic', cost: MR.parseCost(''), tap: true });
    if (m.myriadLandscape) out.push({ label: '{2}, {T}, sacrificar: Buscar 2 tierras básicas', disaKind: 'myriad', cost: MR.parseCost('2'), tap: true });
    if (m.sakuraElder) out.push({ label: 'Sacrificar: Buscar tierra básica girada', disaKind: 'sakura', cost: MR.parseCost('') });
    if (m.sporeFrog) out.push({ label: 'Sacrificar: Prevenir todo el daño de combate este turno', disaKind: 'sporeFrog', cost: MR.parseCost('') });
    if (m.maskwoodNexus) out.push({ label: '{3}, {T}: Crear Cambiaformas 2/2', disaKind: 'nexusToken', cost: MR.parseCost('3'), tap: true });
    if (m.syrKonrad) out.push({ label: '{1}{B}: Cada jugador muele 1 carta', disaKind: 'konradMill', cost: MR.parseCost('1N') });
    if (m.regenerateCost) out.push({ label: '{B}: Regenerar Mortivore', disaKind: 'regen', cost: MR.parseCost('N') });
    if (m.tarmogoyfNest) out.push({ label: '{1}{G}, girar tierra encantada: Crear Tarmogoyf', disaKind: 'nestGoyf', cost: MR.parseCost('1V') });
    if (m.mutavault) out.push({ label: '{1}: Convertir en criatura 2/2 con todos los tipos', disaKind: 'mutavaultAnim', cost: MR.parseCost('1') });
    if (m.soulStone && !c.harnessed) out.push({ label: '{6}{B}, {T}, exiliar criatura: Canalizar La Gema del Alma', disaKind: 'harnessSoul', cost: MR.parseCost('6N'), tap: true });
    if (m.springheartNantuko) out.push({ label: '{1}{G}: Copiar otra criatura tuya (1/turno)', disaKind: 'nantukoCopy', cost: MR.parseCost('1V'), onceTurn: true });
    return out;
  };
  P.abilityOK = function (c, a, k) {
    if (!a || !a.disaKind) return B.abilityOK.call(this, c, a, k);
    if (!this.canInstant(c.pl)) return false;
    if (a.tap && c.tapped) return false;
    if (a.onceTurn && c.disaUsedTurn === this.s.turn) return false;
    if (a.disaKind === 'harnessSoul' && !this.creatures(c.pl).length) return false;
    if (a.disaKind === 'nantukoCopy' && this.creatures(c.pl).filter(x => x.uid !== c.uid).length === 0) return false;
    const cost = normCost(a.cost);
    if (a.disaKind === 'nestGoyf') {
      const host = c.attachedTo != null ? this.find(c.attachedTo) : null;
      if (!host || host.pl !== c.pl || host.tapped || !this.P(c.pl).field.some(f => f.uid === host.uid)) return false;
      host.tapped = true;
      const ok = this.payment(c.pl, cost) !== null;
      host.tapped = false;
      return ok;
    }
    if (cost.g || (cost.c && cost.c.length)) {
      if (a.tap) c.tapped = true;
      let ok;
      try { ok = this.payment(c.pl, cost) !== null; } finally { if (a.tap) c.tapped = false; }
      if (!ok) return false;
    }
    return true;
  };
  P.useAbility = function (pl, ref, k, ...rest) {
    const c = this.find(ref.uid);
    const a = c && this.abilities(c)[k];
    if (!a || !a.disaKind) return B.useAbility.call(this, pl, ref, k, ...rest);
    if (!this.abilityOK(c, a, k)) return false;
    const cost = normCost(a.cost);
    if (a.disaKind === 'nestGoyf') {
      const host = c.attachedTo != null ? this.find(c.attachedTo) : null;
      if (!host || host.pl !== pl || host.tapped) return false;
      host.tapped = true;
      if (!this.pay(pl, cost)) {
        host.tapped = false;
        return false;
      }
      this.emit({ t: 'tap', uid: host.uid });
      this.createTokens(pl, 'c21t_tarmogoyf', 1, {});
      this.log(`Tarmogoyf Nest gira ${C[host.id].name} y crea una ficha Tarmogoyf.`);
      return true;
    }
    if (a.tap) c.tapped = true;
    if ((cost.g || (cost.c && cost.c.length)) && !this.pay(pl, cost)) { if (a.tap) c.tapped = false; return false; }
    if (a.tap) this.emit({ t: 'tap', uid: c.uid });
    if (a.onceTurn) c.disaUsedTurn = this.s.turn;
    const p = this.P(pl);
    switch (a.disaKind) {
      case 'fetchBasic': {
        sacPerm(this, c);
        if (c.id === 'c21_evolving_wilds') fetchBasicLand(this, pl, 1, true, null, true);
        else this.searchDisa56(pl, M(C[c.id]).fetchBasic.untapAt4 ? 'passage' : 'expanse', c.id);
        return true;
      }
      case 'myriad': {
        sacPerm(this, c);
        this.searchDisa56(pl, 'myriad', c.id);
        return true;
      }
      case 'sakura': {
        sacPerm(this, c);
        fetchBasicLand(this, pl, 1, true, null, true);
        return true;
      }
      case 'sporeFrog': {
        sacPerm(this, c);
        this.s.fogTurn = this.s.turn;
        this.log('Spore Frog previene todo el daño de combate este turno.');
        return true;
      }
      case 'nexusToken': {
        this.createTokens(pl, 'c21t_shapeshifter', 1, {});
        this.log('Maskwood Nexus crea un Cambiaformas 2/2.');
        return true;
      }
      case 'konradMill': {
        millWithTriggers(this, 0, 1);
        millWithTriggers(this, 1, 1);
        this.log('Syr Konrad hace que cada jugador muela 1 carta.');
        return true;
      }
      case 'regen': {
        if (c.regen56?.turn !== this.s.turn) c.regen56 = { turn: this.s.turn, remaining: 0 };
        c.regen56.remaining++;
        this.log('Mortivore prepara su regeneración para este turno.');
        return true;
      }
      case 'mutavaultAnim': {
        c.mutavaultTurn = this.s.turn;
        this.log('Mutavault se convierte en criatura 2/2 con todos los tipos.');
        return true;
      }
      case 'harnessSoul': {
        const creas = this.creatures(pl);
        if (pl === 0 && creas.length > 1) {
          const opts = creas.map(x => ({ label: C[x.id].name, id: x.id, value: x.uid, score: -(this.stats(x).p || 0) }));
          this.ask(pl, 'The Soul Stone · exiliar criatura', 'Elige una criatura que controlas para exiliar y canalizar La Gema del Alma.', { kind: 'disa_harness_exile', pl, stoneUid: c.uid }, opts);
          return true;
        }
        const sac = creas.sort((x, y) => this.stats(x).p - this.stats(y).p)[0];
        if (sac) {
          const idx = p.field.findIndex(x => x.uid === sac.uid);
          if (idx >= 0) { p.field.splice(idx, 1); p.exile.push(sac); this.emit({ t: 'exile', uid: sac.uid }); }
        }
        c.harnessed = true;
        this.log('The Soul Stone ha sido canalizada.');
        return true;
      }
      case 'nantukoCopy': {
        const others = this.creatures(pl).filter(x => x.uid !== c.uid);
        if (others.length) {
          const best = others.sort((x, y) => this.stats(y).p - this.stats(x).p)[0];
          this.createTokens(pl, best.id, 1, {});
          this.log(`Springheart Nantuko crea una ficha copia de ${C[best.id].name}.`);
        }
        return true;
      }
    }
    return true;
  };

  function sacPerm(g, c) {
    if (!c) return;
    if (g.sacrifice) g.sacrifice([c]);
    else if (g.die) g.die([c]);
    else {
      const p = g.P(c.pl), i = p.field.findIndex(x => x.uid === c.uid);
      if (i >= 0) { const [m] = p.field.splice(i, 1); if (!m.token) p.grave.push(m); }
    }
  }
  function fetchBasicLand(g, pl, count, tapped, allowedEls, canFail = false) {
    const p = g.P(pl);
    const zone = g.basicSearchZone ? g.basicSearchZone(pl) : p.lib;
    const legal = zone.filter(x => C[x.id] && C[x.id].basic && (!allowedEls || allowedEls.includes(C[x.id].el)));
    if (!legal.length || !count) { g.shuffle(zone); return; }
    // Agrupar por tipo de tierra básica disponible en biblioteca
    const byId = new Map();
    for (const c of legal) if (!byId.has(c.id)) byId.set(c.id, c);
    if (pl === 0 && !p.ai && (byId.size > 1 || canFail)) {
      const opts = [...byId.values()].map(c => ({
        label: C[c.id].name,
        id: c.id,
        value: c.id,
        score: 10
      }));
      if (canFail) opts.push({ label: 'Barajar sin encontrar tierra', value: null, score: 0 });
      g.ask(0, 'Buscar tierra básica', `Elige una tierra básica de tu biblioteca${tapped ? ' (entra girada)' : ''}.`, {
        kind: 'disa_fetch_basic',
        pl: 0,
        left: count,
        tapped: !!tapped,
        allowedEls: allowedEls ? allowedEls.slice() : null
      }, opts);
      return;
    }
    // Si solo hay un tipo o es la IA, priorizar colores que necesite la mano
    const need = g.colorNeeds ? g.colorNeeds(pl) : {};
    for (let n = 0; n < count; n++) {
      const cands = zone.filter(x => C[x.id] && C[x.id].basic && (!allowedEls || allowedEls.includes(C[x.id].el)));
      if (!cands.length) break;
      cands.sort((a, b) => (need[C[b.id].el] || 0) - (need[C[a.id].el] || 0));
      const idx = zone.indexOf(cands[0]);
      if (idx < 0) break;
      const [land] = zone.splice(idx, 1);
      g.enter(pl, land, { tapped: !!tapped });
    }
    g.shuffle(zone);
  }

  /* ───────── Objetivos especiales (Putrefy: artOrCrea) ───────── */
  P.legal = function (pl, d, slot, chosen) {
    if (d && M(d).putrefyTarget && slot === 0) {
      const out = [];
      for (const side of [0, 1]) {
        for (const c of this.P(side).field) {
          if (side !== pl && this.hexproof && this.hexproof(c)) continue;
          if (this.isCreature(c) || (C[c.id] && (C[c.id].type === 'artifact' || (C[c.id].cardTypes || []).includes('artifact')))) out.push(c.uid);
        }
      }
      return out;
    }
    return B.legal.call(this, pl, d, slot, chosen);
  };

  /* ───────── Operaciones personalizadas { k: 'disa', a: ... } ───────── */
  P.op = function (o, ctx) {
    if (!o || o.k !== 'mech' || !String(o.a || '').startsWith('disa_')) return B.op.call(this, o, ctx);
    const pl = ctx.pl, p = this.P(pl);
    switch (o.a.slice(5)) {
      case 'konradDamage': {
        const dealt = this.damageToPlayer(1 - pl, 1, pl, ctx.src);
        if (dealt > 0 && (this.current(ctx.src)?.tkw || []).includes('lifelink')) this.gain(pl, dealt);
        return;
      }
      case 'cultivate': {
        fetchBasicLand(this, pl, 1, true);
        const zone = this.basicSearchZone ? this.basicSearchZone(pl) : p.lib;
        const idx = zone.findIndex(x => C[x.id] && C[x.id].basic);
        if (idx >= 0) { const [land] = zone.splice(idx, 1); p.hand.push(land); this.shuffle(zone); }
        return;
      }
      case 'mutavaultToken':
        this.createTokens(pl, 'c21t_mutavault', 1, { tapped: true });
        return;
      case 'impulseExile': {
        if (!p.lib.length) return;
        const card = p.lib.shift();
        card.playPl = pl;
        card.sizzling56 = this.s.turn;
        card.playUntil = Number.MAX_SAFE_INTEGER;
        card.playableUntilTurn = card.playUntil;
        p.exile.push(card);
        this.emit({ t: 'exile', pl, uid: card.uid, id: card.id });
        this.log(`Sizzling Changeling exilia ${C[card.id].name}; puedes jugarla hasta tu próximo turno.`);
        return;
      }
      case 'putrefy': {
        const t = this.find(ctx.targets && ctx.targets[0]);
        if (t && !this.kw(t, 'indestructible')) this.die([t]);
        return;
      }
      case 'naturesLore': {
        let zone = p.lib;
        let idx = zone.findIndex(x => C[x.id] && C[x.id].type === 'land' && (C[x.id].el || '').includes('V'));
        if (idx < 0 && this.s.rush && Array.isArray(p.landLib)) {
          zone = p.landLib;
          idx = zone.findIndex(x => C[x.id] && C[x.id].type === 'land' && (C[x.id].el || '').includes('V'));
        }
        if (idx >= 0) {
          const [land] = zone.splice(idx, 1);
          this.enter(pl, land, { tapped: false });
          this.shuffle(zone);
        }
        return;
      }
      case 'riveteersOverlook': {
        const source = this.current(ctx.src);
        if (!source || source.pl !== pl) return;
        sacPerm(this, source);
        if (!this.current(source)) this.q.push({ pl, src: source, name: C[source.id].name, ops: [{ k: 'mech', a: 'overlook56Search' }] });
        return;
      }
      case 'chandrasIgnition': {
        const t = this.find(ctx.targets && ctx.targets[0]);
        if (!t) return;
        const dmg = Math.max(0, this.stats(t).p);
        if (dmg <= 0) return;
        const hasDT = this.kw(t, 'deathtouch');
        let dealt = 0;
        for (const side of [0, 1]) {
          for (const c of this.creatures(side).slice()) {
            if (c.uid !== t.uid) dealt += (this.hurt(c, dmg, hasDT, pl, t) || 0);
          }
        }
        dealt += (this.damageToPlayer ? this.damageToPlayer(1 - pl, dmg, pl, t) : (this.hit(1 - pl, dmg), dmg));
        if (this.kw(t, 'lifelink') && dealt > 0) this.gain(pl, dealt);
        return;
      }
      case 'dreadSummons': {
        const x = ctx.x || 0;
        if (x <= 0) return;
        const m0 = millWithTriggers(this, 0, x);
        const m1 = millWithTriggers(this, 1, x);
        const creas = m0.concat(m1).filter(c => C[c.id] && (C[c.id].type === 'creature' || (C[c.id].cardTypes || []).includes('creature'))).length;
        if (creas > 0) for (const token of this.createTokens(pl, 'c21t_zombie', creas)) token.tapped = true;
        return;
      }
      case 'deflectingSwat': {
        for (const c of this.creatures(pl)) {
          c.tkw = (c.tkw || []).concat('hexproof');
        }
        this.log('Deflecting Swat protege a tus criaturas con antimaleficio hasta fin de turno.');
        return;
      }
      case 'buriedAlive': return this.searchDisa56(pl, 'buried', ctx.src?.id || 'mox41b_c21_buried_alive');
      case 'worldlyTutor': return this.searchDisa56(pl, 'worldly', ctx.src?.id || 'mox41b_c21_worldly_tutor');
      case 'regrow': {
        const match = c => {
          const d = C[c.id]; if (!d) return false;
          if (o.filter === 'creature') return d.type === 'creature' || (d.cardTypes || []).includes('creature');
          if (o.filter === 'land') return d.type === 'land';
          if (o.filter === 'creaOrLand') return d.type === 'land' || d.type === 'creature' || (d.cardTypes || []).includes('creature');
          return true;
        };
        const pool = p.grave.filter(match);
        if (!pool.length) return;
        const opts = pool.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: 8 + (C[c.id].p || 0) }));
        opts.push({ label: 'No devolver ninguna', value: null, score: 0 });
        this.ask(pl, 'Recuperar del cementerio', 'Elige una carta para devolver a tu mano.', { kind: 'disa_regrow_uid', pl }, opts);
        return;
      }
      case 'millAndRegrow': {
        millWithTriggers(this, pl, o.mill || 3);
        this.op({ k: 'mech', a: 'disa_regrow', filter: o.filter || 'any' }, ctx);
        return;
      }
      case 'digToGrave': {
        const n = o.n || 4, top = [];
        for (let i = 0; i < n; i++) {
          const hasMain = p.lib.length > 0;
          const hasLand = this.s.rush && Array.isArray(p.landLib) && p.landLib.length > 0;
          if (!hasMain && !hasLand) break;
          const fromLand = hasLand && (!hasMain || this.random() < 0.5);
          top.push(fromLand ? p.landLib.shift() : p.lib.shift());
        }
        if (!top.length) return;
        this.emit({ t: 'reveal', pl, ids: top.map(c => c.id), reason: 'library' });
        const match = c => {
          const d = C[c.id]; if (!d) return false;
          if (o.filter === 'land') return d.type === 'land';
          return d.type === 'land' || d.type === 'creature' || (d.cardTypes || []).includes('creature');
        };
        const legal = top.filter(match);
        if (!legal.length) {
          for (const c of top) { p.grave.push(c); onCardPutIntoGraveFromNonField(this, pl, c); }
          return;
        }
      const opts = top.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, disabled: !match(c), score: 9 }));
        opts.push({ label: 'Enviar todo al cementerio', value: null, score: 1 });
        this.ask(pl, 'Excavar biblioteca', 'Elige una carta para tu mano; el resto irá al cementerio.', { kind: 'disa_dig', pl, cards: top }, opts);
        return;
      }
      case 'noOneLeftBehind': {
        const creas = p.grave.filter(c => C[c.id] && (C[c.id].type === 'creature' || (C[c.id].cardTypes || []).includes('creature')));
        if (!creas.length) return;
        const opts = creas.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: 10 + (C[c.id].p || 0) }));
        this.ask(pl, 'No One Left Behind', 'Elige una criatura de tu cementerio para reanimar.', { kind: 'disa_reanimate', pl }, opts);
        return;
      }
      case 'pyroDamage': {
        const src = o.srcUid != null ? this.find(o.srcUid) : null;
        const dmg = Math.max(0, src ? this.stats(src).p : (o.dmg || 0));
        if (dmg <= 0) return;
        const opp = 1 - pl;
        const opts = [{ label: `Rival (${this.P(opp).name})`, value: 'P' + opp, score: 12 }];
        for (const c of this.creatures(opp)) {
          if (this.hexproof && this.hexproof(c)) continue;
          opts.push({ label: `${C[c.id].name} (${this.stats(c).p}/${this.stats(c).t})`, id: c.id, value: c.uid, score: this.stats(c).t - (c.damage || 0) <= dmg ? 16 : 8 });
        }
        this.ask(pl, `Pyrogoyf (${dmg} daño)`, 'Elige el objetivo del daño.', { kind: 'disa_pyro_dmg', pl, dmg, srcUid: o.srcUid }, opts);
        return;
      }
    }
  };

  /* ───────── Resolución de elecciones JSON-serializables (chooseExtra) ───────── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind || '').startsWith('disa_')) {
      return B.chooseExtra.call(this, index, inner);
    }
    if (!Number.isInteger(index) || !q.choices[index] || q.choices[index].disabled) return false;
    const a = q.action;
    const val = q.choices[index].value;
    this.s.pending = null;
    switch (a.kind) {
      case 'disa_nest_enchant': {
        const nest = this.find(a.uid);
        const land = val != null ? this.find(val) : null;
        if (nest) {
          if (land && land.pl === a.pl && this.P(a.pl).field.some(f => f.uid === land.uid)) {
            nest.attachedTo = land.uid;
            this.log(`Tarmogoyf Nest encanta ${C[land.id].name}.`);
          } else {
            sacPerm(this, nest);
          }
        }
        break;
      }
      case 'disa_riot': {
        const perm = this.find(a.uid);
        if (perm) {
          if (val === 'ctr') this.addCounters(perm, 1);
          else { perm.tkw = (perm.tkw || []).concat('haste'); perm.sick = false; }
        }
        break;
      }
      case 'disa_regrow_uid': {
        if (val != null) {
          const p = this.P(a.pl), idx = p.grave.findIndex(x => x.uid === val);
          if (idx >= 0) {
            const [c] = p.grave.splice(idx, 1);
            p.hand.push(c);
            this.emit({ t: 'draw', pl: a.pl, id: c.id, uid: c.uid, from: 'grave' });
          }
        }
        break;
      }
      case 'disa_harness_exile': {
        const p = this.P(a.pl);
        const stone = this.find(a.stoneUid);
        const idx = p.field.findIndex(x => x.uid === val);
        if (idx >= 0) { const [sac] = p.field.splice(idx, 1); p.exile.push(sac); this.emit({ t: 'exile', uid: sac.uid }); }
        if (stone) stone.harnessed = true;
        this.log('The Soul Stone ha sido canalizada.');
        this.flush();
        return;
      }
      case 'disa_reanimate': {
        if (val != null) {
          const p = this.P(a.pl), idx = p.grave.findIndex(x => x.uid === val);
          if (idx >= 0) {
            const [c] = p.grave.splice(idx, 1);
            this.enter(a.pl, c, {});
          this.graveEvents();
          }
        }
        break;
      }
      case 'disa_discard': {
        if (val != null) this.discard(a.pl, val);
        break;
      }
      case 'disa_tutor_top': {
        if (val != null) {
          const p = this.P(a.pl), idx = p.lib.findIndex(x => x.uid === val);
          if (idx >= 0) {
            const [c] = p.lib.splice(idx, 1);
            this.shuffle(p.lib);
            p.lib.unshift(c);
            this.log(`${C[c.id].name} fue colocada en el tope de la biblioteca.`);
          }
        }
        break;
      }
      case 'disa_dig': {
        const p = this.P(a.pl);
        for (const c of (a.cards || [])) {
          if (val != null && c.uid === val) p.hand.push(c);
          else { p.grave.push(c); onCardPutIntoGraveFromNonField(this, a.pl, c); }
        }
        break;
      }
      case 'disa_buried': {
        const p = this.P(a.pl);
        if (val != null) {
          const idx = p.lib.findIndex(x => x.uid === val);
          if (idx >= 0) {
            const [c] = p.lib.splice(idx, 1);
            p.grave.push(c);
            onCardPutIntoGraveFromNonField(this, a.pl, c);
          }
          const left = (a.left || 1) - 1;
          const creas = p.lib.filter(c => C[c.id] && (C[c.id].type === 'creature' || (C[c.id].cardTypes || []).includes('creature')));
          if (left > 0 && creas.length) {
            const opts = creas.slice(0, 12).map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: isLhurgoyfCard(this, a.pl, C[c.id]) ? 15 : 6 }));
            opts.push({ label: 'Terminar búsqueda', value: null, score: 0 });
            this.ask(a.pl, `Buried Alive (${4 - left}/3)`, 'Elige otra criatura para enviar al cementerio.', { kind: 'disa_buried', pl: a.pl, left }, opts);
            return true;
          }
        }
        this.shuffle(p.lib);
        break;
      }
      case 'disa_fetch_basic': {
        const p = this.P(a.pl);
        const zone = this.basicSearchZone ? this.basicSearchZone(a.pl) : p.lib;
        if (val != null) {
          const idx = zone.findIndex(x => x.id === val);
          if (idx >= 0) {
            const [land] = zone.splice(idx, 1);
            this.enter(a.pl, land, { tapped: !!a.tapped });
          }
        }
        const left = (a.left || 1) - 1;
        if (left > 0) {
          fetchBasicLand(this, a.pl, left, !!a.tapped, a.allowedEls);
          if (this.s.pending) return true;
        } else {
          this.shuffle(zone);
        }
        break;
      }
      case 'disa_pyro_dmg': {
        const src = a.srcUid != null ? this.find(a.srcUid) : null;
        if (typeof val === 'string' && val.startsWith('P')) {
          this.hit(+val[1], a.dmg);
        } else {
          const t = this.find(val);
          if (t) {
            this.hurt(t, a.dmg, !!(src && this.kw(src, 'deathtouch')));
            this.sba();
          }
        }
        break;
      }
    }
    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
