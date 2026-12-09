param(
    [Parameter(Mandatory)][ValidateSet('Install', 'Reinstall', 'Uninstall')][string]$Phase
)

$ErrorActionPreference = 'Stop'
$destination = Join-Path $env:RUNNER_TEMP "cts-install-$env:GITHUB_RUN_ID"
$executable = Join-Path $destination 'ClinicalToolsSuite.exe'
$log = Join-Path $env:RUNNER_TEMP "cts-$Phase.log"
$arguments = @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', ('/LOG="' + $log + '"'))

if ($Phase -eq 'Uninstall') {
    $program = Join-Path $destination 'unins000.exe'
    if (-not (Test-Path -LiteralPath $program)) {
        if (Test-Path -LiteralPath $executable) { throw 'The installed app has no uninstaller.' }
        Write-Host 'There is no installed app to remove.'
        exit 0
    }
} else {
    $installer = Get-ChildItem (Join-Path $PSScriptRoot '..\dist\installers\*-setup-x64.exe') |
        Select-Object -First 1
    if (-not $installer) { throw 'Build the installer before running the install smoke test.' }
    $program = $installer.FullName
    # The installed-app tests close their own windows. A quiet reinstall can skip Restart Manager.
    $arguments += @('/SP-', '/NOCLOSEAPPLICATIONS', '/NORESTARTAPPLICATIONS', ('/DIR="' + $destination + '"'))
}

try {
    Write-Host "Starting $Phase using $program."
    $process = Start-Process -FilePath $program -ArgumentList $arguments -PassThru
    if (-not $process.WaitForExit(90000)) {
        if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log -Tail 40 }
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        throw "The $Phase process exceeded 90 seconds."
    }
    if ($process.ExitCode -ne 0) { throw "The $Phase process exited with code $($process.ExitCode)." }

    if ($Phase -eq 'Uninstall') {
        # Inno's uninstaller can finish cleanup from a copy in the temporary directory.
        $deadline = [DateTime]::UtcNow.AddSeconds(30)
        while ((Test-Path -LiteralPath $executable) -and [DateTime]::UtcNow -lt $deadline) {
            Start-Sleep -Milliseconds 250
        }
        if (Test-Path -LiteralPath $executable) { throw 'The executable remained after uninstall.' }
    } elseif (-not (Test-Path -LiteralPath $executable)) {
        throw 'The installed executable is missing.'
    }
    Write-Host "$Phase completed."
} catch {
    if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log -Tail 60 }
    throw
}
