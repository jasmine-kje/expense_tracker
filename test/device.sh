#!/usr/bin/env bash
# 가상 폰에 설치해 권한, 외부 침입 차단, 문자 읽기, 저장 유지를 확인한다
set -euo pipefail
APK=$1; PKG=io.github.jasminekje.ledger; DATA=/data/data/$PKG
export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p shots "$ANDROID_AVD_HOME"
show() { [ -s "$1" ] && { echo "IMG $1"; base64 -w 4000 "$1" | sed 's/^/B64 /'; } || true; }
trap 'c=$?; [ $c = 0 ] || { echo "종료 $c"; tail -25 shots/emulator.txt 2>/dev/null; }; for f in shots/*.png; do show "$f"; done' EXIT
fail() { echo "실패: $1"; grep -o "text=\"[^\"]\+\"" shots/ui.xml 2>/dev/null | head -40 || true; echo "앱 상태: $(adb shell pidof $PKG || echo 꺼짐)"; adb logcat -d | grep -E "AndroidRuntime|Capacitor|ActivityTaskManager.*ledger|ActivityManager.*ledger|WindowManager.*ledger" | tail -45 || true; adb exec-out screencap -p > shots/fail.png || true; exit 1; }
IMG='system-images;android-34;google_apis;x86_64'
AAPT=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)aapt2

echo '== 설치 파일'
"$AAPT" dump badging "$APK" > shots/badging.txt
grep -q application-debuggable shots/badging.txt && fail '디버그 빌드'
"$AAPT" dump permissions "$APK" | tee shots/permissions.txt
grep -q 'android.permission.INTERNET' shots/permissions.txt && fail '인터넷 권한'

echo '== 가상 폰 준비'
yes | sdkmanager --install "$IMG" emulator > /dev/null || true
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force > /dev/null
sed -i '/disk.dataPartition.size/d' "$ANDROID_AVD_HOME/t.avd/config.ini"; echo 'disk.dataPartition.size=2048M' >> "$ANDROID_AVD_HOME/t.avd/config.ini"
df -h / | tail -1; emulator -accel-check || true
nohup emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > shots/emulator.txt 2>&1 &
sleep 20; pgrep -f 'qemu|emulator' > /dev/null || { echo '가상 폰이 바로 꺼짐'; exit 1; }
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
adb shell settings put global window_animation_scale 0
adb shell settings put global hide_error_dialogs 1
adb shell wm size 720x1600; adb shell wm density 280
sleep 40
adb install "$APK"
adb shell pm grant $PKG android.permission.RECEIVE_SMS
adb shell cmd notification allow_listener $PKG/$PKG.PayListener

texts() { adb shell uiautomator dump /sdcard/u.xml > /dev/null 2>&1 || true; adb exec-out cat /sdcard/u.xml; }
waitfor() { for _ in $(seq 30); do texts > shots/ui.xml; grep -q "$1" shots/ui.xml && return 0; sleep 2; done; fail "화면에 '$1' 없음"; }
tap() { waitfor "text=\"$1\""; read -r x y < <(python3 - "$1" <<'P'
import re,sys
s=open('shots/ui.xml',encoding='utf8').read()
m=re.search(r'text="'+re.escape(sys.argv[1])+r'"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',s)
a=list(map(int,m.groups()));print((a[0]+a[2])//2,(a[1]+a[3])//2)
P
); adb shell input tap "$x" "$y"; sleep 1; }
start() { adb shell am start -W -n $PKG/.MainActivity > /dev/null; }

echo '== 실행'
start; waitfor '지출 입력'; adb exec-out screencap -p > shots/1-start.png

echo '== 가짜 문자 방송 차단'
adb shell am broadcast -a android.provider.Telephony.SMS_RECEIVED -n $PKG/.SmsReceiver 2>&1 | tee shots/spoof.txt || true
grep -qiE 'SecurityException|Permission Denial|not allowed' shots/spoof.txt || fail '가짜 방송이 막히지 않음'

echo '== 문자 읽기'
adb emu sms send 15447200 'ShinhanCard 12,000원 승인 12/28 14:05 STARBUCKS'
adb emu sms send 15447200 '[Web발신] 인증번호 123456 을 입력하세요'
adb shell cmd notification post -S bigtext -t 'Bank' other 'other_app_9,999원_결제' > /dev/null
waitfor '확인 대기 1'; adb exec-out screencap -p > shots/2-inbox.png
tap '확인 대기 1'; waitfor '원문 보기'; adb exec-out screencap -p > shots/3-review.png
adb shell input keyevent BACK; sleep 2; waitfor '지출 입력'; adb shell input keyevent BACK; sleep 1; start; waitfor '지출 입력'

echo '== 저장과 다시 열기'
tap '설정'; tap '다크'; sleep 2; adb exec-out screencap -p > shots/4-settings.png; adb shell input keyevent BACK; sleep 1; waitfor '지출 입력'
adb shell am force-stop $PKG; start; waitfor '확인 대기 1'; adb exec-out screencap -p > shots/5-reopen.png

echo '== 폰 안의 파일'
adb root > /dev/null; adb wait-for-device; sleep 3
adb shell cat $DATA/shared_prefs/inbox.xml > shots/inbox.xml
grep -q STARBUCKS shots/inbox.xml || fail '결제 문자가 없음'
grep -q 123456 shots/inbox.xml && fail '인증번호 문자가 저장됨'
grep -q 9,999 shots/inbox.xml && fail '다른 앱 알림이 저장됨'
adb shell cat $DATA/files/ledger.json | tee shots/ledger.json | grep -q '"mode":"dark"' || fail '설정이 저장되지 않음'
adb shell ls -ld $DATA $DATA/files/ledger.json
adb logcat -d | grep -E 'STARBUCKS|FATAL EXCEPTION' && fail '로그에 문자 내용이나 오류'
echo '모두 통과'; adb emu kill || true
