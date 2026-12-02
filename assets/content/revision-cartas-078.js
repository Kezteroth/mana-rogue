/* Parches de contenido para el Lote v0.2.78 (10 últimas cartas de C9: Arahbo + 15 primeras de C11: Smaug).
 * Ajusta únicamente propiedades de las cartas auditadas conservando IDs y alias. */
(function (MR) {
  'use strict';
  const C = MR && MR.CARDS;
  if (!C) return;

  // 1 (C9). Kemba, Kha Enduring: legendaria, autoanexa Equipo al entrar Gato, +1/+1 a equipadas y {3}{W}{W}: Gato 2/2.
  if (C.mox41_c9_kemba_kha_enduring) {
    const d = C.mox41_c9_kemba_kha_enduring;
    d.legendary = true;
    d.cost = '1S';
    d.p = 2;
    d.t = 2;
    d.sub = 'Gato Clérigo';
    d.types = ['Gato', 'Clérigo'];
    d.mech = {
      kemba78: true,
      act: [{
        cost: '3SS',
        label: '{3}{S}{S}: ficha Gato 2/2',
        ops: [{ k: 'token', id: 'token_cat_22_white', n: 1 }]
      }]
    };
    d.tx = 'Siempre que Kemba u otro Gato que controlas entre, anexa hasta un Equipo objetivo que controlas a esa criatura. Las criaturas equipadas que controlas obtienen +1/+1. {3}{W}{W}: Crea una ficha de criatura Gato blanca 2/2.';
    d.text = d.tx;
  }

  // 2 (C9). Ojer Taq, Deepest Foundation // Temple of Civilization: legendaria; al morir vuelve girada transformada como tierra con habilidad de regreso.
  if (C.mox41_c9_ojer_taq_deepest_foundation) {
    const front = 'mox41_c9_ojer_taq_deepest_foundation';
    const d = C[front];
    const backId = front + '__b';
    const back = {
      id: backId,
      name: 'Temple of Civilization',
      type: 'land',
      cardTypes: ['land'],
      cost: '',
      manaValue: 6,
      el: 'S',
      sub: '',
      types: [],
      kw: [],
      r: 0,
      g: '✦',
      backOf: front,
      collectibleOverride: false,
      faceKind: 'official',
      printing: { set: 'LCI', number: '26' },
      faceImage: d.faceImage,
      img: d.img,
      art: d.art,
      tx: '{T}: Agrega {W}. {2}{W}, {T}: Transforma esta tierra. Activa esto solo si atacaste con tres o más criaturas este turno y solo como un conjuro.',
      text: '{T}: Agrega {W}. {2}{W}, {T}: Transforma esta tierra. Activa esto solo si atacaste con tres o más criaturas este turno y solo como un conjuro.',
      mech: {
        templeCivilization78: true,
        act: [{
          cost: '2S',
          tap: true,
          sorcery: true,
          l78ReqAttacked3: true,
          label: '{2}{S}, girar: Transformar en Ojer Taq',
          ops: [{ k: 'mech', a: 'l78TransformToFront' }]
        }]
      }
    };
    C[backId] = back;
    d.legendary = true;
    d.back = back;
    d.reverseFace = back;
    d.mech = Object.assign({}, d.mech || {}, {
      tokenMult35: 3,
      ojerTaq78: true
    });
    d.tx = 'Vigilancia. Si se fueran a crear una o más fichas de criatura bajo tu control, en vez de eso se crea el triple de esa cantidad de esas fichas. Cuando Ojer Taq muera, regrésala al campo de batalla girada y transformada bajo el control de su propietario.';
    d.text = d.tx;
  }

  // 3 (C9). Kutzil's Flanker: Destello y texto completo de los 3 modos (incluido exiliar cementerio del jugador objetivo).
  if (C.mox41_c9_kutzil_s_flanker) {
    const d = C.mox41_c9_kutzil_s_flanker;
    d.tx = 'Destello. Al entrar, elige uno: pon un contador +1/+1 sobre él por cada criatura que dejó el campo de batalla bajo tu control este turno; o ganas 2 vidas y adivina 2; o exilia el cementerio del jugador objetivo.';
    d.text = d.tx;
  }

  // 5 (C9). Caretaker's Talent: migrar bandera a caretaker78 para respetar blanked y exigir ficha objetivo legal en Nivel 2.
  if (C.mox41_c9_caretaker_s_talent) {
    const d = C.mox41_c9_caretaker_s_talent;
    if (d.mech) delete d.mech.caretaker35;
    d.mech = Object.assign({}, d.mech || {}, { caretaker78: true });
    d.tx = 'Nivel 1: Siempre que una o más fichas que controlas entren, roba una carta (una vez por turno). Nivel 2 ({W}): Cuando suba a nivel 2, crea una copia ficha de la ficha objetivo que controlas. Nivel 3 ({3}{W}): Las fichas de criatura que controlas obtienen +2/+2.';
    d.text = d.tx;
  }

  // 8 (C9). Basri, Tomorrow's Champion: activar conlleva Esfuerzo (exert) y Ciclo {2}{W} da hexproof e indestructible a tus Gatos.
  if (C.c35_basri_champion) {
    const d = C.c35_basri_champion;
    d.b1 = Object.assign({}, d.b1 || {}, { cycling: { g: 2, c: ['S'] } });
    d.mech = Object.assign({}, d.mech || {}, {
      basri78: true,
      act: [{
        cost: 'S',
        tap: true,
        exert78: true,
        label: '{S}, girar, esforzar: ficha Gato 1/1 con vínculo vital',
        ops: [{ k: 'token', id: 'ct_cat_life', n: 1 }]
      }]
    });
    d.tx = '{W}, {T}, esforzar a Basri: Crea una ficha de criatura Gato blanca 1/1 con vínculo vital. Ciclo {2}{W}. Cuando ciclas esta carta, los Gatos que controlas ganan antimaleficio e indestructible hasta el final del turno.';
    d.text = d.tx;
  }

  // 9 (C9). Mirrormind Crown: primera vez por turno (global al turno, opcional "puedes") delegada a engine-lote-078.
  if (C.mox41_mirrormind_crown) {
    const d = C.mox41_mirrormind_crown;
    if (d.mech) delete d.mech.mirrormindCrown;
    d.mech = Object.assign({}, d.mech || {}, { mirrormind78: true });
  }

  // 10 (C9). Sally Pride, Lioness Leader: disparo de ataque mediante op para respetar blanked.
  if (C.mox41_sally_pride_lioness_leader) {
    const d = C.mox41_sally_pride_lioness_leader;
    d.atk = [{ k: 'mech', a: 'l78SallyAtk' }];
  }

  // 11 (C11). Dragonlord's Servant: reductor de hechizos de Dragón (-{1}) que respeta blanked y Dragones no-criatura.
  if (C.mox41_c11_dragonlord_s_servant) {
    const d = C.mox41_c11_dragonlord_s_servant;
    if (d.mech) delete d.mech.tribeDiscount35;
    d.mech = Object.assign({}, d.mech || {}, { dragonDiscount78: 1 });
  }

  // 12 (C11). Dragonspeaker Shaman: reductor de hechizos de Dragón (-{2}) que respeta blanked y Dragones no-criatura.
  if (C.mox41_c11_dragonspeaker_shaman) {
    const d = C.mox41_c11_dragonspeaker_shaman;
    if (d.mech) delete d.mech.tribeDiscount35;
    d.mech = Object.assign({}, d.mech || {}, { dragonDiscount78: 2 });
  }

  // 13 (C11). Hazoret's Monument: respeta blanked y usa this.discard(..., true) real tanto en jugador como en IA.
  if (C.mox41_hazoret_s_monument) {
    const d = C.mox41_hazoret_s_monument;
    if (d.mech) {
      delete d.mech.redCreatureDiscount35;
      delete d.mech.hazoretMonument35;
    }
    d.mech = Object.assign({}, d.mech || {}, {
      hazoretDiscount78: 1,
      hazoretTrigger78: true
    });
  }

  // 18 (C11). Patron of the Arts: marcar para respetar blanked al morir.
  if (C.b2_rojo_02) {
    const d = C.b2_rojo_02;
    d.mech = Object.assign({}, d.mech || {}, { patron78: true });
  }

  // 19 (C11). Reckless Barbarian: permitir activarse estando girada y flotar maná restante.
  if (C.b2_rojo_01 && C.b2_rojo_01.b2 && C.b2_rojo_01.b2.mana) {
    C.b2_rojo_01.b2.mana.allowTapped78 = true;
  }

  // 20 (C11). Breaching Dragonstorm: tierras exiliadas quedan exiliadas y lanzar gratis es opcional ("puedes").
  if (C.mox41_breaching_dragonstorm) {
    const d = C.mox41_breaching_dragonstorm;
    if (d.mech) delete d.mech.breachingDragonstorm35;
    d.mech = Object.assign({}, d.mech || {}, { breaching78: true });
  }

  // 21 (C11). Stormshriek Feral // Flush Out: Flush Out es conjuro (Omen), no instantáneo.
  if (C.upd022_tdm_124) {
    const d = C.upd022_tdm_124;
    if (d.mech && d.mech.adventure) d.mech.adventure.sorcery = true;
    const advFace = C.upd022_tdm_124__adv;
    if (advFace) {
      advFace.type = 'sorcery';
      advFace.cardTypes = ['sorcery'];
      advFace.types = ['Augurio'];
    }
  }

  // 22 (C11). Molten Exhale: target creature (any, not solo rival) + flash condicional contemplando Dragón.
  if (C.mox41_molten_exhale) {
    const d = C.mox41_molten_exhale;
    d.tg = 'c';
    d.mech = Object.assign({}, d.mech || {}, { moltenExhale78: true });
  }

  // 24 (C11). Gadrak, the Crown-Scourge: restricción de ataque respeta blanked.
  if (C.upd022_tdc_214) {
    const d = C.upd022_tdc_214;
    if (d.mech) delete d.mech.fourArtifactsAttack;
    d.mech = Object.assign({}, d.mech || {}, { gadrak78: true });
  }

  // 25 (C11). Terror of the Peaks: coste adicional de 3 vidas para hechizos rivales que lo hagan objetivo + disparo a cualquier objetivo.
  if (C.mox41_c11_terror_of_the_peaks) {
    const d = C.mox41_c11_terror_of_the_peaks;
    if (d.mech) delete d.mech.terrorPeaks35;
    d.mech = Object.assign({}, d.mech || {}, { terrorPeaks78: true });
    d.tx = 'Vuela. Los hechizos que lancen tus oponentes que hagan objetivo a esta criatura cuestan 3 vidas adicionales para lanzarlos. Siempre que otra criatura entre bajo tu control, esta criatura hace daño igual a la fuerza de esa criatura a cualquier objetivo.';
    d.text = d.tx;
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
