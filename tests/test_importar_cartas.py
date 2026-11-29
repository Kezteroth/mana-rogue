import importlib.util,json,tempfile,unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('import_cards',ROOT/'tools/importar_cartas.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class ImportTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name);(self.root/'assets/data').mkdir(parents=True);(self.root/'assets/data/catalog-base.json').write_text((ROOT/'assets/data/catalog-base.json').read_text());(self.root/'assets/data/pack-ids.json').write_text('["pk_mono_V","pk_mono_F"]');self.image=ROOT/'assets/art/cards/mtg_forest.jpg'
 def tearDown(self):self.temp.cleanup()
 def metadata(self,**changes):
  d=dict(id='fixture-card',name='Fixture Bear',set='tst',collector_number='1',type_line='Creature — Bear',mana_cost='{1}{G}',colors=['G'],power='2',toughness='2',rarity='common',oracle_text='',artist='Fixture',scryfall_uri='https://example.invalid/test');d.update(changes);return d
 def run_import(self,card=None,extra=None):
  card=card or self.metadata();p=self.root/'oracle.json';p.write_text(json.dumps(card));buf=StringIO()
  with redirect_stdout(buf):mod.main([card['name'],'--project',str(self.root),'--offline-json',str(p),'--image',str(self.image)]+(extra or[]))
  return json.loads(buf.getvalue())
 def database(self):return json.loads((self.root/'assets/data/imported-cards.json').read_text())
 def test_parse_exact_list_and_foil(self):
  self.assertEqual(mod.parse_line('4 Forest (LTR) 270'),dict(qty=4,name='Forest',set='ltr',number='270',foil=False));self.assertTrue(mod.parse_line('1 Headless Rider (PVOW) 118★ *F*')['foil']);self.assertIsNone(mod.parse_line('# comment'))
 def test_vanilla_ready_and_pack_without_editing_ui(self):
  result=self.run_import(extra=['--pack','pk_mono_V']);self.assertEqual(result['registered'],1);row=self.database()['cards'][0];self.assertEqual(row['card']['cost'],'1V');self.assertEqual(row['card']['p'],2);self.assertTrue((self.root/'assets'/row['card']['faceImage']).exists());js=(self.root/'assets/content/importadas.js').read_text();self.assertIn('MR.add.card',js);self.assertIn('pk_mono_V',js)
 def test_artifact_creature_keeps_both_types(self):
  result=self.run_import(self.metadata(type_line='Artifact Creature — Construct'))
  self.assertEqual(result['registered'],1)
  card=self.database()['cards'][0]['card']
  self.assertEqual(card['type'],'creature')
  self.assertEqual(card['cardTypes'],['artifact','creature'])
 def test_unknown_ability_is_saved_but_not_registered(self):
  result=self.run_import(self.metadata(oracle_text='Draw seven cards at the beginning of every phase.'));self.assertEqual(result['pending'],1);self.assertEqual(self.database()['cards'][0]['status'],'needs_rules');self.assertNotIn('MR.add.card(', (self.root/'assets/content/importadas.js').read_text())
 def test_known_keywords_only_are_ready(self):
  self.run_import(self.metadata(oracle_text='Flying, vigilance (Attacking doesn’t cause this creature to tap.)'));self.assertEqual(self.database()['cards'][0]['card']['kw'],['flying','vigilance'])
 def test_reuse_copies_rules_for_matching_type_and_cost(self):
  result=self.run_import(self.metadata(name='Shock Fixture',type_line='Instant',mana_cost='{R}',colors=['R'],oracle_text='Deal 2 damage to any target.'),['--reuse','b2_rojo_10','--pack','pk_mono_F']);self.assertEqual(result['registered'],1);d=self.database()['cards'][0]['card'];self.assertEqual(d['fx'],[dict(k='dmg',n=2,w='t')]);self.assertEqual(d['tg'],'any')
 def test_duplicate_does_not_overwrite_rules_without_force(self):
  self.run_import();before=(self.root/'assets/content/importadas.js').read_text();self.run_import(self.metadata(power='99'));self.assertEqual(self.database()['cards'][0]['card']['p'],2);self.assertEqual((self.root/'assets/content/importadas.js').read_text(),before)
 def test_unsupported_rules_fail_and_local_image_import_is_direct(self):
  self.run_import();before=(self.root/'assets/data/imported-cards.json').read_text();rules=self.root/'rules.json';rules.write_text('{"etb":[{"k":"unsupported"}]}')
  with self.assertRaises(ValueError):self.run_import(extra=['--rules',str(rules),'--force'])
  self.assertEqual((self.root/'assets/data/imported-cards.json').read_text(),before)
  local=self.root/'local.json';local.write_text(json.dumps(dict(id='my_artifact',name='Artifact Test',type='artifact',cost='1',tx='',r=1)))
  with redirect_stdout(StringIO()):mod.main(['--project',str(self.root),'--local-data',str(local),'--image',str(self.image)])
  self.assertEqual(self.database()['cards'][-1]['status'],'ready')
if __name__=='__main__':unittest.main()
