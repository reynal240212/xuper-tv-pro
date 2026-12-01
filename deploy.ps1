# deploy.ps1 - commit + push a GitHub. Render despliega solo al detectar el push.
#
# Uso:
#   powershell -ExecutionPolicy Bypass -File .\deploy.ps1 "mensaje del commit"
#   powershell -ExecutionPolicy Bypass -File .\deploy.ps1
#   powershell -ExecutionPolicy Bypass -File .\deploy.ps1 "prueba" -DryRun
#   powershell -ExecutionPolicy Bypass -File .\deploy.ps1 "solo commit" -NoPush
#
# Opciones:
#   -Message  Texto del commit (si se omite, usa fecha y hora).
#   -DryRun   Muestra lo que se incluiria, sin commit ni push.
#   -NoPush   Crea el commit pero no lo sube.

[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$Message = "",

    [switch]$DryRun,

    [switch]$NoPush
)

function Fail([string]$text) {
    Write-Host ""
    Write-Host "ERROR: $text" -ForegroundColor Red
    exit 1
}

$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
Push-Location $repo

try {
    & git rev-parse --is-inside-work-tree 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Fail "Esta carpeta no es un repositorio git: $repo"
    }

    $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
    $remotes = @(& git remote)

    if (-not $NoPush -and $remotes -notcontains "origin") {
        Fail "No existe el remoto 'origin'. Configura GitHub antes de desplegar."
    }

    Write-Host "Repositorio: $repo" -ForegroundColor DarkGray
    Write-Host "Rama: $branch" -ForegroundColor DarkGray
    Write-Host ""

    & git add -A
    if ($LASTEXITCODE -ne 0) {
        Fail "git add fallo."
    }

    $staged = @(& git diff --cached --name-only)
    $staged = @($staged | Where-Object { $_ -and $_.Trim() -ne "" })

    if ($staged.Count -eq 0) {
        Write-Host "Nada que desplegar: no hay cambios pendientes." -ForegroundColor Yellow
        exit 0
    }

    Write-Host "Archivos incluidos ($($staged.Count)):" -ForegroundColor Cyan
    $staged | ForEach-Object { Write-Host "  $_" }

    $big = @()
    foreach ($file in $staged) {
        if (Test-Path -LiteralPath $file -PathType Leaf) {
            $size = (Get-Item -LiteralPath $file).Length
            if ($size -gt 20MB) {
                $big += ("{0} ({1} MB)" -f $file, [math]::Round($size / 1MB, 1))
            }
        }
    }
    if ($big.Count -gt 0) {
        Write-Host ""
        Write-Host "Aviso: hay archivos de mas de 20 MB:" -ForegroundColor Yellow
        $big | ForEach-Object { Write-Host "  $_" }
        $answer = Read-Host "Continuar de todas formas? (s/N)"
        if ($answer -notmatch "^(s|si|y|yes)$") {
            Write-Host "Cancelado. Los cambios quedan en staging." -ForegroundColor Yellow
            exit 1
        }
    }

    if ([string]::IsNullOrWhiteSpace($Message)) {
        $Message = "Update " + (Get-Date -Format "yyyy-MM-dd HH:mm")
    }

    Write-Host ""
    Write-Host "Mensaje: $Message" -ForegroundColor DarkGray

    if ($DryRun) {
        Write-Host "(DryRun) No se crea commit ni se sube nada." -ForegroundColor Yellow
        exit 0
    }

    & git commit -m $Message
    if ($LASTEXITCODE -ne 0) {
        Fail "git commit fallo."
    }

    $hash = (& git rev-parse --short HEAD).Trim()
    Write-Host ""
    Write-Host "Commit creado: $hash" -ForegroundColor Green

    if ($NoPush) {
        Write-Host "Push omitido (-NoPush)." -ForegroundColor Yellow
        exit 0
    }

    Write-Host "Subiendo a origin/$branch ..." -ForegroundColor Cyan
    & git push origin $branch
    if ($LASTEXITCODE -ne 0) {
        Fail "git push fallo. Revisa tus credenciales de GitHub (git config / token)."
    }

    Write-Host ""
    Write-Host "Listo. Render desplegara este commit en unos 15-60 s." -ForegroundColor Green
    Write-Host "Web: https://xuper-tv-pro.onrender.com" -ForegroundColor Green
    Write-Host "Recuerda hacer Ctrl+F5 para saltar la cache del navegador." -ForegroundColor DarkGray
}
finally {
    Pop-Location
}
