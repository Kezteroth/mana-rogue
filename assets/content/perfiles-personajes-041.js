/* v0.2.41: Sistema extensible de perfiles/variantes de personaje (skins con soporte para pasivas, reliquias y carta inicial garantizada).
 * Para añadir perfiles a cualquier otro personaje en el futuro, basta con llamar a MR.registerCharProfiles(charId, [...]). */
(function (MR) {
  'use strict';

  const PROFILES = (MR.CHAR_PROFILES = MR.CHAR_PROFILES || {});

  MR.registerCharProfiles = function (charId, list) {
    if (!charId || !Array.isArray(list)) return;
    PROFILES[charId] = list.map(p => Object.assign({
      passiveId: null,
      passiveName: null,
      passiveText: null,
      relic: null,
      hooks: null
    }, p));
  };

  MR.getCharProfiles = function (charId) {
    return Array.isArray(PROFILES[charId]) ? PROFILES[charId] : [];
  };

  MR.getCharProfile = function (charId, profileId) {
    const list = MR.getCharProfiles(charId);
    if (!list.length) return null;
    if (profileId) {
      const found = list.find(p => p.id === profileId);
      if (found) return found;
    }
    return list[0];
  };

  MR.resolveStarter = function (charId, profileId) {
    const base = (MR.STARTERS && MR.STARTERS[charId]) || (MR.CHARACTERS && MR.CHARACTERS[charId]) || null;
    if (!base) return null;
    const prof = MR.getCharProfile(charId, profileId);
    if (!prof) return base;
    return Object.assign({}, base, {
      name: prof.name || base.name,
      sub: prof.sub || base.sub,
      pitch: prof.pitch || base.pitch,
      img: prof.img || base.img,
      relic: prof.relic !== null && prof.relic !== undefined ? prof.relic : base.relic,
      characterCardId: prof.signatureCardId || base.characterCardId,
      signatureCardId: prof.signatureCardId || base.characterCardId || null,
      profileId: prof.id,
      profileTitle: prof.title || prof.name || base.name,
      passiveId: prof.passiveId || null,
      passiveName: prof.passiveName || null,
      passiveText: prof.passiveText || null,
      profileHooks: prof.hooks || null,
      profile: prof
    });
  };

  MR.activeStarter = function (run) {
    if (!run) return null;
    return MR.resolveStarter(run.starter, run.profileId || null);
  };

  /* ── Perfiles de Beorn (Sobre C15) ── */
  MR.registerCharProfiles('beorn', [
    {
      id: 'beorn',
      name: 'Beorn',
      title: 'Beorn el Feroz',
      img: 'art/portraits/beorn.webp',
      signatureCardId: 'b2_verde_31'
    },
    {
      id: 'halsin',
      name: 'Halsin',
      title: 'Archidruida Esmeralda',
      img: 'art/portraits/beorn_halsin.webp',
      signatureCardId: 'mox41_c15_halsin_emerald_archdruid'
    },
    {
      id: 'jaheira',
      name: 'Jaheira',
      title: 'Amiga del Bosque',
      img: 'art/portraits/beorn_jaheira.webp',
      signatureCardId: 'mox41_jaheira_friend_of_the_forest'
    },
    {
      id: 'michelangelo',
      name: 'Michelangelo',
      title: 'El Corazón',
      img: 'art/portraits/beorn_michelangelo.webp',
      signatureCardId: 'mox41_michelangelo_the_heart'
    },
    {
      id: 'cabbage_merchant',
      name: 'The Cabbage Merchant',
      title: 'Mercader de Coles',
      img: 'art/portraits/beorn_cabbage_merchant.webp',
      signatureCardId: 'mox41_the_cabbage_merchant'
    }
  ]);
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
