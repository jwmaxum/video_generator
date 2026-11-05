[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$launcher = Join-Path $PSScriptRoot 'VideoStudio.ps1'
$desktopPath = [Environment]::GetFolderPath('DesktopDirectory')
$powershellExecutable = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
$assetDirectory = Join-Path $PSScriptRoot 'assets'

if (-not (Test-Path -LiteralPath $desktopPath -PathType Container)) { throw 'The Desktop directory is unavailable.' }
if (-not (Test-Path -LiteralPath $launcher -PathType Leaf)) { throw 'The launcher script is missing.' }
[void](New-Item -ItemType Directory -Path $assetDirectory -Force)
Add-Type -AssemblyName System.Drawing

function New-AppIcon([string]$Path, [bool]$StopIcon) {
    $bitmap = New-Object Drawing.Bitmap(64, 64)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    $brush = New-Object Drawing.SolidBrush([Drawing.Color]::FromArgb(79, 70, 229))
    $icon = $null
    $stream = $null
    try {
        $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $graphics.Clear([Drawing.Color]::Transparent)
        $graphics.FillEllipse($brush, 2, 2, 60, 60)
        if ($StopIcon) {
            $graphics.FillRectangle([Drawing.Brushes]::White, 21, 21, 22, 22)
        } else {
            $points = [Drawing.PointF[]]@((New-Object Drawing.PointF(25, 17)), (New-Object Drawing.PointF(25, 47)), (New-Object Drawing.PointF(48, 32)))
            $graphics.FillPolygon([Drawing.Brushes]::White, $points)
        }
        $handle = $bitmap.GetHicon()
        $icon = [Drawing.Icon]::FromHandle($handle)
        $stream = [IO.File]::Create($Path)
        $icon.Save($stream)
    } finally {
        if ($null -ne $stream) { $stream.Dispose() }
        if ($null -ne $icon) { $icon.Dispose() }
        $brush.Dispose()
        $graphics.Dispose()
        $bitmap.Dispose()
    }
}

$shell = New-Object -ComObject WScript.Shell
foreach ($item in @(
    @{ Name = 'AI Video Studio'; Action = 'Start'; Icon = 'video-studio.ico'; Description = 'Start AI Video Studio locally and open the browser.' },
    @{ Name = 'AI Video Studio - Stop'; Action = 'Stop'; Icon = 'video-studio-stop.ico'; Description = 'Stop the local server started by AI Video Studio.' }
)) {
    $shortcutPath = Join-Path $desktopPath ($item.Name + '.lnk')
    if (Test-Path -LiteralPath $shortcutPath -PathType Leaf) {
        $existing = $shell.CreateShortcut($shortcutPath)
        if ($existing.TargetPath -ne $powershellExecutable -or $existing.Arguments.IndexOf($launcher, [StringComparison]::OrdinalIgnoreCase) -lt 0) {
            throw ('An unrelated shortcut already exists: {0}' -f $shortcutPath)
        }
    }
    $iconPath = Join-Path $assetDirectory $item.Icon
    New-AppIcon $iconPath ($item.Action -eq 'Stop')
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $powershellExecutable
    $shortcut.Arguments = '-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}" -Action {1}' -f $launcher, $item.Action
    $shortcut.WorkingDirectory = $projectRoot
    $shortcut.Description = $item.Description
    $shortcut.IconLocation = $iconPath + ',0'
    $shortcut.WindowStyle = 7
    $shortcut.Save()
    Write-Output $shortcutPath
}
