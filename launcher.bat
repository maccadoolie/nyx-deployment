@echo off
echo ========================================
echo    Nyx Vision - Your AI Companion 💜
echo ========================================
echo.

REM Add Node.js to PATH if not already there
set "NODE_PATH=C:\Program Files\nodejs"
if not "%PATH:C:\Program Files\nodejs=%" == "%PATH%" (
    echo Node.js already in PATH
) else (
    echo Adding Node.js to PATH...
    set "PATH=%PATH%;%NODE_PATH%"
)

REM Check if Node.js is available
echo Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found! Please install Node.js from https://nodejs.org/
    echo Press any key to exit...
    pause >nul
    exit /b 1
)

echo Node.js found: 
node --version

REM Check if npm is available (use full path)
echo Checking npm...
"C:\Program Files\nodejs\npm.cmd" --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: npm not found at expected location!
    echo Press any key to exit...
    pause >nul
    exit /b 1
)

echo npm version: 
"C:\Program Files\nodejs\npm.cmd" --version
echo.

REM Navigate to project directory
echo Navigating to project directory...
cd /d "c:\Users\macca\Documents\Nyx-finetuned\nyx-vision"

REM Check if package.json exists
if not exist "package.json" (
    echo ERROR: package.json not found! Are you in the right directory?
    echo Current directory: %CD%
    echo Press any key to exit...
    pause >nul
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    echo This may take a few minutes on first run...
    npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies!
        echo Press any key to exit...
        pause >nul
        exit /b 1
    )
    echo Dependencies installed successfully!
    echo.
)

echo ========================================
echo    Starting Nyx Vision Development Server
echo ========================================
echo.
echo Your beautiful Nyx interface will open at:
echo http://localhost:3000 (or next available port)
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start the development server
"C:\Program Files\nodejs\npm.cmd" run dev

REM If we get here, the server has stopped
echo.
echo ========================================
echo    Nyx Vision Server Stopped
echo ========================================
echo Press any key to exit...
pause >nul