/* Mana Rogue — contenido: reliquias (catálogo renovado Expediciones 2.0/2.1).
 * Se retiraron las reliquias que otorgaban cartas en el campo al inicio del combate
 * y las que daban +1/+1 por color específico; se incorporan 17 reliquias nuevas
 * (incluyendo Salieron gemelas, Ticket de ensueño, 2x1, Orbe del Oráculo y Rey de los juegos I/II/III).
 */
(function (MR) {
  'use strict';
  const relic = MR.add.relic, card = MR.add.card;
  const RARITY_TIER = { 'común': 1, 'poco común': 1, 'rara': 2, 'mítica': 3 };
  MR.RELIC_RARITY_TIER = RARITY_TIER;
  MR.RELIC_BASE_PRICE = 95;
  const PRICE_BY_RARITY = { 'común': 95, 'poco común': 95, 'rara': 135, 'mítica': 135 };
  const addR = (id, name, g, rarity, tx, o) => relic(id, name, g, tx, Object.assign({
    rarity, tier: RARITY_TIER[rarity] || 1, price: PRICE_BY_RARITY[rarity] || 95, weight: 1
  }, o || {}));
  const grantHand = n => ({
    start: [{ k: 'mech', a: 'relicGrant', card: 'relic25_card_' + String(n).padStart(3, '0'), zone: 'hand' }],
    grants: { card: 'relic25_card_' + String(n).padStart(3, '0'), zone: 'hand' }
  });

  /* ── cartas auxiliares no coleccionables (se conservan registradas para compatibilidad con presentacion-oficial.js y guardados previos) ── */
  const aux = (n, name, type, cost, o) => {
    const id = 'relic25_card_' + String(n).padStart(3, '0');
    return card(id, name, type, cost, Object.assign({
      r: 0, g: '◇', relicCard: true, displayName: name,
      imageKey: 'relic25/' + id, faceImage: 'art/cards/relic25/' + id + '.svg',
      img: 'art/cards/relic25/' + id + '.svg', faceKind: 'placeholder'
    }, o));
  };
  const COLORS = [['F', 'rojos'], ['V', 'verdes'], ['S', 'blancos'], ['N', 'negros'], ['M', 'azules']];
  COLORS.forEach(([e, word], k) => aux(k + 1, 'Reliquia ' + String(k + 1).padStart(3, '0'), 'artifact', '2', { el: '', tx: `Tus hechizos ${word} cuestan {1} genérico menos.`, mech: { reduce: [{ f: { color: e }, n: 1 }] } }));
  aux(6, 'Reliquia 006', 'enchantment', '1VVVV', { el: 'V', tx: 'Al comienzo de cada combate, duplica la fuerza y resistencia de todas tus criaturas hasta el final del turno.', mech: { on: [{ when: 'eachCombat', ops: [{ k: 'mech', a: 'doublePT' }] }] } });
  aux(7, 'Reliquia 007', 'sorcery', '2V', { el: 'V', tx: 'Busca hasta dos tierras básicas; pon una en el campo girada y la otra en tu mano; baraja.', fx: [{ k: 'mech', a: 'cultivate' }] });
  aux(8, 'Reliquia 008', 'creature', '3F', { el: 'F', p: 6, t: 5, legendary: true, cardTypes: ['enchantment', 'creature'], types: ['Dios'], sub: 'Dios', kw: ['indestructible'], tx: 'Indestructible.', mech: { static: { notCreatureUnless: { devotion: 'F', n: 5 } } } });
  aux(9, 'Reliquia 009', 'instant', 'F', { el: 'F', tg: 'any', tx: 'Hace 3 daños a cualquier objetivo.', fx: [{ k: 'dmg', n: 3, w: 't' }] });
  aux(10, 'Reliquia 010', 'creature', '2M', { el: 'M', p: 2, t: 2, types: ['Humano', 'Hechicero'], sub: 'Humano', tx: 'Si fueras a robar con tu biblioteca vacía, ganas el encuentro.', mech: { static: { winOnEmptyDraw: true } } });
  aux(11, 'Reliquia 011', 'artifact', '2M', { el: 'M', tx: '{2}, girar: pon un contador de carga y roba una carta por cada contador.', mech: { abilities: [{ label: '2, girar: carga y roba', cost: '2', tap: true, ops: [{ k: 'mech', a: 'chargeDraw' }] }] } });
  aux(12, 'Reliquia 012', 'enchantment', '1N', { el: 'N', types: ['Aura'], sub: 'Aura', tg: 'graveAny', tx: 'Encantar carta de criatura de un cementerio. Al entrar, devuélvela al campo bajo tu control y encántala; obtiene −1/−0. Cuando esta Aura deja el campo, se sacrifica la criatura.', mech: { aura: { p: -1, t: 0, animateDead: true } } });
  aux(13, 'Reliquia 013', 'creature', '3NN', { el: 'N', p: 5, t: 4, legendary: true, types: ['Humano', 'Caballero'], sub: 'Humano', tx: 'Vigila cementerios.', mech: { static: { graveWatch: true } } });
  aux(14, 'Reliquia 014', 'instant', 'S', { el: 'S', tg: 'c', tx: 'Exilia la criatura objetivo; su controlador gana vidas iguales a su fuerza.', fx: [{ k: 'mech', a: 'exileGainPower' }] });
  aux(15, 'Reliquia 015', 'enchantment', '3SS', { el: 'S', tx: 'Tus fichas de criatura entran como Ángeles 4/4.', mech: { static: { angelTokens: true } } });
  MR.add.token('relic25_angel', 'Ángel', 'S', 'Ángel', 4, 4, '😇', ['flying', 'vigilance']);
  Object.assign(MR.CARDS.relic25_angel, { tx: 'Vuela, vigilancia.', faceImage: 'art/cards/relic25/relic25_angel.svg', img: 'art/cards/relic25/relic25_angel.svg', faceKind: 'placeholder', imageKey: 'relic25/relic25_angel' });

  /* ── 14 reliquias REDISEÑADAS (bonificadores de oro/recursos en duelo al ganar, restricciones de mazo y tienda) ── */
  addR('relic25_007', 'Abono pa mi huerto', '🌱', 'poco común',
    'Aterrizaje: cada vez que una tierra entra bajo tu control en una partida, acumulas 10 monedas que obtienes al ganar el duelo.',
    { duelGold: { trigger: 'landfall', per: 10, cap: 200 } });
  addR('relic25_009', 'Chispas', '✨', 'común',
    'Cada vez que haces daño que no sea de combate a un jugador o criatura en una partida, acumulas 10 monedas que obtienes al ganar el duelo.',
    { duelGold: { trigger: 'noncombatDamage', per: 10, cap: 200 } });
  addR('relic25_012', 'Vuelven los muertos', '⚰️', 'poco común',
    'Cada vez que una carta sale de tu cementerio en una partida, acumulas 20 monedas que obtienes al ganar el duelo.',
    { duelGold: { trigger: 'leaveGrave', per: 20, cap: 200 } });
  addR('relic25_014', 'Mejor ni lo intentes', '🛡️', 'poco común',
    'Cada vez que contrarrestas un hechizo del rival en una partida, acumulas 20 monedas que obtienes al ganar el duelo.',
    { duelGold: { trigger: 'counterSpell', per: 20, cap: 200 } });
  addR('relic25_021', 'Fuerza incolora', '🩶', 'común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra son incoloras, obtienes 150 monedas y 1 Sobre Incoloro.',
    { run: { deckReward: { kind: 'colorless', gold: 150, pack: 'pk_incoloro' } } });
  addR('relic25_022', 'Pequeños gigantes', '🐜', 'poco común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra tienen coste de maná 3 o menos, obtienes 100 monedas.',
    { run: { deckReward: { kind: 'mvMax', max: 3, gold: 100 } } });
  addR('relic25_023', 'Peso pesado', '🐘', 'poco común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra tienen coste de maná 4 o más, obtienes 200 monedas.',
    { run: { deckReward: { kind: 'mvMin', min: 4, gold: 200 } } });
  addR('relic25_024', 'Personaje garantizado', '🎴', 'rara', 'Cada tienda ofrece un sobre de tu personaje a precio normal, incluso después de cada refresco.', { shop: { characterPack: true }, needs: 'characterPack' });

  for (const n of [1,2,3,4,5,6,8,10,11,13,15,16,17,18,19,20,25]) addR('relic25_' + String(n).padStart(3, '0'), 'Retirada', '◇', 'común', 'Retirada', { retired: true });

  /* ── reliquias conservadas + rediseñadas ── */
  addR('rel_michis', 'Los Michis', '🐱', 'poco común',
    'Cada tienda y cada reroll ofrecen una carta adicional del conjunto de gatos y sus apoyos.',
    { img: 'art/relics/rel_michis.webp', shop: { extraCats: true } });

  addR('rel_amiga_ghalta', 'Ella es mi amiga Ghalta', '🦖', 'poco común',
    'Los Dinosaurios que controlas obtienen +0/+2.',
    { img: 'art/relics/rel_amiga_ghalta.webp', anthem: { f: { sub: 'Dinosaurio' }, p: 0, t: 2 } });

  addR('rel_scalper', 'Scalper', '📦', 'rara',
    'Añade una plaza de sobre extra a la tienda actual y a todas las tiendas y rerolls posteriores de la expedición.',
    { img: 'art/relics/rel_scalper.webp', shop: { extraPackSlot: true } });

  addR('rel_rompe_limites', 'Rompe los límites', '♾️', 'rara',
    'El constructor de mazos permite usar todas las copias que tengas de cada carta durante esta expedición, incluidas las que superan el límite normal.',
    { img: 'art/relics/rel_rompe_limites.webp', run: { unlimitedCopies: true } });

  addR('rel_gemelas', 'Salieron gemelas', '🧙‍♀️', 'rara',
    'Cada carta obtenida al abrir un sobre o comprar una carta suelta tiene un 15 % de probabilidad de añadir una copia adicional a tu colección de expedición. La copia adicional no repite el sorteo.',
    { img: 'art/mtrogue/relic_gemelas.webp', run: { twinChance: 0.15 } });

  addR('rel_ticket_ensueno', 'Ticket de ensueño', '🎟️', 'rara',
    'Al adquirir esta reliquia, elige cualquier carta del juego y añádela a tu colección por esta expedición. La reliquia se consume.',
    { img: 'art/relics/rel_ticket_ensueno.webp', run: { dreamTicket: true } });

  addR('rel_2x1', '2x1', '🎁', 'rara',
    'Cada compra de una carta suelta añade gratis a tu colección de expedición una carta aleatoria del mismo color (si es multicolor, otorga una carta multicolor al azar).',
    { img: 'art/relics/rel_2x1.webp', shop: { buyOneGetSameColor: true } });

  addR('rel_oraculo', 'Orbe del Oráculo', '🔮', 'poco común',
    'Antes de elegir un camino, puedes inspeccionar gratis el mazo completo, el retrato y la estrategia de todos los rivales ofrecidos.',
    { img: 'art/relics/rel_oraculo.webp', run: { freeScout: true } });

  addR('rel_consistencia', 'Gana consistencia', '📐', 'rara',
    'Cada vez que juegas una carta que no sea tierra 2 veces en un duelo, al final del duelo ganas una copia extra de esa carta (máximo 1 copia extra por carta distinta por duelo).',
    { img: 'art/relics/rel_consistencia.webp', duelTrack: { consistency: true }, run: { consistencyCopy: true } });

  addR('rel_por_la_casa', 'La primera va por la casa', '🍺', 'poco común',
    'Obtienes un reroll gratis por tienda.',
    { img: 'art/relics/rel_por_la_casa.webp', shop: { freeReroll: true } });

  addR('rel_boostermania', 'Boostermania', '🃏', 'rara',
    'Cada vez que ganas un duelo obtienes un sobre de personaje aleatorio.',
    { img: 'art/relics/rel_boostermania.webp', run: { winRandomCharPack: true } });

  addR('rel_apuesta_fuego', 'Apuesta con fuego', '🔥', 'rara',
    'Si ganas un duelo teniendo 3 o menos de vida ganas un bono de 200 monedas.',
    { img: 'art/relics/rel_apuesta_fuego.webp', run: { lowLifeWinGold: { maxLife: 3, gold: 200 } } });

  addR('rel_corazon_herrero', 'Corazón de herrero', '⚒️', 'poco común',
    'Cada vez que juegas un Equipo en partida, acumulas 20 monedas que obtienes si ganas el duelo.',
    { img: 'art/relics/rel_corazon_herrero.webp', duelGold: { trigger: 'playEquipment', per: 20, cap: 200 } });

  addR('rel_pura_cremita', 'Pura cremita', '💎', 'rara',
    'El primer reroll que haces en cada tienda te ofrece solo cartas raras y míticas.',
    { img: 'art/relics/rel_pura_cremita.webp', shop: { firstRerollPremiumOnly: true } });

  /* ── 15 reliquias NUEVAS (Ciclo de pureza de color, bonificadores en partida y economía) ── */
  addR('rel_pureza_blanca', 'Pureza Blanca', '🤍', 'común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra son únicamente blancas, obtienes 75 monedas y 1 sobre monocolor blanco.',
    { img: 'art/relics/rel_pureza_blanca.png', run: { deckReward: { kind: 'mono', color: 'S', gold: 75, pack: 'pk_mono_S' } } });

  addR('rel_mente_azul', 'Mente Azul', '💧', 'común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra son únicamente azules, obtienes 75 monedas y 1 sobre monocolor azul.',
    { img: 'art/relics/rel_mente_azul.png', run: { deckReward: { kind: 'mono', color: 'M', gold: 75, pack: 'pk_mono_M' } } });

  addR('rel_pacto_negro', 'Pacto Negro', '💀', 'común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra son únicamente negras, obtienes 75 monedas y 1 sobre monocolor negro.',
    { img: 'art/relics/rel_pacto_negro.png', run: { deckReward: { kind: 'mono', color: 'N', gold: 75, pack: 'pk_mono_N' } } });

  addR('rel_furia_roja', 'Furia Roja', '🔥', 'común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra son únicamente rojas, obtienes 75 monedas y 1 sobre monocolor rojo.',
    { img: 'art/relics/rel_furia_roja.png', run: { deckReward: { kind: 'mono', color: 'F', gold: 75, pack: 'pk_mono_F' } } });

  addR('rel_raiz_verde', 'Raíz Verde', '🌿', 'común',
    'Si ganas un duelo con un mazo donde todas las cartas que no sean tierra son únicamente verdes, obtienes 75 monedas y 1 sobre monocolor verde.',
    { img: 'art/relics/rel_raiz_verde.png', run: { deckReward: { kind: 'mono', color: 'V', gold: 75, pack: 'pk_mono_V' } } });

  addR('rel_convergencia', 'Convergencia', '🌈', 'rara',
    'Si ganas un duelo habiendo jugado cartas de los 5 colores durante la partida, obtienes 200 monedas y 1 Sobre Multicolor.',
    { img: 'art/relics/rel_convergencia.webp', duelTrack: { fiveColors: true }, run: { fiveColorPlayReward: { gold: 200, pack: 'pk_multicolor' } } });

  addR('rel_bendicion_luz', 'Bendición de la luz', '🕊️', 'poco común',
    'Cada vez que ganas vida en una partida, acumulas 10 monedas que obtienes al ganar el duelo.',
    { img: 'art/relics/rel_bendicion_luz.png', duelGold: { trigger: 'lifeGain', per: 10, cap: 200 } });

  addR('rel_diezmo_sagrado', 'Diezmo sagrado', '⚖️', 'poco común',
    'Cada vez que creas una ficha en una partida, acumulas 10 monedas que obtienes al ganar el duelo.',
    { img: 'art/relics/rel_diezmo_sagrado.png', duelGold: { trigger: 'createToken', per: 10, cap: 200 } });

  addR('rel_beca_academica', 'Beca académica', '📚', 'poco común',
    'Cada vez que robas una carta adicional fuera de tu paso de robar, acumulas 10 monedas que obtienes al ganar el duelo.',
    { img: 'art/relics/rel_beca_academica.png', duelGold: { trigger: 'extraDraw', per: 10, cap: 200 } });

  addR('rel_impuesto_funebre', 'Impuesto fúnebre', '🕯️', 'poco común',
    'Cada vez que sacrificas un permanente en una partida, acumulas 15 monedas que obtienes al ganar el duelo.',
    { img: 'art/relics/rel_impuesto_funebre.png', duelGold: { trigger: 'sacrifice', per: 15, cap: 200 } });

  addR('rel_garras_goreclaw', 'Garras de Goreclaw', '🐾', 'poco común',
    'Cada vez que entra al campo una criatura con fuerza 4 o más bajo tu control, acumulas 20 monedas que obtienes al ganar el duelo.',
    { img: 'art/relics/rel_garras_goreclaw.webp', duelGold: { trigger: 'bigCreatureEtb', per: 20, cap: 200 } });

  addR('rel_victoria_relampago', 'Victoria relámpago', '⚡', 'rara',
    'Si ganas un duelo en tu 5.º turno o antes (cuentan solo tus turnos), obtienes un bono de 200 monedas.',
    { img: 'art/relics/rel_victoria_relampago.png', run: { fastWinGold: { maxTurn: 5, gold: 200 } } });

  addR('rel_intocable', 'Intocable', '🛡️', 'poco común',
    'Si ganas un duelo conservando tu vida inicial completa o más, obtienes un bono de 150 monedas.',
    { img: 'art/relics/rel_intocable.webp', run: { untouchedWinGold: { gold: 150 } } });

  addR('rel_interes_compuesto', 'Interés compuesto', '💰', 'rara',
    'Al entrar a una tienda, ganas un 15 % de tu oro actual (tope máximo de 100 monedas por tienda).',
    { img: 'art/relics/rel_interes_compuesto.webp', shop: { compoundInterestRate: 0.15, compoundInterestCap: 100 } });

  addR('rel_chatarra_valiosa', 'Chatarra valiosa', '⚙️', 'común',
    'Cada vez que vendes, rechazas o pulverizas una carta sobrante, recibes 15 monedas adicionales por carta.',
    { img: 'art/relics/rel_chatarra_valiosa.png', run: { scrapBonus: 15 } });

  /* Las más raras de todas: Rey de los juegos I, II y III */
  addR('rel_rey_juegos_1', 'Rey de los juegos I', '👑', 'mítica',
    'Al adquirirla, elige una carta de coste 2 o menos de tu colección: queda impresa en la reliquia (sale de tu colección) y entra en el campo al iniciar tu Main Phase 1 de cada duelo.',
    { img: 'art/relics/rel_rey_juegos_1.webp', tier: 1, weight: 0.22, run: { kingLevel: 1, kingMaxMv: 2 } });

  addR('rel_rey_juegos_2', 'Rey de los juegos II', '👑', 'mítica',
    'Al adquirirla, elige una carta de coste 4 o menos de tu colección: queda impresa en la reliquia (sale de tu colección) y entra en el campo al iniciar tu Main Phase 1 de cada duelo.',
    { img: 'art/relics/rel_rey_juegos_2.webp', tier: 2, weight: 0.16, run: { kingLevel: 2, kingMaxMv: 4 } });

  addR('rel_rey_juegos_3', 'Rey de los juegos III', '🏆', 'mítica',
    'La más rara de todas. Elige cualquier carta de tu colección: queda impresa en la reliquia (sale de tu colección) y entra en juego al inicio de todas tus Main Phase 1 de esta expedición.',
    { img: 'art/relics/rel_rey_juegos_3.webp', tier: 2, weight: 0.10, run: { kingLevel: 3, kingMaxMv: 99, everyMain1: true } });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
