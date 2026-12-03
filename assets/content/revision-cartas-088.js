/* Ajustes individuales de cartas para v0.2.88 (cierre C20 Loki · últimas 41 cartas pendientes). */
(function (MR) {
  'use strict';
  const C = MR.CARDS;
  const setCard = (id, patch) => {
    if (!C[id]) return;
    Object.assign(C[id], patch);
    if (patch.type) C[id].cardTypes = [patch.type];
    if (Array.isArray(patch.types)) {
      C[id].types = patch.types.slice();
      C[id].sub = patch.types.join(' ');
    }
  };

  setCard('c1_018', {
    legendary: true,
    cardTypes: ['creature'],
    kw: ['deathtouch'],
    mech: { l88Crossbones: true }
  });

  setCard('c1_062', {
    fx: [{ k: 'mech', a: 'l88MinionMissile' }]
  });

  if (C.c1_098 && C.c1_098.mech && Array.isArray(C.c1_098.mech.abilities) && C.c1_098.mech.abilities[0]) {
    C.c1_098.mech.abilities[0].l88TargetVillainOwn = true;
  }

  setCard('c1_048', {
    cardTypes: ['creature'],
    kw: ['lifelink'],
    mech: { l88KingpinEnforcers: true }
  });

  setCard('mox41b_c20_goblin_bombardment', {
    mech: { l87GoblinBombardment: true }
  });

  setCard('mox41b_kindred_dominance', {
    fx: [{ k: 'mech', a: 'l88KindredDominance' }]
  });

  setCard('c1_047', {
    legendary: true,
    cardTypes: ['creature'],
    kw: ['menace'],
    mech: { l88Kingpin: true }
  });

  setCard('c1_086', {
    legendary: true,
    cardTypes: ['creature'],
    mech: {
      on: [{ when: 'firstMain', ops: [{ k: 'mech', a: 'l88TaskmasterCopy' }] }]
    }
  });

  setCard('c1_055', {
    legendary: true,
    etb: [{ k: 'mech', a: 'target', tg: 'c', then: [{ k: 'mech', a: 'l88ScepterSteal' }] }]
  });

  setCard('c1_038', {
    legendary: true,
    cardTypes: ['creature'],
    mech: {
      on: [{ when: 'attacks', ops: [{ k: 'mech', a: 'l88HelmutZemo' }] }]
    }
  });

  setCard('c1_046', {
    legendary: true,
    cardTypes: ['creature'],
    kw: ['trample'],
    hit: [{ k: 'mech', a: 'l88KillmongerHit' }],
    mech: {
      on: [{ when: 'attacks', ops: [{ k: 'pump', w: 'self', p: { oppArtifacts: true }, t: 0 }] }]
    }
  });
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
