$ErrorActionPreference = 'Stop'

function Wait-IfNeeded {
    param([int]$ArgCount)
    if ($env:PI_NO_PAUSE -ieq '1') { return }
    if ($ArgCount -eq 0 -and -not [Console]::IsInputRedirected) {
        Write-Host -NoNewline 'Press any key to continue . . . '
        [void][System.Console]::ReadKey($true)
        Write-Host ''
    }
}

$argCount = $args.Count
$kitRoot = Split-Path -Parent $PSScriptRoot

$passArgs = @()
$runDoctor = $false
foreach ($a in $args) {
    if ($a -eq '--doctor') {
        $runDoctor = $true
    } elseif ($a -eq '--diag') {
        $env:PI_AGENT_DIAGNOSTICS = '1'
        if (-not $env:PI_AGENT_DIAGNOSTICS_FILE) {
            $env:PI_AGENT_DIAGNOSTICS_FILE = Join-Path (Get-Location).Path 'logs\pi-diagnostics.jsonl'
        }
    } else {
        $passArgs += $a
    }
}

$env:PYTHONUTF8 = '1'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

if ($runDoctor) {
    $nodeCmd = (Get-Command node -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
    if (-not $nodeCmd) {
        Write-Host '[ERROR] Node.js not found in PATH.'
        Wait-IfNeeded -ArgCount $argCount
        exit 1
    }
    $doctorLocal = Join-Path $kitRoot 'lib\pi-doctor.mjs'
    $doctorUser = Join-Path $env:USERPROFILE '.pi\agent\lib\pi-doctor.mjs'
    $doctorScript = if (Test-Path -LiteralPath $doctorLocal -PathType Leaf) { $doctorLocal } elseif (Test-Path -LiteralPath $doctorUser -PathType Leaf) { $doctorUser } else { $null }
    if (-not $doctorScript) {
        Write-Host '[ERROR] pi-doctor.mjs not found. Run win64\install-win64.ps1 first.'
        Wait-IfNeeded -ArgCount $argCount
        exit 1
    }
    $ErrorActionPreference = 'Continue'
    & $nodeCmd $doctorScript @passArgs
    $exitCode = if ($null -ne $LASTEXITCODE) { $LASTEXITCODE } else { 0 }
    Wait-IfNeeded -ArgCount $argCount
    exit $exitCode
}

$piPs1 = Join-Path $env:USERPROFILE '.pi\agent\bin\pi.ps1'
$piCmd = Join-Path $env:USERPROFILE '.pi\agent\bin\pi.cmd'
$piExe = (Get-Command pi -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)

$launcher = $null
if (Test-Path -LiteralPath $piPs1 -PathType Leaf) { $launcher = $piPs1 }
elseif (Test-Path -LiteralPath $piCmd -PathType Leaf) { $launcher = $piCmd }
elseif ($piExe) { $launcher = $piExe }

if (-not $launcher) {
    Write-Host '[ERROR] Pi CLI not found. Install @earendil-works/pi-coding-agent first.'
    Wait-IfNeeded -ArgCount $argCount
    exit 1
}

try {
    $Host.UI.RawUI.WindowTitle = "Pi Agent (PowerShell $($PSVersionTable.PSVersion))"
} catch {}

$ErrorActionPreference = 'Continue'
& $launcher @passArgs
$exitCode = if ($null -ne $LASTEXITCODE) { $LASTEXITCODE } else { 0 }

if ($exitCode -ne 0) {
    Write-Host "[Pi exited with code $exitCode]"
}

Wait-IfNeeded -ArgCount $argCount
exit $exitCode
