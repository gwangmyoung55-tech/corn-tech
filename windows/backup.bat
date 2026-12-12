@echo off
chcp 65001 >nul
REM ===== DB 백업 (작업 스케줄러에 매일 등록 권장) =====
REM 아래 3줄을 회사 환경에 맞게 수정하세요
set PG_BIN=C:\Program Files\PostgreSQL\16\bin
set PGPASSWORD=toolerp
set BACKUP_DIR=%~dp0..\backups

cd /d "%~dp0\.."
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmm"') do set TS=%%i
"%PG_BIN%\pg_dump.exe" -U toolerp -h localhost -F c -f "%BACKUP_DIR%\toolerp_%TS%.dump" toolerp
if errorlevel 1 (echo [오류] 백업 실패) else (echo 백업 완료: %BACKUP_DIR%\toolerp_%TS%.dump)
REM 30일 지난 백업 자동 삭제
forfiles /p "%BACKUP_DIR%" /m *.dump /d -30 /c "cmd /c del @path" 2>nul
if not "%1"=="nopause" pause
