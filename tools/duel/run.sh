#!/bin/sh
# 결투장 시험: run.sh [이름…] — 파일끼리 나란히 돌리고 실패만 짧게 보여 줘요
cd "$(dirname "$0")/../.."; F=""; for n in "$@"; do F="$F tools/duel/$n.test.cjs"; done
node --test --test-reporter=tap ${F:-tools/duel/*.test.cjs} > /tmp/duel-test.log 2>&1; R=$?
grep -aE "^ *not ok|^ *(error|expected|actual):|^ +page.evaluate|^ +[+-] |^# (pass|fail)" /tmp/duel-test.log | cut -c1-170 | head -${LINES_MAX:-36}; exit $R
