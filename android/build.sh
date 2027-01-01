#!/bin/bash
# בונה APK לא חתום בלי Gradle ובלי ספריות. שימוש: android/build.sh out.apk [כתובת בסיס לבדיקה]
set -euo pipefail
cd "$(dirname "$0")"; OUT=$(realpath -m "$1"); BT=$(ls -d "$ANDROID_HOME"/build-tools/3[4-6].* | sort -V | tail -1); JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-6]/android.jar | sort -V | head -1); W=$(mktemp -d); cp -r src res AndroidManifest.xml "$W"; cd "$W"
if [ -n "${2:-}" ]; then sed -i "s#static final String BASE = \".*\";#static final String BASE = \"$2\";#" src/il/kofif/sms/Box.java; grep -q "$2" src/il/kofif/sms/Box.java; sed -i 's#<application #<application android:usesCleartextTraffic="true" #' AndroidManifest.xml; fi
mkdir c g d; "$BT/aapt2" compile --dir res -o r.zip; "$BT/aapt2" link -o base.apk -I "$JAR" --manifest AndroidManifest.xml --java g r.zip
javac -encoding UTF-8 --release 11 -cp "$JAR" -d c $(find src g -name '*.java'); "$BT/d8" --release --min-api 26 --lib "$JAR" --output d $(find c -name '*.class')
(cd d && zip -q ../base.apk classes.dex); "$BT/zipalign" -f 4 base.apk "$OUT"; echo "built $OUT"
