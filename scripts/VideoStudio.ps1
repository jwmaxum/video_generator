[CmdletBinding()]
param(
    [ValidateSet('Start', 'Stop')]
    [string]$Action = 'Start',
    [switch]$NoBrowser,
    [switch]$Quiet
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$runtimeDirectory = Join-Path $projectRoot '.local-app'
$statePath = Join-Path $runtimeDirectory 'server.json'
$nextCli = Join-Path $projectRoot 'node_modules\next\dist\bin\next'
$appUrl = 'http://localhost:3000'
$appPort = 3000
$mutex = New-Object Threading.Mutex($false, 'Local\AI.VideoPipelineStudio.Launcher')
$ownsMutex = $false

function Show-Notice([string]$Message, [bool]$IsError = $false) {
    if ($Quiet -or $NoBrowser) { return }
    Add-Type -AssemblyName PresentationFramework
    $image = if ($IsError) { 'Error' } else { 'Information' }
    [void][Windows.MessageBox]::Show($Message, 'AI Video Studio', 'OK', $image)
}

function Test-AppReady {
    $response = $null
    $reader = $null
    try {
        $request = [Net.HttpWebRequest]::Create($appUrl)
        $request.Proxy = $null
        $request.Timeout = 2000
        $request.ReadWriteTimeout = 2000
        $response = $request.GetResponse()
        $reader = New-Object IO.StreamReader($response.GetResponseStream())
        $html = $reader.ReadToEnd()
        return ([int]$response.StatusCode -eq 200 -and $html.Contains('<title>AI Video Pipeline Studio'))
    } catch {
        return $false
    } finally {
        if ($null -ne $reader) { $reader.Dispose() }
        if ($null -ne $response) { $response.Dispose() }
    }
}

function Test-PortInUse {
    foreach ($address in @('127.0.0.1', '::1')) {
        $client = $null
        try {
            $family = if ($address -eq '::1') { [Net.Sockets.AddressFamily]::InterNetworkV6 } else { [Net.Sockets.AddressFamily]::InterNetwork }
            $client = New-Object Net.Sockets.TcpClient($family)
            $connection = $client.BeginConnect($address, $appPort, $null, $null)
            try {
                if ($connection.AsyncWaitHandle.WaitOne(500)) {
                    $client.EndConnect($connection)
                    return $true
                }
            } finally {
                $connection.AsyncWaitHandle.Close()
            }
        } catch {
            # Probe both loopback address families before deciding the port is free.
        } finally {
            if ($null -ne $client) { $client.Dispose() }
        }
    }
    return $false
}

function Read-ServerState {
    if (-not (Test-Path -LiteralPath $statePath -PathType Leaf)) { return $null }
    try {
        return (Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json)
    } catch {
        return $null
    }
}

function Get-OwnedServer($State) {
    if ($null -eq $State) { return $null }
    try {
        if ($State.ProjectRoot -ne $projectRoot -or $State.NextCli -ne $nextCli) { return $null }
        $serverProcess = Get-Process -Id ([int]$State.ProcessId) -ErrorAction Stop
        if ($serverProcess.StartTime.ToUniversalTime().Ticks.ToString() -ne $State.StartTimeUtcTicks) { return $null }
        $details = Get-CimInstance Win32_Process -Filter ('ProcessId = {0}' -f $serverProcess.Id)
        if ($null -eq $details -or [string]::IsNullOrEmpty($details.CommandLine)) { return $null }
        if ($details.ExecutablePath -ne $State.NodeExecutable) { return $null }
        if ($details.CommandLine.IndexOf($nextCli, [StringComparison]::OrdinalIgnoreCase) -lt 0) { return $null }
        return $serverProcess
    } catch {
        return $null
    }
}

function Stop-OwnedServer {
    $serverProcess = Get-OwnedServer (Read-ServerState)
    if ($null -eq $serverProcess) { return $false }
    $taskkill = Join-Path $env:WINDIR 'System32\taskkill.exe'
    $stopProcess = Start-Process -FilePath $taskkill -ArgumentList ('/PID {0} /T /F' -f $serverProcess.Id) `
        -WindowStyle Hidden -Wait -PassThru
    if ($stopProcess.ExitCode -ne 0) { throw 'Could not stop the launcher-owned server process tree.' }
    if (-not $serverProcess.WaitForExit(10000)) { throw 'The launcher-owned server has not exited yet.' }
    $stopDeadline = [DateTime]::UtcNow.AddSeconds(10)
    while ((Test-PortInUse) -and [DateTime]::UtcNow -lt $stopDeadline) {
        Start-Sleep -Milliseconds 200
    }
    if (Test-PortInUse) { throw 'Port 3000 is still in use. Other processes have been left unchanged.' }
    if (Test-Path -LiteralPath $statePath -PathType Leaf) {
        Remove-Item -LiteralPath $statePath
    }
    return $true
}

function Wait-AppReady([Diagnostics.Process]$ServerProcess) {
    $deadline = [DateTime]::UtcNow.AddSeconds(90)
    do {
        if (Test-AppReady) { return $true }
        $ServerProcess.Refresh()
        if ($ServerProcess.HasExited) { return $false }
        Start-Sleep -Milliseconds 400
    } while ([DateTime]::UtcNow -lt $deadline)
    return $false
}

try {
    try {
        $ownsMutex = $mutex.WaitOne(1000)
    } catch [Threading.AbandonedMutexException] {
        $ownsMutex = $true
    }
    if (-not $ownsMutex) {
        Show-Notice 'The app is starting or stopping. Please wait, then try again.'
        Write-Output 'Another launcher operation is in progress.'
        return
    }

    if ($Action -eq 'Stop') {
        if (Stop-OwnedServer) {
            Show-Notice 'AI Video Studio has stopped. Saved project and audio files were not deleted.'
            Write-Output 'AI Video Studio stopped.'
        } else {
            Show-Notice 'No server started by this launcher was found. Other running applications were left unchanged.'
            Write-Output 'No launcher-owned server is running.'
        }
        return
    }

    if (Test-AppReady) {
        if (-not $NoBrowser) { Start-Process -FilePath $appUrl }
        Write-Output ('AI Video Studio is already running: {0}' -f $appUrl)
        return
    }
    $existingServer = Get-OwnedServer (Read-ServerState)
    if ($null -ne $existingServer) {
        if (Wait-AppReady $existingServer) {
            if (-not $NoBrowser) { Start-Process -FilePath $appUrl }
            Write-Output ('AI Video Studio is already running: {0}' -f $appUrl)
            return
        }
        throw ('The existing server is not responding. See the logs in: {0}' -f $runtimeDirectory)
    }
    if (Test-PortInUse) {
        throw 'Port 3000 is used by another application or an unresponsive server. Close that application and try again. The launcher will not stop it or change the app address.'
    }
    if (-not (Test-Path -LiteralPath $nextCli -PathType Leaf)) {
        throw ('Dependencies are missing. Run npm ci in: {0}' -f $projectRoot)
    }
    $nodeExecutable = (Get-Command node.exe -ErrorAction Stop).Source
    [void](New-Item -ItemType Directory -Path $runtimeDirectory -Force)

    # Development serving discovers audio files created after server startup.
    $serverArguments = '"{0}" dev --hostname 127.0.0.1 --port {1}' -f $nextCli, $appPort
    $serverProcess = Start-Process -FilePath $nodeExecutable -ArgumentList $serverArguments `
        -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $runtimeDirectory 'server.stdout.log') `
        -RedirectStandardError (Join-Path $runtimeDirectory 'server.stderr.log')

    $state = [ordered]@{
        ProcessId = $serverProcess.Id
        StartTimeUtcTicks = $serverProcess.StartTime.ToUniversalTime().Ticks.ToString()
        ProjectRoot = $projectRoot
        NextCli = $nextCli
        NodeExecutable = $nodeExecutable
        Url = $appUrl
    }
    $state | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8

    if (Wait-AppReady $serverProcess) {
        if (-not $NoBrowser) { Start-Process -FilePath $appUrl }
        Write-Output ('AI Video Studio started: {0}' -f $appUrl)
        return
    }

    [void](Stop-OwnedServer)
    throw ('The server did not become ready. See the server logs in: {0}' -f $runtimeDirectory)
} catch {
    Show-Notice $_.Exception.Message $true
    Write-Error $_
    exit 1
} finally {
    if ($ownsMutex) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
