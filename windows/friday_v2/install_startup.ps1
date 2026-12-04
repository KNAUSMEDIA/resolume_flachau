$ErrorActionPreference = 'Stop'
$controllerRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$watchdog = Join-Path $controllerRoot 'run_friday.ps1'
$startup = [Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startup 'Flachau Freitag Companion Controller.lnk'
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = (Get-Command powershell.exe).Source
$shortcut.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $watchdog + '"'
$shortcut.WorkingDirectory = $controllerRoot
$shortcut.WindowStyle = 7
$shortcut.Description = 'Startet die Companion-Steuerung nur bei geöffneter Flachau-Freitag-Komposition.'
$shortcut.Save()
Write-Output $shortcutPath
