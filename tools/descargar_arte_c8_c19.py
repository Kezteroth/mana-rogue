#!/usr/bin/env python3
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

CARDS = [
  {
    "id": "c35_rampant_growth",
    "name": "Rampant Growth",
    "set": "fdn"
  },
  {
    "id": "c35_bite_down",
    "name": "Bite Down",
    "set": "fdn"
  },
  {
    "id": "c35_bushwhack",
    "name": "Bushwhack",
    "set": "fdn"
  },
  {
    "id": "c35_snakeskin_veil",
    "name": "Snakeskin Veil",
    "set": "otj"
  },
  {
    "id": "c35_ram_through",
    "name": "Ram Through",
    "set": "j25"
  },
  {
    "id": "c35_beast_within",
    "name": "Beast Within",
    "set": "ltc"
  },
  {
    "id": "c35_garruks_uprising",
    "name": "Garruk's Uprising",
    "set": "fdn"
  },
  {
    "id": "c35_up_beanstalk",
    "name": "Up the Beanstalk",
    "set": "woe"
  },
  {
    "id": "c35_heroic_interv",
    "name": "Heroic Intervention",
    "set": "ltc"
  },
  {
    "id": "c35_return_wild",
    "name": "Return of the Wildspeaker",
    "set": "ltc"
  },
  {
    "id": "c35_tribute_world_tree",
    "name": "Tribute to the World Tree",
    "set": "mom"
  },
  {
    "id": "c35_delighted_halfling",
    "name": "Delighted Halfling",
    "set": "ltr"
  },
  {
    "id": "c35_fanatic_rhonas",
    "name": "Fanatic of Rhonas",
    "set": "mh3"
  },
  {
    "id": "c35_archdruids_charm",
    "name": "Archdruid's Charm",
    "set": "mkm"
  },
  {
    "id": "c35_great_henge",
    "name": "The Great Henge",
    "set": "cmm"
  },
  {
    "id": "c35_craterhoof",
    "name": "Craterhoof Behemoth",
    "set": "tdm"
  },
  {
    "id": "c35_overwhelming_stampede",
    "name": "Overwhelming Stampede",
    "set": "fdn"
  },
  {
    "id": "c35_path_to_exile",
    "name": "Path to Exile",
    "set": "otj"
  },
  {
    "id": "c35_get_lost",
    "name": "Get Lost",
    "set": "lci"
  },
  {
    "id": "c35_stroke_midnight",
    "name": "Stroke of Midnight",
    "set": "woe"
  },
  {
    "id": "c35_flowering_tree",
    "name": "Flowering of the White Tree",
    "set": "ltr"
  },
  {
    "id": "c35_authority_consuls",
    "name": "Authority of the Consuls",
    "set": "fdn"
  },
  {
    "id": "c35_teferis_protection",
    "name": "Teferi's Protection",
    "set": "cmm"
  },
  {
    "id": "c35_smothering_tithe",
    "name": "Smothering Tithe",
    "set": "wot"
  },
  {
    "id": "c35_akromas_will",
    "name": "Akroma's Will",
    "set": "lcc"
  },
  {
    "id": "c35_counterspell",
    "name": "Counterspell",
    "set": "fdn"
  },
  {
    "id": "c35_brainstorm",
    "name": "Brainstorm",
    "set": "ltc"
  },
  {
    "id": "c35_ponder",
    "name": "Ponder",
    "set": "ltc"
  },
  {
    "id": "c35_preordain",
    "name": "Desculpting Blast",
    "set": "eoe"
  },
  {
    "id": "c35_frantic_search",
    "name": "Frantic Search",
    "set": "cmm"
  },
  {
    "id": "c35_go_for_throat",
    "name": "Go for the Throat",
    "set": "fdn"
  },
  {
    "id": "c35_feed_the_swarm",
    "name": "Feed the Swarm",
    "set": "fdn"
  },
  {
    "id": "c35_dark_ritual",
    "name": "Dark Ritual",
    "set": "sta"
  },
  {
    "id": "c35_village_rites",
    "name": "Village Rites",
    "set": "fdn"
  },
  {
    "id": "c35_deadly_dispute",
    "name": "Deadly Dispute",
    "set": "drc"
  },
  {
    "id": "c35_sign_in_blood",
    "name": "Sign in Blood",
    "set": "fdn"
  },
  {
    "id": "c35_heros_downfall",
    "name": "Hero's Downfall",
    "set": "fdn"
  },
  {
    "id": "c35_phyrexian_arena",
    "name": "Phyrexian Arena",
    "set": "fdn"
  },
  {
    "id": "c35_lightning_bolt",
    "name": "Lightning Bolt",
    "set": "fdn"
  },
  {
    "id": "c35_chaos_warp",
    "name": "Chaos Warp",
    "set": "tdc"
  },
  {
    "id": "c35_blasphemous_act",
    "name": "Blasphemous Act",
    "set": "tdc"
  },
  {
    "id": "c35_jeskas_will",
    "name": "Jeska's Will",
    "set": "mkc"
  },
  {
    "id": "c35_seething_song",
    "name": "Seething Song",
    "set": "c21"
  },
  {
    "id": "c35_big_score",
    "name": "Big Score",
    "set": "tdc"
  },
  {
    "id": "c35_ruby_medallion",
    "name": "Ruby Medallion",
    "set": "mh3"
  },
  {
    "id": "c35_jet_medallion",
    "name": "Jet Medallion",
    "set": "mh3"
  },
  {
    "id": "c35_arcane_signet",
    "name": "Arcane Signet",
    "set": "fdn"
  },
  {
    "id": "c35_coat_of_arms",
    "name": "Coat of Arms",
    "set": "blc"
  },
  {
    "id": "c35_ghalta_stampede",
    "name": "Ghalta, Stampede Tyrant",
    "set": "lci"
  },
  {
    "id": "c35_vaultborn_tyrant",
    "name": "Vaultborn Tyrant",
    "set": "big"
  },
  {
    "id": "c35_tyrranax_rex",
    "name": "Tyrranax Rex",
    "set": "one"
  },
  {
    "id": "c35_pugnacious_hammer",
    "name": "Pugnacious Hammerskull",
    "set": "lci"
  },
  {
    "id": "c35_nurturing_bristle",
    "name": "Nurturing Bristleback",
    "set": "lci"
  },
  {
    "id": "c35_armored_kincaller",
    "name": "Armored Kincaller",
    "set": "lci"
  },
  {
    "id": "c35_cavern_stomper",
    "name": "Cavern Stomper",
    "set": "lci"
  },
  {
    "id": "c35_pathfinding_axejaw",
    "name": "Pathfinding Axejaw",
    "set": "lci"
  },
  {
    "id": "c35_thrashing_bronto",
    "name": "Thrashing Brontodon",
    "set": "lci"
  },
  {
    "id": "c35_poison_dart_frog",
    "name": "Poison Dart Frog",
    "set": "lci"
  },
  {
    "id": "c35_huatli_final_strike",
    "name": "Huatli's Final Strike",
    "set": "lci"
  },
  {
    "id": "c35_staggering_size",
    "name": "Staggering Size",
    "set": "lci"
  },
  {
    "id": "c35_presence_ages",
    "name": "In the Presence of Ages",
    "set": "lci"
  },
  {
    "id": "c35_colossal_majesty",
    "name": "Colossal Majesty",
    "set": "lcc"
  },
  {
    "id": "c35_surrak_goreclaw",
    "name": "Surrak and Goreclaw",
    "set": "mom"
  },
  {
    "id": "c35_rishkars_expertise",
    "name": "Rishkar's Expertise",
    "set": "lcc"
  },
  {
    "id": "c35_carnage_tyrant",
    "name": "Carnage Tyrant",
    "set": "lcc"
  },
  {
    "id": "c35_regal_imperiosaur",
    "name": "Regal Imperiosaur",
    "set": "dft"
  },
  {
    "id": "c35_agonasaur_rex",
    "name": "Agonasaur Rex",
    "set": "dft"
  },
  {
    "id": "c35_stampeding_scurryfoot",
    "name": "Stampeding Scurryfoot",
    "set": "dft"
  },
  {
    "id": "c35_hazard_dunes",
    "name": "Hazard of the Dunes",
    "set": "dft"
  },
  {
    "id": "c35_lumbering_worldwagon",
    "name": "Lumbering Worldwagon",
    "set": "dft"
  },
  {
    "id": "c35_tranquil_frillback",
    "name": "Tranquil Frillback",
    "set": "mat"
  },
  {
    "id": "c35_monstrous_vortex",
    "name": "Monstrous Vortex",
    "set": "mh3"
  },
  {
    "id": "c35_thunderfoot_baloth",
    "name": "Thunderfoot Baloth",
    "set": "lcc"
  },
  {
    "id": "c35_ojer_taq",
    "name": "Ojer Taq, Deepest Foundation",
    "set": "lci"
  },
  {
    "id": "c35_mondrak",
    "name": "Mondrak, Glory Dominus",
    "set": "one"
  },
  {
    "id": "c35_elspeth_storm",
    "name": "Elspeth, Storm Slayer",
    "set": "tdm"
  },
  {
    "id": "c35_anointed_procession",
    "name": "Anointed Procession",
    "set": "spg"
  },
  {
    "id": "c35_caretakers_talent",
    "name": "Caretaker's Talent",
    "set": "blb"
  },
  {
    "id": "c35_king_of_pride",
    "name": "King of the Pride",
    "set": "mh1"
  },
  {
    "id": "c35_feline_sovereign",
    "name": "Feline Sovereign",
    "set": "m21"
  },
  {
    "id": "c35_brimaz",
    "name": "Brimaz, King of Oreskos",
    "set": "j25"
  },
  {
    "id": "c35_kaheera",
    "name": "Kaheera, the Orphanguard",
    "set": "mul"
  },
  {
    "id": "c35_skyhunter_strike",
    "name": "Skyhunter Strike Force",
    "set": "onc"
  },
  {
    "id": "c35_kemba_kha",
    "name": "Kemba, Kha Enduring",
    "set": "one"
  },
  {
    "id": "c35_kutzils_flanker",
    "name": "Kutzil's Flanker",
    "set": "lci"
  },
  {
    "id": "c35_exemplar_light",
    "name": "Exemplar of Light",
    "set": "fdn"
  },
  {
    "id": "c35_hinterland_sanct",
    "name": "Hinterland Sanctifier",
    "set": "fdn"
  },
  {
    "id": "c35_hop_to_it",
    "name": "Hop to It",
    "set": "blb"
  },
  {
    "id": "c35_raise_alarm",
    "name": "Raise the Alarm",
    "set": "fdn"
  },
  {
    "id": "c35_claws_out",
    "name": "Claws Out",
    "set": "fdn"
  },
  {
    "id": "c35_leonin_warleader",
    "name": "Leonin Warleader",
    "set": "j25"
  },
  {
    "id": "c35_pridemalkin_w",
    "name": "Jazal Goldmane",
    "set": "j25"
  },
  {
    "id": "c35_ajani_caller",
    "name": "Ajani, Caller of the Pride",
    "set": "fdn"
  },
  {
    "id": "c35_felidar_retreat",
    "name": "Felidar Retreat",
    "set": "fdn"
  },
  {
    "id": "c35_cat_collector",
    "name": "Cat Collector",
    "set": "fdn"
  },
  {
    "id": "c35_healers_hawk",
    "name": "Healer's Hawk",
    "set": "fdn"
  },
  {
    "id": "c35_guide_of_souls",
    "name": "Guide of Souls",
    "set": "mh3"
  },
  {
    "id": "c35_leonin_skyhunter",
    "name": "Leonin Skyhunter",
    "set": "fdn"
  },
  {
    "id": "c35_pride_conquerors",
    "name": "Pride of Conquerors",
    "set": "rix"
  },
  {
    "id": "c35_canyon_lynx",
    "name": "Basri's Acolyte",
    "set": "j25"
  },
  {
    "id": "c35_pack_leader_cat",
    "name": "Prowling Felidar",
    "set": "j25"
  },
  {
    "id": "c35_leonin_abunas",
    "name": "Cubwarden",
    "set": "j25"
  },
  {
    "id": "c35_sunfall_cat",
    "name": "Intangible Virtue",
    "set": "wot"
  },
  {
    "id": "c35_wilhelt",
    "name": "Wilhelt, the Rotcleaver",
    "set": "mic"
  },
  {
    "id": "c35_scarab_god",
    "name": "The Scarab God",
    "set": "cmm"
  },
  {
    "id": "c35_geralf_fleshwright",
    "name": "Geralf, the Fleshwright",
    "set": "otj"
  },
  {
    "id": "c35_mikaeus_unhallowed",
    "name": "Mikaeus, the Unhallowed",
    "set": "inr"
  },
  {
    "id": "c35_gisa_hellraiser",
    "name": "Gisa, the Hellraiser",
    "set": "otj"
  },
  {
    "id": "c35_death_baron",
    "name": "Death Baron",
    "set": "fdn"
  },
  {
    "id": "c35_lord_accursed",
    "name": "Lord of the Accursed",
    "set": "drc"
  },
  {
    "id": "c35_gravecrawler",
    "name": "Gravecrawler",
    "set": "inr"
  },
  {
    "id": "c35_carrion_feeder",
    "name": "Carrion Feeder",
    "set": "mh3"
  },
  {
    "id": "c35_cryptbreaker",
    "name": "Cryptbreaker",
    "set": "drc"
  },
  {
    "id": "c35_relentless_dead",
    "name": "Relentless Dead",
    "set": "inr"
  },
  {
    "id": "c35_bladestitched_skaab",
    "name": "Bladestitched Skaab",
    "set": "inr"
  },
  {
    "id": "c35_hordewing_skaab",
    "name": "Hordewing Skaab",
    "set": "drc"
  },
  {
    "id": "c35_cleaver_skaab",
    "name": "Cleaver Skaab",
    "set": "drc"
  },
  {
    "id": "c35_rooftop_storm",
    "name": "Rooftop Storm",
    "set": "inr"
  },
  {
    "id": "c35_necroduality",
    "name": "Necroduality",
    "set": "inr"
  },
  {
    "id": "c35_dreadhorde_invasion",
    "name": "Dreadhorde Invasion",
    "set": "drc"
  },
  {
    "id": "c35_gray_merchant",
    "name": "Gray Merchant of Asphodel",
    "set": "drc"
  },
  {
    "id": "c35_ghoulish_procession",
    "name": "Ghoulish Procession",
    "set": "inr"
  },
  {
    "id": "c35_lazotep_plating",
    "name": "Lazotep Plating",
    "set": "drc"
  },
  {
    "id": "c35_gleaming_overseer",
    "name": "Gleaming Overseer",
    "set": "drc"
  },
  {
    "id": "c35_nogi",
    "name": "Nogi, Draco-Zealot",
    "set": "tdc"
  },
  {
    "id": "c35_dragonlords_servant",
    "name": "Dragonlord's Servant",
    "set": "tdc"
  },
  {
    "id": "c35_dragonspeaker_shaman",
    "name": "Dragonspeaker Shaman",
    "set": "tdc"
  },
  {
    "id": "c35_terror_peaks",
    "name": "Terror of the Peaks",
    "set": "otj"
  },
  {
    "id": "c35_dragonhawk",
    "name": "Dragonhawk, Fate's Tempest",
    "set": "blb"
  },
  {
    "id": "c35_goldspan_dragon",
    "name": "Decadent Dragon",
    "set": "woe"
  },
  {
    "id": "c35_scourge_valkas",
    "name": "Scourge of Valkas",
    "set": "tdc"
  },
  {
    "id": "c35_utvara_hellkite",
    "name": "Utvara Hellkite",
    "set": "tdc"
  },
  {
    "id": "c35_drakuseth",
    "name": "Drakuseth, Maw of Flames",
    "set": "fdn"
  },
  {
    "id": "c35_shivan_devastator",
    "name": "Shivan Devastator",
    "set": "tdc"
  },
  {
    "id": "c35_magmatic_hellkite",
    "name": "Magmatic Hellkite",
    "set": "tdm"
  },
  {
    "id": "c35_sarkhan_fireblood",
    "name": "Sarkhan, Fireblood",
    "set": "tdc"
  },
  {
    "id": "c35_crucible_fire",
    "name": "Crucible of Fire",
    "set": "fdn"
  },
  {
    "id": "c35_spit_flame",
    "name": "Spit Flame",
    "set": "tdc"
  },
  {
    "id": "c35_carnelian_orb",
    "name": "Carnelian Orb of Dragonkind",
    "set": "clb"
  },
  {
    "id": "c35_unexpected_windfall",
    "name": "Unexpected Windfall",
    "set": "tdc"
  },
  {
    "id": "c35_dragon_whelp",
    "name": "Nesting Dragon",
    "set": "tdc"
  },
  {
    "id": "c35_magda_brazen",
    "name": "Magda, Brazen Outlaw",
    "set": "spg"
  },
  {
    "id": "c35_gloin_dwarf",
    "name": "Glóin, Dwarf Emissary",
    "set": "ltr"
  },
  {
    "id": "c35_gimli_counter",
    "name": "Gimli, Counter of Kills",
    "set": "ltr"
  },
  {
    "id": "c35_anduril",
    "name": "Andúril, Flame of the West",
    "set": "ltr"
  },
  {
    "id": "c35_mithril_coat",
    "name": "Mithril Coat",
    "set": "ltr"
  },
  {
    "id": "c35_forge_anew",
    "name": "Forge Anew",
    "set": "ltr"
  },
  {
    "id": "c35_gimlis_axe",
    "name": "Gimli's Axe",
    "set": "ltr"
  },
  {
    "id": "c35_gimlis_fury",
    "name": "Gimli's Fury",
    "set": "ltr"
  },
  {
    "id": "c35_rally_hornburg",
    "name": "Rally at the Hornburg",
    "set": "ltr"
  },
  {
    "id": "c35_erebor_guard",
    "name": "Dwarven Forge-Chanter",
    "set": "bro"
  },
  {
    "id": "c35_fearless_liberator",
    "name": "Fearless Liberator",
    "set": "khm"
  },
  {
    "id": "c35_plundering_barbarian",
    "name": "Plundering Barbarian",
    "set": "clb"
  },
  {
    "id": "c35_vault_robber",
    "name": "Vault Robber",
    "set": "khm"
  },
  {
    "id": "c35_breakneck_berserker",
    "name": "Breakneck Berserker",
    "set": "khm"
  },
  {
    "id": "c35_koll_forgemaster",
    "name": "Koll, the Forgemaster",
    "set": "khm"
  },
  {
    "id": "c35_bruenor",
    "name": "Bruenor Battlehammer",
    "set": "fdn"
  },
  {
    "id": "c35_reyav",
    "name": "Reyav, Master Smith",
    "set": "cmm"
  },
  {
    "id": "c35_wyleth",
    "name": "Wyleth, Soul of Steel",
    "set": "cmr"
  },
  {
    "id": "c35_bearded_axe",
    "name": "Bearded Axe",
    "set": "khm"
  },
  {
    "id": "c35_dwarven_reinforcements",
    "name": "Dwarven Reinforcements",
    "set": "khm"
  },
  {
    "id": "c35_boros_charm",
    "name": "Boros Charm",
    "set": "fdn"
  },
  {
    "id": "c35_lightning_helix",
    "name": "Lightning Helix",
    "set": "mkm"
  },
  {
    "id": "c35_prof_facebreaker",
    "name": "Professional Face-Breaker",
    "set": "otc"
  },
  {
    "id": "c35_xorn",
    "name": "Xorn",
    "set": "afr"
  },
  {
    "id": "c35_wear_tear",
    "name": "Wear // Tear",
    "set": "moc"
  },
  {
    "id": "c35_lorans_escape",
    "name": "Loran's Escape",
    "set": "bro"
  },
  {
    "id": "c35_stoneforge_acolyte",
    "name": "Bofur, Reliable Guardian // Concerted Care",
    "set": "hob"
  },
  {
    "id": "c35_balin_guard",
    "name": "Balin, Loremaster",
    "set": "hob"
  },
  {
    "id": "c35_dwalin_axe",
    "name": "Dwalin, Weaponmaster",
    "set": "hob"
  },
  {
    "id": "c35_fili_kili",
    "name": "Dáin of the Ancient Halls",
    "set": "hoc"
  },
  {
    "id": "c35_bombur_feast",
    "name": "Bombur, Gentle Dreamer",
    "set": "hob"
  },
  {
    "id": "c35_thorin_banner",
    "name": "Ori, Plate Stacker",
    "set": "hoc"
  },
  {
    "id": "c35_flawless_maneuver",
    "name": "Flawless Maneuver",
    "set": "cmm"
  },
  {
    "id": "c35_horn_of_valhalla",
    "name": "Horn of Valhalla",
    "set": "clb"
  },
  {
    "id": "c35_bloodletter",
    "name": "Bloodletter of Aclazotz",
    "set": "lci"
  },
  {
    "id": "c35_bloodthirsty_conq",
    "name": "Bloodthirsty Conqueror",
    "set": "fdn"
  },
  {
    "id": "c35_sorin_imperious",
    "name": "Sorin, Imperious Bloodlord",
    "set": "inr"
  },
  {
    "id": "c35_vein_ripper",
    "name": "Vein Ripper",
    "set": "mkm"
  },
  {
    "id": "c35_vito_thorn",
    "name": "Vito, Thorn of the Dusk Rose",
    "set": "j25"
  },
  {
    "id": "c35_preacher_schism",
    "name": "Preacher of the Schism",
    "set": "lci"
  },
  {
    "id": "c35_malakir_bloodwitch",
    "name": "Malakir Bloodwitch",
    "set": "lcc"
  },
  {
    "id": "c35_patron_vein",
    "name": "Patron of the Vein",
    "set": "lcc"
  },
  {
    "id": "c35_champion_dusk",
    "name": "Champion of Dusk",
    "set": "lcc"
  },
  {
    "id": "c35_twilight_prophet",
    "name": "Twilight Prophet",
    "set": "lcc"
  },
  {
    "id": "c35_nighthawk_scavenger",
    "name": "Nighthawk Scavenger",
    "set": "lcc"
  },
  {
    "id": "c35_high_society_hunter",
    "name": "High-Society Hunter",
    "set": "fdn"
  },
  {
    "id": "c35_henrika_domnathi",
    "name": "Henrika Domnathi",
    "set": "inr"
  },
  {
    "id": "c35_gifted_aetherborn",
    "name": "Gifted Aetherborn",
    "set": "fdn"
  },
  {
    "id": "c35_vampire_gourmand",
    "name": "Vampire Gourmand",
    "set": "fdn"
  },
  {
    "id": "c35_blood_artist",
    "name": "Blood Artist",
    "set": "inr"
  },
  {
    "id": "c35_zulaport_cutthroat",
    "name": "Zulaport Cutthroat",
    "set": "lcc"
  },
  {
    "id": "c35_dusk_legion_zealot",
    "name": "Dusk Legion Zealot",
    "set": "lci"
  },
  {
    "id": "c35_vampire_dire_moon",
    "name": "Vampire of the Dire Moon",
    "set": "j25"
  },
  {
    "id": "c35_nullpriest_oblivion",
    "name": "Nullpriest of Oblivion",
    "set": "lcc"
  },
  {
    "id": "c35_markov_baron",
    "name": "Markov Baron",
    "set": "mat"
  },
  {
    "id": "c35_olivias_wrath",
    "name": "Olivia's Wrath",
    "set": "lcc"
  },
  {
    "id": "c35_new_blood",
    "name": "New Blood",
    "set": "lcc"
  },
  {
    "id": "c35_black_market_conn",
    "name": "Black Market Connections",
    "set": "lcc"
  },
  {
    "id": "c35_bolas_citadel",
    "name": "Bolas's Citadel",
    "set": "blc"
  },
  {
    "id": "c35_vampire_nocturnus",
    "name": "Vampire Nocturnus",
    "set": "inr"
  },
  {
    "id": "c35_vampire_hexmage",
    "name": "Voldaren Bloodcaster // Bloodbat Summoner",
    "set": "inr"
  },
  {
    "id": "c35_vampire_cutthroat",
    "name": "Vampire Cutthroat",
    "set": "inr"
  },
  {
    "id": "c35_blood_seeker",
    "name": "Salt Vampire",
    "set": "trk"
  },
  {
    "id": "c35_carmine_bat",
    "name": "Deep-Cavern Bat",
    "set": "lci"
  },
  {
    "id": "c35_stormsplitter",
    "name": "Stormsplitter",
    "set": "blb"
  },
  {
    "id": "c35_niv_mizzet_vis",
    "name": "Niv-Mizzet, Visionary",
    "set": "fdn"
  },
  {
    "id": "c35_bria_riptide",
    "name": "Bria, Riptide Rogue",
    "set": "blb"
  },
  {
    "id": "c35_alania_storm",
    "name": "Alania, Divergent Storm",
    "set": "blb"
  },
  {
    "id": "c35_valley_floodcaller",
    "name": "Valley Floodcaller",
    "set": "blb"
  },
  {
    "id": "c35_stormcatch_mentor",
    "name": "Stormcatch Mentor",
    "set": "blb"
  },
  {
    "id": "c35_coruscation_mage",
    "name": "Coruscation Mage",
    "set": "blb"
  },
  {
    "id": "c35_tempest_angler",
    "name": "Tempest Angler",
    "set": "blb"
  },
  {
    "id": "c35_harnesser_storms",
    "name": "Harnesser of Storms",
    "set": "blb"
  },
  {
    "id": "c35_pearl_wisdom",
    "name": "Pearl of Wisdom",
    "set": "blb"
  },
  {
    "id": "c35_goblin_electromancer",
    "name": "Goblin Electromancer",
    "set": "fdn"
  },
  {
    "id": "c35_young_pyromancer",
    "name": "Young Pyromancer",
    "set": "fdn"
  },
  {
    "id": "c35_third_path_icono",
    "name": "Third Path Iconoclast",
    "set": "bro"
  },
  {
    "id": "c35_balmor",
    "name": "Balmor, Battlemage Captain",
    "set": "fdn"
  },
  {
    "id": "c35_fiery_inscription",
    "name": "Fiery Inscription",
    "set": "ltr"
  },
  {
    "id": "c35_gandalfs_sanction",
    "name": "Gandalf's Sanction",
    "set": "ltr"
  },
  {
    "id": "c35_flame_of_anor",
    "name": "Flame of Anor",
    "set": "ltr"
  },
  {
    "id": "c35_birgi",
    "name": "Birgi, God of Storytelling",
    "set": "khm"
  },
  {
    "id": "c35_archmage_emeritus",
    "name": "Thor, God of Thunder",
    "set": "msh"
  },
  {
    "id": "c35_pyretic_ritual",
    "name": "Pyretic Ritual",
    "set": "m11"
  },
  {
    "id": "c35_desperate_ritual",
    "name": "Galvanic Iteration",
    "set": "msc"
  },
  {
    "id": "c35_rite_of_flame",
    "name": "Rite of Flame",
    "set": "csp"
  },
  {
    "id": "c35_mana_geyser",
    "name": "Mana Geyser",
    "set": "otc"
  },
  {
    "id": "c35_expressive_iter",
    "name": "Expressive Iteration",
    "set": "otc"
  },
  {
    "id": "c35_faithless_looting",
    "name": "Faithless Looting",
    "set": "cmm"
  },
  {
    "id": "c35_grapeshot",
    "name": "Grapeshot",
    "set": "tsr"
  },
  {
    "id": "c35_mizzixs_mastery",
    "name": "Scotty, Miracle Worker",
    "set": "trk"
  },
  {
    "id": "c35_veyran",
    "name": "Veyran, Voice of Duality",
    "set": "otc"
  },
  {
    "id": "c35_swan_song",
    "name": "Energize",
    "set": "trk"
  },
  {
    "id": "c35_ral_crackling",
    "name": "Ral, Crackling Wit",
    "set": "blb"
  },
  {
    "id": "c35_earth_king",
    "name": "The Earth King",
    "set": "tla"
  },
  {
    "id": "c35_halsin",
    "name": "Halsin, Emerald Archdruid",
    "set": "clb"
  },
  {
    "id": "c35_nissa_ascended",
    "name": "Nissa, Ascended Animist",
    "set": "one"
  },
  {
    "id": "c35_peregrin_took",
    "name": "Peregrin Took",
    "set": "ltr"
  },
  {
    "id": "c35_many_partings",
    "name": "Many Partings",
    "set": "ltr"
  },
  {
    "id": "c35_revive_shire",
    "name": "Revive the Shire",
    "set": "ltr"
  },
  {
    "id": "c35_tough_cookie",
    "name": "Tough Cookie",
    "set": "woe"
  },
  {
    "id": "c35_gilded_goose",
    "name": "Gilded Goose",
    "set": "ltc"
  },
  {
    "id": "c35_trail_crumbs",
    "name": "Trail of Crumbs",
    "set": "ltc"
  },
  {
    "id": "c35_night_sweets",
    "name": "Night of the Sweets' Revenge",
    "set": "woe"
  },
  {
    "id": "c35_syr_ginger",
    "name": "Syr Ginger, the Meal Ender",
    "set": "woe"
  },
  {
    "id": "c35_welcome_sweettooth",
    "name": "Welcome to Sweettooth",
    "set": "woe"
  },
  {
    "id": "c35_gingerbrute",
    "name": "Gingerbrute",
    "set": "woe"
  },
  {
    "id": "c35_feasting_troll",
    "name": "Feasting Troll King",
    "set": "ltc"
  },
  {
    "id": "c35_wicked_wolf",
    "name": "Wicked Wolf",
    "set": "ltc"
  },
  {
    "id": "c35_ayulas_influence",
    "name": "Ayula's Influence",
    "set": "mh1"
  },
  {
    "id": "c35_bear_umbra",
    "name": "Bear Umbra",
    "set": "cmm"
  },
  {
    "id": "c35_grizzly_fate",
    "name": "Grizzly Fate",
    "set": "mh3"
  },
  {
    "id": "c35_owlbear",
    "name": "Owlbear",
    "set": "clb"
  },
  {
    "id": "c35_owlbear_cub",
    "name": "Owlbear Cub",
    "set": "clb"
  },
  {
    "id": "c35_hollow_scavenger",
    "name": "Earth Kingdom General",
    "set": "tla"
  },
  {
    "id": "c35_surrak_hunt",
    "name": "Surrak, the Hunt Caller",
    "set": "fdn"
  },
  {
    "id": "c35_words_of_wilding",
    "name": "Words of Wilding",
    "set": "ons"
  },
  {
    "id": "c35_bearscape",
    "name": "Bearscape",
    "set": "sld"
  },
  {
    "id": "c35_honey_mammoth",
    "name": "Beorn, Reluctant Host // Till and Tend",
    "set": "hob"
  },
  {
    "id": "c35_ashling_flame",
    "name": "Ashling, Flame Dancer",
    "set": "mh3"
  },
  {
    "id": "c35_kindred_summons",
    "name": "Kindred Summons",
    "set": "ecc"
  },
  {
    "id": "c35_semblance_anvil",
    "name": "Semblance Anvil",
    "set": "som"
  },
  {
    "id": "c35_omnath_rage",
    "name": "Omnath, Locus of Rage",
    "set": "znc"
  },
  {
    "id": "c35_omnath_roil",
    "name": "Omnath, Locus of the Roil",
    "set": "m20"
  },
  {
    "id": "c35_horde_notions",
    "name": "Horde of Notions",
    "set": "mm2"
  },
  {
    "id": "c35_risen_reef",
    "name": "Risen Reef",
    "set": "m20"
  },
  {
    "id": "c35_mulldrifter",
    "name": "Mulldrifter",
    "set": "fdn"
  },
  {
    "id": "c35_shriekmaw",
    "name": "Shriekmaw",
    "set": "mkc"
  },
  {
    "id": "c35_ingot_chewer",
    "name": "Ingot Chewer",
    "set": "uma"
  },
  {
    "id": "c35_foundation_breaker",
    "name": "Foundation Breaker",
    "set": "mh2"
  },
  {
    "id": "c35_ashling_pilgrim",
    "name": "Ashling the Pilgrim",
    "set": "cmm"
  },
  {
    "id": "c35_spitebellows",
    "name": "Spitebellows",
    "set": "cmm"
  },
  {
    "id": "c35_nova_chaser",
    "name": "Elemental Spectacle",
    "set": "ecc"
  },
  {
    "id": "c35_flamekin_harbinger",
    "name": "Flamekin Harbinger",
    "set": "lrw"
  },
  {
    "id": "c35_soul_harvest",
    "name": "Soul of the Harvest",
    "set": "fdn"
  },
  {
    "id": "c35_bane_progress",
    "name": "Primal Beyond",
    "set": "ecc"
  },
  {
    "id": "c35_animar",
    "name": "Animar, Soul of Elements",
    "set": "2x2"
  },
  {
    "id": "c35_chandra_acolyte",
    "name": "Chandra, Acolyte of Flame",
    "set": "m20"
  },
  {
    "id": "c35_heralds_horn_e",
    "name": "Herald's Horn",
    "set": "lcc"
  },
  {
    "id": "c35_chromatic_lantern",
    "name": "Chromatic Lantern",
    "set": "fdn"
  },
  {
    "id": "c35_flamekin_bladewhirl",
    "name": "Flamekin Bladewhirl",
    "set": "lrw"
  },
  {
    "id": "c35_ceaseless_searblades",
    "name": "Ashling, Rekindled // Ashling, Rimebound",
    "set": "ecl"
  },
  {
    "id": "c35_inner_flame_igniter",
    "name": "Prismabasher",
    "set": "ecl"
  },
  {
    "id": "c35_ball_lightning",
    "name": "Sunderflock",
    "set": "ecl"
  },
  {
    "id": "c35_soulbright_flamekin",
    "name": "Soulbright Flamekin",
    "set": "a25"
  },
  {
    "id": "c35_thranduil",
    "name": "Thranduil, Sindarin Liege // Silvan Rally",
    "set": "hob"
  },
  {
    "id": "c35_eladamri_korv",
    "name": "Eladamri, Korvecdal",
    "set": "mh3"
  },
  {
    "id": "c35_tyvar_pummeler",
    "name": "Tyvar, the Pummeler",
    "set": "dsk"
  },
  {
    "id": "c35_finale_devastation",
    "name": "Finale of Devastation",
    "set": "cmm"
  },
  {
    "id": "c35_galadriel_gift",
    "name": "Galadriel, Gift-Giver",
    "set": "ltr"
  },
  {
    "id": "c35_legolas_master",
    "name": "Legolas, Master Archer",
    "set": "ltr"
  },
  {
    "id": "c35_celeborn_wise",
    "name": "Celeborn the Wise",
    "set": "ltr"
  },
  {
    "id": "c35_elven_chorus",
    "name": "Elven Chorus",
    "set": "ltr"
  },
  {
    "id": "c35_elvish_archdruid",
    "name": "Elvish Archdruid",
    "set": "fdn"
  },
  {
    "id": "c35_dionus",
    "name": "Dionus, Elvish Archdruid",
    "set": "fdn"
  },
  {
    "id": "c35_marwyn",
    "name": "Marwyn, the Nurturer",
    "set": "j25"
  },
  {
    "id": "c35_priest_titania",
    "name": "Priest of Titania",
    "set": "mh3"
  },
  {
    "id": "c35_wirewood_symbiote",
    "name": "Wirewood Symbiote",
    "set": "mh3"
  },
  {
    "id": "c35_ezuri_renegade",
    "name": "Ezuri, Renegade Leader",
    "set": "cmm"
  },
  {
    "id": "c35_leaf_crowned",
    "name": "Leaf-Crowned Visionary",
    "set": "dmu"
  },
  {
    "id": "c35_elvish_regrower",
    "name": "Elvish Regrower",
    "set": "fdn"
  },
  {
    "id": "c35_llanowar_visionary",
    "name": "Llanowar Visionary",
    "set": "fdn"
  },
  {
    "id": "c35_mirkwood_spider",
    "name": "Mirkwood Spider",
    "set": "ltr"
  },
  {
    "id": "c35_lothlorien_lookout",
    "name": "Lothlórien Lookout",
    "set": "ltr"
  },
  {
    "id": "c35_mirrormere_guard",
    "name": "Mirrormere Guardian",
    "set": "ltr"
  },
  {
    "id": "c35_galadhrim_guide",
    "name": "Mirkwood Nurturer",
    "set": "hob"
  },
  {
    "id": "c35_chance_met_elves",
    "name": "Eclipsed Elf",
    "set": "ecl"
  },
  {
    "id": "c35_wose_pathfinder",
    "name": "Wose Pathfinder",
    "set": "ltr"
  },
  {
    "id": "c35_galadhrim_bow",
    "name": "Galadhrim Bow",
    "set": "ltr"
  },
  {
    "id": "c35_growing_rites",
    "name": "Growing Rites of Itlimoc",
    "set": "lci"
  },
  {
    "id": "c35_galadhrim_ambush",
    "name": "Galadhrim Ambush",
    "set": "ltc"
  },
  {
    "id": "c35_haldir_lorien",
    "name": "Haldir, Lórien Lieutenant",
    "set": "ltc"
  },
  {
    "id": "c35_elrond_master",
    "name": "Elrond, Master of Healing",
    "set": "ltr"
  },
  {
    "id": "c35_elven_farsight",
    "name": "Elven Farsight",
    "set": "ltr"
  },
  {
    "id": "c35_delney",
    "name": "Delney, Streetwise Lookout",
    "set": "mkm"
  },
  {
    "id": "c35_recruiter_guard",
    "name": "Recruiter of the Guard",
    "set": "mh3"
  },
  {
    "id": "c35_boromir_warden",
    "name": "Boromir, Warden of the Tower",
    "set": "ltr"
  },
  {
    "id": "c35_faramir_ithilien",
    "name": "Faramir, Prince of Ithilien",
    "set": "ltr"
  },
  {
    "id": "c35_faramir_field",
    "name": "Faramir, Field Commander",
    "set": "ltr"
  },
  {
    "id": "c35_faramir_steward",
    "name": "Faramir, Steward of Gondor",
    "set": "ltc"
  },
  {
    "id": "c35_prince_imrahil",
    "name": "Prince Imrahil the Fair",
    "set": "ltr"
  },
  {
    "id": "c35_eowyn_rohan",
    "name": "Éowyn, Lady of Rohan",
    "set": "ltr"
  },
  {
    "id": "c35_denethor_stone",
    "name": "Denethor, Stone Seer",
    "set": "ltc"
  },
  {
    "id": "c35_lossarnach_captain",
    "name": "Lossarnach Captain",
    "set": "ltc"
  },
  {
    "id": "c35_horn_of_gondor",
    "name": "Horn of Gondor",
    "set": "ltr"
  },
  {
    "id": "c35_wojek_investigator",
    "name": "Wojek Investigator",
    "set": "mkm"
  },
  {
    "id": "c35_lavinia_foil",
    "name": "Lavinia, Foil to Conspiracy",
    "set": "mkm"
  },
  {
    "id": "c35_novice_inspector",
    "name": "Novice Inspector",
    "set": "mkm"
  },
  {
    "id": "c35_malcolm_alluring",
    "name": "Malcolm, Alluring Scoundrel",
    "set": "lci"
  },
  {
    "id": "c35_kitesail_larcenist",
    "name": "Kitesail Larcenist",
    "set": "lci"
  },
  {
    "id": "c35_abuelo_echo",
    "name": "Abuelo, Ancestral Echo",
    "set": "lci"
  },
  {
    "id": "c35_toby_beastie",
    "name": "Suki, Courageous Rescuer",
    "set": "tla"
  },
  {
    "id": "c35_knights_dol_amroth",
    "name": "Knights of Dol Amroth",
    "set": "ltr"
  },
  {
    "id": "c35_protector_gondor",
    "name": "Protector of Gondor",
    "set": "ltr"
  },
  {
    "id": "c35_soldier_grey_host",
    "name": "Soldier of the Grey Host",
    "set": "ltr"
  },
  {
    "id": "c35_errand_rider",
    "name": "Errand-Rider of Gondor",
    "set": "ltr"
  },
  {
    "id": "c35_esquire_king",
    "name": "Lake-town",
    "set": "hob"
  },
  {
    "id": "c35_westfold_rider",
    "name": "Lake-town Lookout",
    "set": "hob"
  },
  {
    "id": "c35_resolute_reinf",
    "name": "Resolute Reinforcements",
    "set": "fdn"
  },
  {
    "id": "c35_no_more_lies",
    "name": "No More Lies",
    "set": "mkm"
  },
  {
    "id": "c35_dovins_veto",
    "name": "Dovin's Veto",
    "set": "rvr"
  },
  {
    "id": "c35_supreme_verdict",
    "name": "Supreme Verdict",
    "set": "rvr"
  },
  {
    "id": "c35_thraben_charm",
    "name": "Thraben Charm",
    "set": "mh3"
  },
  {
    "id": "c35_greymond_human",
    "name": "Greymond, Avacyn's Stalwart",
    "set": "slx"
  },
  {
    "id": "c35_krenko_mob_boss",
    "name": "Krenko, Mob Boss",
    "set": "fdn"
  },
  {
    "id": "c35_agathas_cauldron",
    "name": "Agatha's Soul Cauldron",
    "set": "woe"
  },
  {
    "id": "c35_sting_dagger",
    "name": "Sting, the Glinting Dagger",
    "set": "ltr"
  },
  {
    "id": "c35_muxus",
    "name": "Muxus, Goblin Grandee",
    "set": "jmp"
  },
  {
    "id": "c35_krenko_baron",
    "name": "Krenko, Baron of Tin Street",
    "set": "mkm"
  },
  {
    "id": "c35_krenko_kingpin",
    "name": "Krenko, Tin Street Kingpin",
    "set": "fdn"
  },
  {
    "id": "c35_howlsquad_heavy",
    "name": "Howlsquad Heavy",
    "set": "dft"
  },
  {
    "id": "c35_pashalik_mons",
    "name": "Pashalik Mons",
    "set": "dmr"
  },
  {
    "id": "c35_goblin_trashmaster",
    "name": "Goblin Trashmaster",
    "set": "fdn"
  },
  {
    "id": "c35_rundvelt_horde",
    "name": "Rundvelt Hordemaster",
    "set": "dmu"
  },
  {
    "id": "c35_hobgoblin_bandit",
    "name": "Hobgoblin Bandit Lord",
    "set": "afr"
  },
  {
    "id": "c35_conspicuous_snoop",
    "name": "Conspicuous Snoop",
    "set": "m21"
  },
  {
    "id": "c35_goblin_piledriver",
    "name": "Goblin Piledriver",
    "set": "fdn"
  },
  {
    "id": "c35_legion_warboss",
    "name": "Legion Warboss",
    "set": "fdn"
  },
  {
    "id": "c35_goblin_king",
    "name": "Goblin King",
    "set": "fdn"
  },
  {
    "id": "c35_goblin_matron",
    "name": "General Kreat, the Boltbringer",
    "set": "j25"
  },
  {
    "id": "c35_skirk_prospector",
    "name": "Skirk Prospector",
    "set": "dmr"
  },
  {
    "id": "c35_witty_roastmaster",
    "name": "Witty Roastmaster",
    "set": "snc"
  },
  {
    "id": "c35_impact_tremors",
    "name": "Impact Tremors",
    "set": "fdn"
  },
  {
    "id": "c35_goblin_bombardment",
    "name": "Goblin Bombardment",
    "set": "wot"
  },
  {
    "id": "c35_thousand_year_elixir",
    "name": "Thousand-Year Elixir",
    "set": "c21"
  },
  {
    "id": "c35_krenkos_command",
    "name": "Krenko's Command",
    "set": "fdn"
  },
  {
    "id": "c35_hordeling_outburst",
    "name": "Hordeling Outburst",
    "set": "fdn"
  },
  {
    "id": "c35_mogg_war_marshal",
    "name": "Mogg War Marshal",
    "set": "dmr"
  },
  {
    "id": "c35_brightstone_ritual",
    "name": "Brightstone Ritual",
    "set": "ons"
  },
  {
    "id": "c35_battle_hymn",
    "name": "Battle Hymn",
    "set": "avr"
  },
  {
    "id": "c35_torch_courier",
    "name": "Torch Courier",
    "set": "fdn"
  },
  {
    "id": "c35_foundry_street",
    "name": "Foundry Street Denizen",
    "set": "fdn"
  },
  {
    "id": "c35_cacophony_scamp",
    "name": "Cacophony Scamp",
    "set": "one"
  },
  {
    "id": "c35_goblin_grenade",
    "name": "Goblin Grenade",
    "set": "fdn"
  },
  {
    "id": "c35_goblin_motivator",
    "name": "Goblin Motivator",
    "set": "fdn"
  }
]

HEADERS = {"User-Agent": "ManaRogueArtDownloader/0.2.35 (local personal build)"}

def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))

def find_art_url(name, pref_set):
    if pref_set:
        try:
            q = urllib.parse.urlencode({"exact": name, "set": pref_set})
            data = fetch_json(f"https://api.scryfall.com/cards/named?{q}")
            iu = data.get("image_uris") or (data.get("card_faces", [{}])[0].get("image_uris"))
            if iu and iu.get("art_crop"):
                return iu["art_crop"]
        except Exception:
            pass
    try:
        q = urllib.parse.urlencode({"fuzzy": name})
        data = fetch_json(f"https://api.scryfall.com/cards/named?{q}")
        iu = data.get("image_uris") or (data.get("card_faces", [{}])[0].get("image_uris"))
        if iu and iu.get("art_crop"):
            return iu["art_crop"]
    except Exception:
        return None
    return None

def main():
    ok, fail = 0, []
    for idx, item in enumerate(CARDS, 1):
        cid, name, pset = item["id"], item["name"], item["set"]
        out = OUT_DIR / f"{cid}.webp"
        art_url = find_art_url(name, pset)
        if not art_url:
            print(f"[{idx}/{len(CARDS)}] SIN RESULTADO: {name} ({cid})")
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
            print(f"[{idx}/{len(CARDS)}] OK: {name} -> {out.name}")
        except Exception as exc:
            print(f"[{idx}/{len(CARDS)}] ERROR {name}: {exc}")
            fail.append(name)
        time.sleep(0.11)
    print(f"\nCompletado: {ok}/{len(CARDS)} artes descargados. Fallidos: {len(fail)}")
    if fail:
        print("Pendientes:", ", ".join(fail))

if __name__ == "__main__":
    main()
