#!/usr/bin/env bash
# CHANGELOG.md에서 맨 위 버전의 내용을 꺼낸다. 번호를 주면 그 버전을 꺼낸다
awk -v want="${1:-}" '/^## /{ if (on) exit; if (want == "" || $2 == want) { on = 1; next } } on' CHANGELOG.md | sed -e '/./,$!d'
