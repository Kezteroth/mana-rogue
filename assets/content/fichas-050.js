/* Vincula fichas del motor con las imágenes de sus impresiones. */
(function (MR) {
  'use strict';
  const C = MR.CARDS, mage = C.mox41_c14_coruscation_mage;
  const copyId = 'token_coruscation_mage';
  const { offspring, ...abilities } = mage.mech;
  const text = 'Cuando lanzas un hechizo que no sea de criatura, esta criatura hace 1 punto de daño a cada oponente.';
  C[copyId] = { ...mage, id: copyId, p: 1, t: 1, r: 0, token: true, printing: undefined,
    scryfallId: undefined, sourceUrl: undefined, mech: abilities, tx: text, text };
  mage.offspringTokenId = copyId;
  C.token_warrior_white = { ...C.bt_soldier, id: 'token_warrior_white', name: 'Guerrero',
    sub: 'Guerrero', types: ['Guerrero'] };
  C.token_dinosaur_plain33 = { ...C.c5t_dino33, id: 'token_dinosaur_plain33', name: 'Dinosaurio',
    cost: '', kw: [], tx: 'Ficha de Dinosaurio verde 3/3.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_zombie_rogue_55 = { ...C.bt_zombie, id: 'token_zombie_rogue_55', name: 'Zombi Pícaro',
    sub: 'Zombi Pícaro', types: ['Zombi', 'Pícaro'], el: 'MN', tx: 'Ficha de criatura Zombi Pícaro azul y negra.' };
  C.token_zombie_decayed = { ...C.bt_zombie, id: 'token_zombie_decayed', name: 'Zombi con Efímera', kw: ['decay'],
    tx: 'No puede bloquear. Tras atacar, se sacrifica al final del combate.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_cat_soldier_vigilance = { ...C.ct_cat, id: 'token_cat_soldier_vigilance', name: 'Gato Soldado',
    sub: 'Gato Soldado', types: ['Gato', 'Soldado'], el: 'S', p: 1, t: 1, kw: ['vigilance'], token: true,
    tx: 'Vigilancia. Ficha de criatura Gato Soldado blanca 1/1.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_cat_22_white = { ...C.ct_cat, id: 'token_cat_22_white', name: 'Gato',
    sub: 'Gato', types: ['Gato'], el: 'S', p: 2, t: 2, kw: [], token: true,
    tx: 'Ficha de criatura Gato blanca 2/2.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_elemental_11_ur = { ...C.b2t_elemental, id: 'token_elemental_11_ur', name: 'Elemental',
    el: 'MF', cardTypes: ['creature'], types: ['Elemental'], sub: 'Elemental', p: 1, t: 1, kw: [], token: true,
    tx: 'Ficha de criatura Elemental azul y roja 1/1.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_elemental_55_rg = { ...C.b2t_elemental, id: 'token_elemental_55_rg', name: 'Elemental',
    el: 'FV', cardTypes: ['creature'], types: ['Elemental'], sub: 'Elemental', p: 5, t: 5, kw: [], token: true,
    tx: 'Ficha de criatura Elemental roja y verde 5/5.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_elf_11_g = { ...C.ct_elf, id: 'token_elf_11_g', name: 'Elfo',
    el: 'V', cardTypes: ['creature'], types: ['Elfo'], sub: 'Elfo', p: 1, t: 1, kw: [], token: true,
    tx: 'Ficha de criatura Elfo verde 1/1.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_warrior_red = { ...C.token_warrior_white, id: 'token_warrior_red', name: 'Guerrero',
    el: 'F', cardTypes: ['creature'], types: ['Guerrero'], sub: 'Guerrero', p: 1, t: 1, kw: [], token: true,
    tx: 'Ficha de criatura Guerrero roja 1/1.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_dragon_spirit_55_r = { ...C.b2t_dragon, id: 'token_dragon_spirit_55_r', name: 'Espíritu dragón',
    el: 'F', cardTypes: ['creature'], types: ['Dragón', 'Espíritu'], sub: 'Dragón Espíritu', p: 5, t: 5, kw: ['flying'], token: true,
    tx: 'Vuela. Ficha de criatura Espíritu dragón roja 5/5.', printing: undefined,
    scryfallId: undefined, sourceUrl: undefined };
  C.token_blue_horror = { ...C.b2t_elemental, id: 'token_blue_horror', name: 'Blue Horror',
    el: 'MF', cardTypes: ['creature'], types: ['Demonio', 'Horror'], sub: 'Demonio Horror', p: 2, t: 2, kw: [], token: true,
    mech: { l89BlueHorror: true },
    tx: 'Siempre que lances un hechizo de instantáneo o conjuro, esta ficha hace 1 punto de daño a cualquier objetivo.',
    printing: undefined, scryfallId: undefined, sourceUrl: undefined };
  C.token_elemental_xx_ur_fly_haste = { ...C.b2t_elemental, id: 'token_elemental_xx_ur_fly_haste', name: 'Elemental',
    el: 'MF', cardTypes: ['creature'], types: ['Elemental'], sub: 'Elemental', p: 0, t: 0, kw: ['flying', 'haste'], token: true,
    tx: 'Vuela, prisa. Ficha de criatura Elemental azul y roja X/X.',
    printing: undefined, scryfallId: undefined, sourceUrl: undefined };
  C.token_elemental_33_ur_fly = { ...C.b2t_elemental, id: 'token_elemental_33_ur_fly', name: 'Elemental',
    el: 'MF', cardTypes: ['creature'], types: ['Elemental'], sub: 'Elemental', p: 3, t: 3, kw: ['flying'], token: true,
    tx: 'Vuela. Ficha de criatura Elemental azul y roja 3/3.',
    printing: undefined, scryfallId: undefined, sourceUrl: undefined };
  C.token_servo_11 = { ...C.c24t_myr11, id: 'token_servo_11', name: 'Servo',
    el: '', cardTypes: ['artifact', 'creature'], types: ['Servo'], sub: 'Servo', p: 1, t: 1, kw: [], token: true,
    tx: 'Ficha de criatura artefacto Servo incolora 1/1.',
    printing: undefined, scryfallId: undefined, sourceUrl: undefined };
  C.token_phyrexian_myr_21_u = { ...C.c24t_myr11, id: 'token_phyrexian_myr_21_u', name: 'Myr pirexiano',
    el: 'M', cardTypes: ['artifact', 'creature'], types: ['Pirexiano', 'Myr'], sub: 'Pirexiano Myr', p: 2, t: 1, kw: [], token: true,
    tx: 'Ficha de criatura artefacto Myr pirexiano azul 2/1.',
    printing: undefined, scryfallId: undefined, sourceUrl: undefined };
  C.token_eldrazi_1010 = { ...C.b2t_elemental, id: 'token_eldrazi_1010', name: 'Eldrazi',
    el: '', cardTypes: ['creature'], types: ['Eldrazi'], sub: 'Eldrazi', p: 10, t: 10, kw: [], token: true,
    tx: 'Ficha de criatura Eldrazi incolora 10/10.',
    printing: undefined, scryfallId: undefined, sourceUrl: undefined };
  C.token_phyrexian_goblin_11_r = { ...C.ct_goblin, id: 'token_phyrexian_goblin_11_r', name: 'Trasgo pirexiano',
    el: 'F', cardTypes: ['creature'], types: ['Pirexiano', 'Trasgo'], sub: 'Pirexiano Trasgo', p: 1, t: 1, kw: [], token: true,
    tx: 'Ficha de criatura Trasgo pirexiano roja 1/1.',
    printing: undefined, scryfallId: undefined, sourceUrl: undefined };

  const setArt = (id, d) => Object.assign(C[id], {
    faceImage: d.faceImage, img: d.faceImage, art: d.faceImage, faceKind: 'official',
    printing: d.printing, scryfallId: d.scryfallId, sourceUrl: d.sourceUrl, artist: d.artist
  });
  for (const [id, source] of [
    ['mox41_tok_zombie_army', 'b2t_army'], ['mox41_tok_lizard88', 'upd022_lizard'],
    ['mox41_tok_mutagen', 'b3t_mutagen'], ['tok_spirit_11_w', 'b3t_spirit'],
    ['ct_goblin', 'b3t_goblin'], ['ct_thopter', 'b3t_thopter'], ['ct_robot', 'c1t_robot'],
    ['ct_alien', 'b3t_alien']
  ]) setArt(id, C[source]);
  C.ct_goblin_br.printing = { set: 'TECL', number: '6' };
  C.ct_goblin_br.sourceUrl = 'https://scryfall.com/card/tecl/6/goblin';

  // Las claves explícitas preservan edición y arte. Las consultas requieren todas las características indicadas.
  MR.IMPRESIONES_FICHAS = {
    "token_coruscation_mage": {"set":"tblb","number":"17","name":"Coruscation Mage","colors":"R","pt":["1","1"],"text":"cast a noncreature spell"},
    "mox41_tok_elem44": {"set":"tstx","number":"2","name":"Elemental","colors":"RU","pt":["4","4"],"text":""},
    "mox41_tok_frog_lizard": {"set":"tlcc","number":"13","name":"Frog Lizard","colors":"G","pt":["3","3"],"text":""},
    "ct_beast_33": {"set":"tlcc","number":"8","name":"Beast","colors":"G","pt":["3","3"],"text":""},
    "mox41_tok_elephant": {"set":"tlcc","number":"12","name":"Elephant","colors":"G","pt":["3","3"],"text":""},
    "c22_tok_citizen": {"name":"Citizen","colors":"GW","pt":["1","1"],"text":""},
    "mox41_tok_map": {"set":"tlci","number":"17","name":"Map","colors":"","text":"explores"},
    "mox41_tok_mutant": {"name":"Mutant","colors":"R","pt":["2","2"],"text":""},
    "mox41_tok_germ": {"name":"Phyrexian Germ","colors":"B","pt":["0","0"],"text":""},
    "mox41_tok_dwarf22": {"name":"Dwarf","colors":"R","pt":["2","2"],"text":""},
    "mox41_tok_drake22": {"name":"Drake","colors":"U","pt":["2","2"],"text":"flying"},
    "mox41_tok_giant77": {"name":"Giant","colors":"G","pt":["7","7"],"text":""},
    "mox41_tok_frog11": {"name":"Frog","colors":"G","pt":["1","1"],"text":""},
    "mox41_tok_shapeshifter": {"name":"Shapeshifter","colors":"","pt":["1","1"],"text":"changeling"},
    "mox41_tok_rhino44": {"name":"Rhino Warrior","colors":"G","pt":["4","4"],"text":""},
    "mox41_tok_mite11": {"name":"Phyrexian Mite","colors":"","pt":["1","1"],"text":"can't block"},
    "token_warrior_white": {"set":"tpip","number":"5","name":"Warrior","colors":"W","pt":["1","1"],"text":""},
    "token_dinosaur_plain33": {"name":"Dinosaur","colors":"G","pt":["3","3"],"text":""},
    "c21t_shapeshifter": {"set":"tdrc","number":"4","name":"Shapeshifter","colors":"U","pt":["2","2"],"text":"changeling"},
    "token_zombie_rogue_55": {"set":"totj","number":"15","name":"Zombie Rogue","colors":"UB","pt":["2","2"],"text":""},
    "token_zombie_decayed": {"set":"tmid","number":"5","name":"Zombie","colors":"B","pt":["2","2"],"text":"Decayed"},
    "token_cat_soldier_vigilance": {"set":"tbng","number":"2","name":"Cat Soldier","colors":"W","pt":["1","1"],"text":"vigilance"},
    "token_cat_22_white": {"set":"tone","number":"1","name":"Cat","colors":"W","pt":["2","2"],"text":""},
    "token_elemental_11_ur": {"set":"tsoc","number":"21","name":"Elemental","colors":"RU","pt":["1","1"],"text":""},
    "token_elemental_55_rg": {"set":"tecc","number":"9","name":"Elemental","colors":"RG","pt":["5","5"],"text":""},
    "token_elf_11_g": {"set":"thob","number":"8","name":"Elf","colors":"G","pt":["1","1"],"text":""},
    "token_warrior_red": {"set":"ttdm","number":"13","name":"Warrior","colors":"R","pt":["1","1"],"text":""},
    "token_dragon_spirit_55_r": {"set":"tneo","number":"7","name":"Dragon Spirit","colors":"R","pt":["5","5"],"text":"flying"},
    "token_blue_horror": {"set":"t40k","number":"20","name":"Blue Horror","colors":"RU","pt":["2","2"],"text":"Whenever you cast an instant or sorcery spell, this creature deals 1 damage to any target."},
    "token_elemental_xx_ur_fly_haste": {"set":"tsoc","number":"19","name":"Elemental","colors":"RU","pt":["*","*"],"text":"Flying, haste"},
    "token_elemental_33_ur_fly": {"set":"tsos","number":"3","name":"Elemental","colors":"RU","pt":["3","3"],"text":"Flying"},
    "token_servo_11": {"set":"tmh3","number":"33","name":"Servo","colors":"","pt":["1","1"],"text":""},
    "token_phyrexian_myr_21_u": {"set":"tm3c","number":"7","name":"Phyrexian Myr","colors":"U","pt":["2","1"],"text":""},
    "token_eldrazi_1010": {"set":"ttdc","number":"1","name":"Eldrazi","colors":"","pt":["10","10"],"text":""},
    "token_phyrexian_goblin_11_r": {"set":"tfdn","number":"31","name":"Phyrexian Goblin","colors":"R","pt":["1","1"],"text":""}
  };

  for (const [id, spec] of Object.entries(MR.IMPRESIONES_FICHAS)) {
    const art = MR.FICHAS_SCRYFALL[id];
    if (art) setArt(id, art);
    else {
      const c = C[id];
      c.faceKind = 'token-summary';
      c.tokenArtPending = true;
      c.sourceUrl = spec.set ? 'https://scryfall.com/card/' + spec.set + '/' + spec.number : undefined;
    }
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
