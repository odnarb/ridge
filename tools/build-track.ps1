# Separate, additive build for the watch recorder. Never writes to a mounted device.
[CmdletBinding()]
param([switch] $Simulator, [string] $KeyPath)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$java = Join-Path $root '.local/java17/jdk-17.0.21.1+2-jre/bin/java.exe'
if (!(Test-Path -LiteralPath $java -PathType Leaf)) {
    if ($env:JAVA_HOME) { $java = Join-Path $env:JAVA_HOME 'bin/java.exe' }
    else { $java = (Get-Command java.exe -CommandType Application).Source }
}
$compiler = Join-Path $root '.local/sdk/bin/monkeybrains.jar'
if (!(Test-Path -LiteralPath $compiler -PathType Leaf)) {
    $config = Join-Path $env:APPDATA 'Garmin/ConnectIQ/current-sdk.cfg'
    $compiler = Join-Path (Get-Content -LiteralPath $config -Raw).Trim() 'bin/monkeybrains.jar'
}
if (!$KeyPath) { $KeyPath = Join-Path $root '.local/developer.der' }
$KeyPath = (Resolve-Path -LiteralPath $KeyPath).Path
$output = Join-Path $root 'bin'
$flags = @('-d', 'fr245m')
if ($Simulator) { $output = Join-Path $output 'sim' }
else { $flags += '-r' }
$stage = Join-Path $output '.build/RidgeGPS'
New-Item -ItemType Directory -Path $stage -Force | Out-Null
$pending = Join-Path $stage "$([Guid]::NewGuid().ToString('N')).prg"
$target = Join-Path $output 'RidgeGPS.prg'
$jungle = Join-Path $root 'track/monkey.jungle'
& $java '-Dfile.encoding=UTF-8' -jar $compiler -f $jungle -o $pending -y $KeyPath -w @flags
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $pending -PathType Leaf) -or (Get-Item -LiteralPath $pending).Length -eq 0) {
    throw "Ridge GPS build failed. No new $target was published."
}
Move-Item -LiteralPath $pending -Destination $target -Force
if (Test-Path -LiteralPath "$pending.debug.xml" -PathType Leaf) {
    Move-Item -LiteralPath "$pending.debug.xml" -Destination "$target.debug.xml" -Force
}
Write-Host "Built $target"
