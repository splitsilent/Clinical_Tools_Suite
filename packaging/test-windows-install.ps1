$ErrorActionPreference = 'Stop'
$installer = Get-ChildItem (Join-Path $PSScriptRoot '..\dist\installers\*-setup-x64.exe') |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $installer) { throw 'Build the Windows installer before running the install smoke test.' }
$destination = Join-Path $env:RUNNER_TEMP ('cts-install-' + [guid]::NewGuid())
$arguments = @('/SP-', '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', ('/DIR="' + $destination + '"'))

function Invoke-AndWait($file, $params) {
    $process = Start-Process -FilePath $file -ArgumentList $params -PassThru -Wait
    if ($process.ExitCode -ne 0) { throw "Process exited with code $($process.ExitCode)." }
}

try {
    Invoke-AndWait $installer.FullName $arguments
    $env:CTS_ELECTRON_BIN = Join-Path $destination 'ClinicalToolsSuite.exe'
    if (-not (Test-Path -LiteralPath $env:CTS_ELECTRON_BIN)) { throw 'Installed executable missing.' }
    node --test tests/desktop.test.cjs
    if ($LASTEXITCODE -ne 0) { throw 'The installed application smoke tests failed.' }

    # Verify installing the same version over an existing installation.
    Invoke-AndWait $installer.FullName $arguments
    if (-not (Test-Path -LiteralPath $env:CTS_ELECTRON_BIN)) { throw 'Reinstalled executable missing.' }
} finally {
    $uninstaller = Join-Path $destination 'unins000.exe'
    if (Test-Path -LiteralPath $uninstaller) {
        Invoke-AndWait $uninstaller @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART')
        if (Test-Path -LiteralPath (Join-Path $destination 'ClinicalToolsSuite.exe')) { throw 'The executable remained after uninstall.' }
    }
    Remove-Item Env:CTS_ELECTRON_BIN -ErrorAction SilentlyContinue
}
