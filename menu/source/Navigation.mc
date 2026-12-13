// The watch and browser use the same state transitions. Pages are home (0),
// workouts (1), courses (2), today (3), stopwatch (4), choose (5), move (6).
var hubPage = 0;
var hubOrder as Toybox.Lang.Array = [1,2,3,4];
var hubNames as Toybox.Lang.Array = ["Edit order","Workouts","Courses","Today","Stopwatch"];
var hubHome = 0;
var hubIndex = 0;
var hubList as Toybox.Lang.Array = [];
var hubDraft as Toybox.Lang.Array = [];
var hubOrigin = 0;
var hubError = null;
var hubStarted = null;
var hubElapsed = 0;

function hubValidOrder(order as Toybox.Lang.Array) {
    if (order.size() != 4) { return false; }
    for (var i = 1; i <= 4; i++) {
        var found = false;
        for (var k = 0; k < 4; k++) {
            if (order[k] == i) { found = true; }
        }
        if (!found) { return false; }
    }
    return true;
}

function hubDuration() {
    if (hubStarted == null) { return hubElapsed; }
    return hubElapsed + (hubMillis() - hubStarted);
}

function hubStopwatch(key) {
    if (hubStarted != null) {
        if (key == 2 || key == 3) {
            hubElapsed = hubDuration();
            hubStarted = null;
        }
    } else if (key == 3) {
        hubPage = 0;
    } else if (key == 2) {
        hubStarted = hubMillis();
    } else if (key == 1) {
        hubElapsed = 0;
    }
}

function hubPress(key) {
    // UP, DOWN, START, BACK. BACK never commits an edit or starts a workout.
    if (hubError != null) {
        if (key == 2 || key == 3) { hubError = null; }
        return;
    }
    if (hubPage == 4) { hubStopwatch(key); return; }
    if (key == 3) {
        if (hubPage == 0) { hubQuit(); }
        else if (hubPage == 6) {
            hubIndex = hubOrigin;
            hubPage = 5;
        } else {
            hubList = [];
            hubClear();
            hubPage = 0;
        }
        return;
    }
    var delta = key == 0 ? -1 : 1;
    if (hubPage == 0) {
        if (key != 2) {
            hubHome = (hubHome + delta + 5) % 5;
            return;
        }
        hubPage = hubHome == 4 ? 5 : hubOrder[hubHome];
        hubIndex = 0;
        if (hubPage == 1 || hubPage == 2) {
            var loaded = hubRead(hubPage);
            if (loaded == null) {
                hubPage = 0;
                hubError = "Cannot read list";
            } else { hubList = loaded; }
        }
    } else if (hubPage == 1 || hubPage == 2) {
        var total = hubList.size();
        if (total == 0) {
            if (key == 2) { hubPage = 0; }
        } else if (key == 2) {
            if (!hubOpen(hubIndex)) { hubError = "Cannot open"; }
        } else {
            hubIndex = (hubIndex + delta + total) % total;
        }
    } else if (hubPage == 3) {
        if (key == 2) { hubPage = 0; }
    } else if (hubPage == 5) {
        if (key == 2) {
            hubDraft = [hubOrder[0],hubOrder[1],hubOrder[2],hubOrder[3]];
            hubOrigin = hubIndex;
            hubPage = 6;
        } else { hubIndex = (hubIndex + delta + 4) % 4; }
    } else if (hubPage == 6) {
        if (key == 2) {
            if (hubSave(hubDraft)) {
                hubOrder = hubDraft;
                hubHome = hubIndex;
                hubPage = 0;
            } else { hubError = "Cannot save"; }
        } else {
            var target = hubIndex + delta;
            if (target >= 0 && target < 4) {
                var swap = hubDraft[hubIndex];
                hubDraft[hubIndex] = hubDraft[target];
                hubDraft[target] = swap;
                hubIndex = target;
            }
        }
    }
}
