#!/usr/bin/env python3
"""Importa imágenes completas y datos; solo publica cartas con reglas soportadas.
Python 3 + curl. Ejemplos en INCORPORAR-CARTAS.md. No usa IA para adivinar reglas.
"""
import argparse,copy,json,re,shutil,subprocess,sys,time,urllib.parse
from pathlib import Path

COLORS=str.maketrans('WUBRG','SMNFV')
TYPES={'Creature':'creature','Land':'land','Enchantment':'enchantment','Artifact':'artifact','Instant':'instant','Sorcery':'sorcery'}
SUB={'Dinosaur':'Dinosaurio','Zombie':'Zombi','Rabbit':'Conejo','Human':'Humano','Druid':'Druida','Elf':'Elfo','Soldier':'Soldado','Warrior':'Guerrero','Wizard':'Mago','Bird':'Ave','Wolf':'Lobo','Bear':'Oso','Goblin':'Trasgo','Plant':'Planta','Cleric':'Clérigo','Noble':'Noble','Egg':'Huevo'}
KW={'flying':'flying','reach':'reach','haste':'haste','trample':'trample','vigilance':'vigilance','lifelink':'lifelink','deathtouch':'deathtouch','first strike':'first','defender':'defender','menace':'menace','double strike':'double','flash':'flash','indestructible':'indestructible','hexproof':'hexproof'}
OPS=set('dmg gain lose drain draw discard mill destroy bounce pump ctr token summon conjure fight raise reanim look ramp tap edict basic_search discover pantlaza ancestry itzquinth exile_link evolve archghoul undying endless_ranks grimgrin_attack necro_copy monarch_return col b1'.split())
RULE_FIELDS=set('kw tx etb dies atk hit upkeep end allyEtb allyDies allyHit onCast st less tg tapped noUntap activated activatedLabel forage dinosaurMana minCombatLands legendary horde monarch afflict landTypes tainted painland tappedUnlessBasics tappedUnlessTypes basic el p t col hybridCost cardTypes b1 changeling mythic'.split())

def read(path,default):return json.loads(path.read_text())if path.exists()else default

def parse_line(line):
    line=line.strip()
    if not line or line.startswith(('#','//')):return None
    m=re.fullmatch(r'(?:(\d+)\s+)?(.+?)(?:\s+\(([A-Za-z0-9]+)\)\s+(\S+))?(?:\s+(\*F\*))?',line)
    if not m:raise ValueError('No se reconoce la línea: '+line)
    qty,name,st,num,foil=m.groups();return dict(qty=int(qty or 1),name=name.strip(),set=st.lower()if st else None,number=num,foil=bool(foil))

def curl(url,dest=None):
    cmd=['curl','-fsSL','--retry','2','--max-time','40',url]
    if dest:cmd+=['-o',str(dest)]
    out=subprocess.run(cmd,capture_output=True)
    if out.returncode:raise ValueError('No se pudo descargar '+url.split('?')[0])
    return out.stdout

def fetch_card(spec):
    num=(spec.get('number')or'').replace('★','')
    if spec.get('set')and num:
        try:
            card=json.loads(curl('https://api.scryfall.com/cards/'+urllib.parse.quote(spec['set'])+'/'+urllib.parse.quote(num,safe='')))
            if card.get('name','').casefold()==spec['name'].casefold():return card
        except ValueError:pass
    q={'exact':spec['name']}
    if spec.get('set'):q['set']=spec['set']
    card=json.loads(curl('https://api.scryfall.com/cards/named?'+urllib.parse.urlencode(q)))
    if card.get('name','').casefold()!=spec['name'].casefold():raise ValueError('Nombre de carta distinto al solicitado')
    if num and not re.sub(r'[★s]$','',str(card.get('collector_number','')))==re.sub(r'[★s]$','',num):raise ValueError('No se encontró la impresión exacta; revisa edición y número de '+spec['name'])
    return card

def strip_reminder(s):
    while '('in s:
        after=re.sub(r'\([^()]*\)','',s)
        if after==s:break
        s=after
    return s.strip()

def metadata(c,face):
    line=c.get('type_line','');left,*right=line.split(' — ')
    typ=next((TYPES[t]for t in ['Creature','Land','Enchantment','Artifact','Instant','Sorcery']if t in left),None)
    cost=c.get('mana_cost','').replace('{','').replace('}','').translate(COLORS)
    d=dict(name=c['name'],type=typ,cost=cost,el=''.join(c.get('colors',[])).translate(COLORS),r={'common':1,'uncommon':2,'rare':3,'mythic':3}.get(c.get('rarity'),1),**({'mythic':True} if c.get('rarity')=='mythic' else {}),g='🃏',faceImage=face,faceKind='official',img=face,oracle=c.get('oracle_text',''),tx=c.get('oracle_text',''),artist=c.get('artist',''),printing=dict(set=c.get('set','').upper(),number=c.get('collector_number',''),foil=False))
    d['cardTypes']=[TYPES[t] for t in left.split() if t in TYPES]
    if 'Legendary'in left:d['legendary']=True
    if right:d['types']=[SUB.get(x,x)for x in right[0].split()];d['sub']=' '.join(d['types'])
    if typ=='creature':
        for k,f in [('p','power'),('t','toughness')]:
            try:d[k]=int(c[f])
            except(ValueError,KeyError):pass
    return d

def automatic(d,c):
    if d['type']not in TYPES.values():return 'Tipo de carta todavía no soportado.'
    if not re.fullmatch(r'\d*[SMNFV]*',d['cost']):return 'El coste tiene símbolos que requieren reglas adicionales.'
    if d['type']=='land'and c.get('type_line','').startswith('Basic Land'):
        names={'Plains':'S','Island':'M','Swamp':'N','Mountain':'F','Forest':'V'};name=c['name']
        if name in names:d.update(basic=True,el=names[name],r=0,landTypes=[name]);return None
    if d['type']=='creature'and isinstance(d.get('p'),int)and isinstance(d.get('t'),int):
        text=strip_reminder(c.get('oracle_text','')).lower().strip(' .\n')
        bits=[x.strip()for x in re.split(r'[,\n]',text)if x.strip()]
        if all(x in KW for x in bits):d['kw']=[KW[x]for x in bits];return None
    return 'Imagen y datos listos; faltan reglas. Usa --reuse o --rules.'

def validate_rules(d):
    for key in ['fx','etb','dies','atk','hit','upkeep','end']:
        for op in d.get(key,[]):
            if op.get('k')not in OPS:raise ValueError('Operación no soportada: '+str(op.get('k')))
    for key in ['allyEtb','allyDies','allyHit','onCast']:
        for op in d.get(key,{}).get('ops',[]):
            if op.get('k')not in OPS:raise ValueError('Operación no soportada: '+str(op.get('k')))
    if d.get('type')in('instant','sorcery')and not d.get('fx'):raise ValueError('Un instantáneo/conjuro necesita fx')
    if d.get('type')=='creature'and not all(isinstance(d.get(k),int)for k in ['p','t']):raise ValueError('Fuerza/resistencia variable requiere programación')

def emit(root,db):
    lines=['/* Generado por tools/importar_cartas.py. Solo las cartas ready se añaden al juego. */',"(function(MR){'use strict';"]
    drafts=[]
    for row in db['cards']:
        if row['status']!='ready':drafts.append(dict(id=row['id'],name=row['card']['name'],reason=row['reason']));continue
        d=copy.deepcopy(row['card']);cid=d.pop('id');name=d.pop('name');typ=d.pop('type');cost=d.pop('cost')
        lines.append('MR.add.card('+','.join(json.dumps(x,ensure_ascii=False)for x in [cid,name,typ,cost,d])+');')
        for pack in row.get('packs',[]):
            group='rare'if d.get('r',1)>=2 else'common'
            lines.append("if(MR.PACKS["+json.dumps(pack)+"]){const p=MR.PACKS["+json.dumps(pack)+"];p."+group+"=p."+group+"||[];if(!p."+group+".includes("+json.dumps(cid)+"))p."+group+".push("+json.dumps(cid)+");}")
    lines+=['MR.IMPORT_DRAFTS='+json.dumps(drafts,ensure_ascii=False)+';',"})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);"]
    (root/'assets/content').mkdir(parents=True,exist_ok=True);(root/'assets/data').mkdir(parents=True,exist_ok=True)
    (root/'assets/data/imported-cards.json').write_text(json.dumps(db,ensure_ascii=False,indent=2)+'\n')
    (root/'assets/content/importadas.js').write_text('\n'.join(lines)+'\n')

def main(argv=None):
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('cards',nargs='*');ap.add_argument('--list',type=Path);ap.add_argument('--project',type=Path,default=Path(__file__).resolve().parents[1]);ap.add_argument('--reuse');ap.add_argument('--rules',type=Path);ap.add_argument('--pack',action='append',default=[]);ap.add_argument('--image',type=Path);ap.add_argument('--offline-json',type=Path);ap.add_argument('--local-data',type=Path);ap.add_argument('--force',action='store_true');args=ap.parse_args(argv)
    root=args.project.resolve();base=read(root/'assets/data/catalog-base.json',[]);db=read(root/'assets/data/imported-cards.json',dict(schema=1,cards=[]));official=read(root/'assets/art/cards/manifest-official.json',[])
    seen_official={c.get('scryfall_id')for c in official}
    for mf in (root/'assets/art/cards').glob('**/manifest.json'):
        for entry in read(mf,[]):
            if entry.get('scryfall_id') and entry['scryfall_id'] not in seen_official:official.append(entry);seen_official.add(entry['scryfall_id'])
    pack_ids=read(root/'assets/data/pack-ids.json',[])
    if (root/'tests/load.cjs').exists() and shutil.which('node'):
        query="const m=require(process.cwd()+'/tests/load.cjs');process.stdout.write(JSON.stringify({cards:Object.values(m.CARDS),packs:Object.keys(m.PACKS)}));"
        live=subprocess.run(['node','-e',query],cwd=root,capture_output=True,text=True)
        if live.returncode:raise ValueError('No se pudo leer el catálogo actual: '+live.stderr)
        current=json.loads(live.stdout);base=current['cards'];pack_ids=current['packs']
    base_by_id={c['id']:c for c in base}
    for row in db['cards']:
        if row['status']=='ready':base_by_id[row['id']]=row['card']
    base=list(base_by_id.values())
    lines=args.cards+(args.list.read_text().splitlines()if args.list else[]);specs=[p for p in map(parse_line,lines)if p];rules=read(args.rules,{})if args.rules else{};offline=read(args.offline_json,None)if args.offline_json else None
    if args.local_data:specs=[dict(qty=1,name=read(args.local_data,{})['name'])]
    if not specs:ap.error('Indica una carta, --list o --local-data')
    if args.image and len(specs)!=1:ap.error('--image admite una sola carta')
    if args.reuse and not any(c['id']==args.reuse for c in base):ap.error('No existe el id --reuse')
    if args.pack:
        available=set(pack_ids)
        for p in args.pack:
            if p not in available:raise ValueError('Sobre desconocido: '+p)
    results=[]
    for spec in specs:
        local=read(args.local_data,{})if args.local_data else None
        c=(offline if isinstance(offline,dict)else next(x for x in offline if x['name'].casefold()==spec['name'].casefold()))if offline else (None if local else fetch_card(spec))
        existing=next((x for x in official if c and x.get('scryfall_id')==c.get('id')),None)
        if existing:results.append(dict(id=existing['id'],name=spec['name'],quantity=spec['qty'],status='already_present'));continue
        cid=(local.get('id')if local else None)or'imp_'+re.sub('[^a-z0-9_]+','_',str(c.get('set',''))+'_'+str(c.get('collector_number','')).lower())
        if not re.fullmatch('[a-z0-9_]+',cid):raise ValueError('ID inválido')
        old=next((x for x in db['cards']if x['id']==cid),None)
        if old and not args.force:results.append(dict(id=cid,name=spec['name'],quantity=spec['qty'],status=old['status'],reason='Ya importada; usa --force para actualizar.'));continue
        if any(x['id']==cid for x in base) and not old:raise ValueError('El ID ya pertenece al catálogo base')
        uri=(c or{}).get('image_uris',{}).get('large');ext=(args.image.suffix.lower()if args.image else'.jpg');face='art/cards/imported/'+cid+ext;dest=root/'assets'/face
        if not args.image and not uri:raise ValueError('La carta necesita imagen completa; este importador no integra aún cartas con varias caras')
        dest.parent.mkdir(parents=True,exist_ok=True)
        if args.image:
            if not args.image.is_file():raise ValueError('No existe la imagen local')
            if ext not in('.png','.jpg','.jpeg','.webp'):raise ValueError('Imagen no compatible')
            if args.image.resolve()!=dest.resolve():shutil.copy2(args.image,dest)
        elif not dest.exists()or args.force:dest.write_bytes(curl(uri))
        d=copy.deepcopy(local)if local else metadata(c,face);d.update(id=cid,faceImage=face,faceKind=local.get('faceKind','local')if local else'official');d.setdefault('g','🃏');d.setdefault('r',1);d.setdefault('el',''.join(dict.fromkeys(re.sub('[0-9]','',d.get('cost','')))));d.setdefault('tx','')
        if spec.get('foil')and d.get('printing'):d['printing']['foil']=True
        reuse=next((x for x in base if x['id']==args.reuse),None)if args.reuse else next((x for x in base if x['name'].casefold()==spec['name'].casefold()and x.get('oracle')),None)
        override=rules.get(spec['name'],rules if any(k in RULE_FIELDS or k=='fx'for k in rules)else{})
        reason=None
        if reuse:
            if reuse['type']!=d.get('type')or reuse.get('cost','')!=d.get('cost',''):raise ValueError('--reuse exige el mismo tipo y coste; usa --rules para adaptar habilidades')
            for k,v in reuse.items():
                if (k in RULE_FIELDS or k=='fx') and k not in {'p','t','legendary','basic','cardTypes'} and (k != 'el' or d.get('type') == 'land'):d[k]=copy.deepcopy(v)
        elif local:reason=None
        else:reason=automatic(d,c)
        if override:
            for k,v in override.items():
                if k not in RULE_FIELDS|{'fx'}:raise ValueError('Campo no permitido en --rules: '+k)
                d[k]=v
            reason=None
        if d.get('type')not in TYPES.values():reason='Tipo no soportado: '+str(d.get('type'))
        if not re.fullmatch(r'\d*[SMNFV]*',d.get('cost','')):reason='Coste no soportado: '+d.get('cost','')
        if not reason:validate_rules(d)
        if not reason and d.get('basic') and args.pack:raise ValueError('Las básicas son gratuitas: no se añaden a sobres')
        row=dict(id=cid,status='needs_rules'if reason else'ready',reason=reason,card=d,packs=args.pack or(old or{}).get('packs',[]),source=(c or{}).get('scryfall_uri','imagen local'))
        db['cards']=[x for x in db['cards']if x['id']!=cid]+[row];results.append(dict(id=cid,name=d['name'],quantity=spec['qty'],status=row['status'],reason=reason))
        if not local and not offline:time.sleep(.12)
    target=root/'assets/data/imported-cards.json';js=root/'assets/content/importadas.js'
    previous=[(p,p.read_bytes()if p.exists()else None)for p in [target,js]]
    emit(root,db)
    checker=root/'tools/validar.cjs'
    if checker.exists() and shutil.which('node'):
        check=subprocess.run(['node',str(checker)],capture_output=True,text=True,cwd=root)
        if check.returncode:
            for p,oldbytes in previous:
                if oldbytes is None:p.unlink(missing_ok=True)
                else:p.write_bytes(oldbytes)
            raise ValueError('Se revierte el registro porque no pasa el validador: '+check.stdout+check.stderr)
    print(json.dumps(dict(results=results,registered=sum(x['status']=='ready'for x in db['cards']),pending=sum(x['status']!='ready'for x in db['cards'])),ensure_ascii=False,indent=2));return 0

if __name__=='__main__':
    try:sys.exit(main())
    except(ValueError,KeyError,StopIteration,OSError,json.JSONDecodeError)as e:print('Error: '+str(e),file=sys.stderr);sys.exit(1)
