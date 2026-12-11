@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo  (주)미래 금형관리 시스템 - 서버 설정 올리기
echo   1) 정비 요청 푸시 알림 서버 코드 (Cloud Functions)
echo   2) Firestore 보안 규칙
echo ============================================================
echo.
where node >nul 2>nul || (echo [오류] Node.js 가 설치되어 있지 않습니다. https://nodejs.org 에서 LTS 버전을 설치하세요. & pause & exit /b 1)

echo [1/3] Firebase 로그인 - 처음 한 번 브라우저가 열리면 회사 Google 계정으로 로그인하세요.
call npx -y firebase-tools@latest login
if errorlevel 1 (echo [오류] 로그인하지 못했습니다. & pause & exit /b 1)

echo.
echo [2/3] 서버 코드 준비 중...
pushd functions
call npm install --no-audit --no-fund
if errorlevel 1 (popd & echo [오류] 패키지 설치 실패 & pause & exit /b 1)
popd

echo.
echo [3/3] 올리는 중... (처음에는 5~10분 걸릴 수 있습니다)
set TRY=1
:deploy
call npx -y firebase-tools@latest deploy --only functions,firestore:rules --project mold-dc97f --force
if not errorlevel 1 goto ok
if %TRY% GEQ 3 (echo. & echo [오류] 올리기에 실패했습니다. 위의 빨간 메시지를 캡처해 주세요. & pause & exit /b 1)
set /a TRY+=1
echo.
echo  처음 설정할 때는 Google 쪽 권한 준비에 몇 분이 걸립니다. 3분 뒤 자동으로 다시 시도합니다... (%TRY%/3)
timeout /t 180 /nobreak >nul
goto deploy
:ok

echo.
echo ============================================================
echo  완료! 푸시 알림 서버와 보안 규칙이 적용되었습니다.
echo ============================================================
pause
