using Toybox.Graphics;
using Toybox.System;

const TR_WHITE = 0xffffff;
const TR_GREEN = 0x00ff00;
const TR_GRAY = 0xaaaaaa;
const TR_RED = 0xff5555;

function trLabel(dc, y, text, color, width, font) {
    if (dc.getTextWidthInPixels(text, font) > width) { font = Graphics.FONT_TINY; }
    if (dc.getTextWidthInPixels(text, font) > width) { font = Graphics.FONT_XTINY; }
    ridgeText(dc, 120, y, font, text, color);
}

function trAction(dc, label, ink) {
    ridgeInk(dc, ink);
    dc.fillRoundedRectangle(37, 151, 166, 34, 12);
    trLabel(dc, 168, label, 0, 158, Graphics.FONT_SMALL);
}

function trTotal() {
    var mins = (trElapsed / 60).toNumber();
    var tag = (mins % 60).format("%02d") + ":" + (trElapsed % 60).format("%02d");
    if (mins >= 60) { tag = (mins / 60).toNumber().toString() + ":" + tag; }
    return tag;
}

function trDuration(dc) {
    if (trShowPace) {
        var metric = System.getDeviceSettings().paceUnits == System.UNIT_METRIC;
        var seconds = trSpeed > 0 ? (metric ? 1000.0 : 1609.344) / trSpeed : 0;
        if (seconds > 0 && seconds < 5999.5) {
            var pace = (seconds + 0.5).toNumber();
            ridgePair(dc, (pace / 60).toNumber(), pace % 60, 66, TR_GREEN);
        } else { ridgePair(dc, null, null, 66, TR_GREEN); }
    } else if (trElapsed < 3600) {
        ridgePair(dc, (trElapsed / 60).toNumber(), trElapsed % 60, 66, TR_GREEN);
    } else {
        var label = trTotal();
        var font = Graphics.FONT_NUMBER_MEDIUM;
        if (dc.getTextWidthInPixels(label, font) > 216) { font = Graphics.FONT_NUMBER_MILD; }
        trLabel(dc, 100, label, TR_WHITE, 216, font);
    }
}

function trMiles() {
    var metric = System.getDeviceSettings().distanceUnits == System.UNIT_METRIC;
    return (trDistance / (metric ? 1000.0 : 1609.344)).format("%.2f") + (metric ? " km" : " mi");
}

function trDraw(dc) {
    ridgeInk(dc, TR_WHITE);
    dc.clear();
    var title = trSport.equals("run") ? "RUN" : "WALK";
    var note = trNotice();
    var warning = !note.equals("") && trFailed;
    if (trPhase.equals("idle")) {
        ridgeHorizon(dc, TR_GREEN);
        trLabel(dc, 68, "RIDGE GPS", TR_GRAY, 180, Graphics.FONT_TINY);
        trLabel(dc, 106, title, TR_WHITE, 206, Graphics.FONT_LARGE);
        trLabel(dc, 135, "UP / DOWN   Change", TR_GRAY, 216, Graphics.FONT_XTINY);
        trAction(dc, "START  Find GPS", TR_GREEN);
        var pending = trOutbox.size();
        trLabel(dc, 204, warning ? note : (pending > 0 ? pending.toString() + " to sync" : "BACK  Exit"),
            warning ? TR_RED : TR_WHITE, 134, Graphics.FONT_XTINY);
    } else if (trPhase.equals("ready") || trPhase.equals("seeking") || trPhase.equals("error")) {
        var ready = trPhase.equals("ready");
        var err = trPhase.equals("error");
        ridgeHorizon(dc, ready ? TR_GREEN : TR_GRAY);
        trLabel(dc, 67, title + (trMinutes > 0 ? "  /  " + trMinutes.toString() + " min" : ""),
            TR_WHITE, 180, Graphics.FONT_SMALL);
        trLabel(dc, 110, err ? "NO GPS" : (ready ? "GPS READY" : "FINDING GPS"),
            err ? TR_RED : (ready ? TR_GREEN : TR_WHITE), 214, Graphics.FONT_LARGE);
        trAction(dc, warning ? note : (ready ? "START  Record" : (err ? "START  Retry" : "Go outdoors")),
            warning ? TR_RED : (ready ? TR_GREEN : TR_GRAY));
        trLabel(dc, 204, "BACK  Cancel", TR_WHITE, 130, Graphics.FONT_XTINY);
    } else if (trPhase.equals("recording")) {
        var fix = trHasFix();
        var line = trMinutes > 0 ? title + " / " + trMinutes.toString() + " min" : title + " / GPS";
        var hint = "UP  Pace   /   Lap " + (trLaps + 1).toString();
        if (trShowPace) {
            line = System.getDeviceSettings().paceUnits == System.UNIT_METRIC ? "PACE / KM" : "PACE / MI";
            hint = "UP  Time   /   " + trTotal();
        }
        trLabel(dc, 26, fix ? line : "WEAK GPS", fix ? TR_GREEN : TR_RED, 130, Graphics.FONT_XTINY);
        trLabel(dc, 48, note.equals("") ? hint : note,
            warning ? TR_RED : TR_WHITE, 170, Graphics.FONT_XTINY);
        trDuration(dc);
        ridgeHeart(dc, 28, 152);
        ridgeText(dc, 74, 160, Graphics.FONT_SMALL, trHr == 0 ? "--" : trHr.toString(), TR_WHITE);
        ridgeInk(dc, 0x555555);
        dc.fillRectangle(103, 149, 2, 22);
        var dist = trMiles();
        var font = dc.getTextWidthInPixels(dist, Graphics.FONT_SMALL) <= 101 ?
            Graphics.FONT_SMALL : Graphics.FONT_XTINY;
        ridgeText(dc, 160, 160, font, dist, TR_WHITE);
        trLabel(dc, 197, "START  Pause", TR_GREEN, 150, Graphics.FONT_XTINY);
        trLabel(dc, 216, "BACK  Lap", TR_WHITE, 102, Graphics.FONT_XTINY);
    } else if (trPhase.equals("paused")) {
        if (trChoice.equals("")) {
            trLabel(dc, 32, "PAUSED", TR_GREEN, 128, Graphics.FONT_SMALL);
            trLabel(dc, 71, trTotal(), TR_WHITE, 198, Graphics.FONT_LARGE);
            trLabel(dc, 104, trMiles(), TR_GRAY, 208, Graphics.FONT_SMALL);
            trLabel(dc, 133, warning ? note : (trHasFix() ? "START  Resume" : "Awaiting GPS"),
                warning ? TR_RED : TR_WHITE, 218, Graphics.FONT_TINY);
            trAction(dc, "BACK  Save", TR_GREEN);
            trLabel(dc, 204, "DOWN  Discard", TR_GRAY, 142, Graphics.FONT_XTINY);
        } else {
            var save = trChoice.equals("save");
            ridgeHorizon(dc, save ? TR_GREEN : TR_RED);
            trLabel(dc, 77, save ? "SAVE?" : "DISCARD?", TR_WHITE, 202, Graphics.FONT_LARGE);
            trLabel(dc, 120, trTotal() + "   " + trMiles(), TR_WHITE, 220, Graphics.FONT_TINY);
            trAction(dc, save ? "START  Save" : "START  Discard", save ? TR_GREEN : TR_RED);
            trLabel(dc, 205, "BACK  Return", TR_WHITE, 135, Graphics.FONT_XTINY);
        }
    } else {
        var saved = trPhase.equals("saved");
        ridgeHorizon(dc, saved ? TR_GREEN : TR_GRAY);
        trLabel(dc, 74, saved ? title + " SAVED" : "CANCELLED", TR_WHITE, 202, Graphics.FONT_MEDIUM);
        if (saved) {
            trLabel(dc, 109, trTotal() + "   " + trMiles(), TR_WHITE, 220, Graphics.FONT_TINY);
            var synced = true;
            for (var i = 0; i < trOutbox.size(); i++) {
                if (trId.equals(trOutbox[i]["id"])) { synced = false; }
            }
            trLabel(dc, 135, synced ? "Phone synced" : (trDurable ? "Sync pending" : "Keep app open"),
                synced ? TR_GREEN : TR_GRAY, 206, Graphics.FONT_XTINY);
        }
        trAction(dc, "START  New", TR_GREEN);
        trLabel(dc, 204, "BACK  Exit", TR_WHITE, 135, Graphics.FONT_XTINY);
    }
}
