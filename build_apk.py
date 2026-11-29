#!/usr/bin/env python3
"""Build offline APK using Android SDK 35 and a JDK. No Gradle dependency."""
import os,pathlib,subprocess,zipfile,shutil
root=pathlib.Path(__file__).resolve().parent
sdk=pathlib.Path(os.environ.get('ANDROID_SDK_ROOT',str(root.parent/'tools/android-sdk')))
bt=next(p for p in (sdk/'build-tools').iterdir() if (p/'aapt2').exists())
android=sdk/'platforms/android-35/android.jar'
out=root/'build';out.mkdir(exist_ok=True)
def run(*args):subprocess.run([str(x) for x in args],cwd=root,check=True)
for name in ('aapt2','zipalign'):(bt/name).chmod(0o755)
run(bt/'aapt2','compile','--dir',root/'android/res','-o',out/'res.zip')
run(bt/'aapt2','link','-o',out/'unsigned.apk','-I',android,'--manifest',root/'android/AndroidManifest.xml','-A',root/'assets','--auto-add-overlay',out/'res.zip')
classes=out/'classes';classes.mkdir(exist_ok=True)
run('java','com.sun.tools.javac.Main','-source','8','-target','8','-bootclasspath',android,'-d',classes,*root.glob('android/src/**/*.java'))
run('java','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--lib',android,'--min-api','26','--output',out,*classes.glob('**/*.class'))
with zipfile.ZipFile(out/'unsigned.apk','a',zipfile.ZIP_DEFLATED) as z:z.write(out/'classes.dex','classes.dex')
run(bt/'zipalign','-f','4',out/'unsigned.apk',out/'aligned.apk')
key=root/'android/development.keystore'
if not key.exists():run('keytool','-genkeypair','-keystore',key,'-storepass','android','-keypass','android','-alias','androiddebugkey','-dname','CN=Mana Rogue Development,O=Personal Project,C=CL','-keyalg','RSA','-keysize','2048','-validity','10000')
dest=root.parent/('ManaRogue-Android-v'+__import__('json').loads((root/'package.json').read_text())['version']+'.apk')
run('java','-jar',bt/'lib/apksigner.jar','sign','--ks',key,'--ks-pass','pass:android','--key-pass','pass:android','--out',dest,out/'aligned.apk')
run('java','-jar',bt/'lib/apksigner.jar','verify','--verbose',dest)
print(dest)
