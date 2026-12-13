using Toybox.Application;
using Toybox.WatchUi;

class RidgeApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() {
        return [new RidgeFace()];
    }

    function getSettingsView() {
        var menu = new WatchUi.Menu2({ :title => "Accent" });
        var names = ["Citrus", "Ice", "Ember", "White"];
        for (var i = 0; i < names.size(); i++) {
            menu.addItem(new WatchUi.MenuItem(names[i], null, i, {}));
        }
        menu.setFocus(ridgeSelection());
        return [menu, new RidgePicker()];
    }
}

function ridgeSelection() {
    var saved = Application.Storage.getValue("accent");
    return (saved != null && saved >= 0 && saved < 4) ? saved : 0;
}

class RidgePicker extends WatchUi.Menu2InputDelegate {
    function initialize() {
        Menu2InputDelegate.initialize();
    }

    function onSelect(item) {
        Application.Storage.setValue("accent", item.getId());
        WatchUi.popView(WatchUi.SLIDE_DOWN);
        WatchUi.requestUpdate();
    }
}

class RidgeFace extends WatchUi.WatchFace {
    function initialize() {
        WatchFace.initialize();
    }

    function onUpdate(dc) {
        ridgeNow(dc, ridgeSelection());
    }
}
