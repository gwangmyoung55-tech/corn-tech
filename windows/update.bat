@echo off
chcp 65001 >nul
REM ===== 새 버전으로 업데이트 (서버를 먼저 끄고 실행) =====
cd /d "%~dp0\.."
echo 업데이트 전에 백업합니다...
call "%~dp0backup.bat" nopause
git pull || goto :err
call npm ci || goto :err
call npx drizzle-kit push || goto :err
call npm run build || goto :err
echo 업데이트 완료! start-server.bat 으로 다시 실행하세요.
pause
exit /b
:err
echo [오류] 업데이트 실패. 위 메시지를 확인하세요.
pause
