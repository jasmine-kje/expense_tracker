#!/usr/bin/env bash
# 설치 파일에 위험한 설정이 들어가지 않았는지 확인한다. 하나라도 걸리면 배포하지 않는다
set -euo pipefail
AAPT=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)aapt2
INFO=$("$AAPT" dump badging "$1"); PERM=$("$AAPT" dump permissions "$1" | grep '^uses-permission'); TREE=$("$AAPT" dump xmltree "$1" --file AndroidManifest.xml)
echo "$PERM"
if grep -q application-debuggable <<< "$INFO"; then echo '실패: 디버그 빌드'; exit 1; fi
if grep -vE "RECEIVE_SMS|DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION" <<< "$PERM"; then echo '실패: 예정에 없는 권한'; exit 1; fi
grep -q 'allowBackup.*=false' <<< "$TREE" || { echo '실패: 자동 백업이 켜짐'; exit 1; }
echo '설치 파일 점검 통과'
