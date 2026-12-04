$ErrorActionPreference = 'Stop'

$controllerRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodePath = 'C:\Program Files\Companion\resources\node-runtimes\node26\node.exe'
$bridgePath = Join-Path $controllerRoot 'bridge.mjs'
$logPath = Join-Path $controllerRoot 'friday_controller.log'
$mutex = [System.Threading.Mutex]::new($false, 'Local\KMFlachauFridayController')
if (-not $mutex.WaitOne(0)) { exit 0 }

function Test-LocalPort([int]$port) {
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
        $result = $client.BeginConnect('127.0.0.1', $port, $null, $null)
        if (-not $result.AsyncWaitHandle.WaitOne(1000)) { return $false }
        $client.EndConnect($result)
        return $true
    } catch { return $false }
    finally { $client.Dispose() }
}

function Test-FridayComposition {
    try {
        $composition = Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/v1/composition' -TimeoutSec 3
        return $composition.name.value -eq 'Flachau_2026_FREITAG_V2'
    } catch { return $false }
}

try {
    while ($true) {
        if ((Test-LocalPort 8000) -and (Test-LocalPort 8080) -and -not (Test-LocalPort 17302) -and (Test-FridayComposition)) {
            if (Test-Path -LiteralPath $nodePath) {
                try { & $nodePath $bridgePath 2>&1 | Out-File -FilePath $logPath -Append -Encoding utf8 }
                catch { "$(Get-Date -Format o) Controller beendet: $($_.Exception.Message)" | Out-File -FilePath $logPath -Append -Encoding utf8 }
            }
        }
        Start-Sleep -Seconds 5
    }
} finally {
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
