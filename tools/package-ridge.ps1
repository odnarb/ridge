# Pack only the device binaries and end-user instructions. No keys, SDK files or simulator builds.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression.FileSystem
$files=@('bin/Ridge.apk','bin/RidgeGPS.prg','docs/Ridge-start.md') | ForEach-Object { Get-Item -LiteralPath (Join-Path $root $_) }
$assets=Join-Path $root 'android/app/src/main/assets'
function Get-RidgeEntryHash($entry) {
    $stream=$entry.Open()
    try { return (Get-FileHash -Algorithm SHA256 -InputStream $stream).Hash }
    finally { $stream.Dispose() }
}
$apk=[System.IO.Compression.ZipFile]::OpenRead($files[0].FullName)
try {
    foreach ($asset in Get-ChildItem -LiteralPath $assets -File) {
        $entry=$apk.GetEntry('assets/'+$asset.Name)
        if (!$entry -or (Get-RidgeEntryHash $entry) -ne (Get-FileHash -LiteralPath $asset.FullName).Hash) {
            throw "APK has different content for $($asset.Name). Rebuild Android."
        }
    }
} finally { $apk.Dispose() }
$zipPath=Join-Path $root 'bin/Ridge-Test-Kit.zip'
Compress-Archive -LiteralPath $files.FullName -DestinationPath $zipPath -Force
$archive=[System.IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    if($archive.Entries.Count -ne $files.Count){throw 'Unexpected files in test kit'}
    foreach($item in $files){
        $entry=$archive.GetEntry($item.Name)
        if(!$entry -or (Get-RidgeEntryHash $entry) -ne (Get-FileHash -LiteralPath $item.FullName).Hash){throw "Archive verification failed for $item"}
        Write-Output ("Verified "+$entry.Name)
    }
} finally { $archive.Dispose() }
Get-FileHash -LiteralPath $zipPath
