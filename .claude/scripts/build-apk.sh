#!/usr/bin/env bash
# build-apk.sh — pack a web game into a signed Android APK with Capacitor.
#
# The save on a player's phone survives an update only when the new APK has the same app id and
# the same signing key. So the id, the version and the key's fingerprint are kept in apk.conf in
# the game's folder (commit it), and a build with another id or key is refused.
# The key and its password are never committed: they go to builds/keys/, which git ignores.
#
# Usage: bash .claude/scripts/build-apk.sh <folder> [options]
#   <folder>             the game's folder, prototypes/<name>
#   --web DIR            a finished web build to pack (a grown project's dist/); without it the
#                        folder's shared build is made by one-shot-share.sh
#   --id ID              the app id, such as com.myname.mygame; needed on the first build
#   --name TEXT          the name under the icon; needed on the first build
#   --orientation VALUE  landscape (default), portrait or any
#   --accept-licenses    the person agreed to Google's Android SDK licences; needed when the
#                        SDK is not there yet
#   --check              report what is missing and stop; downloads and changes nothing
#   --root DIR           the project; defaults to the repo this script is in
#   -h, --help           this text
#
# icon.png in the folder (square, 512 px) becomes the app's icon.
# The SDK is $ANDROID_HOME, or it is downloaded to ~/.cache/ccgs-android/sdk (Linux only).
#
# Output: TSV.
#   tool    <name> <found|missing> <detail>
#   key     <new|reused> <file>
#   apk     <file> <bytes>
#   version <name> <code>
#   signed  <sha-256 of the certificate>
#   icon    <game|default>
#   device  not_run                  always: nothing here installs or plays the APK
#   not_done <reason>                no APK was made
#
# Exit codes: 0 made (or --check found everything); 1 a step failed; 2 usage error; 3 a tool or
# the SDK is missing; 4 the licences were not accepted; 6 the id or the key is not the one this
# game was first built with.

set -u
umask 077

HERE="$(cd "$(dirname "$0")" && pwd)"
CAP=8.7.2; PREFS=8.0.2           # Capacitor 8: Node 22+, JDK 21
TOOLS_ZIP=commandlinetools-linux-17093898_latest.zip
PLATFORM=36; BT=35.0.0           # 35.0.0 is what Capacitor 8's Gradle plugin asks for

stop() { printf 'not_done\t%s\n' "$2"; exit "$1"; }
usage() { echo "build-apk: $1 (try --help)" >&2; exit 2; }

DIR=""; WEB=""; ID=""; NAME=""; ORI=""; LIC=0; CHECK=0; ROOT_ARG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --web|--id|--name|--orientation|--root)
      [ $# -ge 2 ] || usage "$1 needs a value"
      case "$1" in
        --web) WEB="$2" ;; --id) ID="$2" ;; --name) NAME="$2" ;;
        --orientation) ORI="$2" ;; --root) ROOT_ARG="$2" ;;
      esac; shift 2 ;;
    --accept-licenses) LIC=1; shift ;;
    --check) CHECK=1; shift ;;
    -h|--help) sed -n '2,/^$/p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) usage "unknown argument: $1" ;;
    *) [ -z "$DIR" ] || usage "one folder only"; DIR="$1"; shift ;;
  esac
done
[ -n "$DIR" ] || usage "a folder is needed"
ROOT="$(cd "${ROOT_ARG:-$HERE/../..}" 2>/dev/null && pwd)" || usage "no such root"
cd "$ROOT" || exit 1
DIR="$(cd "$DIR" 2>/dev/null && pwd)" || usage "no such folder"
GAME="$(basename "$DIR")"
CONF="$DIR/apk.conf"

# ---- What this game was built with before -------------------------------------------------
conf() { [ -f "$CONF" ] && sed -n "s/^$1=//p" "$CONF" | head -1; }
OLD_ID="$(conf id)"; OLD_CERT="$(conf cert)"; CODE="$(conf version_code)"
if [ -n "$OLD_ID" ] && [ -n "$ID" ] && [ "$ID" != "$OLD_ID" ]; then
  stop 6 "the app id was $OLD_ID; another id installs as a second app without the old saves"
fi
ID="${ID:-$OLD_ID}"; NAME="${NAME:-$(conf name)}"; ORI="${ORI:-$(conf orientation)}"; ORI="${ORI:-landscape}"
case "${CODE:-0}" in *[!0-9]*) stop 1 "version_code in apk.conf is not a number" ;; esac
CODE=$(( ${CODE:-0} + 1 ))
case "$ORI" in landscape|portrait|any) ;; *) usage "orientation is landscape, portrait or any" ;; esac

# ---- Tools ----------------------------------------------------------------------------------
MISS=0
row() { printf 'tool\t%s\t%s\t%s\n' "$1" "$2" "$3"; [ "$2" = found ] || MISS=1; }
NODE="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null)"
if [ "${NODE:-0}" -ge 22 ] 2>/dev/null; then row node found "$NODE"; else row node missing "needs 22 or newer, found ${NODE:-none}"; fi
JAVA="$(java -version 2>&1 | sed -n 's/.* version "\([0-9]*\).*/\1/p' | head -1)"
if [ "${JAVA:-0}" -ge 21 ] 2>/dev/null && command -v keytool >/dev/null; then row jdk found "$JAVA"; else row jdk missing "needs 21 or newer, found ${JAVA:-none}"; fi
for t in curl unzip; do if command -v $t >/dev/null; then row $t found -; else row $t missing -; fi; done
SDK="${ANDROID_HOME:-$HOME/.cache/ccgs-android/sdk}"
HAVE_SDK=0
[ -d "$SDK/platforms/android-$PLATFORM" ] && [ -x "$SDK/build-tools/$BT/apksigner" ] && HAVE_SDK=1
if [ $HAVE_SDK = 1 ]; then printf 'tool\tandroid-sdk\tfound\t%s\n' "$SDK"; else printf 'tool\tandroid-sdk\tmissing\t%s\n' "downloaded on the first build, about 400 MB"; fi
if [ $CHECK = 1 ]; then [ $MISS = 0 ] && [ $HAVE_SDK = 1 ] && exit 0; exit 3; fi
[ $MISS = 0 ] || stop 3 "a tool is missing (the tool rows)"

# ---- Values ---------------------------------------------------------------------------------
printf '%s' "$ID" | grep -qE '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$' || usage "--id must look like com.myname.mygame, lower case"
[ -n "$NAME" ] || usage "--name is needed on the first build"
case "$NAME" in *[\<\>\&\"\'\\@?]*|*$'\n'*) usage "the name cannot hold < > & \" ' \\ @ ?" ;; esac

# ---- The key, before anything slow -----------------------------------------------------------
KEYS="$ROOT/builds/keys"; JKS="$KEYS/$GAME.jks"; PASS="$KEYS/$GAME.pass.txt"
if [ ! -f "$JKS" ] || [ ! -f "$PASS" ]; then
  [ -z "$OLD_CERT" ] || stop 6 "this game's key is not here: put $GAME.jks and $GAME.pass.txt back in builds/keys/"
  [ ! -f "$JKS" ] && [ ! -f "$PASS" ] || stop 6 "only one of $GAME.jks and $GAME.pass.txt is in builds/keys/"
  mkdir -p "$KEYS" || stop 1 "cannot make builds/keys"
  git check-ignore -q "$JKS" 2>/dev/null || ! git rev-parse --git-dir >/dev/null 2>&1 || stop 1 "builds/keys/ is not ignored by git; the key must never be committed"
  node -e 'process.stdout.write(require("crypto").randomBytes(24).toString("hex"))' > "$PASS" || stop 1 "cannot write the password"
  keytool -genkeypair -keystore "$JKS" -alias game -keyalg RSA -keysize 2048 -validity 10950 \
    -dname "CN=$GAME" -storepass:file "$PASS" >/dev/null 2>&1 || { rm -f "$JKS" "$PASS"; stop 1 "keytool could not make the key"; }
  printf 'key\tnew\t%s\n' "builds/keys/$GAME.jks"
else
  printf 'key\treused\t%s\n' "builds/keys/$GAME.jks"
fi
CERT="$(keytool -list -v -keystore "$JKS" -alias game -storepass:file "$PASS" 2>/dev/null | sed -n 's/.*SHA256: *//p' | head -1 | tr -d ':' | tr 'A-F' 'a-f')"
[ -n "$CERT" ] || stop 6 "the key cannot be opened with $GAME.pass.txt"
[ -z "$OLD_CERT" ] || [ "$CERT" = "$OLD_CERT" ] || stop 6 "this is not the key the game was first signed with; phones would refuse the update"

# ---- The SDK --------------------------------------------------------------------------------
WORK="$(mktemp -d)" || stop 1 "no temporary folder"
trap 'rm -rf "$WORK"' EXIT
LOG="$WORK/log"
fail() { grep -v '^Picked up' "$LOG" | tail -25 >&2; stop 1 "$1"; }
if [ $HAVE_SDK = 0 ]; then
  [ $LIC = 1 ] || stop 4 "the Android SDK licences are not accepted (--accept-licenses)"
  [ "$(uname -s)" = Linux ] || stop 3 "install the Android SDK and set ANDROID_HOME; this script downloads it on Linux only"
  mkdir -p "$SDK" || stop 1 "cannot make $SDK"
  curl -fsS --retry 3 -m 400 -o "$WORK/tools.zip" "https://dl.google.com/android/repository/$TOOLS_ZIP" 2>"$LOG" || fail "cannot download the SDK from dl.google.com"
  unzip -q "$WORK/tools.zip" -d "$WORK/tools" >"$LOG" 2>&1 || fail "the SDK download is damaged"
  yes 2>/dev/null | "$WORK/tools/cmdline-tools/bin/sdkmanager" --sdk_root="$SDK" \
    "platforms;android-$PLATFORM" "build-tools;$BT" "platform-tools" >"$LOG" 2>&1
  [ -d "$SDK/platforms/android-$PLATFORM" ] && [ -x "$SDK/build-tools/$BT/apksigner" ] || fail "the SDK did not install"
fi
export ANDROID_HOME="$SDK"

# ---- The web build ----------------------------------------------------------------------------
if [ -z "$WEB" ]; then
  bash "$HERE/one-shot-share.sh" "$DIR" --root "$ROOT" >"$LOG" 2>&1 || fail "one-shot-share.sh could not make the shared build"
  WEB="$DIR/dist"
fi
[ -f "$WEB/index.html" ] || stop 1 "no index.html in $WEB"
mkdir -p "$WORK/app/www" && cp -R "$WEB/." "$WORK/app/www/" || stop 1 "cannot copy the web build"
rm -f "$WORK/app/www/apk.conf"

# ---- The Android project ------------------------------------------------------------------------
cd "$WORK/app" || exit 1
echo '{"name":"apk","version":"1.0.0","private":true}' > package.json
npm i --save-exact --no-audit --no-fund "@capacitor/core@$CAP" "@capacitor/cli@$CAP" \
  "@capacitor/android@$CAP" "@capacitor/preferences@$PREFS" >"$LOG" 2>&1 || fail "npm could not fetch Capacitor"
node -e 'require("fs").writeFileSync("capacitor.config.json", JSON.stringify({appId:process.argv[1],appName:process.argv[2],webDir:"www"}))' "$ID" "$NAME"
CAPACITOR_TELEMETRY=0 CI=1 npx cap add android >"$LOG" 2>&1 || fail "Capacitor could not make the Android project"

A=android/app; VN="1.$CODE"
sed -i.bak -e "s/versionCode 1\$/versionCode $CODE/" -e "s/versionName \"1.0\"/versionName \"$VN\"/" $A/build.gradle
M=$A/src/main/AndroidManifest.xml
case "$ORI" in landscape) O=sensorLandscape ;; portrait) O=sensorPortrait ;; *) O="" ;; esac
[ -z "$O" ] || sed -i.bak "s/android:name=\".MainActivity\"/& android:screenOrientation=\"$O\"/" $M
J="$(find $A/src/main/java -name MainActivity.java)"
cat > "$J" <<EOF
package $ID;

import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/** The game's one screen: full screen, and kept awake while it shows. */
public class MainActivity extends BridgeActivity {
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) return;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
EOF
ICON=default
if [ -f "$DIR/icon.png" ]; then
  rm -f $A/src/main/res/mipmap-*/ic_launcher*
  cp "$DIR/icon.png" $A/src/main/res/mipmap-xxxhdpi/ic_launcher.png
  cp "$DIR/icon.png" $A/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png
  ICON=game
fi

# ---- Build, align, sign, check -------------------------------------------------------------------
(cd android && ./gradlew assembleRelease --console=plain -q --no-daemon) >"$LOG" 2>&1 || fail "Gradle could not build the APK"
B="$SDK/build-tools/$BT"; U=$A/build/outputs/apk/release/app-release-unsigned.apk
"$B/zipalign" -f 4 $U aligned.apk >"$LOG" 2>&1 || fail "zipalign failed"
"$B/apksigner" sign --ks "$JKS" --ks-key-alias game --ks-pass "file:$PASS" --out signed.apk aligned.apk >"$LOG" 2>&1 || fail "signing failed"
"$B/apksigner" verify --print-certs signed.apk >"$LOG" 2>&1 || fail "the signature does not verify"
grep -q "$CERT" "$LOG" || fail "the APK is signed with another key"
"$B/aapt2" dump badging signed.apk >"$LOG" 2>&1 || fail "the APK cannot be read"
grep -q "^package: name='$ID' versionCode='$CODE' versionName='$VN'" "$LOG" || fail "the APK's id or version is not what was asked"
unzip -l signed.apk | grep -q ' assets/public/index.html$' || stop 1 "the game is not in the APK"

OUT="$ROOT/builds/$GAME-v$VN.apk"
cp signed.apk "$OUT" && chmod 644 "$OUT" || stop 1 "cannot write $OUT"
{
  echo "# build-apk.sh keeps this. Commit it. Changing id or cert loses players' saves."
  printf 'id=%s\nname=%s\norientation=%s\nversion_code=%s\ncert=%s\n' "$ID" "$NAME" "$ORI" "$CODE" "$CERT"
} > "$CONF" && chmod 644 "$CONF" || stop 1 "the APK is made, but apk.conf could not be written"

printf 'apk\t%s\t%s\n' "builds/$GAME-v$VN.apk" "$(wc -c < "$OUT" | tr -d ' ')"
printf 'version\t%s\t%s\n' "$VN" "$CODE"
printf 'signed\t%s\n' "$CERT"
printf 'icon\t%s\n' "$ICON"
printf 'device\tnot_run\n'
