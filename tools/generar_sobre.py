#!/usr/bin/env python3
"""Generador único de sobres de expansión (B2, B3, …).

    python3 tools/generar_sobre.py B3                 # lee B3-ESPECIFICACION.txt (y B3-FICHAS.txt si existe)
    python3 tools/generar_sobre.py B3 otra-lista.txt  # o la lista indicada

Qué hace:
  · assets/content/<code>.js            cartas (id <code>_<color>_NN, nombre provisional, coste, tipos, rareza, texto)
                                        y el sobre pk_<code> (5 comunes + 2 poco comunes + 1 rara/mítica). No editar.
  · assets/art/cards/<code>/*.svg       imagen provisional neutra por carta y por ficha.
  · assets/content/<code>-rules.js      SOLO si no existe: plantilla con una entrada {todo:'texto'} por carta.
                                        Ahí se escriben las reglas (ver GUIA-INCORPORACION.md §24); al terminar una
                                        carta se borra su todo. Las cartas con todo cuentan como pendientes.
  · assets/index.html                   añade los <script> del sobre si faltan.

Formato de cada línea de la lista (igual que B2-ESPECIFICACION.txt):
    Azul 05 B3 | 1U | Común | Criatura — Hada Mago 1/1. Vuela. Cuando entra, adivina 1.
Rarezas: Común, Poco común, Rara, Mítica. Coste: números y W U B R G (X permitido).
Fichas (opcional, <code>-FICHAS.txt):   b3t_espiritu | Espíritu | Ficha de criatura — Espíritu | Vuela. | 1/1 | W | flying
    Las dos últimas columnas (color W U B R G y palabras clave del motor separadas por comas) son opcionales: si están,
    la ficha se define sola en <code>.js; si no, solo se genera su imagen y se define en el archivo de reglas.
"""
import json, re, sys, textwrap, unicodedata
from collections import Counter
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
if len(sys.argv) < 2: sys.exit(__doc__)
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
OPTS = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
CODE = ARGS[0].upper(); LOW = CODE.lower()
SPEC = Path(ARGS[1]) if len(ARGS) > 1 else ROOT / f'{CODE}-ESPECIFICACION.txt'
CHARACTER = OPTS.get('personaje')   # sobre de personaje: --personaje=c1_024 (id de la carta del personaje)
FICHAS = ROOT / f'{CODE}-FICHAS.txt'
COL = {'W': 'S', 'U': 'M', 'B': 'N', 'R': 'F', 'G': 'V'}
RAR = {'común': (1, False), 'poco común': (2, False), 'rara': (3, False), 'mítica': (3, True)}
TYPES = {'Criatura': 'creature', 'Artefacto': 'artifact', 'Encantamiento': 'enchantment', 'Instantáneo': 'instant', 'Conjuro': 'sorcery', 'Tierra': 'land'}
SUB = {'Hydra': 'Hidra'}
LINE = re.compile(r'^(\w+) (\d\d) ' + re.escape(CODE) + r' \| ([^|]+) \| ([^|]+) \| (.+)$')            # formato B2
LINE_ID = re.compile(r'^(.+?) (\d{2,3}) ' + re.escape(CODE) + r' \| ID: ([a-z0-9_]+) \| ([^|]+) \| (.+)$')  # formato B3/C1: con ID
TOK = re.compile(r'(\d+)|(X)|([WUBRGC])/([WUBRGC])|([WUBRGC])')

def slug(s): return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace(' ', '_')

def conv_cost(raw):
    """«2U/BU/B» → coste del motor «2[MN][MN]», X repetidas, letras de color. «Sin coste» → sin coste."""
    raw = raw.strip()
    if raw.lower().startswith('sin coste') or raw.lower() == 'tierra': return '', 0, '', ''
    g, xs, parts, letters = 0, 0, [], []
    for m in TOK.finditer(raw.replace(' ', '')):
        if m.group(1): g += int(m.group(1))
        elif m.group(2): xs += 1
        elif m.group(3):
            a, b = COL.get(m.group(3), m.group(3)), COL.get(m.group(4), m.group(4)); parts.append(f'[{a}{b}]'); letters += [a, b]
        else:
            e = COL.get(m.group(5), m.group(5)); parts.append(e); letters.append(e)
    singles = ''.join(x for x in parts if len(x) == 1); hyb = ''.join(x for x in parts if len(x) > 1)
    return (str(g) if g else '') + singles + hyb, xs, ''.join(dict.fromkeys(l for l in letters if l in 'SMNFV')), raw

def typeline_parts(head, line):
    typeline = head
    legendary = head.startswith('Legendario ') or head.startswith('Legendaria ')
    if legendary: head = head.split(' ', 1)[1]
    pt = re.search(r' (\d+|\*)/(\d+|\*)$', head)
    if pt: head = head[:pt.start()]
    main, _, subs = head.partition(' — ')
    ctypes = []
    for w in main.split():
        if w not in TYPES: sys.exit(f'Tipo desconocido «{w}» en: {line.strip()}\nTipos admitidos: {", ".join(TYPES)}')
        ctypes.append(TYPES[w])
    typ = 'creature' if 'creature' in ctypes else ctypes[0]
    types = [SUB.get(t, t) for t in subs.split()] if subs else []
    ptd = None
    if pt: ptd = (int(pt.group(1)) if pt.group(1).isdigit() else 0, int(pt.group(2)) if pt.group(2).isdigit() else 0, pt.group(1) == '*', pt.group(2) == '*', f'{pt.group(1)}/{pt.group(2)}')
    return dict(typeline=typeline[:typeline.rfind(' ')] if pt else typeline, legendary=legendary, ctypes=ctypes, typ=typ, types=types, pt=ptd)

LAND_MANA = re.compile(r'[Aa]grega ([WUBRG])(?:, ([WUBRG]))?(?: o ([WUBRG]))?')

def parse(line):
    line = line.strip()
    m = LINE_ID.match(line)
    if m:
        color, num, cid, rar, rest = (g.strip() for g in m.groups())
        cost, _, rest = rest.partition(' | ')
    else:
        m = LINE.match(line)
        if not m: return None
        color, num, cost, rar, rest = (g.strip() for g in m.groups())
        cid = f'{LOW}_{slug(color)}_{num}'
    back = None
    if cost.startswith('Forma A:') or cost.startswith('Cara A:'):   # dos formas/caras: «Forma A: coste | tipo ; Forma B: coste | tipo. texto»
        modal = cost.startswith('Cara A:'); cost = cost.split(':', 1)[1].strip()
        front, _, backpart = rest.partition(' ; Cara B: ' if modal else ' ; Forma B: ')
        bcost, _, brest = backpart.partition(' | ')
        bhead, _, text = brest.partition('. ')
        rest = front + '. ' + text
        bt = typeline_parts(bhead.strip(), line); bc = conv_cost(bcost)
        back = dict(cost=bc[0], type=bt['typ'], legendary=bt['legendary'] or None, cardTypes=bt['ctypes'] if len(bt['ctypes']) > 1 else None,
                    types=bt['types'] or None, sub=bt['types'][0] if bt['types'] else None, p=bt['pt'][0] if bt['pt'] else None, t=bt['pt'][1] if bt['pt'] else None,
                    el=bc[2] or None, adventure=('Aventura' in bt['types']) or None, modal=modal or None, typeline=bt['typeline'], ptText=bt['pt'][4] if bt['pt'] else '', costText=bc[3])
        back = {k: v for k, v in back.items() if v is not None}
    head, _, text = rest.partition('. ')
    if not text and rest.endswith('.'): head, text = rest[:-1], ''
    tp = typeline_parts(head, line)
    ecost, xs, letters, raw = conv_cost(cost)
    if rar.lower() not in RAR: sys.exit(f'Rareza desconocida «{rar}» en: {line}')
    r, mythic = RAR[rar.lower()]
    name = f'{color} {num} {CODE}'
    el = letters
    if tp['typ'] == 'land':
        lm = LAND_MANA.search(text); el = ''.join(COL[c] for c in lm.groups() if c) if lm else ''
    pt = tp['pt']
    d = dict(id=cid, name=name, type=tp['typ'], cost=ecost, displayName=name, imageKey=f'{LOW}/{cid}', rulesKey=cid,
             block=slug(color), r=r, el=el, g='◇', tx=text.strip(), legendary=tp['legendary'] or None,
             mythic=mythic or None, x=bool(xs) or None, xTimes=xs if xs > 1 else None, cardTypes=tp['ctypes'] if len(tp['ctypes']) > 1 else None,
             types=tp['types'] or None, sub=tp['types'][0] if tp['types'] else None, p=pt[0] if pt else None, t=pt[1] if pt else None,
             pStar=(pt and pt[2]) or None, tStar=(pt and pt[3]) or None, back=back,
             faceImage=f'art/cards/{LOW}/{cid}.svg', img=f'art/cards/{LOW}/{cid}.svg', faceKind='placeholder')
    card = {k: v for k, v in d.items() if v is not None}
    return card, dict(cost=raw, rar=rar, typeline=tp['typeline'], pt=pt[4] if pt else '')

PIP = {'W': '#efe6c6', 'U': '#7fb2e5', 'B': '#7a6f80', 'R': '#e0745a', 'G': '#7fbf6a', 'C': '#c9c9c9', 'X': '#c9c9c9'}
def svg(name, cost, typeline, text, pt, rar):
    pips, x = [], 440
    toks = re.findall(r'\d+|[WUBRGC]/[WUBRGC]|[WUBRGCX]', cost.replace(' ', '')) if not cost.lower().startswith('sin coste') else []
    for ch in reversed(toks):
        if '/' in ch:
            a, b = ch.split('/')
            pips.append(f'<path d="M{x} 41 A17 17 0 0 0 {x} 75 Z" fill="{PIP[a]}" stroke="#222" stroke-width="2"/><path d="M{x} 41 A17 17 0 0 1 {x} 75 Z" fill="{PIP[b]}" stroke="#222" stroke-width="2"/>')
        else:
            lab = ch if ch.isdigit() or ch in 'XC' else ''
            pips.append(f'<circle cx="{x}" cy="58" r="17" fill="{PIP.get(ch, "#c9c9c9")}" stroke="#222" stroke-width="2"/>' + (f'<text x="{x}" y="66" font-size="22" text-anchor="middle" font-weight="700" fill="#222">{lab}</text>' if lab else ''))
        x -= 38
    lines = []
    for para in text.split('. '):
        lines += textwrap.wrap(para.strip().rstrip('.') + '.', 36) if para.strip() else []
    if len(lines) > 13: lines = lines[:12] + [lines[12][:33] + '…']
    body = ''.join(f'<text x="44" y="{430 + 23 * i}" font-size="19" fill="#2b2b2b">{escape(l)}</text>' for i, l in enumerate(lines))
    gem = {'común': '#bbb', 'poco común': '#9fc6d8', 'rara': '#e2c46c', 'mítica': '#e8823a'}.get(rar.lower(), '#bbb')
    ptbox = f'<rect x="372" y="628" width="96" height="40" rx="10" fill="#e9e9e9" stroke="#444" stroke-width="2"/><text x="420" y="656" font-size="26" font-weight="700" text-anchor="middle" fill="#222">{pt}</text>' if pt else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700" width="500" height="700">'
            f'<rect width="500" height="700" rx="26" fill="#2f3237"/><rect x="16" y="16" width="468" height="668" rx="18" fill="#d9d9d4"/>'
            f'<rect x="26" y="30" width="448" height="56" rx="10" fill="#efefea" stroke="#777" stroke-width="2"/>'
            f'<text x="40" y="67" font-size="27" font-weight="700" font-family="Georgia,serif" fill="#1d1d1d">{escape(name)}</text>{"".join(pips)}'
            f'<rect x="26" y="98" width="448" height="252" rx="8" fill="#c4c4bd"/><text x="250" y="240" font-size="76" text-anchor="middle" fill="#a3a39c" font-family="Georgia,serif">{escape(CODE)}</text>'
            f'<text x="250" y="292" font-size="18" text-anchor="middle" fill="#8b8b84">imagen provisional</text>'
            f'<rect x="26" y="362" width="448" height="40" rx="8" fill="#efefea" stroke="#777" stroke-width="2"/><text x="40" y="389" font-size="19" font-weight="700" fill="#2b2b2b">{escape(typeline)}</text>'
            f'<rect x="438" y="372" width="20" height="20" transform="rotate(45 448 382)" fill="{gem}" stroke="#333"/>'
            f'<rect x="26" y="410" width="448" height="210" rx="8" fill="#f4f4ef"/>{body}{ptbox}</svg>')

def js_str(s): return json.dumps(s, ensure_ascii=False)

def main():
    if not SPEC.exists(): sys.exit(f'No encuentro la lista {SPEC}')
    cards, ids = [], set()
    art = ROOT / 'assets/art/cards' / LOW; art.mkdir(parents=True, exist_ok=True)
    for line in SPEC.read_text(encoding='utf8').splitlines():
        got = parse(line)
        if not got: continue
        card, extra = got
        if card['id'] in ids: sys.exit(f'ID repetido {card["id"]}')
        ids.add(card['id']); cards.append(card)
        (art / f"{card['id']}.svg").write_text(svg(card['name'], extra['cost'], extra['typeline'], card['tx'] or 'Sin habilidades.', extra['pt'], extra['rar']), encoding='utf8')
        if card.get('back') and not card['back'].get('adventure'):
            b = card['back']; (art / f"{card['id']}__b.svg").write_text(svg(card['name'] + ' · B', b.get('costText', ''), b['typeline'], card['tx'], b.get('ptText', ''), extra['rar']), encoding='utf8')
    if not cards: sys.exit(f'Ninguna línea con el formato «Color NN {CODE} | coste | rareza | texto» en {SPEC}')
    tokens = []
    if FICHAS.exists():
        (art / 'tokens').mkdir(exist_ok=True)
        for line in FICHAS.read_text(encoding='utf8').splitlines():
            parts = [p.strip() for p in line.split('|')]
            if len(parts) >= 5 and not line.startswith('#'):
                tid, n, tl, tx, pt = parts[:5]
                (art / 'tokens' / f'{tid}.svg').write_text(svg(n, '', tl, tx, pt, 'Común'), encoding='utf8')
                if len(parts) >= 6:
                    subs = [SUB.get(t, t) for t in tl.partition(' — ')[2].split()]; p_, t_ = (pt.split('/') + ['0'])[:2]
                    tokens.append(dict(id=tid, name=n, el=''.join(COL.get(ch, ch) for ch in parts[5]), sub=subs[0] if subs else n, types=subs or [n],
                                       p=int(p_) if p_.isdigit() else 0, t=int(t_) if t_.isdigit() else 0, kw=[k.strip() for k in (parts[6] if len(parts) > 6 else '').split(',') if k.strip()], tx=tx))
    out = [f'/* Sobre {CODE}: {len(cards)} cartas con nombres provisionales (displayName) e imagen neutra (imageKey).',
           f' * GENERADO por tools/generar_sobre.py {CODE} desde {SPEC.name}: no editar a mano.',
           f' * Las reglas están en content/{LOW}-rules.js (MR.{CODE}_RULES) por rulesKey; los IDs {LOW}_color_NN son estables. */',
           "(function(MR){'use strict';",
           'const L=' + json.dumps(cards, ensure_ascii=False, separators=(',', ':')) + ';',
           f"MR.add.set({js_str(CODE)},L" + (f",{{packId:{js_str(LOW)},character:{js_str(CHARACTER)}}}" if CHARACTER else '') + ");",
           *([f"for(const t of {json.dumps(tokens, ensure_ascii=False, separators=(',', ':'))})Object.assign(MR.add.token(t.id,t.name,t.el,t.sub,t.p,t.t,'◇',t.kw),{{types:t.types,tx:t.tx,set:{js_str(CODE)},imageKey:'{LOW}/tokens/'+t.id,faceImage:'art/cards/{LOW}/tokens/'+t.id+'.svg',img:'art/cards/{LOW}/tokens/'+t.id+'.svg',faceKind:'placeholder'}});"] if tokens else []),
           "})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);", '']
    (ROOT / f'assets/content/{LOW}.js').write_text('\n'.join(out), encoding='utf8')
    rules = ROOT / f'assets/content/{LOW}-rules.js'
    if not rules.exists():
        body = '\n'.join(f"  {c['id']}:{{todo:{js_str(c['tx'])}}}," for c in cards if c['tx'] and not c['tx'].startswith('Sin habilidades'))
        rules.write_text(f"""/* Sobre {CODE}: reglas por rulesKey. Cada carta empieza con {{todo:'texto'}}: escribe sus reglas y borra todo.
 * Vocabulario completo: GUIA-INCORPORACION.md §23-24, js/engine-mecanicas.js (costes, caras, equipos, auras) y
 * js/engine-efectos.js (disparadores on, estáticas, habilidades, maná y efectos {{k:'mech',a:…}}).
 * Ayudas: MR.reglas.T(a,o), tgt(tg,then,o), tok(id,n), tr(n), choose(opciones,o) y token(...) para fichas. */
(function(MR){{'use strict';
const {{T,tgt,tok,tr,choose,token}}=MR.reglas;

MR.{CODE}_RULES={{
{body}
}};
}})(typeof module==='object'&&module.exports?require('../js/ns.js'):window.MR);
""", encoding='utf8')
        print(f'Plantilla de reglas creada: {rules.relative_to(ROOT)}')
    html = ROOT / 'assets/index.html'; h = html.read_text(encoding='utf8')
    tags = [f'<script src="content/{LOW}-rules.js"></script>', f'<script src="content/{LOW}.js"></script>']
    if not all(t in h for t in tags):
        anchor = '<script src="content/sobres-color.js"></script>' if 'content/sobres-color.js' in h else '<script src="content/tiendas.js"></script>'
        h = h.replace(anchor, ''.join(t + '\n' for t in tags if t not in h) + anchor); html.write_text(h, encoding='utf8')
        print('Añadido a assets/index.html')
    rar = Counter('M' if c.get('mythic') else c['r'] for c in cards)
    print(f'{CODE}: {len(cards)} cartas · comunes {rar[1]} · poco comunes {rar[2]} · raras {rar[3]} · míticas {rar["M"]} · tipos', dict(Counter(c['type'] for c in cards)))
    if rar[1] < 5 or rar[2] < 2 or rar[3] + rar['M'] < 1: print('Aviso: no hay cartas suficientes para una apertura 5+2+1.')

main()
