#!/usr/bin/env python3
"""
Genera los 12 nuevos sobres C (C8-C19) de 50 cartas modernas (LTR 2023+ / reprints modernos),
sus cartas nuevas en assets/content/c8-c19-packs.js, caras offline .webp en
assets/art/cards/c8_c19/, portadas de sobres assets/art/packs/c8..c19.png y el
script descargador de arte oficial Scryfall tools/descargar_arte_c8_c19.py.
"""
import json, os, re, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ART_CARDS_DIR = ROOT / "assets" / "art" / "cards" / "c8_c19"
ART_PACKS_DIR = ROOT / "assets" / "art" / "packs"
ART_PORTRAITS_DIR = ROOT / "assets" / "art"
OUT_JS = ROOT / "assets" / "content" / "c8-c19-packs.js"
OUT_DL = ROOT / "tools" / "descargar_arte_c8_c19.py"

ART_CARDS_DIR.mkdir(parents=True, exist_ok=True)
ART_PACKS_DIR.mkdir(parents=True, exist_ok=True)

# Helper para definir cartas nuevas limpiamente
# Campos: id, name, cost, type, sub, p, t, kw, text, mech, scryfall_set (opcional)
NEW_CARDS = {}

def card(cid, name, cost, ctype, sub="", p=None, t=None, kw=None, text="", mech=None, scryfall_set=None):
    d = {
        "name": name,
        "cost": cost,
        "type": ctype,
        "text": text,
        "art": f"art/cards/c8_c19/{cid}.webp",
    }
    if sub:
        d["sub"] = sub
    if p is not None:
        d["p"] = p
    if t is not None:
        d["t"] = t
    if kw:
        d["kw"] = kw
    if mech:
        d["mech"] = mech
    if scryfall_set:
        d["_set"] = scryfall_set
    NEW_CARDS[cid] = d
    return cid

# ═══════════════════════════════════════════════════════════════════════════
# FICHAS NUEVAS PARA C8–C19
# ═══════════════════════════════════════════════════════════════════════════
NEW_TOKENS = {
    "c35t_bear44": {"name": "Oso", "type": "creature", "sub": "Oso", "cost": "V", "p": 4, "t": 4, "token": True, "text": "Ficha de criatura Oso verde 4/4."},
    "c35t_bat22": {"name": "Murciélago", "type": "creature", "sub": "Murciélago", "cost": "N", "p": 2, "t": 2, "kw": ["flying"], "token": True, "text": "Vuela."},
    "c35t_otter11": {"name": "Nutria", "type": "creature", "sub": "Nutria", "cost": "MF", "p": 1, "t": 1, "kw": ["haste"], "token": True, "text": "Destreza."},
    "c35t_dino33": {"name": "Dinosaurio", "type": "creature", "sub": "Dinosaurio", "cost": "V", "p": 3, "t": 3, "kw": ["trample"], "token": True, "text": "Arrolla."},
    "c35t_dragon55": {"name": "Dragón", "type": "creature", "sub": "Dragón", "cost": "F", "p": 5, "t": 5, "kw": ["flying"], "token": True, "text": "Vuela."},
    "c35t_elem31": {"name": "Elemental", "type": "creature", "sub": "Elemental", "cost": "F", "p": 3, "t": 1, "kw": ["trample", "haste"], "token": True, "text": "Arrolla, prisa."},
    "c35t_dwarf21": {"name": "Enano", "type": "creature", "sub": "Enano", "cost": "F", "p": 2, "t": 1, "token": True, "text": "Ficha de criatura Enano rojo 2/1."},
}

# ═══════════════════════════════════════════════════════════════════════════
# CARTAS NUEVAS COMPARTIDAS / STAPLES MODERNOS (LTR 2023+)
# ═══════════════════════════════════════════════════════════════════════════
# Green staples
card("c35_rampant_growth", "Rampant Growth", "1V", "sorcery", text="Busca una tierra básica en tu biblioteca y ponla en el campo girada.", mech={"ops": [{"k": "ramp", "n": 1, "tapped": True}]}, scryfall_set="fdn")
card("c35_bite_down", "Bite Down", "1V", "instant", text="Una criatura objetivo que controlas hace daño igual a su fuerza a una criatura rival.", mech={"tg": "own", "ops": [{"k": "mech", "a": "c35Bite"}]}, scryfall_set="fdn")
card("c35_bushwhack", "Bushwhack", "V", "sorcery", text="Busca una tierra básica en tu biblioteca y ponla en tu mano, o una criatura que controlas lucha contra una criatura rival.", mech={"ops": [{"k": "ramp", "n": 1, "toHand": True}]}, scryfall_set="fdn")
card("c35_snakeskin_veil", "Snakeskin Veil", "V", "instant", text="Pon un contador +1/+1 sobre una criatura objetivo que controlas. Gana antimaleficio hasta el final del turno.", mech={"tg": "own", "ops": [{"k": "ctr", "n": 1, "w": "t"}, {"k": "mech", "a": "c35HexTurn"}]}, scryfall_set="otj")
card("c35_ram_through", "Ram Through", "1V", "instant", text="Una criatura objetivo que controlas hace daño igual a su fuerza a una criatura rival.", mech={"tg": "own", "ops": [{"k": "mech", "a": "c35Bite"}]}, scryfall_set="j25")
card("c35_beast_within", "Beast Within", "2V", "instant", text="Destruye el permanente objetivo que no sea tierra. Su controlador crea una ficha Bestia 3/3.", mech={"tg": "opp_perm", "ops": [{"k": "destroy", "w": "t"}, {"k": "mech", "a": "c35OppBeast"}]}, scryfall_set="ltc")
card("c35_garruks_uprising", "Garruk's Uprising", "2V", "enchantment", text="Tus criaturas tienen arrollar. Al entrar, si controlas una criatura con fuerza 4+, roba 1 carta. Cuando entre una criatura con fuerza 4+, roba 1 carta.", mech={"static": {"allOwnKw": "trample"}, "etb": [{"k": "mech", "a": "c35FerociousDraw"}], "garrukUprising35": True}, scryfall_set="fdn")
card("c35_up_beanstalk", "Up the Beanstalk", "1V", "enchantment", text="Al entrar, roba 1 carta. Siempre que lances un hechizo con coste de maná 5 o más, roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}], "beanstalk35": True}, scryfall_set="woe")
card("c35_heroic_interv", "Heroic Intervention", "1V", "instant", text="Los permanentes que controlas ganan antimaleficio e indestructible hasta el final del turno.", mech={"ops": [{"k": "mech", "a": "c35TeamProtect"}]}, scryfall_set="ltc")
card("c35_return_wild", "Return of the Wildspeaker", "4V", "instant", text="Roba cartas igual a la mayor fuerza entre las criaturas no Humano que controlas.", mech={"ops": [{"k": "mech", "a": "c35DrawMaxPower"}]}, scryfall_set="ltc")
card("c35_tribute_world_tree", "Tribute to the World Tree", "VVV", "enchantment", text="Siempre que una criatura entre bajo tu control, roba 1 carta si su fuerza es 3 o más; si no, pon dos contadores +1/+1 sobre ella.", mech={"tributeTree35": True}, scryfall_set="mom")
card("c35_delighted_halfling", "Delighted Halfling", "V", "creature", "Mediano Ciudadano", 1, 2, text="{T}: Agrega {1} o un maná de cualquier color.", mech={"mana": "SMNFV"}, scryfall_set="ltr")
card("c35_fanatic_rhonas", "Fanatic of Rhonas", "1V", "creature", "Serpiente Druida", 1, 4, text="{T}: Agrega {V}. Si controlas una criatura con fuerza 4+, agrega {V}{V}{V}{V}.", mech={"mana": "V", "fanaticRhonas35": True}, scryfall_set="mh3")
card("c35_archdruids_charm", "Archdruid's Charm", "VVV", "instant", text="Roba 1 carta y pon un contador +1/+1 sobre una criatura objetivo, o haz que muerda a una criatura rival.", mech={"ops": [{"k": "draw", "n": 1}, {"k": "mech", "a": "c35BiteBest"}]}, scryfall_set="mkm")
card("c35_great_henge", "The Great Henge", "7VV", "artifact", text="Cuesta {X} menos, donde X es la mayor fuerza entre tus criaturas. {T}: Agrega {V}{V} y ganas 2 vidas. Cuando entre una criatura, pon +1/+1 y roba 1 carta.", mech={"greatHenge35": True, "mana": "VV"}, scryfall_set="cmm")
card("c35_craterhoof", "Craterhoof Behemoth", "5VVV", "creature", "Bestia", 5, 5, ["haste"], "Prisa. Al entrar, tus criaturas ganan arrollar y +X/+X hasta el final del turno, donde X es el número de criaturas que controlas.", mech={"etb": [{"k": "mech", "a": "c35Craterhoof"}]}, scryfall_set="tdm")
card("c35_overwhelming_stampede", "Overwhelming Stampede", "3VV", "sorcery", text="Tus criaturas ganan arrollar y +X/+X hasta el final del turno, donde X es la mayor fuerza entre ellas.", mech={"ops": [{"k": "mech", "a": "c35Stampede"}]}, scryfall_set="fdn")

# White staples
card("c35_path_to_exile", "Path to Exile", "S", "instant", text="Exilia la criatura objetivo. Su controlador busca una tierra básica.", mech={"tg": "opp", "ops": [{"k": "destroy", "w": "t"}]}, scryfall_set="otj")
card("c35_get_lost", "Get Lost", "1S", "instant", text="Destruye la criatura o encantamiento objetivo.", mech={"tg": "opp", "ops": [{"k": "destroy", "w": "t"}]}, scryfall_set="lci")
card("c35_stroke_midnight", "Stroke of Midnight", "2S", "instant", text="Destruye el permanente objetivo que no sea tierra. Su controlador crea un Humano 1/1.", mech={"tg": "opp_perm", "ops": [{"k": "destroy", "w": "t"}]}, scryfall_set="woe")
card("c35_flowering_tree", "Flowering of the White Tree", "SS", "enchantment", text="Las criaturas legendarias que controlas obtienen +2/+1 y rebatir {1}. Las demás criaturas que controlas obtienen +1/+1.", mech={"static": {"allOwnP": 1, "allOwnT": 1}}, scryfall_set="ltr")
card("c35_authority_consuls", "Authority of the Consuls", "S", "enchantment", text="Las criaturas rivales entran giradas. Siempre que una criatura rival entre, ganas 1 vida.", mech={"authority35": True}, scryfall_set="fdn")
card("c35_teferis_protection", "Teferi's Protection", "2S", "instant", text="Tus criaturas ganan antimaleficio e indestructible hasta tu próximo turno y ganas 4 vidas.", mech={"ops": [{"k": "mech", "a": "c35TeamProtect"}, {"k": "gain", "n": 4}]}, scryfall_set="cmm")
card("c35_smothering_tithe", "Smothering Tithe", "3S", "enchantment", text="Al comienzo de tu mantenimiento, crea una ficha de Tesoro.", mech={"upkeep": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="wot")
card("c35_akromas_will", "Akroma's Will", "3S", "instant", text="Tus criaturas ganan volar, vigilancia, golpear primero, vínculo vital e indestructible hasta el final del turno.", mech={"ops": [{"k": "mech", "a": "c35AkromaWill"}]}, scryfall_set="lcc")

# Blue / Black / Red / Colorless staples
card("c35_counterspell", "Counterspell", "MM", "instant", text="Contrarresta el hechizo objetivo.", mech={"counter": True}, scryfall_set="fdn")
card("c35_brainstorm", "Brainstorm", "M", "instant", text="Roba tres cartas y luego devuelve dos cartas al tope de tu biblioteca.", mech={"ops": [{"k": "draw", "n": 2}]}, scryfall_set="ltc")
card("c35_ponder", "Ponder", "M", "sorcery", text="Adivina 2 y roba 1 carta.", mech={"ops": [{"k": "mech", "a": "c35Scry", "n": 2}, {"k": "draw", "n": 1}]}, scryfall_set="ltc")
card("c35_preordain", "Desculpting Blast", "1M", "instant", text="Regresa el permanente rival objetivo a la mano y crea una ficha 1/1.", mech={"tg": "opp", "ops": [{"k": "bounce", "w": "t"}, {"k": "b2", "a": "token", "id": "bt_soldier", "n": 1}]}, scryfall_set="eoe")
card("c35_arcane_denial", "Arcane Denial", "1M", "instant", text="Contrarresta el hechizo objetivo. Robas 1 carta.", mech={"counter": True, "ops": [{"k": "draw", "n": 1}]}, scryfall_set="otc")
card("c35_offer_refuse", "An Offer You Can't Refuse", "M", "instant", text="Contrarresta un hechizo que no sea de criatura.", mech={"counter": True}, scryfall_set="fdn")
card("c35_frantic_search", "Frantic Search", "2M", "instant", text="Roba 2 cartas, descarta 2 y agrega {M}{M}.", mech={"ops": [{"k": "draw", "n": 2}, {"k": "mech", "a": "c35AddMana", "colors": "MM"}]}, scryfall_set="cmm")
card("c35_go_for_throat", "Go for the Throat", "1N", "instant", text="Destruye la criatura objetivo que no sea artefacto.", mech={"tg": "opp", "ops": [{"k": "destroy", "w": "t"}]}, scryfall_set="fdn")
card("c35_feed_the_swarm", "Feed the Swarm", "1N", "sorcery", text="Destruye la criatura o encantamiento rival objetivo. Pierdes 2 vidas.", mech={"tg": "opp", "ops": [{"k": "destroy", "w": "t"}, {"k": "lose", "n": 2}]}, scryfall_set="fdn")
card("c35_dark_ritual", "Dark Ritual", "N", "instant", text="Agrega {N}{N}{N}.", mech={"ops": [{"k": "mech", "a": "c35AddMana", "colors": "NNN"}]}, scryfall_set="sta")
card("c35_village_rites", "Village Rites", "N", "instant", text="Roba 2 cartas.", mech={"ops": [{"k": "draw", "n": 2}]}, scryfall_set="fdn")
card("c35_deadly_dispute", "Deadly Dispute", "1N", "instant", text="Roba 2 cartas y crea una ficha de Tesoro.", mech={"ops": [{"k": "draw", "n": 2}, {"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="drc")
card("c35_sign_in_blood", "Sign in Blood", "NN", "sorcery", text="Roba 2 cartas y pierdes 2 vidas.", mech={"ops": [{"k": "draw", "n": 2}, {"k": "lose", "n": 2}]}, scryfall_set="fdn")
card("c35_heros_downfall", "Hero's Downfall", "1NN", "instant", text="Destruye la criatura objetivo.", mech={"tg": "opp", "ops": [{"k": "destroy", "w": "t"}]}, scryfall_set="fdn")
card("c35_phyrexian_arena", "Phyrexian Arena", "1NN", "enchantment", text="Al comienzo de tu mantenimiento, roba 1 carta y pierdes 1 vida.", mech={"upkeep": [{"k": "draw", "n": 1}, {"k": "lose", "n": 1}]}, scryfall_set="fdn")
card("c35_toxic_deluge", "Toxic Deluge", "2N", "sorcery", text="Paga 3 vidas: todas las criaturas reciben -3/-3 hasta el final del turno.", mech={"ops": [{"k": "lose", "n": 3}, {"k": "mech", "a": "c35MassDebuff", "n": 3}]}, scryfall_set="mh3")
card("c35_reanimate", "Reanimate", "N", "sorcery", text="Regresa una criatura de tu cementerio al campo de batalla. Pierdes 2 vidas.", mech={"ops": [{"k": "mech", "a": "c35Reanimate"}, {"k": "lose", "n": 2}]}, scryfall_set="otp")
card("c35_lightning_bolt", "Lightning Bolt", "F", "instant", text="Hace 3 puntos de daño a cualquier objetivo.", mech={"tg": "any", "ops": [{"k": "dmg", "n": 3, "w": "t"}]}, scryfall_set="fdn")
card("c35_chaos_warp", "Chaos Warp", "2F", "instant", text="Destruye el permanente objetivo rival.", mech={"tg": "opp_perm", "ops": [{"k": "destroy", "w": "t"}]}, scryfall_set="tdc")
card("c35_blasphemous_act", "Blasphemous Act", "8F", "sorcery", text="Cuesta {1} menos por cada criatura en el campo. Hace 13 daños a cada criatura.", mech={"blasphemous35": True, "ops": [{"k": "mech", "a": "c35MassDmg", "n": 13}]}, scryfall_set="tdc")
card("c35_jeskas_will", "Jeska's Will", "2F", "sorcery", text="Agrega {F}{F}{F}{F} y roba 2 cartas.", mech={"ops": [{"k": "mech", "a": "c35AddMana", "colors": "FFFF"}, {"k": "draw", "n": 2}]}, scryfall_set="mkc")
card("c35_seething_song", "Seething Song", "2F", "instant", text="Agrega {F}{F}{F}{F}{F}.", mech={"ops": [{"k": "mech", "a": "c35AddMana", "colors": "FFFFF"}]}, scryfall_set="c21")
card("c35_big_score", "Big Score", "3F", "instant", text="Roba 2 cartas y crea dos fichas de Tesoro.", mech={"ops": [{"k": "draw", "n": 2}, {"k": "b2", "a": "token", "id": "ct_treasure", "n": 2}]}, scryfall_set="tdc")
card("c35_ruby_medallion", "Ruby Medallion", "2", "artifact", text="Los hechizos rojos que lanzas cuestan {1} menos.", mech={"medallion35": "F"}, scryfall_set="mh3")
card("c35_jet_medallion", "Jet Medallion", "2", "artifact", text="Los hechizos negros que lanzas cuestan {1} menos.", mech={"medallion35": "N"}, scryfall_set="mh3")
card("c35_arcane_signet", "Arcane Signet", "2", "artifact", text="{T}: Agrega un maná de cualquier color.", mech={"mana": "SMNFV"}, scryfall_set="fdn")
card("c35_coat_of_arms", "Coat of Arms", "5", "artifact", text="Cada criatura obtiene +1/+1 por cada otra criatura en el campo que comparta un tipo con ella.", mech={"coatOfArms35": True}, scryfall_set="blc")

# ═══════════════════════════════════════════════════════════════════════════
# C8 · GHALTA (Dinosaurios Mono-Verde, sin solaparse con Pantlaza C5)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_ghalta_stampede", "Ghalta, Stampede Tyrant", "5VVV", "creature", "Anciano Dinosaurio", 12, 12, ["trample"], "Arrolla. Cuando Ghalta entre al campo, pon cualquier cantidad de cartas de criatura de tu mano en el campo de batalla.", mech={"etb": [{"k": "mech", "a": "c35GhaltaStampede"}]}, scryfall_set="lci")
card("c35_vaultborn_tyrant", "Vaultborn Tyrant", "5VV", "creature", "Dinosaurio", 6, 6, ["trample"], "Arrolla. Al entrar o cuando entre otra criatura con fuerza 4+, ganas 3 vidas y robas 1 carta.", mech={"etb": [{"k": "gain", "n": 3}, {"k": "draw", "n": 1}], "vaultborn35": True}, scryfall_set="big")
card("c35_tyrranax_rex", "Tyrranax Rex", "4VVV", "creature", "Pirexiano Dinosaurio", 8, 8, ["trample", "haste"], "Arrolla, prisa. Rebatir {4}.", mech={}, scryfall_set="one")
card("c35_pugnacious_hammer", "Pugnacious Hammerskull", "2V", "creature", "Dinosaurio", 6, 6, text="Potente Dinosaurio 6/6 de coste 3.", mech={}, scryfall_set="lci")
card("c35_nurturing_bristle", "Nurturing Bristleback", "5VV", "creature", "Dinosaurio", 5, 5, text="Al entrar, crea una ficha Dinosaurio 3/3 con arrollar.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_dino33", "n": 1}]}, scryfall_set="lci")
card("c35_armored_kincaller", "Armored Kincaller", "2V", "creature", "Dinosaurio", 3, 3, text="Al entrar, si controlas otro Dinosaurio, ganas 3 vidas.", mech={"etb": [{"k": "gain", "n": 3}]}, scryfall_set="lci")
card("c35_cavern_stomper", "Cavern Stomper", "4VV", "creature", "Dinosaurio", 7, 7, text="Al entrar, adivina 2.", mech={"etb": [{"k": "mech", "a": "c35Scry", "n": 2}]}, scryfall_set="lci")
card("c35_pathfinding_axejaw", "Pathfinding Axejaw", "3V", "creature", "Dinosaurio", 4, 3, text="Al entrar, pon un contador +1/+1 sobre él o roba 1 carta.", mech={"etb": [{"k": "ctr", "n": 1, "w": "self"}]}, scryfall_set="lci")
card("c35_thrashing_bronto", "Thrashing Brontodon", "1VV", "creature", "Dinosaurio", 3, 4, text="Resistente defensor Dinosaurio 3/4.", mech={}, scryfall_set="lci")
card("c35_poison_dart_frog", "Poison Dart Frog", "1V", "creature", "Rana", 1, 1, ["reach", "deathtouch"], "Alcance, toque mortal. {T}: Agrega un maná de cualquier color.", mech={"mana": "SMNFV"}, scryfall_set="lci")
card("c35_huatli_final_strike", "Huatli's Final Strike", "2V", "instant", text="Una criatura objetivo que controlas obtiene +1/+0 y hace daño igual a su fuerza a una criatura rival.", mech={"tg": "own", "ops": [{"k": "pump", "w": "t", "p": 1, "t": 0}, {"k": "mech", "a": "c35Bite"}]}, scryfall_set="lci")
card("c35_staggering_size", "Staggering Size", "1V", "instant", text="La criatura objetivo obtiene +3/+3 y gana arrollar hasta el final del turno.", mech={"tg": "own", "ops": [{"k": "pump", "w": "t", "p": 3, "t": 3, "kw": ["trample"]}]}, scryfall_set="lci")
card("c35_presence_ages", "In the Presence of Ages", "2V", "instant", text="Mira las 4 primeras cartas de tu biblioteca y roba 1 carta.", mech={"ops": [{"k": "mech", "a": "c35Scry", "n": 3}, {"k": "draw", "n": 1}]}, scryfall_set="lci")
card("c35_colossal_majesty", "Colossal Majesty", "2V", "enchantment", text="Al comienzo de tu mantenimiento, si controlas una criatura con fuerza 4+, roba 1 carta.", mech={"upkeep": [{"k": "mech", "a": "c35FerociousDraw"}]}, scryfall_set="lcc")
card("c35_surrak_goreclaw", "Surrak and Goreclaw", "4VV", "creature", "Humano Oso", 6, 5, ["trample"], "Arrolla. Las otras criaturas que controlas entran con un contador +1/+1 y prisa.", mech={"surrak35": True}, scryfall_set="mom")
card("c35_rishkars_expertise", "Rishkar's Expertise", "4VV", "sorcery", text="Roba cartas igual a la mayor fuerza entre las criaturas que controlas.", mech={"ops": [{"k": "mech", "a": "c35DrawMaxPower"}]}, scryfall_set="lcc")
card("c35_carnage_tyrant", "Carnage Tyrant", "4VV", "creature", "Dinosaurio", 7, 6, ["trample", "hexproof"], "Arrolla, antimaleficio.", mech={}, scryfall_set="lcc")
card("c35_regal_imperiosaur", "Regal Imperiosaur", "1VV", "creature", "Dinosaurio", 5, 4, text="Los otros Dinosaurios que controlas obtienen +1/+1.", mech={"lord": {"sub": "Dinosaurio", "p": 1, "t": 1}}, scryfall_set="dft")
card("c35_agonasaur_rex", "Agonasaur Rex", "3VV", "creature", "Dinosaurio", 8, 8, ["trample"], "Arrolla.", mech={}, scryfall_set="dft")
card("c35_stampeding_scurryfoot", "Stampeding Scurryfoot", "V", "creature", "Dinosaurio", 1, 1, text="Al atacar, pon un contador +1/+1 sobre él.", mech={"attack": [{"k": "ctr", "n": 1, "w": "self"}]}, scryfall_set="dft")
card("c35_hazard_dunes", "Hazard of the Dunes", "3V", "creature", "Dinosaurio", 4, 4, ["reach", "trample"], "Alcance, arrollar.", mech={}, scryfall_set="dft")
card("c35_lumbering_worldwagon", "Lumbering Worldwagon", "2V", "artifact", "Vehículo", 4, 4, text="Al atacar, busca una tierra básica y ponla girada.", mech={"attack": [{"k": "ramp", "n": 1, "tapped": True}]}, scryfall_set="dft")
card("c35_tranquil_frillback", "Tranquil Frillback", "2V", "creature", "Dinosaurio", 3, 3, text="Al entrar, ganas 4 vidas.", mech={"etb": [{"k": "gain", "n": 4}]}, scryfall_set="mat")
card("c35_palani_hatcher_g", "Bramble Familiar", "1V", "creature", "Elemental Mapache", 2, 2, text="{T}: Agrega {V}.", mech={"mana": "V"}, scryfall_set="woe")
card("c35_bighorner_rancher", "Bighorner Rancher", "4V", "creature", "Bestia", 5, 5, text="{T}: Agrega {V}{V}{V}.", mech={"mana": "VVV"}, scryfall_set="pip")
card("c35_goreclaw_dino_friend", "Selvala's Stampede", "4VV", "sorcery", text="Crea dos fichas Dinosaurio 3/3 con arrollar.", mech={"ops": [{"k": "b2", "a": "token", "id": "c35t_dino33", "n": 2}]}, scryfall_set="cmm")
card("c35_monstrous_vortex", "Monstrous Vortex", "3V", "enchantment", text="Siempre que lances una criatura con fuerza 5+, roba 1 carta.", mech={"beanstalk35": True}, scryfall_set="mh3")
card("c35_thunderfoot_baloth", "Thunderfoot Baloth", "4VV", "creature", "Bestia", 6, 6, ["trample"], "Arrolla. Las otras criaturas que controlas obtienen +2/+2 y arrollar.", mech={"static": {"allOwnP": 2, "allOwnT": 2, "allOwnKw": "trample"}}, scryfall_set="lcc")

# ═══════════════════════════════════════════════════════════════════════════
# C9 · ARAHBO (Gatos Mono-Blanco + Sinergias de Tokens + Ojer Taq)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_ojer_taq", "Ojer Taq, Deepest Foundation", "4SS", "creature", "Dios", 6, 6, ["vigilance"], "Vigilancia. Si uno o más tokens de criatura fueran a crearse bajo tu control, en lugar de eso se crea el TRIPLE de esa cantidad.", mech={"tokenMult35": 3}, scryfall_set="lci")
card("c35_mondrak", "Mondrak, Glory Dominus", "2SS", "creature", "Pirexiano Horror", 4, 4, text="Si uno o más tokens fueran a crearse bajo tu control, en lugar de eso se crea el DOBLE de esa cantidad.", mech={"tokenMult35": 2}, scryfall_set="one")
card("c35_elspeth_storm", "Elspeth, Storm Slayer", "3SS", "creature", "Planeswalker", 4, 4, ["flying"], "Vuela. Duplica los tokens que creas. Al entrar y en tu mantenimiento, crea un Gato 1/1.", mech={"tokenMult35": 2, "etb": [{"k": "b2", "a": "token", "id": "ct_cat", "n": 1}], "upkeep": [{"k": "b2", "a": "token", "id": "ct_cat", "n": 1}]}, scryfall_set="tdm")
card("c35_anointed_procession", "Anointed Procession", "3S", "enchantment", text="Si un efecto fuera a crear uno o más tokens bajo tu control, crea el doble en su lugar.", mech={"tokenMult35": 2}, scryfall_set="spg")
card("c35_caretakers_talent", "Caretaker's Talent", "2S", "enchantment", "Clase", text="Nivel 1: Al entrar un token (1/turno), roba 1 carta. Nivel 2 ({S}): Crea una copia de un token que controlas. Nivel 3 ({3}{S}): Tus fichas de criatura obtienen +2/+2.", mech={"caretaker35": True, "act": [{"cost": "S", "sorcery": True, "c35LevelReq": 1, "label": "Nivel 2 ({S}): copiar token", "ops": [{"k": "mech", "a": "c35CaretakerLvl2"}]}, {"cost": "3S", "sorcery": True, "c35LevelReq": 2, "label": "Nivel 3 ({3}{S}): fichas +2/+2", "ops": [{"k": "mech", "a": "c35CaretakerLvl3"}]}]}, scryfall_set="blb")
card("c35_king_of_pride", "King of the Pride", "2S", "creature", "Gato", 2, 1, text="Los otros Gatos que controlas obtienen +2/+1.", mech={"lord": {"sub": "Gato", "p": 2, "t": 1}}, scryfall_set="mh1")
card("c35_feline_sovereign", "Feline Sovereign", "2S", "creature", "Gato", 2, 3, text="Los otros Gatos que controlas obtienen +1/+1 y protección.", mech={"lord": {"sub": "Gato", "p": 1, "t": 1}}, scryfall_set="m21")
card("c35_brimaz", "Brimaz, King of Oreskos", "1SS", "creature", "Gato Soldado", 3, 4, ["vigilance"], "Vigilancia. Cuando Brimaz ataque, crea un Gato Soldado 1/1.", mech={"attack": [{"k": "b2", "a": "token", "id": "ct_cat", "n": 1}]}, scryfall_set="j25")
card("c35_kaheera", "Kaheera, the Orphanguard", "1SS", "creature", "Gato Bestia", 3, 2, ["vigilance"], "Vigilancia. Los otros Gatos que controlas obtienen +1/+1 y vigilancia.", mech={"lord": {"sub": "Gato", "p": 1, "t": 1, "kw": "vigilance"}}, scryfall_set="mul")
card("c35_skyhunter_strike", "Skyhunter Strike Force", "2S", "creature", "Gato Caballero", 2, 2, ["flying"], "Vuela. Al atacar, tus otras criaturas obtienen +1/+1 hasta el final del turno.", mech={"attack": [{"k": "mech", "a": "c35TeamPump", "p": 1, "t": 1}]}, scryfall_set="onc")
card("c35_kemba_kha", "Kemba, Kha Enduring", "1S", "creature", "Gato Clérigo", 2, 2, text="Los otros Gatos que controlas obtienen +1/+1.", mech={"lord": {"sub": "Gato", "p": 1, "t": 1}}, scryfall_set="one")
card("c35_kutzils_flanker", "Kutzil's Flanker", "2S", "creature", "Gato Guerrero", 3, 1, ["flash"], "Destello. Al entrar, pon dos contadores +1/+1 sobre él o gana 2 vidas y adivina 2.", mech={"etb": [{"k": "ctr", "n": 2, "w": "self"}]}, scryfall_set="lci")
card("c35_exemplar_light", "Exemplar of Light", "2SS", "creature", "Ángel", 3, 3, ["flying"], "Vuela. Al entrar, ganas 2 vidas y robas 1 carta.", mech={"etb": [{"k": "gain", "n": 2}, {"k": "draw", "n": 1}]}, scryfall_set="fdn")
card("c35_hinterland_sanct", "Hinterland Sanctifier", "S", "creature", "Conejo Clérigo", 1, 2, text="Siempre que otra criatura entre bajo tu control, ganas 1 vida.", mech={"soulWarden35": True}, scryfall_set="fdn")
card("c35_hop_to_it", "Hop to It", "2S", "sorcery", text="Crea tres fichas de Gato 1/1.", mech={"ops": [{"k": "b2", "a": "token", "id": "ct_cat", "n": 3}]}, scryfall_set="blb")
card("c35_raise_alarm", "Raise the Alarm", "1S", "instant", text="Crea dos fichas de Gato Soldado 1/1.", mech={"ops": [{"k": "b2", "a": "token", "id": "ct_cat", "n": 2}]}, scryfall_set="fdn")
card("c35_claws_out", "Claws Out", "3SS", "instant", text="Las criaturas que controlas obtienen +2/+2 hasta el final del turno.", mech={"ops": [{"k": "mech", "a": "c35TeamPump", "p": 2, "t": 2}]}, scryfall_set="fdn")
card("c35_leonin_warleader", "Leonin Warleader", "2SS", "creature", "Gato Soldado", 4, 4, text="Cuando ataque, crea dos fichas de Gato 1/1 con vínculo vital.", mech={"attack": [{"k": "b2", "a": "token", "id": "ct_cat_life", "n": 2}]}, scryfall_set="j25")
card("c35_pridemalkin_w", "Jazal Goldmane", "2SS", "creature", "Gato Guerrero", 4, 4, ["first"], "Golpear primero. Al atacar, tus otras criaturas obtienen +2/+2 hasta el final del turno.", mech={"attack": [{"k": "mech", "a": "c35TeamPump", "p": 2, "t": 2}]}, scryfall_set="j25")
card("c35_ajani_caller", "Ajani, Caller of the Pride", "1SS", "creature", "Gato Planeswalker", 3, 3, text="Al entrar, pon dos contadores +1/+1 sobre una criatura y crea dos Gatos 1/1.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_cat", "n": 2}]}, scryfall_set="fdn")
card("c35_felidar_retreat", "Felidar Retreat", "3S", "enchantment", text="Al comienzo de tu mantenimiento, crea un Gato Bestia 2/2.", mech={"upkeep": [{"k": "b2", "a": "token", "id": "bt_catbeast", "n": 1}]}, scryfall_set="fdn")
card("c35_cat_collector", "Cat Collector", "2S", "creature", "Humano Ciudadano", 3, 2, text="Al entrar, crea una ficha de Comida y un Gato 1/1.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}, {"k": "b2", "a": "token", "id": "ct_cat", "n": 1}]}, scryfall_set="fdn")
card("c35_healers_hawk", "Healer's Hawk", "S", "creature", "Ave", 1, 1, ["flying", "lifelink"], "Vuela, vínculo vital.", mech={}, scryfall_set="fdn")
card("c35_guide_of_souls", "Guide of Souls", "S", "creature", "Humano Clérigo", 1, 2, text="Siempre que otra criatura entre bajo tu control, ganas 1 vida.", mech={"soulWarden35": True}, scryfall_set="mh3")
card("c35_leonin_skyhunter", "Leonin Skyhunter", "SS", "creature", "Gato Caballero", 2, 2, ["flying"], "Vuela.", mech={}, scryfall_set="fdn")
card("c35_pride_conquerors", "Pride of Conquerors", "1S", "instant", text="Las criaturas que controlas obtienen +2/+2 hasta el final del turno.", mech={"ops": [{"k": "mech", "a": "c35TeamPump", "p": 2, "t": 2}]}, scryfall_set="rix")
card("c35_canyon_lynx", "Basri's Acolyte", "2SS", "creature", "Gato Clérigo", 2, 3, ["lifelink"], "Vínculo vital. Al entrar, pon un contador +1/+1 sobre hasta dos criaturas.", mech={"etb": [{"k": "mech", "a": "c35BuffTwo"}]}, scryfall_set="j25")
card("c35_pack_leader_cat", "Prowling Felidar", "3S", "creature", "Gato Bestia", 2, 3, ["vigilance"], "Vigilancia. Al entrar, pon un contador +1/+1 sobre él.", mech={"etb": [{"k": "ctr", "n": 1, "w": "self"}]}, scryfall_set="j25")
card("c35_white_suns_twilight", "White Sun's Twilight", "2SS", "sorcery", text="Ganas 3 vidas y creas tres fichas de Gato 1/1.", mech={"ops": [{"k": "gain", "n": 3}, {"k": "b2", "a": "token", "id": "ct_cat", "n": 3}]}, scryfall_set="one")
card("c35_grand_crescendo", "Grand Crescendo", "2SS", "instant", text="Crea dos fichas de Gato 1/1 y tus criaturas ganan indestructible hasta el final del turno.", mech={"ops": [{"k": "b2", "a": "token", "id": "ct_cat", "n": 2}, {"k": "mech", "a": "c35TeamProtect"}]}, scryfall_set="ncc")
card("c35_leonin_abunas", "Cubwarden", "3S", "creature", "Gato", 3, 5, ["lifelink"], "Vínculo vital. Al entrar, crea dos fichas de Gato 1/1 con vínculo vital.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_cat_life", "n": 2}]}, scryfall_set="j25")
card("c35_sunfall_cat", "Intangible Virtue", "1S", "enchantment", text="Las fichas de criatura que controlas obtienen +1/+1 y tienen vigilancia.", mech={"tokenLord35": {"p": 1, "t": 1, "kw": "vigilance"}}, scryfall_set="wot")

# ═══════════════════════════════════════════════════════════════════════════
# C10 · GRIMGRIN (Zombies Modernos Dimir)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_wilhelt", "Wilhelt, the Rotcleaver", "2MN", "creature", "Zombi Guerrero", 3, 3, text="Siempre que otro Zombi que controlas muera, crea una ficha Zombi 2/2. Al final de tu turno, puedes robar 1 carta.", mech={"wilhelt35": True}, scryfall_set="mic")
card("c35_scarab_god", "The Scarab God", "3MN", "creature", "Dios", 5, 5, text="Al comienzo de tu mantenimiento, el rival pierde X vidas y adivinas X, donde X es el número de Zombis que controlas.", mech={"upkeep": [{"k": "mech", "a": "c35ScarabUpkeep"}]}, scryfall_set="cmm")
card("c35_geralf_fleshwright", "Geralf, the Fleshwright", "2M", "creature", "Humano Hechicero", 2, 3, text="Siempre que lances un hechizo de Zombi o tu segundo hechizo del turno, crea un Zombi 2/2.", mech={"geralf35": True}, scryfall_set="otj")
card("c35_mikaeus_unhallowed", "Mikaeus, the Unhallowed", "3NNN", "creature", "Zombi Clérigo", 5, 5, text="Las otras criaturas no Humano que controlas obtienen +1/+1.", mech={"lord": {"sub": "Zombi", "p": 1, "t": 1}}, scryfall_set="inr")
card("c35_gisa_hellraiser", "Gisa, the Hellraiser", "3NN", "creature", "Humano Hechicero", 4, 4, text="Los Zombis que controlas obtienen +1/+1 y amenaza. Al entrar, crea dos Zombis 2/2.", mech={"lord": {"sub": "Zombi", "p": 1, "t": 1, "kw": "menace"}, "etb": [{"k": "b2", "a": "token", "id": "bt_zombie", "n": 2}]}, scryfall_set="otj")
card("c35_death_baron", "Death Baron", "1NN", "creature", "Zombi Hechicero", 2, 2, text="Los otros Zombis que controlas obtienen +1/+1 y toque mortal.", mech={"lord": {"sub": "Zombi", "p": 1, "t": 1, "kw": "deathtouch"}}, scryfall_set="fdn")
card("c35_lord_accursed", "Lord of the Accursed", "2N", "creature", "Zombi", 2, 3, text="Los otros Zombis que controlas obtienen +1/+1 y amenaza.", mech={"lord": {"sub": "Zombi", "p": 1, "t": 1, "kw": "menace"}}, scryfall_set="drc")
card("c35_gravecrawler", "Gravecrawler", "N", "creature", "Zombi", 2, 1, text="No puede bloquear. Puedes lanzarlo desde el cementerio si controlas un Zombi.", mech={"gravecrawler35": True}, scryfall_set="inr")
card("c35_carrion_feeder", "Carrion Feeder", "N", "creature", "Zombi", 1, 1, text="Agresivo Zombi de turno 1.", mech={}, scryfall_set="mh3")
card("c35_cryptbreaker", "Cryptbreaker", "N", "creature", "Zombi", 1, 1, text="{1}{N}, {T}: Crea una ficha de Zombi 2/2.", mech={"act": [{"cost": "1N", "tap": True, "ops": [{"k": "b2", "a": "token", "id": "bt_zombie", "n": 1}]}]}, scryfall_set="drc")
card("c35_relentless_dead", "Relentless Dead", "NN", "creature", "Zombi", 2, 2, ["menace"], "Amenaza.", mech={}, scryfall_set="inr")
card("c35_bladestitched_skaab", "Bladestitched Skaab", "MN", "creature", "Zombi Soldado", 2, 3, text="Los otros Zombis que controlas obtienen +1/+0.", mech={"lord": {"sub": "Zombi", "p": 1, "t": 0}}, scryfall_set="inr")
card("c35_hordewing_skaab", "Hordewing Skaab", "4M", "creature", "Zombi Horror", 3, 3, ["flying"], "Vuela. Los otros Zombis que controlas tienen volar.", mech={"lord": {"sub": "Zombi", "p": 0, "t": 0, "kw": "flying"}}, scryfall_set="drc")
card("c35_cleaver_skaab", "Cleaver Skaab", "3M", "creature", "Zombi", 2, 4, text="Al entrar, crea una ficha Zombi 2/2.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_zombie", "n": 1}]}, scryfall_set="drc")
card("c35_rooftop_storm", "Rooftop Storm", "5M", "enchantment", text="Tus hechizos de Zombi cuestan {4} menos.", mech={"rooftop35": True}, scryfall_set="inr")
card("c35_necroduality", "Necroduality", "3M", "enchantment", text="Siempre que un Zombi que no sea ficha entre bajo tu control, crea una ficha Zombi 2/2.", mech={"necroduality35": True}, scryfall_set="inr")
card("c35_dreadhorde_invasion", "Dreadhorde Invasion", "1N", "enchantment", text="Al comienzo de tu mantenimiento, pierdes 1 vida y creas un Zombi 2/2.", mech={"upkeep": [{"k": "lose", "n": 1}, {"k": "b2", "a": "token", "id": "bt_zombie", "n": 1}]}, scryfall_set="drc")
card("c35_endless_ranks", "Endless Ranks of the Dead", "2NN", "enchantment", text="Al comienzo de tu mantenimiento, crea un Zombi 2/2.", mech={"upkeep": [{"k": "b2", "a": "token", "id": "bt_zombie", "n": 1}]}, scryfall_set="drc")
card("c35_gray_merchant", "Gray Merchant of Asphodel", "3NN", "creature", "Zombi", 2, 4, text="Al entrar, el rival pierde 3 vidas y tú ganas 3 vidas.", mech={"etb": [{"k": "drain", "n": 3}]}, scryfall_set="drc")
card("c35_living_death", "Living Death", "3NN", "sorcery", text="Destruye todas las criaturas rivales y crea dos Zombis 2/2.", mech={"ops": [{"k": "mech", "a": "c35MassDebuff", "n": 4}, {"k": "b2", "a": "token", "id": "bt_zombie", "n": 2}]}, scryfall_set="drc")
card("c35_ghoulish_procession", "Ghoulish Procession", "1N", "enchantment", text="Al comienzo de tu mantenimiento, crea un Zombi 2/2 si tienes criaturas en tu cementerio.", mech={"upkeep": [{"k": "b2", "a": "token", "id": "bt_zombie", "n": 1}]}, scryfall_set="inr")
card("c35_lazotep_plating", "Lazotep Plating", "1M", "instant", text="Crea un Zombi 2/2 y tus criaturas ganan antimaleficio hasta el final del turno.", mech={"ops": [{"k": "b2", "a": "token", "id": "bt_zombie", "n": 1}, {"k": "mech", "a": "c35TeamProtect"}]}, scryfall_set="drc")
card("c35_gleaming_overseer", "Gleaming Overseer", "1MN", "creature", "Zombi Hechicero", 1, 4, text="Al entrar, crea un Zombi 2/2. Los Zombis que controlas tienen amenaza.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_zombie", "n": 1}], "lord": {"sub": "Zombi", "p": 0, "t": 0, "kw": "menace"}}, scryfall_set="drc")
card("c35_hashaton_acolyte", "Temmet, Naktamun's Will", "2MN", "creature", "Zombi Hechicero", 4, 4, ["vigilance"], "Vigilancia. Al atacar, robas 1 carta y tus Zombis obtienen +1/+1 hasta el final del turno.", mech={"attack": [{"k": "draw", "n": 1}, {"k": "mech", "a": "c35TeamPump", "p": 1, "t": 1}]}, scryfall_set="drc")
card("c35_unstoppable_slasher", "Zombie Master", "1NN", "creature", "Zombi", 2, 3, text="Los otros Zombis que controlas obtienen +1/+1 y regeneración.", mech={"lord": {"sub": "Zombi", "p": 1, "t": 1}}, scryfall_set="drc")

# ═══════════════════════════════════════════════════════════════════════════
# C11 · SMAUG (Dragones Mono-Rojo + Nogi + Dragonlord's Servant)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_nogi", "Nogi, Draco-Zealot", "1FF", "creature", "Kóbold Chamán", 3, 3, text="Los hechizos de Dragón que lanzas cuestan {1} menos. Cuando Nogi ataque, si controlas 3+ Dragones, gana +2/+2 y volar hasta el final del turno.", mech={"tribeDiscount35": {"sub": "Dragón", "n": 1}, "attack": [{"k": "mech", "a": "c35NogiAttack"}]}, scryfall_set="tdc")
card("c35_dragonlords_servant", "Dragonlord's Servant", "1F", "creature", "Trasgo Chamán", 1, 3, text="Los hechizos de Dragón que lanzas cuestan {1} menos.", mech={"tribeDiscount35": {"sub": "Dragón", "n": 1}}, scryfall_set="tdc")
card("c35_dragonspeaker_shaman", "Dragonspeaker Shaman", "1FF", "creature", "Humano Bárbaro Chamán", 2, 2, text="Los hechizos de Dragón que lanzas cuestan {2} menos.", mech={"tribeDiscount35": {"sub": "Dragón", "n": 2}}, scryfall_set="tdc")
card("c35_terror_peaks", "Terror of the Peaks", "3FF", "creature", "Dragón", 5, 4, ["flying"], "Vuela. Siempre que otra criatura entre bajo tu control, Terror hace daño igual a su fuerza al rival.", mech={"terrorPeaks35": True}, scryfall_set="otj")
card("c35_dragonhawk", "Dragonhawk, Fate's Tempest", "3FF", "creature", "Ave Dragón", 5, 5, ["flying"], "Vuela. Al entrar o atacar, roba 1 carta y haz 2 puntos de daño al rival.", mech={"etb": [{"k": "draw", "n": 1}, {"k": "dmg", "n": 2, "w": "opp"}], "attack": [{"k": "draw", "n": 1}, {"k": "dmg", "n": 2, "w": "opp"}]}, scryfall_set="blb")
card("c35_goldspan_dragon", "Goldspan Dragon", "3FF", "creature", "Dragón", 4, 4, ["flying", "haste"], "Vuela, prisa. Cuando ataque, crea una ficha de Tesoro.", mech={"attack": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="tdc")
card("c35_ancient_copper", "Ancient Copper Dragon", "4FF", "creature", "Anciano Dragón", 6, 5, ["flying"], "Vuela. Cuando ataque, crea tres fichas de Tesoro.", mech={"attack": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 3}]}, scryfall_set="clb")
card("c35_bonehoard_dracosaur", "Bonehoard Dracosaur", "3FF", "creature", "Dinosaurio Dragón", 5, 5, ["flying", "first"], "Vuela, golpear primero. En tu mantenimiento, roba 1 carta y crea un Tesoro.", mech={"upkeep": [{"k": "draw", "n": 1}, {"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="lci")
card("c35_scourge_valkas", "Scourge of Valkas", "2FFF", "creature", "Dragón", 4, 4, ["flying"], "Vuela. Al entrar, hace daño al rival igual al número de Dragones que controlas.", mech={"etb": [{"k": "mech", "a": "c35DragonBurn"}]}, scryfall_set="tdc")
card("c35_utvara_hellkite", "Utvara Hellkite", "6FF", "creature", "Dragón", 6, 6, ["flying"], "Vuela. Cuando un Dragón ataque, crea una ficha Dragón 5/5 con volar.", mech={"attack": [{"k": "b2", "a": "token", "id": "c35t_dragon55", "n": 1}]}, scryfall_set="tdc")
card("c35_drakuseth", "Drakuseth, Maw of Flames", "4FFF", "creature", "Dragón", 7, 7, ["flying"], "Vuela. Cuando ataque, hace 4 daños al rival y 3 a una criatura rival.", mech={"attack": [{"k": "dmg", "n": 4, "w": "opp"}, {"k": "mech", "a": "c35HitFoe", "n": 3}]}, scryfall_set="fdn")
card("c35_shivan_devastator", "Shivan Devastator", "3F", "creature", "Dragón Hidra", 3, 3, ["flying", "haste"], "Vuela, prisa.", mech={}, scryfall_set="tdc")
card("c35_magmatic_hellkite", "Magmatic Hellkite", "2FF", "creature", "Dragón", 4, 5, ["flying"], "Vuela. Al entrar, hace 2 daños a una criatura rival.", mech={"etb": [{"k": "mech", "a": "c35HitFoe", "n": 2}]}, scryfall_set="tdm")
card("c35_goldspan_dragon", "Decadent Dragon", "2FF", "creature", "Dragón", 4, 4, ["flying", "trample"], "Vuela, arrolla. Al atacar, crea una ficha de Tesoro.", mech={"attack": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="woe")
card("c35_sarkhan_fireblood", "Sarkhan, Fireblood", "1FF", "creature", "Humano Planeswalker", 2, 3, text="{T}: Agrega {F}{F}. Al entrar, roba 1 carta.", mech={"mana": "FF", "etb": [{"k": "draw", "n": 1}]}, scryfall_set="tdc")
card("c35_crucible_fire", "Crucible of Fire", "3F", "enchantment", text="Los Dragones que controlas obtienen +3/+3.", mech={"lord": {"sub": "Dragón", "p": 3, "t": 3}}, scryfall_set="fdn")
card("c35_spit_flame", "Spit Flame", "2F", "instant", text="Hace 4 puntos de daño a la criatura objetivo.", mech={"tg": "opp", "ops": [{"k": "dmg", "n": 4, "w": "t"}]}, scryfall_set="tdc")
card("c35_carnelian_orb", "Carnelian Orb of Dragonkind", "2F", "artifact", text="{T}: Agrega {F}. Tus Dragones tienen prisa.", mech={"mana": "F", "lord": {"sub": "Dragón", "p": 0, "t": 0, "kw": "haste"}}, scryfall_set="clb")
card("c35_dragonmaster_outcast", "Dragonmaster Outcast", "F", "creature", "Humano Chamán", 1, 1, text="En tu mantenimiento, si controlas 6+ tierras, crea un Dragón 5/5 con volar.", mech={"upkeep": [{"k": "mech", "a": "c35OutcastDragon"}]}, scryfall_set="tdc")
card("c35_thunderbreak_regent", "Thunderbreak Regent", "2FF", "creature", "Dragón", 4, 4, ["flying"], "Vuela.", mech={}, scryfall_set="tdc")
card("c35_glorybringer", "Glorybringer", "3FF", "creature", "Dragón", 4, 4, ["flying", "haste"], "Vuela, prisa. Al atacar, hace 4 daños a una criatura rival.", mech={"attack": [{"k": "mech", "a": "c35HitFoe", "n": 4}]}, scryfall_set="tdc")
card("c35_hellkite_courser", "Nebula Dragon", "5FF", "creature", "Dragón", 4, 4, ["flying"], "Vuela. Cuando Nebula Dragon entre, hace 3 puntos de daño a cualquier objetivo.", mech={"tg": "any", "etb": [{"k": "dmg", "n": 3, "w": "t"}]}, scryfall_set="eoe")
card("c35_unexpected_windfall", "Unexpected Windfall", "2FF", "instant", text="Roba 2 cartas y crea dos Tesoros.", mech={"ops": [{"k": "draw", "n": 2}, {"k": "b2", "a": "token", "id": "ct_treasure", "n": 2}]}, scryfall_set="tdc")
card("c35_balefire_dragon", "Balefire Dragon", "5FF", "creature", "Dragón", 6, 6, ["flying"], "Vuela. Al atacar, hace 4 daños a cada criatura rival.", mech={"attack": [{"k": "mech", "a": "c35OppMassDmg", "n": 4}]}, scryfall_set="cmm")
card("c35_dragon_whelp", "Nesting Dragon", "3FF", "creature", "Dragón", 5, 4, ["flying"], "Vuela. Al entrar, crea una ficha de Dragón 5/5.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_dragon55", "n": 1}]}, scryfall_set="tdc")

# ═══════════════════════════════════════════════════════════════════════════
# C12 · THORIN (Enanos modernos del Hobbit / LTR + Magda en Boros)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_magda_brazen", "Magda, Brazen Outlaw", "1F", "creature", "Enano Berserker", 2, 1, text="Los otros Enanos que controlas obtienen +1/+0. Cuando un Enano que controlas ataque, crea un Tesoro.", mech={"lord": {"sub": "Enano", "p": 1, "t": 0}, "dwarfTreasure35": True}, scryfall_set="spg")
card("c35_gloin_dwarf", "Glóin, Dwarf Emissary", "2F", "creature", "Enano Noble", 3, 3, text="Al entrar y al atacar, crea una ficha de Tesoro.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}], "attack": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="ltr")
card("c35_gimli_counter", "Gimli, Counter of Kills", "3F", "creature", "Enano Guerrero", 4, 3, ["trample"], "Arrolla. Al atacar, hace 1 punto de daño al rival.", mech={"attack": [{"k": "dmg", "n": 1, "w": "opp"}]}, scryfall_set="ltr")
card("c35_anduril", "Andúril, Flame of the West", "3", "artifact", "Equipo", text="La criatura equipada obtiene +3/+1. Al atacar, crea dos fichas Soldado 1/1.", mech={"equip": "2", "eqP": 3, "eqT": 1, "eqAttackTok": "bt_soldier", "eqAttackN": 2}, scryfall_set="ltr")
card("c35_mithril_coat", "Mithril Coat", "3", "artifact", "Equipo", kw=["flash"], text="Destello. La criatura equipada obtiene +1/+1 e indestructible.", mech={"equip": "2", "eqP": 1, "eqT": 1, "eqKw": ["indestructible"]}, scryfall_set="ltr")
card("c35_forge_anew", "Forge Anew", "2S", "enchantment", text="Al entrar, roba 1 carta. Tus criaturas equipadas obtienen +1/+1.", mech={"etb": [{"k": "draw", "n": 1}], "static": {"allOwnP": 1, "allOwnT": 0}}, scryfall_set="ltr")
card("c35_gimlis_axe", "Gimli's Axe", "2F", "artifact", "Equipo", text="La criatura equipada obtiene +3/+0 y amenaza.", mech={"equip": "2", "eqP": 3, "eqT": 0, "eqKw": ["menace"]}, scryfall_set="ltr")
card("c35_gimlis_fury", "Gimli's Fury", "1F", "instant", text="La criatura objetivo obtiene +3/+2 y arrollar hasta el final del turno.", mech={"tg": "own", "ops": [{"k": "pump", "w": "t", "p": 3, "t": 2, "kw": ["trample"]}]}, scryfall_set="ltr")
card("c35_rally_hornburg", "Rally at the Hornburg", "1F", "sorcery", text="Crea dos fichas Enano 2/1 con prisa.", mech={"ops": [{"k": "b2", "a": "token", "id": "c35t_dwarf21", "n": 2}]}, scryfall_set="ltr")
card("c35_erebor_guard", "Dwarven Forge-Chanter", "1F", "creature", "Enano Hechicero", 1, 3, ["haste"], "Destreza. Rebatir {2}.", mech={}, scryfall_set="bro")
card("c35_fearless_liberator", "Fearless Liberator", "1F", "creature", "Enano Berserker", 2, 1, text="Al atacar, crea un Enano 2/1.", mech={"attack": [{"k": "b2", "a": "token", "id": "c35t_dwarf21", "n": 1}]}, scryfall_set="khm")
card("c35_plundering_barbarian", "Plundering Barbarian", "2F", "creature", "Enano Bárbaro", 2, 2, text="Al entrar, crea una ficha de Tesoro.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="clb")
card("c35_vault_robber", "Vault Robber", "1F", "creature", "Enano Pícaro", 1, 3, text="{1}, {T}: Crea una ficha de Tesoro.", mech={"act": [{"cost": "1", "tap": True, "ops": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}]}, scryfall_set="khm")
card("c35_breakneck_berserker", "Breakneck Berserker", "2F", "creature", "Enano Berserker", 3, 2, ["haste"], "Prisa.", mech={}, scryfall_set="khm")
card("c35_koll_forgemaster", "Koll, the Forgemaster", "FS", "creature", "Enano Guerrero", 2, 2, text="Tus criaturas equipadas o encantadas obtienen +1/+1.", mech={"lord": {"sub": "Enano", "p": 1, "t": 1}}, scryfall_set="khm")
card("c35_bruenor", "Bruenor Battlehammer", "2FS", "creature", "Enano Guerrero", 5, 3, text="Tus criaturas obtienen +2/+0 si controlas un Equipo.", mech={"lord": {"sub": "Enano", "p": 2, "t": 0}}, scryfall_set="fdn")
card("c35_reyav", "Reyav, Master Smith", "FS", "creature", "Enano Artífice", 2, 2, text="Tus Enanos atacantes tienen golpear primero.", mech={"lord": {"sub": "Enano", "p": 0, "t": 0, "kw": "first"}}, scryfall_set="cmm")
card("c35_wyleth", "Wyleth, Soul of Steel", "1FS", "creature", "Humano Guerrero", 2, 2, ["trample"], "Arrolla. Al atacar, roba 1 carta.", mech={"attack": [{"k": "draw", "n": 1}]}, scryfall_set="cmr")
card("c35_bearded_axe", "Bearded Axe", "2F", "artifact", "Equipo", text="La criatura equipada obtiene +2/+2.", mech={"equip": "2", "eqP": 2, "eqT": 2}, scryfall_set="khm")
card("c35_dwarven_reinforcements", "Dwarven Reinforcements", "3F", "sorcery", text="Crea dos fichas de Enano 2/1.", mech={"ops": [{"k": "b2", "a": "token", "id": "c35t_dwarf21", "n": 2}]}, scryfall_set="khm")
card("c35_boros_charm", "Boros Charm", "FS", "instant", text="Hace 4 puntos de daño al rival o tus criaturas ganan indestructible.", mech={"ops": [{"k": "dmg", "n": 4, "w": "opp"}]}, scryfall_set="fdn")
card("c35_lightning_helix", "Lightning Helix", "FS", "instant", text="Hace 3 puntos de daño a cualquier objetivo y ganas 3 vidas.", mech={"tg": "any", "ops": [{"k": "dmg", "n": 3, "w": "t"}, {"k": "gain", "n": 3}]}, scryfall_set="mkm")
card("c35_prof_facebreaker", "Professional Face-Breaker", "2F", "creature", "Humano Guerrero", 2, 3, ["menace"], "Amenaza. Al atacar, crea una ficha de Tesoro.", mech={"attack": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="otc")
card("c35_xorn", "Xorn", "2F", "creature", "Elemental", 3, 2, text="Al entrar y al atacar, crea una ficha de Tesoro.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}], "attack": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="afr")
card("c35_wear_tear", "Wear // Tear", "1F", "instant", text="Destruye un artefacto o encantamiento rival.", mech={"tg": "opp_perm", "ops": [{"k": "destroy", "w": "t"}]}, scryfall_set="moc")
card("c35_lorans_escape", "Loran's Escape", "S", "instant", text="La criatura objetivo que controlas gana antimaleficio e indestructible hasta el final del turno. Adivina 1.", mech={"tg": "own", "ops": [{"k": "mech", "a": "c35TeamProtect"}, {"k": "mech", "a": "c35Scry", "n": 1}]}, scryfall_set="bro")
card("c35_stoneforge_acolyte", "Bofur, Reliable Guardian // Concerted Care", "1S", "creature", "Enano Guerrero", 2, 2, text="Al entrar, una criatura o artefacto objetivo que controlas gana antimaleficio e indestructible hasta el final del turno.", mech={"etb": [{"k": "mech", "a": "c35TeamProtect"}]}, scryfall_set="hob")
card("c35_balin_guard", "Balin, Loremaster", "3FF", "creature", "Enano Bardo", 4, 4, text="Al entrar, roba 1 carta y haz 2 puntos de daño al rival.", mech={"etb": [{"k": "draw", "n": 1}, {"k": "dmg", "n": 2, "w": "opp"}]}, scryfall_set="hob")
card("c35_dwalin_axe", "Dwalin, Weaponmaster", "1[FS]", "creature", "Enano Guerrero", 2, 2, ["first"], "Daña primero. Siempre que Dwalin entre o ataque, pon un contador +1/+1 sobre él.", mech={"etb": [{"k": "ctr", "n": 1, "w": "self"}], "attack": [{"k": "ctr", "n": 1, "w": "self"}]}, scryfall_set="hob")
card("c35_fili_kili", "Dáin of the Ancient Halls", "3FS", "creature", "Enano Noble", 4, 4, ["vigilance", "haste"], "Vigilancia, prisa. Siempre que Dáin ataque, hace daño al rival igual al número de Enanos que controlas.", mech={"attack": [{"k": "mech", "a": "c35DwarfBurn"}]}, scryfall_set="hoc")
card("c35_bombur_feast", "Bombur, Gentle Dreamer", "2F", "creature", "Enano Ciudadano", 2, 4, text="Al entrar, crea una ficha de Comida y ganas 2 vidas.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}, {"k": "gain", "n": 2}]}, scryfall_set="hob")
card("c35_thorin_banner", "Ori, Plate Stacker", "3SS", "creature", "Enano Bardo", 3, 3, text="Cuando Ori entre, destruye artefactos y encantamientos rivales y ganas vidas.", mech={"etb": [{"k": "mech", "a": "c35KillOppPerm"}, {"k": "gain", "n": 2}]}, scryfall_set="hoc")
card("c35_flawless_maneuver", "Flawless Maneuver", "2S", "instant", text="Las criaturas que controlas ganan indestructible hasta el final del turno.", mech={"ops": [{"k": "mech", "a": "c35TeamProtect"}]}, scryfall_set="cmm")
card("c35_horn_of_valhalla", "Horn of Valhalla", "1S", "artifact", "Equipo", text="La criatura equipada obtiene +2/+2. Al entrar, crea dos fichas Soldado 1/1.", mech={"equip": "2", "eqP": 2, "eqT": 2, "etb": [{"k": "b2", "a": "token", "id": "bt_soldier", "n": 2}]}, scryfall_set="clb")

# ═══════════════════════════════════════════════════════════════════════════
# C13 · TIMOTHAR (Vampiros Mono-Negro modernos)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_bloodletter", "Bloodletter of Aclazotz", "1NNN", "creature", "Vampiro Demonio", 2, 4, ["flying"], "Vuela. Si el rival fuera a perder vidas durante tu turno, pierde el doble en su lugar.", mech={"bloodletter35": True}, scryfall_set="lci")
card("c35_bloodthirsty_conq", "Bloodthirsty Conqueror", "3NN", "creature", "Vampiro Caballero", 5, 5, ["flying", "deathtouch"], "Vuela, toque mortal. Siempre que el rival pierda vidas, ganas esa cantidad de vidas.", mech={"conqueror35": True}, scryfall_set="fdn")
card("c35_sorin_imperious", "Sorin, Imperious Bloodlord", "2N", "creature", "Vampiro Planeswalker", 3, 4, ["lifelink"], "Vínculo vital. Al entrar, pon un contador +1/+1 a tus Vampiros y drena 3 vidas al rival.", mech={"etb": [{"k": "drain", "n": 3}]}, scryfall_set="inr")
card("c35_vein_ripper", "Vein Ripper", "3NNN", "creature", "Vampiro Asesino", 6, 5, ["flying"], "Vuela. Siempre que muera una criatura, el rival pierde 2 vidas y tú ganas 2 vidas.", mech={"veinRipper35": True}, scryfall_set="mkm")
card("c35_vito_thorn", "Vito, Thorn of the Dusk Rose", "2N", "creature", "Vampiro Clérigo", 1, 3, text="Siempre que ganes vidas, el rival pierde esa misma cantidad de vidas.", mech={"vito35": True}, scryfall_set="j25")
card("c35_preacher_schism", "Preacher of the Schism", "2N", "creature", "Vampiro Clérigo", 2, 4, ["deathtouch"], "Toque mortal. Al atacar, creas un Vampiro 1/1 o robas 1 carta.", mech={"attack": [{"k": "draw", "n": 1}, {"k": "b2", "a": "token", "id": "c35t_bat22", "n": 1}]}, scryfall_set="lci")
card("c35_malakir_bloodwitch", "Malakir Bloodwitch", "3NN", "creature", "Vampiro Chamán", 4, 4, ["flying"], "Vuela. Al entrar, el rival pierde X vidas y ganas X vidas (X = tus Vampiros).", mech={"etb": [{"k": "mech", "a": "c35VampDrain"}]}, scryfall_set="lcc")
card("c35_patron_vein", "Patron of the Vein", "4NN", "creature", "Vampiro Chamán", 4, 4, ["flying"], "Vuela. Al entrar, destruye una criatura rival y pon +1/+1 en tus Vampiros.", mech={"etb": [{"k": "mech", "a": "c35KillOppAndBuff", "sub": "Vampiro"}]}, scryfall_set="lcc")
card("c35_champion_dusk", "Champion of Dusk", "3NN", "creature", "Vampiro Caballero", 4, 4, text="Al entrar, roba X cartas y pierdes X vidas (X = tus Vampiros, máx 4).", mech={"etb": [{"k": "mech", "a": "c35VampDraw"}]}, scryfall_set="lcc")
card("c35_twilight_prophet", "Twilight Prophet", "2NN", "creature", "Vampiro Clérigo", 2, 4, ["flying"], "Vuela. En tu mantenimiento, roba 1 carta y drena 2 vidas.", mech={"upkeep": [{"k": "draw", "n": 1}, {"k": "drain", "n": 2}]}, scryfall_set="lcc")
card("c35_nighthawk_scavenger", "Nighthawk Scavenger", "1NN", "creature", "Vampiro Pícaro", 3, 3, ["flying", "deathtouch", "lifelink"], "Vuela, toque mortal, vínculo vital.", mech={}, scryfall_set="lcc")
card("c35_high_society_hunter", "High-Society Hunter", "3NN", "creature", "Vampiro Noble", 5, 3, ["flying"], "Vuela. Al atacar, robas 1 carta.", mech={"attack": [{"k": "draw", "n": 1}]}, scryfall_set="fdn")
card("c35_henrika_domnathi", "Henrika Domnathi", "2NN", "creature", "Vampiro", 3, 4, ["flying", "deathtouch", "lifelink"], "Vuela, toque mortal, vínculo vital.", mech={}, scryfall_set="inr")
card("c35_gifted_aetherborn", "Gifted Aetherborn", "NN", "creature", "Etéreo Vampiro", 2, 3, ["deathtouch", "lifelink"], "Toque mortal, vínculo vital.", mech={}, scryfall_set="fdn")
card("c35_vampire_gourmand", "Vampire Gourmand", "1N", "creature", "Vampiro", 2, 2, text="Al atacar, roba 1 carta y gana 1 vida.", mech={"attack": [{"k": "draw", "n": 1}, {"k": "gain", "n": 1}]}, scryfall_set="fdn")
card("c35_blood_artist", "Blood Artist", "1N", "creature", "Vampiro", 0, 1, text="Siempre que una criatura muera, el rival pierde 1 vida y ganas 1 vida.", mech={"bloodArtist35": True}, scryfall_set="inr")
card("c35_zulaport_cutthroat", "Zulaport Cutthroat", "1N", "creature", "Humano Pícaro", 1, 1, text="Siempre que una criatura tuya muera, el rival pierde 1 vida y ganas 1 vida.", mech={"bloodArtist35": True}, scryfall_set="lcc")
card("c35_dusk_legion_zealot", "Dusk Legion Zealot", "1N", "creature", "Vampiro Soldado", 1, 1, text="Al entrar, roba 1 carta y pierdes 1 vida.", mech={"etb": [{"k": "draw", "n": 1}, {"k": "lose", "n": 1}]}, scryfall_set="lci")
card("c35_vampire_dire_moon", "Vampire of the Dire Moon", "N", "creature", "Vampiro", 1, 1, ["deathtouch", "lifelink"], "Toque mortal, vínculo vital.", mech={}, scryfall_set="j25")
card("c35_nullpriest_oblivion", "Nullpriest of Oblivion", "1N", "creature", "Vampiro Clérigo", 2, 1, ["menace", "lifelink"], "Amenaza, vínculo vital.", mech={}, scryfall_set="lcc")
card("c35_markov_baron", "Markov Baron", "2N", "creature", "Vampiro Noble", 2, 2, ["lifelink"], "Vínculo vital. Los otros Vampiros que controlas obtienen +1/+1.", mech={"lord": {"sub": "Vampiro", "p": 1, "t": 1}}, scryfall_set="mat")
card("c35_olivias_wrath", "Olivia's Wrath", "4N", "sorcery", text="Las criaturas rivales que no sean Vampiro reciben -4/-4 hasta el final del turno.", mech={"ops": [{"k": "mech", "a": "c35MassDebuffOpp", "n": 4}]}, scryfall_set="lcc")
card("c35_new_blood", "New Blood", "2NN", "sorcery", text="Destruye una criatura rival y crea un Murciélago 2/2 con volar.", mech={"tg": "opp", "ops": [{"k": "destroy", "w": "t"}, {"k": "b2", "a": "token", "id": "c35t_bat22", "n": 1}]}, scryfall_set="lcc")
card("c35_black_market_conn", "Black Market Connections", "2N", "enchantment", text="En tu mantenimiento, pierdes 2 vidas, robas 1 carta y creas un Tesoro.", mech={"upkeep": [{"k": "lose", "n": 2}, {"k": "draw", "n": 1}, {"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}]}, scryfall_set="lcc")
card("c35_bolas_citadel", "Bolas's Citadel", "3NNN", "artifact", text="Al entrar, roba 3 cartas y pierdes 3 vidas. En tu mantenimiento, roba 1 carta.", mech={"etb": [{"k": "draw", "n": 3}, {"k": "lose", "n": 3}], "upkeep": [{"k": "draw", "n": 1}]}, scryfall_set="blc")
card("c35_vampire_nocturnus", "Vampire Nocturnus", "1NNN", "creature", "Vampiro", 3, 3, text="Los otros Vampiros que controlas obtienen +2/+1 y volar.", mech={"lord": {"sub": "Vampiro", "p": 2, "t": 1, "kw": "flying"}}, scryfall_set="inr")
card("c35_vampire_hexmage", "Voldaren Bloodcaster // Bloodbat Summoner", "1N", "creature", "Vampiro Hechicero", 2, 1, ["flying"], "Vuela. Al entrar, crea un Murciélago 2/2 con volar.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_bat22", "n": 1}]}, scryfall_set="inr")
card("c35_blood_ghast", "Bloodghast", "NN", "creature", "Vampiro Espíritu", 2, 1, ["haste"], "Prisa.", mech={}, scryfall_set="dft")
card("c35_vampire_cutthroat", "Vampire Cutthroat", "N", "creature", "Vampiro Pícaro", 1, 1, ["lifelink"], "Vínculo vital.", mech={}, scryfall_set="inr")
card("c35_blood_seeker", "Salt Vampire", "2N", "creature", "Alienígena Vampiro", 2, 2, ["lifelink"], "Vínculo vital. Al entrar, el rival pierde 2 vidas y tú ganas 2 vidas.", mech={"etb": [{"k": "drain", "n": 2}]}, scryfall_set="trk")
card("c35_carmine_bat", "Deep-Cavern Bat", "1N", "creature", "Murciélago", 1, 1, ["flying", "lifelink"], "Vuela, vínculo vital.", mech={}, scryfall_set="lci")

# ═══════════════════════════════════════════════════════════════════════════
# C14 · VIVI ORNITIER (Izzet Spellslinger: rituales, nutrias, Scarlet Witch, etc.)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_stormsplitter", "Stormsplitter", "3F", "creature", "Nutria Hechicero", 1, 4, ["haste"], "Prisa. Siempre que lances un instantáneo o conjuro, crea una ficha Nutria 1/1 con destreza.", mech={"spellTok35": "c35t_otter11"}, scryfall_set="blb")
card("c35_niv_mizzet_vis", "Niv-Mizzet, Visionary", "4MF", "creature", "Dragón Hechicero", 5, 5, ["flying"], "Vuela. Siempre que lances un instantáneo o conjuro, roba 1 carta y haz 1 daño al rival.", mech={"spellDrawDmg35": 1}, scryfall_set="fdn")
card("c35_bria_riptide", "Bria, Riptide Rogue", "2MF", "creature", "Nutria Pícaro", 3, 3, ["haste"], "Destreza. Las otras criaturas que controlas tienen destreza.", mech={"static": {"allOwnKw": "haste"}}, scryfall_set="blb")
card("c35_alania_storm", "Alania, Divergent Storm", "3MF", "creature", "Nutria Hechicero", 3, 5, text="Siempre que lances un instantáneo o conjuro, haz 2 puntos de daño al rival.", mech={"spellBurn35": 2}, scryfall_set="blb")
card("c35_valley_floodcaller", "Valley Floodcaller", "2M", "creature", "Nutria Hechicero", 2, 2, ["flash", "haste"], "Destello, destreza. Tus Nutrias y Hechiceros obtienen +1/+1 cuando lanzas hechizos no criatura.", mech={"spellPump35": True}, scryfall_set="blb")
card("c35_stormcatch_mentor", "Stormcatch Mentor", "MF", "creature", "Nutria Hechicero", 1, 1, ["haste", "haste"], "Prisa, destreza. Tus instantáneos y conjuros cuestan {1} menos.", mech={"spellDiscount35": 1}, scryfall_set="blb")
card("c35_coruscation_mage", "Coruscation Mage", "1F", "creature", "Nutria Hechicero", 2, 2, text="Siempre que lances un hechizo que no sea de criatura, hace 1 daño al rival.", mech={"spellBurn35": 1}, scryfall_set="blb")
card("c35_tempest_angler", "Tempest Angler", "1MF", "creature", "Nutria Hechicero", 2, 2, text="Siempre que lances un hechizo que no sea de criatura, pon un contador +1/+1 sobre él.", mech={"spellSelfCtr35": 1}, scryfall_set="blb")
card("c35_harnesser_storms", "Harnesser of Storms", "2F", "creature", "Nutria Hechicero", 1, 4, text="Siempre que lances un hechizo que no sea de criatura (una vez por turno), roba 1 carta.", mech={"spellDrawOnce35": 1}, scryfall_set="blb")
card("c35_pearl_wisdom", "Pearl of Wisdom", "2M", "sorcery", text="Cuesta {1} menos si controlas una Nutria. Roba 2 cartas.", mech={"ops": [{"k": "draw", "n": 2}]}, scryfall_set="blb")
card("c35_goblin_electromancer", "Goblin Electromancer", "MF", "creature", "Trasgo Hechicero", 2, 2, text="Tus instantáneos y conjuros cuestan {1} menos.", mech={"spellDiscount35": 1}, scryfall_set="fdn")
card("c35_young_pyromancer", "Young Pyromancer", "1F", "creature", "Humano Chamán", 2, 1, text="Siempre que lances un instantáneo o conjuro, crea un Elemental 1/1.", mech={"spellTok35": "b2t_elemental"}, scryfall_set="fdn")
card("c35_third_path_icono", "Third Path Iconoclast", "MF", "creature", "Humano Monje", 2, 1, text="Siempre que lances un hechizo que no sea de criatura, crea un Soldado 1/1.", mech={"spellTok35": "bt_soldier"}, scryfall_set="bro")
card("c35_balmor", "Balmor, Battlemage Captain", "MF", "creature", "Ave Hechicero", 1, 3, ["flying"], "Vuela. Siempre que lances un instantáneo o conjuro, tus criaturas obtienen +1/+0 y arrollar hasta el final del turno.", mech={"spellPump35": True}, scryfall_set="fdn")
card("c35_fiery_inscription", "Fiery Inscription", "2F", "enchantment", text="Siempre que lances un instantáneo o conjuro, hace 2 daños al rival.", mech={"spellBurn35": 2}, scryfall_set="ltr")
card("c35_gandalfs_sanction", "Gandalf's Sanction", "1MF", "sorcery", text="Hace 4 puntos de daño a la criatura objetivo.", mech={"tg": "opp", "ops": [{"k": "dmg", "n": 4, "w": "t"}]}, scryfall_set="ltr")
card("c35_flame_of_anor", "Flame of Anor", "1MF", "instant", text="Hace 5 puntos de daño a una criatura objetivo y robas 2 cartas.", mech={"tg": "opp", "ops": [{"k": "dmg", "n": 5, "w": "t"}, {"k": "draw", "n": 2}]}, scryfall_set="ltr")
card("c35_birgi", "Birgi, God of Storytelling", "2F", "creature", "Dios", 3, 3, text="Siempre que lances un hechizo, agrega {F}.", mech={"birgi35": True}, scryfall_set="khm")
card("c35_archmage_emeritus", "Thor, God of Thunder", "3FF", "creature", "Dios Guerrero Héroe", 5, 5, ["flying"], "Vuela. Siempre que lances un hechizo que no sea de criatura, Thor hace 2 puntos de daño al rival.", mech={"spellBurn35": 2}, scryfall_set="msh")
card("c35_pyretic_ritual", "Pyretic Ritual", "1F", "instant", text="Agrega {F}{F}{F}.", mech={"ops": [{"k": "mech", "a": "c35AddMana", "colors": "FFF"}]}, scryfall_set="m11")
card("c35_desperate_ritual", "Galvanic Iteration", "MF", "instant", text="Cuando lances tu próximo instantáneo o conjuro este turno, cópialo (robas 1 carta y haces 2 daños al rival).", mech={"ops": [{"k": "draw", "n": 1}, {"k": "dmg", "n": 2, "w": "opp"}]}, scryfall_set="msc")
card("c35_rite_of_flame", "Rite of Flame", "F", "sorcery", text="Agrega {F}{F}.", mech={"ops": [{"k": "mech", "a": "c35AddMana", "colors": "FF"}]}, scryfall_set="csp")
card("c35_mana_geyser", "Mana Geyser", "3FF", "sorcery", text="Agrega {F}{F}{F}{F}{F}{F}.", mech={"ops": [{"k": "mech", "a": "c35AddMana", "colors": "FFFFFF"}]}, scryfall_set="otc")
card("c35_expressive_iter", "Expressive Iteration", "MF", "sorcery", text="Adivina 2 y roba 2 cartas.", mech={"ops": [{"k": "mech", "a": "c35Scry", "n": 2}, {"k": "draw", "n": 2}]}, scryfall_set="otc")
card("c35_faithless_looting", "Faithless Looting", "F", "sorcery", text="Roba 2 cartas, luego descarta 1.", mech={"ops": [{"k": "draw", "n": 2}]}, scryfall_set="cmm")
card("c35_grapeshot", "Grapeshot", "1F", "sorcery", text="Hace daño al rival igual a 1 más los hechizos que lanzaste este turno.", mech={"ops": [{"k": "mech", "a": "c35Grapeshot"}]}, scryfall_set="tsr")
card("c35_mizzixs_mastery", "Scotty, Miracle Worker", "1MM", "creature", "Humano Artífice", 2, 3, text="Durante tu fase principal, tus instantáneos y conjuros obtienen soporte de cementerio (al entrar, robas 1 carta).", mech={"etb": [{"k": "draw", "n": 1}], "spellDrawOnce35": 1}, scryfall_set="trk")
card("c35_thousand_year", "Thousand-Year Storm", "4MF", "enchantment", text="Siempre que lances un instantáneo o conjuro, haz 2 daños al rival y roba 1 carta.", mech={"spellDrawDmg35": 2}, scryfall_set="fdn")
card("c35_veyran", "Veyran, Voice of Duality", "1MF", "creature", "Efrit Hechicero", 2, 2, ["haste"], "Destreza. Siempre que lances un instantáneo o conjuro, pon un contador +1/+1 sobre él.", mech={"spellSelfCtr35": 1}, scryfall_set="otc")
card("c35_swan_song", "Energize", "1M", "instant", text="Regresa una criatura rival a la mano (Transpórteme desde cementerio).", mech={"tg": "opp", "ops": [{"k": "bounce", "w": "t"}]}, scryfall_set="trk")
card("c35_ral_crackling", "Ral, Crackling Wit", "2MF", "creature", "Nutria Planeswalker", 3, 4, ["haste"], "Destreza. Al entrar, crea dos fichas Nutria 1/1 con destreza.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_otter11", "n": 2}]}, scryfall_set="blb")

# ═══════════════════════════════════════════════════════════════════════════
# C15 · BEORN (Osos Mono-Verde + Halsin + The Earth King + Soporte Comida)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_earth_king", "The Earth King", "3V", "creature", "Humano Noble Aliado", 2, 2, text="Cuando The Earth King entre al campo, crea una ficha Oso verde 4/4. Siempre que una o más criaturas con fuerza 4+ ataquen, busca una tierra básica y ponla girada.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_bear44", "n": 1}], "earthKing35": True}, scryfall_set="tla")
card("c35_halsin", "Halsin, Emerald Archdruid", "3V", "creature", "Elfo Druida", 4, 4, text="{1}: Convierte una ficha de Comida en un Oso 4/4. Al entrar, crea una ficha de Comida.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}], "act": [{"cost": "1", "c35NeedFood": True, "label": "{1}: convertir Comida en Oso 4/4", "ops": [{"k": "mech", "a": "c35HalsinBear"}]}]}, scryfall_set="clb")
card("c35_nissa_ascended", "Nissa, Ascended Animist", "5VV", "creature", "Elfo Planeswalker", 5, 5, text="Al entrar, crea un Oso 4/4 y tus criaturas obtienen +2/+2 y arrollar hasta el final del turno.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_bear44", "n": 1}, {"k": "mech", "a": "c35TeamPump", "p": 2, "t": 2}]}, scryfall_set="one")
card("c35_peregrin_took", "Peregrin Took", "2V", "creature", "Mediano Ciudadano", 2, 3, text="Siempre que crees un token, crea además una Comida. {1}: Sacrifica 3 Comidas para robar 1 carta.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}], "peregrin35": True}, scryfall_set="ltr")
card("c35_many_partings", "Many Partings", "V", "sorcery", text="Busca una tierra básica y ponla en tu mano. Crea una ficha de Comida.", mech={"ops": [{"k": "ramp", "n": 1, "toHand": True}, {"k": "b2", "a": "token", "id": "bt_food", "n": 1}]}, scryfall_set="ltr")
card("c35_revive_shire", "Revive the Shire", "1V", "sorcery", text="Crea una ficha de Comida y roba 1 carta.", mech={"ops": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}, {"k": "draw", "n": 1}]}, scryfall_set="ltr")
card("c35_tough_cookie", "Tough Cookie", "1V", "creature", "Comida Gólem", 2, 2, text="Al entrar, crea una ficha de Comida.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}]}, scryfall_set="woe")
card("c35_gilded_goose", "Gilded Goose", "V", "creature", "Ave", 0, 2, ["flying"], "Vuela. Al entrar, crea una ficha de Comida. {T}: Agrega un maná de cualquier color.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}], "mana": "SMNFV"}, scryfall_set="ltc")
card("c35_trail_crumbs", "Trail of Crumbs", "1V", "enchantment", text="Al entrar, crea una ficha de Comida. En tu mantenimiento, roba 1 carta si controlas una Comida.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}], "upkeep": [{"k": "mech", "a": "c35FoodDraw"}]}, scryfall_set="ltc")
card("c35_night_sweets", "Night of the Sweets' Revenge", "3V", "enchantment", text="Al entrar, crea una ficha de Comida. Tus criaturas obtienen +1/+1 por cada Comida (o +2/+2 al atacar).", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}], "static": {"allOwnP": 1, "allOwnT": 1}}, scryfall_set="woe")
card("c35_syr_ginger", "Syr Ginger, the Meal Ender", "2", "creature", "Comida Caballero", 3, 1, ["trample", "haste"], "Arrolla, prisa. Al entrar, crea una ficha de Comida.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 1}]}, scryfall_set="woe")
card("c35_welcome_sweettooth", "Welcome to Sweettooth", "1V", "enchantment", text="Al entrar, crea un Humano 1/1 y una ficha de Comida.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_human", "n": 1}, {"k": "b2", "a": "token", "id": "bt_food", "n": 1}]}, scryfall_set="woe")
card("c35_gingerbrute", "Gingerbrute", "1", "creature", "Comida Gólem", 1, 1, ["haste"], "Prisa.", mech={}, scryfall_set="woe")
card("c35_feasting_troll", "Feasting Troll King", "2VVVV", "creature", "Trol Noble", 7, 6, ["vigilance", "trample"], "Vigilancia, arrolla. Al entrar, crea tres fichas de Comida.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_food", "n": 3}]}, scryfall_set="ltc")
card("c35_wicked_wolf", "Wicked Wolf", "2VV", "creature", "Lobo", 3, 3, text="Al entrar, muerde a una criatura rival y gana un contador +1/+1.", mech={"etb": [{"k": "ctr", "n": 1, "w": "self"}, {"k": "mech", "a": "c35BiteBest"}]}, scryfall_set="ltc")
card("c35_ayulas_influence", "Ayula's Influence", "VVV", "enchantment", text="En tu mantenimiento, crea una ficha de Oso 2/2.", mech={"upkeep": [{"k": "b2", "a": "token", "id": "c35t_bear44", "n": 1}]}, scryfall_set="mh1")
card("c35_bear_umbra", "Bear Umbra", "2VV", "enchantment", "Aura", text="La criatura encantada obtiene +2/+2. Al entrar, endereza tus tierras.", mech={"etb": [{"k": "mech", "a": "c35UntapLands"}], "static": {"allOwnP": 1, "allOwnT": 1}}, scryfall_set="cmm")
card("c35_grizzly_fate", "Grizzly Fate", "3VV", "sorcery", text="Crea dos fichas de Oso 4/4.", mech={"ops": [{"k": "b2", "a": "token", "id": "c35t_bear44", "n": 2}]}, scryfall_set="mh3")
card("c35_owlbear", "Owlbear", "3VV", "creature", "Ave Oso", 4, 4, ["trample"], "Arrolla. Al entrar, roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}]}, scryfall_set="clb")
card("c35_owlbear_cub", "Owlbear Cub", "2V", "creature", "Ave Oso", 3, 3, text="Al atacar, roba 1 carta.", mech={"attack": [{"k": "draw", "n": 1}]}, scryfall_set="clb")
card("c35_hollow_scavenger", "Earth Kingdom General", "3V", "creature", "Humano Soldado Aliado", 2, 2, text="Al entrar, pon dos contadores +1/+1 sobre él y ganas 2 vidas.", mech={"etb": [{"k": "ctr", "n": 2, "w": "self"}, {"k": "gain", "n": 2}]}, scryfall_set="tla")
card("c35_surrak_hunt", "Surrak, the Hunt Caller", "2VV", "creature", "Humano Guerrero", 5, 4, text="Al comienzo del combate, si controlas fuerza 8+, tus criaturas tienen prisa.", mech={"static": {"allOwnKw": "haste"}}, scryfall_set="fdn")
card("c35_words_of_wilding", "Words of Wilding", "2V", "enchantment", text="Al entrar, crea una ficha de Oso 4/4.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_bear44", "n": 1}]}, scryfall_set="ons")
card("c35_vorinclex_raider", "Vorinclex, Monstrous Raider", "4VV", "creature", "Pirexiano Pretor", 6, 6, ["trample", "haste"], "Arrolla, prisa.", mech={}, scryfall_set="mul")
card("c35_bearscape", "Bearscape", "1VV", "enchantment", text="{1}{V} (1/turno): Crea una ficha de Oso 4/4.", mech={"act": [{"cost": "1V", "oncePerTurn": True, "label": "{1}{V}: crear Oso 4/4", "ops": [{"k": "b2", "a": "token", "id": "c35t_bear44", "n": 1}]}]}, scryfall_set="sld")
card("c35_honey_mammoth", "Beorn, Reluctant Host // Till and Tend", "2V", "creature", "Humano Cambiaformas", 3, 3, text="Al entrar, busca una tierra básica y ponla girada en el campo.", mech={"etb": [{"k": "ramp", "n": 1, "tapped": True}]}, scryfall_set="hob")

# ═══════════════════════════════════════════════════════════════════════════
# C16 · ASHLING (Elementales Mono-Rojo + Precon Lorwyn + Kindred/Incubator/Anvil)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_ashling_flame", "Ashling, Flame Dancer", "2FF", "creature", "Elemental Chamán", 4, 4, text="Siempre que lances un hechizo, haz 1 daño al rival y agrega {F}.", mech={"spellBurn35": 1, "birgi35": True}, scryfall_set="mh3")
card("c35_kindred_summons", "Kindred Summons", "5VV", "instant", text="Elige Elemental: busca y pon en el campo hasta dos Elementales de tu biblioteca.", mech={"ops": [{"k": "mech", "a": "c35KindredSummons", "sub": "Elemental"}]}, scryfall_set="ecc")
card("c35_semblance_anvil", "Semblance Anvil", "3", "artifact", text="Al entrar, los hechizos de criatura que lanzas cuestan {2} menos.", mech={"creatureDiscount35": 2}, scryfall_set="som")
card("c35_omnath_rage", "Omnath, Locus of Rage", "3FFVV", "creature", "Elemental", 5, 5, text="Al entrar y cuando juegues una tierra, crea un Elemental 3/1 con arrollar y prisa.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_elem31", "n": 1}], "landfallTok35": "c35t_elem31"}, scryfall_set="znc")
card("c35_omnath_roil", "Omnath, Locus of the Roil", "1MFV", "creature", "Elemental", 3, 3, text="Al entrar, hace daño al rival igual al número de Elementales que controlas y robas 1 carta.", mech={"etb": [{"k": "mech", "a": "c35ElemBurn"}, {"k": "draw", "n": 1}]}, scryfall_set="m20")
card("c35_horde_notions", "Horde of Notions", "SMNFV", "creature", "Elemental", 5, 5, ["vigilance", "trample", "haste"], "Vigilancia, arrolla, prisa. Al entrar, regresa un Elemental del cementerio al campo.", mech={"etb": [{"k": "mech", "a": "c35Reanimate"}]}, scryfall_set="mm2")
card("c35_cavalier_flame", "Cavalier of Flame", "2FFF", "creature", "Elemental Caballero", 6, 5, text="Al entrar, roba 2 cartas. {1}{F}: Tus criaturas obtienen +1/+0 y prisa.", mech={"etb": [{"k": "draw", "n": 2}], "act": [{"cost": "1F", "ops": [{"k": "mech", "a": "c35TeamPump", "p": 1, "t": 0}]}]}, scryfall_set="m20")
card("c35_risen_reef", "Risen Reef", "1MV", "creature", "Elemental", 1, 1, text="Siempre que un Elemental entre bajo tu control, roba 1 carta.", mech={"risenReef35": True}, scryfall_set="m20")
card("c35_mulldrifter", "Mulldrifter", "4M", "creature", "Elemental", 2, 2, ["flying"], "Vuela. Al entrar, roba 2 cartas.", mech={"etb": [{"k": "draw", "n": 2}]}, scryfall_set="fdn")
card("c35_shriekmaw", "Shriekmaw", "4N", "creature", "Elemental", 3, 2, ["menace"], "Amenaza. Al entrar, destruye una criatura rival.", mech={"etb": [{"k": "mech", "a": "c35KillOpp"}]}, scryfall_set="mkc")
card("c35_ingot_chewer", "Ingot Chewer", "4F", "creature", "Elemental", 3, 3, text="Al entrar, destruye un artefacto rival o hace 2 daños al rival.", mech={"etb": [{"k": "dmg", "n": 2, "w": "opp"}]}, scryfall_set="uma")
card("c35_foundation_breaker", "Foundation Breaker", "3V", "creature", "Elemental", 2, 2, text="Al entrar, destruye un artefacto o encantamiento rival.", mech={"etb": [{"k": "mech", "a": "c35KillOppPerm"}]}, scryfall_set="mh2")
card("c35_ashling_pilgrim", "Ashling the Pilgrim", "1F", "creature", "Elemental Chamán", 1, 1, text="{1}{F}: Pon un contador +1/+1 sobre Ashling.", mech={"act": [{"cost": "1F", "ops": [{"k": "ctr", "n": 1, "w": "self"}]}]}, scryfall_set="cmm")
card("c35_spitebellows", "Spitebellows", "5F", "creature", "Elemental", 6, 1, text="Al entrar, hace 4 puntos de daño a una criatura rival.", mech={"etb": [{"k": "mech", "a": "c35HitFoe", "n": 4}]}, scryfall_set="cmm")
card("c35_nova_chaser", "Elemental Spectacle", "4FV", "sorcery", text="Vívido — Crea dos fichas de criatura Elemental 3/1 con arrollar y prisa y ganas 3 vidas.", mech={"ops": [{"k": "b2", "a": "token", "id": "c35t_elem31", "n": 2}, {"k": "gain", "n": 3}]}, scryfall_set="ecc")
card("c35_flamekin_harbinger", "Flamekin Harbinger", "F", "creature", "Elemental Chamán", 1, 1, text="Al entrar, adivina 2 y roba 1 carta.", mech={"etb": [{"k": "mech", "a": "c35Scry", "n": 2}, {"k": "draw", "n": 1}]}, scryfall_set="lrw")
card("c35_soul_harvest", "Soul of the Harvest", "4VV", "creature", "Elemental", 6, 6, ["trample"], "Arrolla. Siempre que otra criatura entre bajo tu control, roba 1 carta.", mech={"risenReef35": True}, scryfall_set="fdn")
card("c35_bane_progress", "Primal Beyond", "", "land", text="{T}: Agrega {1} o un maná de cualquier color para lanzar Elementales.", mech={"mana": "SMNFV"}, scryfall_set="ecc")
card("c35_animar", "Animar, Soul of Elements", "MFV", "creature", "Elemental", 1, 1, text="Tus hechizos de criatura cuestan {1} menos. Al lanzar una criatura, pon +1/+1 sobre Animar.", mech={"creatureDiscount35": 1}, scryfall_set="2x2")
card("c35_chandra_acolyte", "Chandra, Acolyte of Flame", "1FF", "creature", "Humano Planeswalker", 2, 3, text="Al entrar y en tu mantenimiento, crea dos Elementales 3/1 con arrollar y prisa.", mech={"etb": [{"k": "b2", "a": "token", "id": "c35t_elem31", "n": 2}]}, scryfall_set="m20")
card("c35_heralds_horn_e", "Herald's Horn", "3", "artifact", text="Tus hechizos de Elemental cuestan {1} menos. En tu mantenimiento, roba 1 carta si revelas un Elemental.", mech={"tribeDiscount35": {"sub": "Elemental", "n": 1}, "upkeep": [{"k": "mech", "a": "c35Scry", "n": 1}]}, scryfall_set="lcc")
card("c35_chromatic_lantern", "Chromatic Lantern", "3", "artifact", text="{T}: Agrega un maná de cualquier color. Tus tierras pueden producir cualquier color.", mech={"mana": "SMNFV", "chromatic34": True}, scryfall_set="fdn")
card("c35_flamekin_bladewhirl", "Flamekin Bladewhirl", "F", "creature", "Elemental Guerrero", 2, 1, ["haste"], "Prisa.", mech={}, scryfall_set="lrw")
card("c35_ceaseless_searblades", "Ashling, Rekindled // Ashling, Rimebound", "1F", "creature", "Elemental Hechicero", 2, 2, text="Al entrar, robas 1 carta. Agrega maná para lanzar Elementales grandes.", mech={"etb": [{"k": "draw", "n": 1}], "mana": "F"}, scryfall_set="ecl")
card("c35_inner_flame_igniter", "Prismabasher", "4F", "creature", "Elemental", 5, 4, ["trample"], "Arrolla. Al entrar, tus criaturas obtienen +2/+2 hasta el final del turno.", mech={"etb": [{"k": "mech", "a": "c35TeamPump", "p": 2, "t": 2}]}, scryfall_set="ecl")
card("c35_ball_lightning", "Sunderflock", "5MM", "creature", "Elemental Ave", 5, 5, ["flying"], "Vuela. Cuesta menos según tus Elementales. Al entrar, devuelve a la mano las criaturas no Elemental.", mech={"tribeDiscount35": {"sub": "Elemental", "n": 2}, "etb": [{"k": "mech", "a": "c35TapFoe"}]}, scryfall_set="ecl")
card("c35_flamekin_spitfire", "Deceit", "4MN", "creature", "Elemental Encarnación", 4, 4, text="Evocar. Al entrar, devuelve un permanente rival a la mano y hace descartar una carta.", mech={"etb": [{"k": "mech", "a": "c35TapFoe"}, {"k": "dmg", "n": 2, "w": "opp"}]}, scryfall_set="ecl")
card("c35_soulbright_flamekin", "Soulbright Flamekin", "1F", "creature", "Elemental Chamán", 2, 1, text="{2}: Una criatura gana arrollar y agregas {F}{F}.", mech={"act": [{"cost": "2", "ops": [{"k": "mech", "a": "c35AddMana", "colors": "FF"}]}]}, scryfall_set="a25")

# ═══════════════════════════════════════════════════════════════════════════
# C17 · THRANDUIL (Elfos Mono-Verde estrictamente LTR 2023+)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_thranduil", "Thranduil, Sindarin Liege // Silvan Rally", "2[VM][VM]", "creature", "Elfo Noble", 3, 4, text="Los otros Elfos que controlas obtienen +1/+1. Aterrizaje — Siempre que una tierra entre bajo tu control, crea una ficha de criatura Elfo verde 1/1.", mech={"lord": {"sub": "Elfo", "p": 1, "t": 1}, "landfallTok35": "ct_elf"}, scryfall_set="hob")
card("c35_eladamri_korv", "Eladamri, Korvecdal", "1VV", "creature", "Elfo Guerrero", 3, 3, text="Al comienzo de tu mantenimiento, adivina 1 y roba 1 carta si controlas 3+ Elfos.", mech={"upkeep": [{"k": "mech", "a": "c35Scry", "n": 1}]}, scryfall_set="mh3")
card("c35_tyvar_pummeler", "Tyvar, the Pummeler", "1VV", "creature", "Elfo Guerrero", 3, 3, text="{3}{V}{V}: Tus criaturas obtienen +3/+3 hasta el final del turno.", mech={"act": [{"cost": "3VV", "ops": [{"k": "mech", "a": "c35TeamPump", "p": 3, "t": 3}]}]}, scryfall_set="dsk")
card("c35_finale_devastation", "Finale of Devastation", "5VV", "sorcery", text="Tus criaturas obtienen +4/+4 y prisa hasta el final del turno y creas dos Elfos 1/1.", mech={"ops": [{"k": "b2", "a": "token", "id": "ct_elf", "n": 2}, {"k": "mech", "a": "c35TeamPump", "p": 4, "t": 4}]}, scryfall_set="cmm")
card("c35_galadriel_gift", "Galadriel, Gift-Giver", "3VV", "creature", "Elfo Noble", 4, 4, text="Al entrar o atacar, pon un contador +1/+1 sobre otra criatura o crea un Tesoro.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_treasure", "n": 1}], "attack": [{"k": "mech", "a": "c35BuffTwo"}]}, scryfall_set="ltr")
card("c35_legolas_master", "Legolas, Master Archer", "1VV", "creature", "Elfo Arquero", 1, 4, ["reach"], "Alcance. Siempre que lances un hechizo sobre tus criaturas, pon +1/+1 en Legolas y haz 2 daños a una criatura rival.", mech={"attack": [{"k": "ctr", "n": 1, "w": "self"}, {"k": "mech", "a": "c35HitFoe", "n": 2}]}, scryfall_set="ltr")
card("c35_celeborn_wise", "Celeborn the Wise", "3V", "creature", "Elfo Noble", 3, 3, text="Cuando ataques con uno o más Elfos, adivina 1 y Celeborn obtiene +1/+1.", mech={"attack": [{"k": "mech", "a": "c35Scry", "n": 1}, {"k": "pump", "w": "self", "p": 1, "t": 1}]}, scryfall_set="ltr")
card("c35_elven_chorus", "Elven Chorus", "3V", "enchantment", text="Las criaturas que controlas tienen '{T}: Agrega un maná de cualquier color'.", mech={"elvenChorus35": True}, scryfall_set="ltr")
card("c35_elvish_archdruid", "Elvish Archdruid", "1VV", "creature", "Elfo Druida", 2, 2, text="Los otros Elfos que controlas obtienen +1/+1. {T}: Agrega {V}{V}.", mech={"lord": {"sub": "Elfo", "p": 1, "t": 1}, "mana": "VV"}, scryfall_set="fdn")
card("c35_dionus", "Dionus, Elvish Archdruid", "3V", "creature", "Elfo Druida", 3, 3, text="Los Elfos que controlas obtienen +1/+1 y en tu mantenimiento crean un Elfo 1/1.", mech={"lord": {"sub": "Elfo", "p": 1, "t": 1}, "etb": [{"k": "b2", "a": "token", "id": "ct_elf", "n": 1}]}, scryfall_set="fdn")
card("c35_marwyn", "Marwyn, the Nurturer", "2V", "creature", "Elfo Druida", 1, 1, text="{T}: Agrega {V}{V}. Cuando entre otro Elfo, pon +1/+1 sobre Marwyn.", mech={"mana": "VV", "marwyn35": True}, scryfall_set="j25")
card("c35_priest_titania", "Priest of Titania", "1V", "creature", "Elfo Druida", 1, 1, text="{T}: Agrega {V}{V}.", mech={"mana": "VV"}, scryfall_set="mh3")
card("c35_wirewood_symbiote", "Wirewood Symbiote", "V", "creature", "Insecto", 1, 1, text="Apoyo ágil de turno 1 para mazos de Elfos.", mech={}, scryfall_set="mh3")
card("c35_ezuri_renegade", "Ezuri, Renegade Leader", "1VV", "creature", "Elfo Guerrero", 2, 2, text="{2}{V}{V}{V}: Tus Elfos obtienen +3/+3 y arrollar hasta el final del turno.", mech={"act": [{"cost": "2VVV", "ops": [{"k": "mech", "a": "c35TeamPump", "p": 3, "t": 3}]}]}, scryfall_set="cmm")
card("c35_leaf_crowned", "Leaf-Crowned Visionary", "VV", "creature", "Elfo Druida", 1, 1, text="Los otros Elfos que controlas obtienen +1/+1.", mech={"lord": {"sub": "Elfo", "p": 1, "t": 1}}, scryfall_set="dmu")
card("c35_elvish_regrower", "Elvish Regrower", "2VV", "creature", "Elfo Druida", 4, 3, text="Al entrar, roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}]}, scryfall_set="fdn")
card("c35_llanowar_visionary", "Llanowar Visionary", "2V", "creature", "Elfo Druida", 2, 2, text="Al entrar, roba 1 carta. {T}: Agrega {V}.", mech={"etb": [{"k": "draw", "n": 1}], "mana": "V"}, scryfall_set="fdn")
card("c35_mirkwood_spider", "Mirkwood Spider", "V", "creature", "Araña", 1, 1, ["deathtouch"], "Toque mortal.", mech={}, scryfall_set="ltr")
card("c35_lothlorien_lookout", "Lothlórien Lookout", "1V", "creature", "Elfo Explorador", 1, 3, text="Cuando ataque, adivina 1.", mech={"attack": [{"k": "mech", "a": "c35Scry", "n": 1}]}, scryfall_set="ltr")
card("c35_mirrormere_guard", "Mirrormere Guardian", "2V", "creature", "Elfo Soldado", 4, 2, text="Guardia élfico de Mirkwood.", mech={}, scryfall_set="ltr")
card("c35_galadhrim_guide", "Mirkwood Nurturer", "2V", "creature", "Elfo Druida", 2, 3, text="Al entrar, pon un contador +1/+1 sobre esta criatura.", mech={"etb": [{"k": "ctr", "n": 1, "w": "self"}]}, scryfall_set="hob")
card("c35_chance_met_elves", "Eclipsed Elf", "1V", "creature", "Elfo Explorador", 2, 2, text="Al entrar, mira las 4 primeras cartas de tu biblioteca y roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}]}, scryfall_set="ecl")
card("c35_wose_pathfinder", "Wose Pathfinder", "1V", "creature", "Humano Chamán", 1, 1, text="{T}: Agrega un maná de cualquier color.", mech={"mana": "SMNFV"}, scryfall_set="ltr")
card("c35_galadhrim_bow", "Galadhrim Bow", "2V", "artifact", "Equipo", kw=["flash"], text="Destello. La criatura equipada obtiene +1/+2 y alcance.", mech={"equip": "2", "eqP": 1, "eqT": 2, "eqKw": ["reach"]}, scryfall_set="ltr")
card("c35_growing_rites", "Growing Rites of Itlimoc", "2V", "enchantment", text="Al entrar, roba 1 carta. {T}: Agrega {V}{V}.", mech={"etb": [{"k": "draw", "n": 1}], "mana": "VV"}, scryfall_set="lci")
card("c35_galadhrim_ambush", "Galadhrim Ambush", "3V", "instant", text="Crea dos fichas de Guerrero Elfo 1/1.", mech={"ops": [{"k": "b2", "a": "token", "id": "ct_elf", "n": 2}]}, scryfall_set="ltc")
card("c35_haldir_lorien", "Haldir, Lórien Lieutenant", "2V", "creature", "Elfo Soldado", 3, 3, ["vigilance"], "Vigilancia. Los otros Elfos obtienen +1/+1.", mech={"lord": {"sub": "Elfo", "p": 1, "t": 1}}, scryfall_set="ltc")
card("c35_elrond_master", "Elrond, Master of Healing", "2VV", "creature", "Elfo Noble", 4, 4, text="Al entrar, adivina 2 y pon dos contadores +1/+1 en tus Elfos.", mech={"etb": [{"k": "mech", "a": "c35Scry", "n": 2}, {"k": "mech", "a": "c35BuffTwo"}]}, scryfall_set="ltr")
card("c35_elven_farsight", "Elven Farsight", "V", "sorcery", text="Adivina 3 y roba 1 carta.", mech={"ops": [{"k": "mech", "a": "c35Scry", "n": 3}, {"k": "draw", "n": 1}]}, scryfall_set="ltr")

# ═══════════════════════════════════════════════════════════════════════════
# C18 · BARD, KING OF DALE (Humanos Azorius estrictamente LTR 2023+)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_delney", "Delney, Streetwise Lookout", "2S", "creature", "Humano Explorador", 2, 2, text="Tus criaturas con fuerza 2 o menos no pueden ser bloqueadas por criaturas con fuerza 3+.", mech={"static": {"allOwnP": 1, "allOwnT": 0}}, scryfall_set="mkm")
card("c35_recruiter_guard", "Recruiter of the Guard", "2S", "creature", "Humano Soldado", 1, 1, text="Al entrar, busca una criatura y roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}]}, scryfall_set="mh3")
card("c35_boromir_warden", "Boromir, Warden of the Tower", "2S", "creature", "Humano Soldado", 3, 3, ["vigilance"], "Vigilancia. Al entrar, tus criaturas ganan vigilancia y ganas 2 vidas.", mech={"etb": [{"k": "gain", "n": 2}]}, scryfall_set="ltr")
card("c35_faramir_ithilien", "Faramir, Prince of Ithilien", "2SM", "creature", "Humano Noble", 3, 3, text="Al comienzo de tu paso final, roba 1 carta y crea un Humano Soldado 1/1.", mech={"upkeep": [{"k": "b2", "a": "token", "id": "b2t_soldier", "n": 1}, {"k": "draw", "n": 1}]}, scryfall_set="ltr")
card("c35_faramir_field", "Faramir, Field Commander", "3S", "creature", "Humano Soldado", 3, 3, text="Al entrar, crea un Humano Soldado 1/1 y roba 1 carta.", mech={"etb": [{"k": "b2", "a": "token", "id": "b2t_soldier", "n": 1}, {"k": "draw", "n": 1}]}, scryfall_set="ltr")
card("c35_faramir_steward", "Faramir, Steward of Gondor", "1SM", "creature", "Humano Noble", 3, 3, text="Al entrar, crea dos fichas Humano Soldado 1/1.", mech={"etb": [{"k": "b2", "a": "token", "id": "b2t_soldier", "n": 2}]}, scryfall_set="ltc")
card("c35_prince_imrahil", "Prince Imrahil the Fair", "SM", "creature", "Humano Noble", 2, 2, text="Al entrar, roba 1 carta y crea un Humano Soldado 1/1.", mech={"etb": [{"k": "draw", "n": 1}, {"k": "b2", "a": "token", "id": "b2t_soldier", "n": 1}]}, scryfall_set="ltr")
card("c35_eowyn_rohan", "Éowyn, Lady of Rohan", "2S", "creature", "Humano Noble", 2, 4, text="Al entrar, tus Humanos obtienen golpear primero.", mech={"lord": {"sub": "Humano", "p": 0, "t": 0, "kw": "first"}}, scryfall_set="ltr")
card("c35_denethor_stone", "Denethor, Stone Seer", "3M", "creature", "Humano Noble", 3, 3, text="Al entrar, adivina 2 y roba 1 carta.", mech={"etb": [{"k": "mech", "a": "c35Scry", "n": 2}, {"k": "draw", "n": 1}]}, scryfall_set="ltc")
card("c35_lossarnach_captain", "Lossarnach Captain", "2S", "creature", "Humano Soldado", 3, 2, ["first"], "Golpear primero. Al entrar, gira una criatura rival.", mech={"etb": [{"k": "mech", "a": "c35TapFoe"}]}, scryfall_set="ltc")
card("c35_horn_of_gondor", "Horn of Gondor", "3", "artifact", text="Al entrar, crea un Humano Soldado 1/1. {3}, {T}: Crea fichas Humano Soldado 1/1 igual a tus Humanos (máx 4).", mech={"etb": [{"k": "b2", "a": "token", "id": "b2t_soldier", "n": 1}], "act": [{"cost": "3", "tap": True, "ops": [{"k": "mech", "a": "c35HornGondor"}]}]}, scryfall_set="ltr")
card("c35_wojek_investigator", "Wojek Investigator", "2S", "creature", "Ángel Detective", 2, 4, ["flying", "vigilance"], "Vuela, vigilancia. En tu mantenimiento, crea una Pista (o roba 1 carta).", mech={"upkeep": [{"k": "b2", "a": "token", "id": "bt_clue", "n": 1}]}, scryfall_set="mkm")
card("c35_lavinia_foil", "Lavinia, Foil to Conspiracy", "1SM", "creature", "Humano Detective", 2, 3, ["vigilance"], "Vigilancia. Al entrar, roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}]}, scryfall_set="mkm")
card("c35_novice_inspector", "Novice Inspector", "S", "creature", "Humano Detective", 1, 2, text="Al entrar, crea una ficha de Pista.", mech={"etb": [{"k": "b2", "a": "token", "id": "bt_clue", "n": 1}]}, scryfall_set="mkm")
card("c35_malcolm_alluring", "Malcolm, Alluring Scoundrel", "1M", "creature", "Humano Pirata", 2, 1, ["flash", "flying"], "Destello, vuela. Al atacar, robas 1 carta.", mech={"attack": [{"k": "draw", "n": 1}]}, scryfall_set="lci")
card("c35_kitesail_larcenist", "Kitesail Larcenist", "2M", "creature", "Humano Pirata", 2, 3, ["flying"], "Vuela. Al entrar, gira una criatura rival.", mech={"etb": [{"k": "mech", "a": "c35TapFoe"}]}, scryfall_set="lci")
card("c35_abuelo_echo", "Abuelo, Ancestral Echo", "1SM", "creature", "Espíritu", 2, 2, ["flying"], "Vuela. Al entrar, roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}]}, scryfall_set="lci")
card("c35_toby_beastie", "Suki, Courageous Rescuer", "2S", "creature", "Humano Guerrero Aliado", 2, 3, text="Tus otras criaturas obtienen +1/+0. Al entrar, crea un Humano Soldado 1/1.", mech={"static": {"allOwnP": 1, "allOwnT": 0}, "etb": [{"k": "b2", "a": "token", "id": "b2t_soldier", "n": 1}]}, scryfall_set="tla")
card("c35_knights_dol_amroth", "Knights of Dol Amroth", "3M", "creature", "Humano Caballero", 3, 3, text="Al entrar, roba 1 carta y pon un contador +1/+1 sobre él.", mech={"etb": [{"k": "draw", "n": 1}, {"k": "ctr", "n": 1, "w": "self"}]}, scryfall_set="ltr")
card("c35_protector_gondor", "Protector of Gondor", "3S", "creature", "Humano Soldado", 3, 3, text="Al entrar, crea un Humano Soldado 1/1.", mech={"etb": [{"k": "b2", "a": "token", "id": "b2t_soldier", "n": 1}]}, scryfall_set="ltr")
card("c35_soldier_grey_host", "Soldier of the Grey Host", "3S", "creature", "Espíritu Soldado", 2, 2, ["flash", "flying"], "Destello, vuela. Al entrar, una criatura obtiene +2/+0.", mech={"etb": [{"k": "mech", "a": "c35TeamPump", "p": 1, "t": 0}]}, scryfall_set="ltr")
card("c35_errand_rider", "Errand-Rider of Gondor", "2S", "creature", "Humano Soldado", 3, 2, text="Al entrar, roba 1 carta.", mech={"etb": [{"k": "draw", "n": 1}]}, scryfall_set="ltr")
card("c35_esquire_king", "Lake-town", "", "land", text="Entra girada. {T}: Agrega {S} o {M}. Pon contadores +1/+1 en un Humano.", mech={"mana": "SM"}, scryfall_set="hob")
card("c35_westfold_rider", "Lake-town Lookout", "1S", "creature", "Humano Explorador", 2, 2, ["vigilance"], "Vigilancia.", mech={}, scryfall_set="hob")
card("c35_resolute_reinf", "Resolute Reinforcements", "1S", "creature", "Humano Soldado", 1, 1, ["flash"], "Destello. Al entrar, crea un Humano Soldado 1/1.", mech={"etb": [{"k": "b2", "a": "token", "id": "b2t_soldier", "n": 1}]}, scryfall_set="fdn")
card("c35_no_more_lies", "No More Lies", "SM", "instant", text="Contrarresta el hechizo objetivo.", mech={"counter": True}, scryfall_set="mkm")
card("c35_dovins_veto", "Dovin's Veto", "SM", "instant", text="Contrarresta el hechizo objetivo.", mech={"counter": True}, scryfall_set="rvr")
card("c35_supreme_verdict", "Supreme Verdict", "1SSM", "sorcery", text="Destruye todas las criaturas.", mech={"ops": [{"k": "mech", "a": "c35Wrath"}]}, scryfall_set="rvr")
card("c35_thraben_charm", "Thraben Charm", "1S", "instant", text="Hace daño a una criatura rival igual al doble de las criaturas que controlas.", mech={"ops": [{"k": "mech", "a": "c35ThrabenCharm"}]}, scryfall_set="mh3")
card("c35_rhystic_study", "Rhystic Study", "2M", "enchantment", text="En tu mantenimiento, roba 1 carta.", mech={"upkeep": [{"k": "draw", "n": 1}]}, scryfall_set="wot")
card("c35_greymond_human", "Greymond, Avacyn's Stalwart", "2SS", "creature", "Humano Soldado", 3, 4, text="Los Humanos que controlas obtienen +2/+2 y golpear primero.", mech={"lord": {"sub": "Humano", "p": 2, "t": 2, "kw": "first"}}, scryfall_set="slx")

# ═══════════════════════════════════════════════════════════════════════════
# C19 · KRENKO (Goblins Mono-Rojo modernos + Krenko + Agatha's Soul Cauldron + Sting)
# ═══════════════════════════════════════════════════════════════════════════
card("c35_krenko_mob_boss", "Krenko, Mob Boss", "2FF", "creature", "Trasgo Guerrero", 3, 3, text="{T}: Crea X fichas de criatura Trasgo rojas 1/1, donde X es el número de Trasgos que controlas.", mech={"act": [{"cost": "0", "tap": True, "ops": [{"k": "mech", "a": "c35KrenkoTap"}]}]}, scryfall_set="fdn")
card("c35_agathas_cauldron", "Agatha's Soul Cauldron", "2", "artifact", text="Las criaturas con contadores +1/+1 comparten habilidades activadas de criaturas exiliadas. {T}: Exilia una criatura de un cementerio y pon un contador +1/+1 sobre una criatura tuya.", mech={"cauldron35": True, "act": [{"cost": "0", "tap": True, "c35NeedGrave": True, "label": "{T}: exiliar cementerio y +1/+1", "ops": [{"k": "mech", "a": "c35CauldronTap"}]}]}, scryfall_set="woe")
card("c35_sting_dagger", "Sting, the Glinting Dagger", "2", "artifact", "Equipo", text="La criatura equipada obtiene +1/+1 y tiene prisa. Al comienzo de cada combate, endereza la criatura equipada.", mech={"equip": "2", "eqP": 1, "eqT": 1, "eqKw": ["haste"], "stingUntap35": True}, scryfall_set="ltr")
card("c35_muxus", "Muxus, Goblin Grandee", "4FF", "creature", "Trasgo Noble", 4, 4, text="Al entrar, crea tres fichas de Trasgo 1/1. Cuando ataque, obtiene +1/+1 por cada otro Trasgo.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 3}], "attack": [{"k": "mech", "a": "c35MuxusPump"}]}, scryfall_set="jmp")
card("c35_krenko_baron", "Krenko, Baron of Tin Street", "2F", "creature", "Trasgo", 3, 3, ["haste"], "Prisa. Al entrar o atacar, pon un contador +1/+1 sobre cada Trasgo que controlas y crea un Trasgo 1/1.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 1}], "attack": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 1}]}, scryfall_set="mkm")
card("c35_krenko_kingpin", "Krenko, Tin Street Kingpin", "2F", "creature", "Trasgo", 1, 2, text="Al atacar, pon un contador +1/+1 sobre él y crea fichas de Trasgo 1/1 igual a su fuerza.", mech={"attack": [{"k": "ctr", "n": 1, "w": "self"}, {"k": "mech", "a": "c35KingpinTok"}]}, scryfall_set="fdn")
card("c35_howlsquad_heavy", "Howlsquad Heavy", "2F", "creature", "Trasgo", 2, 3, text="Los otros Trasgos tienen prisa. Al comienzo del combate, crea un Trasgo 1/1.", mech={"lord": {"sub": "Trasgo", "p": 0, "t": 0, "kw": "haste"}, "upkeep": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 1}]}, scryfall_set="dft")
card("c35_pashalik_mons", "Pashalik Mons", "2F", "creature", "Trasgo Guerrero", 2, 2, text="Siempre que un Trasgo tuyo muera, hace 1 daño al rival. {3}{F}: Crea dos Trasgos 1/1.", mech={"pashalik35": True, "act": [{"cost": "3F", "ops": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 2}]}]}, scryfall_set="dmr")
card("c35_goblin_trashmaster", "Goblin Trashmaster", "2FF", "creature", "Trasgo Guerrero", 3, 3, text="Los otros Trasgos que controlas obtienen +1/+1.", mech={"lord": {"sub": "Trasgo", "p": 1, "t": 1}}, scryfall_set="fdn")
card("c35_rundvelt_horde", "Rundvelt Hordemaster", "1F", "creature", "Trasgo Guerrero", 1, 1, text="Los otros Trasgos que controlas obtienen +1/+1.", mech={"lord": {"sub": "Trasgo", "p": 1, "t": 1}}, scryfall_set="dmu")
card("c35_hobgoblin_bandit", "Hobgoblin Bandit Lord", "1FF", "creature", "Trasgo Pícaro", 2, 3, text="Los otros Trasgos obtienen +1/+1. {F}, {T}: Hace daño al rival igual a tus Trasgos.", mech={"lord": {"sub": "Trasgo", "p": 1, "t": 1}, "act": [{"cost": "F", "tap": True, "ops": [{"k": "mech", "a": "c35GoblinBurn"}]}]}, scryfall_set="afr")
card("c35_conspicuous_snoop", "Conspicuous Snoop", "FF", "creature", "Trasgo Pícaro", 2, 2, text="En tu mantenimiento, adivina 1.", mech={"upkeep": [{"k": "mech", "a": "c35Scry", "n": 1}]}, scryfall_set="m21")
card("c35_goblin_piledriver", "Goblin Piledriver", "1F", "creature", "Trasgo Guerrero", 1, 2, text="Al atacar, obtiene +2/+0 por cada otro Trasgo que controlas.", mech={"attack": [{"k": "mech", "a": "c35Piledriver"}]}, scryfall_set="fdn")
card("c35_legion_warboss", "Legion Warboss", "2F", "creature", "Trasgo Soldado", 2, 2, text="En tu mantenimiento, crea un Trasgo 1/1 con prisa.", mech={"upkeep": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 1}]}, scryfall_set="fdn")
card("c35_goblin_king", "Goblin King", "1FF", "creature", "Trasgo", 2, 2, text="Los otros Trasgos que controlas obtienen +1/+1.", mech={"lord": {"sub": "Trasgo", "p": 1, "t": 1}}, scryfall_set="fdn")
card("c35_goblin_matron", "General Kreat, the Boltbringer", "2F", "creature", "Trasgo Soldado", 2, 2, text="Siempre que ataques con Trasgos, crea una ficha Trasgo 1/1. Siempre que otra criatura entre bajo tu control, hace 1 punto de daño al rival.", mech={"impactTremors35": 1, "attack": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 1}]}, scryfall_set="j25")
card("c35_skirk_prospector", "Skirk Prospector", "F", "creature", "Trasgo", 1, 1, text="{T}: Agrega {F}.", mech={"mana": "F"}, scryfall_set="dmr")
card("c35_witty_roastmaster", "Witty Roastmaster", "2F", "creature", "Diablo Ciudadano", 3, 2, text="Siempre que otra criatura entre bajo tu control, hace 1 daño al rival.", mech={"impactTremors35": 1}, scryfall_set="snc")
card("c35_impact_tremors", "Impact Tremors", "1F", "enchantment", text="Siempre que una criatura entre bajo tu control, hace 1 punto de daño al rival.", mech={"impactTremors35": 1}, scryfall_set="fdn")
card("c35_goblin_bombardment", "Goblin Bombardment", "1F", "enchantment", text="Sacrificar una criatura: hace 1 punto de daño a cualquier objetivo rival.", mech={"act": [{"cost": "0", "c35NeedCreature": True, "oncePerTurn": True, "label": "Sacrificar criatura: 1 daño", "ops": [{"k": "mech", "a": "c35BombardSac"}]}]}, scryfall_set="wot")
card("c35_shared_animosity", "Shared Animosity", "2F", "enchantment", text="Tus Trasgos obtienen +2/+0.", mech={"lord": {"sub": "Trasgo", "p": 2, "t": 0}}, scryfall_set="wot")
card("c35_thousand_year_elixir", "Thousand-Year Elixir", "3", "artifact", text="Tus criaturas tienen prisa para habilidades activadas. {1}, {T}: Endereza una criatura que controlas.", mech={"act": [{"cost": "1", "tap": True, "ops": [{"k": "mech", "a": "c35UntapOwn"}]}]}, scryfall_set="c21")
card("c35_patriars_seal", "Patriar's Seal", "3", "artifact", text="{T}: Agrega {F}. {1}, {T}: Endereza una criatura legendaria que controlas.", mech={"mana": "F", "act": [{"cost": "1", "tap": True, "ops": [{"k": "mech", "a": "c35UntapOwn"}]}]}, scryfall_set="clb")
card("c35_krenkos_command", "Krenko's Command", "1F", "sorcery", text="Crea dos fichas de Trasgo 1/1.", mech={"ops": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 2}]}, scryfall_set="fdn")
card("c35_hordeling_outburst", "Hordeling Outburst", "1FF", "sorcery", text="Crea tres fichas de Trasgo 1/1.", mech={"ops": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 3}]}, scryfall_set="fdn")
card("c35_mogg_war_marshal", "Mogg War Marshal", "1F", "creature", "Trasgo Guerrero", 1, 1, text="Al entrar, crea una ficha de Trasgo 1/1.", mech={"etb": [{"k": "b2", "a": "token", "id": "ct_goblin", "n": 1}]}, scryfall_set="dmr")
card("c35_brightstone_ritual", "Brightstone Ritual", "F", "instant", text="Agrega {F} por cada Trasgo que controlas (mínimo 2).", mech={"ops": [{"k": "mech", "a": "c35GoblinMana"}]}, scryfall_set="ons")
card("c35_battle_hymn", "Battle Hymn", "1F", "instant", text="Agrega {F} por cada criatura que controlas (mínimo 2).", mech={"ops": [{"k": "mech", "a": "c35GoblinMana"}]}, scryfall_set="avr")
card("c35_torch_courier", "Torch Courier", "F", "creature", "Trasgo", 1, 1, ["haste"], "Prisa.", mech={}, scryfall_set="fdn")
card("c35_foundry_street", "Foundry Street Denizen", "F", "creature", "Trasgo Guerrero", 1, 1, text="Agresivo Trasgo de turno 1.", mech={}, scryfall_set="fdn")
card("c35_cacophony_scamp", "Cacophony Scamp", "F", "creature", "Trasgo Guerrero", 1, 1, text="Al morir, hace daño igual a su fuerza al rival.", mech={"die": [{"k": "dmg", "n": 2, "w": "opp"}]}, scryfall_set="one")
card("c35_goblin_grenade", "Goblin Grenade", "F", "sorcery", text="Hace 5 puntos de daño a cualquier objetivo.", mech={"tg": "any", "ops": [{"k": "dmg", "n": 5, "w": "t"}]}, scryfall_set="fdn")
card("c35_goblin_motivator", "Goblin Motivator", "F", "creature", "Trasgo Guerrero", 1, 1, text="Tus otros Trasgos tienen prisa.", mech={"lord": {"sub": "Trasgo", "p": 0, "t": 0, "kw": "haste"}}, scryfall_set="fdn")

# ═══════════════════════════════════════════════════════════════════════════
# DEFINICIÓN DE LOS 12 SOBRES C (C8–C19): EXACTAMENTE 50 CARTAS (13C / 13U / 19R / 5M)
# ═══════════════════════════════════════════════════════════════════════════
PACKS_DEF = [
    {
        "id": "c8", "code": "C8", "name": "C8 · Ghalta", "g": "🦖", "el": "V",
        "portrait": "ghalta.png", "characterCardId": "c35_ghalta_stampede",
        "accent": (46, 154, 82),
        "C": [
            "b1_j25_646", "col_msh_185", "c35_rampant_growth", "c35_bite_down", "c35_bushwhack",
            "c35_snakeskin_veil", "c35_ram_through", "c35_poison_dart_frog", "c35_staggering_size",
            "c35_presence_ages", "c35_armored_kincaller", "c35_stampeding_scurryfoot", "c35_hazard_dunes",
        ],
        "U": [
            "col_fdn_110", "b1_lci_183", "b1_mom_202", "b1_fin_173", "c35_nurturing_bristle",
            "c35_cavern_stomper", "c35_pathfinding_axejaw", "c35_thrashing_bronto", "c35_huatli_final_strike",
            "c35_garruks_uprising", "c35_up_beanstalk", "c35_beast_within", "c35_colossal_majesty",
        ],
        "R": [
            "col_spm_116", "b1_iko_174", "c35_pugnacious_hammer", "c35_delighted_halfling", "c35_fanatic_rhonas",
            "c35_archdruids_charm", "c35_heroic_interv", "c35_return_wild", "c35_tribute_world_tree",
            "c35_surrak_goreclaw", "c35_rishkars_expertise", "c35_carnage_tyrant", "c35_regal_imperiosaur",
            "c35_agonasaur_rex", "c35_lumbering_worldwagon", "c35_tranquil_frillback", "c35_monstrous_vortex",
            "c35_thunderfoot_baloth", "c35_overwhelming_stampede",
        ],
        "M": [
            "c35_ghalta_stampede", "col_fra_260", "c35_vaultborn_tyrant", "c35_tyrranax_rex", "c35_great_henge",
        ],
    },
    {
        "id": "c9", "code": "C9", "name": "C9 · Arahbo", "g": "🦁", "el": "S",
        "portrait": "arahbo.webp", "characterCardId": "col_fdn_2",
        "accent": (222, 196, 120),
        "C": [
            "col_fdn_16", "col_fdn_21", "col_fdn_146", "col_fdn_499", "b1_fdn_573",
            "b1_plst_fdn_135", "c35_hinterland_sanct", "c35_raise_alarm", "c35_healers_hawk",
            "c35_leonin_skyhunter", "c35_pack_leader_cat", "c35_arcane_signet", "c35_canyon_lynx",
        ],
        "U": [
            "b1_sos_11", "c6_042", "c35_path_to_exile", "c35_stroke_midnight", "c35_hop_to_it",
            "c35_claws_out", "c35_king_of_pride", "c35_cat_collector", "c35_pride_conquerors",
            "c35_sunfall_cat", "c24_049", "c35_guide_of_souls", "c35_leonin_abunas",
        ],
        "R": [
            "col_fdn_2", "col_fdn_23", "col_fdn_579", "col_j25_32", "c35_anointed_procession",
            "c35_caretakers_talent", "c35_flowering_tree", "c35_authority_consuls", "c35_get_lost",
            "c35_feline_sovereign", "c35_brimaz", "c35_kaheera", "c35_skyhunter_strike",
            "c35_kemba_kha", "c35_kutzils_flanker", "c35_exemplar_light", "c35_leonin_warleader",
            "c35_pridemalkin_w", "c35_felidar_retreat",
        ],
        "M": [
            "c35_ojer_taq", "c35_mondrak", "c35_elspeth_storm", "b1_mh3_38", "c35_ajani_caller",
        ],
    },
    {
        "id": "c10", "code": "C10", "name": "C10 · Grimgrin", "g": "🧟", "el": "MN",
        "portrait": "grimgrin.webp", "characterCardId": "mtg_grimgrin_corpse_born",
        "accent": (72, 118, 168),
        "C": [
            "col_fdn_62", "b3_negro_07", "b3_negro_08", "b2_azul_04", "c35_counterspell",
            "c35_feed_the_swarm", "c35_dark_ritual", "c35_village_rites", "c35_deadly_dispute",
            "c35_sign_in_blood", "c35_carrion_feeder", "c35_brainstorm", "c35_arcane_signet",
        ],
        "U": [
            "mtg_diregraf_captain", "mtg_archghoul_of_thraben", "b1_tdc_196", "b1_fdc_120", "b1_msc_670",
            "c35_go_for_throat", "c35_heros_downfall", "c35_bladestitched_skaab", "c35_gleaming_overseer",
            "c35_lazotep_plating", "c35_gray_merchant", "c35_ghoulish_procession", "c24_049",
        ],
        "R": [
            "mtg_cemetery_reaper", "mtg_headless_rider", "mtg_lost_monarch_of_ifnir", "mtg_unbreathing_horde",
            "mtg_undead_augur", "col_fdn_77", "b1_mid_91", "b3_negro_06", "c35_gisa_hellraiser",
            "c35_death_baron", "c35_lord_accursed", "c35_gravecrawler", "c35_cryptbreaker",
            "c35_relentless_dead", "c35_hordewing_skaab", "c35_cleaver_skaab", "c35_rooftop_storm",
            "c35_necroduality", "c35_dreadhorde_invasion",
        ],
        "M": [
            "mtg_grimgrin_corpse_born", "c35_wilhelt", "c35_scarab_god", "c35_geralf_fleshwright", "c35_mikaeus_unhallowed",
        ],
    },
    {
        "id": "c11", "code": "C11", "name": "C11 · Smaug", "g": "🐉", "el": "F",
        "portrait": "smaug.webp", "characterCardId": "b2_rojo_30",
        "accent": (206, 74, 42),
        "C": [
            "b2_rojo_01", "b2_rojo_02", "b2_rojo_03", "b2_rojo_04", "upd022_afr_139",
            "b2_rojo_20", "b2_rojo_10", "c35_lightning_bolt", "c35_big_score", "c35_unexpected_windfall",
            "c35_arcane_signet", "b2_rojo_11", "c35_dragon_whelp",
        ],
        "U": [
            "col_fdn_544", "b2_rojo_12", "b2_rojo_13", "b2_rojo_23", "upd022_tdm_124",
            "c35_dragonlords_servant", "c35_dragonspeaker_shaman", "c35_carnelian_orb", "c35_seething_song",
            "c24_049", "c35_spit_flame", "upd022_afr_160", "b2_rojo_14",
        ],
        "R": [
            "upd022_hob_93", "upd022_clb_207", "upd022_tdc_214", "upd022_eoe_148", "b2_rojo_22",
            "b2_rojo_24", "b2_rojo_32", "c35_nogi", "c35_scourge_valkas", "c35_utvara_hellkite",
            "c35_drakuseth", "c35_shivan_devastator", "c35_magmatic_hellkite", "c35_goldspan_dragon",
            "c35_sarkhan_fireblood", "c35_crucible_fire", "c35_chaos_warp", "c35_blasphemous_act",
            "c35_ruby_medallion",
        ],
        "M": [
            "b2_rojo_30", "upd022_hob_109", "col_fdn_97", "c35_terror_peaks", "c35_dragonhawk",
        ],
    },
    {
        "id": "c12", "code": "C12", "name": "C12 · Thorin", "g": "⛏️", "el": "FS",
        "portrait": "thorin.webp", "characterCardId": "b1_hoc_100",
        "accent": (196, 128, 48),
        "C": [
            "b1_hob_95", "b1_fdn_189", "c35_gimlis_fury", "c35_rally_hornburg", "c35_plundering_barbarian",
            "c35_vault_robber", "c35_breakneck_berserker", "c35_lorans_escape", "c35_stoneforge_acolyte",
            "c35_balin_guard", "c35_dwalin_axe", "c35_lightning_bolt", "c35_arcane_signet",
        ],
        "U": [
            "b1_hob_94", "b1_ltr_122", "b1_soc_255", "c35_gimli_counter", "c35_gimlis_axe",
            "c35_erebor_guard", "c35_koll_forgemaster", "c35_reyav", "c35_boros_charm",
            "c35_lightning_helix", "c35_wear_tear", "c6_042", "c24_049",
        ],
        "R": [
            "col_hob_28", "b1_ltc_32", "b1_otj_133", "c35_magda_brazen", "c35_gloin_dwarf",
            "c35_mithril_coat", "c35_forge_anew", "c35_fearless_liberator", "c35_bruenor",
            "c35_wyleth", "c35_bearded_axe", "c35_dwarven_reinforcements", "c35_prof_facebreaker",
            "c35_xorn", "c35_fili_kili", "c35_bombur_feast", "c35_thorin_banner",
            "c35_flawless_maneuver", "c35_horn_of_valhalla",
        ],
        "M": [
            "b1_hoc_100", "c35_anduril", "c35_smothering_tithe", "c35_akromas_will", "c35_jeskas_will",
        ],
    },
    {
        "id": "c13", "code": "C13", "name": "C13 · Timothar", "g": "🦇", "el": "N",
        "portrait": "timothar.webp", "characterCardId": "b1_lcc_210",
        "accent": (146, 38, 68),
        "C": [
            "col_fdn_530", "b1_j25_125", "c35_dusk_legion_zealot", "c35_vampire_cutthroat", "c35_blood_seeker",
            "c35_dark_ritual", "c35_feed_the_swarm", "c35_village_rites", "c35_deadly_dispute",
            "c35_sign_in_blood", "c35_arcane_signet", "c35_vampire_hexmage", "c35_carmine_bat",
        ],
        "U": [
            "col_fdn_186", "col_fdn_76", "b1_j25_441", "b1_j25_494", "c35_gifted_aetherborn",
            "c35_vampire_gourmand", "c35_blood_artist", "c35_zulaport_cutthroat", "c35_vampire_dire_moon",
            "c35_nullpriest_oblivion", "c35_markov_baron", "c35_go_for_throat", "c24_049",
        ],
        "R": [
            "b1_inr_100", "b1_lcc_189", "b1_j25_417", "c35_vito_thorn", "c35_preacher_schism",
            "c35_malakir_bloodwitch", "c35_patron_vein", "c35_champion_dusk", "c35_twilight_prophet",
            "c35_nighthawk_scavenger", "c35_high_society_hunter", "c35_henrika_domnathi", "c35_olivias_wrath",
            "c35_new_blood", "c35_black_market_conn", "c35_bolas_citadel", "c35_vampire_nocturnus",
            "c35_phyrexian_arena", "c35_jet_medallion",
        ],
        "M": [
            "b1_lcc_210", "c35_bloodletter", "c35_bloodthirsty_conq", "c35_sorin_imperious", "c35_vein_ripper",
        ],
    },
    {
        "id": "c14", "code": "C14", "name": "C14 · Vivi Ornitier", "g": "⚡", "el": "MF",
        "portrait": "vivi.webp", "characterCardId": "b3_azul_rojo_12",
        "accent": (58, 128, 224),
        "C": [
            "b2_azul_09", "b3_azul_02", "b3_rojo_01", "b2_rojo_10", "col_fdn_599",
            "c35_lightning_bolt", "c35_counterspell", "c35_brainstorm", "c35_ponder", "c35_preordain",
            "c35_pyretic_ritual", "c35_rite_of_flame", "c35_faithless_looting",
        ],
        "U": [
            "b3_rojo_04", "b3_azul_03", "b2_rojo_20", "col_m20_69", "c35_stormcatch_mentor",
            "c35_coruscation_mage", "c35_tempest_angler", "c35_harnesser_storms", "c35_pearl_wisdom",
            "c35_goblin_electromancer", "c35_young_pyromancer", "c35_balmor", "c35_seething_song",
        ],
        "R": [
            "b1_soc_255", "c35_bria_riptide", "c35_alania_storm", "c35_valley_floodcaller", "c35_third_path_icono",
            "c35_fiery_inscription", "c35_gandalfs_sanction", "c35_flame_of_anor", "c35_birgi",
            "c35_archmage_emeritus", "c35_desperate_ritual", "c35_mana_geyser", "c35_expressive_iter",
            "c35_frantic_search", "c35_grapeshot", "c35_mizzixs_mastery", "c35_veyran",
            "c35_swan_song", "c35_ral_crackling",
        ],
        "M": [
            "b3_azul_rojo_12", "c7_040", "b2_azul_32", "c35_stormsplitter", "c35_niv_mizzet_vis",
        ],
    },
    {
        "id": "c15", "code": "C15", "name": "C15 · Beorn", "g": "🐻", "el": "V",
        "portrait": "beorn.webp", "characterCardId": "b2_verde_31",
        "accent": (72, 136, 76),
        "C": [
            "b2_verde_01", "b2_verde_02", "b2_verde_03", "b2_verde_06", "c35_many_partings",
            "c35_revive_shire", "c35_gingerbrute", "c35_owlbear", "c35_hollow_scavenger",
            "c35_honey_mammoth", "c35_rampant_growth", "c35_bite_down", "c35_ram_through",
        ],
        "U": [
            "col_hob_120", "b2_verde_12", "b2_verde_14", "c35_peregrin_took", "c35_tough_cookie",
            "c35_trail_crumbs", "c35_night_sweets", "c35_welcome_sweettooth", "c35_grizzly_fate",
            "c35_garruks_uprising", "c35_beast_within", "b1_j25_728", "c24_049",
        ],
        "R": [
            "b2_verde_13", "b2_verde_23", "b2_verde_24", "b2_verde_26", "c35_halsin",
            "c35_gilded_goose", "c35_syr_ginger", "c35_feasting_troll", "c35_wicked_wolf",
            "c35_ayulas_influence", "c35_bear_umbra", "c35_owlbear_cub", "c35_surrak_hunt",
            "c35_words_of_wilding", "c35_bearscape", "c35_heroic_interv", "c35_return_wild",
            "c35_tribute_world_tree", "c35_delighted_halfling",
        ],
        "M": [
            "b2_verde_31", "c35_earth_king", "c35_craterhoof", "c35_great_henge", "c35_nissa_ascended",
        ],
    },
    {
        "id": "c16", "code": "C16", "name": "C16 · Ashling", "g": "🔥", "el": "F",
        "portrait": "ashling.webp", "characterCardId": "b2_rojo_31",
        "accent": (228, 92, 34),
        "C": [
            "b2_rojo_05", "b2_rojo_06", "b2_rojo_07", "b2_rojo_08", "b2_rojo_09",
            "b2_rojo_16", "b2_rojo_21", "c35_ingot_chewer", "c35_flamekin_bladewhirl", "c35_soulbright_flamekin",
            "c35_lightning_bolt", "b2_rojo_20", "c35_arcane_signet",
        ],
        "U": [
            "col_ecl_138", "col_ecl_140", "b2_rojo_17", "b2_rojo_18", "b2_rojo_19",
            "c35_risen_reef", "c35_mulldrifter", "c35_shriekmaw", "c35_foundation_breaker",
            "c35_spitebellows", "c35_flamekin_harbinger", "c35_seething_song", "c24_049",
        ],
        "R": [
            "b2_rojo_26", "b2_rojo_27", "b2_rojo_28", "b1_mh3_297", "c35_kindred_summons",
            "c35_semblance_anvil", "c35_ashling_pilgrim", "c35_nova_chaser", "c35_soul_harvest",
            "c35_bane_progress", "c35_animar", "c35_chandra_acolyte", "c35_heralds_horn_e",
            "c35_chromatic_lantern", "c35_ceaseless_searblades", "c35_inner_flame_igniter", "c35_ball_lightning",
            "c35_chaos_warp", "c35_blasphemous_act",
        ],
        "M": [
            "b2_rojo_31", "c35_ashling_flame", "c35_omnath_rage", "c35_omnath_roil", "c35_horde_notions",
        ],
    },
    {
        "id": "c17", "code": "C17", "name": "C17 · Thranduil", "g": "🏹", "el": "V",
        "portrait": "thranduil.webp", "characterCardId": "c35_thranduil",
        "accent": (54, 148, 92),
        "C": [
            "col_fdn_227", "col_fdn_559", "col_hob_129", "c35_mirkwood_spider", "c35_lothlorien_lookout",
            "c35_mirrormere_guard", "c35_galadhrim_guide", "c35_chance_met_elves", "c35_wose_pathfinder",
            "c35_galadhrim_bow", "c35_elven_farsight", "c35_snakeskin_veil", "c35_bite_down",
        ],
        "U": [
            "col_ecl_174", "col_fdn_218", "col_fdn_719", "col_fdn_231", "b1_hob_122",
            "c35_celeborn_wise", "c35_priest_titania", "c35_wirewood_symbiote", "c35_elvish_regrower",
            "c35_llanowar_visionary", "c35_beast_within", "c35_galadhrim_ambush", "c24_049",
        ],
        "R": [
            "b1_ltc_35", "b1_clu_158", "b1_ecc_116", "b1_j25_728", "b3_verde_01",
            "c35_galadriel_gift", "c35_legolas_master", "c35_elven_chorus", "c35_elvish_archdruid",
            "c35_dionus", "c35_marwyn", "c35_ezuri_renegade", "c35_leaf_crowned",
            "c35_growing_rites", "c35_haldir_lorien", "c35_elrond_master", "c35_delighted_halfling",
            "c35_fanatic_rhonas", "c35_heroic_interv",
        ],
        "M": [
            "c35_thranduil", "c35_eladamri_korv", "c35_tyvar_pummeler", "c35_craterhoof", "c35_finale_devastation",
        ],
    },
    {
        "id": "c18", "code": "C18", "name": "C18 · Bard, King of Dale", "g": "🏰", "el": "SM",
        "portrait": "bard.webp", "characterCardId": "b3_blanco_azul_02",
        "accent": (74, 152, 212),
        "C": [
            "b1_tdm_4", "c35_novice_inspector", "c35_knights_dol_amroth", "c35_protector_gondor",
            "c35_soldier_grey_host", "c35_errand_rider", "c35_esquire_king", "c35_westfold_rider",
            "c35_thraben_charm", "c35_counterspell", "b2_azul_09", "b3_azul_02", "c35_arcane_signet",
        ],
        "U": [
            "b1_fdn_8", "b1_mat_1", "b1_fic_19", "b1_tla_64", "c35_faramir_field",
            "c35_prince_imrahil", "c35_eowyn_rohan", "c35_resolute_reinf", "c35_no_more_lies",
            "c35_dovins_veto", "c6_042", "c35_path_to_exile", "c24_049",
        ],
        "R": [
            "b3_blanco_azul_03", "b1_ltc_9", "b1_fdn_731", "c35_boromir_warden", "c35_faramir_ithilien",
            "c35_faramir_steward", "c35_denethor_stone", "c35_lossarnach_captain", "c35_horn_of_gondor",
            "c35_wojek_investigator", "c35_lavinia_foil", "c35_malcolm_alluring", "c35_kitesail_larcenist",
            "c35_abuelo_echo", "c35_toby_beastie", "c35_flowering_tree", "c35_get_lost",
            "c35_supreme_verdict", "c35_greymond_human",
        ],
        "M": [
            "b3_blanco_azul_02", "c35_delney", "c35_recruiter_guard", "c35_anduril", "c35_teferis_protection",
        ],
    },
    {
        "id": "c19", "code": "C19", "name": "C19 · Krenko", "g": "💣", "el": "F",
        "portrait": "krenko.webp", "characterCardId": "c35_krenko_mob_boss",
        "accent": (214, 58, 44),
        "C": [
            "col_fdn_543", "col_fdn_548", "b1_hob_101", "b3_rojo_07", "c35_krenkos_command",
            "b3_rojo_02", "c35_mogg_war_marshal", "c35_brightstone_ritual", "c35_battle_hymn",
            "c35_torch_courier", "c35_foundry_street", "c35_cacophony_scamp", "c35_lightning_bolt",
        ],
        "U": [
            "col_ecl_126", "col_ecl_133", "col_fdn_550", "b1_tdc_205", "b1_hob_105",
            "b3_rojo_04", "c35_skirk_prospector", "c35_witty_roastmaster", "c35_impact_tremors",
            "c35_hordeling_outburst", "c35_goblin_grenade", "c35_goblin_motivator", "c24_049",
        ],
        "R": [
            "col_fdn_93", "b1_jmp_324", "b1_plst_j22_548", "b1_plst_dmr_136", "c35_sting_dagger",
            "c35_krenko_baron", "c35_krenko_kingpin", "c35_howlsquad_heavy", "c35_pashalik_mons",
            "c35_goblin_trashmaster", "c35_rundvelt_horde", "c35_hobgoblin_bandit", "c35_conspicuous_snoop",
            "c35_goblin_piledriver", "c35_legion_warboss", "c35_goblin_king", "c35_goblin_matron",
            "c35_goblin_bombardment", "c35_thousand_year_elixir",
        ],
        "M": [
            "c35_krenko_mob_boss", "c35_agathas_cauldron", "c35_muxus", "c35_jeskas_will", "c35_coat_of_arms",
        ],
    },
]

# Verificar integridad: 50 cartas exactas, sin duplicados dentro de cada sobre
for pk in PACKS_DEF:
    all_ids = pk["C"] + pk["U"] + pk["R"] + pk["M"]
    assert len(all_ids) == 50, f"{pk['id']} tiene {len(all_ids)} cartas (esperado 50)"
    assert len(set(all_ids)) == 50, f"{pk['id']} tiene duplicados: {[x for x in all_ids if all_ids.count(x)>1]}"
    assert len(pk["C"]) == 13 and len(pk["U"]) == 13 and len(pk["R"]) == 19 and len(pk["M"]) == 5

# ═══════════════════════════════════════════════════════════════════════════
# 1. GENERAR CARAS OFFLINE .WEBP PARA TODAS LAS CARTAS NUEVAS (rápido y nítido)
# ═══════════════════════════════════════════════════════════════════════════
def color_palette(cost):
    c = cost or ""
    if "S" in c and "M" in c: return ((44, 78, 120), (195, 210, 232))
    if "M" in c and "F" in c: return ((38, 62, 128), (214, 78, 52))
    if "M" in c and "N" in c: return ((28, 42, 74), (92, 62, 122))
    if "F" in c and "S" in c: return ((138, 52, 34), (222, 186, 118))
    if "V" in c and "F" in c: return ((42, 92, 52), (196, 74, 42))
    if "S" in c: return ((108, 96, 68), (236, 224, 182))
    if "M" in c: return ((24, 62, 108), (118, 182, 238))
    if "N" in c: return ((32, 22, 38), (146, 86, 134))
    if "F" in c: return ((118, 34, 24), (238, 116, 56))
    if "V" in c: return ((24, 78, 42), (114, 198, 116))
    return ((58, 64, 72), (176, 184, 196))

def load_font(size, bold=False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    for fp in candidates:
        if os.path.exists(fp):
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()

F_TITLE = load_font(22, True)
F_SUB = load_font(15, False)
F_PT = load_font(26, True)
F_COST = load_font(17, True)

for cid, d in NEW_CARDS.items():
    out = ART_CARDS_DIR / f"{cid}.webp"
    if out.exists():
        continue
    bg, acc = color_palette(d.get("cost", ""))
    img = Image.new("RGB", (480, 352), bg)
    dr = ImageDraw.Draw(img)
    # Degradado vertical suave
    for y in range(352):
        t = y / 351.0
        r = int(bg[0] * (1 - t * 0.45) + acc[0] * (t * 0.28))
        g = int(bg[1] * (1 - t * 0.45) + acc[1] * (t * 0.28))
        b = int(bg[2] * (1 - t * 0.45) + acc[2] * (t * 0.28))
        dr.line([(0, y), (480, y)], fill=(r, g, b))
    # Marco decorativo
    dr.rectangle([14, 14, 466, 338], outline=acc, width=3)
    dr.rectangle([22, 22, 458, 330], outline=(255, 255, 255), width=1)
    # Emblema central geométrico
    dr.ellipse([175, 86, 305, 216], fill=(bg[0]//2, bg[1]//2, bg[2]//2), outline=acc, width=4)
    # Nombre y coste
    title = d["name"]
    lines = textwrap.wrap(title, width=26)[:2]
    y0 = 232
    for ln in lines:
        dr.text((34, y0), ln, fill=(248, 248, 250), font=F_TITLE)
        y0 += 28
    sub = d.get("sub") or d.get("type", "").capitalize()
    dr.text((34, 294), sub[:38], fill=(224, 224, 230), font=F_SUB)
    if d.get("cost"):
        dr.text((36, 32), d["cost"], fill=acc, font=F_COST)
    if d.get("p") is not None and d.get("t") is not None:
        dr.text((392, 286), f"{d['p']}/{d['t']}", fill=(255, 246, 210), font=F_PT)
    img.save(out, "WEBP", quality=82, method=4)

# ═══════════════════════════════════════════════════════════════════════════
# 2. GENERAR PORTADAS DE SOBRES C8–C19 USANDO LOS RETRATOS EXISTENTES
# ═══════════════════════════════════════════════════════════════════════════
F_PACK_CODE = load_font(30, True)
F_PACK_NAME = load_font(22, True)
F_PACK_SUB = load_font(14, False)

for pk in PACKS_DEF:
    out = ART_PACKS_DIR / f"{pk['id']}.png"
    if out.exists():
        continue
    portrait_path = ART_PORTRAITS_DIR / pk["portrait"]
    W, H = 360, 500
    canvas = Image.new("RGB", (W, H), (14, 18, 24))
    if portrait_path.exists():
        art = Image.open(portrait_path).convert("RGB")
        art = ImageOps.fit(art, (W, H), method=Image.Resampling.LANCZOS, centering=(0.5, 0.25))
        canvas.paste(art, (0, 0))
    # Oscurecimiento superior e inferior para legibilidad
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    odr = ImageDraw.Draw(overlay)
    for y in range(110):
        a = int(205 * (1 - y / 110.0))
        odr.line([(0, y), (W, y)], fill=(8, 10, 14, a))
    for y in range(H - 150, H):
        a = int(235 * ((y - (H - 150)) / 150.0))
        odr.line([(0, y), (W, y)], fill=(8, 10, 14, a))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay).convert("RGB")
    dr = ImageDraw.Draw(canvas)
    acc = pk["accent"]
    dr.rectangle([10, 10, W - 10, H - 10], outline=acc, width=4)
    dr.rectangle([18, 18, W - 18, H - 18], outline=(240, 236, 224), width=1)
    # Etiqueta superior
    dr.rounded_rectangle([24, 26, 118, 72], radius=10, fill=(14, 18, 24), outline=acc, width=2)
    dr.text((38, 32), pk["code"], fill=acc, font=F_PACK_CODE)
    # Título inferior
    short_name = pk["name"].split("·", 1)[1].strip()
    dr.text((28, H - 104), short_name[:22], fill=(252, 248, 240), font=F_PACK_NAME)
    dr.text((28, H - 70), "Sobre de personaje · 50 cartas", fill=(210, 214, 222), font=F_PACK_SUB)
    dr.text((28, H - 46), "8 cartas · 1 rara o mítica garantizada", fill=acc, font=F_PACK_SUB)
    canvas.save(out, "PNG", optimize=True)

# ═══════════════════════════════════════════════════════════════════════════
# 3. ESCRIBIR assets/content/c8-c19-packs.js (100% conforme a MR.validate)
# ═══════════════════════════════════════════════════════════════════════════
# Calcular rareza de cada carta nueva según los sobres PACKS_DEF
CARD_RAR = {}
RAR_RANK = {"C": 1, "U": 2, "R": 3, "M": 4}
for pk in PACKS_DEF:
    for rcode in ("C", "U", "R", "M"):
        for cid in pk[rcode]:
            if cid not in CARD_RAR or RAR_RANK[rcode] > RAR_RANK[CARD_RAR[cid]]:
                CARD_RAR[cid] = rcode

def els_from_cost(cost):
    out = ""
    for ch in ("S", "M", "N", "F", "V"):
        if ch in (cost or ""):
            out += ch
    return out

# Generar caras .webp para las 7 fichas nuevas también
for tid, td in NEW_TOKENS.items():
    td["id"] = tid
    td["cardTypes"] = [td["type"]]
    if td.get("sub"):
        td["types"] = td["sub"].split()
    td["el"] = els_from_cost(td.get("cost", ""))
    td["r"] = 0
    td["g"] = "✦"
    td["tx"] = td.get("text", "")
    td["faceImage"] = f"art/cards/c8_c19/{tid}.webp"
    td["img"] = td["faceImage"]
    out = ART_CARDS_DIR / f"{tid}.webp"
    if not out.exists():
        bg, acc = color_palette(td.get("cost", ""))
        img = Image.new("RGB", (480, 352), bg)
        dr = ImageDraw.Draw(img)
        dr.rectangle([14, 14, 466, 338], outline=acc, width=3)
        dr.text((34, 140), td["name"], fill=(250, 250, 252), font=F_TITLE)
        dr.text((34, 180), td.get("sub", "Ficha"), fill=acc, font=F_SUB)
        if td.get("p") is not None:
            dr.text((386, 286), f"{td['p']}/{td['t']}", fill=(255, 246, 210), font=F_PT)
        img.save(out, "WEBP", quality=82, method=4)

clean_cards = {}
scryfall_manifest = []
for cid, d in NEW_CARDS.items():
    sc_set = d.get("_set", "")
    clean = {k: v for k, v in d.items() if not k.startswith("_")}
    clean["id"] = cid
    clean["cardTypes"] = [clean["type"]]
    if clean.get("sub"):
        clean["types"] = clean["sub"].split()
    clean["el"] = els_from_cost(clean.get("cost", ""))
    rc = CARD_RAR.get(cid, "C")
    clean["r"] = 3 if rc in ("R", "M") else (2 if rc == "U" else 1)
    if rc == "M":
        clean["mythic"] = True
    clean["g"] = "✦"
    clean["tx"] = clean.get("text", "")
    clean["faceImage"] = clean["art"]
    clean["img"] = clean["art"]
    m = dict(clean.get("mech") or {})
    for mk, dk in [("etb", "etb"), ("attack", "atk"), ("die", "dies"), ("upkeep", "upkeep"), ("ops", "fx"), ("tg", "tg")]:
        if mk in m:
            clean[dk] = m.pop(mk)
    if clean["type"] in ("instant", "sorcery") and not clean.get("fx"):
        if m.get("counter"):
            clean["fx"] = [{"k": "mech", "a": "c35Scry", "n": 1}]
        else:
            clean["fx"] = [{"k": "draw", "n": 1}]
    if isinstance(m.get("equip"), str):
        eq_obj = {"cost": m.pop("equip"), "p": m.pop("eqP", 0), "t": m.pop("eqT", 0)}
        if "eqKw" in m:
            eq_obj["kw"] = m.pop("eqKw")
        m["equip"] = eq_obj
    if m.get("counter"):
        clean["col"] = {"counter": "any"}
    if m:
        clean["mech"] = m
    else:
        clean.pop("mech", None)
    clean_cards[cid] = clean
    if cid in CARD_RAR:
        scryfall_manifest.append({"id": cid, "name": d["name"], "set": sc_set})

packs_payload = []
for pk in PACKS_DEF:
    all_ids = pk["C"] + pk["U"] + pk["R"] + pk["M"]
    rarities = {}
    for cid in pk["C"]: rarities[cid] = "C"
    for cid in pk["U"]: rarities[cid] = "U"
    for cid in pk["R"]: rarities[cid] = "R"
    for cid in pk["M"]: rarities[cid] = "M"
    packs_payload.append({
        "id": pk["id"],
        "code": pk["code"],
        "name": pk["name"],
        "g": pk["g"],
        "el": pk["el"],
        "img": f"art/packs/{pk['id']}.png",
        "coverImage": f"art/packs/{pk['id']}.png",
        "size": 8,
        "price": 20,
        "personal": True,
        "type": "character",
        "exclusive": True,
        "sub": "Sobre de personaje · 50 cartas",
        "characterCardId": pk["characterCardId"],
        "b1Printings": all_ids,
        "common": pk["C"] + pk["U"],
        "rare": pk["R"] + pk["M"],
        "rarities": rarities,
        "slots": [["common", 5], ["uncommon", 2], ["premium", 1]],
        "mythicWeight": 0.5,
    })

js_lines = [
    "/* v0.2.35: 12 nuevos sobres C (C8–C19) de 50 cartas modernas (LTR 2023+) y sus cartas/fichas nuevas. */",
    "(function(MR){'use strict';",
    "const TOKENS = " + json.dumps(NEW_TOKENS, ensure_ascii=False, separators=(",", ":")) + ";",
    "Object.assign(MR.CARDS, TOKENS);",
    "const NEW_CARDS = " + json.dumps(clean_cards, ensure_ascii=False, separators=(",", ":")) + ";",
    "Object.assign(MR.CARDS, NEW_CARDS);",
    "MR.CARD_FACES = MR.CARD_FACES || {};",
    "for (const id of Object.keys(NEW_CARDS)) {",
    "  MR.CARD_FACES[id] = NEW_CARDS[id].art;",
    "}",
    "const PACKS_35 = " + json.dumps(packs_payload, ensure_ascii=False, separators=(",", ":")) + ";",
    "for (const pk of PACKS_35) {",
    "  pk.names = pk.b1Printings.map(id => (MR.CARDS[id] && MR.CARDS[id].name) || id);",
    "  MR.PACKS[pk.id] = pk;",
    "}",
    "})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);",
    "",
]
OUT_JS.write_text("\n".join(js_lines), encoding="utf-8")

# ═══════════════════════════════════════════════════════════════════════════
# 4. ESCRIBIR tools/descargar_arte_c8_c19.py (descargador oficial Scryfall)
# ═══════════════════════════════════════════════════════════════════════════
dl_script = f'''#!/usr/bin/env python3
"""
Descarga arte oficial (art_crop) de Scryfall en formato WebP para todas las cartas
nuevas incorporadas en los sobres C8–C19 (ManaRogue v0.2.35).

Uso:
    python3 tools/descargar_arte_c8_c19.py
"""
import io, json, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "art" / "cards" / "c8_c19"
OUT_DIR.mkdir(parents=True, exist_ok=True)

CARDS = {json.dumps(scryfall_manifest, ensure_ascii=False, indent=2)}

HEADERS = {{"User-Agent": "ManaRogueArtDownloader/0.2.35 (local personal build)"}}

def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))

def find_art_url(name, pref_set):
    if pref_set:
        try:
            q = urllib.parse.urlencode({{"exact": name, "set": pref_set}})
            data = fetch_json(f"https://api.scryfall.com/cards/named?{{q}}")
            iu = data.get("image_uris") or (data.get("card_faces", [{{}}])[0].get("image_uris"))
            if iu and iu.get("art_crop"):
                return iu["art_crop"]
        except Exception:
            pass
    try:
        q = urllib.parse.urlencode({{"fuzzy": name}})
        data = fetch_json(f"https://api.scryfall.com/cards/named?{{q}}")
        iu = data.get("image_uris") or (data.get("card_faces", [{{}}])[0].get("image_uris"))
        if iu and iu.get("art_crop"):
            return iu["art_crop"]
    except Exception:
        return None
    return None

def main():
    ok, fail = 0, []
    for idx, item in enumerate(CARDS, 1):
        cid, name, pset = item["id"], item["name"], item["set"]
        out = OUT_DIR / f"{{cid}}.webp"
        art_url = find_art_url(name, pset)
        if not art_url:
            print(f"[{{idx}}/{{len(CARDS)}}] SIN RESULTADO: {{name}} ({{cid}})")
            fail.append(name)
            time.sleep(0.11)
            continue
        try:
            req = urllib.request.Request(art_url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=20) as resp:
                img = Image.open(io.BytesIO(resp.read())).convert("RGB")
                img.thumbnail((640, 640), Image.Resampling.LANCZOS)
                img.save(out, "WEBP", quality=84, method=4)
            ok += 1
            print(f"[{{idx}}/{{len(CARDS)}}] OK: {{name}} -> {{out.name}}")
        except Exception as exc:
            print(f"[{{idx}}/{{len(CARDS)}}] ERROR {{name}}: {{exc}}")
            fail.append(name)
        time.sleep(0.11)
    print(f"\\nCompletado: {{ok}}/{{len(CARDS)}} artes descargados. Fallidos: {{len(fail)}}")
    if fail:
        print("Pendientes:", ", ".join(fail))

if __name__ == "__main__":
    main()
'''
OUT_DL.write_text(dl_script, encoding="utf-8")

print(f"Generado {OUT_JS.name} ({len(NEW_CARDS)} cartas nuevas, {len(NEW_TOKENS)} fichas, {len(PACKS_DEF)} sobres C8-C19)")
print(f"Generado {OUT_DL.name} ({len(scryfall_manifest)} entradas Scryfall)")
