<img src="shared/resources/ridge.svg" alt="Ridge mountain mark" width="72">

# Ridge

Record a walk or run on Android or a Garmin Forerunner 245 Music. Log strength sessions and review your progress on the phone, without a Ridge account.

[Apache 2.0 for original source code](#license) · Original artwork and branding reserved.

**Start with the [watch preview](#try-the-watch-without-a-watch).** It runs locally with simulated data. The Android and Connect IQ apps are available here as source. Build and sign them before installing on a device.

[Android guide](android/README.md) · [Watch recording and sync](track/README.md) · [First walk checklist](docs/Ridge-start.md) · [Roadmap](ROADMAP.md)

## Try the watch without a watch

```bash
git clone https://github.com/odnarb/ridge.git
cd ridge
```

Open [preview/index.html](preview/index.html) **from the downloaded folder** in a browser. The preview needs neither an SDK nor a paired device.

1. Choose **Watch face** and switch between **Morning walk** and **Goal reached**.
2. Choose **Run screen** and compare **Steady run** with **Before GPS fix**.
3. Switch to **Menu** and navigate with **UP**, **DOWN**, **START** and **BACK**.

To share the preview as a single file, run `node tools/package.mjs` with Node.js 24. Open the resulting `Ridge.html` locally. It contains sample data and sends nothing to a watch.

## Pick a setup

| Setup | What you can do |
| --- | --- |
| Android phone | Record outdoor activities with phone GPS, log strength sessions and review activity history. |
| Watch only | Use Ridge GPS to record a walk or run directly on the Forerunner 245 Music. |
| Phone and watch | Prepare the activity on the phone, record on the watch and sync the saved summary back to Android. |

**What if the phone disconnects?** The watch can save a session offline and retry the summary when the connection returns. Android checks for duplicates before acknowledging storage. The [sync guide](track/README.md) explains the handoff and how to test it with a short walk.

## Test and build

Run the JavaScript checks with Node.js 24 from the repository root.

```sh
node --test "tools/test-*.mjs"
```

The checks use simulated signals. Use the [first walk checklist](docs/Ridge-start.md) to verify GPS, pairing and saved records on physical devices.

| Target | Build requirements |
| --- | --- |
| [Android](android/README.md) | JDK 17 and Android SDK platform 36. The app targets phones running Android 8.0 or newer with an up-to-date WebView. |
| [Ridge GPS](track/README.md) | Java, Garmin Connect IQ SDK, the `fr245m` device profile and your own developer key. |

Set `JAVA_HOME` and configure the watch SDK through Garmin SDK Manager. Watch scripts accept `-KeyPath` or read `.local/developer.der`. Keep signing keys outside version control.

Run the commands for your target in PowerShell from the repository root.

```powershell
.\tools\build-android.ps1
.\tools\build-track.ps1
```

After both builds, run `.\tools\package-ridge.ps1` to bundle the apps and first walk guide into `bin/Ridge-Test-Kit.zip`. The optional watch face, menu and running data field use `.\tools\build.ps1`.

### Inspect an activity file locally

With Python 3, run `python tools/fit_layout.py path/to/activity.fit` to check a single FIT file and print message numbers, counts and field IDs. The tool skips field values and checks the file CRC. It does not import the activity. Keep real files and device exports private.

Run `python -B tools/test_fit_layout.py` to test the inspector with synthetic data.

## Data and feedback

Ridge stores training history in private app storage. Clearing app data or uninstalling removes that history. Outdoor recording uses location. Health Connect and Garmin pairing are optional. Check the [Android guide](android/README.md) for route retention and recovery after an interruption.

[Report an issue](https://github.com/odnarb/ridge/issues/new) with the device model, recording mode and steps to reproduce it. For a sync issue, mention when the connection dropped and what appeared after reconnecting. Leave out GPS tracks, personal health records, backups and signing keys.

## License

Ridge’s original source code, including the Android app, Connect IQ apps, browser preview, tests and build tools, is licensed under the [Apache License, Version 2.0](LICENSE) (`Apache-2.0`).

**Creative assets.** All rights reserved in the project’s original artwork, illustrations, icons, logos and branding. These materials are outside the Apache license, including when embedded in source files. If you redistribute a fork, replace them with your own assets or obtain separate permission unless another right or license already permits your use.

**Third-party materials.** Third-party code, fonts, data and other assets retain their respective licenses and attribution requirements. See the font licenses for [Barlow Condensed](android/app/src/main/assets/OFL-barlowcondensed.txt) and [DM Sans](android/app/src/main/assets/OFL-dmsans.txt).
