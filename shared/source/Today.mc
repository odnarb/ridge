using Toybox.ActivityMonitor;
using Toybox.System;
using Toybox.Time;
using Toybox.Time.Gregorian;

// Use the existing history without a sensor subscription.
function ridgeRecentHeart(now) {
    var sample = ActivityMonitor.getHeartRateHistory(1, true).next();
    if (sample == null || sample.heartRate == null ||
        sample.heartRate == ActivityMonitor.INVALID_HR_SAMPLE ||
        sample.heartRate <= 0 || sample.when == null) {
        return "--";
    }
    var age = now.value() - sample.when.value();
    return (age >= 0 && age <= 600) ? sample.heartRate.toString() : "--";
}

function ridgeNow(dc, theme) {
    var now = Time.now();
    var d = Gregorian.info(now, Time.FORMAT_SHORT);
    var info = ActivityMonitor.getInfo();
    ridgeFace(dc, d, System.getDeviceSettings().is24Hour, System.getSystemStats().battery.toNumber(),
        info.steps, info.stepGoal, ridgeRecentHeart(now), theme);
}
