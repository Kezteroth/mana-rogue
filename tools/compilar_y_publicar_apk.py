#!/usr/bin/env python3
"""Compila y firma el APK de ManaRogue en Windows usando aapt2 nativo y lo copia a MR Apk."""
import glob
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import zipfile


def find_sdk(root: pathlib.Path):
    cands = [
        os.environ.get("ANDROID_SDK_ROOT", ""),
        os.environ.get("ANDROID_HOME", ""),
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Android", "Sdk"),
        str(root.parent / "tools" / "android-sdk"),
        r"C:\Android\Sdk",
    ]
    for c in cands:
        if c and (pathlib.Path(c) / "build-tools").exists():
            return pathlib.Path(c)
    return None


def find_jdk_tool(name: str, root: pathlib.Path):
    exe = ".exe" if os.name == "nt" else ""
    direct = shutil.which(name)
    if direct:
        return direct
    patterns = [
        os.path.join(os.environ.get("JAVA_HOME", ""), "bin"),
        r"C:\Program Files\Android\Android Studio\jbr\bin",
        r"C:\Program Files\Android\Android Studio\jre\bin",
        str(root.parent / "tools" / "*" / "bin"),
        str(root.parent / "tools" / "*" / "*" / "bin"),
        str(pathlib.Path.home() / ".jdks" / "*" / "bin"),
        r"C:\Program Files\Eclipse Adoptium\*\bin",
        r"C:\Program Files\Java\*\bin",
        r"C:\Program Files\Microsoft\*\bin",
        r"C:\Program Files\*\*\bin",
        r"C:\Program Files\*\bin",
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "*", "bin"),
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "*", "*", "bin"),
    ]
    for pat in patterns:
        if not pat:
            continue
        dirs = glob.glob(pat) if "*" in pat else [pat]
        for d in sorted(dirs, reverse=True):
            cand = pathlib.Path(d) / (name + exe)
            if cand.exists():
                return str(cand)
    return None



def trim_transparent_packs(assets_dir: pathlib.Path):
    """Recorta automáticamente el fondo negro exterior de c1..c20.webp a silueta RGBA transparente."""
    try:
        from collections import deque
        from PIL import Image, ImageFilter
    except ImportError:
        return
    packs_dir = assets_dir / "art" / "packs"
    if not packs_dir.exists():
        return
    trimmed = 0
    for i in range(1, 21):
        p = packs_dir / f"c{i}.webp"
        if not p.exists():
            continue
        with Image.open(p) as im:
            im = im.convert("RGBA")
            w, h = im.size
            px = im.load()
            if all(px[x, y][3] < 20 for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]):
                continue
            visited = bytearray(w * h)
            bg = bytearray(w * h)
            q = deque()
            thr = 28
            is_dark = lambda r, g, b: r <= thr and g <= thr and b <= thr and (r + g + b) <= thr * 2.4
            for x in range(w):
                for y in (0, h - 1):
                    if is_dark(*px[x, y][:3]) and not visited[y * w + x]:
                        visited[y * w + x] = 1
                        q.append((x, y))
            for y in range(h):
                for x in (0, w - 1):
                    if is_dark(*px[x, y][:3]) and not visited[y * w + x]:
                        visited[y * w + x] = 1
                        q.append((x, y))
            while q:
                x, y = q.popleft()
                bg[y * w + x] = 1
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        nidx = ny * w + nx
                        if not visited[nidx] and is_dark(*px[nx, ny][:3]):
                            visited[nidx] = 1
                            q.append((nx, ny))
            # Mantener solo el componente principal (elimina chispas sueltas fuera del sobre)
            seen = bytearray(w * h)
            best_comp = []
            for y in range(h):
                row = y * w
                for x in range(w):
                    idx = row + x
                    if not bg[idx] and not seen[idx]:
                        comp_pts = []
                        cq = deque([(x, y)])
                        seen[idx] = 1
                        while cq:
                            cx, cy = cq.popleft()
                            comp_pts.append((cx, cy))
                            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                                if 0 <= nx < w and 0 <= ny < h:
                                    nidx = ny * w + nx
                                    if not bg[nidx] and not seen[nidx]:
                                        seen[nidx] = 1
                                        cq.append((nx, ny))
                        if len(comp_pts) > len(best_comp):
                            best_comp = comp_pts
            alpha = Image.new("L", (w, h), 0)
            apx = alpha.load()
            for cx, cy in best_comp:
                apx[cx, cy] = 255
            alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
            im.putalpha(alpha)
            bbox = im.getbbox()
            if bbox:
                pad = 4
                im = im.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad)))
            im.save(p, "WEBP", quality=88, method=6)
            trimmed += 1
    if trimmed:
        print(f"  Recortadas {trimmed} portadas de sobres a silueta 3D transparente (sin caja negra).")


IGNORED_OS_FILES = {"desktop.ini", "thumbs.db", ".ds_store"}


def rmtree_force(dst: pathlib.Path):
    if not dst.exists():
        return
    for p in dst.rglob("*"):
        try:
            os.chmod(p, 0o777)
        except OSError:
            pass
    try:
        os.chmod(dst, 0o777)
    except OSError:
        pass
    shutil.rmtree(dst, ignore_errors=True)


def stage_clean_dir(src: pathlib.Path, dst: pathlib.Path):
    """Copia un directorio a build/ excluyendo metadatos del sistema operativo (p. ej. desktop.ini)."""
    rmtree_force(dst)
    shutil.copytree(
        src,
        dst,
        ignore=shutil.ignore_patterns("desktop.ini", "Desktop.ini", "Thumbs.db", ".DS_Store", "*.bak"),
        dirs_exist_ok=True,
    )


def main():
    root = pathlib.Path(__file__).resolve().parent.parent
    exe = ".exe" if os.name == "nt" else ""

    # 1. Validación opcional con Node.js
    node_bin = (
        shutil.which("node")
        or (r"C:\Program Files\nodejs\node.exe" if os.path.exists(r"C:\Program Files\nodejs\node.exe") else None)
    )
    if node_bin:
        print("[1/4] Validando catalogo con Node.js...")
        subprocess.run([node_bin, str(root / "tools" / "validar.cjs")], cwd=root, check=True)
    else:
        print("[1/4] Node.js no detectado; pasando directo a compilar APK...")

    # 2. Auditoría de assets en disco
    assets_dir = root / "assets"
    trim_transparent_packs(assets_dir)
    asset_files = [
        p for p in assets_dir.rglob("*")
        if p.is_file() and not p.name.endswith(".bak") and p.name.lower() not in IGNORED_OS_FILES
    ]
    total_bytes = sum(p.stat().st_size for p in asset_files)
    print(f"[2/4] Assets detectados en disco: {len(asset_files)} archivos ({total_bytes / (1024*1024):.1f} MB)")

    # Verificar que TODOS los scripts y CSS declarados en index.html existan en disco (evita APKs rotos por sync incompleto de Drive)
    import re
    idx_path = assets_dir / "index.html"
    if not idx_path.exists():
        print("[ERROR] Falta assets/index.html en disco. Espera a que Google Drive termine de sincronizar.")
        return 1
    idx_html = idx_path.read_text(encoding="utf-8", errors="replace")
    declared = re.findall(r'<script\s+src="([^"]+)"', idx_html) + re.findall(r'<link[^>]+href="([^"]+\.css)"', idx_html)
    missing_scripts = [rel for rel in declared if not (assets_dir / rel).exists() or (assets_dir / rel).stat().st_size == 0]
    if missing_scripts:
        print("\n[ERROR] Faltan scripts/CSS en assets/ (Google Drive aun esta sincronizando):")
        for rel in missing_scripts:
            print(f"  - assets/{rel}")
        print("Espera unos segundos a que Drive termine de sincronizar y vuelve a ejecutar compilar_apk.bat.")
        return 1

    # Verificar archivos clave de UI y portadas
    must_have = [
        "art/mtrogue/menu_continue.webp",
        "art/mtrogue/menu_new.webp",
        "art/mana/mana-atlas.png",
        "art/packs/c1.webp",
        "art/packs/c2.webp",
        "art/packs/c5.webp",
        "art/packs/c6.webp",
    ]
    missing = [rel for rel in must_have if not (assets_dir / rel).exists()]
    if missing:
        print("  [AVISO] Faltan archivos clave en assets/:", ", ".join(missing))

    # 3. Buscar Android SDK y Java JDK
    print("\n[3/4] Compilando y empaquetando APK con aapt2 nativo...")
    sdk = find_sdk(root)
    if not sdk:
        print("[ERROR] No se encontro Android SDK en tu PC.")
        return 1

    bt_dirs = sorted([p for p in (sdk / "build-tools").iterdir() if (p / ("aapt2" + exe)).exists()])
    if not bt_dirs:
        print(f"[ERROR] No se encontro aapt2 en {sdk / 'build-tools'}")
        return 1
    bt = bt_dirs[-1]

    plats = sorted((sdk / "platforms").glob("android-*"))
    android_jar = next((p / "android.jar" for p in reversed(plats) if (p / "android.jar").exists()), None)
    if not android_jar:
        print(f"[ERROR] No se encontro android.jar en {sdk / 'platforms'}")
        return 1

    java_bin = find_jdk_tool("java", root)
    javac_bin = find_jdk_tool("javac", root)
    keytool_bin = find_jdk_tool("keytool", root)

    if not java_bin or not javac_bin:
        print("\n[AVISO] No se encontro Java JDK instalado en tu Windows.")
        resp = input("Quieres instalar Java JDK 17 automaticamente ahora con winget? [S/N]: ").strip().lower()
        if resp == "s":
            subprocess.run(
                [
                    "winget", "install", "-e", "--id", "EclipseAdoptium.Temurin.17.JDK",
                    "--accept-package-agreements", "--accept-source-agreements",
                ],
                check=False,
            )
            print("\nInstalacion finalizada. Cierra esta ventana y vuelve a abrir compilar_apk.bat.")
        return 1

    print(f"  SDK:         {sdk}")
    print(f"  Build-Tools: {bt.name}")
    print(f"  Java:        {java_bin}")

    out = root / "build"
    out.mkdir(exist_ok=True)
    run = lambda *a: subprocess.run([str(x) for x in a], cwd=root, check=True)

    # Enlazar recursos, manifiesto y assets de forma 100% nativa con aapt2 (-A assets), filtrando metadatos de Drive/SO
    stage_root = pathlib.Path(tempfile.mkdtemp(prefix="stage_", dir=out))
    stage_res = stage_root / "res"
    stage_assets = stage_root / "assets"
    try:
        stage_clean_dir(root / "android" / "res", stage_res)
        stage_clean_dir(assets_dir, stage_assets)
        run(bt / ("aapt2" + exe), "compile", "--dir", stage_res, "-o", out / "res.zip")
        run(
            bt / ("aapt2" + exe), "link", "-o", out / "unsigned.apk",
            "-I", android_jar, "--manifest", root / "android" / "AndroidManifest.xml",
            "-A", stage_assets, "--auto-add-overlay", out / "res.zip",
        )
    finally:
        rmtree_force(stage_root)

    classes = out / "classes"
    shutil.rmtree(classes, ignore_errors=True)
    classes.mkdir(exist_ok=True)
    java_srcs = list(root.glob("android/src/**/*.java"))
    run(javac_bin, "-source", "8", "-target", "8", "-bootclasspath", android_jar, "-d", classes, *java_srcs)
    run(java_bin, "-cp", bt / "lib" / "d8.jar", "com.android.tools.r8.D8", "--lib", android_jar, "--min-api", "26", "--output", out, *classes.glob("**/*.class"))

    with zipfile.ZipFile(out / "unsigned.apk", "a", zipfile.ZIP_DEFLATED) as zf:
        zf.write(out / "classes.dex", "classes.dex")

    run(bt / ("zipalign" + exe), "-f", "4", out / "unsigned.apk", out / "aligned.apk")

    key = root / "android" / "development.keystore"
    if not key.exists():
        run(
            keytool_bin, "-genkeypair", "-keystore", key,
            "-storepass", "android", "-keypass", "android",
            "-alias", "androiddebugkey",
            "-dname", "CN=Mana Rogue Development,O=Personal Project,C=CL",
            "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000",
        )

    ver = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
    apk_name = f"ManaRogue-Android-v{ver}.apk"
    local_dest = root.parent / apk_name

    run(
        java_bin, "-jar", bt / "lib" / "apksigner.jar", "sign",
        "--ks", key, "--ks-pass", "pass:android", "--key-pass", "pass:android",
        "--out", local_dest, out / "aligned.apk",
    )
    run(java_bin, "-jar", bt / "lib" / "apksigner.jar", "verify", local_dest)

    apk_mb = local_dest.stat().st_size / (1024 * 1024)
    print(f"  Tamano final del APK: {apk_mb:.1f} MB")

    mr_cands = [
        root.parent / "MR Apk",
        root.parent / "MR apk",
        pathlib.Path.home() / "Downloads" / "MR Apk",
        pathlib.Path.home() / "Desktop" / "MR Apk",
        pathlib.Path.home() / "Documents" / "MR Apk",
    ]
    mr_dir = next((p for p in mr_cands if p.exists()), None)
    if not mr_dir:
        print(f"\n[AVISO] APK creado en: {local_dest}")
        print("No se encontro la carpeta 'MR Apk' automaticamente.")
        return 0

    final_dest = mr_dir / apk_name
    shutil.copy2(local_dest, final_dest)
    print(f"\n[4/4] LISTO! APK firmado ({apk_mb:.1f} MB) y copiado a:\n  {final_dest}")
    print("Google Drive lo subira automaticamente a tu carpeta 'MR Apk'.")
    return 0


if __name__ == "__main__":
    try:
        code = main()
    except Exception as exc:
        print(f"\n[ERROR] {exc}")
        code = 1
    sys.exit(code)
