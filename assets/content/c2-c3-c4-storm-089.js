/* v0.2.89 — Redistribución C2 (Storm), C3 (Iron Man) y C4 (Da Vinci); retirada de Ultron. */
(function (MR) {
  'use strict';
  const C = MR.CARDS || {};
  const NEW_CARDS = {
  "c89_double_vision": {
    "id": "c89_double_vision",
    "rulesKey": "c89_double_vision",
    "name": "Double Vision",
    "cost": "3FF",
    "el": "F",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Whenever you cast your first instant or sorcery spell each turn, copy that spell. You may choose new targets for the copy.",
    "oracle": "Whenever you cast your first instant or sorcery spell each turn, copy that spell. You may choose new targets for the copy.",
    "faceImage": "art/cards/c2-storm-089/ncc-267.webp",
    "img": "art/cards/c2-storm-089/ncc-267.webp",
    "art": "art/cards/c2-storm-089/ncc-267.webp",
    "faceKind": "official",
    "printing": {
      "set": "NCC",
      "number": "267"
    },
    "oracleId": "6629a48b-be9a-4636-8add-69d096a1ca7e",
    "scryfallId": "1b597992-8e11-41a0-ac87-33fffd82b993",
    "artist": "Heonhwa",
    "sourceUrl": "https://scryfall.com/card/ncc/267/double-vision?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "mech": {
      "c89DoubleVision": true
    }
  },
  "c89_repeated_reverberation": {
    "id": "c89_repeated_reverberation",
    "rulesKey": "c89_repeated_reverberation",
    "name": "Repeated Reverberation",
    "cost": "2FF",
    "el": "F",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "When you next cast an instant spell, cast a sorcery spell, or activate a loyalty ability this turn, copy that spell or ability twice. You may choose new targets for the copies.",
    "oracle": "When you next cast an instant spell, cast a sorcery spell, or activate a loyalty ability this turn, copy that spell or ability twice. You may choose new targets for the copies.",
    "faceImage": "art/cards/c2-storm-089/m20-156.webp",
    "img": "art/cards/c2-storm-089/m20-156.webp",
    "art": "art/cards/c2-storm-089/m20-156.webp",
    "faceKind": "official",
    "printing": {
      "set": "M20",
      "number": "156"
    },
    "oracleId": "9a664735-6e38-407f-9d2f-a6d279cd6309",
    "scryfallId": "1e94c783-e474-4cbc-a38a-27ad8dd15a7b",
    "artist": "Izzy",
    "sourceUrl": "https://scryfall.com/card/m20/156/repeated-reverberation?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89CopyNextSpell",
        "n": 2
      }
    ]
  },
  "c89_fury_of_the_horde": {
    "id": "c89_fury_of_the_horde",
    "rulesKey": "c89_fury_of_the_horde",
    "name": "Fury of the Horde",
    "cost": "5FF",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "You may exile two red cards from your hand rather than pay this spell's mana cost.\nUntap all creatures that attacked this turn. After this main phase, there is an additional combat phase followed by an additional main phase.",
    "oracle": "You may exile two red cards from your hand rather than pay this spell's mana cost.\nUntap all creatures that attacked this turn. After this main phase, there is an additional combat phase followed by an additional main phase.",
    "faceImage": "art/cards/c2-storm-089/mar-71.webp",
    "img": "art/cards/c2-storm-089/mar-71.webp",
    "art": "art/cards/c2-storm-089/mar-71.webp",
    "faceKind": "official",
    "printing": {
      "set": "MAR",
      "number": "71"
    },
    "oracleId": "c90e2db7-6973-4243-9645-265fd3bc8546",
    "scryfallId": "5eaaca68-47e1-49f8-bf2e-c0eaad721e86",
    "artist": "Leinil Francis Yu",
    "sourceUrl": "https://scryfall.com/card/mar/71/fury-of-the-horde?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89ExtraCombat"
      }
    ]
  },
  "c89_thousand_year_storm": {
    "id": "c89_thousand_year_storm",
    "rulesKey": "c89_thousand_year_storm",
    "name": "Thousand-Year Storm",
    "cost": "4MF",
    "el": "MF",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Whenever you cast an instant or sorcery spell, copy it for each other instant and sorcery spell you've cast before it this turn. You may choose new targets for the copies.",
    "oracle": "Whenever you cast an instant or sorcery spell, copy it for each other instant and sorcery spell you've cast before it this turn. You may choose new targets for the copies.",
    "faceImage": "art/cards/c2-storm-089/fdn-248.webp",
    "img": "art/cards/c2-storm-089/fdn-248.webp",
    "art": "art/cards/c2-storm-089/fdn-248.webp",
    "faceKind": "official",
    "printing": {
      "set": "FDN",
      "number": "248"
    },
    "oracleId": "dd4cf149-2fae-40e5-b50b-639f6bcec65e",
    "scryfallId": "76c48a67-1410-40f1-9b93-0172d85e4688",
    "artist": "Dimitar Marinski",
    "sourceUrl": "https://scryfall.com/card/fdn/248/thousand-year-storm?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "mech": {
      "c89ThousandYearStorm": true
    }
  },
  "c89_torrential_gearhulk": {
    "id": "c89_torrential_gearhulk",
    "rulesKey": "c89_torrential_gearhulk",
    "name": "Torrential Gearhulk",
    "cost": "4MM",
    "el": "M",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Construct",
    "types": [
      "Construct"
    ],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "flash"
    ],
    "tx": "Flash\nWhen this creature enters, you may cast target instant card from your graveyard without paying its mana cost. If that spell would be put into your graveyard, exile it instead.",
    "oracle": "Flash\nWhen this creature enters, you may cast target instant card from your graveyard without paying its mana cost. If that spell would be put into your graveyard, exile it instead.",
    "faceImage": "art/cards/c2-storm-089/fic-272.webp",
    "img": "art/cards/c2-storm-089/fic-272.webp",
    "art": "art/cards/c2-storm-089/fic-272.webp",
    "faceKind": "official",
    "printing": {
      "set": "FIC",
      "number": "272"
    },
    "oracleId": "a6395447-677d-4c39-8eda-2d57e527c94e",
    "scryfallId": "a6a0afd5-f3f9-459e-bd03-1a7a3521b570",
    "artist": "Erikas Perl",
    "sourceUrl": "https://scryfall.com/card/fic/272/torrential-gearhulk?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 5,
    "t": 6
  },
  "c89_cackling_counterpart": {
    "id": "c89_cackling_counterpart",
    "rulesKey": "c89_cackling_counterpart",
    "name": "Cackling Counterpart",
    "cost": "1MM",
    "el": "M",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Create a token that's a copy of target creature you control.\nFlashback {5}{U}{U} (You may cast this card from your graveyard for its flashback cost. Then exile it.)",
    "oracle": "Create a token that's a copy of target creature you control.\nFlashback {5}{U}{U} (You may cast this card from your graveyard for its flashback cost. Then exile it.)",
    "faceImage": "art/cards/c2-storm-089/mm3-32.webp",
    "img": "art/cards/c2-storm-089/mm3-32.webp",
    "art": "art/cards/c2-storm-089/mm3-32.webp",
    "faceKind": "official",
    "printing": {
      "set": "MM3",
      "number": "32"
    },
    "oracleId": "9e2adca5-f39c-4a09-bcce-8238ebac2c4a",
    "scryfallId": "02ad8a5a-9814-4fb5-90b1-95c0769be456",
    "artist": "David Rapoza",
    "sourceUrl": "https://scryfall.com/card/mm3/32/cackling-counterpart?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "tg": "own",
    "fx": [
      {
        "k": "mech",
        "a": "c89CacklingCounterpart"
      }
    ]
  },
  "c89_reverberate": {
    "id": "c89_reverberate",
    "rulesKey": "c89_reverberate",
    "name": "Reverberate",
    "cost": "FF",
    "el": "F",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Copy target instant or sorcery spell. You may choose new targets for the copy.",
    "oracle": "Copy target instant or sorcery spell. You may choose new targets for the copy.",
    "faceImage": "art/cards/c2-storm-089/m13-145.webp",
    "img": "art/cards/c2-storm-089/m13-145.webp",
    "art": "art/cards/c2-storm-089/m13-145.webp",
    "faceKind": "official",
    "printing": {
      "set": "M13",
      "number": "145"
    },
    "oracleId": "a1f55890-31c5-4ed4-a2cd-7a4a9f05f8ca",
    "scryfallId": "5996feb4-02ac-45e8-a7f2-966cf74391dc",
    "artist": "jD",
    "sourceUrl": "https://scryfall.com/card/m13/145/reverberate?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89CopyNextSpell",
        "n": 1
      }
    ]
  },
  "c89_genesis_ultimatum": {
    "id": "c89_genesis_ultimatum",
    "rulesKey": "c89_genesis_ultimatum",
    "name": "Genesis Ultimatum",
    "cost": "VVMMMFF",
    "el": "VMF",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Look at the top five cards of your library. Put any number of permanent cards from among them onto the battlefield and the rest into your hand. Exile Genesis Ultimatum.",
    "oracle": "Look at the top five cards of your library. Put any number of permanent cards from among them onto the battlefield and the rest into your hand. Exile Genesis Ultimatum.",
    "faceImage": "art/cards/c2-storm-089/msc-402.webp",
    "img": "art/cards/c2-storm-089/msc-402.webp",
    "art": "art/cards/c2-storm-089/msc-402.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "402"
    },
    "oracleId": "06f42f49-32f0-413b-8437-b8efa4d647c2",
    "scryfallId": "e7be1a2a-e4dc-4b08-b46b-275e07fbf61d",
    "artist": "Mintautas Šukys",
    "sourceUrl": "https://scryfall.com/card/msc/402/genesis-ultimatum?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89GenesisUltimatum"
      }
    ]
  },
  "c89_brass_s_bounty": {
    "id": "c89_brass_s_bounty",
    "rulesKey": "c89_brass_s_bounty",
    "name": "Brass's Bounty",
    "cost": "6F",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "For each land you control, create a Treasure token. (It's an artifact with \"{T}, Sacrifice this token: Add one mana of any color.\")",
    "oracle": "For each land you control, create a Treasure token. (It's an artifact with \"{T}, Sacrifice this token: Add one mana of any color.\")",
    "faceImage": "art/cards/c2-storm-089/c21-160.webp",
    "img": "art/cards/c2-storm-089/c21-160.webp",
    "art": "art/cards/c2-storm-089/c21-160.webp",
    "faceKind": "official",
    "printing": {
      "set": "C21",
      "number": "160"
    },
    "oracleId": "63b0538e-aa94-4e23-adf1-704cbf5bc3e5",
    "scryfallId": "571797ef-1e44-4b1c-9c88-3d4c60358175",
    "artist": "Grzegorz Rutkowski",
    "sourceUrl": "https://scryfall.com/card/c21/160/brasss-bounty?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89BrassBounty"
      }
    ]
  },
  "c89_rite_of_replication": {
    "id": "c89_rite_of_replication",
    "rulesKey": "c89_rite_of_replication",
    "name": "Rite of Replication",
    "cost": "2MM",
    "el": "M",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Kicker {5} (You may pay an additional {5} as you cast this spell.)\nCreate a token that's a copy of target creature. If this spell was kicked, create five of those tokens instead.",
    "oracle": "Kicker {5} (You may pay an additional {5} as you cast this spell.)\nCreate a token that's a copy of target creature. If this spell was kicked, create five of those tokens instead.",
    "faceImage": "art/cards/c2-storm-089/fic-270.webp",
    "img": "art/cards/c2-storm-089/fic-270.webp",
    "art": "art/cards/c2-storm-089/fic-270.webp",
    "faceKind": "official",
    "printing": {
      "set": "FIC",
      "number": "270"
    },
    "oracleId": "fb60739e-1dc3-481d-a056-ad72e665c680",
    "scryfallId": "e1d1c0ab-6f75-4144-baab-59b2194742f9",
    "artist": "Erikas Perl",
    "sourceUrl": "https://scryfall.com/card/fic/270/rite-of-replication?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "tg": "c",
    "fx": [
      {
        "k": "mech",
        "a": "c89RiteOfReplication"
      }
    ]
  },
  "c89_goldspan_dragon": {
    "id": "c89_goldspan_dragon",
    "rulesKey": "c89_goldspan_dragon",
    "name": "Goldspan Dragon",
    "cost": "3FF",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Dragon",
    "types": [
      "Dragon"
    ],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "flying",
      "haste"
    ],
    "tx": "Flying, haste\nWhenever this creature attacks or becomes the target of a spell, create a Treasure token.\nTreasures you control have \"{T}, Sacrifice this artifact: Add two mana of any one color.\"",
    "oracle": "Flying, haste\nWhenever this creature attacks or becomes the target of a spell, create a Treasure token.\nTreasures you control have \"{T}, Sacrifice this artifact: Add two mana of any one color.\"",
    "faceImage": "art/cards/c2-storm-089/soc-245.webp",
    "img": "art/cards/c2-storm-089/soc-245.webp",
    "art": "art/cards/c2-storm-089/soc-245.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOC",
      "number": "245"
    },
    "oracleId": "716b3ea2-45b7-4a8f-af72-de7f4e510eff",
    "scryfallId": "848c1951-90fa-4f01-9aed-76f1afcd9995",
    "artist": "Andrew Mar",
    "sourceUrl": "https://scryfall.com/card/soc/245/goldspan-dragon?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 4,
    "t": 4,
    "atk": [
      {
        "k": "mech",
        "a": "c89CreateTreasure",
        "n": 1
      }
    ],
    "mech": {
      "c89Goldspan": true
    }
  },
  "c89_galazeth_prismari": {
    "id": "c89_galazeth_prismari",
    "rulesKey": "c89_galazeth_prismari",
    "name": "Galazeth Prismari",
    "cost": "2MF",
    "el": "MF",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Elder Dragon",
    "types": [
      "Elder",
      "Dragon"
    ],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "flying"
    ],
    "tx": "Flying\nWhen Galazeth Prismari enters, create a Treasure token.\nArtifacts you control have \"{T}: Add one mana of any color. Spend this mana only to cast an instant or sorcery spell.\"",
    "oracle": "Flying\nWhen Galazeth Prismari enters, create a Treasure token.\nArtifacts you control have \"{T}: Add one mana of any color. Spend this mana only to cast an instant or sorcery spell.\"",
    "faceImage": "art/cards/c2-storm-089/soc-311.webp",
    "img": "art/cards/c2-storm-089/soc-311.webp",
    "art": "art/cards/c2-storm-089/soc-311.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOC",
      "number": "311"
    },
    "oracleId": "f9217532-f7cf-4436-b476-72d97a3147dc",
    "scryfallId": "abdd3b41-6bdd-4b35-998c-0358ba72ca12",
    "artist": "Raymond Swanland",
    "sourceUrl": "https://scryfall.com/card/soc/311/galazeth-prismari?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 3,
    "t": 4,
    "etb": [
      {
        "k": "mech",
        "a": "c89CreateTreasure",
        "n": 1
      }
    ],
    "mech": {
      "c89Galazeth": true
    }
  },
  "c89_surge_to_victory": {
    "id": "c89_surge_to_victory",
    "rulesKey": "c89_surge_to_victory",
    "name": "Surge to Victory",
    "cost": "4FF",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Exile target instant or sorcery card from your graveyard. Creatures you control get +X/+0 until end of turn, where X is that card's mana value. Whenever a creature you control deals combat damage to a player this turn, copy the exiled card. You may cast the copy without paying its mana cost.",
    "oracle": "Exile target instant or sorcery card from your graveyard. Creatures you control get +X/+0 until end of turn, where X is that card's mana value. Whenever a creature you control deals combat damage to a player this turn, copy the exiled card. You may cast the copy without paying its mana cost.",
    "faceImage": "art/cards/c2-storm-089/soc-256.webp",
    "img": "art/cards/c2-storm-089/soc-256.webp",
    "art": "art/cards/c2-storm-089/soc-256.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOC",
      "number": "256"
    },
    "oracleId": "8ea414c1-88cf-46d4-9a54-6dee9847c537",
    "scryfallId": "b5345934-60eb-417c-9716-477882c4796d",
    "artist": "Grzegorz Rutkowski",
    "sourceUrl": "https://scryfall.com/card/soc/256/surge-to-victory?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89SurgeToVictory"
      }
    ]
  },
  "c89_storm_king_s_thunder": {
    "id": "c89_storm_king_s_thunder",
    "rulesKey": "c89_storm_king_s_thunder",
    "name": "Storm King's Thunder",
    "cost": "FFF",
    "el": "F",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets for the copies.",
    "oracle": "When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets for the copies.",
    "faceImage": "art/cards/c2-storm-089/clb-196.webp",
    "img": "art/cards/c2-storm-089/clb-196.webp",
    "art": "art/cards/c2-storm-089/clb-196.webp",
    "faceKind": "official",
    "printing": {
      "set": "CLB",
      "number": "196"
    },
    "oracleId": "f5c5f462-10fa-422a-90da-07f46257f22f",
    "scryfallId": "78a655b3-969f-40d7-9d69-61abf338df86",
    "artist": "Alexander Mokhov",
    "sourceUrl": "https://scryfall.com/card/clb/196/storm-kings-thunder?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "x": true,
    "fx": [
      {
        "k": "mech",
        "a": "c89CopyNextSpell",
        "n": "X"
      }
    ]
  },
  "c89_pink_horror": {
    "id": "c89_pink_horror",
    "rulesKey": "c89_pink_horror",
    "name": "Pink Horror",
    "cost": "3MF",
    "el": "MF",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Demon Horror",
    "types": [
      "Demon",
      "Horror"
    ],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Coruscating Flames — Whenever you cast an instant or sorcery spell, this creature deals 2 damage to any target.\nSplit — When this creature dies, create two 2/2 blue and red Demon Horror creature tokens named Blue Horror with \"Whenever you cast an instant or sorcery spell, this token deals 1 damage to any target.\"",
    "oracle": "Coruscating Flames — Whenever you cast an instant or sorcery spell, this creature deals 2 damage to any target.\nSplit — When this creature dies, create two 2/2 blue and red Demon Horror creature tokens named Blue Horror with \"Whenever you cast an instant or sorcery spell, this token deals 1 damage to any target.\"",
    "faceImage": "art/cards/c2-storm-089/40k-136.webp",
    "img": "art/cards/c2-storm-089/40k-136.webp",
    "art": "art/cards/c2-storm-089/40k-136.webp",
    "faceKind": "official",
    "printing": {
      "set": "40K",
      "number": "136"
    },
    "oracleId": "3aa4c374-b146-4890-a8e1-717f214d9741",
    "scryfallId": "6831de3d-b8d8-4c44-84e2-dbde719d733d",
    "artist": "Games Workshop",
    "sourceUrl": "https://scryfall.com/card/40k/136/pink-horror?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 4,
    "t": 4
  },
  "c89_isengard_unleashed": {
    "id": "c89_isengard_unleashed",
    "rulesKey": "c89_isengard_unleashed",
    "name": "Isengard Unleashed",
    "cost": "2FFF",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Damage can't be prevented this turn. If a source you control would deal damage this turn to an opponent or a permanent an opponent controls, it deals triple that damage instead.\nFlashback {4}{R}{R}{R} (You may cast this card from your graveyard for its flashback cost. Then exile it.)",
    "oracle": "Damage can't be prevented this turn. If a source you control would deal damage this turn to an opponent or a permanent an opponent controls, it deals triple that damage instead.\nFlashback {4}{R}{R}{R} (You may cast this card from your graveyard for its flashback cost. Then exile it.)",
    "faceImage": "art/cards/c2-storm-089/ltc-495.webp",
    "img": "art/cards/c2-storm-089/ltc-495.webp",
    "art": "art/cards/c2-storm-089/ltc-495.webp",
    "faceKind": "official",
    "printing": {
      "set": "LTC",
      "number": "495"
    },
    "oracleId": "2b947703-751a-4d95-b5de-e2d6b1fcb502",
    "scryfallId": "55b5cfd6-1e20-4950-815f-f6666d6aef24",
    "artist": "Jason Rainville",
    "sourceUrl": "https://scryfall.com/card/ltc/495/isengard-unleashed?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89TripleDamage"
      }
    ]
  },
  "c89_trumpeting_carnosaur": {
    "id": "c89_trumpeting_carnosaur",
    "rulesKey": "c89_trumpeting_carnosaur",
    "name": "Trumpeting Carnosaur",
    "cost": "4FF",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Dinosaur",
    "types": [
      "Dinosaur"
    ],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nWhen this creature enters, discover 5.\n{2}{R}, Discard this card: It deals 3 damage to target creature or planeswalker.",
    "oracle": "Trample\nWhen this creature enters, discover 5.\n{2}{R}, Discard this card: It deals 3 damage to target creature or planeswalker.",
    "faceImage": "art/cards/c2-storm-089/lci-171.webp",
    "img": "art/cards/c2-storm-089/lci-171.webp",
    "art": "art/cards/c2-storm-089/lci-171.webp",
    "faceKind": "official",
    "printing": {
      "set": "LCI",
      "number": "171"
    },
    "oracleId": "f2ef8bda-373d-4387-900d-0f1b6ccf72e9",
    "scryfallId": "edc035ca-f0a3-4814-9405-d6dc6f048315",
    "artist": "Lars Grant-West",
    "sourceUrl": "https://scryfall.com/card/lci/171/trumpeting-carnosaur?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 7,
    "t": 6
  },
  "c89_storm_force_of_nature": {
    "id": "c89_storm_force_of_nature",
    "rulesKey": "c89_storm_force_of_nature",
    "name": "Storm, Force of Nature",
    "cost": "1VMF",
    "el": "VMF",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Mutant Hero",
    "types": [
      "Mutant",
      "Hero"
    ],
    "r": 3,
    "mythic": true,
    "g": "⚡",
    "kw": [
      "flying",
      "vigilance"
    ],
    "tx": "Flying, vigilance\nCeaseless Tempest — Whenever Storm deals combat damage to a player, the next instant or sorcery spell you cast this turn has storm. (When you cast it, copy it for each spell cast before it this turn. You may choose new targets for the copies.)",
    "oracle": "Flying, vigilance\nCeaseless Tempest — Whenever Storm deals combat damage to a player, the next instant or sorcery spell you cast this turn has storm. (When you cast it, copy it for each spell cast before it this turn. You may choose new targets for the copies.)",
    "faceImage": "art/cards/c2-storm-089/mar-94.webp",
    "img": "art/cards/c2-storm-089/mar-94.webp",
    "art": "art/cards/c2-storm-089/mar-94.webp",
    "faceKind": "official",
    "printing": {
      "set": "MAR",
      "number": "94"
    },
    "oracleId": "7c47876d-143f-4e4c-b151-90c099e452a1",
    "scryfallId": "08cd4665-9fc3-48f1-a136-41d4585b1bb4",
    "artist": "Ken Lashley & Juan Fernandez",
    "sourceUrl": "https://scryfall.com/card/mar/94/storm-force-of-nature?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 3,
    "t": 4,
    "mech": {
      "c89StormForce": true
    }
  },
  "c89_full_throttle": {
    "id": "c89_full_throttle",
    "rulesKey": "c89_full_throttle",
    "name": "Full Throttle",
    "cost": "4FF",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "After this main phase, there are two additional combat phases.\nAt the beginning of each combat this turn, untap all creatures that attacked this turn.",
    "oracle": "After this main phase, there are two additional combat phases.\nAt the beginning of each combat this turn, untap all creatures that attacked this turn.",
    "faceImage": "art/cards/c2-storm-089/pdft-127p.webp",
    "img": "art/cards/c2-storm-089/pdft-127p.webp",
    "art": "art/cards/c2-storm-089/pdft-127p.webp",
    "faceKind": "official",
    "printing": {
      "set": "PDFT",
      "number": "127p"
    },
    "oracleId": "3c2f87eb-b0f4-4578-b143-6fba313a82ec",
    "scryfallId": "1b8b319b-ed23-4844-92a4-7b8a499e9287",
    "artist": "Benjamin Ee",
    "sourceUrl": "https://scryfall.com/card/pdft/127p/full-throttle?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89ExtraCombat",
        "n": 2
      }
    ]
  },
  "c89_goldlust_triad": {
    "id": "c89_goldlust_triad",
    "rulesKey": "c89_goldlust_triad",
    "name": "Goldlust Triad",
    "cost": "4F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Dragon",
    "types": [
      "Dragon"
    ],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "flying"
    ],
    "tx": "Flying\nMyriad (Whenever this creature attacks, for each opponent other than defending player, you may create a token copy that's tapped and attacking that player or a planeswalker they control. Exile the tokens at end of combat.)\nWhenever this creature deals combat damage to a player, create a Treasure token.",
    "oracle": "Flying\nMyriad (Whenever this creature attacks, for each opponent other than defending player, you may create a token copy that's tapped and attacking that player or a planeswalker they control. Exile the tokens at end of combat.)\nWhenever this creature deals combat damage to a player, create a Treasure token.",
    "faceImage": "art/cards/c2-storm-089/tdc-34.webp",
    "img": "art/cards/c2-storm-089/tdc-34.webp",
    "art": "art/cards/c2-storm-089/tdc-34.webp",
    "faceKind": "official",
    "printing": {
      "set": "TDC",
      "number": "34"
    },
    "oracleId": "86d76078-9af3-45a7-90d6-72946afdc78b",
    "scryfallId": "2876d57a-a17e-4892-9992-321a32562e13",
    "artist": "Arif Wijaya",
    "sourceUrl": "https://scryfall.com/card/tdc/34/goldlust-triad?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 4,
    "t": 3
  },
  "c89_gogo_mysterious_mime": {
    "id": "c89_gogo_mysterious_mime",
    "rulesKey": "c89_gogo_mysterious_mime",
    "name": "Gogo, Mysterious Mime",
    "cost": "3F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Wizard",
    "types": [
      "Wizard"
    ],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "At the beginning of combat on your turn, you may have Gogo become a copy of another target creature you control until end of turn, except its name is Gogo, Mysterious Mime. If you do, Gogo and that creature each get +2/+0 and gain haste until end of turn and attack this turn if able.",
    "oracle": "At the beginning of combat on your turn, you may have Gogo become a copy of another target creature you control until end of turn, except its name is Gogo, Mysterious Mime. If you do, Gogo and that creature each get +2/+0 and gain haste until end of turn and attack this turn if able.",
    "faceImage": "art/cards/c2-storm-089/fic-56.webp",
    "img": "art/cards/c2-storm-089/fic-56.webp",
    "art": "art/cards/c2-storm-089/fic-56.webp",
    "faceKind": "official",
    "printing": {
      "set": "FIC",
      "number": "56"
    },
    "oracleId": "6fdcb563-9279-4365-8a78-26e75fbfd917",
    "scryfallId": "0db05dc8-03f8-4ab4-9ca3-2aaaa0099eb4",
    "artist": "Lee Woo-chul",
    "sourceUrl": "https://scryfall.com/card/fic/56/gogo-mysterious-mime?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 2,
    "t": 2
  },
  "c89_aurora_awakener": {
    "id": "c89_aurora_awakener",
    "rulesKey": "c89_aurora_awakener",
    "name": "Aurora Awakener",
    "cost": "6V",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Giant Druid",
    "types": [
      "Giant",
      "Druid"
    ],
    "r": 3,
    "mythic": true,
    "g": "⚡",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nVivid — When this creature enters, reveal cards from the top of your library until you reveal X permanent cards, where X is the number of colors among permanents you control. Put any number of those permanent cards onto the battlefield, then put the rest of the revealed cards on the bottom of your library in a random order.",
    "oracle": "Trample\nVivid — When this creature enters, reveal cards from the top of your library until you reveal X permanent cards, where X is the number of colors among permanents you control. Put any number of those permanent cards onto the battlefield, then put the rest of the revealed cards on the bottom of your library in a random order.",
    "faceImage": "art/cards/c2-storm-089/ecl-165.webp",
    "img": "art/cards/c2-storm-089/ecl-165.webp",
    "art": "art/cards/c2-storm-089/ecl-165.webp",
    "faceKind": "official",
    "printing": {
      "set": "ECL",
      "number": "165"
    },
    "oracleId": "cf9d13e2-bdcc-4c66-95ad-654ef795dbd3",
    "scryfallId": "913977c2-73f9-466b-bd01-827c1736e070",
    "artist": "Paolo Parente",
    "sourceUrl": "https://scryfall.com/card/ecl/165/aurora-awakener?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 7,
    "t": 7
  },
  "c89_rootha_mastering_the_moment": {
    "id": "c89_rootha_mastering_the_moment",
    "rulesKey": "c89_rootha_mastering_the_moment",
    "name": "Rootha, Mastering the Moment",
    "cost": "2MF",
    "el": "MF",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Orc Sorcerer",
    "types": [
      "Orc",
      "Sorcerer"
    ],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "At the beginning of combat on your turn, if you've cast an instant or sorcery spell this turn, create an X/X blue and red Elemental creature token with flying and haste, where X is the greatest mana value among instant and sorcery spells you've cast this turn.",
    "oracle": "At the beginning of combat on your turn, if you've cast an instant or sorcery spell this turn, create an X/X blue and red Elemental creature token with flying and haste, where X is the greatest mana value among instant and sorcery spells you've cast this turn.",
    "faceImage": "art/cards/c2-storm-089/soc-8.webp",
    "img": "art/cards/c2-storm-089/soc-8.webp",
    "art": "art/cards/c2-storm-089/soc-8.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOC",
      "number": "8"
    },
    "oracleId": "348c67ef-9ccc-4651-9038-efdf1ad1b36a",
    "scryfallId": "a5b3dbb2-c090-4118-9e47-56c16202572c",
    "artist": "Lie Setiawan",
    "sourceUrl": "https://scryfall.com/card/soc/8/rootha-mastering-the-moment?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 3,
    "t": 4
  },
  "c89_prismari_the_inspiration": {
    "id": "c89_prismari_the_inspiration",
    "rulesKey": "c89_prismari_the_inspiration",
    "name": "Prismari, the Inspiration",
    "cost": "5MF",
    "el": "MF",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Elder Dragon",
    "types": [
      "Elder",
      "Dragon"
    ],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "flying"
    ],
    "tx": "Flying\nWard—Pay 5 life.\nInstant and sorcery spells you cast have storm. (Whenever you cast an instant or sorcery spell, copy it for each spell cast before it this turn. You may choose new targets for the copies.)",
    "oracle": "Flying\nWard—Pay 5 life.\nInstant and sorcery spells you cast have storm. (Whenever you cast an instant or sorcery spell, copy it for each spell cast before it this turn. You may choose new targets for the copies.)",
    "faceImage": "art/cards/c2-storm-089/sos-212.webp",
    "img": "art/cards/c2-storm-089/sos-212.webp",
    "art": "art/cards/c2-storm-089/sos-212.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "212"
    },
    "oracleId": "258f5045-3aa7-4b95-a15f-3172577294a8",
    "scryfallId": "767ff9fa-4e7f-421a-b911-45186b520ae1",
    "artist": "Justin Gerard",
    "sourceUrl": "https://scryfall.com/card/sos/212/prismari-the-inspiration?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 7,
    "t": 7
  },
  "c89_quandrix_the_proof": {
    "id": "c89_quandrix_the_proof",
    "rulesKey": "c89_quandrix_the_proof",
    "name": "Quandrix, the Proof",
    "cost": "4VM",
    "el": "VM",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Elder Dragon",
    "types": [
      "Elder",
      "Dragon"
    ],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "flying",
      "trample"
    ],
    "tx": "Flying, trample\nCascade (When you cast this spell, exile cards from the top of your library until you exile a nonland card that costs less. You may cast it without paying its mana cost. Put the exiled cards on the bottom in a random order.)\nInstant and sorcery spells you cast from your hand have cascade.",
    "oracle": "Flying, trample\nCascade (When you cast this spell, exile cards from the top of your library until you exile a nonland card that costs less. You may cast it without paying its mana cost. Put the exiled cards on the bottom in a random order.)\nInstant and sorcery spells you cast from your hand have cascade.",
    "faceImage": "art/cards/c2-storm-089/sos-218.webp",
    "img": "art/cards/c2-storm-089/sos-218.webp",
    "art": "art/cards/c2-storm-089/sos-218.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "218"
    },
    "oracleId": "2cbccc46-bdef-4dfb-90a4-0278c5c8488a",
    "scryfallId": "015afe31-af3c-4c9b-9997-d7c33b915a33",
    "artist": "Lucas Graciano",
    "sourceUrl": "https://scryfall.com/card/sos/218/quandrix-the-proof?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 6,
    "t": 6
  },
  "c89_furygale_flocking": {
    "id": "c89_furygale_flocking",
    "rulesKey": "c89_furygale_flocking",
    "name": "Furygale Flocking",
    "cost": "8FF",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "This spell costs {1} less to cast for each instant and sorcery card in your graveyard.\nFor each opponent, create two 3/3 blue and red Elemental creature tokens with flying that attack that opponent this turn if able. They gain haste until end of turn.",
    "oracle": "This spell costs {1} less to cast for each instant and sorcery card in your graveyard.\nFor each opponent, create two 3/3 blue and red Elemental creature tokens with flying that attack that opponent this turn if able. They gain haste until end of turn.",
    "faceImage": "art/cards/c2-storm-089/soc-32.webp",
    "img": "art/cards/c2-storm-089/soc-32.webp",
    "art": "art/cards/c2-storm-089/soc-32.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOC",
      "number": "32"
    },
    "oracleId": "943fc88d-c281-46bb-9dc7-1052f789362b",
    "scryfallId": "a967af7a-03ed-4858-9c26-66f2cb706b02",
    "artist": "Loïc Canavaggia",
    "sourceUrl": "https://scryfall.com/card/soc/32/furygale-flocking?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "dmg",
        "w": "opps",
        "n": 4
      },
      {
        "k": "draw",
        "n": 2
      }
    ]
  },
  "c89_renegade_bull": {
    "id": "c89_renegade_bull",
    "rulesKey": "c89_renegade_bull",
    "name": "Renegade Bull",
    "cost": "4F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Ox",
    "types": [
      "Ox"
    ],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nWhenever you cast an instant or sorcery spell, this creature gets +X/+0 until end of turn, where X is that spell's mana value.\nWhenever this creature attacks, exile up to one target instant or sorcery card from your graveyard and copy it. You may cast the copy without paying its mana cost.",
    "oracle": "Trample\nWhenever you cast an instant or sorcery spell, this creature gets +X/+0 until end of turn, where X is that spell's mana value.\nWhenever this creature attacks, exile up to one target instant or sorcery card from your graveyard and copy it. You may cast the copy without paying its mana cost.",
    "faceImage": "art/cards/c2-storm-089/soc-36.webp",
    "img": "art/cards/c2-storm-089/soc-36.webp",
    "art": "art/cards/c2-storm-089/soc-36.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOC",
      "number": "36"
    },
    "oracleId": "61747805-0c34-4beb-8cbf-97bac7a998d0",
    "scryfallId": "aa23e922-f44b-4af8-8ce0-bc1bc1e65bad",
    "artist": "Adrián Rodríguez Pérez",
    "sourceUrl": "https://scryfall.com/card/soc/36/renegade-bull?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 0,
    "t": 5
  },
  "c89_zaffai_and_the_tempests": {
    "id": "c89_zaffai_and_the_tempests",
    "rulesKey": "c89_zaffai_and_the_tempests",
    "name": "Zaffai and the Tempests",
    "cost": "5MF",
    "el": "MF",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Human Bard Sorcerer",
    "types": [
      "Human",
      "Bard",
      "Sorcerer"
    ],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Once during each of your turns, you may cast an instant or sorcery spell from your hand without paying its mana cost.",
    "oracle": "Once during each of your turns, you may cast an instant or sorcery spell from your hand without paying its mana cost.",
    "faceImage": "art/cards/c2-storm-089/sos-246.webp",
    "img": "art/cards/c2-storm-089/sos-246.webp",
    "art": "art/cards/c2-storm-089/sos-246.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "246"
    },
    "oracleId": "3f8a8650-0e38-4926-8f48-526351e6a863",
    "scryfallId": "5bdbf507-6fd7-49f6-b437-8f2ce2d0eb0f",
    "artist": "Olivier Bernard",
    "sourceUrl": "https://scryfall.com/card/sos/246/zaffai-and-the-tempests?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 5,
    "t": 7
  },
  "c89_resonating_lute": {
    "id": "c89_resonating_lute",
    "rulesKey": "c89_resonating_lute",
    "name": "Resonating Lute",
    "cost": "2MF",
    "el": "MF",
    "type": "artifact",
    "cardTypes": [
      "artifact"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Lands you control have \"{T}: Add two mana of any one color. Spend this mana only to cast instant and sorcery spells.\"\n{T}: Draw a card. Activate only if you have seven or more cards in your hand.",
    "oracle": "Lands you control have \"{T}: Add two mana of any one color. Spend this mana only to cast instant and sorcery spells.\"\n{T}: Draw a card. Activate only if you have seven or more cards in your hand.",
    "faceImage": "art/cards/c2-storm-089/sos-221.webp",
    "img": "art/cards/c2-storm-089/sos-221.webp",
    "art": "art/cards/c2-storm-089/sos-221.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "221"
    },
    "oracleId": "9263287d-f782-4318-9ab8-e2e5f8107f5e",
    "scryfallId": "6ef168d6-28f2-4c24-9bfa-82c35663b729",
    "artist": "Edgar Sánchez Hidalgo",
    "sourceUrl": "https://scryfall.com/card/sos/221/resonating-lute?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ]
  },
  "c89_rapturous_moment": {
    "id": "c89_rapturous_moment",
    "rulesKey": "c89_rapturous_moment",
    "name": "Rapturous Moment",
    "cost": "4MF",
    "el": "MF",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Draw three cards, then discard two cards. Add {U}{U}{R}{R}{R}.",
    "oracle": "Draw three cards, then discard two cards. Add {U}{U}{R}{R}{R}.",
    "faceImage": "art/cards/c2-storm-089/sos-219.webp",
    "img": "art/cards/c2-storm-089/sos-219.webp",
    "art": "art/cards/c2-storm-089/sos-219.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "219"
    },
    "oracleId": "c997afb7-82cb-4579-885e-3628cb1b51e4",
    "scryfallId": "21afe19d-881a-48cb-863e-22942bea5ebe",
    "artist": "Evyn Fong",
    "sourceUrl": "https://scryfall.com/card/sos/219/rapturous-moment?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "draw",
        "n": 2
      },
      {
        "k": "mech",
        "a": "c89CopyNextSpell",
        "n": 1
      }
    ]
  },
  "c89_vision_spectral_synthezoid": {
    "id": "c89_vision_spectral_synthezoid",
    "rulesKey": "c89_vision_spectral_synthezoid",
    "name": "Vision, Spectral Synthezoid",
    "cost": "6MM",
    "el": "M",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": true,
    "sub": "Robot Hero",
    "types": [
      "Robot",
      "Hero"
    ],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "flying"
    ],
    "tx": "Flying\nOnce during each of your turns, you may cast a noncreature or Robot spell from your hand without paying its mana cost.",
    "oracle": "Flying\nOnce during each of your turns, you may cast a noncreature or Robot spell from your hand without paying its mana cost.",
    "faceImage": "art/cards/c2-storm-089/msc-644.webp",
    "img": "art/cards/c2-storm-089/msc-644.webp",
    "art": "art/cards/c2-storm-089/msc-644.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "644"
    },
    "oracleId": "1a44261a-2b6a-45dc-91a4-b2eb219ba6fb",
    "scryfallId": "c3da7f82-d2f7-4aaa-b62a-238b3e3e4871",
    "artist": "Aleksi Briclot",
    "sourceUrl": "https://scryfall.com/card/msc/644/vision-spectral-synthezoid?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 2,
    "t": 5
  },
  "c89_cosmic_crucible": {
    "id": "c89_cosmic_crucible",
    "rulesKey": "c89_cosmic_crucible",
    "name": "Cosmic Crucible",
    "cost": "4VM",
    "el": "VM",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "At the beginning of your first main phase, add four mana in any combination of colors.\nWhenever you cast a noncreature spell, you may copy it. You may choose new targets for the copy. Do this only once each turn. (A copy of a permanent spell becomes a token.)",
    "oracle": "At the beginning of your first main phase, add four mana in any combination of colors.\nWhenever you cast a noncreature spell, you may copy it. You may choose new targets for the copy. Do this only once each turn. (A copy of a permanent spell becomes a token.)",
    "faceImage": "art/cards/c2-storm-089/msc-79.webp",
    "img": "art/cards/c2-storm-089/msc-79.webp",
    "art": "art/cards/c2-storm-089/msc-79.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "79"
    },
    "oracleId": "2469c0b7-a045-4733-bf53-28f3fdbe3797",
    "scryfallId": "7436364b-5604-44c8-b539-9b7c3221ccdf",
    "artist": "Mintautas Šukys",
    "sourceUrl": "https://scryfall.com/card/msc/79/cosmic-crucible?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ]
  },
  "c89_wakanda_forever": {
    "id": "c89_wakanda_forever",
    "rulesKey": "c89_wakanda_forever",
    "name": "Wakanda Forever!",
    "cost": "4VV",
    "el": "V",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Reveal the top six cards of your library. You may put a permanent card from among them onto the battlefield with an indestructible counter on it. You may put a permanent card from among them into your hand. Put the rest into your graveyard.",
    "oracle": "Reveal the top six cards of your library. You may put a permanent card from among them onto the battlefield with an indestructible counter on it. You may put a permanent card from among them into your hand. Put the rest into your graveyard.",
    "faceImage": "art/cards/c2-storm-089/msc-388.webp",
    "img": "art/cards/c2-storm-089/msc-388.webp",
    "art": "art/cards/c2-storm-089/msc-388.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "388"
    },
    "oracleId": "b8add484-8ed1-4a1c-aff9-dec65d60e4b1",
    "scryfallId": "a456d0a8-1328-43ba-9b60-36dc533115b9",
    "artist": "Eli Minaya",
    "sourceUrl": "https://scryfall.com/card/msc/388/wakanda-forever!?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "draw",
        "n": 2
      },
      {
        "k": "pump",
        "w": "own",
        "p": 2,
        "t": 2
      }
    ]
  },
  "c89_craterclaw_colossus": {
    "id": "c89_craterclaw_colossus",
    "rulesKey": "c89_craterclaw_colossus",
    "name": "Craterclaw Colossus",
    "cost": "4FFF",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Beast Construct",
    "types": [
      "Beast",
      "Construct"
    ],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [
      "haste"
    ],
    "tx": "Haste\nWhen this creature enters, creatures you control gain trample and get +X/+0 until end of turn, where X is the number of artifacts you control.",
    "oracle": "Haste\nWhen this creature enters, creatures you control gain trample and get +X/+0 until end of turn, where X is the number of artifacts you control.",
    "faceImage": "art/cards/c2-storm-089/fra-327.webp",
    "img": "art/cards/c2-storm-089/fra-327.webp",
    "art": "art/cards/c2-storm-089/fra-327.webp",
    "faceKind": "official",
    "printing": {
      "set": "FRA",
      "number": "327"
    },
    "oracleId": "71355b51-e70e-47b0-8460-933af3567141",
    "scryfallId": "8733a9a4-c184-46d9-afca-bf9048e2f25c",
    "artist": "Raluca Marinescu",
    "sourceUrl": "https://scryfall.com/card/fra/327/craterclaw-colossus?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 5,
    "t": 5
  },
  "c89_through_the_forest_gate": {
    "id": "c89_through_the_forest_gate",
    "rulesKey": "c89_through_the_forest_gate",
    "name": "Through the Forest Gate",
    "cost": "6VV",
    "el": "V",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Look at the top twenty cards of your library, put any number of land cards from among them onto the battlefield tapped, then shuffle. You gain 8 life.",
    "oracle": "Look at the top twenty cards of your library, put any number of land cards from among them onto the battlefield tapped, then shuffle. You gain 8 life.",
    "faceImage": "art/cards/c2-storm-089/hob-137.webp",
    "img": "art/cards/c2-storm-089/hob-137.webp",
    "art": "art/cards/c2-storm-089/hob-137.webp",
    "faceKind": "official",
    "printing": {
      "set": "HOB",
      "number": "137"
    },
    "oracleId": "acfe54b3-10e3-4fdb-b874-d39fde96c40a",
    "scryfallId": "880adfc8-69cf-4062-a804-e65b6cb6056d",
    "artist": "Leon Tukker",
    "sourceUrl": "https://scryfall.com/card/hob/137/through-the-forest-gate?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "fx": [
      {
        "k": "look",
        "n": 5
      }
    ]
  },
  "c89_face_yourself": {
    "id": "c89_face_yourself",
    "rulesKey": "c89_face_yourself",
    "name": "Face Yourself",
    "cost": "5FF",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "For each creature target player controls, create a token that's a copy of that creature, except it has haste and \"At the beginning of the end step, if you don't control a planeswalker, sacrifice this token.\"",
    "oracle": "For each creature target player controls, create a token that's a copy of that creature, except it has haste and \"At the beginning of the end step, if you don't control a planeswalker, sacrifice this token.\"",
    "faceImage": "art/cards/c2-storm-089/fra-83.webp",
    "img": "art/cards/c2-storm-089/fra-83.webp",
    "art": "art/cards/c2-storm-089/fra-83.webp",
    "faceKind": "official",
    "printing": {
      "set": "FRA",
      "number": "83"
    },
    "oracleId": "3c0fe71c-bee1-41d3-aeb5-1723028eedde",
    "scryfallId": "3ccf8f64-19bd-4fdf-b70a-30a042bacf2f",
    "artist": "Ekaterina Burmak",
    "sourceUrl": "https://scryfall.com/card/fra/83/face-yourself?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "tg": "own",
    "fx": [
      {
        "k": "mech",
        "a": "c89CacklingCounterpart"
      }
    ]
  },
  "c89_crackle_with_power": {
    "id": "c89_crackle_with_power",
    "rulesKey": "c89_crackle_with_power",
    "name": "Crackle with Power",
    "cost": "FF",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Crackle with Power deals five times X damage to each of up to X targets.",
    "oracle": "Crackle with Power deals five times X damage to each of up to X targets.",
    "faceImage": "art/cards/c2-storm-089/sld-2769.webp",
    "img": "art/cards/c2-storm-089/sld-2769.webp",
    "art": "art/cards/c2-storm-089/sld-2769.webp",
    "faceKind": "official",
    "printing": {
      "set": "SLD",
      "number": "2769"
    },
    "oracleId": "273f5483-b67e-4dd6-bba8-c0a047fa34d7",
    "scryfallId": "50032873-9afe-4240-bf9f-e37cb452fd84",
    "artist": "Chris Seaman",
    "sourceUrl": "https://scryfall.com/card/sld/2769/crackle-with-power?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "x": true,
    "tg": "any",
    "fx": [
      {
        "k": "mech",
        "a": "c89CrackleWithPower"
      }
    ]
  },
  "c89_delina_wild_mage": {
    "id": "c89_delina_wild_mage",
    "rulesKey": "c89_delina_wild_mage",
    "name": "Delina, Wild Mage",
    "cost": "3F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Elf Shaman",
    "types": [
      "Elf",
      "Shaman"
    ],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Whenever Delina attacks, choose target creature you control, then roll a d20.\n1—14 | Create a tapped and attacking token that's a copy of that creature, except it's not legendary and it has \"At end of combat, exile this token.\"\n15—20 | Create one of those tokens. You may roll again.",
    "oracle": "Whenever Delina attacks, choose target creature you control, then roll a d20.\n1—14 | Create a tapped and attacking token that's a copy of that creature, except it's not legendary and it has \"At end of combat, exile this token.\"\n15—20 | Create one of those tokens. You may roll again.",
    "faceImage": "art/cards/c2-storm-089/sld-2770.webp",
    "img": "art/cards/c2-storm-089/sld-2770.webp",
    "art": "art/cards/c2-storm-089/sld-2770.webp",
    "faceKind": "official",
    "printing": {
      "set": "SLD",
      "number": "2770"
    },
    "oracleId": "8d57dadb-c689-4691-b331-aba15daf46ff",
    "scryfallId": "bd0b522e-3959-4d84-bb95-40e3dfb63715",
    "artist": "David Robert Hovey",
    "sourceUrl": "https://scryfall.com/card/sld/2770/delina-wild-mage?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 3,
    "t": 2
  },
  "c89_the_dawning_archaic": {
    "id": "c89_the_dawning_archaic",
    "rulesKey": "c89_the_dawning_archaic",
    "name": "The Dawning Archaic",
    "cost": "10",
    "el": "",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Avatar",
    "types": [
      "Avatar"
    ],
    "r": 3,
    "mythic": true,
    "g": "⚡",
    "kw": [
      "reach"
    ],
    "tx": "This spell costs {1} less to cast for each instant and sorcery card in your graveyard.\nReach\nWhenever The Dawning Archaic attacks, you may cast target instant or sorcery card from your graveyard without paying its mana cost. If that spell would be put into your graveyard, exile it instead.",
    "oracle": "This spell costs {1} less to cast for each instant and sorcery card in your graveyard.\nReach\nWhenever The Dawning Archaic attacks, you may cast target instant or sorcery card from your graveyard without paying its mana cost. If that spell would be put into your graveyard, exile it instead.",
    "faceImage": "art/cards/c2-storm-089/sos-1.webp",
    "img": "art/cards/c2-storm-089/sos-1.webp",
    "art": "art/cards/c2-storm-089/sos-1.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "1"
    },
    "oracleId": "a3e10b9b-9349-4b44-a46c-c825293dbd05",
    "scryfallId": "7a451985-37e1-44d8-839b-dc1e88df5c96",
    "artist": "Josu Solano",
    "sourceUrl": "https://scryfall.com/card/sos/1/the-dawning-archaic?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "p": 7,
    "t": 7
  },
  "c89_traumatic_critique": {
    "id": "c89_traumatic_critique",
    "rulesKey": "c89_traumatic_critique",
    "name": "Traumatic Critique",
    "cost": "MF",
    "el": "MF",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚡",
    "kw": [],
    "tx": "Traumatic Critique deals X damage to any target. Draw two cards, then discard a card.",
    "oracle": "Traumatic Critique deals X damage to any target. Draw two cards, then discard a card.",
    "faceImage": "art/cards/c2-storm-089/sos-239.webp",
    "img": "art/cards/c2-storm-089/sos-239.webp",
    "art": "art/cards/c2-storm-089/sos-239.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "239"
    },
    "oracleId": "06c1f8a4-4948-435b-ae98-b1276b57e958",
    "scryfallId": "2a812fa7-4599-4e25-97db-20ffc6bc0b26",
    "artist": "Aaron Miller",
    "sourceUrl": "https://scryfall.com/card/sos/239/traumatic-critique?utm_source=api",
    "set": "C2",
    "exclusive": "character",
    "characterSets": [
      "C2"
    ],
    "x": true,
    "tg": "any",
    "fx": [
      {
        "k": "dmg",
        "w": "t",
        "n": 3
      },
      {
        "k": "draw",
        "n": 1
      }
    ]
  },
  "c89_baleful_strix": {
    "id": "c89_baleful_strix",
    "rulesKey": "c89_baleful_strix",
    "name": "Baleful Strix",
    "cost": "MN",
    "el": "MN",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Bird",
    "types": [
      "Bird"
    ],
    "r": 2,
    "mythic": false,
    "g": "🦾",
    "kw": [
      "deathtouch",
      "flying"
    ],
    "tx": "Flying, deathtouch\nWhen this creature enters, draw a card.",
    "oracle": "Flying, deathtouch\nWhen this creature enters, draw a card.",
    "faceImage": "art/cards/c2-storm-089/fic-318.webp",
    "img": "art/cards/c2-storm-089/fic-318.webp",
    "art": "art/cards/c2-storm-089/fic-318.webp",
    "faceKind": "official",
    "printing": {
      "set": "FIC",
      "number": "318"
    },
    "oracleId": "37688720-03de-4eca-a82d-a0afe8d58adc",
    "scryfallId": "4ae1ec4a-5367-4663-841b-4038ae30a690",
    "artist": "Andrea Tentori Montalto",
    "sourceUrl": "https://scryfall.com/card/fic/318/baleful-strix?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 1,
    "t": 1,
    "etb": [
      {
        "k": "draw",
        "n": 1
      }
    ]
  },
  "c89_thran_dynamo": {
    "id": "c89_thran_dynamo",
    "rulesKey": "c89_thran_dynamo",
    "name": "Thran Dynamo",
    "cost": "4",
    "el": "",
    "type": "artifact",
    "cardTypes": [
      "artifact"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "🦾",
    "kw": [],
    "tx": "{T}: Add {C}{C}{C}.",
    "oracle": "{T}: Add {C}{C}{C}.",
    "faceImage": "art/cards/c2-storm-089/msc-290.webp",
    "img": "art/cards/c2-storm-089/msc-290.webp",
    "art": "art/cards/c2-storm-089/msc-290.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "290"
    },
    "oracleId": "a699c663-8131-4045-9265-a83e86609374",
    "scryfallId": "873d52a8-f10e-4116-8511-bf63aeb2e413",
    "artist": "Tyler Walpole",
    "sourceUrl": "https://scryfall.com/card/msc/290/thran-dynamo?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "manualDeviceMana": true,
    "mech": {
      "deviceMana": {
        "colors": "C",
        "n": 3
      }
    }
  },
  "c89_meteor_golem": {
    "id": "c89_meteor_golem",
    "rulesKey": "c89_meteor_golem",
    "name": "Meteor Golem",
    "cost": "7",
    "el": "",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Golem",
    "types": [
      "Golem"
    ],
    "r": 3,
    "mythic": false,
    "g": "🦾",
    "kw": [],
    "tx": "When this creature enters, destroy target nonland permanent an opponent controls.",
    "oracle": "When this creature enters, destroy target nonland permanent an opponent controls.",
    "faceImage": "art/cards/c2-storm-089/sld-2225.webp",
    "img": "art/cards/c2-storm-089/sld-2225.webp",
    "art": "art/cards/c2-storm-089/sld-2225.webp",
    "faceKind": "official",
    "printing": {
      "set": "SLD",
      "number": "2225"
    },
    "oracleId": "d9f11aa1-9219-42a8-85a9-a8f204160706",
    "scryfallId": "b81e9fd2-a539-4756-8146-b2e8311c095d",
    "artist": "Narendra Bintara Adi",
    "sourceUrl": "https://scryfall.com/card/sld/2225/meteor-golem?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 3,
    "t": 3,
    "tg": "opp_perm",
    "etb": [
      {
        "k": "destroy",
        "w": "t"
      }
    ]
  },
  "c89_noxious_gearhulk": {
    "id": "c89_noxious_gearhulk",
    "rulesKey": "c89_noxious_gearhulk",
    "name": "Noxious Gearhulk",
    "cost": "4NN",
    "el": "N",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Construct",
    "types": [
      "Construct"
    ],
    "r": 3,
    "mythic": true,
    "g": "🦾",
    "kw": [
      "menace"
    ],
    "tx": "Menace\nWhen this creature enters, you may destroy another target creature. If a creature is destroyed this way, you gain life equal to its toughness.",
    "oracle": "Menace\nWhen this creature enters, you may destroy another target creature. If a creature is destroyed this way, you gain life equal to its toughness.",
    "faceImage": "art/cards/c2-storm-089/c21-148.webp",
    "img": "art/cards/c2-storm-089/c21-148.webp",
    "art": "art/cards/c2-storm-089/c21-148.webp",
    "faceKind": "official",
    "printing": {
      "set": "C21",
      "number": "148"
    },
    "oracleId": "a77b5be2-f361-4135-ba25-670a74d268ac",
    "scryfallId": "60d1b650-6c5f-435c-826a-f025d7b796e5",
    "artist": "Lius Lasahido",
    "sourceUrl": "https://scryfall.com/card/c21/148/noxious-gearhulk?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 5,
    "t": 4,
    "tg": "opp",
    "etb": [
      {
        "k": "mech",
        "a": "c89NoxiousGearhulk"
      }
    ]
  },
  "c89_chronomancer": {
    "id": "c89_chronomancer",
    "rulesKey": "c89_chronomancer",
    "name": "Chronomancer",
    "cost": "1N",
    "el": "N",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Necron Wizard",
    "types": [
      "Necron",
      "Wizard"
    ],
    "r": 2,
    "mythic": false,
    "g": "🦾",
    "kw": [
      "flying"
    ],
    "tx": "Flying\nAtomic Transmutation — {1}, {T}, Sacrifice another artifact: Draw a card.\nUnearth {2}{B} ({2}{B}: Return this card from your graveyard to the battlefield. It gains haste. Exile it at the beginning of the next end step or if it would leave the battlefield. Unearth only as a sorcery.)",
    "oracle": "Flying\nAtomic Transmutation — {1}, {T}, Sacrifice another artifact: Draw a card.\nUnearth {2}{B} ({2}{B}: Return this card from your graveyard to the battlefield. It gains haste. Exile it at the beginning of the next end step or if it would leave the battlefield. Unearth only as a sorcery.)",
    "faceImage": "art/cards/c2-storm-089/40k-32.webp",
    "img": "art/cards/c2-storm-089/40k-32.webp",
    "art": "art/cards/c2-storm-089/40k-32.webp",
    "faceKind": "official",
    "printing": {
      "set": "40K",
      "number": "32"
    },
    "oracleId": "9833e3bd-6e7f-41b7-bf7e-ffb74ff17844",
    "scryfallId": "a960acea-3404-4834-9296-d6715add49af",
    "artist": "Alexey Kruglov",
    "sourceUrl": "https://scryfall.com/card/40k/32/chronomancer?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 1,
    "t": 1
  },
  "c89_marionette_apprentice": {
    "id": "c89_marionette_apprentice",
    "rulesKey": "c89_marionette_apprentice",
    "name": "Marionette Apprentice",
    "cost": "1N",
    "el": "N",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Human Artificer",
    "types": [
      "Human",
      "Artificer"
    ],
    "r": 1,
    "mythic": false,
    "g": "🦾",
    "kw": [],
    "tx": "Fabricate 1 (When this creature enters, put a +1/+1 counter on it or create a 1/1 colorless Servo artifact creature token.)\nWhenever another creature or artifact you control is put into a graveyard from the battlefield, each opponent loses 1 life.",
    "oracle": "Fabricate 1 (When this creature enters, put a +1/+1 counter on it or create a 1/1 colorless Servo artifact creature token.)\nWhenever another creature or artifact you control is put into a graveyard from the battlefield, each opponent loses 1 life.",
    "faceImage": "art/cards/c2-storm-089/mh3-100.webp",
    "img": "art/cards/c2-storm-089/mh3-100.webp",
    "art": "art/cards/c2-storm-089/mh3-100.webp",
    "faceKind": "official",
    "printing": {
      "set": "MH3",
      "number": "100"
    },
    "oracleId": "726d9d2c-736a-4852-9938-a0f50d8fd89f",
    "scryfallId": "d16f8670-f038-400a-83e7-a53a7f8c47ac",
    "artist": "Steve Ellis",
    "sourceUrl": "https://scryfall.com/card/mh3/100/marionette-apprentice?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 1,
    "t": 2,
    "etb": [
      {
        "k": "mech",
        "a": "c89CreateServo",
        "n": 1
      }
    ],
    "mech": {
      "c89Marionette": true
    }
  },
  "c89_golbez_crystal_collector": {
    "id": "c89_golbez_crystal_collector",
    "rulesKey": "c89_golbez_crystal_collector",
    "name": "Golbez, Crystal Collector",
    "cost": "MN",
    "el": "MN",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Human Wizard",
    "types": [
      "Human",
      "Wizard"
    ],
    "r": 2,
    "mythic": false,
    "g": "🦾",
    "kw": [],
    "tx": "Whenever an artifact you control enters, surveil 1.\nAt the beginning of your end step, if you control four or more artifacts, return target creature card from your graveyard to your hand. Then if you control eight or more artifacts, each opponent loses life equal to that card's power.",
    "oracle": "Whenever an artifact you control enters, surveil 1.\nAt the beginning of your end step, if you control four or more artifacts, return target creature card from your graveyard to your hand. Then if you control eight or more artifacts, each opponent loses life equal to that card's power.",
    "faceImage": "art/cards/c2-storm-089/fin-225.webp",
    "img": "art/cards/c2-storm-089/fin-225.webp",
    "art": "art/cards/c2-storm-089/fin-225.webp",
    "faceKind": "official",
    "printing": {
      "set": "FIN",
      "number": "225"
    },
    "oracleId": "533d5bf9-0912-451f-a3f4-3842b0a75b1d",
    "scryfallId": "849f5716-7211-4e93-a220-f88d49f937f4",
    "artist": "Bachzim",
    "sourceUrl": "https://scryfall.com/card/fin/225/golbez-crystal-collector?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 1,
    "t": 4
  },
  "c89_umbral_collar_zealot": {
    "id": "c89_umbral_collar_zealot",
    "rulesKey": "c89_umbral_collar_zealot",
    "name": "Umbral Collar Zealot",
    "cost": "1N",
    "el": "N",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Human Cleric",
    "types": [
      "Human",
      "Cleric"
    ],
    "r": 1,
    "mythic": false,
    "g": "🦾",
    "kw": [],
    "tx": "Sacrifice another creature or artifact: Surveil 1. (Look at the top card of your library. You may put it into your graveyard.)",
    "oracle": "Sacrifice another creature or artifact: Surveil 1. (Look at the top card of your library. You may put it into your graveyard.)",
    "faceImage": "art/cards/c2-storm-089/eoe-123.webp",
    "img": "art/cards/c2-storm-089/eoe-123.webp",
    "art": "art/cards/c2-storm-089/eoe-123.webp",
    "faceKind": "official",
    "printing": {
      "set": "EOE",
      "number": "123"
    },
    "oracleId": "12db6263-75c2-442f-a1a5-7af7915f8f9f",
    "scryfallId": "bbcc1d84-9772-475d-924a-75bb54c9bc20",
    "artist": "Dmitry Burmak",
    "sourceUrl": "https://scryfall.com/card/eoe/123/umbral-collar-zealot?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 3,
    "t": 2
  },
  "c89_obsessive_pursuit": {
    "id": "c89_obsessive_pursuit",
    "rulesKey": "c89_obsessive_pursuit",
    "name": "Obsessive Pursuit",
    "cost": "1N",
    "el": "N",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "🦾",
    "kw": [],
    "tx": "When this enchantment enters and at the beginning of your upkeep, you lose 1 life and create a Clue token. (It's an artifact with \"{2}, Sacrifice this token: Draw a card.\")\nWhenever you attack, put X +1/+1 counters on target attacking creature, where X is the number of permanents you've sacrificed this turn. If X is three or more, that creature gains lifelink until end of turn.",
    "oracle": "When this enchantment enters and at the beginning of your upkeep, you lose 1 life and create a Clue token. (It's an artifact with \"{2}, Sacrifice this token: Draw a card.\")\nWhenever you attack, put X +1/+1 counters on target attacking creature, where X is the number of permanents you've sacrificed this turn. If X is three or more, that creature gains lifelink until end of turn.",
    "faceImage": "art/cards/c2-storm-089/tla-112.webp",
    "img": "art/cards/c2-storm-089/tla-112.webp",
    "art": "art/cards/c2-storm-089/tla-112.webp",
    "faceKind": "official",
    "printing": {
      "set": "TLA",
      "number": "112"
    },
    "oracleId": "7e7abb44-47b0-4d80-b8a1-36f0c1032aa3",
    "scryfallId": "e837e29c-d241-43c8-8f45-05056e082b60",
    "artist": "Ichiko Milk Tei",
    "sourceUrl": "https://scryfall.com/card/tla/112/obsessive-pursuit?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ]
  },
  "c89_phoenix_fleet_airship": {
    "id": "c89_phoenix_fleet_airship",
    "rulesKey": "c89_phoenix_fleet_airship",
    "name": "Phoenix Fleet Airship",
    "cost": "2NN",
    "el": "N",
    "type": "artifact",
    "cardTypes": [
      "artifact"
    ],
    "legendary": false,
    "sub": "Vehicle",
    "types": [
      "Vehicle"
    ],
    "r": 3,
    "mythic": false,
    "g": "🦾",
    "kw": [
      "flying"
    ],
    "tx": "Flying\nAt the beginning of your end step, if you sacrificed a permanent this turn, create a token that's a copy of this Vehicle.\nAs long as you control eight or more permanents named Phoenix Fleet Airship, this Vehicle is an artifact creature.\nCrew 1",
    "oracle": "Flying\nAt the beginning of your end step, if you sacrificed a permanent this turn, create a token that's a copy of this Vehicle.\nAs long as you control eight or more permanents named Phoenix Fleet Airship, this Vehicle is an artifact creature.\nCrew 1",
    "faceImage": "art/cards/c2-storm-089/tla-114.webp",
    "img": "art/cards/c2-storm-089/tla-114.webp",
    "art": "art/cards/c2-storm-089/tla-114.webp",
    "faceKind": "official",
    "printing": {
      "set": "TLA",
      "number": "114"
    },
    "oracleId": "6ffe71c0-acb5-4ba9-8c2f-719330e1ea69",
    "scryfallId": "b51d3259-c41c-4f64-9666-0a9e676c812f",
    "artist": "Thanh Tuấn",
    "sourceUrl": "https://scryfall.com/card/tla/114/phoenix-fleet-airship?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ]
  },
  "c89_tony_stark": {
    "id": "c89_tony_stark",
    "rulesKey": "c89_tony_stark",
    "name": "Tony Stark",
    "cost": "1M",
    "el": "M",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Human Artificer Hero",
    "types": [
      "Human",
      "Artificer",
      "Hero"
    ],
    "r": 3,
    "mythic": false,
    "g": "🦾",
    "kw": [
      "flying",
      "haste"
    ],
    "tx": "{1}, {T}: Look at the top four cards of your library. You may reveal an artifact card from among them and put it into your hand. Put the rest on the bottom of your library in a random order.\n{4}{U}{R}: Transform Tony Stark. Activate only as a sorcery.",
    "oracle": "{1}, {T}: Look at the top four cards of your library. You may reveal an artifact card from among them and put it into your hand. Put the rest on the bottom of your library in a random order.\n{4}{U}{R}: Transform Tony Stark. Activate only as a sorcery.",
    "faceImage": "art/cards/c2-storm-089/msh-80.webp",
    "img": "art/cards/c2-storm-089/msh-80.webp",
    "art": "art/cards/c2-storm-089/msh-80.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "80"
    },
    "oracleId": "4a46ea59-6c5d-4bed-9951-b5590f9a1bdb",
    "scryfallId": "4cea42fd-035e-4b8f-8b1d-ff363b694f14",
    "artist": "Alexander Lozano",
    "sourceUrl": "https://scryfall.com/card/msh/80/tony-stark-the-invincible-iron-man?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "displayName": "Tony Stark // The Invincible Iron Man",
    "p": 1,
    "t": 3,
    "backId": "c89_tony_stark__b",
    "etb": [
      {
        "k": "mech",
        "a": "c89CreateTreasure",
        "n": 1
      }
    ],
    "col": {
      "abilities": [
        {
          "label": "Transformar en The Invincible Iron Man",
          "cost": "3MF",
          "sorcery": true,
          "ops": [
            {
              "k": "mech",
              "a": "c89TransformSelf",
              "to": "c89_tony_stark__b"
            }
          ]
        }
      ]
    },
    "mech": {
      "c89TonyStark": true
    }
  },
  "c89_tony_stark__b": {
    "id": "c89_tony_stark__b",
    "rulesKey": "c89_tony_stark__b",
    "backOf": "c89_tony_stark",
    "name": "The Invincible Iron Man",
    "cost": "1M",
    "el": "M",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": true,
    "sub": "Human Hero",
    "types": [
      "Human",
      "Hero"
    ],
    "p": 5,
    "t": 5,
    "r": 0,
    "g": "🦾",
    "kw": [
      "flying",
      "haste"
    ],
    "tx": "Flying, haste\nAt the beginning of combat on your turn, you may put an artifact card from your hand onto the battlefield. If it's an Equipment, attach it to The Invincible Iron Man.",
    "oracle": "Flying, haste\nAt the beginning of combat on your turn, you may put an artifact card from your hand onto the battlefield. If it's an Equipment, attach it to The Invincible Iron Man.",
    "faceImage": "art/cards/c2-storm-089/msh-80-back.webp",
    "img": "art/cards/c2-storm-089/msh-80-back.webp",
    "art": "art/cards/c2-storm-089/msh-80-back.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "80"
    },
    "scryfallId": "4cea42fd-035e-4b8f-8b1d-ff363b694f14",
    "artist": "Alexander Lozano",
    "sourceUrl": "https://scryfall.com/card/msh/80/tony-stark-the-invincible-iron-man?utm_source=api"
  },
  "c89_scientist_supreme_of_a_i_m": {
    "id": "c89_scientist_supreme_of_a_i_m",
    "rulesKey": "c89_scientist_supreme_of_a_i_m",
    "name": "Scientist Supreme of A.I.M.",
    "cost": "MN",
    "el": "MN",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Human Scientist Villain",
    "types": [
      "Human",
      "Scientist",
      "Villain"
    ],
    "r": 2,
    "mythic": false,
    "g": "🦾",
    "kw": [],
    "tx": "Pay 2 life: Copy target activated or triggered ability you control from an artifact source. You may choose new targets for the copy. Activate only during your turn and only once each turn. (Mana abilities can't be targeted.)",
    "oracle": "Pay 2 life: Copy target activated or triggered ability you control from an artifact source. You may choose new targets for the copy. Activate only during your turn and only once each turn. (Mana abilities can't be targeted.)",
    "faceImage": "art/cards/c2-storm-089/msh-225.webp",
    "img": "art/cards/c2-storm-089/msh-225.webp",
    "art": "art/cards/c2-storm-089/msh-225.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "225"
    },
    "oracleId": "c09c424b-6aba-4190-9f55-f0307d746386",
    "scryfallId": "0473a990-88c4-4921-a492-377d9171318a",
    "artist": "Gal Or",
    "sourceUrl": "https://scryfall.com/card/msh/225/scientist-supreme-of-aim?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 2,
    "t": 2
  },
  "c89_szarekh_the_silent_king": {
    "id": "c89_szarekh_the_silent_king",
    "rulesKey": "c89_szarekh_the_silent_king",
    "name": "Szarekh, the Silent King",
    "cost": "1NNN",
    "el": "N",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": true,
    "sub": "Necron",
    "types": [
      "Necron"
    ],
    "r": 3,
    "mythic": false,
    "g": "🦾",
    "kw": [
      "flying"
    ],
    "tx": "Flying\nMy Will Be Done — Whenever Szarekh attacks, mill three cards. You may put an artifact creature card or Vehicle card from among the cards milled this way into your hand.",
    "oracle": "Flying\nMy Will Be Done — Whenever Szarekh attacks, mill three cards. You may put an artifact creature card or Vehicle card from among the cards milled this way into your hand.",
    "faceImage": "art/cards/c2-storm-089/40k-170.webp",
    "img": "art/cards/c2-storm-089/40k-170.webp",
    "art": "art/cards/c2-storm-089/40k-170.webp",
    "faceKind": "official",
    "printing": {
      "set": "40K",
      "number": "170"
    },
    "oracleId": "9a63f950-2e8a-4617-896c-1d0af538dbc7",
    "scryfallId": "12a3400d-7a8b-4bae-9a4f-c9a1bc741e68",
    "artist": "Anton Solovianchyk",
    "sourceUrl": "https://scryfall.com/card/40k/170/szarekh-the-silent-king?utm_source=api",
    "set": "C3",
    "exclusive": "character",
    "characterSets": [
      "C3"
    ],
    "p": 3,
    "t": 4
  },
  "c89_brudiclad_telchor_engineer": {
    "id": "c89_brudiclad_telchor_engineer",
    "rulesKey": "c89_brudiclad_telchor_engineer",
    "name": "Brudiclad, Telchor Engineer",
    "cost": "4MF",
    "el": "MF",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": true,
    "sub": "Phyrexian Artificer",
    "types": [
      "Phyrexian",
      "Artificer"
    ],
    "r": 3,
    "mythic": true,
    "g": "⚙️",
    "kw": [],
    "tx": "Creature tokens you control have haste.\nAt the beginning of combat on your turn, create a 2/1 blue Phyrexian Myr artifact creature token. Then you may choose a token you control. If you do, each other token you control becomes a copy of that token.",
    "oracle": "Creature tokens you control have haste.\nAt the beginning of combat on your turn, create a 2/1 blue Phyrexian Myr artifact creature token. Then you may choose a token you control. If you do, each other token you control becomes a copy of that token.",
    "faceImage": "art/cards/c2-storm-089/m3c-257.webp",
    "img": "art/cards/c2-storm-089/m3c-257.webp",
    "art": "art/cards/c2-storm-089/m3c-257.webp",
    "faceKind": "official",
    "printing": {
      "set": "M3C",
      "number": "257"
    },
    "oracleId": "a7ac5d98-805e-4212-be94-333a0c0c44a7",
    "scryfallId": "c08f6c5d-f582-4628-b8e9-b6e93008fd11",
    "artist": "Daarken",
    "sourceUrl": "https://scryfall.com/card/m3c/257/brudiclad-telchor-engineer?utm_source=api",
    "set": "C4",
    "exclusive": "character",
    "characterSets": [
      "C4"
    ],
    "p": 4,
    "t": 4,
    "mech": {
      "c89Brudiclad": true
    }
  },
  "c89_idol_of_oblivion": {
    "id": "c89_idol_of_oblivion",
    "rulesKey": "c89_idol_of_oblivion",
    "name": "Idol of Oblivion",
    "cost": "2",
    "el": "",
    "type": "artifact",
    "cardTypes": [
      "artifact"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚙️",
    "kw": [],
    "tx": "{T}: Draw a card. Activate only if you created a token this turn.\n{8}, {T}, Sacrifice this artifact: Create a 10/10 colorless Eldrazi creature token.",
    "oracle": "{T}: Draw a card. Activate only if you created a token this turn.\n{8}, {T}, Sacrifice this artifact: Create a 10/10 colorless Eldrazi creature token.",
    "faceImage": "art/cards/c2-storm-089/tdc-319.webp",
    "img": "art/cards/c2-storm-089/tdc-319.webp",
    "art": "art/cards/c2-storm-089/tdc-319.webp",
    "faceKind": "official",
    "printing": {
      "set": "TDC",
      "number": "319"
    },
    "oracleId": "c232d974-9c65-4bce-b045-e5a7cc0c62e0",
    "scryfallId": "cbc25725-1485-4d98-abe1-906520f868d8",
    "artist": "Piotr Dura",
    "sourceUrl": "https://scryfall.com/card/tdc/319/idol-of-oblivion?utm_source=api",
    "set": "C4",
    "exclusive": "character",
    "characterSets": [
      "C4"
    ],
    "mech": {
      "abilities": [
        {
          "label": "Girar: Roba 1 carta (si creaste ficha)",
          "cost": "",
          "tap": true,
          "ops": [
            {
              "k": "draw",
              "n": 1
            }
          ]
        }
      ]
    }
  },
  "c89_kuldotha_rebirth": {
    "id": "c89_kuldotha_rebirth",
    "rulesKey": "c89_kuldotha_rebirth",
    "name": "Kuldotha Rebirth",
    "cost": "F",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "⚙️",
    "kw": [],
    "tx": "As an additional cost to cast this spell, sacrifice an artifact.\nCreate three 1/1 red Goblin creature tokens.",
    "oracle": "As an additional cost to cast this spell, sacrifice an artifact.\nCreate three 1/1 red Goblin creature tokens.",
    "faceImage": "art/cards/c2-storm-089/plst-SOM-96.webp",
    "img": "art/cards/c2-storm-089/plst-SOM-96.webp",
    "art": "art/cards/c2-storm-089/plst-SOM-96.webp",
    "faceKind": "official",
    "printing": {
      "set": "PLST",
      "number": "SOM-96"
    },
    "oracleId": "f3e28778-0149-4dbd-badb-ba5aeacacd76",
    "scryfallId": "1c7930aa-9556-487a-9e37-78c722dfb4bc",
    "artist": "Goran Josic",
    "sourceUrl": "https://scryfall.com/card/plst/SOM-96/kuldotha-rebirth?utm_source=api",
    "set": "C4",
    "exclusive": "character",
    "characterSets": [
      "C4"
    ],
    "fx": [
      {
        "k": "mech",
        "a": "c89KuldothaRebirth"
      }
    ]
  },
  "c89_gleeful_demolition": {
    "id": "c89_gleeful_demolition",
    "rulesKey": "c89_gleeful_demolition",
    "name": "Gleeful Demolition",
    "cost": "F",
    "el": "F",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "⚙️",
    "kw": [],
    "tx": "Destroy target artifact. If you controlled that artifact, create three 1/1 red Phyrexian Goblin creature tokens.",
    "oracle": "Destroy target artifact. If you controlled that artifact, create three 1/1 red Phyrexian Goblin creature tokens.",
    "faceImage": "art/cards/c2-storm-089/sch-36.webp",
    "img": "art/cards/c2-storm-089/sch-36.webp",
    "art": "art/cards/c2-storm-089/sch-36.webp",
    "faceKind": "official",
    "printing": {
      "set": "SCH",
      "number": "36"
    },
    "oracleId": "66465bc1-4a34-4951-be53-57f90002976a",
    "scryfallId": "9f30a6a5-e8b3-403a-bfe1-1f78d45e392e",
    "artist": "Vincent Proce",
    "sourceUrl": "https://scryfall.com/card/sch/36/gleeful-demolition?utm_source=api",
    "set": "C4",
    "exclusive": "character",
    "characterSets": [
      "C4"
    ],
    "tg": "artifact",
    "fx": [
      {
        "k": "mech",
        "a": "c89GleefulDemolition"
      }
    ]
  },
  "c89_molten_gatekeeper": {
    "id": "c89_molten_gatekeeper",
    "rulesKey": "c89_molten_gatekeeper",
    "name": "Molten Gatekeeper",
    "cost": "2F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Golem",
    "types": [
      "Golem"
    ],
    "r": 1,
    "mythic": false,
    "g": "⚙️",
    "kw": [],
    "tx": "Whenever another creature you control enters, this creature deals 1 damage to each opponent.\nUnearth {R} ({R}: Return this card from your graveyard to the battlefield. It gains haste. Exile it at the beginning of the next end step or if it would leave the battlefield. Unearth only as a sorcery.)",
    "oracle": "Whenever another creature you control enters, this creature deals 1 damage to each opponent.\nUnearth {R} ({R}: Return this card from your graveyard to the battlefield. It gains haste. Exile it at the beginning of the next end step or if it would leave the battlefield. Unearth only as a sorcery.)",
    "faceImage": "art/cards/c2-storm-089/mh3-128.webp",
    "img": "art/cards/c2-storm-089/mh3-128.webp",
    "art": "art/cards/c2-storm-089/mh3-128.webp",
    "faceKind": "official",
    "printing": {
      "set": "MH3",
      "number": "128"
    },
    "oracleId": "90fdfba8-f29e-44f9-91d2-7bf3c458a9c1",
    "scryfallId": "9f5ba065-2806-4e99-a330-168cfe76250f",
    "artist": "Joe Slucher",
    "sourceUrl": "https://scryfall.com/card/mh3/128/molten-gatekeeper?utm_source=api",
    "set": "C4",
    "exclusive": "character",
    "characterSets": [
      "C4"
    ],
    "p": 2,
    "t": 3,
    "allyEtb": {
      "f": {
        "other": true
      },
      "ops": [
        {
          "k": "dmg",
          "w": "opp",
          "n": 1
        }
      ]
    }
  }
};

  for (const [id, def] of Object.entries(NEW_CARDS)) {
    C[id] = Object.assign({}, C[id] || {}, def);
    if (MR.CARD_FACES && def.faceImage) MR.CARD_FACES[id] = def.faceImage;
  }

  function configurePack(packId, cfg, cList, uList, rList, mList) {
    const all50 = cList.concat(uList, rList, mList).filter(id => !!C[id]);
    const rarities = {};
    const lvl = { C: 1, U: 2, R: 3, M: 3 };
    for (const id of cList) if (C[id]) rarities[id] = 'C';
    for (const id of uList) if (C[id]) rarities[id] = 'U';
    for (const id of rList) if (C[id]) rarities[id] = 'R';
    for (const id of mList) if (C[id]) rarities[id] = 'M';

    // Sincronizar rareza base de las cartas del sobre para cumplir slots de MR.validate()
    for (const [id, code] of Object.entries(rarities)) {
      if (!C[id]) continue;
      C[id].r = lvl[code];
      C[id].mythic = (code === 'M');
      const tag = packId.toUpperCase();
      C[id].characterSets = Array.isArray(C[id].characterSets) ? C[id].characterSets.slice() : [];
      if (!C[id].characterSets.includes(tag)) C[id].characterSets.push(tag);
    }

    MR.PACKS = MR.PACKS || {};
    const prev = MR.PACKS[packId] || {};
    MR.PACKS[packId] = Object.assign({}, prev, cfg, {
      id: packId,
      code: packId.toUpperCase(),
      size: 8,
      price: (MR.ECONOMY && MR.ECONOMY.packPrice) || prev.price || 28,
      personal: true,
      type: 'character',
      exclusive: true,
      sub: 'Sobre de personaje · 50 cartas',
      b1Printings: all50,
      common: cList.concat(uList).filter(id => !!C[id]),
      rare: rList.concat(mList).filter(id => !!C[id]),
      rarities,
      names: all50.map(id => (C[id] && C[id].name) || id),
      slots: [['common', 5], ['uncommon', 2], ['premium', 1]],
      mythicWeight: 0.5
    });
  }

  configurePack("c2", {"name": "C2 · Storm", "g": "⚡", "el": "MFV", "img": "art/packs/c2.webp", "coverImage": "art/packs/c2.webp", "characterCardId": "c89_storm_force_of_nature"}, ["c89_pink_horror", "c89_renegade_bull", "mox41_rain_of_riches", "mox41_rionya_fire_dancer", "c7_040", "c89_delina_wild_mage", "c89_gogo_mysterious_mime", "c89_repeated_reverberation", "c89_resonating_lute", "c89_rite_of_replication", "c89_cackling_counterpart", "c89_reverberate", "c89_traumatic_critique", "mox41_flashback", "c89_rapturous_moment", "b1_soc_255"], ["c35_cavern_hoard_dragon", "c24_010", "c89_through_the_forest_gate", "c89_vision_spectral_synthezoid", "c89_brass_s_bounty", "c89_face_yourself", "c89_genesis_ultimatum", "c89_zaffai_and_the_tempests", "c24_001", "c89_cosmic_crucible", "c89_full_throttle", "c89_surge_to_victory", "c89_thousand_year_storm", "c89_torrential_gearhulk", "c89_trumpeting_carnosaur", "c89_wakanda_forever", "c24_009", "c89_double_vision", "c89_goldlust_triad", "c89_isengard_unleashed"], ["c89_craterclaw_colossus", "c89_fury_of_the_horde", "c89_prismari_the_inspiration", "c89_quandrix_the_proof", "c89_goldspan_dragon", "c89_galazeth_prismari", "c89_rootha_mastering_the_moment", "c89_storm_king_s_thunder", "c89_crackle_with_power", "c89_furygale_flocking"], ["c89_storm_force_of_nature", "c89_the_dawning_archaic", "c24_022", "c89_aurora_awakener"]);
  configurePack("c3", {"name": "C3 · Iron Man", "g": "🦾", "el": "MNF", "img": "art/packs/c3.webp", "coverImage": "art/packs/c3.webp", "characterCardId": "c24_025"}, ["c24_006", "c24_070", "c89_thran_dynamo", "b1_mh3_298", "c24_004", "c24_021", "c24_047", "c24_069", "c24_016", "c24_041", "c89_marionette_apprentice", "c89_umbral_collar_zealot", "c24_049", "c24_018", "c24_052", "c24_055"], ["b1_eoc_69", "c24_073", "c24_003", "c24_023", "c24_033", "c24_034", "c24_037", "c24_072", "c24_075", "c24_076", "b1_tla_64", "c24_014", "c24_029", "c24_038", "c24_077", "c89_baleful_strix", "c89_chronomancer", "c89_golbez_crystal_collector", "c89_obsessive_pursuit", "c89_scientist_supreme_of_a_i_m"], ["c89_phoenix_fleet_airship", "c89_szarekh_the_silent_king", "c24_074", "c89_tony_stark", "c24_028", "c24_019", "c24_011", "c24_048", "c24_035", "c89_meteor_golem"], ["c24_025", "c24_026", "c24_036", "c89_noxious_gearhulk"]);
  configurePack("c4", {"name": "C4 · Da Vinci", "g": "⚙️", "el": "MF", "img": "art/packs/c4.webp", "coverImage": "art/packs/c4.webp", "characterCardId": "c24_088"}, ["c24_051", "c24_085", "b3_azul_05", "c24_024", "col_fra_275", "c24_080", "c24_091", "b3_azul_rojo_09", "c24_045", "c24_061", "c24_064", "c89_molten_gatekeeper", "c24_017", "c24_042", "c24_062", "c89_kuldotha_rebirth"], ["c24_015", "c24_031", "c24_054", "c24_056", "c24_065", "c24_087", "c24_093", "c24_096", "c24_097", "c24_102", "c24_007", "c24_063", "c24_066", "c24_068", "c24_094", "c89_idol_of_oblivion", "c24_027", "c24_067", "c24_071", "c89_gleeful_demolition"], ["c24_032", "c24_012", "c24_086", "c24_090", "b3_azul_09", "c24_002", "c24_008", "c24_057", "c24_059", "c24_081"], ["c24_088", "c89_brudiclad_telchor_engineer", "b1_mkc_109", "c24_082"]);

  // 1. Retirar a Ultron como personaje jugable y como rival (se conserva su carta c24_074 para compatibilidad)
  if (MR.CHARACTERS) delete MR.CHARACTERS.ultron;
  if (MR.STARTERS) delete MR.STARTERS.ultron;
  if (MR.FOES && typeof MR.FOES === 'object') delete MR.FOES.ultron;
  if (MR.CHAR_LAND_SETS) delete MR.CHAR_LAND_SETS.ultron;
  if (Array.isArray(MR.ACTS)) {
    for (const act of MR.ACTS) {
      if (!act) continue;
      for (const k of ['foes', 'elites', 'bosses', 'pool', 'enemies']) {
        if (Array.isArray(act[k])) act[k] = act[k].filter(x => x !== 'ultron');
      }
      if (act.boss === 'ultron') act.boss = 'doom';
    }
  }
  if (Array.isArray(MR.BOSSES)) {
    for (let i = 0; i < MR.BOSSES.length; i++) {
      if (Array.isArray(MR.BOSSES[i])) MR.BOSSES[i] = MR.BOSSES[i].filter(x => x !== 'ultron');
    }
  }

  // 2. Reasignar a Iron Man al sobre C3 (conservando su retrato e imagen base de C3)
  for (const obj of [MR.CHARACTERS && MR.CHARACTERS.ironman, MR.STARTERS && MR.STARTERS.ironman]) {
    if (!obj) continue;
    obj.el = 'MNF';
    obj.pack = 'c3';
    obj.startPacks = ['c3', 'c3'];
    obj.characterCardId = "c24_025";
    obj.featured = "c24_025";
    obj.signature = ["c24_025"];
  }

  // 3. Mantener a Da Vinci en C4 con su carta distintiva actualizada
  for (const obj of [MR.CHARACTERS && MR.CHARACTERS.davinci, MR.STARTERS && MR.STARTERS.davinci]) {
    if (!obj) continue;
    obj.el = 'MF';
    obj.pack = 'c4';
    obj.startPacks = ['c4', 'c4'];
    obj.characterCardId = "c24_088";
    obj.featured = "c24_088";
    obj.signature = ["c24_088"];
  }

  // 4. Registrar a Storm (C2) SOLO como personaje jugable (NO en MR.FOES ni MR.ACTS)
  if (MR.CHAR_LAND_SETS) MR.CHAR_LAND_SETS.storm = 'msh';
  const STORM_DECK = [["c89_storm_force_of_nature", 1], ["c89_pink_horror", 1], ["c89_renegade_bull", 1], ["mox41_rain_of_riches", 1], ["mox41_rionya_fire_dancer", 1], ["c7_040", 1], ["c89_delina_wild_mage", 1], ["c89_gogo_mysterious_mime", 1], ["c89_repeated_reverberation", 1], ["c89_resonating_lute", 1], ["c89_rite_of_replication", 1], ["c89_cackling_counterpart", 1], ["land_msh_M", 3], ["land_msh_F", 3], ["land_msh_V", 2]];
  const stormChar = {
    id: 'storm',
    name: 'Storm',
    title: 'Force of Nature',
    sub: 'Sobre C2 · Temur Tormenta y copias',
    path: 'Tormenta, copias de hechizos y furia elemental',
    pitch: 'Desata el poder del clima con Storm, multiplica instantáneos y conjuros con Tormenta y domina el duelo con hechizos explosivos.',
    el: 'MFV',
    g: '⚡',
    img: 'art/portraits/storm.webp',
    portrait: 'art/portraits/storm.webp',
    pack: 'c2',
    startPacks: ['c2', 'c2'],
    featured: "c89_storm_force_of_nature",
    characterCardId: "c89_storm_force_of_nature",
    signatureCardId: "c89_storm_force_of_nature",
    signature: ["c89_storm_force_of_nature"],
    landSet: 'msh',
    basicIds: (MR.basicIdsForChar && MR.basicIdsForChar('storm')) || { M: 'land_msh_M', F: 'land_msh_F', V: 'land_msh_V' },
    deck: STORM_DECK,
    tierLife: [10, 20, 20],
    playable: true,
    noRival: true
  };
  if (MR.CHARACTERS) MR.CHARACTERS.storm = stormChar;
  if (MR.STARTERS) MR.STARTERS.storm = Object.assign({}, stormChar);
  if (MR.registerCharProfiles) {
    MR.registerCharProfiles('storm', [
      {
        id: 'storm',
        name: 'Storm',
        title: 'Force of Nature',
        img: 'art/portraits/storm.webp',
        signatureCardId: "c89_storm_force_of_nature"
      }
    ]);
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
