# Build locally only. Run .\tools\build.ps1 -CheckOnly -Project face,run
# for a generic syntax/resource check without a device profile.
[CmdletBinding(DefaultParameterSetName = 'Release')]
param(
    [ValidateSet('face', 'run', 'menu')]
    [string[]] $Project = @('face', 'run', 'menu'),
    [string] $KeyPath,
    [Parameter(ParameterSetName = 'Generic')] [switch] $CheckOnly,
    [Parameter(ParameterSetName = 'Simulator')] [switch] $Simulator
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$names = @{ face = 'Ridge'; run = 'RidgeRun'; menu = 'RidgeHub' }

$java = Join-Path $root '.local/java17/jdk-17.0.21.1+2-jre/bin/java.exe'
if (!(Test-Path -LiteralPath $java -PathType Leaf) -and $env:JAVA_HOME) {
    $java = Join-Path $env:JAVA_HOME 'bin/java.exe'
}
if (!(Test-Path -LiteralPath $java -PathType Leaf)) {
    $java = (Get-Command java.exe -CommandType Application -ErrorAction SilentlyContinue).Source
    if (!$java) { throw 'Java was not found. Set JAVA_HOME to a supported Java installation.' }
}

$compiler = Join-Path $root '.local/sdk/bin/monkeybrains.jar'
if (!(Test-Path -LiteralPath $compiler -PathType Leaf) -and $env:APPDATA) {
    $config = Join-Path $env:APPDATA 'Garmin/ConnectIQ/current-sdk.cfg'
    if (Test-Path -LiteralPath $config -PathType Leaf) {
        $sdk = (Get-Content -LiteralPath $config -Raw).Trim()
        $compiler = Join-Path $sdk 'bin/monkeybrains.jar'
    }
}
if (!(Test-Path -LiteralPath $compiler -PathType Leaf)) {
    throw 'Select a Connect IQ SDK in Garmin SDK Manager or unpack one under .local/sdk.'
}
if (!$KeyPath) { $KeyPath = Join-Path $root '.local/developer.der' }
if (!(Test-Path -LiteralPath $KeyPath -PathType Leaf)) {
    throw 'Supply a Garmin developer signing key with -KeyPath or place it at .local/developer.der.'
}
$KeyPath = (Resolve-Path -LiteralPath $KeyPath).Path

$output = Join-Path $root 'bin'
$flags = @('-d', 'fr245m', '-r')
if ($CheckOnly) {
    $output = Join-Path $root '.local/check-build'
    $flags = @()
    Write-Host 'Generic compile only. These files are unsuitable for installation.'
} elseif ($Simulator) {
    $output = Join-Path $output 'sim'
    $flags = @('-d', 'fr245m')
}

# Keep generated resources separate per project. Check a new compiler output
# before publishing so a previous build can never mask a failed invocation.
foreach ($item in ($Project | Select-Object -Unique)) {
    $name = $names[$item]
    $jungle = Join-Path $root "$item/monkey.jungle"
    if (!(Test-Path -LiteralPath $jungle -PathType Leaf)) { throw "Missing $jungle" }
    $stage = Join-Path $output ".build/$name"
    New-Item -ItemType Directory -Path $stage -Force | Out-Null
    $pending = Join-Path $stage "$([Guid]::NewGuid().ToString('N')).prg"
    $target = Join-Path $output "$name.prg"
    Write-Host "Building $name ($($PSCmdlet.ParameterSetName))"
    & $java '-Dfile.encoding=UTF-8' -jar $compiler -f $jungle -o $pending -y $KeyPath -w @flags
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $pending -PathType Leaf) -or
        (Get-Item -LiteralPath $pending).Length -eq 0) {
        throw "$name failed to build. No new $target was published."
    }
    Move-Item -LiteralPath $pending -Destination $target -Force
    if (Test-Path -LiteralPath "$pending.debug.xml" -PathType Leaf) {
        Move-Item -LiteralPath "$pending.debug.xml" -Destination "$target.debug.xml" -Force
    }
    Write-Host "Built $target"
}
