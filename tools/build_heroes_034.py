#!/usr/bin/env python3
"""Genera assets/content/c6-c7-heroes.js, caras locales offline y tools/descargar_arte_c6_c7.py."""
import json, os, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"

# Helper for mana color palette
PALETTES = {
    "S": ((236, 228, 202), (186, 170, 128), (248, 244, 232)),
    "M": ((34, 96, 152), (18, 52, 92), (168, 212, 248)),
    "N": ((54, 46, 62), (24, 20, 30), (188, 174, 204)),
    "F": ((166, 52, 38), (94, 26, 20), (246, 176, 156)),
    "V": ((36, 108, 64), (18, 62, 36), (170, 224, 184)),
    "MULTI": ((196, 158, 72), (108, 80, 28), (248, 228, 168)),
    "ART": ((124, 134, 146), (62, 70, 80), (218, 224, 232)),
    "LAND": ((132, 114, 86), (68, 56, 40), (224, 214, 194)),
}

def pick_palette(card):
    if card["type"] == "land":
        return PALETTES["LAND"]
    el = card.get("el", "")
    if len(el) > 1:
        return PALETTES["MULTI"]
    if el in PALETTES:
        return PALETTES[el]
    return PALETTES["ART"]

def render_card_face(card, out_path):
    out_path.parent.mkdir(parents=True, exist_ok=True)
    W, H = 488, 680
    c1, c2, light = pick_palette(card)
    img = Image.new("RGB", (W, H), (16, 18, 22))
    draw = ImageDraw.Draw(img)

    # Outer black border + inner gradient frame
    for y in range(18, H - 18):
        t = (y - 18) / (H - 36)
        r = int(c1[0] * (1 - t) + c2[0] * t)
        g = int(c1[1] * (1 - t) + c2[1] * t)
        b = int(c1[2] * (1 - t) + c2[2] * t)
        draw.line([(18, y), (W - 18, y)], fill=(r, g, b))

    draw.rectangle([18, 18, W - 18, H - 18], outline=(235, 220, 180), width=3)

    try:
        f_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
        f_cost = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
        f_type = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
        f_body = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
        f_pt = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        f_foot = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
        f_emblem = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54)
    except Exception:
        f_title = f_cost = f_type = f_body = f_pt = f_foot = f_emblem = ImageFont.load_default()

    # Title bar
    draw.rounded_rectangle([28, 28, W - 28, 68], radius=8, fill=(24, 28, 36), outline=light, width=2)
    title_txt = card["name"]
    if len(title_txt) > 27:
        title_txt = title_txt[:26] + "…"
    draw.text((38, 48), title_txt, fill=(250, 250, 252), font=f_title, anchor="lm")
    cost_disp = card.get("manaDisplay", card.get("cost", ""))
    if cost_disp:
        draw.text((W - 38, 48), cost_disp, fill=(252, 224, 128), font=f_cost, anchor="rm")

    # Art window (stylized comic/energy backdrop)
    draw.rectangle([30, 76, W - 30, 360], fill=(16, 22, 34), outline=light, width=2)
    # Radial-ish diagonal bands inside art box
    for i in range(0, 284, 4):
        frac = i / 284
        ar = int(c2[0] * (1 - frac) + c1[0] * frac * 0.85)
        ag = int(c2[1] * (1 - frac) + c1[1] * frac * 0.85)
        ab = int(c2[2] * (1 - frac) + c1[2] * frac * 0.85)
        draw.line([(32, 78 + i), (W - 32, 78 + i)], fill=(ar, ag, ab), width=4)
    # Stylized hero emblem circle
    cx, cy = W // 2, 218
    draw.ellipse([cx - 88, cy - 88, cx + 88, cy + 88], fill=(16, 22, 32), outline=light, width=4)
    draw.ellipse([cx - 72, cy - 72, cx + 72, cy + 72], outline=(240, 200, 96), width=2)
    initials = "".join(w[0] for w in card["name"].replace("'", "").split()[:2]).upper()
    draw.text((cx, cy - 10), initials, fill=(248, 232, 168), font=f_emblem, anchor="mm")
    pinfo = card.get("printing") or {}
    set_tag = f"{pinfo.get('set', 'MR')} #{pinfo.get('number', '0')}"
    draw.text((cx, cy + 44), set_tag, fill=(190, 210, 230), font=f_type, anchor="mm")

    # Type line
    draw.rounded_rectangle([28, 368, W - 28, 404], radius=6, fill=(24, 28, 36), outline=light, width=2)
    tline = card.get("typeLine") or card["type"].capitalize()
    if len(tline) > 42:
        tline = tline[:41] + "…"
    draw.text((38, 386), tline, fill=(240, 244, 250), font=f_type, anchor="lm")
    # Rarity dot
    rc = (224, 112, 42) if card.get("mythic") else ({1: (220, 220, 220), 2: (158, 198, 224), 3: (234, 192, 72)}.get(card.get("r", 1), (180, 180, 180)))
    draw.ellipse([W - 52, 378, W - 36, 394], fill=rc, outline=(20, 20, 20), width=1)

    # Rules box
    draw.rounded_rectangle([28, 412, W - 28, 636], radius=8, fill=(242, 238, 228), outline=light, width=2)
    tx = card.get("tx", "")
    lines = []
    for para in tx.split("\n"):
        lines.extend(textwrap.wrap(para, width=52) or [""])
    y = 424
    for ln in lines[:12]:
        draw.text((40, y), ln, fill=(22, 24, 28), font=f_body)
        y += 17

    # P/T box
    if card.get("p") is not None and card.get("t") is not None:
        draw.rounded_rectangle([W - 108, 608, W - 24, 650], radius=8, fill=(28, 32, 42), outline=(242, 212, 128), width=2)
        draw.text((W - 66, 629), f"{card['p']}/{card['t']}", fill=(255, 255, 255), font=f_pt, anchor="mm")

    # Footer
    draw.text((34, 652), f"{set_tag} · ManaRogue {card.get('set', '')}", fill=(220, 224, 232), font=f_foot, anchor="lm")
    img.save(out_path, "WEBP", quality=92)


def mk_card(cid, name, ctype, cost, r, el, cardTypes, types, tx, set_code, pset, pnum, url,
            mythic=False, legendary=False, p=None, t=None, kw=None, mech=None, fx=None, etb=None, tg=None,
            tapped=False, token=False, backOf=None, manaDisplay=None, hybridCost=None, col=None, pack_dir="c6"):
    face_name = f"{pset.lower()}-{pnum}.webp" if not backOf else f"{pset.lower()}-{pnum}__b.webp"
    if token:
        face_name = f"token-{cid}.webp"
    face_rel = f"art/cards/{pack_dir}/{face_name}"
    c = {
        "id": cid, "name": name, "type": ctype, "cost": cost, "r": r, "mythic": mythic,
        "el": el, "cardTypes": cardTypes, "types": types, "sub": " ".join(types),
        "tx": tx, "oracle": tx, "faceKind": "official",
        "faceImage": face_rel, "img": face_rel,
        "printing": {"set": pset, "number": str(pnum)},
        "sourceUrl": url, "artist": "Marvel Super Heroes",
        "kw": kw or [],
    }
    if legendary:
        c["legendary"] = True
    if p is not None:
        c["p"] = p
    if t is not None:
        c["t"] = t
    if mech:
        c["mech"] = mech
    if fx:
        c["fx"] = fx
    if etb:
        c["etb"] = etb
    if tg:
        c["tg"] = tg
    if tapped:
        c["tapped"] = True
    if token:
        c["token"] = True
    if backOf:
        c["backOf"] = backOf
        c["collectibleOverride"] = False
    if hybridCost:
        c["hybridCost"] = hybridCost
    if col:
        c["col"] = col
    if not token and not backOf:
        c["set"] = set_code
        c["exclusive"] = "character"
        c["characterSets"] = [set_code]
    c["manaDisplay"] = manaDisplay or cost
    tprefix = ("Legendary " if legendary else "") + " ".join(x.capitalize() for x in cardTypes)
    c["typeLine"] = f"{tprefix} — {' '.join(types)}" if types else tprefix
    return c


# ========================
# C6: CAPITÁN AMÉRICA (50)
# Reused: b2_blanco_10 (Take Up the Shield, MSH 39) -> C
# Exact rarities in C6: 16 C, 20 U, 10 R, 4 M
# ========================
C6_CARDS = [
    mk_card("c6_001", "Agent Maria Hill", "creature", "S", 1, "S", ["creature"], ["Humano", "Espía", "Héroe"],
            "Whenever Agent Maria Hill becomes tapped to pay a teamwork cost, put a +1/+1 counter on her and draw a card.",
            "C6", "MSH", 2, "https://scryfall.com/card/msh/2/agent-maria-hill", legendary=True, p=2, t=1,
            mech={"mariaHill34": True}),
    mk_card("c6_002", "Agent Phil Coulson", "creature", "1S", 2, "S", ["creature"], ["Humano", "Espía", "Héroe"],
            "Vigilance\n{T}: Put a +1/+1 counter on each other Hero you control.",
            "C6", "MSH", 4, "https://scryfall.com/card/msh/4/agent-phil-coulson", legendary=True, p=2, t=2, kw=["vigilance"],
            mech={"abilities": [{"label": "Girar: +1/+1 a cada otro Héroe", "cost": "", "tap": True, "ops": [{"k": "mech", "a": "h34CounterOtherHeroes"}]}]}),
    mk_card("c6_003", "Ant-Man, Elusive Avenger", "creature", "1MF", 2, "MF", ["creature"], ["Humano", "Bribón", "Héroe"],
            "Ant-Man can't be blocked by creatures with greater power.\nWhenever Ant-Man deals combat damage to a player, create that many Treasure tokens.",
            "C6", "MSC", 73, "https://scryfall.com/card/msc/73/ant-man-elusive-avenger", legendary=True, p=1, t=2,
            mech={"antManEvade34": True, "antManTreasure34": True}),
    mk_card("c6_004", "Avengers Assemble!", "enchantment", "4S", 3, "S", ["enchantment"], [],
            "Flash\nHeroes you control get +2/+2.\nAt the beginning of each end step, if you attacked with a Hero this turn or a Hero entered the battlefield under your control this turn, draw a card.",
            "C6", "MSH", 6, "https://scryfall.com/card/msh/6/avengers-assemble!", mythic=True, kw=["flash"],
            mech={"static": {"anthems": [{"f": {"sub": "Héroe"}, "p": 2, "t": 2}]}, "avengersAssemble34": True}),
    mk_card("c6_005", "Avengers Tower", "land", "", 2, "", ["land"], [],
            "{T}: Add {C}.\n{T}: Add one mana of any color. Spend this mana only to cast a Hero spell or to activate an ability of a Hero source.\n{4}, {T}: Look at the top three cards of your library. You may reveal a Hero card from among them and put it into your hand. Put the rest on the bottom of your library in any order.",
            "C6", "MSH", 260, "https://scryfall.com/card/msh/260/avengers-tower",
            mech={"deviceMana": {"colors": "C", "tribalColors": "SMNFV", "tribal": "Héroe"},
                  "abilities": [{"label": "4, girar: mirar 3 y revelar Héroe", "cost": "4", "tap": True, "ops": [{"k": "mech", "a": "lookTake", "n": 3, "f": {"sub": "Héroe"}}]}]}),
    mk_card("c6_006", "Black Widow, Agile Avenger", "creature", "1FS", 2, "FS", ["creature"], ["Humano", "Espía", "Héroe"],
            "Menace\nWhenever an opponent draws their second card each turn, put a +1/+1 counter on Black Widow and you draw a card.",
            "C6", "MSC", 77, "https://scryfall.com/card/msc/77/black-widow-agile-avenger", legendary=True, p=2, t=2, kw=["menace"],
            mech={"blackWidow34": True}),
    mk_card("c6_007", "Blur of Heroism", "enchantment", "2S", 2, "S", ["enchantment"], [],
            "When this enchantment enters, draw a card.\nYou may cast Hero spells as though they had flash.",
            "C6", "MSC", 585, "https://scryfall.com/card/msc/585/blur-of-heroism",
            etb=[{"k": "draw", "n": 1}], mech={"heroFlash34": True}),
    mk_card("c6_008", "Bucky Barnes, Eager Ally", "creature", "1S", 2, "S", ["creature"], ["Humano", "Soldado", "Héroe"],
            "Vigilance\nWhen Bucky Barnes dies, look at the top four cards of your library. You may reveal an Equipment, Hero, or Soldier card from among them and put it into your hand. Put the rest on the bottom of your library in a random order.",
            "C6", "MSC", 586, "https://scryfall.com/card/msc/586/bucky-barnes-eager-ally", legendary=True, p=2, t=2, kw=["vigilance"],
            mech={"on": [{"when": "dies", "ops": [{"k": "mech", "a": "h34BuckyLook"}]}]}),
    mk_card("c6_009", "Captain America, Living Legend", "creature", "1SM", 2, "SM", ["creature"], ["Humano", "Soldado", "Héroe"],
            "Vigilance\nWhenever a creature you control becomes tapped during your turn, if it's the first time that creature has become tapped this turn, untap it.",
            "C6", "MSH", 210, "https://scryfall.com/card/msh/210/captain-america-living-legend", legendary=True, p=3, t=4, kw=["vigilance"],
            mech={"capLivingLegend34": True}),
    mk_card("c6_010", "Captain America, Super-Soldier", "creature", "1SS", 3, "S", ["creature"], ["Humano", "Soldado", "Héroe"],
            "First strike\nCaptain America enters with a shield counter on him.\nAs long as Captain America has a shield counter on him, you and other Heroes you control have hexproof.",
            "C6", "MSH", 9, "https://scryfall.com/card/msh/9/captain-america-super-soldier", mythic=True, legendary=True, p=3, t=2, kw=["first"],
            mech={"initialCounters24": {"shield": 1}, "capShieldHexproof34": True}),
    mk_card("c6_011", "Captain America, Team Leader", "creature", "FSM", 3, "SMF", ["creature"], ["Humano", "Soldado", "Héroe"],
            "Whenever another Hero you control enters, it gains vigilance and haste until end of turn. Put a +1/+1 counter on that Hero and a +1/+1 counter on Captain America.",
            "C6", "MSC", 5, "https://scryfall.com/card/msc/5/captain-america-team-leader", mythic=True, legendary=True, p=3, t=3,
            mech={"capTeamLeader34": True}),
    mk_card("c6_012", "Captain America, Unbowed", "creature", "3S", 3, "S", ["creature"], ["Humano", "Soldado", "Héroe"],
            "Flash\nWhen Captain America enters, Soldiers and Heroes you control gain indestructible until end of turn.",
            "C6", "MSC", 505, "https://scryfall.com/card/msc/505/captain-america-unbowed", legendary=True, p=3, t=4, kw=["flash"],
            mech={"on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34Unbowed"}]}]}),
    mk_card("c6_013", "Captain America, Wings of Freedom", "creature", "2S", 3, "S", ["creature"], ["Humano", "Soldado", "Héroe"],
            "Flying, first strike, ward {1}\nWhenever Captain America attacks, each other Hero you control gets +X/+X until end of turn, where X is Captain America's toughness.",
            "C6", "MSH", 10, "https://scryfall.com/card/msh/10/captain-america-wings-of-freedom", legendary=True, p=3, t=1, kw=["flying", "first"],
            col={"ward": 1}, mech={"on": [{"when": "attacks", "ops": [{"k": "mech", "a": "h34WingsBuff"}]}]}),
    mk_card("c6_014", "Captain America's Shield", "artifact", "2", 3, "", ["artifact"], ["Equipo"],
            "Indestructible\nEquipped creature gets +0/+8 and has vigilance.\nWhenever equipped creature attacks, tap target creature defending player controls.\nEquip {2}",
            "C6", "MSH", 244, "https://scryfall.com/card/msh/244/captain-americas-shield", legendary=True, kw=["indestructible"],
            mech={"equip": {"cost": "2", "p": 0, "t": 8, "kw": ["vigilance"]}, "capShieldTap34": True}),
    mk_card("c6_015", "Champions from Beyond", "enchantment", "SS", 2, "S", ["enchantment"], [],
            "When this enchantment enters, create X 1/1 colorless Hero creature tokens.\nLight Party — Whenever you attack with four or more creatures, scry 2, then draw a card.\nFull Party — Whenever you attack with eight or more creatures, those creatures get +4/+4 until end of turn.",
            "C6", "FIC", 11, "https://scryfall.com/card/fic/11/champions-from-beyond", manaDisplay="XWW",
            mech={"x": {"counters": False}, "championsBeyond34": True, "on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34ChampionsEtb"}]}]}),
    mk_card("c6_016", "Crossover Collaboration", "instant", "2F", 1, "F", ["instant"], [],
            "Teamwork 2\nExile the top two cards of your library. Until the end of your next turn, you may play those cards. If this spell was cast using teamwork, create a Treasure token.",
            "C6", "MSC", 684, "https://scryfall.com/card/msc/684/crossover-collaboration",
            mech={"teamwork34": 2}, fx=[{"k": "mech", "a": "h34Crossover"}]),
    mk_card("c6_017", "Daredevil, Man Without Fear", "creature", "2FS", 3, "FS", ["creature"], ["Humano", "Héroe"],
            "Vigilance, haste\nRadar Sense — You may look at the top card of your library any time.\nWhenever you attack, you may exile the top card of your library. If that card is a Hero card, Daredevil gets +2/+1 until end of turn. You may play that card this turn.",
            "C6", "MSH", 213, "https://scryfall.com/card/msh/213/daredevil-man-without-fear", legendary=True, p=3, t=4, kw=["vigilance", "haste"],
            mech={"daredevil34": True}),
    mk_card("c6_018", "Destroy Evil", "instant", "1S", 1, "S", ["instant"], [],
            "Choose one —\n• Destroy target creature with toughness 4 or greater.\n• Destroy target enchantment.",
            "C6", "MSC", 128, "https://scryfall.com/card/msc/128/destroy-evil",
            fx=[{"k": "mech", "a": "h34DestroyEvil"}]),
    mk_card("c6_019", "Director Nick Fury", "creature", "MFS", 3, "SMF", ["creature"], ["Humano", "Espía", "Héroe"],
            "Hero spells you cast cost {1} less to cast.\nWhenever you attack, look at the top four cards of your library. You may reveal a Hero card from among them and put that card into your hand. Put the rest on the bottom of your library in a random order.",
            "C6", "MSC", 81, "https://scryfall.com/card/msc/81/director-nick-fury", mythic=True, legendary=True, p=2, t=4,
            mech={"reduce": [{"f": {"sub": "Héroe"}, "n": 1}], "directorFury34": True}),
    mk_card("c6_020", "Door of Destinies", "artifact", "4", 3, "", ["artifact"], [],
            "As this artifact enters, choose a creature type.\nWhenever you cast a spell of the chosen type, put a charge counter on this artifact.\nCreatures you control of the chosen type get +1/+1 for each charge counter on this artifact.",
            "C6", "MSC", 198, "https://scryfall.com/card/msc/198/door-of-destinies",
            mech={"doorDestinies34": True, "on": [{"when": "enter", "ops": [{"k": "mech", "a": "cpChooseType"}]}]}),
    mk_card("c6_021", "Hawkeye, Master Marksman", "creature", "1F", 2, "F", ["creature"], ["Humano", "Arquero", "Héroe"],
            "Reach, first strike\nTrick Arrows — Whenever Hawkeye becomes tapped, you may pay {1} up to three times. When you do, choose up to that many — Net (can't block), Explosive (2 damage to opponent), Boomerang (discard then draw).",
            "C6", "MSH", 130, "https://scryfall.com/card/msh/130/hawkeye-master-marksman", legendary=True, p=2, t=2, kw=["reach", "first"],
            mech={"hawkeyeArrows34": True}),
    mk_card("c6_022", "Hawkeye, Trick Shot", "creature", "3F", 2, "F", ["creature"], ["Humano", "Arquero", "Héroe"],
            "Reach, first strike\nWhenever Hawkeye or another Hero you control enters, it deals damage equal to the number of Heroes you control to any target.",
            "C6", "MSC", 506, "https://scryfall.com/card/msc/506/hawkeye-trick-shot", legendary=True, p=3, t=4, kw=["reach", "first"],
            mech={"hawkeyeTrickShot34": True}),
    mk_card("c6_023", "Hero in Training", "creature", "2S", 1, "S", ["creature"], ["Humano", "Héroe"],
            "When this creature enters, draw a card. If you control another Hero, you gain 2 life.",
            "C6", "MSH", 16, "https://scryfall.com/card/msh/16/hero-in-training", p=2, t=2,
            mech={"on": [{"when": "enter", "ops": [{"k": "draw", "n": 1}, {"k": "mech", "a": "h34GainIfOtherHero", "n": 2}]}]}),
    mk_card("c6_024", "Heroic Teamwork", "instant", "2S", 1, "S", ["instant"], [],
            "Teamwork 3\nOne or two target creatures each get +2/+1 until end of turn. If this spell was cast using teamwork, draw a card.",
            "C6", "MSC", 597, "https://scryfall.com/card/msc/597/heroic-teamwork",
            tg="c", mech={"teamwork34": 3}, fx=[{"k": "mech", "a": "h34HeroicTeamwork"}]),
    mk_card("c6_025", "HULK SMASH!", "instant", "1F", 1, "F", ["instant"], [],
            "Teamwork 4\nChoose one. If this spell was cast using teamwork, choose both instead.\n• Destroy target noncreature artifact.\n• Target creature you control deals damage equal to its power to target creature an opponent controls.",
            "C6", "MSH", 135, "https://scryfall.com/card/msh/135/hulk-smash!",
            mech={"teamwork34": 4}, fx=[{"k": "mech", "a": "h34HulkSmash"}]),
    mk_card("c6_026", "Iron Man, Armored Avenger", "creature", "3M", 3, "M", ["artifact", "creature"], ["Humano", "Héroe"],
            "Flying\nWhenever you draw a card, put a +1/+1 counter on target creature.\nWhenever Iron Man attacks, other attacking modified creatures gain flying until end of turn.",
            "C6", "MSC", 33, "https://scryfall.com/card/msc/33/iron-man-armored-avenger", legendary=True, p=2, t=2, kw=["flying"],
            mech={"ironManDrawCounter34": True, "ironManModifiedFly34": True}),
    mk_card("c6_027", "K'un-Lun Warrior", "creature", "1F", 1, "F", ["creature"], ["Humano", "Guerrero", "Héroe"],
            "When this creature enters, you may sacrifice an artifact or discard a card. If you do, draw a card.",
            "C6", "MSH", 140, "https://scryfall.com/card/msh/140/kun-lun-warrior", p=2, t=2,
            mech={"on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34KunLun"}]}]}),
    mk_card("c6_028", "Kid Loki", "creature", "M", 2, "M", ["creature"], ["Dios", "Héroe", "Villano"],
            "Each creature you control that you've put one or more +1/+1 counters on this turn has hexproof.\nWhenever you draw your second card each turn, put a +1/+1 counter on Kid Loki.",
            "C6", "MSH", 63, "https://scryfall.com/card/msh/63/kid-loki", legendary=True, p=1, t=1,
            mech={"kidLokiHex34": True, "on": [{"when": "secondDraw", "ops": [{"k": "ctr", "n": 1, "w": "self"}]}]}),
    mk_card("c6_029", "Marvel Boy, Noh-Varr", "creature", "1S", 2, "FS", ["creature"], ["Kree", "Soldado", "Héroe"],
            "Whenever another creature you control enters and whenever you activate a power-up ability, put a +1/+1 counter on Marvel Boy.",
            "C6", "MSC", 743, "https://scryfall.com/card/msc/743/marvel-boy-noh-varr", legendary=True, p=1, t=1,
            hybridCost=[["F", "S"]], manaDisplay="1{R/W}",
            mech={"marvelBoy34": True}),
    mk_card("c6_030", "Methods of the Mighty", "instant", "3S", 2, "S", ["instant"], [],
            "Choose one or more —\n• Destroy target artifact.\n• Destroy target tapped creature.\n• Put a +1/+1 counter on each creature you control.",
            "C6", "MSC", 21, "https://scryfall.com/card/msc/21/methods-of-the-mighty",
            fx=[{"k": "mech", "a": "h34MethodsMighty"}]),
    mk_card("c6_031", "Murdock's Crusade", "sorcery", "1S", 1, "S", ["sorcery"], [],
            "Teamwork 4\nChoose one. If this spell was cast using teamwork, choose both instead.\n• Exile target creature with toughness 4 or greater.\n• Exile target enchantment with mana value 4 or greater.",
            "C6", "MSH", 24, "https://scryfall.com/card/msh/24/murdocks-crusade",
            mech={"teamwork34": 4}, fx=[{"k": "mech", "a": "h34MurdockCrusade"}]),
    mk_card("c6_032", "Night Nurse, Healer of Heroes", "creature", "1S", 2, "S", ["creature"], ["Humano", "Doctor", "Héroe"],
            "Flash\nLifelink\nWhen Night Nurse enters, choose target permanent card in your graveyard that was put there from anywhere this turn. Return it to your hand.",
            "C6", "MSH", 26, "https://scryfall.com/card/msh/26/night-nurse-healer-of-heroes", legendary=True, p=2, t=1, kw=["flash", "lifelink"],
            mech={"on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34NightNurse"}]}]}),
    mk_card("c6_033", "Nighthawk, Dark Defender", "creature", "1S", 1, "S", ["creature"], ["Humano", "Héroe"],
            "Flying\nWhenever Nighthawk or another Hero you control enters, target creature gets +1/+1 until end of turn.",
            "C6", "MSC", 604, "https://scryfall.com/card/msc/604/nighthawk-dark-defender", legendary=True, p=2, t=1, kw=["flying"],
            mech={"nighthawk34": True}),
    mk_card("c6_034", "Origin of the Avengers", "enchantment", "1S", 2, "S", ["enchantment"], ["Saga"],
            "I — Scry 2.\nII — You may put a Hero creature card with mana value 3 or less from your hand onto the battlefield. If you don't, draw a card.\nIII — Put a +1/+1 counter on each creature you control.",
            "C6", "MSH", 28, "https://scryfall.com/card/msh/28/origin-of-the-avengers",
            mech={"saga34": "originAvengers"}),
    mk_card("c6_035", "Patriot, Shield Wielder", "creature", "1S", 1, "S", ["creature"], ["Humano", "Héroe"],
            "{2}, {T}: Another target creature you control gets +2/+0 and gains hexproof until end of turn.",
            "C6", "MSH", 30, "https://scryfall.com/card/msh/30/patriot-shield-wielder", legendary=True, p=2, t=2,
            mech={"abilities": [{"label": "2, girar: +2/+0 y antimaleficio a otra criatura", "cost": "2", "tap": True, "target": "own", "notSelf": True,
                                 "ops": [{"k": "pump", "w": "t", "p": 2, "t": 0, "kw": ["hexproof"]}]}]}),
    mk_card("c6_036", "Peggy Carter, Secret Agent", "creature", "1S", 1, "S", ["creature"], ["Humano", "Espía", "Héroe"],
            "Whenever a creature you control attacks alone, it gains indestructible until end of turn.",
            "C6", "MSC", 523, "https://scryfall.com/card/msc/523/peggy-carter-secret-agent", legendary=True, p=2, t=1,
            mech={"attackAlone34": {"kw": ["indestructible"]}}),
    mk_card("c6_037", "Quantum Reduction", "enchantment", "1M", 1, "M", ["enchantment"], ["Aura"],
            "Teamwork 2\nYou may cast this spell as though it had flash if it's cast using teamwork.\nEnchant creature\nEnchanted creature gets -5/-0 and loses all abilities.",
            "C6", "MSC", 635, "https://scryfall.com/card/msc/635/quantum-reduction",
            tg="c", mech={"teamwork34": 2, "teamworkFlash34": True, "aura": {"p": -5, "t": 0, "blank": True}}),
    mk_card("c6_038", "Quicksilver, Brash Blur", "creature", "F", 2, "F", ["creature"], ["Mutante", "Héroe"],
            "If Quicksilver, Brash Blur is in your opening hand, you may begin the game with him on the battlefield.\nHaste\nPower-up — {4}{R}: Put a +1/+1 counter and a double strike counter on Quicksilver.",
            "C6", "MSH", 148, "https://scryfall.com/card/msh/148/quicksilver-brash-blur", legendary=True, p=1, t=1, kw=["haste"],
            mech={"openingHand34": True, "powerup34": {"cost": "4F", "label": "Power-up · 4R (+1/+1 y dañar dos veces)", "n": 1, "kwCounter": "double"}}),
    mk_card("c6_039", "Repulsor Blast", "sorcery", "3F", 1, "F", ["sorcery"], [],
            "Teamwork 2\nRepulsor Blast deals 5 damage to target creature. If this spell was cast using teamwork, it also deals 2 damage to that creature's controller.",
            "C6", "MSH", 150, "https://scryfall.com/card/msh/150/repulsor-blast",
            tg="c", mech={"teamwork34": 2}, fx=[{"k": "mech", "a": "h34RepulsorBlast"}]),
    mk_card("c6_040", "Shang-Chi and the Ten Rings", "creature", "1SM", 3, "SM", ["creature"], ["Humano", "Guerrero", "Héroe"],
            "First strike\nWhenever you draw a card, put a +1/+1 counter on Shang-Chi.\nWhen the tenth +1/+1 counter is put on Shang-Chi, you draw five cards and gain 5 life.",
            "C6", "MSC", 94, "https://scryfall.com/card/msc/94/shang-chi-and-the-ten-rings", legendary=True, p=2, t=2, kw=["first"],
            mech={"shangChiRings34": True}),
    mk_card("c6_041", "Stature, Size Shifter", "creature", "M", 2, "M", ["creature"], ["Humano", "Héroe"],
            "Stature can't be blocked if her power is 1 or less.\nPower-up — {X}{U}{U}: Put X +1/+1 counters on Stature.",
            "C6", "MSH", 76, "https://scryfall.com/card/msh/76/stature-size-shifter", legendary=True, p=1, t=1,
            mech={"statureUnblock34": True, "powerup34": {"cost": "MM", "x": True, "label": "Power-up · XUU (X contadores +1/+1)"}}),
    mk_card("c6_042", "Swords to Plowshares", "instant", "S", 2, "S", ["instant"], [],
            "Exile target creature. Its controller gains life equal to its power.",
            "C6", "MSC", 143, "https://scryfall.com/card/msc/143/swords-to-plowshares",
            tg="c", fx=[{"k": "mech", "a": "h34Swords"}]),
    # #43 is reused b2_blanco_10 (Take Up the Shield, MSH 39) -> C
    mk_card("c6_044", "Team Tactics", "instant", "1F", 1, "F", ["instant"], [],
            "Teamwork 1\nTarget creature gains double strike until end of turn. If this spell was cast using teamwork, that creature also gains trample until end of turn.",
            "C6", "MSH", 155, "https://scryfall.com/card/msh/155/team-tactics",
            tg="c", mech={"teamwork34": 1}, fx=[{"k": "mech", "a": "h34TeamTactics"}]),
    mk_card("c6_045", "The Mighty Thor, Jane Foster", "creature", "1SM", 3, "SM", ["creature"], ["Humano", "Dios", "Héroe"],
            "Flying\nWhenever The Mighty Thor attacks, exile up to one target nontoken artifact or creature, then return that card to the battlefield tapped under its owner's control.\nWhenever an Equipment you control enters, draw a card.",
            "C6", "MSH", 222, "https://scryfall.com/card/msh/222/the-mighty-thor-jane-foster", legendary=True, p=3, t=3, kw=["flying"],
            mech={"janeThor34": True, "on": [{"when": "attacks", "ops": [{"k": "mech", "a": "h34JaneBlink"}]}]}),
    mk_card("c6_046", "The Super Hero Civil War", "enchantment", "3FS", 3, "FS", ["enchantment"], ["Saga"],
            "I — Gain control of up to two target creatures with total mana value 6 or less for as long as this Saga remains on the battlefield.\nII — Creatures you control get +1/+1 and gain vigilance until end of turn.\nIII — Target creature you control fights up to one other target creature.",
            "C6", "MSH", 231, "https://scryfall.com/card/msh/231/the-super-hero-civil-war",
            mech={"saga34": "civilWar"}),
    mk_card("c6_047", "The Wondrous Wasp", "creature", "1M", 2, "M", ["creature"], ["Humano", "Héroe"],
            "Flash\nFlying\nWasp's Sting — When The Wondrous Wasp enters, tap up to one target creature. It loses all abilities for as long as The Wondrous Wasp remains on the battlefield.",
            "C6", "MSH", 84, "https://scryfall.com/card/msh/84/the-wondrous-wasp", legendary=True, p=2, t=1, kw=["flash", "flying"],
            mech={"waspSting34": True, "on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34WaspEnter"}]}]}),
    mk_card("c6_048", "War Machine, Avenging Arsenal", "creature", "4F", 3, "F", ["artifact", "creature"], ["Humano", "Héroe"],
            "Flying\nWhenever War Machine attacks, attacking modified creatures you control gain double strike until end of turn.",
            "C6", "MSC", 63, "https://scryfall.com/card/msc/63/war-machine-avenging-arsenal", legendary=True, p=3, t=5, kw=["flying"],
            mech={"on": [{"when": "attacks", "ops": [{"k": "mech", "a": "h34WarMachine"}]}]}),
    mk_card("c6_049", "We Say Thee Nay!", "instant", "1M", 1, "M", ["instant"], ["Arcano"],
            "Teamwork 2\nCounter target spell unless its controller pays {2}. Counter that spell unless its controller pays {4} instead if this spell was cast using teamwork.",
            "C6", "MSH", 82, "https://scryfall.com/card/msh/82/we-say-thee-nay!",
            col={"counter": "any"}, mech={"teamwork34": 2, "counterTax34": [2, 4]}, fx=[{"k": "mech", "a": "h34WeSayNay"}]),
    mk_card("c6_050", "Wraith, Vicious Vigilante", "creature", "1SM", 2, "SM", ["creature"], ["Humano", "Detective", "Héroe"],
            "Double strike\nFear Gas — Wraith can't be blocked.",
            "C6", "SPM", 160, "https://scryfall.com/card/spm/160/wraith-vicious-vigilante", legendary=True, p=1, t=1, kw=["double", "unblockable"]),
]

# Verify C6 exact 16 C / 20 U / 10 R / 4 M
C6_POOL_IDS = [c["id"] for c in C6_CARDS] + ["b2_blanco_10"]
C6_RARITIES = {c["id"]: ("M" if c["mythic"] else {1: "C", 2: "U", 3: "R"}[c["r"]]) for c in C6_CARDS}
C6_RARITIES["b2_blanco_10"] = "C"

# ========================
# C7: NICK FURY (50)
# Reused: col_msh_7 (Borough Backup, C), col_msh_136 (Human Torch, U), col_msh_142 (Lightning Strike, C),
#         c24_049 (Sol Ring, R), c24_045 (Talisman of Creativity, C)
# Exact rarities in C7: 16 C, 20 U, 10 R, 4 M
# ========================
C7_CARDS = [
    mk_card("c7_001", "Advancing the Spirit", "enchantment", "2V", 2, "V", ["enchantment"], [],
            "When this enchantment enters, draw a card.\nYou may pay {0} rather than pay the power-up cost of the first power-up ability you activate during each of your turns.",
            "C7", "MSC", 712, "https://scryfall.com/card/msc/712/advancing-the-spirit", pack_dir="c7",
            etb=[{"k": "draw", "n": 1}], mech={"freePowerup34": True}),
    mk_card("c7_002", "Agent of Atlas", "creature", "1S", 1, "S", ["creature"], ["Humano", "Espía", "Héroe"],
            "Prowess (Whenever you cast a noncreature spell, this creature gets +1/+1 until end of turn.)",
            "C7", "MSH", 3, "https://scryfall.com/card/msh/3/agent-of-atlas", pack_dir="c7", p=2, t=2,
            mech={"on": [{"when": "castNoncreature", "ops": [{"k": "pump", "w": "self", "p": 1, "t": 1}]}]}),
    mk_card("c7_003", "Agents of S.H.I.E.L.D.", "creature", "2S", 1, "S", ["creature"], ["Humano", "Espía", "Héroe"],
            "Whenever a creature you control attacks alone, that creature gets +1/+1 until end of turn.",
            "C7", "MSH", 5, "https://scryfall.com/card/msh/5/agents-of-shield", pack_dir="c7", p=2, t=4,
            mech={"attackAlone34": {"p": 1, "t": 1}}),
    mk_card("c7_004", "Austere Command", "sorcery", "4SS", 2, "S", ["sorcery"], [],
            "Choose two — Destroy all artifacts; Destroy all enchantments; Destroy all creatures with mana value 3 or less; Destroy all creatures with mana value 4 or greater.",
            "C7", "MSC", 121, "https://scryfall.com/card/msc/121/austere-command", pack_dir="c7",
            fx=[{"k": "mech", "a": "h34AustereCommand"}]),
    mk_card("c7_005", "Avengers Monitoring Station", "artifact", "3", 2, "", ["artifact"], [],
            "As this artifact enters, choose a creature type.\nCreature spells you cast of the chosen type cost {1} less to cast.\nAt the beginning of your upkeep, look at the top card of your library. If it's a creature card of the chosen type, you may reveal it and put it into your hand.",
            "C7", "MSC", 287, "https://scryfall.com/card/msc/287/heralds-horn", pack_dir="c7",
            mech={"heraldsHorn34": True, "on": [{"when": "enter", "ops": [{"k": "mech", "a": "cpChooseType"}]},
                                                 {"when": "yourUpkeep", "ops": [{"k": "mech", "a": "h34HeraldsUpkeep"}]}]}),
    mk_card("c7_006", "Avengers Quinjet", "artifact", "5", 3, "", ["artifact"], ["Vehículo"],
            "Flying\nWhenever this Vehicle enters or attacks, choose one — Put a Hero creature card from your hand onto the battlefield; or return target Hero creature card from your graveyard to your hand.\nCrew 3",
            "C7", "MSC", 102, "https://scryfall.com/card/msc/102/avengers-quinjet", pack_dir="c7", p=4, t=4, kw=["flying"],
            mech={"crew24": 3, "on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34Quinjet"}]},
                                      {"when": "attacks", "ops": [{"k": "mech", "a": "h34Quinjet"}]}]}),
    mk_card("c7_007", "Black Panther, Most Dangerous", "creature", "2S", 3, "S", ["creature"], ["Humano", "Guerrero", "Héroe"],
            "Whenever Black Panther is dealt damage, he deals that much damage to any other target.\nPower-up — {5}{W}{W}: Put two +1/+1 counters on Black Panther. Other creatures you control get +2/+2 until end of turn.",
            "C7", "MSC", 584, "https://scryfall.com/card/msc/584/black-panther-most-dangerous", pack_dir="c7", legendary=True, p=3, t=3,
            mech={"pantherReflect34": True, "powerup34": {"cost": "5SS", "label": "Power-up · 5WW (+2/+2 y equipo +2/+2)", "n": 2, "teamPump": [2, 2]}}),
    # #8 reused col_msh_7 (Borough Backup, C)
    mk_card("c7_009", "Brave Brawler", "creature", "1S", 1, "S", ["creature"], ["Humano", "Guerrero", "Héroe"],
            "Lifelink\nPower-up — {4}{W}: Put two +1/+1 counters on this creature.",
            "C7", "MSH", 8, "https://scryfall.com/card/msh/8/brave-brawler", pack_dir="c7", p=2, t=1, kw=["lifelink"],
            mech={"powerup34": {"cost": "4S", "label": "Power-up · 4W (+2/+2)", "n": 2}}),
    mk_card("c7_010", "Captain Mar-Vell, Space-Born", "creature", "4S", 2, "S", ["creature"], ["Kree", "Soldado", "Héroe"],
            "Flying, vigilance\nCosmic Awareness — As long as an opponent has cast a spell this turn, you may cast spells as though they had flash.",
            "C7", "MSH", 12, "https://scryfall.com/card/msh/12/captain-mar-vell-space-born", pack_dir="c7", legendary=True, p=4, t=4, kw=["flying", "vigilance"],
            mech={"marVellFlash34": True}),
    mk_card("c7_011", "Captain Marvel, Earth's Protector", "creature", "3SS", 3, "S", ["creature"], ["Humano", "Kree", "Héroe"],
            "Flash\nFlying, lifelink\nPower-up — {5}{W}{W}: Put a +1/+1 counter and an indestructible counter on Captain Marvel.",
            "C7", "MSH", 11, "https://scryfall.com/card/msh/11/captain-marvel-earths-protector", pack_dir="c7", mythic=True, legendary=True, p=5, t=4, kw=["flash", "flying", "lifelink"],
            mech={"powerup34": {"cost": "5SS", "label": "Power-up · 5WW (+1/+1 e indestructible)", "n": 1, "kwCounter": "indestructible"}}),
    mk_card("c7_012", "Chromatic Lantern", "artifact", "3", 2, "", ["artifact"], [],
            "Lands you control have \"{T}: Add one mana of any color.\"\n{T}: Add one mana of any color.",
            "C7", "MSC", 195, "https://scryfall.com/card/msc/195/chromatic-lantern", pack_dir="c7",
            mech={"chromatic34": True, "deviceMana": {"colors": "SMNFV"}}),
    mk_card("c7_013", "Contract Hero", "creature", "2F", 1, "F", ["creature"], ["Humano", "Mercenario", "Héroe"],
            "When this creature enters, create a Treasure token.\nWhenever this creature attacks, you may sacrifice an artifact or discard a card. If you do, this creature gets +2/+0 until end of turn.",
            "C7", "MSC", 683, "https://scryfall.com/card/msc/683/contract-hero", pack_dir="c7", p=2, t=3,
            mech={"on": [{"when": "enter", "ops": [{"k": "mech", "a": "treasure", "n": 1}]},
                         {"when": "attacks", "ops": [{"k": "mech", "a": "h34ContractAttack"}]}]}),
    mk_card("c7_014", "Cosmic Cube", "artifact", "5", 3, "", ["artifact"], [],
            "Ward {2}\nWhenever you attack, look at the top six cards of your library. You may cast a spell from among them with mana value less than or equal to the greatest power among attacking creatures you control without paying its mana cost. Put the rest on the bottom of your library in a random order.",
            "C7", "MSH", 245, "https://scryfall.com/card/msh/245/cosmic-cube", pack_dir="c7", mythic=True,
            col={"ward": 2}, mech={"cosmicCube34": True}),
    mk_card("c7_015", "Echo, Perceptive Prodigy", "creature", "2M", 2, "M", ["creature"], ["Humano", "Héroe"],
            "Vigilance\n{1}, {T}: Copy target activated or triggered ability you control from a creature source. (Draws a card or duplicates last creature trigger/boost.)",
            "C7", "MSH", 51, "https://scryfall.com/card/msh/51/echo-perceptive-prodigy", pack_dir="c7", legendary=True, p=1, t=4, kw=["vigilance"],
            mech={"abilities": [{"label": "1, girar: replicar habilidad de criatura", "cost": "1", "tap": True, "ops": [{"k": "mech", "a": "h34EchoCopy"}]}]}),
    mk_card("c7_016", "Extremis Elite", "creature", "1F", 1, "F", ["creature"], ["Humano", "Mercenario", "Villano"],
            "Power-up — {4}{R}: Put two +1/+1 counters on this creature. It deals 1 damage to any target.",
            "C7", "MSC", 763, "https://scryfall.com/card/msc/763/extremis-elite", pack_dir="c7", p=2, t=2,
            mech={"powerup34": {"cost": "4F", "label": "Power-up · 4R (+2/+2 y 1 daño)", "n": 2, "ping": 1}}),
    mk_card("c7_017", "Giant-Man, Gargantuan Genius", "creature", "3VV", 2, "V", ["creature"], ["Humano", "Científico", "Héroe"],
            "Reach\nAt the beginning of your first main phase, add {G} for each creature you control with power 4 or greater.",
            "C7", "MSC", 722, "https://scryfall.com/card/msc/722/giant-man-gargantuan-genius", pack_dir="c7", legendary=True, p=6, t=6, kw=["reach"],
            mech={"giantManMana34": True}),
    mk_card("c7_018", "Goliath, Mass Manipulator", "creature", "1V", 2, "V", ["creature"], ["Humano", "Científico", "Héroe"],
            "Reach\nPower-up — {4}{G}: Put two +1/+1 counters on Goliath. Then draw a card for each creature you control with power 4 or greater.",
            "C7", "MSC", 766, "https://scryfall.com/card/msc/766/goliath-mass-manipulator", pack_dir="c7", legendary=True, p=2, t=2, kw=["reach"],
            mech={"powerup34": {"cost": "4V", "label": "Power-up · 4G (+2/+2 y robar por fuerza 4+)", "n": 2, "drawFerocious": True}}),
    mk_card("c7_019", "Helicarrier Strike", "instant", "S", 1, "S", ["instant"], [],
            "Teamwork 2\nHelicarrier Strike deals 2 damage to target attacking or blocking creature. If this spell was cast using teamwork, it deals 4 damage to that creature instead.",
            "C7", "MSH", 15, "https://scryfall.com/card/msh/15/helicarrier-strike", pack_dir="c7",
            tg="c", mech={"teamwork34": 2}, fx=[{"k": "mech", "a": "h34HelicarrierStrike"}]),
    mk_card("c7_020", "Hercules, Olympian Hero", "creature", "3SS", 3, "S", ["creature"], ["Semidiós", "Guerrero", "Héroe"],
            "Whenever Hercules attacks, put a +1/+1 counter on him. He gains indestructible until end of turn.\nWhenever Hercules is dealt damage for the first time each turn, put that many +1/+1 counters on him.",
            "C7", "MSC", 16, "https://scryfall.com/card/msc/16/hercules-olympian-hero", pack_dir="c7", legendary=True, p=3, t=3,
            mech={"herculesDamage34": True, "on": [{"when": "attacks", "ops": [{"k": "ctr", "n": 1, "w": "self"}, {"k": "pump", "w": "self", "p": 0, "t": 0, "kw": ["indestructible"]}]}]}),
    mk_card("c7_021", "Hercules, Prince of Power", "creature", "2V", 2, "V", ["creature"], ["Semidiós", "Guerrero", "Héroe"],
            "Power-up — {4}{G}: Put a +1/+1 counter on Hercules. He gains vigilance, indestructible, and haste until end of turn.",
            "C7", "MSH", 171, "https://scryfall.com/card/msh/171/hercules-prince-of-power", pack_dir="c7", legendary=True, p=3, t=3,
            mech={"powerup34": {"cost": "4V", "label": "Power-up · 4G (+1/+1, vigilancia, indestructible, prisa)", "n": 1, "tempKw": ["vigilance", "indestructible", "haste"]}}),
    # #22 reused col_msh_136 (Human Torch, U)
    mk_card("c7_023", "Hyperion, Supreme Hero", "creature", "4SSS", 3, "S", ["creature"], ["Eterno", "Héroe"],
            "Flash\nFlying\nIf a source would deal damage to you or a Hero you control, prevent all but 1 of that damage.",
            "C7", "MSC", 599, "https://scryfall.com/card/msc/599/hyperion-supreme-hero", pack_dir="c7", mythic=True, legendary=True, p=7, t=7, kw=["flash", "flying"],
            mech={"hyperionShield34": True}),
    mk_card("c7_024", "Invisible Woman, Sue Storm", "creature", "4S", 2, "S", ["creature"], ["Humano", "Héroe"],
            "Lifelink\nWhenever you put one or more +1/+1 counters on one or more other Heroes you control, you may create a 0/4 colorless Wall creature token with defender.",
            "C7", "MSH", 17, "https://scryfall.com/card/msh/17/invisible-woman-sue-storm", pack_dir="c7", legendary=True, p=2, t=5, kw=["lifelink"],
            mech={"sueStorm34": True}),
    mk_card("c7_025", "Iron Fist, Hero for Hire", "creature", "1F", 2, "F", ["creature"], ["Humano", "Mercenario", "Héroe"],
            "Trample\nProwess\nPower-up — {7}{R}: Iron Fist deals 5 damage divided as you choose among up to five targets. Put five +1/+1 counters on Iron Fist.",
            "C7", "MSC", 692, "https://scryfall.com/card/msc/692/iron-fist-hero-for-hire", pack_dir="c7", legendary=True, p=2, t=2, kw=["trample"],
            mech={"on": [{"when": "castNoncreature", "ops": [{"k": "pump", "w": "self", "p": 1, "t": 1}]}],
                  "powerup34": {"cost": "7F", "label": "Power-up · 7R (5 daño y +5/+5)", "n": 5, "ironFistDmg": 5}}),
    mk_card("c7_026", "Jennifer Walters / The Sensational She-Hulk", "creature", "1S", 3, "VS", ["creature"], ["Humano", "Consejero", "Héroe"],
            "Your opponents can't cast spells during your turn.\n{3}{G}{W}{W}: Transform Jennifer Walters. Activate only as a sorcery.",
            "C7", "MSH", 18, "https://scryfall.com/card/msh/18/jennifer-walters-the-sensational-she-hulk", pack_dir="c7", legendary=True, p=2, t=3,
            mech={"silenceOppTurn34": True, "abilities": [{"label": "3GWW: transformar en She-Hulk", "cost": "3VSS", "sorcery": True, "ops": [{"k": "mech", "a": "transform"}]}]}),
    mk_card("c7_026__b", "The Sensational She-Hulk", "creature", "3VSS", 0, "VS", ["creature"], ["Gamma", "Héroe"],
            "Reach, trample\nYour opponents can't cast spells during your turn.\nWhenever a creature you control is dealt damage, you may have The Sensational She-Hulk deal that much damage to any target. Do this only once each turn.",
            "C7", "MSH", 18, "https://scryfall.com/card/msh/18/jennifer-walters-the-sensational-she-hulk", pack_dir="c7", legendary=True, p=6, t=6, kw=["reach", "trample"],
            backOf="c7_026", mech={"silenceOppTurn34": True, "sheHulkReflect34": True}),
    mk_card("c7_027", "King T'Challa / Black Panther, Hope Enduring", "creature", "1SM", 3, "SM", ["creature"], ["Humano", "Noble", "Héroe"],
            "Flash\nWhenever a player draws their second card each turn, you draw a card.\n{4}{W}{U}: Transform King T'Challa. Activate only as a sorcery.",
            "C7", "MSH", 219, "https://scryfall.com/card/msh/219/king-tchalla-black-panther-hope-enduring", pack_dir="c7", legendary=True, p=3, t=2, kw=["flash"],
            mech={"tchallaDraw34": True, "abilities": [{"label": "4WU: transformar en Black Panther", "cost": "4SM", "sorcery": True, "ops": [{"k": "mech", "a": "transform"}]}]}),
    mk_card("c7_027__b", "Black Panther, Hope Enduring", "creature", "4SM", 0, "SM", ["creature"], ["Humano", "Guerrero", "Héroe"],
            "Flash\nDouble strike\nPrevent all damage that would be dealt to Black Panther.\nWhenever Black Panther deals combat damage to a player, draw a card.",
            "C7", "MSH", 219, "https://scryfall.com/card/msh/219/king-tchalla-black-panther-hope-enduring", pack_dir="c7", legendary=True, p=3, t=3, kw=["flash", "double"],
            backOf="c7_027", mech={"preventAllSelfDmg34": True, "on": [{"when": "hit", "ops": [{"k": "draw", "n": 1}]}]}),
    # #28 reused col_msh_142 (Lightning Strike, C)
    mk_card("c7_029", "Luke Cage, Power Man", "creature", "3S", 2, "S", ["creature"], ["Humano", "Héroe"],
            "Unbreakable Skin — Whenever Luke Cage attacks alone, he gets +2/+0 and gains indestructible until end of turn.",
            "C7", "MSH", 20, "https://scryfall.com/card/msh/20/luke-cage-power-man", pack_dir="c7", legendary=True, p=2, t=5,
            mech={"selfAttackAlone34": {"p": 2, "t": 0, "kw": ["indestructible"]}}),
    mk_card("c7_030", "Mister Fantastic, Reed Richards", "creature", "3M", 2, "M", ["creature"], ["Humano", "Científico", "Héroe"],
            "Reach\nWhenever one or more tokens you control enter, you may draw a card.",
            "C7", "MSH", 66, "https://scryfall.com/card/msh/66/mister-fantastic-reed-richards", pack_dir="c7", legendary=True, p=2, t=4, kw=["reach"],
            mech={"reedTokenDraw34": True}),
    mk_card("c7_031", "Molly Hayes, Runaway", "creature", "2F", 1, "F", ["creature"], ["Mutante", "Héroe"],
            "Power-up — {5}{R}: Put two +1/+1 counters on Molly Hayes. Exile the top card of your library. Until the end of your next turn, you may play that card.",
            "C7", "MSC", 698, "https://scryfall.com/card/msc/698/molly-hayes-runaway", pack_dir="c7", legendary=True, p=3, t=3,
            mech={"powerup34": {"cost": "5F", "label": "Power-up · 5R (+2/+2 e impulso)", "n": 2, "impulse": 1}}),
    mk_card("c7_032", "Multiversal Incursion", "sorcery", "5MM", 3, "M", ["sorcery"], [],
            "For each nontoken creature you control, create a token that's a copy of that creature, except it isn't legendary.",
            "C7", "MSH", 68, "https://scryfall.com/card/msh/68/multiversal-incursion", pack_dir="c7",
            fx=[{"k": "mech", "a": "h34Multiversal"}]),
    mk_card("c7_033", "Nick Fury, Agent of S.H.I.E.L.D.", "creature", "S", 3, "SMNFV", ["creature"], ["Humano", "Espía", "Héroe"],
            "Power-up — {W}{U}{B}{R}{G}: Put two +1/+1 counters on Nick Fury, then look at the top seven cards of your library. You may put a Hero, Equipment, or Vehicle card from among them onto the battlefield. If it's a double-faced card, you may transform it.",
            "C7", "MSH", 25, "https://scryfall.com/card/msh/25/nick-fury-agent-of-shield", pack_dir="c7", mythic=True, legendary=True, p=2, t=1,
            mech={"powerup34": {"cost": "SMNFV", "label": "Power-up · WUBRG (+2/+2 y desplegar Héroe/Equipo/Vehículo)", "n": 2, "nickFuryDeploy": True}}),
    mk_card("c7_034", "Pet Avengers", "creature", "3V", 1, "V", ["creature"], ["Dragón", "Gato", "Perro", "Ave", "Rana", "Héroe"],
            "Reach\nPower-up — {6}{G}: Put a +1/+1 counter on this creature and create a 3/2 white Hero creature token with vigilance.",
            "C7", "MSH", 178, "https://scryfall.com/card/msh/178/pet-avengers", pack_dir="c7", p=4, t=4, kw=["reach"],
            mech={"powerup34": {"cost": "6V", "label": "Power-up · 6G (+1/+1 y ficha Héroe 3/2)", "n": 1, "token": "ct_hero"}}),
    mk_card("c7_035", "Quicksilver, Pietro Maximoff", "creature", "2F", 1, "F", ["creature"], ["Mutante", "Héroe"],
            "Haste",
            "C7", "MSC", 551, "https://scryfall.com/card/msc/551/quicksilver-pietro-maximoff", pack_dir="c7", legendary=True, p=3, t=2, kw=["haste"]),
    mk_card("c7_036", "Quicksilver, Speedster", "creature", "3MF", 2, "MF", ["creature"], ["Mutante", "Héroe"],
            "Flash\nDouble strike, haste\nAs long as Quicksilver is tapped, you may cast spells as though they had flash.",
            "C7", "MSC", 91, "https://scryfall.com/card/msc/91/quicksilver-speedster", pack_dir="c7", legendary=True, p=3, t=4, kw=["flash", "double", "haste"],
            mech={"speedsterFlash34": True}),
    mk_card("c7_037", "Quinjet Technician", "creature", "1F", 1, "F", ["creature"], ["Humano", "Artífice"],
            "{T}: Add {R}.\n{T}: Add {R}{R}. Spend this mana only to activate power-up abilities.",
            "C7", "MSC", 703, "https://scryfall.com/card/msc/703/quinjet-technician", pack_dir="c7", p=2, t=1,
            mech={"deviceMana": {"colors": "F"}, "quinjetPowerMana34": True}),
    mk_card("c7_038", "Raise Repulsor Shields", "sorcery", "4M", 2, "M", ["sorcery"], [],
            "Choose a creature type. Return all creatures that aren't of the chosen type to their owners' hands.",
            "C7", "MSC", 278, "https://scryfall.com/card/msc/278/raise-the-palisade", pack_dir="c7",
            fx=[{"k": "mech", "a": "h34RaisePalisade"}]),
    mk_card("c7_039", "S.H.I.E.L.D. Flying Car", "artifact", "2M", 2, "M", ["artifact"], ["Vehículo"],
            "Flash\nFlying\nWhen this Vehicle enters, exile up to one target creature you control. Return that card to the battlefield under its owner's control at the beginning of the next end step.\nCrew 1",
            "C7", "MSH", 74, "https://scryfall.com/card/msh/74/shield-flying-car", pack_dir="c7", p=3, t=3, kw=["flash", "flying"],
            mech={"crew24": 1, "on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34SlowBlink"}]}]}),
    mk_card("c7_040", "Scarlet Witch, Chaotic Avenger", "creature", "2MF", 3, "MF", ["creature"], ["Mutante", "Brujo", "Héroe"],
            "Flying\nWhenever Scarlet Witch deals combat damage to a player, look at the top two cards of your library, then exile them face down. Then you may cast a Hero or noncreature spell from among cards exiled with Scarlet Witch without paying its mana cost.",
            "C7", "MSC", 93, "https://scryfall.com/card/msc/93/scarlet-witch-chaotic-avenger", pack_dir="c7", legendary=True, p=3, t=3, kw=["flying"],
            mech={"on": [{"when": "hit", "ops": [{"k": "mech", "a": "h34ScarletWitch"}]}]}),
    mk_card("c7_041", "Shang-Chi, Martial Mentor", "creature", "3VV", 3, "V", ["creature"], ["Humano", "Guerrero", "Héroe"],
            "If one or more +1/+1 counters would be put on a creature you control, twice that many +1/+1 counters are put on that creature instead.\nPower-up — {5}{G}{G}: Put three +1/+1 counters on Shang-Chi.",
            "C7", "MSC", 732, "https://scryfall.com/card/msc/732/shang-chi-martial-mentor", pack_dir="c7", legendary=True, p=4, t=4,
            mech={"doubleCounters34": True, "powerup34": {"cost": "5VV", "label": "Power-up · 5GG (+3/+3)", "n": 3}}),
    mk_card("c7_042", "Shang-Chi, Master of Kung Fu", "creature", "1V", 3, "V", ["creature"], ["Humano", "Guerrero", "Héroe"],
            "You may activate abilities of creatures you control as though those creatures had haste.\n{T}: Add two mana of any one color. Spend this mana only to activate abilities of creature sources.",
            "C7", "MSH", 187, "https://scryfall.com/card/msh/187/shang-chi-master-of-kung-fu", pack_dir="c7", legendary=True, p=2, t=2,
            mech={"abilityHaste34": True, "shangChiMana34": True}),
    mk_card("c7_043", "Silver Sable, Mercenary Leader", "creature", "2S", 2, "S", ["creature"], ["Humano", "Mercenario", "Héroe"],
            "When Silver Sable enters, put a +1/+1 counter on another target creature.\nWhenever Silver Sable attacks, target modified creature you control gains lifelink until end of turn.",
            "C7", "SPM", 13, "https://scryfall.com/card/spm/13/silver-sable-mercenary-leader", pack_dir="c7", legendary=True, p=2, t=3,
            mech={"on": [{"when": "enter", "ops": [{"k": "mech", "a": "h34SilverSableEtb"}]},
                         {"when": "attacks", "ops": [{"k": "mech", "a": "h34SilverSableAtk"}]}]}),
    # #44 reused c24_049 (Sol Ring, R)
    mk_card("c7_045", "Talisman of Conviction", "artifact", "2", 1, "", ["artifact"], [],
            "{T}: Add {C}.\n{T}: Add {R} or {W}. This artifact deals 1 damage to you.",
            "C7", "MSC", 217, "https://scryfall.com/card/msc/217/talisman-of-conviction", pack_dir="c7",
            mech={"deviceMana": {"colors": "CFS", "pain": True}}),
    # #46 reused c24_045 (Talisman of Creativity, C)
    mk_card("c7_047", "Talisman of Progress", "artifact", "2", 1, "", ["artifact"], [],
            "{T}: Add {C}.\n{T}: Add {W} or {U}. This artifact deals 1 damage to you.",
            "C7", "MSC", 221, "https://scryfall.com/card/msc/221/talisman-of-progress", pack_dir="c7",
            mech={"deviceMana": {"colors": "CSM", "pain": True}}),
    mk_card("c7_048", "The Thing, Ben Grimm", "creature", "5V", 2, "V", ["creature"], ["Humano", "Héroe"],
            "Trample\nWhenever one or more Heroes you control deal damage to a player, put two +1/+1 counters on The Thing.",
            "C7", "MSH", 190, "https://scryfall.com/card/msh/190/the-thing-ben-grimm", pack_dir="c7", legendary=True, p=7, t=7, kw=["trample"],
            mech={"benGrimm34": True}),
    mk_card("c7_049", "West Coast Expansion", "sorcery", "MM", 2, "M", ["sorcery"], [],
            "Draw X cards. If X is 5 or more, you may cast a Hero spell from your hand without paying its mana cost.",
            "C7", "MSC", 40, "https://scryfall.com/card/msc/40/west-coast-expansion", pack_dir="c7", manaDisplay="XUU",
            mech={"x": {"counters": False}}, fx=[{"k": "mech", "a": "h34WestCoast"}]),
    mk_card("c7_050", "White Tiger, Ava Ayala", "creature", "1V", 1, "V", ["creature"], ["Humano", "Héroe"],
            "Power-up — {5}{G}: Put a +1/+1 counter on White Tiger and create The Tiger God, a legendary 4/4 green Cat God creature token.",
            "C7", "MSH", 196, "https://scryfall.com/card/msh/196/white-tiger-ava-ayala", pack_dir="c7", legendary=True, p=2, t=2,
            mech={"powerup34": {"cost": "5V", "label": "Power-up · 5G (+1/+1 y The Tiger God 4/4)", "n": 1, "token": "c7t_tiger_god"}}),
]

TOKENS = [
    mk_card("c6t_hero11", "Hero", "creature", "", 0, "", ["creature"], ["Héroe"],
            "", "C6", "TFIC", 2, "https://scryfall.com/card/tfic/2/hero", pack_dir="c6", p=1, t=1, token=True),
    mk_card("c7t_wall04", "Wall", "creature", "", 0, "", ["creature"], ["Muro"],
            "Defender", "C7", "TMSH", 1, "https://scryfall.com/card/tmsh/1/wall", pack_dir="c7", p=0, t=4, kw=["defender"], token=True),
    mk_card("c7t_tiger_god", "The Tiger God", "creature", "", 0, "V", ["creature"], ["Gato", "Dios"],
            "The Tiger God can't be blocked by more than one creature.", "C7", "TMSH", 14,
            "https://scryfall.com/card/tmsh/14/the-tiger-god", pack_dir="c7", legendary=True, p=4, t=4, token=True),
]

C7_MAIN = [c for c in C7_CARDS if not c.get("backOf")]
C7_POOL_IDS = [c["id"] for c in C7_MAIN] + ["col_msh_7", "col_msh_136", "col_msh_142", "c24_049", "c24_045"]
C7_RARITIES = {c["id"]: ("M" if c["mythic"] else {1: "C", 2: "U", 3: "R"}[c["r"]]) for c in C7_MAIN}
C7_RARITIES["col_msh_7"] = "C"
C7_RARITIES["col_msh_136"] = "U"
C7_RARITIES["col_msh_142"] = "C"
C7_RARITIES["c24_049"] = "R"
C7_RARITIES["c24_045"] = "C"

def count_rarities(rmap):
    out = {"C": 0, "U": 0, "R": 0, "M": 0}
    for v in rmap.values():
        out[v] += 1
    return out

c6_counts = count_rarities(C6_RARITIES)
c7_counts = count_rarities(C7_RARITIES)
print("C6 total:", len(C6_POOL_IDS), "counts:", c6_counts)
print("C7 total:", len(C7_POOL_IDS), "counts:", c7_counts)
assert len(C6_POOL_IDS) == 50 and c6_counts == {"C": 16, "U": 20, "R": 10, "M": 4}, f"C6 mismatch: {c6_counts}"
assert len(C7_POOL_IDS) == 50 and c7_counts == {"C": 16, "U": 20, "R": 10, "M": 4}, f"C7 mismatch: {c7_counts}"

# Render all local card faces
all_new = C6_CARDS + C7_CARDS + TOKENS
for c in all_new:
    render_card_face(c, ASSETS / c["faceImage"])
print(f"Rendered {len(all_new)} local card faces.")

# Build pack definitions
def make_pack(pid, code, name, el, g, img, char_card, pool_ids, rmap, card_lookup):
    common_ids = [cid for cid in pool_ids if rmap[cid] in ("C", "U")]
    rare_ids = [cid for cid in pool_ids if rmap[cid] in ("R", "M")]
    names = []
    for cid in pool_ids:
        if cid in card_lookup:
            names.append(card_lookup[cid]["name"])
        else:
            reused_names = {
                "b2_blanco_10": "Take Up the Shield",
                "col_msh_7": "Borough Backup",
                "col_msh_136": "Human Torch, Johnny Storm",
                "col_msh_142": "Lightning Strike",
                "c24_049": "Sol Ring",
                "c24_045": "Talisman of Creativity",
            }
            names.append(reused_names[cid])
    return {
        "id": pid, "name": f"{code} · {name}", "code": code,
        "personal": True, "type": "character", "exclusive": True,
        "el": el, "g": g, "size": 8, "price": 20,
        "names": names, "common": common_ids, "rare": rare_ids, "b1Printings": pool_ids,
        "rarities": rmap, "slots": [["common", 5], ["uncommon", 2], ["premium", 1]],
        "mythicWeight": 0.5, "characterCardId": char_card,
        "sub": "Sobre de personaje · 50 cartas", "img": img, "coverImage": img,
    }

lookup = {c["id"]: c for c in all_new}
pack_c6 = make_pack("c6", "C6", "Capitán América", "SMF", "🛡️", "art/packs/c6.png", "c6_011", C6_POOL_IDS, C6_RARITIES, lookup)
pack_c7 = make_pack("c7", "C7", "Nick Fury", "SMNFV", "🦅", "art/packs/c7.png", "c7_033", C7_POOL_IDS, C7_RARITIES, lookup)

# Clean helper keys before serializing JS
clean_cards = []
for c in all_new:
    cc = dict(c)
    cc.pop("manaDisplay", None)
    cc.pop("typeLine", None)
    clean_cards.append(cc)

payload = {
    "version": "0.2.34",
    "cards": clean_cards,
    "packs": [pack_c6, pack_c7],
    "tokens": {"hero11": "c6t_hero11", "hero32": "ct_hero", "wall04": "c7t_wall04", "tigerGod": "c7t_tiger_god"},
}

js_out = (
    "/* C6 (Capitán América) y C7 (Nick Fury): Héroes Marvel, Teamwork y Power-up. */\n"
    "(function(MR){'use strict';\n"
    f"const D={json.dumps(payload, ensure_ascii=False)};\n"
    "for(const c of D.cards)MR.add.card(c.id,c.name,c.type,c.cost,c);\n"
    "for(const p of D.packs)MR.add.pack(p.id,p);\n"
    "MR.HEROES034=D;if(MR.CP024_POOLS)for(const p of D.packs)MR.CP024_POOLS[p.code]={id:p.id,name:p.name,cardIds:p.b1Printings};\n"
    "})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);\n"
)
(ASSETS / "content/c6-c7-heroes.js").write_text(js_out, encoding="utf-8")
print("Wrote assets/content/c6-c7-heroes.js")

# Also write tools/descargar_arte_c6_c7.py so the user can download exact official Scryfall art with 1 command
manifest = [
    {"id": c["id"], "name": c["name"], "set": c["printing"]["set"], "number": c["printing"]["number"],
     "back": bool(c.get("backOf")), "faceImage": c["faceImage"]}
    for c in clean_cards
]
dl_script = f'''#!/usr/bin/env python3
"""Descarga el arte oficial exacto de Scryfall para todas las cartas de C6 (Capitán América) y C7 (Nick Fury).
Uso desde la raíz del proyecto (requiere conexión a internet):
    python3 tools/descargar_arte_c6_c7.py
"""
import json, time, urllib.request, pathlib, io
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent / "assets"
MANIFEST = {json.dumps(manifest, ensure_ascii=False, indent=2)}

def fetch_json(url):
    req = urllib.request.Request(url, headers={{"User-Agent": "ManaRogue/0.2.34"}})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))

def download_webp(img_url, dest):
    req = urllib.request.Request(img_url, headers={{"User-Agent": "ManaRogue/0.2.34"}})
    with urllib.request.urlopen(req, timeout=25) as r:
        raw = r.read()
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=90)

ok, fail = 0, []
for entry in MANIFEST:
    s = entry["set"].lower()
    n = entry["number"]
    dest = ROOT / entry["faceImage"]
    try:
        data = fetch_json(f"https://api.scryfall.com/cards/{{s}}/{{n}}")
        if "card_faces" in data and not data.get("image_uris"):
            face = data["card_faces"][1 if entry["back"] else 0]
            img_url = face["image_uris"]["normal"]
        else:
            img_url = data["image_uris"]["normal"]
        download_webp(img_url, dest)
        ok += 1
        print(f"[OK] {{entry['name']}} ({{entry['set']}} #{{n}}) -> {{entry['faceImage']}}")
    except Exception as e:
        fail.append((entry["name"], str(e)))
        print(f"[ERR] {{entry['name']}} ({{entry['set']}} #{{n}}): {{e}}")
    time.sleep(0.11)

print(f"\\nCompletado: {{ok}}/{{len(MANIFEST)}} imágenes oficiales descargadas.")
if fail:
    print("Pendientes:", fail)
'''
(ROOT / "tools/descargar_arte_c6_c7.py").write_text(dl_script, encoding="utf-8")
os.chmod(ROOT / "tools/descargar_arte_c6_c7.py", 0o755)
print("Wrote tools/descargar_arte_c6_c7.py")
