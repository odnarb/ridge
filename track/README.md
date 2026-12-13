# Ridge GPS for Forerunner 245 Music

Ridge GPS is a separate Connect IQ watch app. It records an outdoor run or walk using the watch's GPS. Ridge Hub, Ridge Run, the watch face and Garmin’s built-in activities stay installed.

## Start on your watch

Open **Ridge GPS** from the watch's activity list. Move outdoors before starting GPS.

| Screen | Button | Action |
| --- | --- | --- |
| Run or walk | UP or DOWN | Choose a sport |
| Run or walk | START | Look for satellites |
| Finding GPS | BACK | Cancel without starting a recording |
| GPS ready | START | Start the activity |
| Recording | UP or DOWN | Switch between elapsed time and current pace |
| Recording | BACK | Mark a lap |
| Recording | START | Pause |
| Paused | START | Resume with a current GPS fix |
| Paused | BACK, then START | Save |
| Paused | DOWN, then START | Discard |
| Save or discard confirmation | BACK | Return to pause |
| Saved or cancelled | START | Choose another activity |
| Saved, cancelled or sport selection | BACK | Exit |

Missing readings display dashes. Distance and pace units follow the watch settings independently. A weak GPS signal during recording shows a warning while the timer continues. The watch vibrates when GPS is ready and when a requested duration is reached. Reaching that goal leaves recording active so you can finish at a convenient point.

## Pair with Android

Garmin Connect must be installed, paired and connected on Android for the [Connect IQ companion SDK](https://developer.garmin.com/connect-iq/core-topics/mobile-sdk-for-android/). Keep both Ridge apps open while testing the connection. If the launch prompt doesn't appear, open **Ridge GPS** manually. The watch runs standalone once the recording starts.

The phone can prepare a run or walk with an optional target duration. GPS acquisition begins on the watch while Ridge GPS is open. Wait for **GPS ready**, then press START or send an explicit start from the phone. A prepare request, a GPS fix alone and an old start request cannot start a session on their own. The watch confirms its recording status after the [Garmin FIT session](https://developer.garmin.com/connect-iq/api-docs/Toybox/ActivityRecording/Session.html) starts. A phone connected to the running watch app can request a lap, pause, resume or save from pause. Only the watch can discard a recorded activity. If the phone disconnects, complete the activity on the watch.

The full FIT activity, including the route, goes into Garmin's local activity history. The Android app receives a **summary** with elapsed timer seconds, whole meters, last valid session heart-rate field if available, manually marked lap count, sport, duration goal and finish timestamp. It does not receive route points over this channel. A missing heart-rate reading is encoded as zero. Non-saved states can include the watch's current daily steps. Sensitive notes such as symptoms do not enter the watch protocol.

Keep the watch app open until **Phone synced** appears. If you close it earlier, reopen Ridge GPS while Android is connected. Unacknowledged summaries persist on the watch and are retried while the app runs. The queue keeps the newest 20 summaries. **Keep app open** means storage failed and the summary may exist only in memory. The FIT file is saved before any summary is queued. Normal app shutdown makes a best-effort save of active or paused recordings. Abrupt power loss, an OS crash or a failed FIT operation can still interrupt the recording.

## Wire format

The manifest ID is `879e9135-32fa-45e4-927d-daf561345403`. Each direction uses a dictionary with string keys. Both sides should use synchronized clocks. Timestamps use Unix seconds. Commands and status updates travel through Garmin's mailbox, which can deliver them late.

| Key | Meaning |
| --- | --- |
| `v` | Protocol version 1 |
| `id` | Unique activity ID up to 64 characters. A standalone activity uses `g` followed by epoch seconds. |
| `sport` | `run` or `walk` |
| `minutes` | Requested time goal, zero for open-ended |
| `ts` | Send time for commands and live updates, completion time for saved summaries |
| `seq` | Increasing command number per session. Responses echo the last accepted sequence. |
| `cmd` | Phone command. `prepare`, `start`, `pause`, `resume`, `lap`, `finish`, `cancel`, `status` or `ack` |
| `status` | Watch state. `idle`, `seeking`, `ready`, `recording`, `paused`, `saved`, `cancelled` or `error` |
| `seconds`, `meters`, `hr`, `laps` | Watch measurements. Laps count manual markers, starting at zero. |
| `detail`, `steps` | Optional message and daily steps on non-saved events |

A prepare command expires after 120 seconds. Controls expire after 30 seconds, reject timestamps more than 5 seconds in the future, and must match the active ID and increase its sequence. A cancelled or saved ID cannot immediately reopen a session. A status request polls the active state and triggers retries of pending summaries. The phone should deduplicate by ID and send `ack` after local storage succeeds. BLE transmission success alone never deletes a pending result. Periodic live updates target three seconds between transmissions. Never assume a requested state transition succeeded until the watch reports it.

## Build and verify

Run from the project root with Garmin Connect IQ SDK, the `fr245m` profile, Java and the private local signing key already configured as described in [the project README](../README.md).

```powershell
node --test tools/test-track.mjs
.\tools\build-track.ps1 -Simulator
.\tools\build-track.ps1
```

Only the signed release `bin\RidgeGPS.prg` belongs in `GARMIN\APPS`. The separate `bin\sim\RidgeGPS.prg` is a simulator build. Neither command writes to the device.

The Node tests run the source state machine against simulated Garmin API responses, exercise delayed commands, failed operations, disconnected saves, acknowledgements and estimated round-screen text bounds. They cannot verify actual FIT files, position readings, Garmin Connect connectivity, font rasterization or power behavior.

Before relying on the recorder, test a short outdoor walk. Confirm GPS lock, press START, check that the timer advances and an elapsed/pace toggle works, mark a lap, pause and save. Inspect the saved track on Garmin. Repeat with the phone connected and check that the watch and phone agree about recording status. Turn off the connection for part of a test, save on the watch, then reconnect and verify Android receives the summary exactly once.
