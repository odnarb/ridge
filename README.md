# Ridge

Ridge pairs a local-first Android fitness app with Garmin Connect IQ apps for the Forerunner 245 Music. Record a walk or run with a phone or watch, log strength training, and review progress on the phone. An optional watch face, activity menu and running data field are included.

## Try it

Open [the preview](preview/index.html) locally in a browser to try the watch interface with simulated data. To bundle the preview into a standalone Ridge.html file, run `node tools/package.mjs`.

For device testing, see the [Android build guide](android/README.md), [watch recorder and sync guide](track/README.md) and [first walk checklist](docs/Ridge-start.md). This repository contains source code. Build and sign your own binaries before installing.

## Test and build

Use Node.js 24 for the JavaScript tests. The Android build uses JDK 17 and Android SDK 36. Watch builds require Java, the Garmin Connect IQ SDK, the fr245m device profile and your own developer key. Set JAVA_HOME and configure the SDK through Garmin SDK Manager. Keep your key outside version control. The watch scripts accept -KeyPath or read .local/developer.der.

Run these commands in PowerShell from the repository root.

```powershell
node --test "tools/test-*.mjs"
node tools/package.mjs
.\tools\build-android.ps1
.\tools\build-track.ps1
.\tools\package-ridge.ps1
```

The last command combines your Android and watch builds with the first walk guide in bin/Ridge-Test-Kit.zip. To build the optional watch face, menu and running field, run `.\tools\build.ps1`. The JavaScript checks use simulated signals. Verify physical pairing, sensors and recording on a device before relying on them.

## Data and permissions

The phone app keeps training logs in app storage. Outdoor recording uses location. Health Connect and Garmin pairing are optional. Review the Android guide for route retention and sync behavior. Keep activity exports, device backups and signing keys private.
