$ErrorActionPreference = 'Stop'

$controllerRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodePath = 'C:\Program Files\Companion\resources\node-runtimes\node26\node.exe'
$bridgePath = Join-Path $controllerRoot 'bridge.mjs'
$logPath = Join-Path $controllerRoot 'controller.log'
$mutex = [System.Threading.Mutex]::new($false, 'Local\KMFlachauController')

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

try {
    while ($true) {
        if ((Test-LocalPort 8000) -and (Test-LocalPort 8080) -and -not (Test-LocalPort 17302)) {
            if (Test-Path -LiteralPath $nodePath) {
                try {
                    & $nodePath $bridgePath 2>&1 | Out-File -FilePath $logPath -Append -Encoding utf8
                } catch {
                    "$(Get-Date -Format o) Controller beendet: $($_.Exception.Message)" | Out-File -FilePath $logPath -Append -Encoding utf8
                }
            } else {
                "$(Get-Date -Format o) Node.js fehlt: $nodePath" | Out-File -FilePath $logPath -Append -Encoding utf8
            }
        }
        Start-Sleep -Seconds 5
    }
} finally {
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
