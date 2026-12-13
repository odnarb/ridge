# Ridge for Android

This debug build runs on Android 8.0 or newer with an up-to-date Android System WebView. The signed APK bundles the entire interface, fonts and illustrations. Personal data stays in private app storage. There is no Ridge account or direct network permission. Uninstalling Ridge or clearing app data removes local history. Keep the same signing key to install an update over the existing build.

## Record an outdoor activity

- **Phone only** — Train → Run or Walk → Start on phone. Allow precise location while using the app, then wait outdoors for GPS. Time and distance begin after a fresh fix with reported accuracy of 20 metres or better. Use Lap or Pause, then Resume or Finish & save. A location foreground service keeps recording when the screen is off. Android may hide its notification until notifications are allowed.
- **Forerunner** — Install Ridge GPS on a Forerunner 245 Music, pair the watch in Garmin Connect, and open the watch screen in Ridge. Choose Prepare on watch, accept Garmin’s prompt or open Ridge GPS manually, wait for GPS, then start on the phone or the watch. The phone displays recording only when the watch reports it. The watch can record independently. Reopen both apps and request status to sync a missed summary. The full FIT file and Garmin GPS route stay on the watch.
- **Privacy** — Use the optional Health Connect integration on Android 14+ for read-only steps and sleep. Garmin Connect separately controls its own syncing. The native phone recorder keeps temporary private route checkpoints during a session and queues its final result until the interface acknowledges storage. The route retention switch controls long-term route storage in Ridge. An interrupted phone session reopens paused from its last checkpoint. Recent movement may be lost.

GPS tracks are estimates. Phone recording filters inaccurate fixes, suppresses some stationary drift, skips jumps over long gaps, and simplifies long routes. On reconnection or a delayed reply, use the recorder’s own display to verify state before initiating another session. The phone does not import arbitrary Garmin activity history.

## Build

Use JDK 17, Android SDK platform 36 and build tools 35 or newer. The included Gradle 8.13 wrapper resolves the Android Gradle plugin, Garmin Connect IQ Companion App SDK 2.4.0 and Kotlin standard library. The Windows build also detects the project-local JDK under `.local/android/jdk`.

From the repository root:

```powershell
.\tools\build-android.ps1
.\tools\build-android.ps1 -Offline
```

The script creates `bin/Ridge.apk`, verifies the debug signature and checks for the bundled interface. This is a development build, suitable for personal sideloading. Use a release signing and distribution process before publishing. For builds outside Windows, set `ANDROID_HOME` and `JAVA_HOME` and run `./gradlew :app:assembleDebug` from this directory.

## Automated Android check

Use a disposable API 36 AVD named `RidgeTest` with location enabled. The test installs only on that emulator, feeds simulated GPS locations and creates a synthetic local activity. Substitute your emulator’s ADB serial.

```powershell
.\tools\test-android-emulator.ps1 -Emulator emulator-5554
```

The instrumented test covers GPS filtering, timer continuity, a sample Garmin message, the bundled WebView, the location service, recording controls, saved route and result acknowledgement. It does not test Garmin Connect pairing, a physical watch, real GPS accuracy or a live Health Connect data source.

An additional Android 16 emulator test used a separate synthetic Health Connect source and granted read permissions on that emulator. It checked 738 steps, a sleep session with ten minutes awake excluded, refresh on resume, the privacy rationale and notification scheduling and delivery from the receiver. Health Connect's aggregate count takes priority. If that count is missing, Ridge can use a single complete page of non-overlapping step records from one source. This avoids adding duplicate samples across multiple trackers. The emulator checks used pre-granted test permissions and invoked the reminder receiver directly. Permission dialogs on a physical phone and the timing of background deliveries still need field testing.

[Garmin Android SDK](https://developer.garmin.com/connect-iq/core-topics/mobile-sdk-for-android/) · [Android foreground location services](https://developer.android.com/develop/background-work/services/fgs/service-types#location)
