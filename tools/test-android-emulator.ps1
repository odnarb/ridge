param(
    [Parameter(Mandatory)][ValidatePattern('^emulator-\d{4}$')][string]$Emulator,
    [ValidatePattern('^127\.0\.0\.1:\d{4}$')][string]$LocalAdb,
    [switch]$Offline
)
# Requires an existing disposable AVD named RidgeTest. Never target a user's handset.
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$serial=$Emulator
if ($LocalAdb) {
    if ([int]$LocalAdb.Split(':')[1] -ne 1+[int]$Emulator.Split('-')[1]) { throw 'Unexpected local ADB port.' }
    $serial=$LocalAdb
}
$name=adb -s $Emulator emu avd name
if (($name -join '') -notmatch '^RidgeTest\s*OK') { throw 'Start a disposable AVD named RidgeTest.' }
if ((adb -s $serial shell getprop ro.hardware) -ne 'ranchu') { throw 'Expected a virtual Android device.' }
$old=$env:JAVA_HOME
if (!$old -or !(Test-Path -LiteralPath "$old/bin/javac.exe")) {
   $env:JAVA_HOME=(Get-ChildItem "$root/.local/android/jdk" -Directory | Select-Object -First 1).FullName
}
Push-Location "$root/android"
try {
    $options=@('--console=plain','--max-workers=4','-Djavax.net.ssl.trustStoreType=Windows-ROOT','-Djavax.net.ssl.trustStore=NONE')
    if ($Offline) { $options+='--offline' }
    & .\gradlew.bat :app:assembleDebug :app:assembleDebugAndroidTest @options
    if ($LASTEXITCODE) {throw 'Test build failed.'}
    adb -s $serial install -r app/build/outputs/apk/debug/app-debug.apk
    if ($LASTEXITCODE) {throw 'App installation failed.'}
    adb -s $serial install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
    if ($LASTEXITCODE) {throw 'Test installation failed.'}
    adb -s $serial shell pm grant app.ridge.fitness android.permission.ACCESS_COARSE_LOCATION
    adb -s $serial shell pm grant app.ridge.fitness android.permission.ACCESS_FINE_LOCATION
    $job=Start-Job -ScriptBlock {
        param($serial)
        adb -s $serial shell am instrument -w app.ridge.fitness.test/app.ridge.fitness.RidgeSmoke
    } -ArgumentList $serial
    try {
        for ($i=0;$i -lt 80 -and $job.State -eq 'Running';$i++) {
            $latitude=(37.1+($i*0.000054)).ToString('F6',[Globalization.CultureInfo]::InvariantCulture)
            adb -s $Emulator emu geo fix -122.1 $latitude 10 10 10 | Out-Null
            Start-Sleep -Milliseconds 1050
        }
        $result=Receive-Job $job
        Write-Output $result
        if (($result -join '') -notmatch 'ridge=PASS') {throw 'Ridge Android test failed.'}
    } finally {
        if ($job.State -eq 'Running') { Stop-Job $job }
        Remove-Job $job
    }
} finally {
    Pop-Location
    $env:JAVA_HOME=$old
}
