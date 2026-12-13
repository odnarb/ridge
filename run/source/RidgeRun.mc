using Toybox.Application;
using Toybox.Graphics;
using Toybox.System;
using Toybox.WatchUi;

class RidgeRunApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() {
        return [new RidgeRunField()];
    }
}

class RidgeRunField extends WatchUi.DataField {
    // The first draw may precede the first activity sample.
    private var _paceMetric;
    private var _distanceMetric;
    private var _paceSeconds = null;
    private var _distanceLabel = "--";
    private var _elapsedLabel = "--:--";
    private var _heartLabel = "--";

    function initialize() {
        DataField.initialize();
        var settings = System.getDeviceSettings();
        _paceMetric = settings.paceUnits == System.UNIT_METRIC;
        _distanceMetric = settings.distanceUnits == System.UNIT_METRIC;
    }

    function compute(info) {
        var speed = info.currentSpeed;
        _paceSeconds = null;
        if (speed != null && speed > 0) {
            var pace = (_paceMetric ? 1000.0 : 1609.344) / speed;
            if (pace <= 5999) {
                _paceSeconds = (pace + 0.5).toNumber();
            }
        }

        var meters = info.elapsedDistance;
        _distanceLabel = (meters == null || meters < 0) ? "--" :
            (meters / (_distanceMetric ? 1000.0 : 1609.344)).format("%.2f");
        _elapsedLabel = timerLabel(info.timerTime);
        var hr = info.currentHeartRate;
        _heartLabel = (hr == null || hr <= 0) ? "--" : hr.toString();
    }

    private function timerLabel(milliseconds) {
        if (milliseconds == null || milliseconds < 0) {
            return "--:--";
        }
        var seconds = (milliseconds / 1000).toNumber();
        var mins = ((seconds / 60).toNumber() % 60).format("%02d");
        var label = mins + ":" + (seconds % 60).format("%02d");
        return seconds < 3600 ? label : (seconds / 3600).toNumber().toString() + ":" + label;
    }

    function onUpdate(dc) {
        if (dc.getWidth() == 240 && dc.getHeight() == 240) {
            ridgeRun(dc, _paceSeconds, _paceMetric, _distanceLabel, _elapsedLabel,
                _heartLabel, _distanceMetric);
        } else {
            drawCompactPace(dc);
        }
    }

    private function drawCompactPace(dc) {
        var background = getBackgroundColor();
        var ink = background == Graphics.COLOR_BLACK ? Graphics.COLOR_WHITE : Graphics.COLOR_BLACK;
        dc.setColor(ink, background);
        dc.clear();

        var pace = _paceSeconds;
        var text = pace == null ? "--:--" :
            (pace / 60).toNumber().toString() + ":" + (pace % 60).format("%02d");
        var w = dc.getWidth();
        var h = dc.getHeight();
        var flags = getObscurityFlags();
        var x = w / 2;
        var y = h / 2;
        // Nudge edge fields away from the round bezel.
        if ((flags & WatchUi.DataField.OBSCURE_LEFT) != 0) { x += w / 10; }
        if ((flags & WatchUi.DataField.OBSCURE_RIGHT) != 0) { x -= w / 10; }
        if ((flags & WatchUi.DataField.OBSCURE_TOP) != 0) { y += h / 8; }
        if ((flags & WatchUi.DataField.OBSCURE_BOTTOM) != 0) { y -= h / 8; }

        var maxWidth = flags == 0 ? w - 4 : w * 2 / 3;
        var maxHeight = flags == 0 ? h - 4 : h * 3 / 4;
        var fonts = [Graphics.FONT_NUMBER_MEDIUM, Graphics.FONT_NUMBER_MILD,
            Graphics.FONT_LARGE, Graphics.FONT_MEDIUM, Graphics.FONT_SMALL, Graphics.FONT_TINY];
        var font = Graphics.FONT_XTINY;
        for (var i = (pace == null ? 2 : 0); i < fonts.size(); i++) {
            if (dc.getFontHeight(fonts[i]) <= maxHeight &&
                dc.getTextWidthInPixels(text, fonts[i]) <= maxWidth) {
                font = fonts[i];
                break;
            }
        }
        dc.drawText(x, y, font, text, Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
    }
}
