# PowerShell script to start Nyx Vision with Memory Persistence Backend
Write-Host "🚀 Starting Nyx Vision with Memory Persistence Backend..." -ForegroundColor Green
Write-Host ""

# Check if Node.js is available
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Please install Node.js from https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

# Check if dependencies are installed
if (-Not (Test-Path "node_modules")) {
    Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}

Write-Host "🔧 Starting backend server and frontend..." -ForegroundColor Cyan
Write-Host "💾 Backend will handle conversations.json persistence" -ForegroundColor Blue
Write-Host "🌐 Frontend will be available at http://localhost:3000" -ForegroundColor Blue
Write-Host "🔧 Backend API will be available at http://localhost:3001" -ForegroundColor Blue
Write-Host ""
Write-Host "Press Ctrl+C to stop both servers" -ForegroundColor Yellow
Write-Host ""

# Start both servers concurrently
npm run dev:full

Read-Host "Press Enter to exit"