@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo (주)미래 금형관리 시스템 서버 실행 중: http://localhost:8082
start "" http://localhost:8082/
python -m http.server 8082
