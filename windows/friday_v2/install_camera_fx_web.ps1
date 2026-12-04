$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot 'web'
$target = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Resolume Arena\Webserver'
New-Item -ItemType Directory -Force -Path $target | Out-Null
$html = Join-Path $target 'resolume-control.html'
if (Test-Path -LiteralPath $html) {
    $backup = Join-Path $target ("resolume-control.before-camera-fx.{0}.html" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Copy-Item -LiteralPath $html -Destination $backup
}
foreach ($name in @('resolume-control.html', 'camera-fx.js', 'camera-fx.css')) {
    Copy-Item -LiteralPath (Join-Path $source $name) -Destination (Join-Path $target $name) -Force
}
Write-Host "Kamera-FX-Weboberfläche installiert: $html"
