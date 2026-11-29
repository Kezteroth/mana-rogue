/* Habilidades tribales y sus elecciones. La cola y los vínculos sobreviven al guardado. */
(function (MR) {
  'use strict';
  const { CARDS, Duel, parseCost } = MR;
  const P = Duel.prototype;
  const base = { op: P.op, chooseExtra: P.chooseExtra, sba: P.sba, damageToPlayer: P.damageToPlayer, startTurn: P.startTurn, emit: P.emit, exilePermanent: P.exilePermanent };
  const permanentTypes = new Set(['artifact', 'battle', 'creature', 'enchantment', 'land', 'planeswalker']);
  const optional = (label, score = -1) => ({ label, value: null, score });
  const cardChoice = c => ({ label: CARDS[c.id].name, id: c.id, value: c.uid, score: 1 + parseCost(CARDS[c.id].cost).mv });
  const ref = c => ({ uid: c.uid, instance: c.instance });
  const goblinCard = (g, pl, c) => g.cardHasType(pl, CARDS[c.id], 'Trasgo');
  const goblinPermanent = (g, pl, c) => permanentTypes.has(CARDS[c.id].type) && goblinCard(g, pl, c);
  const championOptions = (g, pl, source, sub) =>
    g.P(pl).field.filter(c => (c.uid !== source.uid || c.instance !== source.instance) && g.hasType(c, sub));

  const pendingKinds = new Set(['tribalChampion', 'tribalLackey', 'tribalMatronSearch', 'tribalMatronPick',
    'tribalRecruiter', 'tribalEcho', 'tribalEvokeOrder', 'tribalPermanentTarget', 'tribalPermanentConfirm', 'tribalWarpAura',
    'tribalDiscardTarget', 'tribalDiscardCards', 'tribalAnnihilator',
    'tribalFuryTarget', 'tribalFuryAmount', 'tribalGriefCard']);
  const trigger = (pl, src, ops) => ({ pl, src, ops, name: CARDS[src.id].name, announced: true });

  function recruiter(g, pl, picked) {
    const p = g.P(pl);
    const selected = new Set(picked);
    const candidates = p.lib.filter(c => !selected.has(c.uid) && goblinCard(g, pl, c));
    if (candidates.length) {
      const finish = picked.length >= 3 && p.ai ? 100 : -1;
      g.ask(pl, 'Goblin Recruiter', 'Elige en orden de robo. Puedes terminar con cualquier cantidad. Elegidas: ' + picked.length + '.',
        { kind: 'tribalRecruiter', picked },
        [...candidates.map(cardChoice), optional('Terminar y barajar', finish)]);
    } else finishRecruiter(g, pl, picked);
  }

  function finishRecruiter(g, pl, picked) {
    const p = g.P(pl), byUid = new Map(p.lib.map(c => [c.uid, c]));
    const cards = picked.map(uid => byUid.get(uid)).filter(c => c && goblinCard(g, pl, c));
    const taken = new Set(cards);
    p.lib = p.lib.filter(c => !taken.has(c));
    if (cards.length) {
      g.emit({ t: 'reveal', pl, ids: cards.map(c => c.id), reason: 'goblinRecruiter' });
      g.log('Goblin Recruiter revela: ' + cards.map(c => CARDS[c.id].name).join(', ') + '.');
    }
    g.shuffle(p.lib);
    p.lib.unshift(...cards);
  }

  function permanentChoice(g, pl, src, rule, order) {
    const choices = g.targetChoices(pl, g.legal(pl, { tg: rule.tg }, 0, []))
      .map(choice => ({ ...choice, value: ref(g.find(choice.value)) }));
    if (!choices.length) {
      if (order) g.q.unshift(trigger(pl, src, [order.sacrifice]));
      return;
    }
    g.ask(pl, CARDS[src.id].name + ' · objetivo', 'Elige el permanente objetivo.',
      { kind: 'tribalPermanentTarget', src, rule, order }, choices);
  }

  function enqueuePermanent(g, pl, target, { src, rule, order }) {
    const entry = trigger(pl, src, [{ ...rule, a: 'permanentApply', target }]);
    const sacrifice = order ? [trigger(pl, src, [order.sacrifice])] : [];
    const queue = order?.first ? [...sacrifice, entry] : [entry, ...sacrifice];
    if (!g.legal(pl, { tg: rule.tg }, 0, []).includes(target.uid) || !g.current(target)) {
      g.q.unshift(...sacrifice);
      return;
    }
    if (g.crime) g.crime(pl, [target.uid]);
    if (!g.offerWard(pl, target.uid, { kind: 'queuedOps', paid: queue, declined: sacrifice })) g.q.unshift(...queue);
  }

  function discardTarget(g, pl, src, n, order) {
    g.ask(pl, CARDS[src.id].name + ' · objetivo', 'Elige qué jugador descartará.',
      { kind: 'tribalDiscardTarget', src, n, order },
      g.targetChoices(pl, g.legal(pl, { tg: 'player' }, 0, [])));
  }

  function discardCards(g, pl, left, picked) {
    const hand = g.P(pl).hand;
    const already = new Set(picked);
    const remaining = hand.filter(c => !already.has(c.uid));
    if (left > 0 && left < remaining.length) {
      g.ask(pl, 'Mournwhelk · descartar', 'Elige ' + left + ' carta(s) para descartar.',
        { kind: 'tribalDiscardCards', left, picked }, remaining.map(c => ({ ...cardChoice(c), score: -parseCost(CARDS[c.id].cost).mv })));
      return;
    }
    const discarded = left > 0 ? picked.concat(remaining.map(c => c.uid)) : picked;
    for (const uid of discarded) g.discard(pl, uid, true);
  }

  function furySelect(g, pl, src, order, damage = [], left = 4) {
    const chosen = new Set(damage.map(a => a.target.uid));
    const legal = g.legal(pl, { tg: 'c' }, 0, []).filter(uid => !chosen.has(uid));
    if (!legal.length) {
      if (damage.length && left) damage[damage.length - 1].n += left;
      return queueFury(g, pl, src, order, damage);
    }
    const choices = g.targetChoices(pl, legal)
      .map(ch => ({ ...ch, value: ref(g.find(ch.value)) }));
    if (!damage.length) choices.push(optional('No elegir objetivos'));
    g.ask(pl, 'Fury · objetivo', 'Elige una criatura que reciba daño. Falta repartir: ' + left + '.',
      { kind: 'tribalFuryTarget', src, order, damage, left }, choices);
  }

  function queueFury(g, pl, src, order, damage) {
    const sacrifice = order ? [trigger(pl, src, [order.sacrifice])] : [];
    if (!damage.length) {
      g.q.unshift(...sacrifice);
      return;
    }
    const entry = trigger(pl, src, [{ k:'tribal', a:'furyApply', damage }]);
    const queue = order?.first ? [...sacrifice, entry] : [entry, ...sacrifice];
    if (g.crime) g.crime(pl, damage.filter(a=>g.current(a.target)).map(a=>a.target.uid));
    const wards = damage.map(a => a.target).filter(ref => g.current(ref) && g.wardFor(pl, ref.uid));
    continueFuryWard(g, pl, src, wards, queue, sacrifice);
  }

  function continueFuryWard(g, pl, src, wards, queue, sacrifice) {
    while (wards.length) {
      const [ward, ...rest] = wards;
      wards = rest;
      const paid = [trigger(pl, src, [{ k:'tribal', a:'furyWard', wards:rest, queue, sacrifice }])];
      if (g.current(ward) && g.offerWard(pl, ward.uid, { kind:'queuedOps', paid, declined:sacrifice })) return;
    }
    g.q.unshift(...queue);
  }

  function griefReveal(g, pl) {
    const opponent = 1 - pl, cards = g.P(opponent).hand;
    if (!cards.length) return;
    g.emit({ t:'reveal', pl:opponent, ids:cards.map(c => c.id), reason:'grief' });
    g.log('Grief muestra: ' + cards.map(c => CARDS[c.id].name).join(', ') + '.');
    const choices = cards.filter(c => CARDS[c.id].type !== 'land').map(cardChoice);
    if (choices.length) g.ask(pl, 'Grief', 'Elige una carta que no sea tierra para que el rival la descarte.',
      { kind:'tribalGriefCard', opponent }, choices);
  }

  function permanentApply(g, pl, rule) {
    const target = g.current(rule.target);
    if (!target || !g.legal(pl, { tg: rule.tg }, 0, []).includes(target.uid)) return;
    if (rule.optional) {
      g.ask(pl, 'Destruir permanente', '¿Destruir a ' + CARDS[target.id].name + '?',
        { kind: 'tribalPermanentConfirm', rule: { ...rule, optional: false } },
        [{ label: 'Destruir', value: true, score: target.pl === pl ? -3 : 4 }, optional('No destruir')]);
      return;
    }
    if (rule.effect === 'bounce') g.bounce(target);
    else if (rule.effect === 'top') g.putPermanentInLibrary(target, true);
    else if (!g.kw(target, 'indestructible')) g.die([target]);
  }

  function warpAuraChoices(g, pl, d) {
    const spec = g.specs(d)[0];
    return spec ? g.legal(pl, { tg: { ...(typeof spec === 'string' ? { s: spec } : spec), attachment: true } }, 0, []) : [];
  }

  function chaosWarp(g, ctx) {
    const uid = ctx.targets[0], target = g.find(uid);
    if (!target || !g.legal(ctx.pl, { tg: 'perm' }, 0, []).includes(uid)) return;
    const owner = g.putPermanentInLibrary(target, false), lib = g.P(owner).lib;
    g.shuffle(lib);
    g.emit({ t: 'shuffle', pl: owner });
    const top = lib[0], d = top && CARDS[top.id];
    if (!d) return;
    g.emit({ t: 'reveal', pl: owner, ids: [d.id], reason: 'chaosWarp' });
    g.log('Chaos Warp revela a ' + d.name + '.');
    if (!permanentTypes.has(d.type)) return;
    if (MR.mech.of(d).aura || MR.hasSubtype(d, 'Aura')) {
      const options = warpAuraChoices(g, owner, d);
      if (options.length) g.ask(owner, 'Chaos Warp · ' + d.name, 'Elige qué va a encantar el Aura al entrar.',
        { kind: 'tribalWarpAura', uid: top.uid }, options.map(uid => {
          const c = g.find(uid) || g.s.players.flatMap(p => p.grave).find(c => c.uid === uid);
          return cardChoice(c);
        }));
    } else g.enter(owner, lib.shift(), {});
  }

  P.startTurn = function (pl) {
    if (this.s.winner !== null) return base.startTurn.call(this, pl);
    const p = this.P(pl);
    p.previousEchoUpkeep = p.echoUpkeep ?? Math.max(0, this.s.turn - 1);
    p.echoUpkeep = this.s.turn + 1;
    return base.startTurn.call(this, pl);
  };

  P.emit = function (event) {
    if (event.t === 'control') {
      const controlled = this.find(event.uid);
      if (controlled && CARDS[controlled.id].upkeep?.some(op => op.k === 'tribal' && op.a === 'echo')) controlled.echoSince = this.s.turn;
    }
    return base.emit.call(this, event);
  };

  P.exilePermanent = function (c, source) {
    const leaving = this.current(c), result = base.exilePermanent.call(this, c, source);
    if (leaving && !this.current(leaving) && CARDS[leaving.id].mech?.on?.some(t => t.when === 'leaves')) this.b2Left(leaving, leaving.pl);
    return result;
  };

  function resolveChampion(g, ctx, sub) {
    const { src, pl } = ctx, options = championOptions(g, pl, src, sub);
    if (!options.length) {
      const current = g.current(src);
      if (current?.pl === pl) g.sacrifice([current]);
      return;
    }
    g.ask(pl, CARDS[src.id].name + ' · Champion',
      'Exilia otro ' + sub + ' que controlas o sacrifica esta carta.',
      { kind: 'tribalChampion', source: ref(src), sub },
      [...options.map(c => ({ ...cardChoice(c), value: ref(c), score: c.token ? 20 : 12 - parseCost(CARDS[c.id].cost).mv })),
        optional('No exiliar · sacrificar esta carta')]);
  }

  function exileForChampion(g, pl, choice, action) {
    const { source, sub } = action, current = g.current(source);
    const exile = choice && championOptions(g, pl, source, sub).find(c => c === g.current(choice));
    if (!exile) {
      if (current?.pl === pl) g.sacrifice([current]);
      return;
    }
    const owner = exile.owner ?? exile.pl;
    g.exileFromPlay(exile);
    const card = g.P(owner).exile.find(c => c.uid === exile.uid);
    if (card && g.current(source)) {
      card.championedBy = source.instance;
      (g.s.championLinks ||= []).push({ source, owner, uid: card.uid, pl, name: CARDS[current.id].name });
    }
  }

  P.sba = function () {
    const result = base.sba.call(this);
    const links = this.s.championLinks;
    if (!links?.length) return result;
    // Comparar instancias detecta cualquier cambio de zona sin confundirlo con un cambio de control.
    this.s.championLinks = links.filter(link => {
      if (this.current(link.source)) return true;
      this.q.push({ pl: link.pl, name: link.name + ' · Champion',
        ops: [{ k: 'tribal', a: 'championReturn', link }] });
      return false;
    });
    return result;
  };

  P.damageToPlayer = function (target, amount, pl, source, ...rest) {
    const before = this.P(target).life;
    const result = base.damageToPlayer.call(this, target, amount, pl, source, ...rest);
    const d = source && CARDS[source.id];
    const dealt = typeof result === 'number' ? result : before - this.P(target).life;
    if (d?.onPlayerDamage && (pl === 0 || pl === 1) && dealt > 0) {
      this.q.push({ pl, src: source, ops: d.onPlayerDamage, name: d.name });
    }
    return result;
  };

  P.op = function (o, ctx) {
    // Las partidas guardadas pueden contener el disparo anterior en la cola.
    const old = o.k === 'mech' && ({ mox41GoblinLackey: 'lackey', mox41GoblinMatron: 'matron' })[o.a];
    if (o.k !== 'tribal' && !old) return base.op.call(this, o, ctx);
    const pl = ctx.pl, card = ctx.src && CARDS[ctx.src.id];
    switch (old || o.a) {
      case 'furySelect':
        return furySelect(this, pl, ctx.src, null);
      case 'furyWard':
        return continueFuryWard(this, pl, ctx.src, o.wards, o.queue, o.sacrifice);
      case 'furyApply': {
        const legal = this.legal(pl, { tg:'c' }, 0, []);
        for (const { target, n } of o.damage) {
          const c = this.current(target);
          if (c && legal.includes(c.uid)) this.hurt(c, n, false, pl, ctx.src);
        }
        return;
      }
      case 'griefReveal':
        return griefReveal(this, pl);
      case 'signInBlood': {
        const target = ctx.targets[0];
        if (!/^P[01]$/.test(target)) return;
        const who = Number(target[1]);
        this.draw(who, 2);
        this.hit(who, 2);
        return;
      }
      case 'annihilator': {
        const defender = 1 - pl;
        const options = this.P(defender).field.map(c => ({ ...cardChoice(c), value: ref(c),
          score: c.token ? 10 : -parseCost(CARDS[c.id].cost).mv }));
        if (options.length) this.ask(defender, card.name + ' · Aniquilador 1', 'Elige un permanente que controlas para sacrificar.',
          { kind: 'tribalAnnihilator' }, options);
        return;
      }
      case 'discardTarget':
        return discardTarget(this, pl, ctx.src, o.n);
      case 'discardCards':
        return discardCards(this, o.target, o.n, []);
      case 'recruiter':
        return recruiter(this, pl, []);
      case 'echo': {
        const src = this.current(ctx.src);
        if (src?.pl !== pl || this.blanked(src)) return;
        const since = src.echoSince ?? src.enteredTurn ?? 0;
        if (since < (this.P(pl).previousEchoUpkeep ?? 0)) return;
        const cost = parseCost(o.cost), can = this.payment(pl, cost) !== null;
        this.ask(pl, card.name + ' · Eco', 'Paga {1}{R} o sacrifica esta criatura.',
          { kind: 'tribalEcho', source: ref(src), cost: o.cost },
          [{ label: 'Pagar Eco', value: true, disabled: !can, score: 4 },
            { label: 'Sacrificarla', value: false, score: 0 }]);
        return;
      }
      case 'evokeOrder':
        this.ask(pl, card.name + ' · Evocar', 'Elige qué disparo se resuelve primero.',
          { kind: 'tribalEvokeOrder', src: ctx.src, etb: o.etb, sacrifice: o.sacrifice },
          [{ label: 'Habilidad de entrada primero', value: false, score: 4 },
            { label: 'Sacrificio primero', value: true, score: 0 }]);
        return;
      case 'permanentChoice':
        return permanentChoice(this, pl, ctx.src, o);
      case 'permanentApply':
        return permanentApply(this, pl, o);
      case 'chaosWarp':
        return chaosWarp(this, ctx);
      case 'champion':
        return resolveChampion(this, ctx, o.sub);
      case 'championReturn': {
        const { source, owner, uid } = o.link, zone = this.P(owner).exile;
        const ix = zone.findIndex(c => c.uid === uid && c.championedBy === source.instance);
        if (ix >= 0) {
          const [back] = zone.splice(ix, 1);
          delete back.championedBy;
          this.enter(owner, back, {});
        }
        return;
      }
      case 'lackey': {
        const choices = this.P(pl).hand.filter(c => goblinPermanent(this, pl, c)).map(cardChoice);
        if (choices.length) this.ask(pl, card?.name || 'Goblin Lackey', 'Puedes poner un permanente Trasgo de tu mano en el campo sin lanzarlo.',
          { kind: 'tribalLackey' }, [...choices, optional('No poner una carta')]);
        return;
      }
      case 'matron': {
        const found = this.P(pl).lib.some(c => goblinCard(this, pl, c));
        this.ask(pl, card.name, '¿Quieres buscar una carta de Trasgo en tu biblioteca?',
          { kind: 'tribalMatronSearch' }, [{ label: 'Buscar en la biblioteca', value: true, score: found ? 4 : -2 },
            optional('No buscar')]);
        return;
      }
    }
  };

  P.chooseExtra = function (index, inner) {
    const q = this.s.pending, action = q?.action;
    if (!q || q.type !== 'choice' || !pendingKinds.has(action?.kind)) {
      return base.chooseExtra.call(this, index, inner);
    }
    const choice = q.choices[index];
    if (!Number.isInteger(index) || !choice || choice.disabled) return false;
    const pl = q.pl, p = this.P(pl), value = choice.value;
    this.s.pending = null;
    switch (action.kind) {
      case 'tribalRecruiter':
        if (value == null) finishRecruiter(this, pl, action.picked);
        else recruiter(this, pl, [...action.picked, value]);
        break;
      case 'tribalEcho': {
        const src = this.current(action.source);
        if (src?.pl === pl && (!value || !this.pay(pl, parseCost(action.cost)))) this.sacrifice([src]);
        break;
      }
      case 'tribalEvokeOrder': {
        const { src, etb, sacrifice } = action;
        if (etb.length === 1 && etb[0].a === 'permanentChoice') {
          permanentChoice(this, pl, src, etb[0], { first: value, sacrifice });
        } else if (etb.length === 1 && etb[0].a === 'furySelect') {
          furySelect(this, pl, src, { first:value, sacrifice });
        } else if (etb.length === 1 && etb[0].a === 'discardTarget') {
          discardTarget(this, pl, src, etb[0].n, { first: value, sacrifice });
        } else {
          const entry = trigger(pl, src, etb), sac = trigger(pl, src, [sacrifice]);
          this.q.unshift(...(value ? [sac, entry] : [entry, sac]));
        }
        break;
      }
      case 'tribalDiscardTarget': {
        const { src, n, order } = action;
        const entry = trigger(pl, src, [{ k: 'tribal', a: 'discardCards', target: Number(value[1]), n }]);
        if (order) {
          const sac = trigger(pl, src, [order.sacrifice]);
          this.q.unshift(...(order.first ? [sac, entry] : [entry, sac]));
        } else this.q.unshift(entry);
        break;
      }
      case 'tribalDiscardCards':
        discardCards(this, pl, action.left - 1, [...action.picked, value]);
        break;
      case 'tribalAnnihilator': {
        const c = this.current(value);
        if (c?.pl === pl) this.sacrifice([c]);
        break;
      }
      case 'tribalFuryTarget': {
        const { src, order, damage, left } = action;
        if (!value) queueFury(this, pl, src, order, damage);
        else {
          const held = new Set([...damage.map(a => a.target.uid), value.uid]);
          const more = this.legal(pl, { tg:'c' }, 0, []).some(uid => !held.has(uid));
          if (left === 1 || !more) queueFury(this, pl, src, order, [...damage, { target:value, n:left }]);
          else this.ask(pl, 'Fury · reparto', '¿Cuánto daño recibe la criatura elegida?',
            { ...action, kind:'tribalFuryAmount', target:value },
            Array.from({ length:left }, (_, i) => ({ label:(i+1)+' de daño', value:i+1, score:i+1 })));
        }
        break;
      }
      case 'tribalFuryAmount': {
        const { src, order, damage, left, target } = action;
        const next = [...damage, { target, n:value }];
        if (left === value) queueFury(this, pl, src, order, next);
        else furySelect(this, pl, src, order, next, left-value);
        break;
      }
      case 'tribalGriefCard': {
        const card = this.P(action.opponent).hand.find(c=>c.uid===value);
        if (card && CARDS[card.id].type!=='land') this.discard(action.opponent, value, true);
        break;
      }
      case 'tribalPermanentTarget':
        enqueuePermanent(this, pl, value, action);
        break;
      case 'tribalPermanentConfirm':
        if (value) permanentApply(this, pl, action.rule);
        break;
      case 'tribalWarpAura': {
        const top = p.lib[0];
        if (top?.uid === action.uid && warpAuraChoices(this, pl, CARDS[top.id]).includes(value)) {
          this.enter(pl, p.lib.shift(), { targets: [value] });
        }
        break;
      }
      case 'tribalChampion':
        exileForChampion(this, pl, value, action);
        break;
      case 'tribalLackey': {
        const idx = p.hand.findIndex(c => c.uid === value && goblinPermanent(this, pl, c));
        if (idx >= 0) this.enter(pl, p.hand.splice(idx, 1)[0], {});
        break;
      }
      case 'tribalMatronSearch':
        if (value) {
          const legal = p.lib.filter(c => goblinCard(this, pl, c));
          const choices = [...new Map(legal.map(c => [c.id, c])).values()].map(cardChoice);
          if (choices.length) this.ask(pl, q.title, 'Elige un Trasgo para mostrarlo y ponerlo en tu mano. Después se baraja.',
            { kind: 'tribalMatronPick' }, [...choices, optional('No elegir carta · barajar')]);
          else this.shuffle(p.lib);
        }
        break;
      case 'tribalMatronPick': {
        const idx = p.lib.findIndex(c => c.uid === value && goblinCard(this, pl, c));
        if (idx >= 0) {
          const [c] = p.lib.splice(idx, 1);
          this.emit({ t: 'reveal', pl, ids: [c.id], reason: 'goblinMatron' });
          this.log('Goblin Matron revela a ' + CARDS[c.id].name + '.');
          p.hand.push(c);
        }
        this.shuffle(p.lib);
        break;
      }
    }
    if (!inner && !this.s.pending) this.continueAfterChoice();
    return true;
  };
})(typeof module === 'object' && module.exports ? require('./ns.js') : window.MR);

