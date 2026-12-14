# Ridge roadmap

These are proposed changes and verification tasks. See the [current setup guide](README.md#pick-a-setup) for available features.

## Verify the first walk

- [ ] Follow the [first walk checklist](docs/Ridge-start.md) with a physical Android phone and watch. Check pairing, GPS accuracy, button behavior and battery use.
- [ ] Disconnect during recording, then reconnect. Confirm that the phone saves exactly one summary and the watch can start another session.
- [ ] Test permission changes, delayed sync and reminders with the phone locked. Record unclear navigation steps without sharing personal route data.

## Protect training history

- [ ] Add local export, backup and restore. Verify a round trip across a fresh installation and check for duplicate sessions.
- [ ] Let people preview a new goal, keep previous activity history and choose when the change takes effect.
- [ ] Offer an optional recovery period between goals. At the end, let the user start the next plan, extend the break or review the schedule.

## Android home screen widgets

Support multiple resizable widgets with separate settings. Let people hide personal metrics and show when watch data last synced.

| Widget | First action |
| --- | --- |
| Today | Open the daily plan from the next scheduled activity |
| Quick log | Log water with an undo option or open a check-in |
| Train | Start a walk or run, begin a lift or resume a workout |
| Weekly summit | Review completed sessions against the weekly goal |

## Activity imports and releases

- [ ] Explore importing Garmin activities. Check message structure offline with the [FIT layout tool](tools/fit_layout.py) before working with field values.
- [ ] Verify interrupted imports and duplicate detection using synthetic records.
- [ ] Document the Android release and signing process separately from debug builds. Keep signing material outside version control.
