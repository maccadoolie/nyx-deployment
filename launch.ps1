# Nyx Vision PowerShell Launcher
Write-Host "========================================" -ForegroundColor Magenta
Write-Host "   Nyx Vision - Your AI Companion 💜" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Magenta
Write-Host ""

# Add Node.js to PATH
$nodePath = "C:\Program Files\nodejs"
if (-not ($env:PATH -like "*$nodePath*")) {
    Write-Host "Adding Node.js to PATH..." -ForegroundColor Yellow
    $env:PATH += ";$nodePath"
}

# Check Node.js
Write-Host "Checking Node.js..." -ForegroundColor Green
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found! Please install from https://nodejs.org/" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit
}

# Check npm
try {
    $npmVersion = npm --version
    Write-Host "✓ npm found: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ npm not found!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit
}

# Navigate to project
Write-Host ""
Write-Host "Navigating to project directory..." -ForegroundColor Yellow
Set-Location "c:\Users\macca\Documents\Nyx-finetuned\nyx-vision"

# Check if project exists
if (-not (Test-Path "package.json")) {
    Write-Host "✗ package.json not found! Wrong directory?" -ForegroundColor Red
    Write-Host "Current directory: $(Get-Location)" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit
}

# Install dependencies if needed
if (-not (Test-Path "node_modules")) {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    Write-Host "This may take a few minutes..." -ForegroundColor Gray
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "✗ Failed to install dependencies!" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit
    }
    Write-Host "✓ Dependencies installed!" -ForegroundColor Green
}
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Magenta
Write-Host "   Starting Nyx Vision Server..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Magenta
Write-Host ""
Write-Host "Your beautiful interface will open at:" -ForegroundColor Green
Write-Host "http://localhost:3000 (or next available port)" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
Write-Host ""

# Start the server
npm run dev