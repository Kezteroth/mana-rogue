/* Reglas de motor para el Lote v0.2.78 (cierre C9: Arahbo + inicio C11: Smaug, 25 cartas).
 * Estado 100 % serializable en JSON y compatibilidad con partidas guardadas. */
(function (MR) {
  'use strict';
  const P = MR && MR.Duel && MR.Duel.prototype;
  if (!P) return;
  const C = MR.CARDS || {};
  const AV = MR.AV_OPS || {};
  const F = d => (MR.fxData ? MR.fxData(d) : (d && d.mech) || {});

  const HOOKS = [
    'stats', 'creatureTypes', 'enter', 'die', 'bounce', 'exileFromPlay',
    'createTokens', 'copyTokens', 'spellCost', 'legal', 'playable', 'play',
    'payAdditional', 'afterCast', 'manaSources', 'pay', 'canAttack',
    'abilityOK', 'useAbility', 'noUntap', 'startTurn', 'cycle',
    'declareAttackers', 'op', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  const ORIG_BREACHING_ETB = AV.mox41BreachingEtb;
  const ORIG_CARETAKER_LVL2 = AV.c35CaretakerLvl2;

  function isEquipCard78(d) {
    return !!(d && (MR.hasSubtype(d, 'Equipo') || MR.hasSubtype(d, 'Equipment') || (d.mech && d.mech.equip)));
  }

  function isDragonCard78(g, pl, d) {
    if (!d) return false;
    return g && g.cardHasType ? g.cardHasType(pl, d, 'Dragón') : MR.hasSubtype(d, 'Dragón');
  }

  function canBeholdDragon78(g, pl, excludeUid) {
    if (g.creatures(pl).some(c => g.hasType(c, 'Dragón'))) return true;
    const hand = (g.P(pl) && g.P(pl).hand) || [];
    return hand.some(c => c.uid !== excludeUid && isDragonCard78(g, pl, C[c.id]));
  }

  function canTargetCreature78(g, pl, c) {
    if (!c || !g.isCreature(c)) return false;
    if (c.pl !== pl && (g.kw(c, 'hexproof') || (g.hexproof && g.hexproof(c)))) return false;
    if (g.kw(c, 'shroud')) return false;
    return true;
  }

  function recordLeftCreature78(g, c, pl) {
    if (!c || pl == null) return;
    const d = C[c.id];
    if (!g.isCreature(c) && !(d && d.type === 'creature')) return;
    g.s.c35LeftTurn = g.s.c35LeftTurn || {};
    const key = g.s.turn + ':' + pl;
    g.s.c35LeftTurn[key] = (g.s.c35LeftTurn[key] || 0) + 1;
  }

  function normalizeOjerCardsInZone78(list) {
    if (!Array.isArray(list)) return;
    for (const x of list) {
      if (x && x.id === 'mox41_c9_ojer_taq_deepest_foundation__b') {
        x.id = 'mox41_c9_ojer_taq_deepest_foundation';
      }
    }
  }

  function terrorExtraLifeCost78(g, pl, targets) {
    if (!Array.isArray(targets) || !targets.length) return 0;
    let extra = 0;
    const seen = new Set();
    for (const u of targets) {
      if (typeof u !== 'number' || seen.has(u)) continue;
      seen.add(u);
      const c = g.find(u);
      if (c && c.pl !== pl && F(C[c.id]).terrorPeaks78 && !(g.blanked && g.blanked(c))) {
        extra += 3;
      }
    }
    return extra;
  }

  function askSwashTarget78(g, pl, max, picked) {
    const pickedSet = new Set(picked || []);
    const avail = g.creatures(0).concat(g.creatures(1))
      .filter(c => !pickedSet.has(c.uid) && canTargetCreature78(g, pl, c));
    if (!avail.length || pickedSet.size >= max) return false;
    const atkSet = new Set(g.s.attackers || []);
    const choices = avail.map(c => ({
      label: C[c.id].name + (c.pl === pl ? ' (tuya)' : ' (rival)') + ' ' + g.stats(c).p + '/' + g.stats(c).t,
      id: c.id,
      value: c.uid,
      score: c.pl === pl
        ? (atkSet.has(c.uid) ? 20 : 8) + g.stats(c).p - ((g.kw(c, 'double') ? 10 : 0))
        : -5
    })).concat([{ label: 'Terminar', value: null, score: 0 }]);
    g.ask(
      pl,
      'Swashbuckler Extraordinaire (' + (pickedSet.size + 1) + '/' + max + ')',
      'Elige hasta ' + max + ' criatura(s) objetivo distintas para darles Dañar dos veces hasta el final del turno.',
      { kind: 'l78_swash_target', pl, max, picked: picked ? picked.slice() : [] },
      choices
    );
    return true;
  }

  /* ── 1 & 5. Kemba (+1/+1 a equipadas) y Caretaker's Talent Nivel 3 (+2/+2 a fichas de criatura) ── */
  P.stats = function (c) {
    const s = B.stats.apply(this, arguments);
    if (!c || !this.isCreature(c)) return s;
    const att = this.attachedTo ? this.attachedTo(c) : [];
    if (att.some(a => isEquipCard78(C[a.id]))) {
      const kembas = (this.P(c.pl).field || []).filter(p => F(C[p.id]).kemba78 && !(this.blanked && this.blanked(p))).length;
      if (kembas > 0) {
        s.p += kembas;
        s.t += kembas;
      }
    }
    if (c.token) {
      for (const perm of (this.P(c.pl).field || [])) {
        if (F(C[perm.id]).caretaker78 && !(this.blanked && this.blanked(perm)) && (perm.c35Level || 1) >= 3) {
          s.p += 2;
          s.t += 2;
        }
      }
    }
    return s;
  };

  /* ── 7. Skyknight Squire: blanked suprime también el subtipo añadido Caballero ── */
  P.creatureTypes = function (c) {
    const list = B.creatureTypes.apply(this, arguments);
    if (!c || !C[c.id] || !(C[c.id].col || {}).skyKnight) return list;
    if (this.blanked && this.blanked(c)) {
      const base = C[c.id].types || [C[c.id].sub];
      if (!base.includes('Caballero')) return list.filter(t => t !== 'Caballero');
    }
    return list;
  };

  /* ── 1, 5, 20 & 25. Disparadores de entrada (Kemba, Caretaker Nivel 1, Breaching bounce, Terror ETB) ── */
  P.enter = function (pl, card, opt) {
    const c = B.enter.apply(this, arguments);
    if (!c) return c;
    const field = (this.P(pl) && this.P(pl).field) || [];

    if (this.isCreature(c)) {
      if (this.hasType(c, 'Gato')) {
        for (const k of field) {
          if (F(C[k.id]).kemba78 && !(this.blanked && this.blanked(k))) {
            this.q.push({
              pl,
              src: k,
              it: c,
              ops: [{ k: 'mech', a: 'l78KembaAttach', catUid: c.uid, catInst: c.instance }],
              name: C[k.id].name
            });
          }
        }
      }

      if (this.hasType(c, 'Dragón')) {
        for (const bd of field.slice()) {
          if (F(C[bd.id]).breaching78 && !(this.blanked && this.blanked(bd))) {
            this.q.push({
              pl,
              src: bd,
              ops: [{ k: 'mech', a: 'l78BreachingBounce', bdUid: bd.uid, bdInst: bd.instance }],
              name: C[bd.id].name
            });
          }
        }
      }

      const power = Math.max(0, this.stats(c).p);
      for (const tp of field) {
        if (tp.uid !== c.uid && F(C[tp.id]).terrorPeaks78 && !(this.blanked && this.blanked(tp))) {
          this.q.push({
            pl,
            src: tp,
            it: { uid: c.uid, instance: c.instance, lastPower: power },
            ops: [{ k: 'mech', a: 'l78TerrorEtb', enterUid: c.uid, enterInst: c.instance, lastPower: power }],
            name: C[tp.id].name
          });
        }
      }
    }

    if (c.token) {
      for (const ct of field) {
        if (F(C[ct.id]).caretaker78 && !(this.blanked && this.blanked(ct)) && ct.c35CareTurn !== this.s.turn) {
          ct.c35CareTurn = this.s.turn;
          this.draw(pl, 1);
        }
      }
    }

    return c;
  };

  /* ── 2 & 18. Muertes: Ojer Taq vuelve transformada como Temple of Civilization; Patron respeta blanked ── */
  P.die = function (list) {
    const alive = (list || []).filter(c => this.current(c));
    const ojers = alive
      .filter(c => !c.token && F(C[c.id]).ojerTaq78 && !(this.blanked && this.blanked(c)))
      .map(c => ({ uid: c.uid, id: c.id, pl: c.pl, owner: c.owner == null ? c.pl : c.owner }));
    const blankedPatrons = alive
      .filter(c => F(C[c.id]).patron78 && this.blanked && this.blanked(c))
      .map(c => ({ uid: c.uid, instance: c.instance }));
    const qBefore = this.q.length;
    const r = B.die.apply(this, arguments);

    for (const p of this.s.players) normalizeOjerCardsInZone78(p.grave);

    if (blankedPatrons.length && this.q.length > qBefore) {
      const head = this.q.slice(0, qBefore);
      const tail = this.q.slice(qBefore).filter(t => {
        if (!t || !t.src) return true;
        return !blankedPatrons.some(bp => t.src.uid === bp.uid && (!bp.instance || !t.src.instance || t.src.instance === bp.instance));
      });
      this.q.splice(0, this.q.length, ...head, ...tail);
    }

    for (const ox of ojers) {
      const ownerP = this.P(ox.owner);
      if (ownerP && ownerP.grave && ownerP.grave.some(x => x.uid === ox.uid)) {
        this.q.push({
          pl: ox.pl,
          src: { uid: ox.uid, id: ox.id, owner: ox.owner },
          ops: [{ k: 'mech', a: 'l78OjerReturn', uid: ox.uid, owner: ox.owner }],
          name: C[ox.id].name
        });
      }
    }
    return r;
  };

  /* ── 2 & 3. Salidas no mortales (bounce / exileFromPlay): registrar salida de criatura y normalizar cara trasera ── */
  P.bounce = function (c) {
    const pl = c && c.pl;
    const had = c && this.current(c);
    if (had) recordLeftCreature78(this, c, pl);
    const r = B.bounce.apply(this, arguments);
    for (const p of this.s.players) normalizeOjerCardsInZone78(p.hand);
    return r;
  };

  if (B.exileFromPlay) {
    P.exileFromPlay = function (c) {
      const pl = c && c.pl;
      const had = c && this.current(c);
      if (had) recordLeftCreature78(this, c, pl);
      const r = B.exileFromPlay.apply(this, arguments);
      for (const p of this.s.players) normalizeOjerCardsInZone78(p.exile);
      return r;
    };
  }

  /* ── 9. Mirrormind Crown: primera creación de fichas por turno (opcional) ── */
  P.createTokens = function (pl, id, n, opt) {
    const count = n == null ? 1 : n;
    if (count > 0 && !this._l78MirrormindBypass) {
      this.s.l78TokenCreatedTurn = this.s.l78TokenCreatedTurn || {};
      const key = this.s.turn + ':' + pl;
      const firstTime = !this.s.l78TokenCreatedTurn[key];
      if (firstTime) this.s.l78TokenCreatedTurn[key] = true;

      const eq = (this.P(pl).field || []).find(x =>
        F(C[x.id]).mirrormind78 &&
        !(this.blanked && this.blanked(x)) &&
        x.attached &&
        this.current(x.attached) &&
        this.isCreature(this.current(x.attached))
      );
      if (firstTime && eq) {
        const host = this.current(eq.attached);
        if (this.P(pl).ai || this.s.pending) {
          const hs = this.stats(host);
          const td = C[id] || {};
          const origScore = td.type === 'creature' ? (td.p || 0) + (td.t || 0) : 2;
          const useHost = (hs.p + hs.t) > origScore;
          this._l78MirrormindBypass = true;
          try {
            if (useHost) this.log('Mirrormind Crown crea ' + count + ' copia(s) de ' + C[host.id].name + '.');
            return this.createTokens(pl, useHost ? host.id : id, count, opt);
          } finally {
            this._l78MirrormindBypass = false;
          }
        }
        this.ask(
          pl,
          'Mirrormind Crown',
          'Primera creación de fichas del turno: ¿crear ' + count + ' copia(s) de ' + C[host.id].name + ' en lugar de ' + ((C[id] && C[id].name) || id) + '?',
          { kind: 'l78_mirrormind', pl, id, count, opt: opt ? JSON.parse(JSON.stringify(opt)) : null, hostId: host.id },
          [
            { label: 'Crear ' + count + ' copia(s) de ' + C[host.id].name, id: host.id, value: 'copy', score: 10 },
            { label: 'Crear ficha(s) original(es): ' + ((C[id] && C[id].name) || id), id, value: 'orig', score: 2 }
          ]
        );
        return [];
      }
    }
    return B.createTokens.apply(this, arguments);
  };

  P.copyTokens = function (pl, target, n) {
    const count = n == null ? 1 : n;
    if (count > 0) {
      this.s.l78TokenCreatedTurn = this.s.l78TokenCreatedTurn || {};
      const key = this.s.turn + ':' + pl;
      const firstTime = !this.s.l78TokenCreatedTurn[key];
      if (firstTime) {
        this.s.l78TokenCreatedTurn[key] = true;
        const eq = (this.P(pl).field || []).find(x =>
          F(C[x.id]).mirrormind78 &&
          !(this.blanked && this.blanked(x)) &&
          x.attached &&
          this.current(x.attached) &&
          this.isCreature(this.current(x.attached))
        );
        if (eq && target) {
          const host = this.current(eq.attached);
          if (this.P(pl).ai || this.s.pending) {
            const hs = this.stats(host), ts = this.isCreature(target) ? this.stats(target) : { p: 1, t: 1 };
            if ((hs.p + hs.t) > (ts.p + ts.t)) {
              this._l78MirrormindBypass = true;
              try { return this.createTokens(pl, host.id, count); } finally { this._l78MirrormindBypass = false; }
            }
          } else {
            this.ask(
              pl,
              'Mirrormind Crown',
              'Primera creación de fichas del turno: ¿crear ' + count + ' copia(s) de ' + C[host.id].name + ' en lugar de ' + C[target.id].name + '?',
              { kind: 'l78_mirrormind', pl, id: target.id, count, opt: null, hostId: host.id },
              [
                { label: 'Crear ' + count + ' copia(s) de ' + C[host.id].name, id: host.id, value: 'copy', score: 10 },
                { label: 'Crear ficha(s) original(es): ' + C[target.id].name, id: target.id, value: 'orig', score: 2 }
              ]
            );
            return [];
          }
        }
      }
    }
    return B.copyTokens.apply(this, arguments);
  };

  /* ── 11, 12, 13 & 20. Reductores de Dragón / Hazoret (respetando blanked) y free=true limpio ── */
  P.spellCost = function (pl, d, opt) {
    const cost = B.spellCost.apply(this, arguments);
    if (!d || (opt && opt.free)) return cost;
    let red = 0;
    for (const perm of (this.P(pl).field || [])) {
      if (this.blanked && this.blanked(perm)) continue;
      const pf = F(C[perm.id]);
      if (pf.dragonDiscount78 && isDragonCard78(this, pl, d)) red += pf.dragonDiscount78;
      if (pf.hazoretDiscount78 && d.type === 'creature' && (d.el || '').includes('F')) red += pf.hazoretDiscount78;
    }
    if (red > 0) cost.g = Math.max(0, (cost.g || 0) - red);
    return cost;
  };

  /* ── 25. Terror of the Peaks: si vida < 3 no se puede lanzar un hechizo que lo haga objetivo ── */
  P.legal = function (i, d, slot, chosen) {
    const list = B.legal.apply(this, arguments);
    if (d && d.id && ['instant', 'sorcery', 'creature', 'enchantment', 'artifact'].includes(d.type)) {
      const life = (this.P(i) && this.P(i).life) || 0;
      return list.filter(u => {
        if (typeof u !== 'number') return true;
        const c = this.find(u);
        if (c && c.pl !== i && F(C[c.id]).terrorPeaks78 && !(this.blanked && this.blanked(c))) {
          return life >= 3;
        }
        return true;
      });
    }
    return list;
  };

  P.payAdditional = function (pl, a) {
    const extraLife = terrorExtraLifeCost78(this, pl, a && a.targets);
    if (extraLife > 0 && ((this.P(pl) && this.P(pl).life) || 0) < extraLife) return false;
    if (!B.payAdditional.apply(this, arguments)) return false;
    if (extraLife > 0) {
      this.lose(pl, extraLife);
      this.log('Terror of the Peaks: coste adicional de ' + extraLife + ' vidas.');
    }
    return true;
  };

  /* ── 13. Hazoret's Monument: disparador con descarte real al lanzar criatura ── */
  P.afterCast = function (pl, a, ctx) {
    const r = B.afterCast.apply(this, arguments);
    const card = a && (a.card || a);
    const d = card && C[card.id];
    if (d && d.type === 'creature' && (this.P(pl).hand || []).length) {
      for (const s of (this.P(pl).field || [])) {
        if (F(C[s.id]).hazoretTrigger78 && !(this.blanked && this.blanked(s))) {
          this.q.push({ pl, src: s, ops: [{ k: 'mech', a: 'l78HazoretRummage' }], name: C[s.id].name });
        }
      }
    }
    return r;
  };

  /* ── 22. Molten Exhale: flash condicional contemplando un Dragón (campo o mano) ── */
  P.playable = function (pl, uid) {
    if (B.playable.apply(this, arguments)) return true;
    const p = this.P(pl);
    const c = p && p.hand && p.hand.find(x => x.uid === uid);
    if (!c) return false;
    const d = C[c.id];
    if (!d || !F(d).moltenExhale78) return false;
    if (!this.canInstant(pl)) return false;
    if (!canBeholdDragon78(this, pl, uid)) return false;
    const t0 = this.legal(pl, d, 0, []);
    if (!t0.length) return false;
    return t0.some(t => this.payment(pl, this.spellCost(pl, d, { zone: 'hand', targets: [t] })) !== null);
  };

  if (MR.mech) {
    MR.mech.define('moltenExhale78', {
      order: 42,
      read: d => F(d).moltenExhale78,
      step(pl, a, m) {
        if (!m.moltenExhale78 || a.beholdDone78) return;
        if (this.canAct(pl)) {
          a.beholdDone78 = true;
          return;
        }
        const fieldDragons = this.creatures(pl).filter(c => this.hasType(c, 'Dragón'));
        const handDragons = (this.P(pl).hand || []).filter(c => c.uid !== a.card.uid && isDragonCard78(this, pl, C[c.id]));
        const all = fieldDragons.map(c => ({
          label: 'Elegir en campo · ' + C[c.id].name,
          id: c.id,
          value: { kind: 'field', uid: c.uid },
          score: 12
        })).concat(handDragons.map(c => ({
          label: 'Revelar de mano · ' + C[c.id].name,
          id: c.id,
          value: { kind: 'hand', uid: c.uid },
          score: 9
        })));
        if (!all.length) return false;
        this.ask(
          pl,
          'Molten Exhale · Contemplar un Dragón',
          'Para lanzarlo como si tuviera destello, elige un Dragón que controlas o revela una carta de Dragón de tu mano.',
          { kind: 'mech', m: 'moltenExhale78', a },
          all
        );
        return true;
      },
      choose(pl, x, v) {
        x.a.beholdDone78 = true;
        if (v && v.kind === 'hand') {
          const hc = (this.P(pl).hand || []).find(c => c.uid === v.uid);
          if (hc) this.emit({ t: 'reveal', pl, ids: [hc.id], reason: 'Molten Exhale' });
        }
      }
    });

    /* ── 15. Dragon's Fire: tracking vivo hasta resolver (o última información conocida si salió) y sin arrastrar estado ── */
    MR.mech.define('dragonFire', {
      order: 44,
      read: d => (d.mech || {}).dragonFire,
      step(pl, a, m) {
        if (!m.dragonFire || a.dragonChosen) return;
        delete a.card.dragonPower;
        delete a.card.dragonFireRef78;
        const cs = this.creatures(pl).filter(c => this.hasType(c, 'Dragón'))
          .concat(this.P(pl).hand.filter(c => c.uid !== a.card.uid && isDragonCard78(this, pl, C[c.id])));
        if (!cs.length) {
          a.dragonChosen = true;
          return;
        }
        this.ask(
          pl,
          'Fuego de dragón',
          'Puedes revelar un Dragón de tu mano o elegir uno de tu campo.',
          { kind: 'mech', m: 'dragonFire', a },
          cs.map(c => ({
            label: (this.find(c.uid) ? 'Elegir ' : 'Revelar ') + C[c.id].name,
            id: c.id,
            value: c.uid,
            score: this.find(c.uid) ? this.stats(c).p : (Number(C[c.id].p) || 0)
          })).concat([{ label: 'No elegir: 3 de daño', value: null, score: 3 }])
        );
        return true;
      },
      choose(pl, x, v) {
        x.a.dragonChosen = true;
        const fieldC = v != null ? this.find(v) : null;
        const handC = !fieldC && v != null ? this.P(pl).hand.find(c => c.uid === v) : null;
        if (fieldC) {
          const pw = this.stats(fieldC).p;
          x.a.card.dragonFireRef78 = { kind: 'field', uid: fieldC.uid, instance: fieldC.instance, lastPower: pw };
          x.a.card.dragonPower = pw;
        } else if (handC) {
          const pw = Number(C[handC.id].p) || 0;
          x.a.card.dragonFireRef78 = { kind: 'hand', power: pw };
          x.a.card.dragonPower = pw;
          this.emit({ t: 'reveal', pl, ids: [handC.id], reason: "Dragon's Fire" });
        } else {
          delete x.a.card.dragonFireRef78;
          delete x.a.card.dragonPower;
        }
      }
    });
  }

  /* ── 19. Reckless Barbarian: usable aunque esté girada y conserva el {R} sobrante en la reserva ── */
  P.manaSources = function (pl, costObj) {
    const out = B.manaSources.apply(this, arguments);
    for (const c of (this.P(pl).field || [])) {
      if (!c.tapped || (this.blanked && this.blanked(c))) continue;
      const defs = [].concat(F(C[c.id]).mana || []);
      for (const m of defs) {
        if (!m || !m.allowTapped78 || m.tap !== false || !m.sac) continue;
        if (m.myTurn && this.s.active !== pl) continue;
        if (m.oncePerTurn && c.avManaTurn === this.s.turn) continue;
        if (this.b2ManaAllowed && !this.b2ManaAllowed(m, costObj || { g: 0, c: [] }, pl, c)) continue;
        const colors = m.colors === 'any' ? 'SMNFV' : m.colors;
        const n = m.n || 1;
        if (!out.some(x => x.card === c && x.def === m)) {
          for (let k = 0; k < n; k++) {
            out.push({ uid: 'b2m:' + c.uid + ':' + k, colors, card: c, def: m });
          }
        }
      }
    }
    return out;
  };

  P.pay = function (pl, costObj) {
    const plan = this.payment(pl, costObj);
    const extraSacMana = [];
    if (Array.isArray(plan)) {
      const counts = {};
      for (const u of plan) {
        if (typeof u === 'string' && u.startsWith('b2m:')) {
          const uid = +u.split(':')[1];
          counts[uid] = (counts[uid] || 0) + 1;
        }
      }
      for (const [uidStr, usedCount] of Object.entries(counts)) {
        const c = this.find(+uidStr);
        if (!c) continue;
        const defs = [].concat(F(C[c.id]).mana || []);
        const m = defs.find(x => x && x.sac && (x.n || 1) > 1);
        if (m && (m.n || 1) > usedCount && m.colors && m.colors !== 'any') {
          extraSacMana.push({ uid: +uidStr, color: m.colors[0], leftover: m.n - usedCount });
        }
      }
    }
    const ok = B.pay.apply(this, arguments);
    if (ok && extraSacMana.length) {
      const p = this.P(pl);
      p.manaPool = p.manaPool || {};
      for (const item of extraSacMana) {
        p.manaPool[item.color] = (p.manaPool[item.color] || 0) + item.leftover;
        this.emit({ t: 'mana', pl, color: item.color, n: item.leftover });
      }
    }
    return ok;
  };

  /* ── 24. Gadrak, the Crown-Scourge: respeta blanked ── */
  P.canAttack = function (c) {
    if (!B.canAttack.apply(this, arguments)) return false;
    if (c && F(C[c.id]).gadrak78 && !(this.blanked && this.blanked(c))) {
      return (this.P(c.pl).field || []).filter(x => this.permanentType(x, 'artifact')).length >= 4;
    }
    return true;
  };

  /* ── 2, 8 & 21. Habilidades activadas: b2 respeta blanked + Temple of Civilization requiere >= 3 atacantes ── */
  P.abilityOK = function (c, a, k) {
    if (!c || !a) return false;
    if ((a.kind === 'b2' || a.l78ReqAttacked3 || a.exert78) && this.blanked && this.blanked(c)) {
      return false;
    }
    if (c && a && a.l78ReqAttacked3) {
      const cnt = ((this.s.l78AttackedCount || {})[this.s.turn + ':' + c.pl]) || 0;
      if (cnt < 3) return false;
    }
    return B.abilityOK.apply(this, arguments);
  };

  /* ── 8. Basri, Tomorrow's Champion: Exert / Esfuerzo + Ciclo ── */
  P.useAbility = function (pl, ref, k, target) {
    const c = this.current(ref);
    const a = c && this.abilities(c)[k];
    const ok = B.useAbility.apply(this, arguments);
    if (ok && c && a && a.exert78 && this.current(c)) {
      c.exerted78 = true;
      this.log(C[c.id].name + ' queda esforzado (no se enderezará en tu próximo paso de enderezar).');
    }
    return ok;
  };

  P.noUntap = function (c) {
    if (c && c.exerted78) return true;
    return B.noUntap ? B.noUntap.apply(this, arguments) : false;
  };

  P.startTurn = function (pl) {
    const exerted = (this.P(pl) && this.P(pl).field || [])
      .filter(c => c.exerted78)
      .map(c => c.uid);
    const r = B.startTurn.apply(this, arguments);
    for (const uid of exerted) {
      const perm = this.find(uid);
      if (perm && perm.pl === pl) delete perm.exerted78;
    }
    return r;
  };

  P.cycle = function (pl, uid) {
    const card = (this.P(pl) && this.P(pl).hand || []).find(x => x.uid === uid);
    const ok = B.cycle.apply(this, arguments);
    if (ok && card && F(C[card.id]).basri78) {
      this.q.push({
        pl,
        src: { uid: card.uid, id: card.id },
        ops: [{ k: 'mech', a: 'l78BasriCycle' }],
        name: C[card.id].name
      });
      this.flush();
    }
    return ok;
  };

  /* ── 2. Conteo de criaturas que atacaron en el turno (para Temple of Civilization) ── */
  P.declareAttackers = function (i, uids) {
    const ok = B.declareAttackers.apply(this, arguments);
    if (ok && Array.isArray(uids) && uids.length > 0) {
      this.s.l78AttackedCount = this.s.l78AttackedCount || {};
      const key = this.s.turn + ':' + i;
      this.s.l78AttackedCount[key] = (this.s.l78AttackedCount[key] || 0) + uids.length;
    }
    return ok;
  };

  /* ── 15 & 17. Dragon's Fire y Swashbuckler Extraordinaire via P.op ── */
  P.op = function (o, ctx) {
    if (o && o.k === 'mech' && o.a === 'dragonFireDamage') {
      const t = this.find((ctx && ctx.targets || [])[0]);
      if (t) {
        const ref = ctx && ctx.src && ctx.src.dragonFireRef78;
        let dmg = 3;
        if (ref) {
          if (ref.kind === 'field') {
            const live = this.current(ref);
            dmg = Math.max(0, live ? this.stats(live).p : (ref.lastPower || 0));
          } else if (ref.kind === 'hand') {
            dmg = Math.max(0, ref.power || 0);
          }
        } else if (ctx && ctx.src && ctx.src.dragonPower != null) {
          dmg = Math.max(0, ctx.src.dragonPower);
        }
        this.hurt(t, dmg, false, ctx.pl, ctx.src);
      }
      return;
    }

    if (o && o.k === 'mech' && o.a === 'treasureDouble') {
      const pl = ctx.pl;
      const p = this.P(pl);
      const tr = (p.field || []).filter(c => this.isTreasure(c));
      if (!tr.length) return;
      const choices = [];
      for (let n = 0; n <= tr.length; n++) {
        choices.push({
          label: n ? ('Sacrificar ' + n + ' Tesoro' + (n > 1 ? 's' : '')) : 'No sacrificar',
          value: n,
          score: n ? Math.min(n, Math.max(1, this.creatures(pl).length)) * 3 : 0.1
        });
      }
      this.ask(
        pl,
        'Swashbuckler Extraordinaire',
        'Puedes sacrificar uno o más Tesoros. Cuando lo hagas, hasta esa cantidad de criaturas objetivo ganan Dañar dos veces hasta el final del turno.',
        { kind: 'l78_swash_sac', pl },
        choices
      );
      return;
    }

    return B.op.apply(this, arguments);
  };

  /* ── AV_OPS específicos y sobreescrituras auditadas del lote 078 ── */
  AV.l78KembaAttach = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const cat = g.current({ uid: o.catUid, instance: o.catInst });
    if (!cat || cat.pl !== pl || !g.isCreature(cat)) return;
    const equips = (g.P(pl).field || []).filter(x => isEquipCard78(C[x.id]) && !g.isCreature(x));
    if (!equips.length) return;
    const choices = equips.map(eq => ({
      label: 'Anexar ' + C[eq.id].name,
      id: eq.id,
      value: eq.uid,
      score: 10
    })).concat([{ label: 'No anexar ninguno', value: null, score: 0 }]);
    g.ask(
      pl,
      'Kemba, Kha Enduring',
      'Puedes anexar hasta un Equipo que controlas a ' + C[cat.id].name + '.',
      { kind: 'l78_kemba_attach', pl, cat: { uid: cat.uid, instance: cat.instance } },
      choices
    );
  };

  AV.l78OjerReturn = function (o) {
    const g = this;
    const owner = o.owner;
    const p = g.P(owner);
    if (!p || !p.grave) return;
    const ix = p.grave.findIndex(x => x.uid === o.uid);
    if (ix < 0) return;
    const card = p.grave.splice(ix, 1)[0];
    const backId = 'mox41_c9_ojer_taq_deepest_foundation__b';
    const perm = g.enter(owner, { uid: card.uid, id: backId, owner }, { tapped: true });
    if (perm) {
      perm.originalCardId = 'mox41_c9_ojer_taq_deepest_foundation';
      g.log('Ojer Taq regresa al campo girada y transformada en Temple of Civilization.');
    }
  };

  AV.l78TransformToFront = function (o, ctx) {
    const g = this;
    const me = g.current(ctx && ctx.src);
    if (!me) return;
    const front = 'mox41_c9_ojer_taq_deepest_foundation';
    if (me.id === front) return;
    me.id = front;
    delete me.originalCardId;
    g.emit({ t: 'transform', uid: me.uid, id: front });
    g.log('Temple of Civilization se transforma en Ojer Taq, Deepest Foundation.');
  };

  AV.mox41KutzilFlanker = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const src = ctx && ctx.src && g.find(ctx.src.uid);
    if (src && g.blanked && g.blanked(src)) return;
    const leftN = (g.s.c35LeftTurn && g.s.c35LeftTurn[g.s.turn + ':' + pl]) || 0;
    const oppG = (g.P(1 - pl).grave || []).length;
    const ownG = (g.P(pl).grave || []).length;
    g.ask(
      pl,
      "Kutzil's Flanker",
      'Elige un modo al entrar:',
      { kind: 'l78_kutzil', pl, src: src ? { uid: src.uid, instance: src.instance } : null, leftN },
      [
        { label: 'Poner ' + leftN + ' contador(es) +1/+1 sobre él', value: 'ctr', score: leftN >= 2 ? leftN * 4 : 1 },
        { label: 'Ganar 2 vidas y adivinar 2', value: 'life', score: 6 },
        { label: 'Exiliar el cementerio rival (' + oppG + ' cartas)', value: 'exile_opp', score: oppG >= 3 ? 7 : 2 },
        { label: 'Exiliar tu propio cementerio (' + ownG + ' cartas)', value: 'exile_self', score: -2 }
      ]
    );
  };

  AV.c35CaretakerLvl2 = function (o, ctx) {
    const g = this;
    if (!g || !g.P) return ORIG_CARETAKER_LVL2 ? ORIG_CARETAKER_LVL2.apply(this, arguments) : undefined;
    const pl = ctx.pl;
    const s = ctx.src && g.find(ctx.src.uid);
    if (s) {
      s.c35Level = Math.max(s.c35Level || 1, 2);
      g.log("Caretaker's Talent sube a Nivel 2.");
    }
    const toks = (g.P(pl).field || []).filter(c => c.token && C[c.id] && !g.kw(c, 'shroud'));
    if (!toks.length) {
      g.log("Caretaker's Talent Nivel 2: no hay ninguna ficha objetivo que controles.");
      return;
    }
    g.ask(
      pl,
      "Caretaker's Talent · Nivel 2",
      'Elige una ficha objetivo que controlas para crear una copia de ella.',
      { kind: 'l78_caretaker_copy', pl },
      toks.map(t => ({
        label: 'Copiar ' + C[t.id].name + (g.isCreature(t) ? ' (' + g.stats(t).p + '/' + g.stats(t).t + ')' : ''),
        id: t.id,
        value: { uid: t.uid, instance: t.instance },
        score: g.isCreature(t) ? 5 + g.stats(t).p + g.stats(t).t : 3
      }))
    );
  };

  AV.l78BasriCycle = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const cats = g.creatures(pl).filter(c => g.hasType(c, 'Gato'));
    for (const c of cats) {
      if (!c.tkw.includes('hexproof')) c.tkw.push('hexproof');
      if (!c.tkw.includes('indestructible')) c.tkw.push('indestructible');
    }
    g.log('Basri: ' + cats.length + ' Gato(s) ganan antimaleficio e indestructible hasta el final del turno.');
  };

  AV.l78SallyAtk = function (o, ctx) {
    const g = this;
    const src = ctx && ctx.src && g.current(ctx.src);
    if (!src || (g.blanked && g.blanked(src))) return;
    g.op({ k: 'ctr', w: 'own', n: 1 }, ctx);
  };

  AV.l78HazoretRummage = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const p = g.P(pl);
    if (!p || !p.hand.length) return;
    g.ask(
      pl,
      "Hazoret's Monument",
      'Puedes descartar una carta. Si lo haces, roba una carta.',
      { kind: 'l78_hazoret', pl },
      p.hand.map(c => ({
        label: 'Descartar ' + C[c.id].name,
        id: c.id,
        value: c.uid,
        score: 3 - (MR.parseCost(C[c.id].cost || '').mv || 0) * 0.1
      })).concat([{ label: 'No descartar', value: null, score: 2 }])
    );
  };

  AV.l78SwashDouble = function (o) {
    const g = this;
    const t = g.find(o.targetUid);
    if (t && !t.tkw.includes('double')) t.tkw.push('double');
  };

  AV.l78SwashNext = function (o) {
    askSwashTarget78(this, o.pl, o.max, o.picked || []);
  };

  AV.mox41BreachingEtb = function (o, ctx) {
    const g = this;
    if (!g || !g.P) return ORIG_BREACHING_ETB ? ORIG_BREACHING_ETB.apply(this, arguments) : undefined;
    const pl = ctx.pl;
    const p = g.P(pl);
    const src = ctx && ctx.src && g.find(ctx.src.uid);
    if (src && g.blanked && g.blanked(src)) return;

    let hit = null;
    while (p.lib.length) {
      const top = p.lib.shift();
      p.exile.push(top);
      g.emit({ t: 'exile', pl, uid: top.uid, id: top.id });
      if (C[top.id] && C[top.id].type !== 'land') {
        hit = top;
        break;
      }
    }
    if (!hit) return;

    const hd = C[hit.id];
    const mv = MR.parseCost(hd.cost || '').mv || 0;
    const sp = g.specs(hd);
    const hasLegalTargets = !sp.length || !!g.optionalTargets(hd) || g.legal(pl, hd, 0, []).length > 0;
    const canCastFree = mv <= 8 && !((hd.col || {}).counter) && hasLegalTargets;

    if (canCastFree) {
      g.ask(
        pl,
        'Breaching Dragonstorm',
        'Exiliaste ' + hd.name + ' (VM ' + mv + '). Puedes lanzarlo sin pagar su coste de maná o ponerlo en tu mano.',
        { kind: 'l78_breaching', pl, uid: hit.uid },
        [
          { label: 'Lanzar gratis · ' + hd.name, id: hit.id, value: 'cast', score: 12 },
          { label: 'Poner en tu mano · ' + hd.name, id: hit.id, value: 'hand', score: 4 }
        ]
      );
      return;
    }

    const ix = p.exile.findIndex(x => x.uid === hit.uid);
    if (ix >= 0) {
      p.hand.push(p.exile.splice(ix, 1)[0]);
      g.emit({ t: 'draw', pl, uid: hit.uid, id: hit.id, from: 'exile' });
      g.log('Breaching Dragonstorm pone ' + hd.name + ' en tu mano.');
    }
  };

  AV.l78BreachingBounce = function (o) {
    const g = this;
    const bd = g.current({ uid: o.bdUid, instance: o.bdInst });
    if (bd) {
      g.bounce(bd);
      g.log('Breaching Dragonstorm vuelve a la mano de su propietario al entrar un Dragón.');
    }
  };

  AV.l78TerrorDeal = function (o) {
    const g = this;
    const t = g.find(o.targetUid);
    if (t && o.dmg > 0) {
      g.hurt(t, o.dmg, false, o.pl, g.current(o.src) || o.src);
    }
  };

  AV.l78TerrorEtb = function (o, ctx) {
    const g = this;
    const pl = ctx.pl;
    const entered = g.current({ uid: o.enterUid, instance: o.enterInst });
    const dmg = Math.max(0, entered ? g.stats(entered).p : (o.lastPower || 0));
    const targets = g.legal(pl, { tg: 'any' }, 0, []);
    if (!targets.length) return;
    g.ask(
      pl,
      'Terror of the Peaks',
      'Elige cualquier objetivo para ' + dmg + ' punto(s) de daño.',
      {
        kind: 'l78_terror_target',
        pl,
        dmg,
        src: ctx.src ? { uid: ctx.src.uid, id: ctx.src.id, instance: ctx.src.instance } : null
      },
      g.targetChoices(pl, targets, false)
    );
  };

  /* ── Elecciones JSON del lote 078 ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || !String(q.action.kind).startsWith('l78_')) {
      return B.chooseExtra.apply(this, arguments);
    }
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return false;
    const a = q.action;
    const v = choice.value;
    const pl = q.pl;
    const p = this.P(pl);
    this.s.pending = null;

    if (a.kind === 'l78_kemba_attach') {
      if (v != null) {
        const eq = this.find(v);
        const cat = this.current(a.cat);
        if (eq && eq.pl === pl && cat && cat.pl === pl && this.isCreature(cat)) {
          eq.attached = { uid: cat.uid, instance: cat.instance };
          this.emit({ t: 'attach', uid: eq.uid, to: cat.uid });
          this.log('Kemba anexa ' + C[eq.id].name + ' a ' + C[cat.id].name + '.');
        }
      }
    } else if (a.kind === 'l78_kutzil') {
      const src = a.src ? this.current(a.src) : null;
      if (v === 'ctr' && src && a.leftN > 0) {
        this.addCounters(src, a.leftN);
      } else if (v === 'life') {
        this.gain(pl, 2);
        this.op({ k: 'b2', a: 'scry', n: 2 }, { pl, src: src || a.src, targets: [] });
        if (this.s.pending) return true;
      } else if (v === 'exile_opp' || v === 'exile_self') {
        const tPl = v === 'exile_opp' ? (1 - pl) : pl;
        const tp = this.P(tPl);
        while (tp.grave.length) {
          const ex = tp.grave.pop();
          tp.exile.push(ex);
          this.emit({ t: 'exile', pl: tPl, uid: ex.uid, id: ex.id });
        }
        this.log("Kutzil's Flanker exilia el cementerio de " + this.who(tPl) + '.');
      }
    } else if (a.kind === 'l78_caretaker_copy') {
      const tok = v && this.current(v);
      if (tok && tok.token && tok.pl === pl) {
        this.copyTokens(pl, tok, 1);
      }
    } else if (a.kind === 'l78_mirrormind') {
      this._l78MirrormindBypass = true;
      try {
        const targetId = v === 'copy' ? a.hostId : a.id;
        if (v === 'copy') this.log('Mirrormind Crown crea ' + a.count + ' copia(s) de ' + C[a.hostId].name + '.');
        this.createTokens(pl, targetId, a.count, a.opt || undefined);
      } finally {
        this._l78MirrormindBypass = false;
      }
      if (this.s.pending) return true;
    } else if (a.kind === 'l78_hazoret') {
      if (v != null && this.discard(pl, v, true)) {
        this.draw(pl, 1);
      }
    } else if (a.kind === 'l78_swash_sac') {
      if (v > 0) {
        const tr = (p.field || []).filter(c => this.isTreasure(c)).slice(0, v);
        if (tr.length) {
          this.sacrifice(tr);
          if (askSwashTarget78(this, pl, tr.length, [])) return true;
        }
      }
    } else if (a.kind === 'l78_swash_target') {
      if (v != null) {
        const t = this.find(v);
        if (t && canTargetCreature78(this, pl, t)) {
          const picked = (a.picked || []).concat([v]);
          if (t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
            if (picked.length < a.max) {
              this.q.unshift({ pl, ops: [{ k: 'mech', a: 'l78SwashNext', pl, max: a.max, picked }] });
            }
            this.offerWard(pl, v, {
              kind: 'queuedOps',
              paid: [{ pl, ops: [{ k: 'mech', a: 'l78SwashDouble', targetUid: v }] }],
              declined: []
            });
            if (this.s.pending) return true;
          } else {
            if (!t.tkw.includes('double')) t.tkw.push('double');
            if (picked.length < a.max && askSwashTarget78(this, pl, a.max, picked)) return true;
          }
        }
      }
    } else if (a.kind === 'l78_breaching') {
      const ix = p.exile.findIndex(x => x.uid === a.uid);
      if (ix >= 0) {
        const hit = p.exile.splice(ix, 1)[0];
        if (v === 'cast') {
          this.launch(pl, { card: hit, zone: null, targets: [], free: true, via: 'Breaching Dragonstorm' });
          if (this.s.pending) return true;
        } else {
          p.hand.push(hit);
          this.emit({ t: 'draw', pl, uid: hit.uid, id: hit.id, from: 'exile' });
          this.log('Breaching Dragonstorm pone ' + C[hit.id].name + ' en tu mano.');
        }
      }
    } else if (a.kind === 'l78_terror_target') {
      if (typeof v === 'string') {
        if (a.dmg > 0) this.damageToPlayer(+v.slice(1), a.dmg, pl, this.current(a.src) || a.src);
      } else if (v != null) {
        const t = this.find(v);
        if (t) {
          if (t.pl !== pl && this.offerWard && this.wardFor && this.wardFor(pl, v)) {
            this.offerWard(pl, v, {
              kind: 'queuedOps',
              paid: [{ pl, src: a.src, ops: [{ k: 'mech', a: 'l78TerrorDeal', targetUid: v, dmg: a.dmg, pl, src: a.src }] }],
              declined: []
            });
            if (this.s.pending) return true;
          } else if (a.dmg > 0) {
            this.hurt(t, a.dmg, false, pl, this.current(a.src) || a.src);
          }
        }
      }
    }

    this.runStack();
    if (!inner) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
