@echo off
echo 🚀 Starting Nyx Vision with Memory Persistence Backend...
echo.

REM Check if Node.js is available
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if dependencies are installed
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install dependencies
        pause
        exit /b 1
    )
)

echo 🔧 Starting backend server and frontend...
echo 💾 Backend will handle conversations.json persistence
echo 🌐 Frontend will be available at http://localhost:3000
echo 🔧 Backend API will be available at http://localhost:3001
echo.
echo Press Ctrl+C to stop both servers
echo.
start http://localhost:3000

REM Start both servers concurrently
npm run dev:full

pause