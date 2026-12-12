@echo off
chcp 65001 >nul
REM ===== 최초 설치 (한 번만 실행) =====
cd /d "%~dp0\.."
if not exist .env (
  copy .env.example .env >nul
  echo [!] .env 파일을 만들었습니다. 메모장으로 열어 DATABASE_URL 과 SESSION_SECRET 을 수정한 뒤 다시 실행하세요.
  notepad .env
  pause
  exit /b
)
echo [1/4] 프로그램 부품 설치 중...
call npm ci || goto :err
echo [2/4] 데이터베이스 표 만드는 중...
call npx drizzle-kit push --force || goto :err
echo [3/4] 기본 자료(관리자 계정, 창고, 분류) 넣는 중...
call npm run seed || goto :err
echo [4/4] 프로그램 빌드 중...
call npm run build || goto :err
echo.
echo 설치 완료! start-server.bat 으로 실행하세요.
echo 첫 로그인: 아이디 admin / 비밀번호 admin1234  (바로 변경하세요)
pause
exit /b
:err
echo.
echo [오류] 위 메시지를 확인하세요. 설치가이드의 "문제 해결"을 참고하세요.
pause
