param([switch]$Offline, [switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$jdk = $env:JAVA_HOME
if (-not $jdk -or -not (Test-Path -LiteralPath (Join-Path $jdk 'bin/javac.exe'))) {
    $jdk = (Get-ChildItem -Directory -Path "$root/.local/android/jdk" -ErrorAction SilentlyContinue |
        Where-Object { Test-Path -LiteralPath "$($_.FullName)/bin/javac.exe" } | Select-Object -First 1).FullName
}
if (-not $jdk) { throw 'Set JAVA_HOME to a JDK 17 installation.' }
$oldJdk = $env:JAVA_HOME
$oldSdk = $env:ANDROID_HOME
$env:JAVA_HOME = $jdk
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
Push-Location "$root/android"
try {
    $options = @('--console=plain', '--max-workers=4', '-Djavax.net.ssl.trustStoreType=Windows-ROOT', '-Djavax.net.ssl.trustStore=NONE')
    if ($Offline) { $options += '--offline' }
    & .\gradlew.bat :app:assembleDebug @options
    if ($LASTEXITCODE -ne 0) { throw 'Gradle failed building the debug APK.' }
    $apk = Join-Path $root 'android/app/build/outputs/apk/debug/app-debug.apk'
    $verifier = Get-ChildItem "$env:ANDROID_HOME/build-tools/*/apksigner.bat" | Sort-Object FullName -Descending | Select-Object -First 1
    if (-not $verifier) { throw 'Install Android SDK Build Tools to verify APK signing.' }
    & $verifier.FullName verify --verbose $apk
    if ($LASTEXITCODE -ne 0) { throw 'Signature verification failed.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [System.IO.Compression.ZipFile]::OpenRead($apk)
    try {
        if (-not $archive.GetEntry('assets/index.html')) { throw 'Missing Ridge UI assets.' }
        if (-not $archive.GetEntry('classes.dex')) { throw 'Missing Android executable.' }
    } finally { $archive.Dispose() }
    if (-not $CheckOnly) {
        New-Item -ItemType Directory -Path "$root/bin" -Force | Out-Null
        Copy-Item -LiteralPath $apk -Destination "$root/bin/Ridge.apk"
        Get-FileHash -Algorithm SHA256 "$root/bin/Ridge.apk"
    }
} finally {
    Pop-Location
    $env:JAVA_HOME = $oldJdk
    $env:ANDROID_HOME = $oldSdk
}
