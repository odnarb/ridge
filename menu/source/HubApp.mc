using Toybox.Application;
using Toybox.PersistedContent;
using Toybox.System;
using Toybox.Timer;
using Toybox.WatchUi;
using Toybox.Lang;

class RidgeHubApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() {
        var order = Application.Storage.getValue("order");
        if (order instanceof Lang.Array && hubValidOrder(order)) {
            hubOrder = order;
        }
        return [new HubView(), new HubKeys()];
    }
}

class HubView extends WatchUi.View {
    private var _timer;

    function initialize() {
        View.initialize();
        _timer = new Timer.Timer();
    }

    function onShow() {
        _timer.start(method(:tick), 1000, true);
    }

    function onHide() {
        _timer.stop();
    }

    function tick() {
        if (hubPage == 3 || (hubPage == 4 && hubStarted != null)) {
            WatchUi.requestUpdate();
        }
    }

    function onUpdate(dc) {
        hubDraw(dc);
    }
}

class HubKeys extends WatchUi.InputDelegate {
    function initialize() {
        InputDelegate.initialize();
    }

    function onKey(evt) {
        var key = evt.getKey();
        if (key == WatchUi.KEY_UP) { hubPress(0); }
        else if (key == WatchUi.KEY_DOWN) { hubPress(1); }
        else if (key == WatchUi.KEY_ENTER || key == WatchUi.KEY_START) { hubPress(2); }
        else if (key == WatchUi.KEY_ESC || key == WatchUi.KEY_LAP) { hubPress(3); }
        else { return false; }
        WatchUi.requestUpdate();
        return true;
    }
}

function hubSave(order) {
    try {
        Application.Storage.setValue("order", order);
        return true;
    } catch (e) { return false; }
}

function hubMillis() { return System.getTimer(); }

function hubQuit() { System.exit(); }

function hubToday(dc) { ridgeNow(dc,0); }

// Keep only the selected list in memory. No course data is sent off-device.
var hubEntries as Lang.Array = [];
function hubRead(kind) {
    hubEntries = [];
    var labels = [];
    try {
        var items = kind == 1 ? PersistedContent.getWorkouts() : PersistedContent.getCourses();
        var item = items.next();
        while (item != null) {
            var title = item.getName();
            hubEntries.add(item);
            labels.add(title == null || title.length() == 0 ? "Unnamed" : title);
            item = items.next();
        }
    } catch (e) {
        hubEntries = [];
        return null;
    }
    return labels;
}

function hubClear() { hubEntries = []; }

function hubOpen(index) {
    try {
        // Garmin owns the confirmation prompt, activity picker and recording.
        System.exitTo(hubEntries[index].toIntent());
        return true;
    } catch (e) { return false; }
}
