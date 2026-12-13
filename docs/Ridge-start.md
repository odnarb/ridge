# Ridge • First walk

The test kit contains `Ridge.apk` for Android and `RidgeGPS.prg` for the Garmin Forerunner 245 Music. The existing Ridge Hub, face and data field can stay installed. This build has no paywall, ads or Ridge account.

## Get started

1. Install **Ridge.apk** on the Android phone. This is a locally signed debug build. If Android asks, allow installs from the file manager you used, then turn that permission off again. Keep the current installation when updating. Uninstalling removes local logs.
2. Connect the watch by USB. Copy only **RidgeGPS.prg** into **GARMIN/APPS**. Safely eject the watch. Open its activity list and look for **Ridge GPS**.
3. For watch communication, pair the watch with Garmin Connect on Android. Open Ridge and tap the watch icon at the top of Today. Tap **Check connection**. Strength training, personal logs and phone GPS work on their own.

## Take a short test walk

1. On Android, tap **Train → Walk → Prepare on watch**. Accept the prompt on your watch. If no prompt appears, open **Ridge GPS** manually and refresh the connection. The watch app also works independently. UP and DOWN choose the activity and START begins looking for GPS.
2. Go outdoors. Wait for **GPS ready**, then press **START** on the watch or choose **Start walk** in Ridge. Check that the timer is moving on the watch. The phone waits for the recorder to confirm.
3. Use **BACK** to mark a lap and **START** to pause. From pause, press **BACK**, then **START** to save. Alternatively, pause and choose **Finish & save** on the phone. Keep the watch app open until the summary syncs.
4. Check **Progress → Activity history** for a single walk and verify the GPS track in Garmin. A Garmin activity sends summary data to Ridge. The detailed FIT file stays on the watch. If you ran without a phone, open both apps again and check the connection. The watch queues up to 20 summaries. If sending fails, the original FIT file remains in Garmin history.

For phone recording, use **Start on phone**, allow precise location, and wait for an accurate outdoor fix. Keep the recording on one device per session. Phone GPS can draw your route on the recap.

## Make it yours

- **Train → profile icon → Set up your profile** sets your units, usual hours, weekly target and daily goals. The initial goal is maintenance, with three scheduled training days per week. Adjust the days under **Training schedule**.
- **Goal phase** offers fat loss, maintenance and muscle gain. Choose 4, 8 or 12 weeks before a review. Changes are yours to approve. Age, height and body weight are optional profile and trend data. This build does not prescribe calories, fluid intake or medical targets from them.
- **Today → Sleep** shifts your schedule based on wake time. **Readiness** can suggest a lighter day. Review and accept the change to apply it. **Day plan** lets you switch today's activity. The watch receives a run or walk when you request it.
- **Train → View workout** starts a lift. Open Log, Guide or History during the session. Warm up, choose your own starting load and adjust the planned sets. Only logged sets count. The progression preview uses previous sessions, effort, goal and check-in. Exercise guides currently use written cues.
- **Privacy** lets you enable read-only Health Connect imports on Android 14 or newer and choose whether to keep future phone route maps. Health Connect needs an available data source. You can also log steps or sleep manually. Cycle notes stay local.
- **Reminders** are optional Android notifications. Times are approximate. Open Ridge after waking to update the day's schedule. Meal logging tracks check-ins.

## Test limits

Android emulator checks use simulated locations and test data. Verify GPS acquisition, battery use, Garmin Connect pairing and the saved route on your own hardware before relying on this test build for a long outing.
