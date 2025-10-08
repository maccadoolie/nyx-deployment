@echo off
echo ========================================
echo    Nyx Vision - Quick Troubleshoot
echo ========================================
echo.

REM Navigate to project directory
cd /d "c:\Users\macca\Documents\Nyx-finetuned\nyx-vision"

echo Current directory: %CD%
echo.

echo Checking project files...
if exist "package.json" (echo ✓ package.json found) else (echo ✗ package.json MISSING)
if exist "src\main.tsx" (echo ✓ src\main.tsx found) else (echo ✗ src\main.tsx MISSING)
if exist "index.html" (echo ✓ index.html found) else (echo ✗ index.html MISSING)
if exist "node_modules" (echo ✓ node_modules found) else (echo ✗ node_modules MISSING - run 'npm install')
echo.

echo Checking Node.js...
where node >nul 2>&1
if %errorlevel% equ 0 (
    echo ✓ Node.js found at:
    where node
    echo Version:
    node --version
) else (
    echo ✗ Node.js NOT FOUND in PATH
)
echo.

echo Checking npm...
where npm >nul 2>&1
if %errorlevel% equ 0 (
    echo ✓ npm found at:
    where npm  
    echo Version:
    npm --version
) else (
    echo ✗ npm NOT FOUND in PATH
)
echo.

echo Checking ports...
echo Checking if port 3000 is in use...
netstat -an | find ":3000" >nul 2>&1
if %errorlevel% equ 0 (
    echo ! Port 3000 is in use - Vite will use next available port
) else (
    echo ✓ Port 3000 is available
)
echo.

echo ========================================
echo To run Nyx Vision:
echo 1. Double-click launcher.bat
echo 2. Or run: npm run dev
echo ========================================
pause