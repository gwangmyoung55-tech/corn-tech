#!/bin/sh
# 실시간 결투 시험: run.sh [이름…] — 파일끼리 나란히 돌리고 실패만 짧게 보여 줘요
cd "$(dirname "$0")/../.."; F=""; for n in "$@"; do F="$F tools/live/$n.test.cjs"; done; L=$(mktemp)
node --test --test-concurrency=${JOBS:-3} --test-reporter=tap ${F:-tools/live/*.test.cjs} > "$L" 2>&1; R=$?
grep -aE "^ *not ok|^ *(error|expected|actual):|^ +page.evaluate|^ +[+-] |^# (pass|fail)" "$L" | cut -c1-170 | head -${LINES_MAX:-36}; rm -f "$L"; exit $R
