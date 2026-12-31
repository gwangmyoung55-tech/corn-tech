#!/bin/sh
# 시험판 만들기: try.sh <폴더> — 새 코드만 <폴더>/try 에 두고 그림 · 글꼴은 위 폴더 것을 같이 써요 (공개 게임은 그대로)
set -e; cd "$(dirname "$0")/../.."; O="${1:?폴더를 적어 주세요}/try"; rm -rf "$O"; mkdir -p "$O"; cp -r js "$O/js"
sed -e 's|<head>|<head><base href="../"><meta name="robots" content="noindex">|' -e 's|src="js/|src="try/js/|g' index.html > "$O/index.html"; grep -q '<base href="../">' "$O/index.html"; du -sh "$O"
