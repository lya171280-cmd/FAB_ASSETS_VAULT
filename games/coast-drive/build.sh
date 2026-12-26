#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
work=$(mktemp -d "${TMPDIR:?}/coastdrive.XXXXXX")
android=${ANDROID_JAR:-$TMPDIR/car-android.jar}
if [[ ! -s $android ]]; then
  curl -fLsS https://repo.maven.apache.org/maven2/com/google/android/android/4.1.1.4/android-4.1.1.4.jar -o "$android"
fi
mkdir "$work/classes"
javac -source 8 -target 8 -classpath "$android" -d "$work/classes" Drive.java
dx --dex --output="$work/classes.dex" "$work/classes"
aapt package -f -M AndroidManifest.xml -I "$android" -A assets -F "$work/game.apk"
(cd "$work" && zip -q game.apk classes.dex)
keys="$HOME/.coastdrive-signing"
mkdir -p -m 700 "$keys"
if [[ ! -f $keys/signing.p12 ]]; then
  umask 077
  python -c 'import secrets; print(secrets.token_hex(24))' > "$keys/pass"
  keytool -genkeypair -alias coastdrive -keystore "$keys/signing.p12" -storetype PKCS12 -storepass:file "$keys/pass" -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Coast Drive'
fi
apksigner sign --ks "$keys/signing.p12" --ks-pass "file:$keys/pass" --out "$work/CoastDrive.apk" "$work/game.apk"
apksigner verify --verbose "$work/CoastDrive.apk"
cp "$work/CoastDrive.apk" "$root/CoastDrive.apk"
