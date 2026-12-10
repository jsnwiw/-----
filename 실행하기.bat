@echo off
REM ============================================================================
REM 티바트 스테이션 로컬 서버 실행 배치 파일
REM - 현재 배치 파일이 있는 폴더로 이동한 뒤 PowerShell 실행 정책을 우회해 server.ps1 실행
REM ============================================================================
cd /d "%~dp0"
REM 로컬 HTTP 서버 시작 (종료 후 사용자가 메시지를 볼 수 있도록 pause 유지)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
