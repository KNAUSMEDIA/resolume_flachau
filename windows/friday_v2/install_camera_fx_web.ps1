$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot 'web'
$target = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Resolume Arena\Webserver'
New-Item -ItemType Directory -Force -Path $target | Out-Null
$html = Join-Path $target 'resolume-control.html'
if (Test-Path -LiteralPath $html) {
    $backup = Join-Path $target ("resolume-control.before-camera-fx.{0}.html" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Copy-Item -LiteralPath $html -Destination $backup
}
$speedPage = Join-Path $target 'index.html'
if (Test-Path -LiteralPath $speedPage) {
    $backup = Join-Path $target ("index.before-loona.{0}.html" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Copy-Item -LiteralPath $speedPage -Destination $backup
}
foreach ($name in @('resolume-control.html', 'camera-fx.js', 'camera-fx.css', 'index.html', 'loona-content.js', 'loona-content.css')) {
    Copy-Item -LiteralPath (Join-Path $source $name) -Destination (Join-Path $target $name) -Force
}
Write-Host "Weboberflächen installiert: $html und $speedPage"
