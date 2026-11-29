#!/usr/bin/env python3
"""Instala imágenes oficiales completas de fichas para jugar con el arte sin conexión."""
import argparse
import hashlib
import json
import re
import sys
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
CONTENT = ASSETS / 'content'
SOURCE = CONTENT / 'fichas-050.js'
CACHE = CONTENT / 'fichas-scryfall-cache.js'
DIRECTORY = 'art/cards/scryfall-tokens'
API = 'https://api.scryfall.com'
HEADERS = {'User-Agent': 'ManaRogue-TokenImporter/1.0', 'Accept': 'application/json'}


def assignment(path, name):
    body = path.read_text(encoding='utf-8').split(f'MR.{name} = ', 1)[1]
    return json.JSONDecoder().raw_decode(body)[0]


def request(url, content_type):
    headers = {**HEADERS, 'Accept': content_type}
    with urlopen(Request(url, headers=headers), timeout=15) as response:
        return response.read()


def faces(card):
    return card.get('card_faces') or [card]


def matches(card, face, spec):
    if not face.get('type_line', card.get('type_line', '')).startswith('Token'):
        return False
    if face.get('name', '').casefold() != spec['name'].casefold():
        return False
    if set(face.get('colors', card.get('colors', []))) != set(spec['colors']):
        return False
    if 'pt' in spec and [face.get('power'), face.get('toughness')] != spec['pt']:
        return False
    actual = face.get('oracle_text', '')
    return spec['text'].casefold() in actual.casefold() if spec['text'] else not actual.strip()


def lookup(spec):
    if 'set' in spec:
        url = f"{API}/cards/{spec['set']}/{spec['number']}"
        candidates = [json.loads(request(url, 'application/json'))]
    else:
        q = ['is:token', f'!"{spec["name"]}"', f'c={spec["colors"] or "c"}']
        if 'pt' in spec:
            q.extend((f'pow={spec["pt"][0]}', f'tou={spec["pt"][1]}'))
        url = f"{API}/cards/search?" + urlencode({
            'q': ' '.join(q), 'include_extras': 'true', 'unique': 'prints',
            'order': 'released', 'dir': 'desc'
        })
        candidates = json.loads(request(url, 'application/json'))['data']
    for card in candidates:
        for face in faces(card):
            if matches(card, face, spec):
                return card, face
    raise ValueError('Scryfall no devolvió una impresión que coincida con la definición')


def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_bytes(data)
    temporary.replace(path)


def download(spec):
    card, face = lookup(spec)
    url = (face.get('image_uris') or card.get('image_uris', {})).get('normal', '')
    parsed = urlparse(url)
    if parsed.scheme != 'https' or parsed.hostname != 'cards.scryfall.io':
        raise ValueError('Scryfall no devolvió una imagen frontal válida')
    time.sleep(.12)
    data = request(url, 'image/jpeg')
    if not data.startswith(b'\xff\xd8\xff') or not data.endswith(b'\xff\xd9'):
        raise ValueError('El archivo recibido no es un JPEG completo')
    filename = parsed.path.rsplit('/', 1)[-1]
    if not re.fullmatch('[0-9a-f-]{36}\.jpg', filename):
        raise ValueError('Nombre de imagen inesperado')
    face_image = f'{DIRECTORY}/{filename}'
    atomic_write(ASSETS / face_image, data)
    return {'faceImage': face_image, 'printing': {'set': card['set'].upper(), 'number': card['collector_number']},
            'scryfallId': card['id'], 'sourceUrl': card['scryfall_uri'], 'artist': face.get('artist', card.get('artist')),
            'sha256': hashlib.sha256(data).hexdigest()}


def valid(record):
    image = record.get('faceImage', '')
    if not re.fullmatch(DIRECTORY + r'/[0-9a-f-]{36}\.jpg', image):
        return False
    path = ASSETS / image
    return path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == record.get('sha256')


def save_cache(installed):
    data = json.dumps(installed, ensure_ascii=False, indent=2)
    script = ('/* Impresiones de fichas verificadas por el importador de Scryfall. */\n'
              '(function (MR) {\n  MR.FICHAS_SCRYFALL = ' + data + ';\n'
              "})(typeof module === 'object' && module.exports ? require('../js/ns.js') : window.MR);\n")
    atomic_write(CACHE, script.encode('utf-8'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--exportar', type=Path, help='Guarda un ZIP con las fichas descargadas')
    args = parser.parse_args()
    specs = assignment(SOURCE, 'IMPRESIONES_FICHAS')
    installed = {id: v for id, v in assignment(CACHE, 'FICHAS_SCRYFALL').items() if id in specs and valid(v)}
    for id, spec in specs.items():
        if id in installed:
            continue
        try:
            installed[id] = download(spec)
            save_cache(installed)
            print(f'OK {id} · {installed[id]["printing"]}', flush=True)
        except HTTPError as exc:
            print(f'Pendiente {id}: HTTP {exc.code}', file=sys.stderr)
            if exc.code in (403, 429, 503):
                break
        except URLError as exc:
            print(f'No se pudo conectar a Scryfall: {exc.reason}', file=sys.stderr)
            break
        except (ValueError, KeyError) as exc:
            print(f'Pendiente {id}: {exc}', file=sys.stderr)
        time.sleep(.12)
    if installed and args.exportar:
        with ZipFile(args.exportar, 'w', ZIP_DEFLATED) as package:
            package.write(CACHE, CACHE.relative_to(ROOT).as_posix())
            for face in sorted({entry['faceImage'] for entry in installed.values()}):
                package.write(ASSETS / face, 'assets/' + face)
        print(f'Exportado {args.exportar}')
    missing = sorted(set(specs) - set(installed))
    print(f'Fichas locales verificadas para esta actualización: {len(installed)}/{len(specs)}')
    if missing:
        print('Pendientes de descargar: ' + ', '.join(missing), file=sys.stderr)
    return bool(missing)


if __name__ == '__main__':
    raise SystemExit(main())
