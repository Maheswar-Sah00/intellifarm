# PostgreSQL Setup Script for Windows
# This script helps set up PostgreSQL for the Farmsight project

Write-Host "PostgreSQL Setup for Farmsight" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if PostgreSQL service exists
$pgServices = Get-Service -Name "*postgresql*" -ErrorAction SilentlyContinue

if ($pgServices) {
    Write-Host "Found PostgreSQL service(s):" -ForegroundColor Green
    $pgServices | ForEach-Object {
        Write-Host "  - $($_.Name): $($_.Status)" -ForegroundColor Yellow
    }
    
    # Try to start the service
    $service = $pgServices | Select-Object -First 1
    if ($service.Status -ne 'Running') {
        Write-Host "`nStarting PostgreSQL service: $($service.Name)" -ForegroundColor Yellow
        try {
            Start-Service -Name $service.Name
            Write-Host "[OK] PostgreSQL service started successfully" -ForegroundColor Green
        } catch {
            Write-Host "[ERROR] Failed to start service. You may need to run as Administrator." -ForegroundColor Red
            Write-Host "  Error: $_" -ForegroundColor Red
        }
    } else {
        Write-Host "[OK] PostgreSQL service is already running" -ForegroundColor Green
    }
} else {
    Write-Host "PostgreSQL service not found." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "To install PostgreSQL on Windows:" -ForegroundColor Cyan
    Write-Host "1. Download from: https://www.postgresql.org/download/windows/" -ForegroundColor White
    Write-Host "2. Or use Chocolatey: choco install postgresql" -ForegroundColor White
    Write-Host "3. Or use winget: winget install PostgreSQL.PostgreSQL" -ForegroundColor White
    Write-Host ""
    Write-Host "After installation, run this script again." -ForegroundColor Yellow
    exit 1
}

# Check if psql is available
$psqlPath = Get-Command psql -ErrorAction SilentlyContinue
if ($psqlPath) {
    Write-Host "`n[OK] PostgreSQL client (psql) is available" -ForegroundColor Green
} else {
    Write-Host "`n[WARNING] PostgreSQL client (psql) not found in PATH" -ForegroundColor Yellow
    Write-Host "  You may need to add PostgreSQL bin directory to your PATH" -ForegroundColor Yellow
}

# Test connection
Write-Host "`nTesting PostgreSQL connection..." -ForegroundColor Cyan
$env:PGPASSWORD = "postgres"
try {
    $result = & psql -h localhost -U postgres -d postgres -c "SELECT version();" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] PostgreSQL connection successful!" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Connection failed. Please check:" -ForegroundColor Red
        Write-Host "  - PostgreSQL is running" -ForegroundColor Yellow
        Write-Host "  - Default password is 'postgres' (or check your .env.local)" -ForegroundColor Yellow
        Write-Host "  - Port 5432 is not blocked by firewall" -ForegroundColor Yellow
    }
} catch {
    Write-Host "[ERROR] Could not test connection. psql may not be in PATH." -ForegroundColor Red
}

Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1. Ensure your .env.local has correct database credentials" -ForegroundColor White
Write-Host "2. Run: npm run setup:db" -ForegroundColor White

