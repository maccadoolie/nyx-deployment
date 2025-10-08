@echo off
echo ========================================
echo    Nyx Vision - Quick Launcher
echo ========================================
echo.

REM Set full PATH including Node.js
set "PATH=C:\Program Files\nodejs;%PATH%"

cd /d "c:\Users\macca\Documents\Nyx-finetuned\nyx-vision"

echo Starting development server...
npm run dev

echo.
echo Server stopped. Press any key to exit...
pause >nul