@echo off
echo Starting Nyx Vision...

REM Add Node.js to PATH
set "PATH=C:\Program Files\nodejs;%PATH%"

cd /d "c:\Users\macca\Documents\Nyx-finetuned\nyx-vision"

if not exist "package.json" (
    echo Error: package.json not found!
    pause
    exit /b 1
)

echo Launching development server...
npm run dev
pause