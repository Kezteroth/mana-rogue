#!/usr/bin/env python3
"""Descarga el arte oficial exacto de Scryfall para todas las cartas de C6 (Capitán América) y C7 (Nick Fury).
Uso desde la raíz del proyecto (requiere conexión a internet):
    python3 tools/descargar_arte_c6_c7.py
"""
import json, time, urllib.request, pathlib, io
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent / "assets"
MANIFEST = [
  {
    "id": "c6_001",
    "name": "Agent Maria Hill",
    "set": "MSH",
    "number": "2",
    "back": false,
    "faceImage": "art/cards/c6/msh-2.webp"
  },
  {
    "id": "c6_002",
    "name": "Agent Phil Coulson",
    "set": "MSH",
    "number": "4",
    "back": false,
    "faceImage": "art/cards/c6/msh-4.webp"
  },
  {
    "id": "c6_003",
    "name": "Ant-Man, Elusive Avenger",
    "set": "MSC",
    "number": "73",
    "back": false,
    "faceImage": "art/cards/c6/msc-73.webp"
  },
  {
    "id": "c6_004",
    "name": "Avengers Assemble!",
    "set": "MSH",
    "number": "6",
    "back": false,
    "faceImage": "art/cards/c6/msh-6.webp"
  },
  {
    "id": "c6_005",
    "name": "Avengers Tower",
    "set": "MSH",
    "number": "260",
    "back": false,
    "faceImage": "art/cards/c6/msh-260.webp"
  },
  {
    "id": "c6_006",
    "name": "Black Widow, Agile Avenger",
    "set": "MSC",
    "number": "77",
    "back": false,
    "faceImage": "art/cards/c6/msc-77.webp"
  },
  {
    "id": "c6_007",
    "name": "Blur of Heroism",
    "set": "MSC",
    "number": "585",
    "back": false,
    "faceImage": "art/cards/c6/msc-585.webp"
  },
  {
    "id": "c6_008",
    "name": "Bucky Barnes, Eager Ally",
    "set": "MSC",
    "number": "586",
    "back": false,
    "faceImage": "art/cards/c6/msc-586.webp"
  },
  {
    "id": "c6_009",
    "name": "Captain America, Living Legend",
    "set": "MSH",
    "number": "210",
    "back": false,
    "faceImage": "art/cards/c6/msh-210.webp"
  },
  {
    "id": "c6_010",
    "name": "Captain America, Super-Soldier",
    "set": "MSH",
    "number": "9",
    "back": false,
    "faceImage": "art/cards/c6/msh-9.webp"
  },
  {
    "id": "c6_011",
    "name": "Captain America, Team Leader",
    "set": "MSC",
    "number": "5",
    "back": false,
    "faceImage": "art/cards/c6/msc-5.webp"
  },
  {
    "id": "c6_012",
    "name": "Captain America, Unbowed",
    "set": "MSC",
    "number": "505",
    "back": false,
    "faceImage": "art/cards/c6/msc-505.webp"
  },
  {
    "id": "c6_013",
    "name": "Captain America, Wings of Freedom",
    "set": "MSH",
    "number": "10",
    "back": false,
    "faceImage": "art/cards/c6/msh-10.webp"
  },
  {
    "id": "c6_014",
    "name": "Captain America's Shield",
    "set": "MSH",
    "number": "244",
    "back": false,
    "faceImage": "art/cards/c6/msh-244.webp"
  },
  {
    "id": "c6_015",
    "name": "Champions from Beyond",
    "set": "FIC",
    "number": "11",
    "back": false,
    "faceImage": "art/cards/c6/fic-11.webp"
  },
  {
    "id": "c6_016",
    "name": "Crossover Collaboration",
    "set": "MSC",
    "number": "684",
    "back": false,
    "faceImage": "art/cards/c6/msc-684.webp"
  },
  {
    "id": "c6_017",
    "name": "Daredevil, Man Without Fear",
    "set": "MSH",
    "number": "213",
    "back": false,
    "faceImage": "art/cards/c6/msh-213.webp"
  },
  {
    "id": "c6_018",
    "name": "Destroy Evil",
    "set": "MSC",
    "number": "128",
    "back": false,
    "faceImage": "art/cards/c6/msc-128.webp"
  },
  {
    "id": "c6_019",
    "name": "Director Nick Fury",
    "set": "MSC",
    "number": "81",
    "back": false,
    "faceImage": "art/cards/c6/msc-81.webp"
  },
  {
    "id": "c6_020",
    "name": "Door of Destinies",
    "set": "MSC",
    "number": "198",
    "back": false,
    "faceImage": "art/cards/c6/msc-198.webp"
  },
  {
    "id": "c6_021",
    "name": "Hawkeye, Master Marksman",
    "set": "MSH",
    "number": "130",
    "back": false,
    "faceImage": "art/cards/c6/msh-130.webp"
  },
  {
    "id": "c6_022",
    "name": "Hawkeye, Trick Shot",
    "set": "MSC",
    "number": "506",
    "back": false,
    "faceImage": "art/cards/c6/msc-506.webp"
  },
  {
    "id": "c6_023",
    "name": "Hero in Training",
    "set": "MSH",
    "number": "16",
    "back": false,
    "faceImage": "art/cards/c6/msh-16.webp"
  },
  {
    "id": "c6_024",
    "name": "Heroic Teamwork",
    "set": "MSC",
    "number": "597",
    "back": false,
    "faceImage": "art/cards/c6/msc-597.webp"
  },
  {
    "id": "c6_025",
    "name": "HULK SMASH!",
    "set": "MSH",
    "number": "135",
    "back": false,
    "faceImage": "art/cards/c6/msh-135.webp"
  },
  {
    "id": "c6_026",
    "name": "Iron Man, Armored Avenger",
    "set": "MSC",
    "number": "33",
    "back": false,
    "faceImage": "art/cards/c6/msc-33.webp"
  },
  {
    "id": "c6_027",
    "name": "K'un-Lun Warrior",
    "set": "MSH",
    "number": "140",
    "back": false,
    "faceImage": "art/cards/c6/msh-140.webp"
  },
  {
    "id": "c6_028",
    "name": "Kid Loki",
    "set": "MSH",
    "number": "63",
    "back": false,
    "faceImage": "art/cards/c6/msh-63.webp"
  },
  {
    "id": "c6_029",
    "name": "Marvel Boy, Noh-Varr",
    "set": "MSC",
    "number": "743",
    "back": false,
    "faceImage": "art/cards/c6/msc-743.webp"
  },
  {
    "id": "c6_030",
    "name": "Methods of the Mighty",
    "set": "MSC",
    "number": "21",
    "back": false,
    "faceImage": "art/cards/c6/msc-21.webp"
  },
  {
    "id": "c6_031",
    "name": "Murdock's Crusade",
    "set": "MSH",
    "number": "24",
    "back": false,
    "faceImage": "art/cards/c6/msh-24.webp"
  },
  {
    "id": "c6_032",
    "name": "Night Nurse, Healer of Heroes",
    "set": "MSH",
    "number": "26",
    "back": false,
    "faceImage": "art/cards/c6/msh-26.webp"
  },
  {
    "id": "c6_033",
    "name": "Nighthawk, Dark Defender",
    "set": "MSC",
    "number": "604",
    "back": false,
    "faceImage": "art/cards/c6/msc-604.webp"
  },
  {
    "id": "c6_034",
    "name": "Origin of the Avengers",
    "set": "MSH",
    "number": "28",
    "back": false,
    "faceImage": "art/cards/c6/msh-28.webp"
  },
  {
    "id": "c6_035",
    "name": "Patriot, Shield Wielder",
    "set": "MSH",
    "number": "30",
    "back": false,
    "faceImage": "art/cards/c6/msh-30.webp"
  },
  {
    "id": "c6_036",
    "name": "Peggy Carter, Secret Agent",
    "set": "MSC",
    "number": "523",
    "back": false,
    "faceImage": "art/cards/c6/msc-523.webp"
  },
  {
    "id": "c6_037",
    "name": "Quantum Reduction",
    "set": "MSC",
    "number": "635",
    "back": false,
    "faceImage": "art/cards/c6/msc-635.webp"
  },
  {
    "id": "c6_038",
    "name": "Quicksilver, Brash Blur",
    "set": "MSH",
    "number": "148",
    "back": false,
    "faceImage": "art/cards/c6/msh-148.webp"
  },
  {
    "id": "c6_039",
    "name": "Repulsor Blast",
    "set": "MSH",
    "number": "150",
    "back": false,
    "faceImage": "art/cards/c6/msh-150.webp"
  },
  {
    "id": "c6_040",
    "name": "Shang-Chi and the Ten Rings",
    "set": "MSC",
    "number": "94",
    "back": false,
    "faceImage": "art/cards/c6/msc-94.webp"
  },
  {
    "id": "c6_041",
    "name": "Stature, Size Shifter",
    "set": "MSH",
    "number": "76",
    "back": false,
    "faceImage": "art/cards/c6/msh-76.webp"
  },
  {
    "id": "c6_042",
    "name": "Swords to Plowshares",
    "set": "MSC",
    "number": "143",
    "back": false,
    "faceImage": "art/cards/c6/msc-143.webp"
  },
  {
    "id": "c6_044",
    "name": "Team Tactics",
    "set": "MSH",
    "number": "155",
    "back": false,
    "faceImage": "art/cards/c6/msh-155.webp"
  },
  {
    "id": "c6_045",
    "name": "The Mighty Thor, Jane Foster",
    "set": "MSH",
    "number": "222",
    "back": false,
    "faceImage": "art/cards/c6/msh-222.webp"
  },
  {
    "id": "c6_046",
    "name": "The Super Hero Civil War",
    "set": "MSH",
    "number": "231",
    "back": false,
    "faceImage": "art/cards/c6/msh-231.webp"
  },
  {
    "id": "c6_047",
    "name": "The Wondrous Wasp",
    "set": "MSH",
    "number": "84",
    "back": false,
    "faceImage": "art/cards/c6/msh-84.webp"
  },
  {
    "id": "c6_048",
    "name": "War Machine, Avenging Arsenal",
    "set": "MSC",
    "number": "63",
    "back": false,
    "faceImage": "art/cards/c6/msc-63.webp"
  },
  {
    "id": "c6_049",
    "name": "We Say Thee Nay!",
    "set": "MSH",
    "number": "82",
    "back": false,
    "faceImage": "art/cards/c6/msh-82.webp"
  },
  {
    "id": "c6_050",
    "name": "Wraith, Vicious Vigilante",
    "set": "SPM",
    "number": "160",
    "back": false,
    "faceImage": "art/cards/c6/spm-160.webp"
  },
  {
    "id": "c7_001",
    "name": "Advancing the Spirit",
    "set": "MSC",
    "number": "712",
    "back": false,
    "faceImage": "art/cards/c7/msc-712.webp"
  },
  {
    "id": "c7_002",
    "name": "Agent of Atlas",
    "set": "MSH",
    "number": "3",
    "back": false,
    "faceImage": "art/cards/c7/msh-3.webp"
  },
  {
    "id": "c7_003",
    "name": "Agents of S.H.I.E.L.D.",
    "set": "MSH",
    "number": "5",
    "back": false,
    "faceImage": "art/cards/c7/msh-5.webp"
  },
  {
    "id": "c7_004",
    "name": "Austere Command",
    "set": "MSC",
    "number": "121",
    "back": false,
    "faceImage": "art/cards/c7/msc-121.webp"
  },
  {
    "id": "c7_005",
    "name": "Avengers Monitoring Station",
    "set": "MSC",
    "number": "287",
    "back": false,
    "faceImage": "art/cards/c7/msc-287.webp"
  },
  {
    "id": "c7_006",
    "name": "Avengers Quinjet",
    "set": "MSC",
    "number": "102",
    "back": false,
    "faceImage": "art/cards/c7/msc-102.webp"
  },
  {
    "id": "c7_007",
    "name": "Black Panther, Most Dangerous",
    "set": "MSC",
    "number": "584",
    "back": false,
    "faceImage": "art/cards/c7/msc-584.webp"
  },
  {
    "id": "c7_009",
    "name": "Brave Brawler",
    "set": "MSH",
    "number": "8",
    "back": false,
    "faceImage": "art/cards/c7/msh-8.webp"
  },
  {
    "id": "c7_010",
    "name": "Captain Mar-Vell, Space-Born",
    "set": "MSH",
    "number": "12",
    "back": false,
    "faceImage": "art/cards/c7/msh-12.webp"
  },
  {
    "id": "c7_011",
    "name": "Captain Marvel, Earth's Protector",
    "set": "MSH",
    "number": "11",
    "back": false,
    "faceImage": "art/cards/c7/msh-11.webp"
  },
  {
    "id": "c7_012",
    "name": "Chromatic Lantern",
    "set": "MSC",
    "number": "195",
    "back": false,
    "faceImage": "art/cards/c7/msc-195.webp"
  },
  {
    "id": "c7_013",
    "name": "Contract Hero",
    "set": "MSC",
    "number": "683",
    "back": false,
    "faceImage": "art/cards/c7/msc-683.webp"
  },
  {
    "id": "c7_014",
    "name": "Cosmic Cube",
    "set": "MSH",
    "number": "245",
    "back": false,
    "faceImage": "art/cards/c7/msh-245.webp"
  },
  {
    "id": "c7_015",
    "name": "Echo, Perceptive Prodigy",
    "set": "MSH",
    "number": "51",
    "back": false,
    "faceImage": "art/cards/c7/msh-51.webp"
  },
  {
    "id": "c7_016",
    "name": "Extremis Elite",
    "set": "MSC",
    "number": "763",
    "back": false,
    "faceImage": "art/cards/c7/msc-763.webp"
  },
  {
    "id": "c7_017",
    "name": "Giant-Man, Gargantuan Genius",
    "set": "MSC",
    "number": "722",
    "back": false,
    "faceImage": "art/cards/c7/msc-722.webp"
  },
  {
    "id": "c7_018",
    "name": "Goliath, Mass Manipulator",
    "set": "MSC",
    "number": "766",
    "back": false,
    "faceImage": "art/cards/c7/msc-766.webp"
  },
  {
    "id": "c7_019",
    "name": "Helicarrier Strike",
    "set": "MSH",
    "number": "15",
    "back": false,
    "faceImage": "art/cards/c7/msh-15.webp"
  },
  {
    "id": "c7_020",
    "name": "Hercules, Olympian Hero",
    "set": "MSC",
    "number": "16",
    "back": false,
    "faceImage": "art/cards/c7/msc-16.webp"
  },
  {
    "id": "c7_021",
    "name": "Hercules, Prince of Power",
    "set": "MSH",
    "number": "171",
    "back": false,
    "faceImage": "art/cards/c7/msh-171.webp"
  },
  {
    "id": "c7_023",
    "name": "Hyperion, Supreme Hero",
    "set": "MSC",
    "number": "599",
    "back": false,
    "faceImage": "art/cards/c7/msc-599.webp"
  },
  {
    "id": "c7_024",
    "name": "Invisible Woman, Sue Storm",
    "set": "MSH",
    "number": "17",
    "back": false,
    "faceImage": "art/cards/c7/msh-17.webp"
  },
  {
    "id": "c7_025",
    "name": "Iron Fist, Hero for Hire",
    "set": "MSC",
    "number": "692",
    "back": false,
    "faceImage": "art/cards/c7/msc-692.webp"
  },
  {
    "id": "c7_026",
    "name": "Jennifer Walters / The Sensational She-Hulk",
    "set": "MSH",
    "number": "18",
    "back": false,
    "faceImage": "art/cards/c7/msh-18.webp"
  },
  {
    "id": "c7_026__b",
    "name": "The Sensational She-Hulk",
    "set": "MSH",
    "number": "18",
    "back": true,
    "faceImage": "art/cards/c7/msh-18__b.webp"
  },
  {
    "id": "c7_027",
    "name": "King T'Challa / Black Panther, Hope Enduring",
    "set": "MSH",
    "number": "219",
    "back": false,
    "faceImage": "art/cards/c7/msh-219.webp"
  },
  {
    "id": "c7_027__b",
    "name": "Black Panther, Hope Enduring",
    "set": "MSH",
    "number": "219",
    "back": true,
    "faceImage": "art/cards/c7/msh-219__b.webp"
  },
  {
    "id": "c7_029",
    "name": "Luke Cage, Power Man",
    "set": "MSH",
    "number": "20",
    "back": false,
    "faceImage": "art/cards/c7/msh-20.webp"
  },
  {
    "id": "c7_030",
    "name": "Mister Fantastic, Reed Richards",
    "set": "MSH",
    "number": "66",
    "back": false,
    "faceImage": "art/cards/c7/msh-66.webp"
  },
  {
    "id": "c7_031",
    "name": "Molly Hayes, Runaway",
    "set": "MSC",
    "number": "698",
    "back": false,
    "faceImage": "art/cards/c7/msc-698.webp"
  },
  {
    "id": "c7_032",
    "name": "Multiversal Incursion",
    "set": "MSH",
    "number": "68",
    "back": false,
    "faceImage": "art/cards/c7/msh-68.webp"
  },
  {
    "id": "c7_033",
    "name": "Nick Fury, Agent of S.H.I.E.L.D.",
    "set": "MSH",
    "number": "25",
    "back": false,
    "faceImage": "art/cards/c7/msh-25.webp"
  },
  {
    "id": "c7_034",
    "name": "Pet Avengers",
    "set": "MSH",
    "number": "178",
    "back": false,
    "faceImage": "art/cards/c7/msh-178.webp"
  },
  {
    "id": "c7_035",
    "name": "Quicksilver, Pietro Maximoff",
    "set": "MSC",
    "number": "551",
    "back": false,
    "faceImage": "art/cards/c7/msc-551.webp"
  },
  {
    "id": "c7_036",
    "name": "Quicksilver, Speedster",
    "set": "MSC",
    "number": "91",
    "back": false,
    "faceImage": "art/cards/c7/msc-91.webp"
  },
  {
    "id": "c7_037",
    "name": "Quinjet Technician",
    "set": "MSC",
    "number": "703",
    "back": false,
    "faceImage": "art/cards/c7/msc-703.webp"
  },
  {
    "id": "c7_038",
    "name": "Raise Repulsor Shields",
    "set": "MSC",
    "number": "278",
    "back": false,
    "faceImage": "art/cards/c7/msc-278.webp"
  },
  {
    "id": "c7_039",
    "name": "S.H.I.E.L.D. Flying Car",
    "set": "MSH",
    "number": "74",
    "back": false,
    "faceImage": "art/cards/c7/msh-74.webp"
  },
  {
    "id": "c7_040",
    "name": "Scarlet Witch, Chaotic Avenger",
    "set": "MSC",
    "number": "93",
    "back": false,
    "faceImage": "art/cards/c7/msc-93.webp"
  },
  {
    "id": "c7_041",
    "name": "Shang-Chi, Martial Mentor",
    "set": "MSC",
    "number": "732",
    "back": false,
    "faceImage": "art/cards/c7/msc-732.webp"
  },
  {
    "id": "c7_042",
    "name": "Shang-Chi, Master of Kung Fu",
    "set": "MSH",
    "number": "187",
    "back": false,
    "faceImage": "art/cards/c7/msh-187.webp"
  },
  {
    "id": "c7_043",
    "name": "Silver Sable, Mercenary Leader",
    "set": "SPM",
    "number": "13",
    "back": false,
    "faceImage": "art/cards/c7/spm-13.webp"
  },
  {
    "id": "c7_045",
    "name": "Talisman of Conviction",
    "set": "MSC",
    "number": "217",
    "back": false,
    "faceImage": "art/cards/c7/msc-217.webp"
  },
  {
    "id": "c7_047",
    "name": "Talisman of Progress",
    "set": "MSC",
    "number": "221",
    "back": false,
    "faceImage": "art/cards/c7/msc-221.webp"
  },
  {
    "id": "c7_048",
    "name": "The Thing, Ben Grimm",
    "set": "MSH",
    "number": "190",
    "back": false,
    "faceImage": "art/cards/c7/msh-190.webp"
  },
  {
    "id": "c7_049",
    "name": "West Coast Expansion",
    "set": "MSC",
    "number": "40",
    "back": false,
    "faceImage": "art/cards/c7/msc-40.webp"
  },
  {
    "id": "c7_050",
    "name": "White Tiger, Ava Ayala",
    "set": "MSH",
    "number": "196",
    "back": false,
    "faceImage": "art/cards/c7/msh-196.webp"
  },
  {
    "id": "c6t_hero11",
    "name": "Hero",
    "set": "TFIN",
    "number": "33",
    "back": false,
    "faceImage": "art/cards/c6/token-c6t_hero11.webp"
  },
  {
    "id": "c7t_wall04",
    "name": "Wall",
    "set": "TMSH",
    "number": "1",
    "back": false,
    "faceImage": "art/cards/c7/token-c7t_wall04.webp"
  },
  {
    "id": "c7t_tiger_god",
    "name": "The Tiger God",
    "set": "TMSH",
    "number": "15",
    "back": false,
    "faceImage": "art/cards/c7/token-c7t_tiger_god.webp"
  }
]

def fetch_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": "ManaRogue/0.2.34"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))

def download_webp(img_url, dest):
    req = urllib.request.Request(img_url, headers={"User-Agent": "ManaRogue/0.2.34"})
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
        data = fetch_json(f"https://api.scryfall.com/cards/{s}/{n}")
        if "card_faces" in data and not data.get("image_uris"):
            face = data["card_faces"][1 if entry["back"] else 0]
            img_url = face["image_uris"]["normal"]
        else:
            img_url = data["image_uris"]["normal"]
        download_webp(img_url, dest)
        ok += 1
        print(f"[OK] {entry['name']} ({entry['set']} #{n}) -> {entry['faceImage']}")
    except Exception as e:
        fail.append((entry["name"], str(e)))
        print(f"[ERR] {entry['name']} ({entry['set']} #{n}): {e}")
    time.sleep(0.11)

print(f"\nCompletado: {ok}/{len(MANIFEST)} imágenes oficiales descargadas.")
if fail:
    print("Pendientes:", fail)
