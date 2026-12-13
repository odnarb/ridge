// State transitions are deliberately separate from the Garmin APIs. A phone
// request is never a timer update. Only a successful FIT operation moves state.
var trPhase = "idle";
var trId = "";
var trSport = "run";
var trMinutes = 0;
var trSeq = -1;
var trFix = 0;
var trReadySince = 0;
var trTransition = 0;
var trEndTime = 0;
var trElapsed = 0;
var trDistance = 0;
var trHr = 0;
var trLaps = 0;
var trSpeed = 0;
var trShowPace = false;
var trChoice = "";
var trNote = "";
var trUntil = 0;
var trFailed = false;
var trGoalReached = false;

function trNoteFor(note, failure) {
    trNote = note;
    trUntil = trNow() + (failure ? 6 : 3);
    trFailed = failure;
}

function trNotice() {
    return trNow() < trUntil ? trNote : "";
}

function trHasFix() {
    var age = trNow() - trFix;
    return trFix != 0 && age >= 0 && age <= 8;
}

function trAvailable() {
    return trPhase.equals("idle") || trPhase.equals("saved") || trPhase.equals("cancelled");
}

function trPrepare(id, sport, seq, minutes) {
    if (!trAvailable() || trRecent(id)) { return; }
    trId = id;
    trSport = sport;
    trSeq = seq;
    trMinutes = minutes;
    trGoalReached = false;
    trFix = 0;
    trReadySince = 0;
    trTransition = trNow();
    trEndTime = 0;
    trElapsed = 0;
    trDistance = 0;
    trSpeed = 0;
    trShowPace = false;
    trHr = 0;
    trLaps = 0;
    trChoice = "";
    trUntil = 0;
    trFailed = false;
    trPhase = "seeking";
    if (!trGps(true)) {
        trPhase = "error";
        trNoteFor("GPS unavailable", true);
    }
    trNotify();
}

function trRefreshFix() {
    if (trPhase.equals("seeking") && trHasFix()) {
        trReadySince = trNow();
        trPhase = "ready";
        trBuzz();
        trNotify();
    } else if (trPhase.equals("ready") && !trHasFix()) {
        trPhase = "seeking";
        trNotify();
    }
}

function trFixChanged(valid) {
    trFix = valid ? trNow() : 0;
    trRefreshFix();
}

function trStart(stamp) {
    trRefreshFix();
    var first = trPhase.equals("ready");
    if (!first && !trPhase.equals("paused")) { return; }
    if (!trHasFix() || (first && stamp < trReadySince)) {
        trNoteFor("Wait for GPS", true);
    } else if (trBeginFit(first)) {
        trUntil = 0;
        trFailed = false;
        trPhase = "recording";
        trTransition = trNow();
        trChoice = "";
        trBuzz();
    } else {
        trNoteFor("Start failed", true);
    }
}

function trSample() {
    if (!trPhase.equals("recording")) { return; }
    if (!trIsRunning()) {
        trPhase = "paused";
        trTransition = trNow();
        trNoteFor("Timer stopped", true);
        trBuzz();
        trNotify();
        return;
    }
    trReadMetrics();
    if (!trGoalReached && trMinutes > 0 && trElapsed >= trMinutes * 60) {
        trGoalReached = true;
        trNoteFor("Goal reached", false);
        trBuzz();
    }
}

function trPause() {
    if (!trPhase.equals("recording")) { return; }
    trSample();
    if (!trPhase.equals("recording")) { return; }
    if (!trStopFit()) {
        trNoteFor("Pause failed", true);
        return;
    }
    trUntil = 0;
    trFailed = false;
    trPhase = "paused";
    trTransition = trNow();
    trBuzz();
}

function trLap() {
    if (!trPhase.equals("recording")) { return; }
    if (trAddLap()) {
        trLaps++;
        trNoteFor("Lap " + trLaps.toString(), false);
        trBuzz();
    } else {
        trNoteFor("Lap failed", true);
    }
}

// Discard is accessible only from a local, explicit confirmation.
function trEnd(discard) {
    trChoice = "";
    if (!trPhase.equals("paused")) { return; }
    if (!trFinishFit(discard)) {
        trNoteFor(discard ? "Discard failed" : "Save failed", true);
        return;
    }
    trGps(false);
    trUntil = 0;
    trFailed = false;
    trPhase = discard ? "cancelled" : "saved";
    trEndTime = trNow();
    trRemember();
    if (!discard) { trCacheResult(); }
    trBuzz();
}

function trCancel() {
    if (trPhase.equals("seeking") || trPhase.equals("ready") || trPhase.equals("error")) {
        if (!trCloseUnusedFit()) { trNoteFor("Cancel failed", true); return; }
        trGps(false);
        trPhase = "cancelled";
        trUntil = 0;
        trFailed = false;
        trRemember();
    }
}

function trKey(key) {
    // 0/1 up/down, 2 start, 3 back/lap.
    if (trAvailable()) {
        if (key == 3) { trExit(); return; }
        if (!trPhase.equals("idle")) {
            trPhase = "idle";
            trId = "";
            trMinutes = 0;
            trElapsed = 0;
            trDistance = 0;
            trHr = 0;
            trLaps = 0;
            trUntil = 0;
        } else if (key == 2) {
            trPrepare("g" + trNow().toString(), trSport, 0, 0);
            return;
        } else {
            trSport = trSport.equals("run") ? "walk" : "run";
        }
    } else if (trPhase.equals("recording")) {
        if (key == 0 || key == 1) { trShowPace = !trShowPace; return; }
        if (key == 2) { trPause(); }
        if (key == 3) { trLap(); }
    } else if (trPhase.equals("paused")) {
        if (!trChoice.equals("")) {
            if (key == 3) { trChoice = ""; }
            else if (key == 2) { trEnd(trChoice.equals("discard")); }
        } else if (key == 2) { trStart(trNow()); }
        else if (key == 3) { trChoice = "save"; }
        else if (key == 1) { trChoice = "discard"; }
    } else if (key == 3) {
        trCancel();
    } else if (key == 2 && trPhase.equals("ready")) {
        trStart(trNow());
    } else if (key == 2 && trPhase.equals("error")) {
        trPhase = "seeking";
        trUntil = 0;
        trFailed = false;
        if (!trGps(true)) { trPhase = "error"; trNoteFor("GPS unavailable", true); }
    }
    trNotify();
}

// The mailbox may contain delayed or duplicate messages after the app opens.
// Never apply a command to a different session or accept an old lap twice.
function trCommand(cmd, id, seq, stamp, sport, minutes) {
    if (cmd.equals("ack")) { trAcknowledge(id); return; }
    if (cmd.equals("status")) { trRequestSync(); return; }
    var age = trNow() - stamp;
    if (age < -5 || age > (cmd.equals("prepare") ? 120 : 30)) {
        trNotify();
        return;
    }
    if (cmd.equals("prepare") && trAvailable() && !trRecent(id)) {
        trPrepare(id, sport, seq, minutes);
        return;
    }
    if (!trId.equals(id) || seq <= trSeq || trAvailable() || cmd.equals("prepare") || stamp < trTransition - 2) {
        trNotify();
        return;
    }
    trSeq = seq;
    if (cmd.equals("cancel")) { trCancel(); }
    else if (cmd.equals("start") && trPhase.equals("ready")) { trStart(stamp); }
    else if (cmd.equals("resume") && trPhase.equals("paused") && trChoice.equals("")) { trStart(stamp); }
    else if (cmd.equals("pause")) { trPause(); }
    else if (cmd.equals("lap")) { trLap(); }
    else if (cmd.equals("finish") && trChoice.equals("")) { trEnd(false); }
    trNotify();
}

function trShutdown() {
    // Best effort for a normal OS close. A recorded session is never discarded here.
    if (trPhase.equals("recording")) { trPause(); }
    if (trPhase.equals("paused")) { trEnd(false); }
    trGps(false);
}
