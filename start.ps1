# Simple Nyx Vision Launcher
Write-Host "Starting Nyx Vision..." -ForegroundColor Cyan

# Add Node.js to PATH
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH

# Navigate to project directory
Set-Location "c:\Users\macca\Documents\Nyx-finetuned\nyx-vision"

# Check if we're in the right place
if (-not (Test-Path "package.json")) {
    Write-Host "Error: package.json not found!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit
}

# Start the server
Write-Host "Launching development server..." -ForegroundColor Green
npm run dev