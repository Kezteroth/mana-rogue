/* v0.2.43 — Sobre C22 y Personaje Jugable: Bruce Banner // The Incredible Hulk (Expedición y Rush; NO rival).
 * Construido siguiendo la Guía Maestra de Cartas MR y Comprehensive Rules (2026-11-06):
 *   - 1 identidad de reglas por Oracle ID (reutiliza 10 cartas existentes del catálogo + 40 identidades nuevas + cara trasera + ficha).
 *   - Distribución de rarezas en C22: 16 Comunes, 20 Infrecuentes, 10 Raras, 4 Míticas (50 cartas exactas).
 *   - Artes oficiales de Scryfall correspondientes al mazo Moxfield 2LKZSrPpUk2HAfo9xyd4Ag.
 */
(function (MR) {
  'use strict';

  const C = MR.CARDS || {};
  const NEW_CARDS = {
  "c22_bruce_banner": {
    "id": "c22_bruce_banner",
    "rulesKey": "c22_bruce_banner",
    "name": "Bruce Banner",
    "displayName": "Bruce Banner // The Incredible Hulk",
    "cost": "M",
    "el": "M",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Humano Científico Héroe",
    "types": [
      "Humano",
      "Científico",
      "Héroe"
    ],
    "p": 1,
    "t": 1,
    "r": 3,
    "mythic": true,
    "g": "🧪",
    "tx": "{X}{X}, {T}: Draw X cards. Activate only as a sorcery.\n{2}{R}{R}{G}{G}: Transform Bruce Banner. Activate only as a sorcery.",
    "oracle": "{X}{X}, {T}: Draw X cards. Activate only as a sorcery.\n{2}{R}{R}{G}{G}: Transform Bruce Banner. Activate only as a sorcery.",
    "faceImage": "art/cards/c22/msh-49.webp",
    "img": "art/cards/c22/msh-49.webp",
    "art": "art/cards/c22/msh-49.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "49"
    },
    "scryfallId": "e0dbbdcf-84e1-494f-8b8c-0a094f603fa9",
    "artist": "Tommy Arnold",
    "sourceUrl": "https://scryfall.com/card/msh/49/bruce-banner-the-incredible-hulk?utm_source=api",
    "backId": "c22_bruce_banner__b",
    "kw": [],
    "col": {
      "abilities": [
        {
          "label": "2, girar: Roba 1 carta (X=1)",
          "cost": "2",
          "tap": true,
          "sorcery": true,
          "ops": [
            {
              "k": "draw",
              "n": 1
            }
          ]
        },
        {
          "label": "2RRGG: Transformar en The Incredible Hulk",
          "cost": "2FFVV",
          "sorcery": true,
          "ops": [
            {
              "k": "mech",
              "a": "c22TransformSelf",
              "to": "c22_bruce_banner__b"
            }
          ]
        }
      ]
    },
    "mech": {
      "c22BruceBanner": true
    }
  },
  "c22_bruce_banner__b": {
    "id": "c22_bruce_banner__b",
    "rulesKey": "c22_bruce_banner__b",
    "backOf": "c22_bruce_banner",
    "name": "The Incredible Hulk",
    "cost": "2FFVV",
    "el": "FV",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Héroe",
    "types": [
      "Gamma",
      "Berserker",
      "Héroe"
    ],
    "p": 8,
    "t": 8,
    "kw": [
      "reach",
      "trample"
    ],
    "mech": {
      "c22HulkEnrage": true
    },
    "r": 0,
    "g": "💚",
    "tx": "Reach, trample\nEnrage — Whenever The Incredible Hulk is dealt damage, put a +1/+1 counter on him. If he's attacking, untap him and there is an additional combat phase after this phase.",
    "oracle": "Reach, trample\nEnrage — Whenever The Incredible Hulk is dealt damage, put a +1/+1 counter on him. If he's attacking, untap him and there is an additional combat phase after this phase.",
    "faceImage": "art/cards/c22/msh-49-back.webp",
    "img": "art/cards/c22/msh-49-back.webp",
    "art": "art/cards/c22/msh-49-back.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "49"
    },
    "scryfallId": "e0dbbdcf-84e1-494f-8b8c-0a094f603fa9",
    "artist": "Tommy Arnold",
    "sourceUrl": "https://scryfall.com/card/msh/49/bruce-banner-the-incredible-hulk?utm_source=api"
  },
  "c22_hardened_scales": {
    "id": "c22_hardened_scales",
    "rulesKey": "c22_hardened_scales",
    "name": "Hardened Scales",
    "cost": "V",
    "el": "V",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "If one or more +1/+1 counters would be put on a creature you control, that many plus one +1/+1 counters are put on it instead.",
    "oracle": "If one or more +1/+1 counters would be put on a creature you control, that many plus one +1/+1 counters are put on it instead.",
    "faceImage": "art/cards/c22/wot-55.webp",
    "img": "art/cards/c22/wot-55.webp",
    "art": "art/cards/c22/wot-55.webp",
    "faceKind": "official",
    "printing": {
      "set": "WOT",
      "number": "55"
    },
    "scryfallId": "d2d1bfab-25b4-474b-bdab-ac18215f1920",
    "artist": "Abigail Larson",
    "sourceUrl": "https://scryfall.com/card/wot/55/hardened-scales?utm_source=api",
    "mech": {
      "c22PlusOneCounter": 1
    }
  },
  "c22_primal_might": {
    "id": "c22_primal_might",
    "rulesKey": "c22_primal_might",
    "name": "Primal Might",
    "cost": "V",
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
    "g": "✦",
    "kw": [],
    "tx": "Target creature you control gets +X/+X until end of turn. Then it fights up to one target creature you don't control. (Each deals damage equal to its power to the other.)",
    "oracle": "Target creature you control gets +X/+X until end of turn. Then it fights up to one target creature you don't control. (Each deals damage equal to its power to the other.)",
    "faceImage": "art/cards/c22/slc-73.webp",
    "img": "art/cards/c22/slc-73.webp",
    "art": "art/cards/c22/slc-73.webp",
    "faceKind": "official",
    "printing": {
      "set": "SLC",
      "number": "73"
    },
    "scryfallId": "39625009-60e0-4605-8cef-9d06378e9c91",
    "artist": "Martin Ansin",
    "sourceUrl": "https://scryfall.com/card/slc/73/primal-might?utm_source=api",
    "tg": "own",
    "fx": [
      {
        "k": "mech",
        "a": "c22PrimalMight"
      }
    ],
    "mech": {
      "x": true
    }
  },
  "c22_universal_automaton": {
    "id": "c22_universal_automaton",
    "rulesKey": "c22_universal_automaton",
    "name": "Universal Automaton",
    "cost": "1",
    "el": "",
    "type": "creature",
    "cardTypes": [
      "creature",
      "artifact"
    ],
    "legendary": false,
    "sub": "Cambiaformas",
    "types": [
      "Cambiaformas"
    ],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Changeling (This card is every creature type.)",
    "oracle": "Changeling (This card is every creature type.)",
    "faceImage": "art/cards/c22/plst-j22-803.webp",
    "img": "art/cards/c22/plst-j22-803.webp",
    "art": "art/cards/c22/plst-j22-803.webp",
    "faceKind": "official",
    "printing": {
      "set": "PLST",
      "number": "J22-803"
    },
    "scryfallId": "bdb05eed-4c00-485d-a519-293a18815324",
    "artist": "Ben Maier",
    "sourceUrl": "https://scryfall.com/card/plst/J22-803/universal-automaton?utm_source=api",
    "p": 1,
    "t": 1,
    "mech": {
      "changeling": true
    }
  },
  "c22_brawn_amadeus_cho": {
    "id": "c22_brawn_amadeus_cho",
    "rulesKey": "c22_brawn_amadeus_cho",
    "name": "Brawn, Amadeus Cho",
    "cost": "1[VM]",
    "el": "MV",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Científico Héroe",
    "types": [
      "Gamma",
      "Científico",
      "Héroe"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "When Brawn enters, draw a card.\nPower-up — {4}{G/U}: Put a +1/+1 counter on Brawn for each card in your hand. (Activate each power-up ability only once. Reduce the cost by his mana cost if he entered this turn.)",
    "oracle": "When Brawn enters, draw a card.\nPower-up — {4}{G/U}: Put a +1/+1 counter on Brawn for each card in your hand. (Activate each power-up ability only once. Reduce the cost by his mana cost if he entered this turn.)",
    "faceImage": "art/cards/c22/msc-567.webp",
    "img": "art/cards/c22/msc-567.webp",
    "art": "art/cards/c22/msc-567.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "567"
    },
    "scryfallId": "813ef553-28f2-46d5-b14b-76ebcbe061d4",
    "artist": "Wisnu Tan",
    "sourceUrl": "https://scryfall.com/card/msc/567/brawn-amadeus-cho?utm_source=api",
    "p": 1,
    "t": 1,
    "etb": [
      {
        "k": "draw",
        "n": 1
      }
    ],
    "col": {
      "abilities": [
        {
          "label": "Power-up · 4[G/U]: +1/+1 por cada carta en mano",
          "cost": "4[VM]",
          "powerup": true,
          "ops": [
            {
              "k": "mech",
              "a": "c22BrawnPowerup"
            }
          ]
        }
      ]
    }
  },
  "c22_hulk_s_thunderclap": {
    "id": "c22_hulk_s_thunderclap",
    "rulesKey": "c22_hulk_s_thunderclap",
    "name": "Hulk's Thunderclap",
    "cost": "1V",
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
    "g": "✦",
    "kw": [],
    "tx": "As an additional cost to cast this spell, you may behold a Gamma creature. (You may choose a Gamma creature you control or reveal a Gamma creature card from your hand.)\nTarget creature you control deals damage equal to its power to another target creature. If this spell's additional cost was paid, destroy target noncreature artifact or noncreature enchantment.",
    "oracle": "As an additional cost to cast this spell, you may behold a Gamma creature. (You may choose a Gamma creature you control or reveal a Gamma creature card from your hand.)\nTarget creature you control deals damage equal to its power to another target creature. If this spell's additional cost was paid, destroy target noncreature artifact or noncreature enchantment.",
    "faceImage": "art/cards/c22/msc-725.webp",
    "img": "art/cards/c22/msc-725.webp",
    "art": "art/cards/c22/msc-725.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "725"
    },
    "scryfallId": "ddd8d212-dc93-4986-9907-c7d37092f68f",
    "artist": "Dan Brereton",
    "sourceUrl": "https://scryfall.com/card/msc/725/hulks-thunderclap?utm_source=api",
    "tg": "own",
    "fx": [
      {
        "k": "mech",
        "a": "c22Thunderclap"
      }
    ]
  },
  "c22_konstrari_charm": {
    "id": "c22_konstrari_charm",
    "rulesKey": "c22_konstrari_charm",
    "name": "Konstrari Charm",
    "cost": "FV",
    "el": "FV",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Choose one —\n• Konstrari Charm deals 6 damage to target creature with flying.\n• Put two +1/+1 counters on target creature. It gains trample until end of turn.\n• Add {C}{C}{C}.",
    "oracle": "Choose one —\n• Konstrari Charm deals 6 damage to target creature with flying.\n• Put two +1/+1 counters on target creature. It gains trample until end of turn.\n• Add {C}{C}{C}.",
    "faceImage": "art/cards/c22/fra-138.webp",
    "img": "art/cards/c22/fra-138.webp",
    "art": "art/cards/c22/fra-138.webp",
    "faceKind": "official",
    "printing": {
      "set": "FRA",
      "number": "138"
    },
    "scryfallId": "7d29dfa1-9582-47bc-8f42-62b611bdcc4e",
    "artist": "Matheus Graef",
    "sourceUrl": "https://scryfall.com/card/fra/138/konstrari-charm?utm_source=api",
    "fx": [
      {
        "k": "col",
        "a": "noop"
      }
    ],
    "col": {
      "modes": [
        {
          "label": "6 daños a criatura con volar",
          "target": "c",
          "score": 12,
          "ops": [
            {
              "k": "mech",
              "a": "c22KonstrariFlyDmg"
            }
          ]
        },
        {
          "label": "+2/+2 en contadores y arrollar",
          "target": "own",
          "score": 11,
          "ops": [
            {
              "k": "ctr",
              "n": 2,
              "w": "t"
            },
            {
              "k": "pump",
              "w": "t",
              "p": 0,
              "t": 0,
              "kw": [
                "trample"
              ]
            }
          ]
        },
        {
          "label": "Agregar {C}{C}{C}",
          "score": 8,
          "ops": [
            {
              "k": "mech",
              "a": "c22AddColorless3"
            }
          ]
        }
      ]
    }
  },
  "c22_moonmist": {
    "id": "c22_moonmist",
    "rulesKey": "c22_moonmist",
    "name": "Moonmist",
    "cost": "1V",
    "el": "V",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures other than Werewolves and Wolves. (Only double-faced cards can be transformed.)",
    "oracle": "Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures other than Werewolves and Wolves. (Only double-faced cards can be transformed.)",
    "faceImage": "art/cards/c22/isd-195.webp",
    "img": "art/cards/c22/isd-195.webp",
    "art": "art/cards/c22/isd-195.webp",
    "faceKind": "official",
    "printing": {
      "set": "ISD",
      "number": "195"
    },
    "scryfallId": "57153c3f-9e55-418c-b67b-36901f29f9c1",
    "artist": "Ryan Yee",
    "sourceUrl": "https://scryfall.com/card/isd/195/moonmist?utm_source=api",
    "fx": [
      {
        "k": "mech",
        "a": "c22Moonmist"
      }
    ]
  },
  "c22_branching_evolution": {
    "id": "c22_branching_evolution",
    "rulesKey": "c22_branching_evolution",
    "name": "Branching Evolution",
    "cost": "2V",
    "el": "V",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "If one or more +1/+1 counters would be put on a creature you control, twice that many +1/+1 counters are put on that creature instead.",
    "oracle": "If one or more +1/+1 counters would be put on a creature you control, twice that many +1/+1 counters are put on that creature instead.",
    "faceImage": "art/cards/c22/mh3-285.webp",
    "img": "art/cards/c22/mh3-285.webp",
    "art": "art/cards/c22/mh3-285.webp",
    "faceKind": "official",
    "printing": {
      "set": "MH3",
      "number": "285"
    },
    "scryfallId": "c0f1a736-8b12-4f58-a031-bf1733f65c51",
    "artist": "Lucas Graciano",
    "sourceUrl": "https://scryfall.com/card/mh3/285/branching-evolution?utm_source=api",
    "mech": {
      "c22DoubleCounter": true
    }
  },
  "c22_epic_fight": {
    "id": "c22_epic_fight",
    "rulesKey": "c22_epic_fight",
    "name": "Epic Fight",
    "cost": "2V",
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
    "g": "✦",
    "kw": [],
    "tx": "Choose one or both —\n• Double target creature's power and toughness until end of turn.\n• Target creature you control fights target creature an opponent controls.",
    "oracle": "Choose one or both —\n• Double target creature's power and toughness until end of turn.\n• Target creature you control fights target creature an opponent controls.",
    "faceImage": "art/cards/c22/msh-166.webp",
    "img": "art/cards/c22/msh-166.webp",
    "art": "art/cards/c22/msh-166.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "166"
    },
    "scryfallId": "d521b80b-4b0b-4d69-bd95-4c83feaf2145",
    "artist": "Wei Guan",
    "sourceUrl": "https://scryfall.com/card/msh/166/epic-fight?utm_source=api",
    "fx": [
      {
        "k": "col",
        "a": "noop"
      }
    ],
    "col": {
      "modes": [
        {
          "label": "Doblar F/R de criatura propia",
          "target": "own",
          "score": 10,
          "ops": [
            {
              "k": "mech",
              "a": "c22DoubleTargetPT"
            }
          ]
        },
        {
          "label": "Doblar F/R y luchar contra criatura rival",
          "target": "own",
          "score": 13,
          "ops": [
            {
              "k": "mech",
              "a": "c22EpicFightBoth"
            }
          ]
        }
      ]
    }
  },
  "c22_gamma_grotesque": {
    "id": "c22_gamma_grotesque",
    "rulesKey": "c22_gamma_grotesque",
    "name": "Gamma Grotesque",
    "cost": "2V",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": false,
    "sub": "Gamma Horror Villano",
    "types": [
      "Gamma",
      "Horror",
      "Villano"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [
      "vigilance"
    ],
    "tx": "Vigilance (Attacking doesn't cause this creature to tap.)\nPower-up — {4}{G}{G}: Put three +1/+1 counters on this creature. Then draw a card for each creature you control with a counter on it. (Activate each power-up ability only once. Reduce the cost by its mana cost if it entered this turn.)",
    "oracle": "Vigilance (Attacking doesn't cause this creature to tap.)\nPower-up — {4}{G}{G}: Put three +1/+1 counters on this creature. Then draw a card for each creature you control with a counter on it. (Activate each power-up ability only once. Reduce the cost by its mana cost if it entered this turn.)",
    "faceImage": "art/cards/c22/msc-562.webp",
    "img": "art/cards/c22/msc-562.webp",
    "art": "art/cards/c22/msc-562.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "562"
    },
    "scryfallId": "717c33a4-e9f0-4df9-b484-103f77f557e8",
    "artist": "Nino Is",
    "sourceUrl": "https://scryfall.com/card/msc/562/gamma-grotesque?utm_source=api",
    "p": 3,
    "t": 3,
    "col": {
      "abilities": [
        {
          "label": "Power-up · 4GG: 3 contadores +1/+1 y roba por criaturas con contador",
          "cost": "4VV",
          "powerup": true,
          "ops": [
            {
              "k": "mech",
              "a": "c22GammaGrotesquePowerup"
            }
          ]
        }
      ]
    }
  },
  "c22_origin_of_the_hulk": {
    "id": "c22_origin_of_the_hulk",
    "rulesKey": "c22_origin_of_the_hulk",
    "name": "Origin of the Hulk",
    "cost": "2V",
    "el": "V",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "Saga",
    "types": [
      "Saga"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "(As this Saga enters and after your draw step, add a lore counter. Sacrifice after III.)\nI — Create a 1/1 green and white Citizen creature token.\nII — Put two +1/+1 counters on target creature you control.\nIII — Target creature you control gets +3/+3 and gains trample until end of turn.",
    "oracle": "(As this Saga enters and after your draw step, add a lore counter. Sacrifice after III.)\nI — Create a 1/1 green and white Citizen creature token.\nII — Put two +1/+1 counters on target creature you control.\nIII — Target creature you control gets +3/+3 and gains trample until end of turn.",
    "faceImage": "art/cards/c22/msc-728.webp",
    "img": "art/cards/c22/msc-728.webp",
    "art": "art/cards/c22/msc-728.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "728"
    },
    "scryfallId": "8e93e473-b08a-43da-aa12-f86818e24a10",
    "artist": "Serena Malyon",
    "sourceUrl": "https://scryfall.com/card/msc/728/origin-of-the-hulk?utm_source=api",
    "mech": {
      "saga": [
        [
          {
            "k": "mech",
            "a": "c22TokenCitizen"
          }
        ],
        [
          {
            "k": "mech",
            "a": "c22CtrBestOwn",
            "n": 2
          }
        ],
        [
          {
            "k": "mech",
            "a": "c22PumpBestOwn",
            "p": 3,
            "t": 3,
            "kw": [
              "trample"
            ]
          }
        ]
      ]
    }
  },
  "c22_search_for_tomorrow": {
    "id": "c22_search_for_tomorrow",
    "rulesKey": "c22_search_for_tomorrow",
    "name": "Search for Tomorrow",
    "cost": "2V",
    "el": "V",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Search your library for a basic land card, put it onto the battlefield, then shuffle.\nSuspend 2—{G} (Rather than cast this card from your hand, you may pay {G} and exile it with two time counters on it. At the beginning of your upkeep, remove a time counter. When the last is removed, you may cast it without paying its mana cost.)",
    "oracle": "Search your library for a basic land card, put it onto the battlefield, then shuffle.\nSuspend 2—{G} (Rather than cast this card from your hand, you may pay {G} and exile it with two time counters on it. At the beginning of your upkeep, remove a time counter. When the last is removed, you may cast it without paying its mana cost.)",
    "faceImage": "art/cards/c22/sld-2598.webp",
    "img": "art/cards/c22/sld-2598.webp",
    "art": "art/cards/c22/sld-2598.webp",
    "faceKind": "official",
    "printing": {
      "set": "SLD",
      "number": "2598"
    },
    "scryfallId": "8bca4fb4-6b8f-44a7-8470-48b0f1cab9fe",
    "artist": "Jim Cheung & Jay David Ramos",
    "sourceUrl": "https://scryfall.com/card/sld/2598/search-for-tomorrow?utm_source=api",
    "fx": [
      {
        "k": "ramp",
        "n": 1
      }
    ]
  },
  "c22_wolverine_best_there_is": {
    "id": "c22_wolverine_best_there_is",
    "rulesKey": "c22_wolverine_best_there_is",
    "name": "Wolverine, Best There Is",
    "cost": "1FV",
    "el": "FV",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Mutante Berserker Héroe",
    "types": [
      "Mutante",
      "Berserker",
      "Héroe"
    ],
    "r": 3,
    "mythic": true,
    "g": "✦",
    "kw": [],
    "tx": "Unrivaled Lethality — Double all damage Wolverine would deal.\nAt the beginning of each end step, if Wolverine dealt damage to another creature this turn, put a +1/+1 counter on him.\n{1}{G}: Regenerate Wolverine. (The next time he would be destroyed this turn, instead tap him, remove him from combat, and heal all damage on him.)",
    "oracle": "Unrivaled Lethality — Double all damage Wolverine would deal.\nAt the beginning of each end step, if Wolverine dealt damage to another creature this turn, put a +1/+1 counter on him.\n{1}{G}: Regenerate Wolverine. (The next time he would be destroyed this turn, instead tap him, remove him from combat, and heal all damage on him.)",
    "faceImage": "art/cards/c22/sld-1737.webp",
    "img": "art/cards/c22/sld-1737.webp",
    "art": "art/cards/c22/sld-1737.webp",
    "faceKind": "official",
    "printing": {
      "set": "SLD",
      "number": "1737"
    },
    "scryfallId": "ebe83332-195e-4ac1-878f-f52eef62ce6a",
    "artist": "Victor Adame Minguez",
    "sourceUrl": "https://scryfall.com/card/sld/1737/wolverine-best-there-is?utm_source=api",
    "p": 2,
    "t": 2,
    "mech": {
      "c22DoubleSelfDamage": true,
      "c22WolverineEnd": true
    },
    "col": {
      "abilities": [
        {
          "label": "1G: Regenerar a Wolverine",
          "cost": "1V",
          "ops": [
            {
              "k": "mech",
              "a": "c22RegenerateSelf"
            }
          ]
        }
      ]
    }
  },
  "c22_abomination_irradiated_brute": {
    "id": "c22_abomination_irradiated_brute",
    "rulesKey": "c22_abomination_irradiated_brute",
    "name": "Abomination, Irradiated Brute",
    "cost": "2VV",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Villano",
    "types": [
      "Gamma",
      "Villano"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nWhenever a Gamma or Villain you control deals combat damage to a player, put that many +1/+1 counters on Abomination.",
    "oracle": "Trample\nWhenever a Gamma or Villain you control deals combat damage to a player, put that many +1/+1 counters on Abomination.",
    "faceImage": "art/cards/c22/msc-511.webp",
    "img": "art/cards/c22/msc-511.webp",
    "art": "art/cards/c22/msc-511.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "511"
    },
    "scryfallId": "0b82c865-ae3e-43f0-9ac8-fabdd5539b36",
    "artist": "Kieran Yanner",
    "sourceUrl": "https://scryfall.com/card/msc/511/abomination-irradiated-brute?utm_source=api",
    "p": 4,
    "t": 4,
    "mech": {
      "c22AbomIrradiated": true
    }
  },
  "c22_abomination_terrifying_titan": {
    "id": "c22_abomination_terrifying_titan",
    "rulesKey": "c22_abomination_terrifying_titan",
    "name": "Abomination, Terrifying Titan",
    "cost": "3[FV]",
    "el": "FV",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Villano",
    "types": [
      "Gamma",
      "Villano"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nPower-up — {5}{R/G}{R/G}: Put a +1/+1 counter on Abomination. He fights up to one target creature an opponent controls. (Activate each power-up ability only once. Reduce the cost by his mana cost if he entered this turn.)",
    "oracle": "Trample\nPower-up — {5}{R/G}{R/G}: Put a +1/+1 counter on Abomination. He fights up to one target creature an opponent controls. (Activate each power-up ability only once. Reduce the cost by his mana cost if he entered this turn.)",
    "faceImage": "art/cards/c22/msh-198.webp",
    "img": "art/cards/c22/msh-198.webp",
    "art": "art/cards/c22/msh-198.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "198"
    },
    "scryfallId": "2c6ab9bb-dba2-4b5b-a4d9-54735f65ac21",
    "artist": "Piotr Dura",
    "sourceUrl": "https://scryfall.com/card/msh/198/abomination-terrifying-titan?utm_source=api",
    "p": 4,
    "t": 4,
    "col": {
      "abilities": [
        {
          "label": "Power-up · 5[R/G][R/G]: +1/+1 y lucha contra rival",
          "cost": "5[FV][FV]",
          "powerup": true,
          "ops": [
            {
              "k": "mech",
              "a": "c22AbomTitanPowerup"
            }
          ]
        }
      ]
    }
  },
  "c22_colossal_collision": {
    "id": "c22_colossal_collision",
    "rulesKey": "c22_colossal_collision",
    "name": "Colossal Collision",
    "cost": "3V",
    "el": "V",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Put a +1/+1 counter on target creature you control. Then that creature deals damage equal to its power to target creature an opponent controls.\nBasic landcycling {2} ({2}, Discard this card: Search your library for a basic land card, reveal it, put it into your hand, then shuffle.)",
    "oracle": "Put a +1/+1 counter on target creature you control. Then that creature deals damage equal to its power to target creature an opponent controls.\nBasic landcycling {2} ({2}, Discard this card: Search your library for a basic land card, reveal it, put it into your hand, then shuffle.)",
    "faceImage": "art/cards/c22/msc-558.webp",
    "img": "art/cards/c22/msc-558.webp",
    "art": "art/cards/c22/msc-558.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "558"
    },
    "scryfallId": "3a58da0c-6853-4d82-8388-668758e2bf16",
    "artist": "Tyler Walpole",
    "sourceUrl": "https://scryfall.com/card/msc/558/colossal-collision?utm_source=api",
    "tg": "own",
    "fx": [
      {
        "k": "mech",
        "a": "c22ColossalCollision"
      }
    ],
    "mech": {
      "hand": {
        "cost": "2",
        "label": "Ciclo de tierra básica · 2, descartar",
        "ops": [
          {
            "k": "mech",
            "a": "searchToHand",
            "f": {
              "basic": true
            }
          }
        ]
      }
    }
  },
  "c22_descendants_fury": {
    "id": "c22_descendants_fury",
    "rulesKey": "c22_descendants_fury",
    "name": "Descendants' Fury",
    "cost": "3F",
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
    "g": "✦",
    "kw": [],
    "tx": "Whenever one or more creatures you control deal combat damage to a player, you may sacrifice one of them. If you do, reveal cards from the top of your library until you reveal a creature card that shares a creature type with the sacrificed creature. Put that card onto the battlefield and the rest on the bottom of your library in a random order.",
    "oracle": "Whenever one or more creatures you control deal combat damage to a player, you may sacrifice one of them. If you do, reveal cards from the top of your library until you reveal a creature card that shares a creature type with the sacrificed creature. Put that card onto the battlefield and the rest on the bottom of your library in a random order.",
    "faceImage": "art/cards/c22/ecc-93.webp",
    "img": "art/cards/c22/ecc-93.webp",
    "art": "art/cards/c22/ecc-93.webp",
    "faceKind": "official",
    "printing": {
      "set": "ECC",
      "number": "93"
    },
    "scryfallId": "55af97c0-3377-4a77-8a8a-5bc894d7d678",
    "artist": "Aldo Domínguez",
    "sourceUrl": "https://scryfall.com/card/ecc/93/descendants-fury?utm_source=api",
    "mech": {
      "c22DescendantsFury": true
    }
  },
  "c22_force_of_vigor": {
    "id": "c22_force_of_vigor",
    "rulesKey": "c22_force_of_vigor",
    "name": "Force of Vigor",
    "cost": "2VV",
    "el": "V",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "If it's not your turn, you may exile a green card from your hand rather than pay this spell's mana cost.\nDestroy up to two target artifacts and/or enchantments.",
    "oracle": "If it's not your turn, you may exile a green card from your hand rather than pay this spell's mana cost.\nDestroy up to two target artifacts and/or enchantments.",
    "faceImage": "art/cards/c22/mar-77.webp",
    "img": "art/cards/c22/mar-77.webp",
    "art": "art/cards/c22/mar-77.webp",
    "faceKind": "official",
    "printing": {
      "set": "MAR",
      "number": "77"
    },
    "scryfallId": "e507e356-6241-4347-bd56-e0609954f378",
    "artist": "Alex Ross",
    "sourceUrl": "https://scryfall.com/card/mar/77/force-of-vigor?utm_source=api",
    "fx": [
      {
        "k": "mech",
        "a": "c22ForceOfVigor"
      }
    ]
  },
  "c22_hulk_brutal_brawler": {
    "id": "c22_hulk_brutal_brawler",
    "rulesKey": "c22_hulk_brutal_brawler",
    "name": "Hulk, Brutal Brawler",
    "cost": "2VV",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Héroe",
    "types": [
      "Gamma",
      "Berserker",
      "Héroe"
    ],
    "r": 3,
    "mythic": true,
    "g": "✦",
    "kw": [
      "mustattack"
    ],
    "tx": "Hulk attacks each combat if able.\nWhenever Hulk attacks, put a +1/+1 counter on each other creature you control.",
    "oracle": "Hulk attacks each combat if able.\nWhenever Hulk attacks, put a +1/+1 counter on each other creature you control.",
    "faceImage": "art/cards/c22/msc-833.webp",
    "img": "art/cards/c22/msc-833.webp",
    "art": "art/cards/c22/msc-833.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "833"
    },
    "scryfallId": "46d9f159-715e-4450-9f83-0fd050e2382e",
    "artist": "Myles Wohl",
    "sourceUrl": "https://scryfall.com/card/msc/833/hulk-brutal-brawler?utm_source=api",
    "p": 4,
    "t": 4,
    "mech": {
      "c22HulkBrutalAttack": true
    }
  },
  "c22_hulk_strongest_there_is": {
    "id": "c22_hulk_strongest_there_is",
    "rulesKey": "c22_hulk_strongest_there_is",
    "name": "Hulk, Strongest There Is",
    "cost": "2VV",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Héroe",
    "types": [
      "Gamma",
      "Berserker",
      "Héroe"
    ],
    "r": 3,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nHulk enters with a +1/+1 counter on him.\nAt the beginning of your upkeep, double the number of +1/+1 counters on each Gamma creature you control.",
    "oracle": "Trample\nHulk enters with a +1/+1 counter on him.\nAt the beginning of your upkeep, double the number of +1/+1 counters on each Gamma creature you control.",
    "faceImage": "art/cards/c22/msc-724.webp",
    "img": "art/cards/c22/msc-724.webp",
    "art": "art/cards/c22/msc-724.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "724"
    },
    "scryfallId": "336a976b-c9db-4fcd-ac57-14eeb97962e8",
    "artist": "Julie Bell",
    "sourceUrl": "https://scryfall.com/card/msc/724/hulk-strongest-there-is?utm_source=api",
    "p": 3,
    "t": 3,
    "etb": [
      {
        "k": "ctr",
        "n": 1,
        "w": "self"
      }
    ],
    "mech": {
      "c22HulkStrongestUpkeep": true
    }
  },
  "c22_loading_zone": {
    "id": "c22_loading_zone",
    "rulesKey": "c22_loading_zone",
    "name": "Loading Zone",
    "cost": "3V",
    "el": "V",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "If one or more counters would be put on a creature, Spacecraft, or Planet you control, twice that many of each of those kinds of counters are put on it instead.\nWarp {G} (You may cast this card from your hand for its warp cost. Exile this enchantment at the beginning of the next end step, then you may cast it from exile on a later turn.)",
    "oracle": "If one or more counters would be put on a creature, Spacecraft, or Planet you control, twice that many of each of those kinds of counters are put on it instead.\nWarp {G} (You may cast this card from your hand for its warp cost. Exile this enchantment at the beginning of the next end step, then you may cast it from exile on a later turn.)",
    "faceImage": "art/cards/c22/eoe-196.webp",
    "img": "art/cards/c22/eoe-196.webp",
    "art": "art/cards/c22/eoe-196.webp",
    "faceKind": "official",
    "printing": {
      "set": "EOE",
      "number": "196"
    },
    "scryfallId": "0d2c95bd-79af-4a23-b265-62cc0b164e3e",
    "artist": "Matt Stewart",
    "sourceUrl": "https://scryfall.com/card/eoe/196/loading-zone?utm_source=api",
    "mech": {
      "c22DoubleCounter": true
    }
  },
  "c22_she_hulk_jade_defender": {
    "id": "c22_she_hulk_jade_defender",
    "rulesKey": "c22_she_hulk_jade_defender",
    "name": "She-Hulk, Jade Defender",
    "cost": "3V",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Héroe",
    "types": [
      "Gamma",
      "Héroe"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [
      "reach",
      "trample"
    ],
    "tx": "Reach, trample\nPower-up — {4}{G}{G}: Destroy up to one target artifact or enchantment. Put a +1/+1 counter on She-Hulk. (Activate each power-up ability only once. Reduce the cost by her mana cost if she entered this turn.)",
    "oracle": "Reach, trample\nPower-up — {4}{G}{G}: Destroy up to one target artifact or enchantment. Put a +1/+1 counter on She-Hulk. (Activate each power-up ability only once. Reduce the cost by her mana cost if she entered this turn.)",
    "faceImage": "art/cards/c22/msh-188.webp",
    "img": "art/cards/c22/msh-188.webp",
    "art": "art/cards/c22/msh-188.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "188"
    },
    "scryfallId": "d22a8d02-023c-4f71-a771-16b5aa2a05d7",
    "artist": "Tyler Walpole",
    "sourceUrl": "https://scryfall.com/card/msh/188/she-hulk-jade-defender?utm_source=api",
    "p": 4,
    "t": 4,
    "col": {
      "abilities": [
        {
          "label": "Power-up · 4GG: Destruye artefacto/encantamiento y +1/+1",
          "cost": "4VV",
          "powerup": true,
          "ops": [
            {
              "k": "mech",
              "a": "c22SheHulkJadePowerup"
            }
          ]
        }
      ]
    }
  },
  "c22_she_hulk_jennifer_walters": {
    "id": "c22_she_hulk_jennifer_walters",
    "rulesKey": "c22_she_hulk_jennifer_walters",
    "name": "She-Hulk, Jennifer Walters",
    "cost": "3F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Héroe",
    "types": [
      "Gamma",
      "Berserker",
      "Héroe"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "Trample (This creature can deal excess combat damage to the player she's attacking.)\n{2}{R}, Sacrifice a land: Draw a card and put a +1/+1 counter on She-Hulk.",
    "oracle": "Trample (This creature can deal excess combat damage to the player she's attacking.)\n{2}{R}, Sacrifice a land: Draw a card and put a +1/+1 counter on She-Hulk.",
    "faceImage": "art/cards/c22/msc-554.webp",
    "img": "art/cards/c22/msc-554.webp",
    "art": "art/cards/c22/msc-554.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "554"
    },
    "scryfallId": "1b5f334a-ff12-493c-b710-0ee3c0ea43bd",
    "artist": "Leroy Steinmann",
    "sourceUrl": "https://scryfall.com/card/msc/554/she-hulk-jennifer-walters?utm_source=api",
    "p": 4,
    "t": 4,
    "col": {
      "abilities": [
        {
          "label": "2R, sacrificar tierra: roba 1 y +1/+1",
          "cost": "2F",
          "ops": [
            {
              "k": "mech",
              "a": "c22SheHulkSacLand"
            }
          ]
        }
      ]
    }
  },
  "c22_the_earth_crystal": {
    "id": "c22_the_earth_crystal",
    "rulesKey": "c22_the_earth_crystal",
    "name": "The Earth Crystal",
    "cost": "2VV",
    "el": "V",
    "type": "artifact",
    "cardTypes": [
      "artifact"
    ],
    "legendary": true,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Green spells you cast cost {1} less to cast.\nIf one or more +1/+1 counters would be put on a creature you control, twice that many +1/+1 counters are put on that creature instead.\n{4}{G}{G}, {T}: Distribute two +1/+1 counters among one or two target creatures you control.",
    "oracle": "Green spells you cast cost {1} less to cast.\nIf one or more +1/+1 counters would be put on a creature you control, twice that many +1/+1 counters are put on that creature instead.\n{4}{G}{G}, {T}: Distribute two +1/+1 counters among one or two target creatures you control.",
    "faceImage": "art/cards/c22/fin-184.webp",
    "img": "art/cards/c22/fin-184.webp",
    "art": "art/cards/c22/fin-184.webp",
    "faceKind": "official",
    "printing": {
      "set": "FIN",
      "number": "184"
    },
    "scryfallId": "d585e218-3dc8-4fbd-8ad2-795fbc9b2155",
    "artist": "Pablo Mendoza",
    "sourceUrl": "https://scryfall.com/card/fin/184/the-earth-crystal?utm_source=api",
    "mech": {
      "c22DoubleCounter": true,
      "c22GreenDiscount": 1
    },
    "col": {
      "abilities": [
        {
          "label": "4GG, girar: Pon 2 contadores +1/+1 en criatura propia",
          "cost": "4VV",
          "tap": true,
          "target": "own",
          "beneficial": true,
          "ops": [
            {
              "k": "ctr",
              "n": 2,
              "w": "t"
            }
          ]
        }
      ]
    }
  },
  "c22_wolverine_claws_out": {
    "id": "c22_wolverine_claws_out",
    "rulesKey": "c22_wolverine_claws_out",
    "name": "Wolverine, Claws Out",
    "cost": "3V",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Mutante Berserker Héroe",
    "types": [
      "Mutante",
      "Berserker",
      "Héroe"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "You may have Wolverine assign his combat damage as though he weren't blocked.\nWhenever a Mutant you control attacks, double its power until end of turn.",
    "oracle": "You may have Wolverine assign his combat damage as though he weren't blocked.\nWhenever a Mutant you control attacks, double its power until end of turn.",
    "faceImage": "art/cards/c22/msc-737.webp",
    "img": "art/cards/c22/msc-737.webp",
    "art": "art/cards/c22/msc-737.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "737"
    },
    "scryfallId": "534a044c-a4a9-478c-ad74-060185b3cb01",
    "artist": "Ryan Pancoast",
    "sourceUrl": "https://scryfall.com/card/msc/737/wolverine-claws-out?utm_source=api",
    "p": 2,
    "t": 5,
    "mech": {
      "c22WolverineClawsAttack": true
    }
  },
  "c22_doc_samson_super_psychiatrist": {
    "id": "c22_doc_samson_super_psychiatrist",
    "rulesKey": "c22_doc_samson_super_psychiatrist",
    "name": "Doc Samson, Super Psychiatrist",
    "cost": "4V",
    "el": "V",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Doctor Héroe",
    "types": [
      "Gamma",
      "Doctor",
      "Héroe"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "If you would put one or more counters on a permanent you control, put that many plus one of each of those kinds of counters on that permanent instead.\n{T}: Add X mana of any one color, where X is Doc Samson's power.",
    "oracle": "If you would put one or more counters on a permanent you control, put that many plus one of each of those kinds of counters on that permanent instead.\n{T}: Add X mana of any one color, where X is Doc Samson's power.",
    "faceImage": "art/cards/c22/msh-164.webp",
    "img": "art/cards/c22/msh-164.webp",
    "art": "art/cards/c22/msh-164.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "164"
    },
    "scryfallId": "19dc5fcc-d05d-41a0-84c5-2dec996f3e4f",
    "artist": "Ryan Pancoast",
    "sourceUrl": "https://scryfall.com/card/msh/164/doc-samson-super-psychiatrist?utm_source=api",
    "p": 3,
    "t": 6,
    "mech": {
      "c22PlusOneCounter": 1
    },
    "col": {
      "abilities": [
        {
          "label": "Girar: Agrega X manás verdes (X = fuerza)",
          "cost": "0",
          "tap": true,
          "ops": [
            {
              "k": "mech",
              "a": "c22DocSamsonMana"
            }
          ]
        }
      ]
    }
  },
  "c22_escape_to_the_wilds": {
    "id": "c22_escape_to_the_wilds",
    "rulesKey": "c22_escape_to_the_wilds",
    "name": "Escape to the Wilds",
    "cost": "3FV",
    "el": "FV",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Exile the top five cards of your library. You may play cards exiled this way until the end of your next turn.\nYou may play an additional land this turn.",
    "oracle": "Exile the top five cards of your library. You may play cards exiled this way until the end of your next turn.\nYou may play an additional land this turn.",
    "faceImage": "art/cards/c22/mar-89.webp",
    "img": "art/cards/c22/mar-89.webp",
    "art": "art/cards/c22/mar-89.webp",
    "faceKind": "official",
    "printing": {
      "set": "MAR",
      "number": "89"
    },
    "scryfallId": "82267f18-ceff-4f98-bf6f-e0cbf94072d3",
    "artist": "Alex Ross",
    "sourceUrl": "https://scryfall.com/card/mar/89/escape-to-the-wilds?utm_source=api",
    "fx": [
      {
        "k": "mech",
        "a": "c22EscapeWilds"
      }
    ]
  },
  "c22_germination_practicum": {
    "id": "c22_germination_practicum",
    "rulesKey": "c22_germination_practicum",
    "name": "Germination Practicum",
    "cost": "3VV",
    "el": "V",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "Lección",
    "types": [
      "Lección"
    ],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Put two +1/+1 counters on each creature you control.\nParadigm (Then exile this spell. After you first resolve a spell with this name, you may cast a copy of it from exile without paying its mana cost at the beginning of each of your first main phases.)",
    "oracle": "Put two +1/+1 counters on each creature you control.\nParadigm (Then exile this spell. After you first resolve a spell with this name, you may cast a copy of it from exile without paying its mana cost at the beginning of each of your first main phases.)",
    "faceImage": "art/cards/c22/sos-149.webp",
    "img": "art/cards/c22/sos-149.webp",
    "art": "art/cards/c22/sos-149.webp",
    "faceKind": "official",
    "printing": {
      "set": "SOS",
      "number": "149"
    },
    "scryfallId": "abe8332f-c76e-44e2-9427-d1228453abec",
    "artist": "Johan Grenier",
    "sourceUrl": "https://scryfall.com/card/sos/149/germination-practicum?utm_source=api",
    "fx": [
      {
        "k": "mech",
        "a": "c22GerminationPracticum"
      }
    ]
  },
  "c22_gratuitous_violence": {
    "id": "c22_gratuitous_violence",
    "rulesKey": "c22_gratuitous_violence",
    "name": "Gratuitous Violence",
    "cost": "2FFF",
    "el": "F",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "If a creature you control would deal damage to a permanent or player, it deals double that damage instead.",
    "oracle": "If a creature you control would deal damage to a permanent or player, it deals double that damage instead.",
    "faceImage": "art/cards/c22/sld-2596.webp",
    "img": "art/cards/c22/sld-2596.webp",
    "art": "art/cards/c22/sld-2596.webp",
    "faceKind": "official",
    "printing": {
      "set": "SLD",
      "number": "2596"
    },
    "scryfallId": "f857e116-bea1-4bf2-b362-78e3a911b021",
    "artist": "Mike Del Mundo",
    "sourceUrl": "https://scryfall.com/card/sld/2596/gratuitous-violence?utm_source=api",
    "mech": {
      "c22DoubleTeamDamage": true
    }
  },
  "c22_hulk_bruce_banner": {
    "id": "c22_hulk_bruce_banner",
    "rulesKey": "c22_hulk_bruce_banner",
    "name": "Hulk, Bruce Banner",
    "cost": "3FF",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Héroe",
    "types": [
      "Gamma",
      "Berserker",
      "Héroe"
    ],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "Trample (This creature can deal excess combat damage to the player he's attacking.)",
    "oracle": "Trample (This creature can deal excess combat damage to the player he's attacking.)",
    "faceImage": "art/cards/c22/msc-850.webp",
    "img": "art/cards/c22/msc-850.webp",
    "art": "art/cards/c22/msc-850.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "850"
    },
    "scryfallId": "54e1b2c0-76c6-42d9-9a2b-0ebb605ad1a0",
    "artist": "Riccardo Federici",
    "sourceUrl": "https://scryfall.com/card/msc/850/hulk-bruce-banner?utm_source=api",
    "p": 7,
    "t": 4
  },
  "c22_hulk_gamma_goliath": {
    "id": "c22_hulk_gamma_goliath",
    "rulesKey": "c22_hulk_gamma_goliath",
    "name": "Hulk, Gamma Goliath",
    "cost": "3FV",
    "el": "FV",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Héroe",
    "types": [
      "Gamma",
      "Berserker",
      "Héroe"
    ],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [
      "reach",
      "trample"
    ],
    "tx": "Reach, trample\nPower-up abilities of other creatures you control cost {3} less to activate.\nPower-up — {6}{R}{G}: Put five +1/+1 counters on Hulk. (Activate each power-up ability only once. Reduce the cost by his mana cost if he entered this turn.)",
    "oracle": "Reach, trample\nPower-up abilities of other creatures you control cost {3} less to activate.\nPower-up — {6}{R}{G}: Put five +1/+1 counters on Hulk. (Activate each power-up ability only once. Reduce the cost by his mana cost if he entered this turn.)",
    "faceImage": "art/cards/c22/msh-215.webp",
    "img": "art/cards/c22/msh-215.webp",
    "art": "art/cards/c22/msh-215.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "215"
    },
    "scryfallId": "682b9f91-18bb-4113-9d5c-a381c191def9",
    "artist": "Zezhou Chen",
    "sourceUrl": "https://scryfall.com/card/msh/215/hulk-gamma-goliath?utm_source=api",
    "p": 6,
    "t": 5,
    "mech": {
      "c22PowerupDiscount": 3
    },
    "col": {
      "abilities": [
        {
          "label": "Power-up · 6RG: Pon 5 contadores +1/+1 en Hulk",
          "cost": "6FV",
          "powerup": true,
          "ops": [
            {
              "k": "ctr",
              "n": 5,
              "w": "self"
            }
          ]
        }
      ]
    }
  },
  "c22_world_war_hulk": {
    "id": "c22_world_war_hulk",
    "rulesKey": "c22_world_war_hulk",
    "name": "World War Hulk",
    "cost": "3VV",
    "el": "V",
    "type": "enchantment",
    "cardTypes": [
      "enchantment"
    ],
    "legendary": false,
    "sub": "Saga",
    "types": [
      "Saga"
    ],
    "r": 3,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "(As this Saga enters and after your draw step, add a lore counter. Sacrifice after III.)\nI — The next red or green creature spell you cast this turn can be cast without paying its mana cost.\nII — Put three +1/+1 counters on target creature you control.\nIII — Choose target creature you control. Until end of turn, double its power and toughness and it gains trample.",
    "oracle": "(As this Saga enters and after your draw step, add a lore counter. Sacrifice after III.)\nI — The next red or green creature spell you cast this turn can be cast without paying its mana cost.\nII — Put three +1/+1 counters on target creature you control.\nIII — Choose target creature you control. Until end of turn, double its power and toughness and it gains trample.",
    "faceImage": "art/cards/c22/msh-197.webp",
    "img": "art/cards/c22/msh-197.webp",
    "art": "art/cards/c22/msh-197.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "197"
    },
    "scryfallId": "9032f05b-5c21-4996-90c1-268dc6dffbaa",
    "artist": "Serena Malyon",
    "sourceUrl": "https://scryfall.com/card/msh/197/world-war-hulk?utm_source=api",
    "mech": {
      "saga": [
        [
          {
            "k": "mech",
            "a": "c22WwhSaga1"
          }
        ],
        [
          {
            "k": "mech",
            "a": "c22CtrBestOwn",
            "n": 3
          }
        ],
        [
          {
            "k": "mech",
            "a": "c22WwhSaga3"
          }
        ]
      ]
    }
  },
  "c22_earth_s_mightiest_heroes": {
    "id": "c22_earth_s_mightiest_heroes",
    "rulesKey": "c22_earth_s_mightiest_heroes",
    "name": "Earth's Mightiest Heroes",
    "cost": "4VV",
    "el": "V",
    "type": "sorcery",
    "cardTypes": [
      "sorcery"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 3,
    "mythic": true,
    "g": "✦",
    "kw": [],
    "tx": "Teamwork 5 (As an additional cost to cast this spell, you may tap any number of creatures you control with total power 5 or more.)\nReveal the top eight cards of your library. You may put a creature card from among them onto the battlefield. If this spell was cast using teamwork, put any number of creature cards from among them onto the battlefield instead. Put the rest into your graveyard.",
    "oracle": "Teamwork 5 (As an additional cost to cast this spell, you may tap any number of creatures you control with total power 5 or more.)\nReveal the top eight cards of your library. You may put a creature card from among them onto the battlefield. If this spell was cast using teamwork, put any number of creature cards from among them onto the battlefield instead. Put the rest into your graveyard.",
    "faceImage": "art/cards/c22/msh-349.webp",
    "img": "art/cards/c22/msh-349.webp",
    "art": "art/cards/c22/msh-349.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "349"
    },
    "scryfallId": "d8eebea7-a210-41c2-b505-3b9a4cdd5339",
    "artist": "Johan Grenier",
    "sourceUrl": "https://scryfall.com/card/msh/349/earths-mightiest-heroes?utm_source=api",
    "fx": [
      {
        "k": "mech",
        "a": "c22EarthsMightiest"
      }
    ]
  },
  "c22_lifestream_s_blessing": {
    "id": "c22_lifestream_s_blessing",
    "rulesKey": "c22_lifestream_s_blessing",
    "name": "Lifestream's Blessing",
    "cost": "4VV",
    "el": "V",
    "type": "instant",
    "cardTypes": [
      "instant"
    ],
    "legendary": false,
    "sub": "",
    "types": [],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [],
    "tx": "Draw X cards, where X is the greatest power among creatures you controlled as you cast this spell. If this spell was cast from exile, you gain twice X life.\nForetell {4}{G} (During your turn, you may pay {2} and exile this card from your hand face down. Cast it on a later turn for its foretell cost.)",
    "oracle": "Draw X cards, where X is the greatest power among creatures you controlled as you cast this spell. If this spell was cast from exile, you gain twice X life.\nForetell {4}{G} (During your turn, you may pay {2} and exile this card from your hand face down. Cast it on a later turn for its foretell cost.)",
    "faceImage": "art/cards/c22/fic-67.webp",
    "img": "art/cards/c22/fic-67.webp",
    "art": "art/cards/c22/fic-67.webp",
    "faceKind": "official",
    "printing": {
      "set": "FIC",
      "number": "67"
    },
    "scryfallId": "48b4101b-3428-4b6b-818a-6097a093e9b5",
    "artist": "Kotakan",
    "sourceUrl": "https://scryfall.com/card/fic/67/lifestreams-blessing?utm_source=api",
    "fx": [
      {
        "k": "mech",
        "a": "c22LifestreamBlessing"
      }
    ]
  },
  "c22_professor_hulk": {
    "id": "c22_professor_hulk",
    "rulesKey": "c22_professor_hulk",
    "name": "Professor Hulk",
    "cost": "4MM",
    "el": "M",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Científico Héroe",
    "types": [
      "Gamma",
      "Científico",
      "Héroe"
    ],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nWhenever Professor Hulk deals combat damage to a player, draw that many cards.",
    "oracle": "Trample\nWhenever Professor Hulk deals combat damage to a player, draw that many cards.",
    "faceImage": "art/cards/c22/msc-37.webp",
    "img": "art/cards/c22/msc-37.webp",
    "art": "art/cards/c22/msc-37.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "37"
    },
    "scryfallId": "1b03fa4e-b3a1-4c23-8341-e9ce89aa872f",
    "artist": "Leroy Steinmann",
    "sourceUrl": "https://scryfall.com/card/msc/37/professor-hulk?utm_source=api",
    "p": 6,
    "t": 6,
    "mech": {
      "c22ProfessorHulkHit": true
    }
  },
  "c22_red_hulk": {
    "id": "c22_red_hulk",
    "rulesKey": "c22_red_hulk",
    "name": "Red Hulk",
    "cost": "4FF",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Villano",
    "types": [
      "Gamma",
      "Berserker",
      "Villano"
    ],
    "r": 2,
    "mythic": false,
    "g": "✦",
    "kw": [
      "reach",
      "trample"
    ],
    "tx": "Reach, trample\nEnrage — Whenever Red Hulk is dealt damage, put a +1/+1 counter on him. When you do, he deals damage equal to the number of +1/+1 counters on him to any other target.",
    "oracle": "Reach, trample\nEnrage — Whenever Red Hulk is dealt damage, put a +1/+1 counter on him. When you do, he deals damage equal to the number of +1/+1 counters on him to any other target.",
    "faceImage": "art/cards/c22/msh-149.webp",
    "img": "art/cards/c22/msh-149.webp",
    "art": "art/cards/c22/msh-149.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSH",
      "number": "149"
    },
    "scryfallId": "e25468e2-17c6-47b2-8eb6-fcb8ae6f4c17",
    "artist": "Vilhelmas Banys",
    "sourceUrl": "https://scryfall.com/card/msh/149/red-hulk?utm_source=api",
    "p": 6,
    "t": 7,
    "mech": {
      "c22RedHulkEnrage": true
    }
  },
  "c22_she_hulk_wallbreaker": {
    "id": "c22_she_hulk_wallbreaker",
    "rulesKey": "c22_she_hulk_wallbreaker",
    "name": "She-Hulk, Wallbreaker",
    "cost": "5F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Héroe",
    "types": [
      "Gamma",
      "Héroe"
    ],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample"
    ],
    "tx": "Trample\nOther Heroes you control have trample.\nWhenever a Hero you control becomes blocked, put a +1/+1 counter on that Hero for each creature blocking it.",
    "oracle": "Trample\nOther Heroes you control have trample.\nWhenever a Hero you control becomes blocked, put a +1/+1 counter on that Hero for each creature blocking it.",
    "faceImage": "art/cards/c22/msc-60.webp",
    "img": "art/cards/c22/msc-60.webp",
    "art": "art/cards/c22/msc-60.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "60"
    },
    "scryfallId": "8c57fb16-f4a3-437c-be27-d1c00a2be01e",
    "artist": "Julia Vasilyeva",
    "sourceUrl": "https://scryfall.com/card/msc/60/she-hulk-wallbreaker?utm_source=api",
    "p": 5,
    "t": 5,
    "mech": {
      "c22Wallbreaker": true
    }
  },
  "c22_hulk_always_angry": {
    "id": "c22_hulk_always_angry",
    "rulesKey": "c22_hulk_always_angry",
    "name": "Hulk, Always Angry",
    "cost": "5FF",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Héroe",
    "types": [
      "Gamma",
      "Berserker",
      "Héroe"
    ],
    "r": 3,
    "mythic": false,
    "g": "✦",
    "kw": [
      "trample",
      "mustattack"
    ],
    "tx": "Trample\nWhen Hulk enters, destroy all artifacts.\nHulk attacks each combat if able.",
    "oracle": "Trample\nWhen Hulk enters, destroy all artifacts.\nHulk attacks each combat if able.",
    "faceImage": "art/cards/c22/msc-502.webp",
    "img": "art/cards/c22/msc-502.webp",
    "art": "art/cards/c22/msc-502.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "502"
    },
    "scryfallId": "eab5ca32-fe4c-41d2-9b80-9992ee482c01",
    "artist": "Thanh Tuấn",
    "sourceUrl": "https://scryfall.com/card/msc/502/hulk-always-angry?utm_source=api",
    "p": 9,
    "t": 9,
    "etb": [
      {
        "k": "mech",
        "a": "c22DestroyAllArtifacts"
      }
    ]
  },
  "c22_abomination_world_ravager": {
    "id": "c22_abomination_world_ravager",
    "rulesKey": "c22_abomination_world_ravager",
    "name": "Abomination, World Ravager",
    "cost": "7F",
    "el": "F",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "legendary": true,
    "sub": "Gamma Berserker Villano",
    "types": [
      "Gamma",
      "Berserker",
      "Villano"
    ],
    "r": 1,
    "mythic": false,
    "g": "✦",
    "kw": [
      "menace",
      "trample"
    ],
    "tx": "Menace, trample\nMayhem {4}{R} (You may cast this card from your graveyard for {4}{R} if you discarded it this turn. Timing rules still apply.)",
    "oracle": "Menace, trample\nMayhem {4}{R} (You may cast this card from your graveyard for {4}{R} if you discarded it this turn. Timing rules still apply.)",
    "faceImage": "art/cards/c22/msc-47.webp",
    "img": "art/cards/c22/msc-47.webp",
    "art": "art/cards/c22/msc-47.webp",
    "faceKind": "official",
    "printing": {
      "set": "MSC",
      "number": "47"
    },
    "scryfallId": "fddd2e68-8e1e-4162-a2c7-49da2c86d471",
    "artist": "Pavel Kolomeyets",
    "sourceUrl": "https://scryfall.com/card/msc/47/abomination-world-ravager?utm_source=api",
    "p": 10,
    "t": 10,
    "mech": {
      "discardCast": {
        "cost": "4F"
      }
    }
  },
  "c22_descendants_path": {
  "id": "c22_descendants_path",
  "rulesKey": "c22_descendants_path",
  "name": "Descendants' Path",
  "cost": "2V",
  "el": "V",
  "type": "enchantment",
  "cardTypes": [
    "enchantment"
  ],
  "legendary": false,
  "sub": "",
  "types": [],
  "r": 1,
  "mythic": false,
  "g": "✦",
  "kw": [],
  "tx": "At the beginning of your upkeep, reveal the top card of your library. If it's a creature card that shares a creature type with a creature you control, you may cast it without paying its mana cost. If you don't cast it, put it on the bottom of your library.",
  "oracle": "At the beginning of your upkeep, reveal the top card of your library. If it's a creature card that shares a creature type with a creature you control, you may cast it without paying its mana cost. If you don't cast it, put it on the bottom of your library.",
  "mech": {
    "c22DescendantsPath": true
  },
  "faceImage": "art/cards/c22/tle-167.webp",
  "img": "art/cards/c22/tle-167.webp",
  "art": "art/cards/c22/tle-167.webp",
  "faceKind": "official",
  "printing": {
    "set": "TLE",
    "number": "167"
  },
  "scryfallId": "6edb20a3-31f5-4bf9-a5e3-943d8d5a1def",
  "artist": "Pauline Voss",
  "sourceUrl": "https://scryfall.com/card/tle/167/descendants-path?utm_source=api"
},
  "c22_unnatural_growth": {
  "id": "c22_unnatural_growth",
  "rulesKey": "c22_unnatural_growth",
  "name": "Unnatural Growth",
  "cost": "1VVVV",
  "el": "V",
  "type": "enchantment",
  "cardTypes": [
    "enchantment"
  ],
  "legendary": false,
  "sub": "",
  "types": [],
  "r": 3,
  "mythic": false,
  "g": "✦",
  "kw": [],
  "tx": "At the beginning of each combat, double the power and toughness of each creature you control until end of turn.",
  "oracle": "At the beginning of each combat, double the power and toughness of each creature you control until end of turn.",
  "mech": {
    "c22UnnaturalGrowth": true
  },
  "faceImage": "art/cards/c22/sld-2599.webp",
  "img": "art/cards/c22/sld-2599.webp",
  "art": "art/cards/c22/sld-2599.webp",
  "faceKind": "official",
  "printing": {
    "set": "SLD",
    "number": "2599"
  },
  "scryfallId": "f0e26686-8c59-430c-8a89-76ce7e72190c",
  "artist": "Kevin Nowlan",
  "sourceUrl": "https://scryfall.com/card/sld/2599/unnatural-growth?utm_source=api"
},
  "c22_tok_citizen": {
    "id": "c22_tok_citizen",
    "name": "Ciudadano",
    "cost": "",
    "el": "SV",
    "type": "creature",
    "cardTypes": [
      "creature"
    ],
    "sub": "Ciudadano",
    "types": [
      "Ciudadano"
    ],
    "p": 1,
    "t": 1,
    "kw": [],
    "r": 0,
    "token": true,
    "g": "👤",
    "tx": "Ficha de criatura Ciudadano verde y blanca 1/1.",
    "faceImage": "art/cards/c22/msc-728.webp",
    "img": "art/cards/c22/msc-728.webp"
  }
};

  for (const [id, def] of Object.entries(NEW_CARDS)) {
    if (!C[id]) C[id] = def;
  }

  // Registrar metadatos de impresión C22 para las cartas reutilizadas sin duplicar su identidad de reglas
  const REUSED_PRINTINGS = {
  "c6_025": {
    "pack": "c22",
    "rarity": "C",
    "faceImage": "art/cards/c22/msh-135.webp",
    "printing": {
      "set": "MSH",
      "number": "135"
    },
    "scryfallId": "374ffb3e-0753-4682-936a-ae6921ace475",
    "artist": "Chris Rahn",
    "sourceUrl": "https://scryfall.com/card/msh/135/hulk-smash!?utm_source=api"
  },
  "c22_descendants_path": {
    "pack": "c22",
    "rarity": "C",
    "faceImage": "art/cards/c22/tle-167.webp",
    "printing": {
      "set": "TLE",
      "number": "167"
    },
    "scryfallId": "6edb20a3-31f5-4bf9-a5e3-943d8d5a1def",
    "artist": "Pauline Voss",
    "sourceUrl": "https://scryfall.com/card/tle/167/descendants-path?utm_source=api"
  },
  "c21_rhythm_wild": {
    "pack": "c22",
    "rarity": "U",
    "faceImage": "art/cards/c22/sld-1740.webp",
    "printing": {
      "set": "SLD",
      "number": "1740"
    },
    "scryfallId": "a32202c0-2572-42f2-b54c-7654914e5729",
    "artist": "Anna Podedworna",
    "sourceUrl": "https://scryfall.com/card/sld/1740/rhythm-of-the-wild?utm_source=api"
  },
  "mox41b_c21_anger": {
    "pack": "c22",
    "rarity": "U",
    "faceImage": "art/cards/c22/sld-2595.webp",
    "printing": {
      "set": "SLD",
      "number": "2595"
    },
    "scryfallId": "e895f348-b6a0-44dd-a952-d6286b349546",
    "artist": "Mark Bagley & Jay David Ramos",
    "sourceUrl": "https://scryfall.com/card/sld/2595/anger?utm_source=api"
  },
  "mox41_c8_monstrous_vortex": {
    "pack": "c22",
    "rarity": "U",
    "faceImage": "art/cards/c22/mh3-162.webp",
    "printing": {
      "set": "MH3",
      "number": "162"
    },
    "scryfallId": "162fcdec-bf3c-43ba-9ada-212f7dec5fbd",
    "artist": "Deruchenko Alexander",
    "sourceUrl": "https://scryfall.com/card/mh3/162/monstrous-vortex?utm_source=api"
  },
  "mox41_primal_vigor": {
    "pack": "c22",
    "rarity": "R",
    "faceImage": "art/cards/c22/mar-81.webp",
    "printing": {
      "set": "MAR",
      "number": "81"
    },
    "scryfallId": "38d16f3a-a20f-4e98-8085-e4e09bc525d6",
    "artist": "John Buscema & Frank Giacoia",
    "sourceUrl": "https://scryfall.com/card/mar/81/primal-vigor?utm_source=api"
  },
  "c22_unnatural_growth": {
    "pack": "c22",
    "rarity": "R",
    "faceImage": "art/cards/c22/sld-2599.webp",
    "printing": {
      "set": "SLD",
      "number": "2599"
    },
    "scryfallId": "f0e26686-8c59-430c-8a89-76ce7e72190c",
    "artist": "Kevin Nowlan",
    "sourceUrl": "https://scryfall.com/card/sld/2599/unnatural-growth?utm_source=api"
  },
  "mox41_c8_rishkar_s_expertise": {
    "pack": "c22",
    "rarity": "C",
    "faceImage": "art/cards/c22/sld-2597.webp",
    "printing": {
      "set": "SLD",
      "number": "2597"
    },
    "scryfallId": "1882bf20-7214-4a97-80c5-9d98cf0e0d1f",
    "artist": "Cully Hamner",
    "sourceUrl": "https://scryfall.com/card/sld/2597/rishkars-expertise?utm_source=api"
  },
  "mox41b_vigor": {
    "pack": "c22",
    "rarity": "C",
    "faceImage": "art/cards/c22/slc-61.webp",
    "printing": {
      "set": "SLC",
      "number": "61"
    },
    "scryfallId": "5d1994a0-9323-4108-addf-9ad8aaa80ca6",
    "artist": "Niclas Mortensen",
    "sourceUrl": "https://scryfall.com/card/slc/61/vigor?utm_source=api"
  },
  "mox41_warstorm_surge": {
    "pack": "c22",
    "rarity": "R",
    "faceImage": "art/cards/c22/pmei-2026-6.webp",
    "printing": {
      "set": "PMEI",
      "number": "2026-6"
    },
    "scryfallId": "80afdcf9-728e-4514-baa7-a373360094af",
    "artist": "Ryan Stegman & Arthur Hesli",
    "sourceUrl": "https://scryfall.com/card/pmei/2026-6/warstorm-surge?utm_source=api"
  }
};
  MR.PRINTINGS = MR.PRINTINGS || {};
  for (const [cid, meta] of Object.entries(REUSED_PRINTINGS)) {
    MR.PRINTINGS[cid] = MR.PRINTINGS[cid] || {};
    MR.PRINTINGS[cid].c22 = meta;
  }

  const C22_C = ["c22_universal_automaton", "c6_025", "c22_moonmist", "c22_descendants_path", "c22_search_for_tomorrow", "c22_colossal_collision", "c22_escape_to_the_wilds", "c22_germination_practicum", "c22_hulk_bruce_banner", "c22_hulk_gamma_goliath", "c22_lifestream_s_blessing", "c22_professor_hulk", "mox41_c8_rishkar_s_expertise", "c22_she_hulk_wallbreaker", "mox41b_vigor", "c22_abomination_world_ravager"];
  const C22_U = ["c22_primal_might", "c22_brawn_amadeus_cho", "c22_hulk_s_thunderclap", "c22_konstrari_charm", "c22_epic_fight", "c22_gamma_grotesque", "c22_origin_of_the_hulk", "c21_rhythm_wild", "c22_abomination_irradiated_brute", "c22_abomination_terrifying_titan", "mox41b_c21_anger", "c22_descendants_fury", "c22_force_of_vigor", "c22_loading_zone", "mox41_c8_monstrous_vortex", "c22_she_hulk_jade_defender", "c22_she_hulk_jennifer_walters", "c22_wolverine_claws_out", "c22_doc_samson_super_psychiatrist", "c22_red_hulk"];
  const C22_R = ["c22_hardened_scales", "c22_branching_evolution", "c22_hulk_strongest_there_is", "c22_the_earth_crystal", "c22_gratuitous_violence", "mox41_primal_vigor", "c22_unnatural_growth", "c22_world_war_hulk", "mox41_warstorm_surge", "c22_hulk_always_angry"];
  const C22_M = ["c22_bruce_banner", "c22_wolverine_best_there_is", "c22_hulk_brutal_brawler", "c22_earth_s_mightiest_heroes"];

  const all50 = C22_C.concat(C22_U, C22_R, C22_M).filter(id => !!C[id]);
  const rarities = {};
  for (const x of C22_C) rarities[x] = 'C';
  for (const x of C22_U) rarities[x] = 'U';
  for (const x of C22_R) rarities[x] = 'R';
  for (const x of C22_M) rarities[x] = 'M';

  MR.PACKS = MR.PACKS || {};
  MR.PACKS.c22 = {
    id: 'c22',
    code: 'C22',
    name: 'C22 · Bruce Banner / Hulk',
    g: '💚',
    el: 'VFM',
    img: 'art/packs/c22.webp',
    coverImage: 'art/packs/c22.webp',
    size: 8,
    price: (MR.ECONOMY && MR.ECONOMY.packPrice) || 28,
    personal: true,
    type: 'character',
    exclusive: true,
    sub: 'Sobre de personaje · 50 cartas',
    characterCardId: 'c22_bruce_banner',
    b1Printings: all50,
    common: C22_C.concat(C22_U).filter(id => !!C[id]),
    rare: C22_R.concat(C22_M).filter(id => !!C[id]),
    rarities,
    names: all50.map(x => (C[x] && C[x].name) || x),
    slots: [['common', 5], ['uncommon', 2], ['premium', 1]],
    mythicWeight: 0.5
  };

  // Tierras básicas temáticas de Marvel Super Heroes para Bruce Banner / Hulk
  if (MR.CHAR_LAND_SETS) MR.CHAR_LAND_SETS.hulk = 'msh';

  // Mazo base inicial de 20 cartas (solo para referencia del selector; el jugador arma desde sus sobres en Expedición y Rush)
  const HULK_STARTER_DECK = [
    ['c22_bruce_banner', 1], ['c22_universal_automaton', 2], ['c22_brawn_amadeus_cho', 1],
    ['c6_025', 2], ['c22_hulk_s_thunderclap', 1], ['c22_konstrari_charm', 1],
    ['c22_origin_of_the_hulk', 1], ['c22_search_for_tomorrow', 1], ['c22_colossal_collision', 1],
    ['c22_hulk_bruce_banner', 1],
    ['land_msh_V', 4], ['land_msh_F', 3], ['land_msh_M', 1]
  ];

  const hulkChar = {
    id: 'hulk',
    name: 'Bruce Banner',
    title: 'The Incredible Hulk',
    sub: 'Sobre C22 · Temur Gamma',
    path: 'Contadores +1/+1, Enfurecer y Poder Gamma',
    pitch: 'Transforma a Bruce Banner en The Incredible Hulk, multiplica contadores +1/+1 y arrasa el campo con poder Gamma y combates extra.',
    el: 'VFM',
    g: '💚',
    img: 'art/portraits/hulk.webp',
    portrait: 'art/portraits/hulk.webp',
    pack: 'c22',
    startPacks: ['c22', 'c22'],
    featured: 'c22_bruce_banner',
    characterCardId: 'c22_bruce_banner',
    signatureCardId: 'c22_bruce_banner',
    landSet: 'msh',
    deck: HULK_STARTER_DECK,
    tierLife: [10, 20, 20],
    playable: true,
    noRival: true
  };

  // Registrar SOLO como personaje seleccionable en Expedición y Rush (NO en MR.FOES ni MR.ACTS)
  if (MR.CHARACTERS) MR.CHARACTERS.hulk = hulkChar;
  if (MR.STARTERS) MR.STARTERS.hulk = Object.assign({}, hulkChar);
  if (MR.registerCharProfiles) {
    MR.registerCharProfiles('hulk', [
      {
        id: 'bruce_banner',
        name: 'Bruce Banner',
        title: 'The Incredible Hulk',
        img: 'art/portraits/hulk.webp',
        signatureCardId: 'c22_bruce_banner'
      }
    ]);
  }
})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);
