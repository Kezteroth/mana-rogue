#!/usr/bin/env python3
"""Build offline APK using Android SDK 35 and a JDK. No Gradle dependency."""
import os,pathlib,subprocess,zipfile,shutil,tempfile
root=pathlib.Path(__file__).resolve().parent
exe='.exe' if os.name=='nt' else ''
sdk_cands=[os.environ.get('ANDROID_SDK_ROOT',''),os.environ.get('ANDROID_HOME',''),os.path.join(os.environ.get('LOCALAPPDATA',''),'Android','Sdk'),str(root.parent/'tools/android-sdk')]
sdk=next((pathlib.Path(c) for c in sdk_cands if c and (pathlib.Path(c)/'build-tools').exists()),pathlib.Path(sdk_cands[-1]))
bt=sorted(p for p in (sdk/'build-tools').iterdir() if (p/('aapt2'+exe)).exists())[-1]
android=sdk/'platforms/android-35/android.jar'
out=root/'build';out.mkdir(exist_ok=True)
def run(*args):subprocess.run([str(x) for x in args],cwd=root,check=True)
def rmtree_force(dst):
    if not dst.exists():return
    for p in dst.rglob('*'):
        try:os.chmod(p,0o777)
        except OSError:pass
    try:os.chmod(dst,0o777)
    except OSError:pass
    shutil.rmtree(dst,ignore_errors=True)
def stage_clean_dir(src,dst):
    rmtree_force(dst)
    shutil.copytree(src,dst,ignore=shutil.ignore_patterns('desktop.ini','Desktop.ini','Thumbs.db','.DS_Store','*.bak'),dirs_exist_ok=True)
for name in ('aapt2','zipalign'):
    p=bt/(name+exe)
    if p.exists():p.chmod(0o755)
stage_root=pathlib.Path(tempfile.mkdtemp(prefix='stage_',dir=out))
stage_res=stage_root/'res'
stage_assets=stage_root/'assets'
try:
    stage_clean_dir(root/'android/res',stage_res)
    stage_clean_dir(root/'assets',stage_assets)
    run(bt/('aapt2'+exe),'compile','--dir',stage_res,'-o',out/'res.zip')
    run(bt/('aapt2'+exe),'link','-o',out/'unsigned.apk','-I',android,'--manifest',root/'android/AndroidManifest.xml','-A',stage_assets,'--auto-add-overlay',out/'res.zip')
finally:
    rmtree_force(stage_root)
classes=out/'classes';shutil.rmtree(classes,ignore_errors=True);classes.mkdir(exist_ok=True)
javac_bin=shutil.which('javac')
if javac_bin:
    run(javac_bin,'-source','8','-target','8','-bootclasspath',android,'-d',classes,*root.glob('android/src/**/*.java'))
else:
    run('java','com.sun.tools.javac.Main','-source','8','-target','8','-bootclasspath',android,'-d',classes,*root.glob('android/src/**/*.java'))
run('java','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--lib',android,'--min-api','26','--output',out,*classes.glob('**/*.class'))
with zipfile.ZipFile(out/'unsigned.apk','a',zipfile.ZIP_DEFLATED) as z:z.write(out/'classes.dex','classes.dex')
run(bt/('zipalign'+exe),'-f','4',out/'unsigned.apk',out/'aligned.apk')
key=root/'android/development.keystore'
if not key.exists():run('keytool','-genkeypair','-keystore',key,'-storepass','android','-keypass','android','-alias','androiddebugkey','-dname','CN=Mana Rogue Development,O=Personal Project,C=CL','-keyalg','RSA','-keysize','2048','-validity','10000')
dest=root.parent/('ManaRogue-Android-v'+__import__('json').loads((root/'package.json').read_text())['version']+'.apk')
run('java','-jar',bt/'lib/apksigner.jar','sign','--ks',key,'--ks-pass','pass:android','--key-pass','pass:android','--out',dest,out/'aligned.apk')
run('java','-jar',bt/'lib/apksigner.jar','verify','--verbose',dest)
print(dest)
