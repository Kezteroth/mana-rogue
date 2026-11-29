/* Pruebas de reglas del motor, reliquias, expedición y partidas simuladas.  node tests/test_engine.cjs */
const MR = require('./load.cjs');
const { CARDS, RELICS, CHARACTERS, PACKS, STARTERS, FOES, BOSSES, ACTS, Duel, AI, Run, expand, parseCost } = MR;

let n = 0, failed = 0;
function test(name, fn) { n++; try { fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.stack); } }
function eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg || 'valor'}: esperaba ${JSON.stringify(b)}, obtuve ${JSON.stringify(a)}`); }
function ok(v, msg) { if (!v) throw new Error(msg || 'condición falsa'); }

/* Duelo de laboratorio: bibliotecas de tierras, turno 1 del jugador 0 en main1. */
function lab(o) {
  o = o || {};
  const g = new Duel({ seed: o.seed || 7, players: [{ name: 'A', deck: o.d0 || Array(20).fill('arboleda'), relics: o.r0 || [], life: 20 }, { name: 'B', deck: o.d1 || Array(20).fill('volcan'), relics: o.r1 || [], life: 20, ai: !!o.ai }] });
  if (!o.noKeep) { g.keep(); g.takeFx(); }
  return g;
}
const put = (g, i, id, o) => { const c = g.enter(i, g.mk(id), o || {}); c.sick = false; c.tapped = false; g.flush(); return c; };
const give = (g, i, id) => { const c = g.mk(id); g.P(i).hand.push(c); return c; };
const lands = (g, i, id, k) => { for (let j = 0; j < k; j++) put(g, i, id); };
const pass = g => { ok(g.endTurn(g.s.active), 'endTurn'); };          // fin del turno del jugador activo
function fight(g, atk, blocks) {       // ataca el jugador activo; blocks: {atacante:[bloqueadores]}
  const a = g.s.active; ok(g.declareAttackers(a, atk), 'declareAttackers'); ok(g.declareBlockers(1 - a, blocks || {}), 'declareBlockers');
  while (g.s.phase === 'combat') ok(g.combatDamage(), 'combatDamage');
}

/* ── contenido ── */
test('El validador de contenido no encuentra errores', () => { eq(MR.validate(), []); });
test('El validador detecta contenido roto y lo explica', () => {
  MR.add.card('zz_rota', 'Rota', 'creature', '2X', { g: '?', kw: ['volar'], etb: [{ k: 'explota', w: 'todos' }] });
  MR.add.pack('pk_zz', { name: 'Vacío', common: ['no_existe'] });
  MR.add.character('zz_nadie', { name: 'Nadie', playable: true, deck: [['arboleda', 3]], relic: 'r_nada' });
  try {
    const e = MR.validate().join('\n');
    for (const frag of ['coste mal escrito', 'palabra clave desconocida «volar»', 'operación desconocida «explota»', 'carta inexistente «no_existe»', 'tiene 3 cartas y debe tener 20', 'reliquia inicial inexistente', 'necesita p y t']) ok(e.includes(frag), 'falta el aviso: ' + frag);
  } finally { delete CARDS.zz_rota; delete PACKS.pk_zz; delete CHARACTERS.zz_nadie; delete STARTERS.zz_nadie; }
  eq(MR.validate(), []);
});
test('Cada personaje jugable tiene sobre personal (reliquia opcional); empieza con una carta destacada de su sobre y tres sobres', () => {
  for (const [k, s] of Object.entries(STARTERS)) { if (s.deck) eq(expand(s.deck).length, 20, k); ok(!s.relic || RELICS[s.relic], k + ' reliquia válida si la tiene'); ok(PACKS[s.pack] && PACKS[s.pack].personal, k + ' sobre personal');
    const r = Run.create(k, 3); eq(r.deck.length, 1, k + ' solo la carta destacada'); eq(r.reveal.length, 4, k + ' destacada + 3 sobres'); eq(r.reveal.filter(x => x.pack === s.pack).length, 3); ok(r.firstDeck); ok(MR.FOES[k], k + ' también es rival'); }
});
test('Los rivales crecen 20 → 25 → 30 cartas y los jefes existen por acto', () => {
  for (const [k, f] of Object.entries(FOES)) { let c = 0; f.t.forEach((t, i) => { c += expand(t).length; eq(c, 20 + 5 * i, k + ' nivel ' + i); for (const id of expand(t)) ok(CARDS[id], id); }); }
  eq(BOSSES.length, ACTS.length); for (const b of BOSSES) { for (const id of expand(b.deck)) ok(CARDS[id], id); for (const r of b.relics) ok(RELICS[r], r); }
});
test('Ningún mazo predefinido supera 4 copias de una carta no básica', () => {
  const check = (name, ids) => { const m = {}; for (const id of ids) if (!CARDS[id].basic) { m[id] = (m[id] || 0) + 1; ok(m[id] <= 4, name + ': ' + id); } };
  for (const [k, s] of Object.entries(STARTERS)) if (s.deck) check(k, expand(s.deck));
  for (const [k, f] of Object.entries(FOES)) check(k, expand(f.t.flat()));
  for (const b of BOSSES) check(b.name, expand(b.deck));
});
test('Todas las cartas tienen datos coherentes', () => {
  for (const d of Object.values(CARDS)) {
    ok(d.name && d.g !== undefined, d.id + ' nombre/glifo');
    if (d.type === 'creature') ok(Number.isInteger(d.p) && Number.isInteger(d.t), d.id + ' fuerza/resistencia');
    if (d.type === 'sorcery' || d.type === 'instant') ok(Array.isArray(d.fx) && d.fx.length, d.id + ' sin efecto');
    for (const k of d.kw || []) ok(MR.KW[k], d.id + ' palabra clave ' + k);
    for (const o of [].concat(d.fx || [], d.etb || [], d.dies || [], d.upkeep || [])) if (o.id) ok(CARDS[o.id], d.id + ' crea ' + o.id);
  }
});

/* ── estructura del turno ── */
test('Mano inicial de 5, mulligan gratuito único y quien empieza no roba', () => {
  const g = lab({ noKeep: true });
  eq(g.P(0).hand.length, 5); eq(g.s.phase, 'mulligan');
  ok(g.mulligan(0)); ok(!g.mulligan(0), 'segundo mulligan'); eq(g.P(0).hand.length, 5);
  g.keep(); eq(g.s.phase, 'main1'); eq(g.s.turn, 1); eq(g.P(0).hand.length, 5, 'no roba en el turno 1');
});
test('Las fases avanzan solas: inicio → main1, y fin de turno → robo → main1 rival', () => {
  const g = lab();
  const fx = (pass(g), g.takeFx()).map(e => e.t + (e.p ? ':' + e.p : ''));
  eq(g.s.active, 1); eq(g.s.phase, 'main1'); eq(g.P(1).hand.length, 6, 'roba en su turno');
  ok(fx.includes('phase:end') && fx.includes('turn') && fx.includes('draw') && fx.includes('phase:main1'), 'eventos ' + fx);
});
test('Tras resolverse el combate se pasa solo a main2', () => {
  const g = lab(); const a = put(g, 0, 's_recluta');
  fight(g, [a.uid]); eq(g.s.phase, 'main2'); eq(g.P(1).life, 18); eq(g.s.attackers.length, 0);
});
test('Sin atacantes se salta el combate directo a main2', () => { const g = lab(); ok(g.declareAttackers(0, [])); eq(g.s.phase, 'main2'); });
test('Una tierra por turno; las tierras duales entran giradas', () => {
  const g = lab(); const a = give(g, 0, 'arboleda'), b = give(g, 0, 'volcan'), d = give(g, 0, 'd_FV');
  ok(g.play(0, a.uid)); ok(!g.playable(0, b.uid), 'segunda tierra'); ok(!g.play(0, b.uid));
  pass(g); pass(g); ok(g.play(0, d.uid)); ok(g.find(d.uid).tapped, 'dual girada');
});
test('El maná se paga solo sin desperdiciar la tierra flexible', () => {
  const g = lab(); put(g, 0, 'd_FV'); put(g, 0, 'arboleda'); put(g, 0, 'arboleda');
  const x = give(g, 0, 'v_oso'), y = give(g, 0, 'f_chispazo');       // 1V y F
  ok(g.play(0, x.uid), 'oso'); ok(!g.lands(0).find(l => l.id === 'd_FV').tapped, 'la dual queda libre'); ok(g.playable(0, y.uid), 'aún queda rojo'); ok(g.play(0, y.uid, ['P1'])); eq(g.P(1).life, 18);
});
test('Sin maná suficiente no cambia nada', () => {
  const g = lab(); put(g, 0, 'arboleda'); const x = give(g, 0, 'v_fauces'); const h = g.P(0).hand.length;
  ok(!g.play(0, x.uid)); eq(g.P(0).hand.length, h); ok(!g.lands(0)[0].tapped);
});
test('Mareo de invocación; Prisa lo ignora; Defensor no ataca', () => {
  const g = lab(); lands(g, 0, 'volcan', 4); const a = give(g, 0, 'f_diablillo'), b = give(g, 0, 'f_saqueadora');
  g.play(0, a.uid); g.play(0, b.uid);
  eq(g.attackersAvail(0).map(c => c.id), ['f_saqueadora']);
  const w = put(g, 0, 'm_tortuga'); ok(!g.canAttack(w), 'defensor');
});
test('Descartar hasta 7 al final del turno y limpiar daño', () => {
  const g = lab(); for (let k = 0; k < 4; k++) give(g, 0, 'arboleda');
  const c = put(g, 0, 'v_oso'); c.damage = 2;
  ok(g.endTurn(0)); eq(g.s.phase, 'discard'); ok(g.discard(0, g.P(0).hand[0].uid)); ok(g.discard(0, g.P(0).hand[0].uid));
  eq(g.s.active, 1); eq(g.P(0).hand.length, 7); eq(c.damage, 0);
});
test('Robar de una biblioteca vacía hace perder', () => {
  const g = lab(); g.P(1).lib = []; pass(g); eq(g.s.winner, 0); eq(g.s.phase, 'over');
});

/* ── combate ── */
test('Daño simultáneo; Arrolla pasa solo el exceso', () => {
  const g = lab(); const a = put(g, 0, 'v_fauces'), b = put(g, 1, 'v_oso');
  fight(g, [a.uid], { [a.uid]: [b.uid] });
  ok(!g.find(b.uid), 'oso muere'); eq(g.find(a.uid).damage, 2); eq(g.P(1).life, 17);
});
test('Vuela solo se bloquea con Vuela o Alcance; Escurridiza nunca', () => {
  const g = lab(); const f = put(g, 0, 's_halcon'), u = put(g, 0, 'm_triton'), oso = put(g, 1, 'v_oso'), ara = put(g, 1, 'v_arana');
  ok(!g.canBlock(oso, f)); ok(g.canBlock(ara, f)); ok(!g.canBlock(ara, u));
  g.declareAttackers(0, [f.uid]); ok(!g.declareBlockers(1, { [f.uid]: [oso.uid] }), 'bloqueo ilegal'); ok(g.declareBlockers(1, { [f.uid]: [ara.uid] }));
});
test('Un bloqueador no puede bloquear a dos atacantes; Amenaza exige dos', () => {
  const g = lab(); const a = put(g, 0, 'v_oso'), b = put(g, 0, 's_recluta'), x = put(g, 1, 'v_arana'), y = put(g, 1, 'v_oso');
  CARDS.s_recluta.kw.push('menace');
  try {
    g.declareAttackers(0, [a.uid, b.uid]);
    ok(!g.declareBlockers(1, { [a.uid]: [x.uid], [b.uid]: [x.uid] }), 'doble bloqueo');
    ok(!g.declareBlockers(1, { [b.uid]: [x.uid] }), 'amenaza con uno');
    ok(g.declareBlockers(1, { [b.uid]: [x.uid, y.uid] }), 'amenaza con dos');
  } finally { CARDS.s_recluta.kw.pop(); }
});
test('Primer golpe mata antes de recibir daño', () => {
  const g = lab(); const a = put(g, 0, 's_paladin'), b = put(g, 1, 'f_toro');       // 3/3 primer golpe vs 4/3
  fight(g, [a.uid], { [a.uid]: [b.uid] });
  ok(!g.find(b.uid), 'toro muere'); ok(g.find(a.uid), 'paladín vive'); eq(g.find(a.uid).damage, 0);
});
test('Toque mortal destruye con 1 daño; Vínculo vital cura; Vigilancia no gira', () => {
  const g = lab(); const a = put(g, 0, 'n_asesina'), l = put(g, 0, 'n_murcielago'), v = put(g, 0, 's_escudera'), b = put(g, 1, 'v_fauces');
  g.P(0).life = 10;
  fight(g, [a.uid, l.uid, v.uid], { [a.uid]: [b.uid] });
  ok(!g.find(b.uid), 'fauces muere por toque mortal'); eq(g.P(0).life, 11); eq(g.P(1).life, 17); ok(!g.find(v.uid).tapped, 'vigilancia'); ok(g.find(l.uid).tapped);
});
test('Varios bloqueadores: el daño se reparte letal en orden', () => {
  const g = lab(); const a = put(g, 0, 'v_fauces'), x = put(g, 1, 's_recluta'), y = put(g, 1, 'v_oso');
  fight(g, [a.uid], { [a.uid]: [x.uid, y.uid] });
  ok(!g.find(x.uid) && !g.find(y.uid), 'ambos mueren'); eq(g.P(1).life, 18, 'arrolla 2'); eq(g.find(a.uid).damage, 4);
});
test('Efímera: no bloquea y se sacrifica tras atacar', () => {
  const g = lab(); const a = put(g, 0, 'n_caminante'), d = put(g, 1, 'v_oso'); CARDS.n_caminante.kw.push('decay');
  try { ok(!g.canBlock(a, d)); fight(g, [a.uid]); ok(!g.find(a.uid), 'sacrificada'); eq(g.s.phase, 'main2'); } finally { CARDS.n_caminante.kw.pop(); }
});
test('Instantáneos: solo en la ventana tras bloquear o en tu fase principal', () => {
  const g = lab(); lands(g, 0, 'arboleda', 2); lands(g, 1, 'volcan', 2);
  const a = put(g, 0, 'v_oso'), b = put(g, 1, 'f_toro'), pump = give(g, 0, 'v_crecer'), bolt = give(g, 1, 'f_chispazo'), sor = give(g, 0, 'v_cultivar');
  ok(!g.playable(1, bolt.uid), 'rival fuera de ventana');
  g.declareAttackers(0, [a.uid]); ok(!g.playable(0, pump.uid), 'antes de bloquear');
  g.declareBlockers(1, { [a.uid]: [b.uid] });
  ok(g.playable(1, bolt.uid) && g.playable(0, pump.uid), 'ventana de trucos'); ok(!g.playable(0, sor.uid), 'conjuro en combate');
  ok(g.play(0, pump.uid, [a.uid])); while (g.s.phase === 'combat') g.combatDamage();
  ok(g.find(a.uid) && !g.find(b.uid), 'el truco decide el combate'); pass(g); eq(g.stats(g.find(a.uid)).p, 2, 'el bono termina con el turno');
});

/* ── hechizos y habilidades ── */
test('Pisotón salvaje cuesta 2 menos con un Dinosaurio y pone el contador antes de luchar', () => {
  const g = lab(); put(g, 0, 'arboleda'); const dino = put(g, 0, 's_raptor'), foe = put(g, 1, 'v_arana'), sp = give(g, 0, 'v_pisoton');
  ok(g.playable(0, sp.uid)); ok(g.play(0, sp.uid, [dino.uid, foe.uid]));
  ok(!g.find(foe.uid), 'araña 2/4 muere ante 4 de fuerza'); ok(!g.find(dino.uid), 'raptor 4/2 muere por 2 de daño');
  const g2 = lab(); put(g2, 0, 'arboleda'); const oso = put(g2, 0, 'v_oso'); put(g2, 1, 'v_arana'); ok(!g2.playable(0, give(g2, 0, 'v_pisoton').uid), 'sin dinosaurio cuesta 3'); ok(oso);
});
test('Objetivos ilegales no gastan carta ni maná', () => {
  const g = lab(); lands(g, 0, 'cienaga', 2); const own = put(g, 0, 'v_oso'), sp = give(g, 0, 'n_sentencia'); put(g, 1, 'v_oso');
  ok(!g.play(0, sp.uid, [own.uid])); ok(!g.play(0, sp.uid, [])); ok(g.P(0).hand.includes(sp)); ok(g.lands(0).every(l => !l.tapped));
});
test('Rastro de gigantes: elección pendiente con filtro y resto al fondo', () => {
  const g = lab({ d0: ['v_oso', 's_raptor', 'arboleda', 'v_oso', 'v_crecer'].concat(Array(15).fill('volcan')) });
  g.P(0).lib = ['v_oso', 's_raptor', 'arboleda', 'v_oso', 'v_crecer', 'volcan', 'volcan'].map(id => g.mk(id));
  put(g, 0, 'arboleda'); const sp = give(g, 0, 'v_rastro'); ok(g.play(0, sp.uid));
  const q = g.s.pending; eq(q.ok, [false, true, true, false, false]); ok(!g.canAct(0), 'bloqueado hasta elegir'); ok(!g.choose(0), 'carta no permitida');
  ok(g.choose(1)); ok(g.P(0).hand.some(c => c.id === 's_raptor')); eq(g.P(0).lib.length, 6); eq(g.P(0).lib.slice(0, 2).map(c => c.id), ['volcan', 'volcan']);
});
test('Devolver a la mano, recuperar del cementerio y reanimar', () => {
  const g = lab(); lands(g, 0, 'cienaga', 6); lands(g, 0, 'arrecife', 2);
  const foe = put(g, 1, 'v_fauces'); foe.counters = 2; const b = give(g, 0, 'm_resaca'); ok(g.play(0, b.uid, [foe.uid]));
  ok(!g.find(foe.uid)); ok(g.P(1).hand.some(c => c.uid === foe.uid), 'vuelve a la mano rival');
  const dead = g.mk('n_jinete'); g.P(0).grave.push(dead); const r = give(g, 0, 'n_canto'); ok(g.play(0, r.uid, [dead.uid])); ok(g.P(0).hand.includes(dead));
  const dead2 = g.mk('v_fauces'); g.P(0).grave.push(dead2); const z = give(g, 0, 'n_alzar'); ok(g.play(0, z.uid, [dead2.uid])); ok(g.find(dead2.uid), 'reanimada'); ok(g.find(dead2.uid).sick);
});
test('Prisión de escarcha: la criatura no se endereza en su próximo turno', () => {
  const g = lab(); lands(g, 0, 'arrecife', 2); const foe = put(g, 1, 'v_oso'), sp = give(g, 0, 'm_escarcha');
  ok(g.play(0, sp.uid, [foe.uid])); ok(foe.tapped); pass(g); ok(foe.tapped, 'sigue girada'); pass(g); pass(g); ok(!foe.tapped, 'se endereza después');
});
test('Jinete sin rostro ve morir a la vez a otros Zombis no ficha (y a sí mismo)', () => {
  const g = lab(); lands(g, 1, 'volcan', 4); const j = put(g, 0, 'n_jinete'), z = put(g, 0, 'n_caminante'), t = g.enter(0, g.mk('t_zombi'), { token: true }); g.flush();
  const sp = give(g, 1, 'f_lluvia'); pass(g); ok(g.play(1, sp.uid));
  ok(!g.find(j.uid) && !g.find(z.uid) && !g.find(t.uid)); eq(g.creatures(0).map(c => c.id), ['t_zombi', 't_zombi'], 'dos fichas: la ficha muerta no cuenta');
});
test('Estandartes: bonifican a los demás y desaparecen con su fuente', () => {
  const g = lab(); const cap = put(g, 0, 's_capitana'), r = g.enter(0, g.mk('t_conejo'), { token: true }); g.flush();
  eq(g.stats(r), { p: 2, t: 2 }); eq(g.stats(cap), { p: 2, t: 2 }, 'no se bonifica a sí misma'); g.die([cap]); eq(g.stats(r), { p: 1, t: 1 });
});
test('Disparos: al entrar, al morir, al lanzar y al dañar al rival', () => {
  const g = lab(); lands(g, 0, 'volcan', 3); lands(g, 0, 'arrecife', 3);
  const pm = put(g, 0, 'f_piromante'), cr = put(g, 0, 'm_cangrejo'), di = put(g, 0, 'x_diablo');
  const sp = give(g, 0, 'f_chispazo'); ok(g.play(0, sp.uid, ['P1'])); eq(g.P(1).life, 17, '2 del hechizo + 1 del piromante');
  const h = g.P(0).hand.length; fight(g, [cr.uid]); eq(g.P(0).hand.length, h + 1, 'cangrejo roba'); eq(g.P(1).life, 15);
  g.die([di]); g.flush(); eq(g.P(1).life, 13, 'diablo al morir'); ok(pm);
});

/* ── reliquias ── */
test('Las reliquias retiradas no existen y un duelo las ignora sin romperse', () => {
  for (const r of ['r_sol', 'r_saltar', 'r_costurero', 'r_escamas', 'r_vigor', 'r_mapa', 'r_bolsa', 'r_corazon']) ok(!RELICS[r], r + ' retirada');
  const g = lab({ r0: ['r_sol', 'r_vigor'] }); eq(g.P(0).relics, []); eq(g.P(0).life, 20);
});

/* ── guardado ── */
test('Guardar y restaurar conserva el estado, las decisiones pendientes y el azar', () => {
  const g = lab({ r0: ['relic25_009', 'relic25_015'] });
  g.P(0).lib = ['v_oso', 's_raptor', 'arboleda', 'v_oso', 'v_crecer', 'volcan', 'volcan'].map(id => g.mk(id));
  put(g, 0, 'arboleda'); const sp = give(g, 0, 'v_rastro'); ok(g.play(0, sp.uid)); ok(g.s.pending, 'decisión pendiente');
  const h = Duel.restore(JSON.parse(JSON.stringify(g.s)));
  ok(g.choose(1) && h.choose(1)); pass(g); pass(h); eq(h.s, g.s);
});

/* ── expedición ── */
test('El mazo crece +1 por duelo y +2 por jefe hasta 30; la carta ganada entra sola', () => {
  const run = Run.create('dino', 42); Run.useClassicDeck(run); eq(run.deckSize, 20); eq(Run.deckCount(run), 20); ok(Run.deckValid(run));
  const first = Run.available(run)[0]; ok(Run.enter(run, first)); eq(run.state, 'duel');
  Run.duelEnded(run, true, 9); eq(run.state, 'reward'); eq(run.deckSize, 21); eq(run.offer.cards.length, 3); ok(run.gold > 0);
  ok(Run.takeCard(run, run.offer.cards[0])); ok(!Run.takeCard(run, run.offer.cards[1]), 'solo una'); eq(Run.deckCount(run), 21); ok(Run.deckValid(run));
  Run.leave(run); eq(run.state, 'map'); eq(run.pos, first);
  run.deckSize = 29; run.node = run.map.nodes.find(n => n.type === 'boss').id; Run.duelEnded(run, true, 5); eq(run.deckSize, 30, 'tope'); ok(run.offer.relics.length, 'el jefe da reliquia');
  const act = run.map.act; Run.leave(run); eq(run.map.act, act + 1, 'siguiente acto'); eq(run.pos, null);
});
test('Editor: alternar cartas, máximo 4 copias, tamaño exacto y tierras básicas libres', () => {
  const run = Run.create('conejo', 5); Run.useClassicDeck(run); const k = run.deck[0];
  eq(Run.toggle(run, k), ''); eq(Run.deckCount(run), 19); ok(!Run.deckValid(run)); eq(Run.toggle(run, k), ''); eq(Run.deckCount(run), 20);
  const spare = run.col.find(e => !run.deck.includes(e.k)); ok(Run.toggle(run, spare.k) !== '', 'mazo lleno');
  const had = Run.owned(run, 's_liebre'); run.deckSize = 26; for (let i = 0; i < 3; i++) Run.gainCard(run, 's_liebre');               // ya había 3 en el mazo
  eq(Run.inDeck(run, 's_liebre'), 4, 'la cuarta entra, las demás no'); eq(Run.owned(run, 's_liebre'), had + 3);
  const extra = run.col.find(e => e.id === 's_liebre' && !run.deck.includes(e.k)); ok(/4 copias/.test(Run.toggle(run, extra.k)), 'quinta copia rechazada');
  eq(Run.setBasic(run, 'S', 1), ''); eq(run.basics.S, 6); const before = Run.deckCount(run); ok(Run.autoFill(run) === 26 - before); ok(Run.deckValid(run));
  ok(Run.setBasic(run, 'V', 1) !== '', 'no cabe otra'); eq(Run.setBasic(run, 'S', -1), ''); ok(!Run.deckValid(run));
});
test('Perder un duelo cuesta un aliento y permite reintentar; sin alientos termina', () => {
  const run = Run.create('zombi', 9); const id = Run.available(run)[0];
  Run.enter(run, id); Run.duelEnded(run, false, 6); eq(run.hearts, 2); eq(run.state, 'map'); ok(Run.available(run).includes(id), 'reintento');
  Run.enter(run, id); Run.duelEnded(run, false, 6); Run.enter(run, id); Run.duelEnded(run, false, 6); eq(run.state, 'lost');
});
test('Mapas: 3 actos, todos los nodos alcanzables y con salida hasta el jefe', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const run = Run.create('dino', seed * 977);
    for (let act = 0; act < ACTS.length; act++) {
      const m = Run.genMap(run, act), reach = new Set(m.nodes.filter(x => x.row === 0).map(x => x.id));
      for (const x of m.nodes) if (reach.has(x.id)) x.next.forEach(id => reach.add(id));
      eq(reach.size, m.nodes.length, `semilla ${seed} acto ${act}`); eq(m.nodes.filter(x => x.type === 'boss').length, 1);
      for (const x of m.nodes) { if (x.type !== 'boss') ok(x.next.length >= 1, 'sin salida'); if (x.foe) ok(FOES[x.foe]); }
    }
  }
});
test('Tienda, tesoro y campamento', () => {
  const run = Run.create('chispa', 3); Run.useClassicDeck(run); run.gold = 500; run.state = 'shop'; run.node = run.map.nodes[0].id; run.shop = Run.genShop(run);
  eq(run.shop.cards.length, 5); const c = run.col.length; ok(Run.buy(run, 'cards', 0)); eq(run.col.length, c + 1); ok(!Run.buy(run, 'cards', 0), 'ya vendida');
  ok(MR.isRemoval(CARDS[run.shop.cards[4].id]), 'la tienda garantiza una respuesta'); eq(run.shop.packs[0].id, STARTERS.chispa.pack, 'ofrece el sobre personal'); eq(run.shop.packs.length, 3);
  run.reveal = []; ok(Run.buy(run, 'packs', 1)); eq(run.col.length, c + 1 + PACKS[run.shop.packs[1].id].size, 'el sobre comprado ya está en la colección'); eq(run.reveal.length, 1);
  const r0 = run.relics.length; ok(Run.buy(run, 'relics', 0)); eq(run.relics.length, r0 + 1); run.gold = 0; ok(!Run.buy(run, 'cards', 1), 'sin oro');
  run.state = 'rest'; run.hearts = 1; Run.rest(run, 'heal'); eq(run.hearts, 2); eq(run.state, 'map');
  Run.gainRelic(run, 'relic25_016'); const cfg = Run.duelConfig(run, run.map.nodes[0]); ok(cfg.players[0].relics.includes('relic25_016'), 'las reliquias de combate entran al duelo'); eq(cfg.players[0].deck.length, run.deckSize);
});

/* ── puntos, monedas y refresco de tienda ── */
test('Recolector de puntos: cada acción suma, con tope por categoría, y solo al que la hace', () => {
  const g = lab(); lands(g, 0, 'pradera', 3); lands(g, 0, 'volcan', 1); g.takeFx();
  const c = give(g, 0, 's_raptor'), sp = give(g, 0, 'f_chispazo'), l = give(g, 0, 'pradera');
  g.play(0, l.uid); g.play(0, c.uid); g.play(0, sp.uid, ['P1']);
  eq(g.s.tally[0], { land: 1, summon: 1, spell: 1, dmg: 2 }); eq(g.s.tally[1], {});
  eq(MR.pointsOf(g.s.tally[0]).total, 1 + 2 + 2 + 2); ok(g.takeFx().some(e => e.t === 'pts' && e.pl === 0), 'emite el evento');
  eq(MR.pointsOf({ dmg: 99, heal: 99 }).total, MR.POINTS.dmg[1] + MR.POINTS.heal[1], 'topes');
  const foe = put(g, 1, 'v_oso'); g.die([foe]); eq(g.s.tally[0].kill, 1);
});
test('Monedas del duelo: puntos + victoria + bonos; en la derrota se conserva la mitad', () => {
  const run = Run.create('dino', 8), n = run.map.nodes[0], tally = { summon: 3, dmg: 20, kill: 2 }; Run.useClassicDeck(run);
  const win = Run.payout(run, n, true, 9, tally, 20); eq(win.total, 6 + 12 + 4 + 10 + 8 + 6); ok(win.lines.some(l => l[0] === 'Duelo rápido'));
  eq(Run.payout(run, n, false, 9, tally, 0).total, 11);
  run.relics.push('r_bolsa'); eq(Run.payout(run, n, true, 30, tally, 5).total, 32, 'una reliquia retirada no rompe ni multiplica');
  Run.enter(run, n.id); const g0 = run.gold; Run.duelEnded(run, true, 30, tally, 5); eq(run.gold - g0, 32); eq(run.offer.gold, 32); ok(run.offer.tally.length >= 4);
});
test('Refrescar la tienda: precio creciente, género nuevo y reliquias bloqueadas que se conservan', () => {
  const run = Run.create('zombi', 4); run.gold = 100; run.state = 'shop'; run.node = run.map.nodes[0].id; run.shop = Run.genShop(run);
  eq(Run.rerollPrice(run), 3); ok(Run.lockRelic(run, 0)); const keep = run.shop.relics[0].id, before = JSON.stringify(run.shop.cards);
  ok(Run.reroll(run)); eq(run.gold, 97); eq(Run.rerollPrice(run), 5); eq(run.shop.relics[0].id, keep, 'bloqueada'); ok(run.shop.relics[0].locked); eq(run.shop.relics.length, 2);
  ok(JSON.stringify(run.shop.cards) !== before, 'cambia el género'); eq(run.shop.cards.length, 5); eq(run.shop.packs.length, 3);
  ok(Run.reroll(run)); ok(Run.reroll(run)); eq(run.gold, 84); eq(Run.rerollPrice(run), 12); run.gold = 10; ok(!Run.reroll(run), 'sin monedas'); eq(run.gold, 10);
});

/* ── sobres y migración ── */
test('Sobres: tamaño exacto, sin repetidos, premium al final y criaturas baratas garantizadas', () => {
  const run = Run.create('dino', 77);
  for (const p of Object.values(PACKS)) {
    const L = MR.packLists(p);
    for (let i = 0; i < 60; i++) {
      const cards = Run.openPack(run, p.id);
      eq(cards.length, p.size, p.id); eq(new Set(cards).size, p.size, p.id + ' repetidos');
      ok(L.rare.includes(cards[p.size - 1]), p.id + ': la última es premium');
      for (const id of cards) ok(MR.collectible(CARDS[id]), p.id + ' entrega ' + id);
      const cheap = cards.filter(id => CARDS[id].type === 'creature' && parseCost(CARDS[id].cost).mv <= 3).length;
      ok(cheap >= Math.min(2, L.common.filter(id => CARDS[id].type === 'creature' && parseCost(CARDS[id].cost).mv <= 3).length), p.id + ' sin criaturas baratas');
    }
  }
  const o = Run.packOdds('pk_dino'); ok(o.rare3 > 0 && o.rare3 < 1); ok(o.common.length && o.rare.length);
});
test('La expedición empieza con los sobres iniciales adjudicados y en cola para mostrarse', () => {
  const run = Run.create('zombi', 11); eq(run.reveal.length, 4, 'carta destacada + 2 sobres propios + 1 sobre de expansión'); eq(run.reveal[0].pack, 'pk_zombi'); ok(run.reveal[0].star);
  eq(run.reveal.filter(r => r.pack === 'pk_zombi').length, 3); ok(PACKS[run.reveal[3].pack].alwaysInShop, 'el tercero es de expansión');
  for (const r of run.reveal) for (const id of r.cards) ok(Run.owned(run, id) >= 1, 'carta ya en la colección');
  eq(run.deck.length, 1, 'solo la carta destacada está en el mazo'); ok(!Run.deckValid(run), 'el jugador arma el mazo'); ok(run.firstDeck, 'se abre el creador de mazos'); ok(run.col.some(e => e.k > run.seen), 'marcadas como nuevas');
});
test('Élites y jefes dan un sobre de botín; se adjudica una sola vez', () => {
  const run = Run.create('conejo', 21); run.reveal = [];
  run.node = run.map.nodes.find(n => n.type === 'elite').id; run.state = 'duel'; Run.duelEnded(run, true, 8);
  ok(PACKS[run.offer.pack], 'sobre del rival'); const c = run.col.length; ok(Run.takePack(run)); ok(!Run.takePack(run)); eq(run.col.length, c + 5); eq(run.reveal.length, 2, 'sobre genérico + sobre de botín');
});
test('Migración: una partida guardada sobrevive a contenido retirado', () => {
  const run = Run.create('dino', 3); run.col.push({ k: 999, id: 'carta_borrada' }); run.deck.push(999); run.relics.push('r_borrada'); run.map.nodes[0].foe = 'rival_borrado';
  const m = Run.migrate(JSON.parse(JSON.stringify(run)));
  ok(m && !m.col.some(e => e.id === 'carta_borrada') && !m.deck.includes(999) && !m.relics.includes('r_borrada')); ok(m.map.nodes.every(n => !n.foe || FOES[n.foe]), 'mapa regenerado');
  eq(Run.migrate({ v: 2, starter: 'personaje_borrado' }), null);
  const g = new Duel({ seed: 1, players: [{ name: 'A', deck: Array(20).fill('arboleda') }, { name: 'B', deck: Array(20).fill('volcan') }] });
  ok(Run.duelOk(g.s)); g.s.players[0].hand[0].id = 'carta_borrada'; ok(!Run.duelOk(g.s));
});

/* ── rutas: 5 desafíos, tienda bonus, ruleta, sobre genérico y tienda siempre abierta ── */
test('Cada duelo ofrece 5 desafíos con rivales distintos y una tienda bonus anunciada', () => {
  const run = Run.create('dino', 31);
  for (const n of run.map.nodes) {
    if (n.type === 'duel') { eq(n.routes.length, 5, n.id); eq(new Set(n.routes.map(r => r.foe)).size, 5, 'rivales distintos'); for (const r of n.routes) { ok(FOES[r.foe]); ok(MR.FOCUS[r.focus], 'tienda bonus ' + r.focus); } }
    if (n.type === 'elite') ok(n.routes.length >= 2 && n.routes.length <= 3, 'élite ' + n.routes.length);
    if (n.type === 'boss') ok(MR.FOCUS[n.focus], 'el jefe también promete tienda');
  }
  const n = run.map.nodes.find(x => x.row === 0); ok(Run.pickRoute(run, n.id, 3)); eq(n.foe, n.routes[3].foe); eq(n.focus, n.routes[3].focus);
  eq(Run.foeInfo(run, n).id, n.routes[3].foe, 'el duelo usa el rival elegido');
  const far = run.map.nodes.find(x => x.row === 2 && x.routes); ok(!Run.pickRoute(run, far.id, 0), 'no se elige un nodo inalcanzable');
});
test('Las tiendas bonus solo ofrecen cartas de su enfoque', () => {
  const run = Run.create('zombi', 32);
  for (const f of MR.activeFocus()) {
    const sh = Run.genShop(run, f); eq(sh.focus, f);
    const bonus = sh.cards.filter(c => c.tag === 'bonus'); ok(bonus.length >= Math.min(3, MR.focusCards(f).length), f + ' trae ' + bonus.length);
    for (const c of bonus) ok(MR.focusMatch(MR.FOCUS[f].f, CARDS[c.id]), f + ' ofrece ' + c.id);
    eq(sh.cards.length, 6);
  }
});
test('Victoria: sobre genérico automático, ruleta con cartas del rival y después su tienda bonus', () => {
  const run = Run.create('conejo', 33); run.reveal = []; Run.useClassicDeck(run);
  const n = run.map.nodes.find(x => x.row === 0); Run.pickRoute(run, n.id, 1); ok(Run.enter(run, n.id));
  const foeDeck = Run.foeInfo(run, n).deck, before = run.col.length;
  Run.duelEnded(run, true, 9, {}, 20);
  const o = run.offer; ok(o.generic && !PACKS[o.generic].personal, 'sobre genérico'); eq(run.reveal[0].pack, o.generic, 'ya adjudicado');
  ok(o.spin && o.spin.cards.length === 9, 'ruleta'); for (const id of o.spin.cards) ok(foeDeck.includes(id), 'carta del rival ' + id);
  eq(run.col.length, before + PACKS[o.generic].size + 1, 'el sobre genérico + 1 de la ruleta'); ok(Run.owned(run, o.spin.cards[o.spin.win]) >= 1);
  eq(o.focus, n.routes[1].focus);
  Run.finishReward(run); eq(run.state, 'shop'); eq(run.shop.focus, n.routes[1].focus, 'se abre la tienda prometida'); eq(run.pos, n.id);
  Run.closeShop(run); eq(run.state, 'map'); ok(run.shop, 'la tienda de la etapa sigue disponible');
  ok(Run.openShop(run)); eq(run.state, 'shop'); eq(run.shop.focus, n.routes[1].focus, 'misma tienda al volver');
});
test('La tienda está siempre disponible desde el mapa y la primera de cada acto garantiza el sobre del personaje a precio normal', () => {
  const run = Run.create('chispa', 34); eq(run.state, 'map'); ok(Run.openShop(run)); eq(run.state, 'shop');
  const g = run.shop.packs[0]; eq(g.id, STARTERS.chispa.pack); ok(!g.gift); eq(g.price, PACKS[g.id].price, 'precio normal');
  run.gold = 0; ok(!Run.buy(run, 'packs', 0), 'sin monedas no se compra');
  Run.closeShop(run); run.shop = null; ok(Run.openShop(run)); ok(!run.shop.packs.some(p => PACKS[p.id].personal), 'solo garantizado en la primera del acto'); ok(run.shop.packs[0].price > 0);
  run.shop = null; run.giftAct = 0; run.state = 'map'; run.map = Run.genMap(run, 1); ok(Run.openShop(run)); eq(run.shop.packs[0].id, STARTERS.chispa.pack, 'el acto II vuelve a garantizarlo');
  run.gold = 10; ok(Run.reroll(run)); ok(!run.shop.packs.some(p => PACKS[p.id].personal), 'al refrescar, el sobre del personaje deja de estar garantizado');
  eq(Run.openShop(run), false, 'no se abre desde otra pantalla');
});

/* ── rarezas por casillas (sobre B1) ── */
test('B1: 8 cartas por apertura, 5 comunes + 2 poco comunes + 1 rara o mítica al final, sin repetidos', () => {
  const run = Run.create('dino', 41), p = PACKS.pk_coleccion; eq(p.name, 'B1'); eq(p.size, 8);
  const seen = {};
  for (let i = 0; i < 1500; i++) {
    const cards = Run.openPack(run, 'pk_coleccion'); eq(cards.length, 8); eq(new Set(cards).size, 8);
    const t = { common: 0, uncommon: 0, premium: 0 }; for (const id of cards) t[Run.tierOf(id)]++;
    eq(t, { common: 5, uncommon: 2, premium: 1 }, 'casillas'); eq(Run.tierOf(cards[7]), 'premium', 'la rara/mítica va la última');
    ok(cards.filter(id => CARDS[id].type === 'creature' && parseCost(CARDS[id].cost).mv <= 3).length >= 2, 'dos criaturas baratas');
    seen[cards[7]] = (seen[cards[7]] || 0) + 1;
  }
  eq(Object.keys(seen).length, MR.packLists(p).common.concat(MR.packLists(p).rare).filter(id => Run.tierOf(id) === 'premium').length, 'todas las raras pueden salir');
});
test('Míticas por peso relativo: con mythicWeight 0,5 cada mítica sale la mitad que cada rara', () => {
  MR.add.pack('pk_zz_myth', { name: 'Prueba', size: 4, slots: [['common', 2], ['uncommon', 1], ['premium', 1]], mythicWeight: 0.5,
    common: ['s_recluta', 'v_oso', 'f_diablillo', 'n_caminante', 'm_triton'], rare: ['m_cangrejo', 'v_alfa', 'n_senor', 'f_dragon', 'm_leviatan', 's_estandarte'] });
  const was = {}; for (const id of ['v_alfa', 'n_senor']) { was[id] = CARDS[id].mythic; CARDS[id].mythic = true; }
  try {
    eq(MR.validate(), [], 'el validador acepta casillas y míticas');
    const o = Run.packOdds('pk_zz_myth'); ok(Math.abs(o.mythic - (2 * 0.5) / (2 * 0.5 + 3)) < 1e-9, 'mítica 25 % con 2 míticas y 3 raras');
    const run = Run.create('zombi', 42), n = {}; for (let i = 0; i < 4000; i++) { const id = Run.openPack(run, 'pk_zz_myth')[3]; n[id] = (n[id] || 0) + 1; }
    const myth = (n.v_alfa + n.n_senor) / 2, rare = (n.f_dragon + n.m_leviatan + n.s_estandarte) / 3;
    ok(myth / rare > 0.4 && myth / rare < 0.6, 'proporción mítica/rara ' + (myth / rare).toFixed(2));
    CARDS.v_alfa.r = 2; ok(MR.validate().some(e => e.includes('una mítica debe tener r: 3')), 'una mítica debe ser rareza 3'); CARDS.v_alfa.r = 3;
  } finally { for (const id of Object.keys(was)) { if (was[id]) CARDS[id].mythic = was[id]; else delete CARDS[id].mythic; } delete PACKS.pk_zz_myth; }
  eq(MR.validate(), []);
});

/* ── simulaciones ── */
test('400 partidas completas IA contra IA: sin bloqueos y conservando las cartas', () => {
  const foeDeck = (k, tier) => expand(FOES[k].tiers.slice(0, tier + 1).flat());
  const keys = Object.keys(FOES), starters = Object.keys(STARTERS), wins = {}; let unfinished = 0;
  for (let i = 0; i < 400; i++) {
    const s = STARTERS[starters[i % starters.length]], fk = keys[i % keys.length], tier = i % 3, boss = i % 10 === 9 ? BOSSES[i % 3] : null;
    const d0 = expand(s.deck || s.tiers[0]), d1 = boss ? expand(boss.deck) : foeDeck(fk, tier);
    const g = new Duel({ seed: 1000 + i * 7919, first: i % 2, players: [{ name: 'A', deck: d0, relics: RELICS[s.relic] ? [s.relic] : [], life: 20, ai: true }, { name: 'B', deck: d1, relics: boss ? boss.relics : [], life: 20, ai: true }] });
    const w = AI.simulate(g, 70);
    if (w === null) unfinished++; else wins[w] = (wins[w] || 0) + 1;
    [d0, d1].forEach((deck, pl) => {
      const p = g.P(pl), extra = 0;
      const real = p.lib.length + p.hand.length + p.grave.length + (p.exile || []).length + p.field.filter(c => !c.token).length + (g.s.stack || []).filter(a => a.pl === pl && !(CARDS[a.card.id].col || {}).ephemeral).length;
      if (real !== deck.length + extra) throw new Error(`partida ${i}: jugador ${pl} tiene ${real} cartas de ${deck.length + extra}`);
    });
  }
  ok(unfinished <= 4, unfinished + ' partidas sin terminar en 70 turnos');
  console.log('     resultado', JSON.stringify(wins), 'sin terminar', unfinished);
});

/* ── demos Pantlaza y Grimgrin ── */
test('Pantlaza y Grimgrin: demos nuevas de 20 cartas, retrato y sobres propios', () => {
  const fs = require('fs'), path = require('path');
  for (const [id, sub, el] of [['pantlaza', 'Dinosaurio', 'FVS'], ['grimgrin', 'Zombi', 'MN']]) {
    const ch = STARTERS[id]; ok(ch, id + ' jugable'); eq(ch.el, el);
    const ids = expand(ch.deck); eq(ids.length, 20); eq(ids.filter(x => CARDS[x].type === 'land').length, 9);
    eq(ids.filter(x => CARDS[x].type !== 'land').length, 11);
    ok(ids.filter(x => CARDS[x].type === 'creature').every(x => MR.hasSubtype(CARDS[x], sub) || (id === 'pantlaza' && CARDS[x].name === "Ixalli's Lorekeeper")), id + ' tribu');
    ok(ch.img && fs.existsSync(path.join(__dirname, '../assets', ch.img)), id + ' retrato local');
    eq(ch.pack, 'pk_' + id); ok(PACKS[ch.pack].personal); ok(PACKS[ch.pack].name.includes(ch.name));
    const run = Run.create(id, 1701); eq(run.reveal.length, 4); ok(run.reveal.slice(1, 3).every(p => p.pack === ch.pack && p.cards.length === 5));
    ok(Run.useClassicDeck(run)); ok(Run.deckValid(run)); eq(Run.deckIds(run).length, 20);
    ok(Run.migrate(JSON.parse(JSON.stringify(run))), id + ' guardado');
  }
});
test('Ambos mazos demo completan duelos contra la IA sin bloquearse ni perder cartas', () => {
  for (const key of ['pantlaza', 'grimgrin']) {
    const s = STARTERS[key], foe = FOES.brasa;
    const g = new Duel({ seed: key === 'pantlaza' ? 8191 : 3203, first: 0, players: [
      { name: s.name, img: s.img, deck: expand(s.deck), relics: [s.relic], ai: true },
      { name: foe.name, deck: expand(foe.tiers[0]), ai: true }
    ] });
    ok(AI.simulate(g, 100) !== null, key + ' duelo completo');
    for (const p of g.s.players) eq(p.lib.length + p.hand.length + p.grave.length + (p.exile || []).length + p.field.filter(c => !c.token).length, 20, key + ' conserva cartas');
    ok(Run.duelOk(Duel.restore(g.s).s), key + ' restaura duelo');
  }
});

console.log(JSON.stringify({ tests: n, failed }));
process.exit(failed ? 1 : 0);
