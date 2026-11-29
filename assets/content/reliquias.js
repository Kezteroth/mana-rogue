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

  /* ── 8 reliquias conservadas (sin cartas al campo ni +1/+1 por color) ── */
  addR('relic25_007', 'Abono pa mi huerto', '🌱', 'poco común', 'Cada combate empiezas con Reliquia 007 en la mano: un conjuro {2}{G} que busca dos tierras básicas (una al campo girada y otra a la mano).', grantHand(7));
  addR('relic25_009', 'Chispas', '✨', 'común', 'Cada combate empiezas con Reliquia 009 en la mano: un instantáneo {R} que hace 3 daños a cualquier objetivo.', grantHand(9));
  addR('relic25_012', 'Vuelven los muertos', '⚰️', 'poco común', 'Cada combate empiezas con Reliquia 012 en la mano: un Aura {1}{B} que devuelve una criatura de cualquier cementerio bajo tu control.', grantHand(12));
  addR('relic25_014', 'Mejor ni lo intentes', '🛡️', 'poco común', 'Cada combate empiezas con Reliquia 014 en la mano: un instantáneo {W} que exilia una criatura; su controlador gana vidas iguales a su fuerza.', grantHand(14));
  addR('relic25_021', 'Fuerza incolora', '🩶', 'común', 'Tus criaturas incoloras obtienen +1/+1.', { anthem: { f: { colorless: true }, p: 1, t: 1 } });
  addR('relic25_022', 'Pequeños gigantes', '🐜', 'poco común', 'Tus criaturas de valor de maná 3 o menos obtienen +2/+2.', { anthem: { f: { mvMax: 3 }, p: 2, t: 2 } });
  addR('relic25_023', 'Peso pesado', '🐘', 'poco común', 'Tus criaturas de valor de maná 4 o más obtienen +3/+3.', { anthem: { f: { mvMin: 4 }, p: 3, t: 3 } });
  addR('relic25_024', 'Personaje garantizado', '🎴', 'rara', 'Cada tienda ofrece un sobre de tu personaje a precio normal, incluso después de cada refresco.', { shop: { characterPack: true }, needs: 'characterPack' });

  for (const n of [1,2,3,4,5,6,8,10,11,13,15,16,17,18,19,20,25]) addR('relic25_' + String(n).padStart(3, '0'), 'Retirada', '◇', 'común', 'Retirada', { retired: true });

  /* ── 17 reliquias NUEVAS ── */
  addR('rel_michis', 'Los Michis', '🐱', 'poco común',
    'Cada tienda y cada reroll ofrecen una carta adicional del conjunto de gatos y sus apoyos.',
    { shop: { extraCats: true } });

  addR('rel_amiga_ghalta', 'Ella es mi amiga Ghalta', '🦖', 'poco común',
    'Los Dinosaurios que controlas obtienen +0/+2.',
    { anthem: { f: { sub: 'Dinosaurio' }, p: 0, t: 2 } });

  addR('rel_scalper', 'Scalper', '📦', 'rara',
    'Añade una plaza de sobre a la tienda actual y a todas las tiendas y rerolls posteriores de la expedición.',
    { shop: { extraPackSlot: true } });

  addR('rel_rompe_limites', 'Rompe los límites', '♾️', 'rara',
    'El constructor de mazos permite usar todas las copias que tengas de cada carta durante esta expedición, incluidas las que superan el límite normal.',
    { run: { unlimitedCopies: true } });

  addR('rel_gemelas', 'Salieron gemelas', '🧙‍♀️', 'rara',
    'Cada carta obtenida al abrir un sobre o comprar una carta suelta tiene un 15 % de probabilidad de añadir una copia adicional a tu colección de expedición. La copia adicional no repite el sorteo.',
    { img: 'art/mtrogue/relic_gemelas.webp', run: { twinChance: 0.15 } });

  addR('rel_ticket_ensueno', 'Ticket de ensueño', '🎟️', 'rara',
    'Al adquirir esta reliquia, elige cualquier carta del juego y añádela a tu colección por esta expedición. La reliquia se consume.',
    { run: { dreamTicket: true } });

  addR('rel_2x1', '2x1', '🎁', 'rara',
    'Cada compra de una carta suelta añade gratis a tu colección de expedición una carta aleatoria del mismo tipo o subtipo (instantáneo da otro instantáneo, zombi da otro zombi).',
    { shop: { buyOneGetSameType: true } });

  addR('rel_oraculo', 'Orbe del Oráculo', '🔮', 'poco común',
    'Antes de elegir un camino, puedes inspeccionar gratis el mazo completo, el retrato y la estrategia de todos los rivales ofrecidos.',
    { run: { freeScout: true } });

  addR('rel_consistencia', 'Gana consistencia', '📐', 'rara',
    'Reduce en 10 el tamaño del mazo exigido para cada duelo, con un mínimo de 20 cartas. El crecimiento de mazo tras cada victoria se sigue aplicando.',
    { run: { deckSizeDelta: -10 } });

  addR('rel_por_la_casa', 'La primera va por la casa', '🍺', 'poco común',
    'Obtienes un reroll gratis por tienda.',
    { shop: { freeReroll: true } });

  addR('rel_boostermania', 'Boostermania', '🃏', 'rara',
    'Los sobres de personaje pueden aparecer como sobres adicionales en las plazas aleatorias de la tienda y en cada reroll, con baja frecuencia.',
    { shop: { boostermania: true } });

  addR('rel_apuesta_fuego', 'Apuesta con fuego', '🔥', 'rara',
    'Empiezas cada duelo con 10 vidas como máximo. Duplica las monedas base que concede cada victoria de la expedición.',
    { run: { maxLife10: true, doubleBaseGold: true } });

  addR('rel_corazon_herrero', 'Corazón de herrero', '⚒️', 'poco común',
    'Cada tienda y reroll ofrece una carta de Equipos.',
    { shop: { extraEquipment: true } });

  addR('rel_pura_cremita', 'Pura cremita', '💎', 'rara',
    'Cada tienda y reroll ofrece al menos una carta rara o mítica.',
    { shop: { guaranteedRare: true } });

  /* Las más raras de todas: Rey de los juegos I, II y III */
  addR('rel_rey_juegos_1', 'Rey de los juegos I', '👑', 'mítica',
    'Al adquirirla, elige una carta de coste 2 o menos de tu colección: queda impresa en la reliquia (sale de tu colección) y entra en el campo al iniciar tu Main Phase 1 de cada duelo.',
    { tier: 1, weight: 0.22, run: { kingLevel: 1, kingMaxMv: 2 } });

  addR('rel_rey_juegos_2', 'Rey de los juegos II', '👑', 'mítica',
    'Al adquirirla, elige una carta de coste 4 o menos de tu colección: queda impresa en la reliquia (sale de tu colección) y entra en el campo al iniciar tu Main Phase 1 de cada duelo.',
    { tier: 2, weight: 0.16, run: { kingLevel: 2, kingMaxMv: 4 } });

  addR('rel_rey_juegos_3', 'Rey de los juegos III', '🏆', 'mítica',
    'La más rara de todas. Elige cualquier carta de tu colección: queda impresa en la reliquia (sale de tu colección) y entra en juego al inicio de todas tus Main Phase 1 de esta expedición.',
    { tier: 2, weight: 0.10, run: { kingLevel: 3, kingMaxMv: 99, everyMain1: true } });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
