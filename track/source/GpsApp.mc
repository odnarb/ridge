using Toybox.Activity;
using Toybox.ActivityRecording;
using Toybox.Application;
using Toybox.Attention;
using Toybox.Communications;
using Toybox.Lang;
using Toybox.Position;
using Toybox.System;
using Toybox.Time;
using Toybox.Timer;
using Toybox.WatchUi;

class RidgeGpsApp extends Application.AppBase {
    private var _ticker;
    private var _tracking = false;

    function initialize() {
        AppBase.initialize();
        _ticker = new Timer.Timer();
    }

    function onStart(state) {
        trRestore();
        _ticker.start(method(:tick), 1000, true);
        try {
            Communications.registerForPhoneAppMessages(method(:onPhone));
        } catch (e) {
            trNoteFor("Phone offline", true);
        }
        trRequestSync();
    }

    function onStop(state) {
        _ticker.stop();
        trShutdown();
    }

    function getInitialView() {
        return [new RidgeGpsView(), new RidgeGpsInput()];
    }

    function onPhone(message as Communications.PhoneAppMessage) as Void {
        trReceive(message.data);
        WatchUi.requestUpdate();
    }

    function gps(on) {
        if (_tracking == on) { return true; }
        try {
            if (on) {
                Position.enableLocationEvents(Position.LOCATION_CONTINUOUS, method(:position));
            } else {
                Position.enableLocationEvents(Position.LOCATION_DISABLE, null);
            }
            _tracking = on;
            return true;
        } catch (e) { return false; }
    }

    function position(info as Position.Info) as Void {
        var good = info.position != null && (info.accuracy == Position.QUALITY_USABLE ||
            info.accuracy == Position.QUALITY_GOOD);
        if (good && info.when != null) {
            var age = trNow() - info.when.value();
            good = age >= -2 && age <= 8;
        }
        trFixChanged(good);
    }

    function tick() {
        trRefreshFix();
        trSample();
        trPump();
        WatchUi.requestUpdate();
    }
}

class RidgeGpsView extends WatchUi.View {
    function initialize() { View.initialize(); }
    function onUpdate(dc) { trDraw(dc); }
}

class RidgeGpsInput extends WatchUi.InputDelegate {
    function initialize() { InputDelegate.initialize(); }
    function onKey(event) {
        var key = event.getKey();
        if (key == WatchUi.KEY_UP) { trKey(0); }
        else if (key == WatchUi.KEY_DOWN) { trKey(1); }
        else if (key == WatchUi.KEY_ENTER || key == WatchUi.KEY_START) { trKey(2); }
        else if (key == WatchUi.KEY_ESC || key == WatchUi.KEY_LAP) { trKey(3); }
        else { return false; }
        WatchUi.requestUpdate();
        return true;
    }
}

function trExit() { System.exit(); }
function trNow() { return Time.now().value(); }
function trGps(on) { return (Application.getApp() as RidgeGpsApp).gps(on); }
function trBuzz() {
    try { Attention.vibrate([new Attention.VibeProfile(80, 220)]); } catch (e) {}
}

var trFit;
var trPrevMs = 0;
var trActiveSince = 0;

function trBeginFit(first) {
    try {
        if (first && trFit == null) {
            var run = trSport.equals("run");
            trFit = ActivityRecording.createSession({
                :name => run ? "Ridge Run" : "Ridge Walk",
                :sport => run ? Activity.SPORT_RUNNING : Activity.SPORT_WALKING
            });
            trPrevMs = 0;
        }
        if (trFit == null || !trFit.start()) { return false; }
        trActiveSince = System.getTimer();
        return true;
    } catch (e) { return false; }
}

function trReadMetrics() {
    // timerTime is authoritative. Use the monotonic clock only when unavailable.
    var ms = trPrevMs + (System.getTimer() - trActiveSince);
    trHr = 0;
    trSpeed = 0;
    try {
        var info = Activity.getActivityInfo();
        if (info != null) {
            if (info.timerTime != null && info.timerTime >= 0) { ms = info.timerTime; }
            if (info.elapsedDistance != null && info.elapsedDistance >= 0) {
                trDistance = (info.elapsedDistance + 0.5).toNumber();
            }
            if (info.currentSpeed != null && info.currentSpeed > 0) { trSpeed = info.currentSpeed; }
            if (info.currentHeartRate != null && info.currentHeartRate > 0 && info.currentHeartRate < 255) {
                trHr = info.currentHeartRate;
            }
        }
    } catch (e) {}
    if (ms >= 0) { trElapsed = (ms / 1000).toNumber(); }
}

function trIsRunning() {
    try { return trFit != null && trFit.isRecording(); }
    catch (e) { return true; } // A failed query alone is not evidence the timer stopped.
}

// A session can exist if the SDK allocated it but start() failed. Never let it
// carry its sport forward into a subsequent preparation.
function trCloseUnusedFit() {
    if (trFit == null) { return true; }
    try {
        if (trFit.isRecording() || !trFit.discard()) { return false; }
        trFit = null;
        return true;
    } catch (e) { return false; }
}

function trStopFit() {
    try {
        if (trFit == null || !trFit.stop()) { return false; }
        trPrevMs += System.getTimer() - trActiveSince;
        return true;
    } catch (e) { return false; }
}

function trAddLap() {
    try { return trFit != null && trFit.addLap(); }
    catch (e) { return false; }
}

function trFinishFit(discard) {
    try {
        if (trFit == null) { return false; }
        var done = discard ? trFit.discard() : trFit.save();
        if (done) { trFit = null; }
        return done;
    } catch (e) { return false; }
}
