/* Parches de contenido para el Lote v0.2.76 (25 cartas de C8: Ghalta).
 * No redefine cartas históricas: ajusta propiedades de cartas concretas auditadas. */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  // 1. Staggering Size (mox41_c8_staggering_size): Oracle permite elegir cualquier criatura objetivo ("Target creature").
  if (C.mox41_c8_staggering_size) {
    C.mox41_c8_staggering_size.tg = 'c';
  }

  // 5. Glorious Decay (mox41_glorious_decay): modo 3 requiere carta objetivo de un cementerio y exilia ese objetivo exacto.
  if (C.mox41_glorious_decay && C.mox41_glorious_decay.col && Array.isArray(C.mox41_glorious_decay.col.modes)) {
    const m2 = C.mox41_glorious_decay.col.modes[2];
    if (m2) {
      m2.target = 'grave_card_any';
      m2.ops = [{ k: 'mech', a: 'l76GloriousExileDraw' }];
    }
    C.mox41_glorious_decay.tx = 'Elige uno: • Destruye el artefacto objetivo. • Hace 4 daños a la criatura objetivo con volar. • Exilia la carta objetivo de un cementerio. Roba una carta.';
    C.mox41_glorious_decay.text = C.mox41_glorious_decay.tx;
  }

  // 8. Return of the Wildspeaker (mox41_c8_return_of_the_wildspeaker): carta modal oficial (robar o +3/+3 a no Humanos).
  if (C.mox41_c8_return_of_the_wildspeaker) {
    const d = C.mox41_c8_return_of_the_wildspeaker;
    d.tx = 'Elige uno: • Roba cartas igual a la mayor fuerza entre las criaturas no Humano que controlas. • Las criaturas no Humano que controlas obtienen +3/+3 hasta el final del turno.';
    d.text = d.tx;
    d.fx = [{ k: 'mech', a: 'l76WildspeakerDraw' }];
    d.col = Object.assign({}, d.col || {}, {
      modes: [
        { label: 'Robar cartas igual a la mayor fuerza entre tus criaturas no Humano', ops: [{ k: 'mech', a: 'l76WildspeakerDraw' }], score: 14 },
        { label: 'Tus criaturas no Humano obtienen +3/+3 hasta el final del turno', ops: [{ k: 'mech', a: 'l76WildspeakerPump' }], score: 12 }
      ]
    });
  }

  // 9. The Great Henge (mox41_c8_the_great_henge): legendaria, reducción por mayor fuerza, {T}: {V}{V} + 2 vidas, ETB solo criatura no ficha.
  if (C.mox41_c8_the_great_henge) {
    const d = C.mox41_c8_the_great_henge;
    d.legendary = true;
    d.mech = { greatHenge76: true };
    d.tx = 'Este hechizo cuesta {X} menos lanzarlo, donde X es la mayor fuerza entre las criaturas que controlas. {T}: Agrega {V}{V}. Ganas 2 vidas. Siempre que entre una criatura que no sea ficha bajo tu control, pon un contador +1/+1 sobre ella y roba una carta.';
    d.text = d.tx;
  }

  // 13. Mosswort Bridge (mox41_mosswort_bridge): entra girada, Escondite 4 al entrar, {T}: {V}, {V}, {T}: jugar exiliada gratis si fuerza total 10+.
  if (C.mox41_mosswort_bridge) {
    const d = C.mox41_mosswort_bridge;
    d.tapped = true;
    d.mech = Object.assign({}, d.mech || {}, {
      mana: 'V',
      entersTapped: true,
      deviceMana: { colors: 'V', n: 1 },
      mosswort76: true
    });
  }

  // 16. Carnage Tyrant (mox41_c8_carnage_tyrant): no puede ser contrarrestado + arrollar + antimaleficio.
  if (C.mox41_c8_carnage_tyrant) {
    const d = C.mox41_c8_carnage_tyrant;
    d.mech = Object.assign({}, d.mech || {}, {
      static: Object.assign({}, (d.mech && d.mech.static) || {}, { uncounterable: true })
    });
    d.tx = 'Este hechizo no puede ser contrarrestado. Arrolla, antimaleficio.';
    d.text = d.tx;
  }

  // 18. Surrak and Goreclaw (mox41_c8_surrak_and_goreclaw): legendaria, arrollar al equipo, +1/+1 y prisa solo a otras criaturas no ficha.
  if (C.mox41_c8_surrak_and_goreclaw) {
    const d = C.mox41_c8_surrak_and_goreclaw;
    d.legendary = true;
    d.mech = { surrak76: true };
    d.tx = 'Arrolla. Las otras criaturas que controlas tienen la habilidad de arrollar. Siempre que otra criatura que no sea ficha entre bajo tu control, pon un contador +1/+1 sobre ella y gana prisa hasta el final del turno.';
    d.text = d.tx;
  }

  // 19. Delighted Halfling (mox41_c8_delighted_halfling): {T}: {C} o 1 maná de cualquier color solo para hechizos legendarios (incontrarrestable).
  if (C.mox41_c8_delighted_halfling) {
    const d = C.mox41_c8_delighted_halfling;
    d.mech = { delightedHalfling76: true };
    d.tx = '{T}: Agrega {C}. {T}: Agrega un maná de cualquier color. Gasta este maná solo para lanzar un hechizo legendario, y ese hechizo no puede ser contrarrestado.';
    d.text = d.tx;
  }

  // 20. Ghalta, Stampede Tyrant (mox41_c8_ghalta_stampede_tyrant): legendaria + ETB elegir cualquier cantidad de criaturas de la mano.
  if (C.mox41_c8_ghalta_stampede_tyrant) {
    C.mox41_c8_ghalta_stampede_tyrant.legendary = true;
  }

  // 21. Pugnacious Hammerskull (mox41_c8_pugnacious_hammerskull): stun counter al atacar si no controlas otro Dinosaurio.
  if (C.mox41_c8_pugnacious_hammerskull) {
    const d = C.mox41_c8_pugnacious_hammerskull;
    d.mech = Object.assign({}, d.mech || {}, { hammerskull76: true });
    d.tx = 'Siempre que esta criatura ataque mientras no controles otro Dinosaurio, pon un contador de aturdimiento sobre ella.';
    d.text = d.tx;
  }

  // 23. Vaultborn Tyrant (mox41_c8_vaultborn_tyrant): ETB fuerza 4+ (propia/aliada, respetando blanked) + morir no ficha -> ficha copia artefacto.
  if (C.mox41_c8_vaultborn_tyrant) {
    const d = C.mox41_c8_vaultborn_tyrant;
    delete d.etb;
    d.mech = { vaultborn76: true };
    d.tx = 'Arrolla. Siempre que esta criatura u otra criatura con fuerza 4 o mayor entre bajo tu control, ganas 3 vidas y robas una carta. Cuando esta criatura muera, si no es una ficha, crea una ficha copia de ella, excepto que es un artefacto además de sus otros tipos.';
    d.text = d.tx;
  }

  // 24. Agonasaur Rex (mox41_c8_agonasaur_rex): Arrolla + Ciclo {2}{V} (+2/+2 contadores, arrolla e indestructible hasta fin de turno).
  if (C.mox41_c8_agonasaur_rex) {
    const d = C.mox41_c8_agonasaur_rex;
    d.b1 = Object.assign({}, d.b1 || {}, { cycling: { g: 2, c: ['V'] } });
    d.mech = Object.assign({}, d.mech || {}, { agonasaurCycle76: true });
    d.tx = 'Arrolla. Ciclo {2}{V}. Cuando cicles esta carta, pon dos contadores +1/+1 sobre hasta una criatura o Vehículo objetivo. Gana arrollar e indestructible hasta el final del turno.';
    d.text = d.tx;
  }

  // 25. Regal Imperiosaur (mox41_c8_regal_imperiosaur): lord Dinosaurios vía st.anthem (respeta blanked).
  if (C.mox41_c8_regal_imperiosaur) {
    const d = C.mox41_c8_regal_imperiosaur;
    if (d.mech) delete d.mech.lord;
    d.st = Object.assign({}, d.st || {}, { anthem: { f: { sub: 'Dinosaurio', other: true }, p: 1, t: 1 } });
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
