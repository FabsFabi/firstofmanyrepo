# Orinoco — one-shot bootstrap.
#
# Run from anywhere:
#   powershell -ExecutionPolicy Bypass -File "C:\Users\peter\Documents\Fabiola\Application Orinoco\orinoco-app\bootstrap.ps1"
#
# What it does:
#   1. Installs Node.js LTS via winget if it's missing (one time only).
#   2. Confirms .env.local has the Supabase wiring.
#   3. Runs `npm install` if node_modules is missing (one time only).
#   4. Starts `npm run dev` — Vite opens http://localhost:5173 in your browser.
#
# Stop the dev server with Ctrl+C.

$ErrorActionPreference = "Stop"

# Always operate from the script's directory so the user can invoke it via
# absolute path without having to cd first.
Set-Location -LiteralPath $PSScriptRoot

function Write-Step([string]$msg) {
  Write-Host ""
  Write-Host "[ $msg ]" -ForegroundColor Cyan
}

function Write-OK([string]$msg) {
  Write-Host "  $msg" -ForegroundColor Green
}

function Write-Warn([string]$msg) {
  Write-Host "  $msg" -ForegroundColor Yellow
}

function Write-Err([string]$msg) {
  Write-Host "  $msg" -ForegroundColor Red
}

# ── 0. Working directory sanity ─────────────────────────────────────────────
if (-not (Test-Path "package.json")) {
  Write-Err "package.json not found in $PSScriptRoot."
  Write-Err "This script must live next to orinoco-app/package.json."
  exit 1
}

# ── 1. Node check + auto-install ────────────────────────────────────────────
Write-Step "Checking for Node.js"
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Warn "Node.js not found. Installing via winget (one-time, ~2 min)..."
  Write-Host ""
  try {
    & winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  } catch {
    Write-Err "winget failed: $($_.Exception.Message)"
    Write-Err "Manual install: https://nodejs.org/en/download/"
    exit 1
  }
  Write-Host ""
  Write-OK "Node.js installed."
  Write-Host ""
  Write-Warn "IMPORTANT — close this PowerShell window and open a new one,"
  Write-Warn "then re-run this script. Windows needs a fresh shell to find Node on PATH."
  exit 0
}
$nodeVer = & node -v
Write-OK "Node $nodeVer at $($node.Source)"

# ── 2. .env.local sanity ────────────────────────────────────────────────────
Write-Step "Checking .env.local"
if (-not (Test-Path ".env.local")) {
  Write-Warn ".env.local missing — app will run in MOCK MODE (no backend)."
} else {
  $envText = Get-Content .env.local -Raw
  if ($envText -match "VITE_SUPABASE_URL\s*=\s*https?://\S+") {
    Write-OK ".env.local found with Supabase URL"
  } else {
    Write-Warn "VITE_SUPABASE_URL is empty — app will run in MOCK MODE."
  }
}

# ── 3. npm install (idempotent) ─────────────────────────────────────────────
Write-Step "Installing dependencies"
if (Test-Path "node_modules") {
  Write-OK "node_modules already exists. Skipping (delete the folder to force reinstall)."
} else {
  Write-Host "  Running npm install (~1-2 min, ~250 MB)..."
  Write-Host ""
  & npm install
  if ($LASTEXITCODE -ne 0) {
    Write-Err "npm install failed (exit code $LASTEXITCODE)."
    exit 1
  }
  Write-Host ""
  Write-OK "Dependencies installed."
}

# ── 4. Start dev server ─────────────────────────────────────────────────────
Write-Step "Starting Vite dev server"
Write-Host "  Vite will open http://localhost:5173 in your default browser." -ForegroundColor Gray
Write-Host "  Stop with Ctrl+C." -ForegroundColor Gray
Write-Host ""
& npm run dev
