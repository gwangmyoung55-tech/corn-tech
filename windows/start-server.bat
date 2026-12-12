@echo off
chcp 65001 >nul
REM ===== 서버 실행 (이 창을 닫으면 서버가 꺼집니다) =====
cd /d "%~dp0\.."
title 공구 관리 프로그램 서버
echo 서버를 시작합니다. 이 창을 닫지 마세요.
echo 이 PC에서:   http://localhost:3000
echo 다른 PC에서: http://[이 PC의 IP주소]:3000   (ipconfig 로 IPv4 주소 확인)
:loop
call npm start
echo 서버가 멈췄습니다. 5초 뒤 다시 시작합니다...
timeout /t 5 >nul
goto loop
