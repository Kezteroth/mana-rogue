/* v0.2.90 — Motor de reglas y efectos para el lote 090 (auditoría de las 18 cartas C3 · Iron Man y C4 · Da Vinci).
 * Estado 100 % serializable en JSON (sobrevive a Duel.restore(JSON.parse(JSON.stringify(g.s)))). */
(function (MR) {
  'use strict';
  const { Duel, CARDS: C, parseCost } = MR;
  if (!Duel || !Duel.prototype) return;
  const P = Duel.prototype;
  const AV = (MR.AV_OPS = MR.AV_OPS || {});
  const F = d => (d && d.mech) || {};
  const isBlanked = (g, c) => !!(c && g.blanked && g.blanked(c));
  const isCrit = (g, c) => !!(c && C[c.id] && c.pl != null && g.isCreature(c));
  const isCardArtifact = d => !!(d && (d.type === 'artifact' || (Array.isArray(d.cardTypes) && d.cardTypes.includes('artifact'))));
  const isCardEquipment = d => !!(d && (d.sub === 'Equipment' || (Array.isArray(d.types) && (d.types.includes('Equipment') || d.types.includes('Equipo'))) || (d.mech && d.mech.equip) || (d.col && d.col.equip) || (d.b1 && d.b1.equip) || (d.b2 && d.b2.equip)));
  const isCardVehicle = d => !!(d && (d.sub === 'Vehicle' || (Array.isArray(d.types) && (d.types.includes('Vehicle') || d.types.includes('Vehículo')))));
  const mvOf = (g, id) => {
    const d = C[id];
    if (!d) return 0;
    if (MR.mv) return MR.mv(id);
    return parseCost ? (parseCost(d.cost || '').mv || 0) : 0;
  };

  const HOOKS = [
    'isCreature', 'kw', 'enter', 'createTokens', 'copyTokens', 'sacrifice',
    'finishStartTurn', 'beginCombat', 'declareAttackers',
    'abilityOK', 'useAbility', 'resolve', 'chooseExtra'
  ];
  const B = {};
  for (const k of HOOKS) B[k] = P[k];

  function fieldFlag(g, pl, key) {
    const p = g.P(pl);
    if (!p || !Array.isArray(p.field)) return [];
    return p.field.filter(c => c && c.id && C[c.id] && F(C[c.id])[key] && !isBlanked(g, c));
  }

  function hasFieldFlag(g, pl, key) {
    return fieldFlag(g, pl, key).length > 0;
  }

  function markTokenCreated090(g, pl) {
    const p = g.P(pl);
    if (p) p.l90TokenCreatedTurn = g.s.turn;
  }

  function runSurveil090(g, pl, n, title) {
    const p = g.P(pl);
    if (!p || !p.lib.length || n <= 0) return;
    const top = p.lib[0];
    const td = C[top.id];
    g.ask(pl, (title || 'Escrutar 1'), 'Viste ' + (td ? td.name : top.id) + '. ¿Dejarla arriba o ponerla en tu cementerio?',
      { kind: 'l90_surveil', uid: top.uid, id: top.id },
      [
        { label: 'Dejar arriba (' + (td ? td.name : top.id) + ')', value: 'top', score: 5 },
        { label: 'Poner en cementerio (' + (td ? td.name : top.id) + ')', value: 'grave', score: 6 }
      ]);
  }

  function copyPermanentShape090(g, dst, src) {
    if (!dst || !src || dst.uid === src.uid) return;
    if (typeof g.cpBecome === 'function') {
      g.cpBecome(dst, src, false, false, !!src.notLegendary);
    } else {
      dst.id = src.id;
      dst.notLegendary = !!src.notLegendary;
      g.emit && g.emit({ t: 'transform', uid: dst.uid, id: dst.id });
    }
  }

  function isArtifactSourceRef090(g, src) {
    if (!src) return false;
    const perm = src.uid != null && g.find ? g.find(src.uid) : null;
    if (perm) return g.permanentType ? g.permanentType(perm, 'artifact') : isCardArtifact(C[perm.id]);
    const d = src.id && C[src.id];
    return isCardArtifact(d);
  }

  function offerScientistCopy090(g, pl, copyData, label) {
    if (g.s.active !== pl || g.s.pending) return false;
    const p = g.P(pl);
    if (!p || p.life < 2) return false;
    const sci = fieldFlag(g, pl, 'l90ScientistAim').find(s => s.l90UsedTurn !== g.s.turn);
    if (!sci) return false;
    g.ask(pl, 'Scientist Supreme of A.I.M.', '¿Pagar 2 vidas para copiar «' + label + '»?',
      { kind: 'l90_aim_copy', sciUid: sci.uid, sciInst: sci.instance, copyData },
      [
        { label: 'Pagar 2 vidas y copiar', value: true, score: 11 },
        { label: 'No copiar', value: false, score: 0 }
      ]);
    return true;
  }

  /* ── Estáticas de Phoenix Fleet Airship (8+ -> criatura) y Brudiclad (fichas de criatura ganan prisa) ── */
  P.isCreature = function (c) {
    if (B.isCreature && B.isCreature.apply(this, arguments)) return true;
    if (c && c.id && C[c.id] && c.pl != null && F(C[c.id]).l90PhoenixAirship && !isBlanked(this, c)) {
      const count = (this.P(c.pl).field || []).filter(x => x && C[x.id] && C[x.id].name === 'Phoenix Fleet Airship').length;
      if (count >= 8) return true;
    }
    return false;
  };

  P.kw = function (c, k) {
    if (k === 'haste' && isCrit(this, c) && c.token && hasFieldFlag(this, c.pl, 'l90Brudiclad')) {
      return true;
    }
    return B.kw ? B.kw.apply(this, arguments) : false;
  };

  /* ── Trackers de sacrificio y creación de fichas + Golbez / Molten Gatekeeper al entrar ── */
  P.sacrifice = function (list) {
    const arr = Array.isArray(list) ? list : (list ? [list] : []);
    for (const c of arr) {
      if (c && c.pl != null) {
        const p = this.P(c.pl);
        if (p) {
          p.l90SacCount = (p.l90SacTurn === this.s.turn ? (p.l90SacCount || 0) : 0) + 1;
          p.l90SacTurn = this.s.turn;
        }
      }
    }
    return B.sacrifice ? B.sacrifice.apply(this, arguments) : undefined;
  };

  P.createTokens = function (pl, id, n) {
    const made = B.createTokens ? B.createTokens.apply(this, arguments) : [];
    if (Array.isArray(made) && made.length) markTokenCreated090(this, pl);
    return made;
  };

  P.copyTokens = function (pl, target, n) {
    const made = B.copyTokens ? B.copyTokens.apply(this, arguments) : [];
    if (Array.isArray(made) && made.length) markTokenCreated090(this, pl);
    return made;
  };

  P.enter = function (pl, card, opt) {
    const c = B.enter ? B.enter.apply(this, arguments) : card;
    if (!c || !c.id || !C[c.id] || c.pl == null) return c;
    if (c.token) markTokenCreated090(this, c.pl);

    const isArt = this.permanentType ? this.permanentType(c, 'artifact') : isCardArtifact(C[c.id]);
    const isCrt = this.isCreature(c);

    if (isArt) {
      for (const gb of fieldFlag(this, c.pl, 'l90Golbez')) {
        this.q.push({ pl: c.pl, src: gb, ops: [{ k: 'mech', a: 'l90GolbezSurveil' }], name: C[gb.id].name });
      }
    }

    if (isCrt) {
      for (const mg of fieldFlag(this, c.pl, 'l90MoltenGatekeeper')) {
        if (mg.uid === c.uid) continue;
        this.q.push({ pl: c.pl, src: mg, ops: [{ k: 'dmg', w: 'opp', n: 1 }], name: C[mg.id].name });
      }
    }
    return c;
  };

  /* ── Mantenimiento (Obsessive Pursuit) ── */
  P.finishStartTurn = function (pl) {
    const res = B.finishStartTurn ? B.finishStartTurn.apply(this, arguments) : undefined;
    for (const op of fieldFlag(this, pl, 'l90ObsessivePursuit')) {
      this.q.push({ pl, src: op, ops: [{ k: 'mech', a: 'l90ObsessiveTrigger' }], name: C[op.id].name });
    }
    return res;
  };

  /* ── Combate: The Invincible Iron Man, Brudiclad, Obsessive Pursuit, Szarekh ── */
  P.beginCombat = function (pl) {
    const ok = B.beginCombat ? B.beginCombat.apply(this, arguments) : false;
    if (!ok) return false;

    for (const im of fieldFlag(this, pl, 'l90InvincibleIronMan')) {
      const arts = (this.P(pl).hand || []).filter(c => isCardArtifact(C[c.id]));
      if (arts.length) {
        this.q.push({ pl, src: im, ops: [{ k: 'mech', a: 'l90IronManCombat', imUid: im.uid, imInst: im.instance }], name: C[im.id].name });
      }
    }

    for (const br of fieldFlag(this, pl, 'l90Brudiclad')) {
      this.q.push({ pl, src: br, ops: [{ k: 'mech', a: 'l90BrudicladCombat' }], name: C[br.id].name });
    }

    this.flush();
    return true;
  };

  P.declareAttackers = function (pl, uids) {
    const res = B.declareAttackers ? B.declareAttackers.apply(this, arguments) : false;
    if (!res) return res;
    const attackers = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
    if (attackers.length) {
      const p = this.P(pl);
      const sacX = (p && p.l90SacTurn === this.s.turn) ? (p.l90SacCount || 0) : 0;
      for (const op of fieldFlag(this, pl, 'l90ObsessivePursuit')) {
        this.q.push({ pl, src: op, ops: [{ k: 'mech', a: 'l90ObsessiveAttack', x: sacX }], name: C[op.id].name });
      }
      for (const a of attackers) {
        if (!isBlanked(this, a) && F(C[a.id]).l90Szarekh) {
          this.q.push({ pl, src: a, ops: [{ k: 'mech', a: 'l90SzarekhAttack' }], name: C[a.id].name });
        }
      }
    }
    this.flush();
    return res;
  };

  /* ── Paso final: Golbez (4+/8+ artefactos) y Phoenix Fleet Airship (copia si sacrificaste) ── */
  if (MR.END_STAGES) {
    MR.END_STAGES.push({
      id: 'l90-end',
      order: 31,
      run: function () {
        const pl = this.s.active;
        const p = this.P(pl);
        if (!p) return;

        const artCount = (p.field || []).filter(c => this.permanentType ? this.permanentType(c, 'artifact') : isCardArtifact(C[c.id])).length;
        if (artCount >= 4) {
          for (const gb of fieldFlag(this, pl, 'l90Golbez')) {
            this.q.push({ pl, src: gb, ops: [{ k: 'mech', a: 'l90GolbezEnd', artCount }], name: C[gb.id].name });
          }
        }

        if (p.l90SacTurn === this.s.turn && p.l90SacCount > 0) {
          for (const ship of fieldFlag(this, pl, 'l90PhoenixAirship')) {
            this.q.push({ pl, src: ship, ops: [{ k: 'mech', a: 'l90PhoenixCopy', shipUid: ship.uid, shipInst: ship.instance }], name: C[ship.id].name });
          }
        }
      }
    });
  }

  /* ── Habilidades activadas de campo (Chronomancer, Zealot, Tony Stark, Idol of Oblivion) ── */
  function otherArtifactsAndCreatures090(g, pl, selfUid, onlyArtifacts) {
    return (g.P(pl).field || []).filter(c => {
      if (!c || c.uid === selfUid) return false;
      return onlyArtifacts ? (g.permanentType ? g.permanentType(c, 'artifact') : isCardArtifact(C[c.id]))
        : (g.isCreature(c) || (g.permanentType ? g.permanentType(c, 'artifact') : isCardArtifact(C[c.id])));
    });
  }

  P.abilityOK = function (c, a, k) {
    if (!c || !a || !a.kind || !String(a.kind).startsWith('l90_')) {
      return B.abilityOK ? B.abilityOK.apply(this, arguments) : false;
    }
    if (this.blanked(c)) return false;
    if (a.tap && (c.tapped || (this.isCreature(c) && c.sick && !this.kw(c, 'haste')))) return false;
    if (a.sorcery ? !this.canAct(c.pl) : !this.canInstant(c.pl)) return false;

    if (a.kind === 'l90_chronomancer_draw') {
      if (!otherArtifactsAndCreatures090(this, c.pl, c.uid, true).length) return false;
      const cost = this.abilityCost ? this.abilityCost(c, a) : parseCost(a.cost || '');
      const prevReserve = cost.reserveSac;
      void prevReserve;
      // Requiere 1 maná además de no depender obligatoriamente del único artefacto si es Tesoro
      return this.payment(c.pl, cost) !== null;
    }
    if (a.kind === 'l90_zealot_surveil') {
      return otherArtifactsAndCreatures090(this, c.pl, c.uid, false).length > 0;
    }
    if (a.kind === 'l90_idol_draw') {
      return this.P(c.pl).l90TokenCreatedTurn === this.s.turn;
    }
    const cost = this.abilityCost ? this.abilityCost(c, a) : parseCost(a.cost || '');
    return this.payment(c.pl, cost) !== null;
  };

  P.useAbility = function (pl, source, k, target) {
    const c = this.current ? this.current(source) : source;
    const a = c && this.abilities && this.abilities(c)[k];
    if (!c || !a || !a.kind || !String(a.kind).startsWith('l90_')) {
      const ok = B.useAbility ? B.useAbility.apply(this, arguments) : false;
      return ok;
    }
    if (!this.abilityOK(c, a, k)) return false;

    const p = this.P(pl);
    if (a.kind === 'l90_chronomancer_draw') {
      const sacList = otherArtifactsAndCreatures090(this, pl, c.uid, true);
      if (!sacList.length) return false;
      this.ask(pl, 'Chronomancer · Atomic Transmutation', 'Elige otro artefacto para sacrificar (pagar {1}, {T}).',
        { kind: 'l90_chrono_sac', srcUid: c.uid, srcInst: c.instance, abIndex: k },
        sacList.map(x => ({ label: 'Sacrificar ' + C[x.id].name, id: x.id, value: x.uid, score: x.token ? 15 : 5 })));
      return true;
    }

    if (a.kind === 'l90_zealot_surveil') {
      const sacList = otherArtifactsAndCreatures090(this, pl, c.uid, false);
      if (!sacList.length) return false;
      this.ask(pl, 'Umbral Collar Zealot · sacrificar', 'Elige otra criatura o artefacto para sacrificar y escrutar 1.',
        { kind: 'l90_zealot_sac', srcUid: c.uid, srcInst: c.instance },
        sacList.map(x => ({ label: 'Sacrificar ' + C[x.id].name, id: x.id, value: x.uid, score: x.token ? 15 : 5 })));
      return true;
    }

    const cost = this.abilityCost ? this.abilityCost(c, a) : parseCost(a.cost || '');
    if (!this.pay(pl, cost)) return false;
    if (a.tap) {
      c.tapped = true;
      this.emit && this.emit({ t: 'tap', uid: c.uid });
    }
    if (a.sacSelf) this.sacrifice([c]);

    const srcRef = { uid: c.uid, id: c.id, instance: c.instance };
    if (a.kind === 'l90_tony_look') {
      this.q.push({ pl, src: srcRef, ops: [{ k: 'mech', a: 'l90TonyLook' }], name: C[c.id].name });
    } else if (a.kind === 'l90_tony_transform') {
      c.id = 'c89_tony_stark__b';
      c.transformed = true;
      this.emit && this.emit({ t: 'transform', uid: c.uid, id: 'c89_tony_stark__b' });
      this.log('Tony Stark se transforma en The Invincible Iron Man.');
    } else if (a.kind === 'l90_idol_draw') {
      this.q.push({ pl, src: srcRef, ops: [{ k: 'draw', n: 1 }], name: C[c.id].name });
    } else if (a.kind === 'l90_idol_eldrazi') {
      this.q.push({ pl, src: srcRef, ops: [{ k: 'token', id: 'token_eldrazi_1010', n: 1 }], name: C[c.id].name });
    }
    this.flush();
    return true;
  };

  /* ── Scientist Supreme of A.I.M.: copiar habilidad disparada o activada de un artefacto tuyo en tu turno ── */
  P.resolve = function (t) {
    if (t && !t.spell && !t.l90AimCopied && !t.l90AimAsked && t.pl != null && t.src && isArtifactSourceRef090(this, t.src)) {
      if (offerScientistCopy090(this, t.pl, {
        pl: t.pl,
        src: t.src,
        ops: (t.ops || []).slice(),
        targets: (t.targets || []).slice(),
        x: t.x || 0,
        name: t.name
      }, t.name || 'Habilidad de artefacto')) {
        t.l90AimAsked = true;
        this.q.unshift(t);
        return;
      }
    }
    return B.resolve ? B.resolve.apply(this, arguments) : undefined;
  };

  /* ── Respuestas interactivas (l90_*) ── */
  P.chooseExtra = function (index, inner) {
    const q = this.s.pending;
    if (!q || q.type !== 'choice' || !q.action || typeof q.action.kind !== 'string' || !q.action.kind.startsWith('l90_')) {
      return B.chooseExtra ? B.chooseExtra.apply(this, arguments) : false;
    }
    const ch = q.choices[index];
    if (!Number.isInteger(index) || !ch || ch.disabled) return false;
    const act = q.action;
    const v = ch.value;
    const pl = q.pl;
    const p = this.P(pl);
    this.s.pending = null;

    if (act.kind === 'l90_surveil') {
      if (v === 'grave' && p.lib.length && p.lib[0].uid === act.uid) {
        const card = p.lib.shift();
        p.grave.push(card);
        this.emit && this.emit({ t: 'mill', pl, uid: card.uid, id: card.id });
      }
    } else if (act.kind === 'l90_fabricate') {
      const src = this.find(act.srcUid);
      if (v === 'counter' && src) this.addCounters(src, act.n || 1);
      else this.createTokens(pl, C.token_servo_11 ? 'token_servo_11' : 'ct_robot', act.n || 1);
    } else if (act.kind === 'l90_noxious') {
      const t = v != null ? this.find(v) : null;
      if (t) {
        const tough = this.stats(t).t;
        if (!this.kw(t, 'indestructible')) {
          this.die([t]);
          if (!this.find(v) && tough > 0) this.gain(pl, tough);
        }
      }
    } else if (act.kind === 'l90_chrono_sac') {
      const src = this.current ? this.current({ uid: act.srcUid, instance: act.srcInst }) : this.find(act.srcUid);
      const art = this.find(v);
      if (src && art && !src.tapped && this.pay(pl, { g: 1, c: [] })) {
        src.tapped = true;
        this.emit && this.emit({ t: 'tap', uid: src.uid });
        this.sacrifice([art]);
        this.q.push({ pl, src: { uid: src.uid, id: src.id, instance: src.instance }, ops: [{ k: 'draw', n: 1 }], name: C[src.id].name });
      }
    } else if (act.kind === 'l90_zealot_sac') {
      const target = this.find(v);
      if (target) {
        this.sacrifice([target]);
        runSurveil090(this, pl, 1, 'Umbral Collar Zealot · Escrutar 1');
      }
    } else if (act.kind === 'l90_tony_look') {
      if (v != null) {
        const ix = act.cards.findIndex(x => x.uid === v);
        if (ix >= 0) {
          const picked = act.cards.splice(ix, 1)[0];
          p.hand.push(picked);
          this.emit && this.emit({ t: 'draw', pl, uid: picked.uid, id: picked.id });
        }
      }
      if (act.cards.length) {
        this.shuffle(act.cards);
        p.lib.push(...act.cards);
      }
    } else if (act.kind === 'l90_ironman_combat') {
      if (v != null) {
        const ix = (p.hand || []).findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = p.hand.splice(ix, 1)[0];
          const ent = this.enter(pl, card, { chooseEtb: true });
          const im = this.current ? this.current({ uid: act.imUid, instance: act.imInst }) : this.find(act.imUid);
          if (ent && im && isCardEquipment(C[ent.id])) {
            ent.attached = { uid: im.uid, instance: im.instance };
          }
        }
      }
    } else if (act.kind === 'l90_golbez_end') {
      const ix = (p.grave || []).findIndex(x => x.uid === v);
      if (ix >= 0) {
        const card = p.grave.splice(ix, 1)[0];
        p.hand.push(card);
        this.emit && this.emit({ t: 'draw', pl, uid: card.uid, id: card.id });
        if (act.artCount >= 8) {
          const pwr = Math.max(0, (C[card.id] && C[card.id].p) || 0);
          if (pwr > 0) {
            const opp = 1 - pl;
            if (typeof this.lose === 'function') this.lose(opp, pwr);
            else {
              this.P(opp).life -= pwr;
              this.emit && this.emit({ t: 'life', pl: opp, n: -pwr });
            }
          }
        }
      }
    } else if (act.kind === 'l90_obsessive_atk') {
      const target = v != null ? this.find(v) : null;
      if (target) {
        if (act.x > 0) this.addCounters(target, act.x);
        if (act.x >= 3) target.tkw = (target.tkw || []).concat('lifelink');
      }
    } else if (act.kind === 'l90_szarekh') {
      if (v != null) {
        const ix = (p.grave || []).findIndex(x => x.uid === v);
        if (ix >= 0) {
          const card = p.grave.splice(ix, 1)[0];
          p.hand.push(card);
          this.emit && this.emit({ t: 'draw', pl, uid: card.uid, id: card.id });
        }
      }
    } else if (act.kind === 'l90_brudiclad') {
      const template = v != null ? this.find(v) : null;
      if (template && template.token && template.pl === pl) {
        for (const t of (p.field || []).slice()) {
          if (t && t.token && t.uid !== template.uid) {
            copyPermanentShape090(this, t, template);
          }
        }
      }
    } else if (act.kind === 'l90_aim_copy') {
      const sci = this.current ? this.current({ uid: act.sciUid, instance: act.sciInst }) : this.find(act.sciUid);
      if (v && sci && sci.l90UsedTurn !== this.s.turn && p.life >= 2) {
        sci.l90UsedTurn = this.s.turn;
        if (typeof this.lose === 'function') this.lose(pl, 2);
        else {
          p.life -= 2;
          this.emit && this.emit({ t: 'life', pl, n: -2 });
        }
        const cp = Object.assign({}, act.copyData, { l90AimCopied: true, name: (act.copyData.name || 'Habilidad') + ' (copia A.I.M.)' });
        this.q.unshift(cp);
      }
    }

    if (!inner && this.continueAfterChoice) this.continueAfterChoice();
    return true;
  };

  /* ── Operaciones AV_OPS del Lote 090 ── */
  AV.l90Fabricate = function (o, ctx, pl, src) {
    if (!src) return;
    const n = o.n || 1;
    this.ask(pl, C[src.id].name + ' · Fabricar ' + n, 'Elige un contador +1/+1 o crear una ficha de Servo 1/1.',
      { kind: 'l90_fabricate', srcUid: src.uid, n },
      [
        { label: 'Crear ' + n + ' ficha Servo 1/1', value: 'token', score: 10 },
        { label: 'Poner ' + n + ' contador +1/+1', value: 'counter', score: 8 }
      ]);
  };

  AV.l90NoxiousGearhulk = function (o, ctx, pl, src) {
    const others = this.creatures(0).concat(this.creatures(1)).filter(c => !src || c.uid !== src.uid);
    if (!others.length) return;
    const cs = others.map(c => ({
      label: (c.pl === pl ? '[Tuya] ' : '') + C[c.id].name + ' (' + this.stats(c).p + '/' + this.stats(c).t + ')',
      id: c.id,
      value: c.uid,
      score: c.pl !== pl ? 20 + this.stats(c).t : -10
    }));
    cs.push({ label: 'No destruir ninguna', value: null, score: 0 });
    this.ask(pl, 'Noxious Gearhulk · ETB', 'Puedes destruir otra criatura objetivo y ganar vidas iguales a su resistencia.',
      { kind: 'l90_noxious' }, cs);
  };

  AV.l90GolbezSurveil = function (o, ctx, pl) {
    runSurveil090(this, pl, 1, 'Golbez, Crystal Collector · Escrutar 1');
  };

  AV.l90GolbezEnd = function (o, ctx, pl) {
    const p = this.P(pl);
    const crits = (p.grave || []).filter(c => C[c.id] && C[c.id].type === 'creature');
    if (!crits.length) return;
    this.ask(pl, 'Golbez · paso final', 'Devuelve una carta de criatura de tu cementerio a tu mano' + (o.artCount >= 8 ? ' (rival pierde vida igual a su fuerza).' : '.'),
      { kind: 'l90_golbez_end', artCount: o.artCount || 0 },
      crits.map(c => ({ label: C[c.id].name + ' (' + (C[c.id].p || 0) + ' fuerza)', id: c.id, value: c.uid, score: 10 + (C[c.id].p || 0) })));
  };

  AV.l90ObsessiveTrigger = function (o, ctx, pl) {
    if (typeof this.lose === 'function') this.lose(pl, 1);
    else {
      this.P(pl).life -= 1;
      this.emit && this.emit({ t: 'life', pl, n: -1 });
    }
    if (this.s.winner === null) {
      this.createTokens(pl, 'bt_clue', 1);
    }
  };

  AV.l90ObsessiveAttack = function (o, ctx, pl) {
    const atks = (this.s.attackers || []).map(u => this.find(u)).filter(Boolean);
    if (!atks.length) return;
    const x = o.x || 0;
    this.ask(pl, 'Obsessive Pursuit · ataque', 'Elige un atacante para poner ' + x + ' contador(es) +1/+1' + (x >= 3 ? ' y vínculo vital.' : '.'),
      { kind: 'l90_obsessive_atk', x },
      atks.map(c => ({ label: C[c.id].name, id: c.id, value: c.uid, score: 10 + this.stats(c).p })));
  };

  AV.l90PhoenixCopy = function (o, ctx, pl) {
    const ship = this.current ? this.current({ uid: o.shipUid, instance: o.shipInst }) : this.find(o.shipUid);
    if (!ship || isBlanked(this, ship)) return;
    this.copyTokens(pl, ship, 1);
  };

  AV.l90TonyLook = function (o, ctx, pl) {
    const p = this.P(pl);
    if (!p.lib.length) return;
    const cards = p.lib.splice(0, Math.min(4, p.lib.length));
    const arts = cards.filter(c => isCardArtifact(C[c.id]));
    if (!arts.length) {
      this.shuffle(cards);
      p.lib.push(...cards);
      return;
    }
    const cs = arts.map(c => ({ label: 'A mano: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'No revelar ninguno', value: null, score: 0 });
    this.ask(pl, 'Tony Stark · top 4', 'Puedes revelar una carta de artefacto y ponerla en tu mano.',
      { kind: 'l90_tony_look', cards }, cs);
  };

  AV.l90IronManCombat = function (o, ctx, pl) {
    const p = this.P(pl);
    const arts = (p.hand || []).filter(c => isCardArtifact(C[c.id]));
    if (!arts.length) return;
    const cs = arts.map(c => ({ label: 'Al campo: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'No poner ninguno', value: null, score: 0 });
    this.ask(pl, 'The Invincible Iron Man · combate', 'Puedes poner una carta de artefacto de tu mano al campo (si es Equipo se anexa).',
      { kind: 'l90_ironman_combat', imUid: o.imUid, imInst: o.imInst }, cs);
  };

  AV.l90SzarekhAttack = function (o, ctx, pl) {
    const p = this.P(pl);
    const milled = [];
    for (let i = 0; i < 3; i++) {
      if (!p.lib.length) break;
      const top = p.lib.shift();
      p.grave.push(top);
      this.emit && this.emit({ t: 'mill', pl, uid: top.uid, id: top.id });
      milled.push(top);
    }
    const hits = milled.filter(c => {
      const d = C[c.id];
      return d && ((isCardArtifact(d) && (d.type === 'creature' || (d.cardTypes || []).includes('creature'))) || isCardVehicle(d));
    });
    if (!hits.length) return;
    const cs = hits.map(c => ({ label: 'A mano: ' + C[c.id].name, id: c.id, value: c.uid, score: 10 + mvOf(this, c.id) }));
    cs.push({ label: 'No devolver ninguna', value: null, score: 0 });
    this.ask(pl, 'Szarekh, the Silent King', 'Puedes poner una criatura artefacto o Vehículo molido en tu mano.',
      { kind: 'l90_szarekh' }, cs);
  };

  AV.l90BrudicladCombat = function (o, ctx, pl) {
    const tid = C.token_phyrexian_myr_21_u ? 'token_phyrexian_myr_21_u' : 'c24t_myr11';
    this.createTokens(pl, tid, 1);
    const toks = (this.P(pl).field || []).filter(c => c && c.token);
    if (toks.length <= 1) return;
    const cs = toks.map(t => ({ label: 'Convertir todas en ' + C[t.id].name, id: t.id, value: t.uid, score: 10 + (this.isCreature(t) ? this.stats(t).p : 1) }));
    cs.push({ label: 'No transformar fichas', value: null, score: 0 });
    this.ask(pl, 'Brudiclad · fichas', 'Puedes elegir una ficha propia para que tus demás fichas se conviertan en copia de ella.',
      { kind: 'l90_brudiclad' }, cs);
  };

  AV.l90GleefulDemolition = function (o, ctx, pl, src, t) {
    const target = t || (ctx.targets && this.find(ctx.targets[0]));
    if (!target) return;
    const own = target.pl === pl;
    if (!this.kw || !this.kw(target, 'indestructible')) {
      this.die([target]);
    }
    if (own) {
      const tid = C.token_phyrexian_goblin_11_r ? 'token_phyrexian_goblin_11_r' : 'ct_goblin';
      this.createTokens(pl, tid, 3);
    }
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);
