@echo off
echo ============================================================
echo  Starting React Frontend (Port 3000)
echo ============================================================
if exist "D:\Softwares\NodeJS" (
    set "PATH=D:\Softwares\NodeJS;%PATH%"
)
cd /d "%~dp0frontend"
if not exist "node_modules" (
    echo Installing frontend dependencies...
    call npm.cmd install --legacy-peer-deps
)
call npm.cmd run dev
pause
