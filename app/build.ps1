# Voice -- one-command Windows build.
#
# Usage (from this folder):
#   .\build.ps1
#
# Produces:
#   src-tauri\target\release\bundle\nsis\Voice_0.1.0_x64-setup.exe

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

function Test-Command($name) {
    return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

Write-Host "================================================" -ForegroundColor Cyan
Write-Host " Voice -- Windows installer build" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# ----- Prerequisite checks ---------------------------------------------------
Write-Host "Checking prerequisites..." -ForegroundColor Yellow
if (-not (Test-Command "node")) {
    Write-Host "  [X] Node.js not found. Install from https://nodejs.org" -ForegroundColor Red
    exit 1
}
Write-Host "  [OK] Node.js $(node --version)" -ForegroundColor Green

if (-not (Test-Command "npm")) {
    Write-Host "  [X] npm not found." -ForegroundColor Red
    exit 1
}
Write-Host "  [OK] npm $(npm --version)" -ForegroundColor Green

if (-not (Test-Command "cargo")) {
    Write-Host "  [X] Rust/Cargo not found. Install from https://rustup.rs" -ForegroundColor Red
    exit 1
}
Write-Host "  [OK] Rust $(cargo --version)" -ForegroundColor Green
Write-Host ""

# ----- Install JS dependencies ----------------------------------------------
# Always run npm install: it is idempotent (a few seconds when nothing changed)
# and ensures any newly added devDependencies are present.
Write-Host "Syncing npm dependencies..." -ForegroundColor Yellow
npm install --no-audit --no-fund
if ($LASTEXITCODE -ne 0) {
    Write-Host "  [X] npm install failed." -ForegroundColor Red
    exit 1
}
Write-Host "  [OK] dependencies up to date" -ForegroundColor Green
Write-Host ""

# ----- Security audit --------------------------------------------------------
Write-Host "Running npm audit..." -ForegroundColor Yellow
npm audit --audit-level=moderate 2>&1 | Out-Host
$auditExit = $LASTEXITCODE
if ($auditExit -ne 0) {
    Write-Host ""
    Write-Host "  [!] npm audit reported issues. Review above before shipping." -ForegroundColor Yellow
    Write-Host "      The build will continue. Fix with: npm audit fix" -ForegroundColor Gray
} else {
    Write-Host "  [OK] No known vulnerabilities" -ForegroundColor Green
}
Write-Host ""

# ----- Build -----------------------------------------------------------------
Write-Host "Building the Windows installer (3 to 5 minutes on first run)..." -ForegroundColor Yellow
Write-Host "Cargo will download and compile Rust dependencies the first time." -ForegroundColor Gray
Write-Host ""

npm run tauri:build
if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "  [X] Build failed. Scroll up for the error." -ForegroundColor Red
    Write-Host "      If 'link.exe not found': install MSVC Build Tools" -ForegroundColor Gray
    Write-Host "      (Visual Studio Installer -> Desktop development with C++)" -ForegroundColor Gray
    exit 1
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host " Build complete!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green

$bundleDir = Join-Path $ScriptDir "src-tauri\target\release\bundle\nsis"
$installer = $null
if (Test-Path $bundleDir) {
    $installer = Get-ChildItem -Path $bundleDir -Filter "*-setup.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
}

if ($installer) {
    Write-Host ""
    Write-Host "Installer: $($installer.FullName)" -ForegroundColor Cyan
    $sizeMB = [math]::Round($installer.Length / 1MB, 2)
    Write-Host "Size:      $sizeMB MB" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Double-click it to install. Voice will appear in the Start menu." -ForegroundColor White
} else {
    Write-Host ""
    Write-Host "Build succeeded but the installer was not found at the expected path." -ForegroundColor Yellow
    $bundleRoot = Join-Path $ScriptDir "src-tauri\target\release\bundle"
    Write-Host "Look under: $bundleRoot" -ForegroundColor Gray
}
