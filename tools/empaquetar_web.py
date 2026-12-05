"""Mana Rogue — versión web para itch.io (HTML5).

itch.io admite como mucho 1.000 archivos por ZIP (500 MB en total, 200 MB por archivo, rutas de 240 caracteres).
El juego tiene unas 1.350 imágenes de cartas en assets/art/cards, así que este script:
  1. copia assets/ a build/web/ sin las imágenes de cartas ni archivos basura (desktop.ini, .rar…);
  2. agrupa esas imágenes en paquetes de ~6 MB (build/web/art/cards-web/NN.dat), por carpeta de expansión;
  3. genera js/web-arte-paquetes.js: el índice de los paquetes y un cargador que, en el navegador, sustituye
     cada imagen de carta por la del paquete (se descarga solo el paquete que hace falta, la primera vez);
  4. añade ese script a index.html justo antes de main.js y el aviso de contenido de fans en el menú principal;
  5. comprueba los límites de itch.io y crea ../ManaRogue-Web-v<versión>.zip (index.html en la raíz).

No modifica nada de assets/: el APK y las pruebas no cambian.
Uso: python tools/empaquetar_web.py
"""
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets'
OUT = ROOT / 'build' / 'web'
CARDS_DIR = 'art/cards'
PACK_DIR = 'art/cards-web'
PACK_MAX = 6 * 1024 * 1024
SKIP_NAMES = {'desktop.ini', 'thumbs.db', '.ds_store'}
SKIP_EXT = {'.rar', '.zip', '.7z', '.psd', '.kra', '.bak', '.tmp'}
LIMITS = {'files': 1000, 'total': 500 * 1024 * 1024, 'file': 200 * 1024 * 1024, 'path': 240}

FAN_NOTE = ('Mana Rogue is unofficial Fan Content permitted under the Fan Content Policy. '
            'Not approved/endorsed by Wizards. Portions of the materials used are property of '
            'Wizards of the Coast. ©Wizards of the Coast LLC.')

LOADER = r"""/* Mana Rogue — versión web (generado por tools/empaquetar_web.py; no editar a mano).
 * Las imágenes de cartas van agrupadas en paquetes para cumplir el límite de archivos de itch.io.
 * Cada ruta art/cards/... de las cartas se cambia por una imagen vacía marcada (#mrpack=ruta); al mostrarse,
 * se descarga su paquete (una sola vez) y se pone la imagen real como blob: URL. */
(function (MR) {
  'use strict';
  const PACKS = __PACKS__;
  const FAN_NOTE = __FAN_NOTE__;
  const MARK = '#mrpack=';
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
  const IDX = Object.create(null), urls = Object.create(null), loading = Object.create(null);
  PACKS.forEach((p, n) => { for (const e of p.e) IDX[e[0]] = [n, e[1], e[2]]; });

  const norm = s => {
    if (typeof s !== 'string') return null;
    try { s = decodeURI(s); } catch (e) { /* ruta con % suelto */ }
    const i = s.indexOf('art/cards/');
    return i >= 0 ? s.slice(i) : null;
  };
  const keyOf = src => {
    const m = src.indexOf(MARK);
    if (m >= 0) return src.slice(m + MARK.length);
    const k = norm(src);
    return k && IDX[k] ? k : null;
  };

  function loadPack(n) {
    if (loading[n]) return loading[n];
    loading[n] = fetch(PACKS[n].f).then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).then(buf => {
      for (const [path, off, len] of PACKS[n].e) {
        const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
        urls[path] = URL.createObjectURL(new Blob([new Uint8Array(buf, off, len)], { type: MIME[ext] || '' }));
      }
      document.querySelectorAll('img[src*="' + MARK + '"]').forEach(fixImg);
    }).catch(err => {
      delete loading[n];
      console.warn('[Mana Rogue web] No se pudo cargar el paquete de arte ' + PACKS[n].f, err);
    });
    return loading[n];
  }

  function fixImg(img) {
    const src = img.getAttribute('src');
    if (!src || src.startsWith('blob:')) return;
    const k = keyOf(src);
    if (!k || !IDX[k]) return;
    if (urls[k]) { img.setAttribute('src', urls[k]); return; }
    if (src.indexOf(MARK) < 0) img.setAttribute('src', BLANK + MARK + k);
    loadPack(IDX[k][0]);
  }

  function addFanNote(root) {
    const foot = root.querySelector && root.querySelector('.home footer');
    if (!foot || foot.querySelector('.mr-fan-note')) return;
    const n = document.createElement('small');
    n.className = 'mr-fan-note';
    n.textContent = FAN_NOTE;
    n.style.cssText = 'display:block;margin-top:.35em;font-size:.72em;opacity:.7;line-height:1.3';
    foot.appendChild(n);
  }

  /* 1. Las cartas apuntan a la imagen marcada (sin peticiones 404 a archivos que ya no existen). */
  const swap = v => { const k = norm(v); return k && IDX[k] ? BLANK + MARK + k : v; };
  for (const d of Object.values(MR.CARDS || {})) {
    if (!d) continue;
    if (typeof d.faceImage === 'string') d.faceImage = swap(d.faceImage);
    if (typeof d.img === 'string') d.img = swap(d.img);
  }

  /* 2. Cualquier <img> que aparezca o cambie de src con una ruta de carta se resuelve desde su paquete. */
  const scan = node => {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG') fixImg(node);
    else if (node.querySelectorAll) node.querySelectorAll('img').forEach(fixImg);
  };
  new MutationObserver(list => {
    let home = false;
    for (const m of list) {
      if (m.type === 'attributes') fixImg(m.target);
      else for (const node of m.addedNodes) { scan(node); home = true; }
    }
    if (home) addFanNote(document);
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  scan(document.documentElement);

  MR.webArte = { packs: PACKS.length, images: Object.keys(IDX).length, loadPack, loaded: () => Object.keys(urls).length };
})(window.MR);
"""


def skip(rel: str, p: Path) -> bool:
    return p.name.lower() in SKIP_NAMES or p.suffix.lower() in SKIP_EXT


def _force(func, path, _exc):
    """Google Drive marca como de solo lectura / sistema las carpetas a las que añade desktop.ini."""
    try:
        os.chmod(path, stat.S_IWRITE)
        if os.name == 'nt':
            subprocess.run(['attrib', '-r', '-s', '-h', path], capture_output=True)
        func(path)
    except OSError:
        raise


def clean_dir(d: Path) -> None:
    if d.exists():
        if sys.version_info >= (3, 12):
            shutil.rmtree(d, onexc=_force)
        else:
            shutil.rmtree(d, onerror=_force)


def main() -> int:
    version = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
    clean_dir(OUT)
    OUT.mkdir(parents=True, exist_ok=True)

    cards, copied = [], 0
    for p in sorted(SRC.rglob('*')):
        if not p.is_file():
            continue
        rel = p.relative_to(SRC).as_posix()
        if skip(rel, p):
            continue
        if rel.startswith(CARDS_DIR + '/'):
            cards.append((rel, p))
            continue
        dst = OUT / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, dst)
        copied += 1

    # Paquetes por carpeta de expansión (art/cards/<carpeta>/...), de como mucho PACK_MAX bytes.
    groups = {}
    for rel, p in cards:
        parts = rel.split('/')
        groups.setdefault(parts[2] if len(parts) > 3 else '_', []).append((rel, p))
    packs, cur, size = [], [], 0

    def flush():
        nonlocal cur, size
        if cur:
            packs.append(cur)
            cur, size = [], 0

    for g in sorted(groups):
        for rel, p in groups[g]:
            n = p.stat().st_size
            if cur and size + n > PACK_MAX:
                flush()
            cur.append((rel, p))
            size += n
        flush()  # un paquete no mezcla expansiones

    (OUT / PACK_DIR).mkdir(parents=True, exist_ok=True)
    index = []
    for i, items in enumerate(packs):
        name = f'{PACK_DIR}/{i:02d}.dat'
        entries, off = [], 0
        with open(OUT / name, 'wb') as fh:
            for rel, p in items:
                data = p.read_bytes()
                fh.write(data)
                entries.append([rel, off, len(data)])
                off += len(data)
        index.append({'f': name, 'e': entries})

    loader = (LOADER.replace('__PACKS__', json.dumps(index, ensure_ascii=False, separators=(',', ':')))
              .replace('__FAN_NOTE__', json.dumps(FAN_NOTE, ensure_ascii=False)))
    (OUT / 'js' / 'web-arte-paquetes.js').write_text(loader, encoding='utf-8', newline='\n')

    html_path = OUT / 'index.html'
    html = html_path.read_text(encoding='utf-8')
    tag = '<script src="js/main.js"></script>'
    if html.count(tag) != 1:
        print('ERROR: index.html no tiene exactamente un <script src="js/main.js">', file=sys.stderr)
        return 1
    html = html.replace(tag, '<script src="js/web-arte-paquetes.js"></script>\n' + tag)
    html_path.write_text(html, encoding='utf-8', newline='')

    # Límites de itch.io.
    # Google Drive puede haber añadido desktop.ini mientras tanto: nunca entra en el ZIP.
    files = [p for p in OUT.rglob('*') if p.is_file() and not skip(p.relative_to(OUT).as_posix(), p)]
    total = sum(p.stat().st_size for p in files)
    big = max(files, key=lambda p: p.stat().st_size)
    longest = max((p.relative_to(OUT).as_posix() for p in files), key=len)
    problems = []
    if len(files) >= LIMITS['files']:
        problems.append(f'{len(files)} archivos (límite {LIMITS["files"]})')
    if total > LIMITS['total']:
        problems.append(f'{total / 2**20:.0f} MB en total (límite 500 MB)')
    if big.stat().st_size > LIMITS['file']:
        problems.append(f'{big.name} pesa {big.stat().st_size / 2**20:.0f} MB (límite 200 MB)')
    if len(longest) > LIMITS['path']:
        problems.append(f'ruta de {len(longest)} caracteres: {longest}')
    nonascii = [p.relative_to(OUT).as_posix() for p in files if not p.relative_to(OUT).as_posix().isascii()]

    print(f'Versión {version}')
    print(f'Archivos copiados: {copied} · imágenes de cartas: {len(cards)} en {len(packs)} paquetes')
    print(f'Total: {len(files)} archivos, {total / 2**20:.1f} MB; mayor: {big.relative_to(OUT).as_posix()} '
          f'({big.stat().st_size / 2**20:.1f} MB); ruta más larga: {len(longest)} caracteres')
    if nonascii:
        print(f'Aviso: {len(nonascii)} rutas con caracteres no ASCII (itch.io las admite en UTF-8), p. ej. {nonascii[0]}')
    if problems:
        print('ERROR, no cumple los límites de itch.io: ' + '; '.join(problems), file=sys.stderr)
        return 1

    zip_path = ROOT.parent / f'ManaRogue-Web-v{version}.zip'
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for p in sorted(files):
            rel = p.relative_to(OUT).as_posix()
            # Las imágenes y los paquetes ya están comprimidos: se guardan tal cual.
            ctype = zipfile.ZIP_STORED if re.search(r'\.(webp|jpe?g|png|dat|mp3|ogg|m4a)$', rel, re.I) else zipfile.ZIP_DEFLATED
            z.write(p, rel, compress_type=ctype)
    print(f'ZIP: {zip_path} ({zip_path.stat().st_size / 2**20:.1f} MB)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
