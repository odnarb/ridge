using Toybox.ActivityMonitor;
using Toybox.Application;
using Toybox.Communications;
using Toybox.Lang;
using Toybox.System;

// Status updates are replaceable. Results are durable until the Android app
// acknowledges the session id. BLE transmission success alone is not an ack.
var trOutbox as Lang.Array<Lang.Dictionary> = [];
var trHistory as Lang.Array = [];
var trChanged = true;
var trSendAfter = 0;
var trSendResult = 0;
var trRetryAfter = 0;
var trPending = false;
var trTicket = 0;
var trLastSend = 0;
var trDurable = true;

function trRestore() {
    try {
        var results = Application.Storage.getValue("results1");
        if (results instanceof Lang.Array) {
            for (var i = 0; i < results.size(); ++i) {
                var result = results[i];
                if (result instanceof Lang.Dictionary && result["id"] instanceof Lang.String &&
                    result["status"] instanceof Lang.String && result["status"].equals("saved")) {
                    trOutbox.add(result);
                }
            }
        }
        var recent = Application.Storage.getValue("recent1");
        if (recent instanceof Lang.Array) { trHistory = recent; }
    } catch (e) { trDurable = false; }
}

function trRecent(id) {
    for (var i = 0; i < trHistory.size(); i++) {
        if (id.equals(trHistory[i])) { return true; }
    }
    for (var j = 0; j < trOutbox.size(); j++) {
        if (id.equals(trOutbox[j]["id"])) { return true; }
    }
    return false;
}

function trRemember() {
    if (trHistory.size() >= 10) { trHistory = trHistory.slice(1, trHistory.size()); }
    trHistory.add(trId);
    try { Application.Storage.setValue("recent1", trHistory); } catch (e) {}
}

function trStoreResults() {
    try {
        Application.Storage.setValue("results1", trOutbox);
        trDurable = true;
    } catch (e) { trDurable = false; }
}

function trSnapshot() {
    var saved = trPhase.equals("saved");
    var msg = {
        "v" => 1, "id" => trId, "sport" => trSport, "status" => trPhase,
        "seconds" => trElapsed, "meters" => trDistance, "hr" => trHr, "laps" => trLaps,
        "minutes" => trMinutes, "seq" => trSeq < 0 ? 0 : trSeq, "ts" => saved ? trEndTime : trNow()
    };
    if (!saved) {
        var note = trNotice();
        if (!note.equals("")) { msg["detail"] = note; }
        else if (trPhase.equals("recording") && !trHasFix()) { msg["detail"] = "Weak GPS"; }
        else if (trPhase.equals("error")) { msg["detail"] = "GPS unavailable"; }
        try {
            var steps = ActivityMonitor.getInfo().steps;
            if (steps != null && steps >= 0) { msg["steps"] = steps; }
        } catch (e) {}
    }
    return msg;
}

function trCacheResult() {
    // Bound memory even if no Android phone is ever paired. All original FIT
    // files stay in Garmin history independent of the summary queue.
    if (trOutbox.size() >= 20) { trOutbox = trOutbox.slice(1, trOutbox.size()); }
    trOutbox.add(trSnapshot());
    trStoreResults();
    trSendResult = trNow() + 10;
}

function trAcknowledge(id) {
    for (var i = 0; i < trOutbox.size(); i++) {
        if (id.equals(trOutbox[i]["id"])) {
            trOutbox.remove(trOutbox[i]);
            trStoreResults();
            trSendResult = 0;
            return;
        }
    }
}

function trNotify() { trChanged = true; }
function trRequestSync() {
    trChanged = true;
    trSendResult = 0;
    trRetryAfter = 0;
}

class RidgeGpsTx extends Communications.ConnectionListener {
    private var _token;
    function initialize(token) {
        Communications.ConnectionListener.initialize();
        _token = token;
    }
    function onComplete() { trSent(_token, true); }
    function onError() { trSent(_token, false); }
}

function trSent(token, ok) {
    if (token != trTicket) { return; }
    trPending = false;
    if (!ok) { trRetryAfter = trNow() + 5; trChanged = true; }
}

function trPump() {
    var now = trNow();
    if ((trPending && now - trLastSend < 15) || now < trRetryAfter) { return; }
    var live = !trAvailable();
    var resultDue = trOutbox.size() != 0 && now >= trSendResult;
    if (!trChanged && !resultDue && (now < trSendAfter || trPhase.equals("saved"))) { return; }
    if (!System.getDeviceSettings().phoneConnected) { return; }
    var msg;
    if (!trChanged && resultDue) {
        msg = trOutbox[0];
        trSendResult = now + 15;
    } else {
        msg = trSnapshot();
        trChanged = false;
        trSendAfter = now + (live ? 3 : 30);
    }
    trTicket++;
    trPending = true;
    trLastSend = now;
    try { Communications.transmit(msg, null, new RidgeGpsTx(trTicket)); }
    catch (e) { trSent(trTicket, false); }
}

// Android normally sends a map, but some transports return a one-item list.
// Restrict all user-controlled fields before they reach the state machine.
function trInteger(value) {
    if (value instanceof Lang.Number) { return value; }
    if (value instanceof Lang.Long && value >= 0 && value <= 2147483647) { return value.toNumber(); }
    return null;
}

function trReceive(data) {
    if (data instanceof Lang.Array && data.size() == 1) { data = data[0]; }
    if (!(data instanceof Lang.Dictionary) || trInteger(data["v"]) != 1) { return; }
    var cmd = data["cmd"];
    if (!(cmd instanceof Lang.String)) { return; }
    if (cmd.equals("status")) { trRequestSync(); return; }
    var id = data["id"];
    if (!(id instanceof Lang.String) || id.length() < 1 || id.length() > 64) { return; }
    if (cmd.equals("ack")) { trAcknowledge(id); return; }
    var stamp = trInteger(data["ts"]);
    var seq = trInteger(data["seq"]);
    if (seq == null || seq < 0 || stamp == null || stamp <= 0) { return; }
    var sport = data["sport"];
    var minutes = trInteger(data["minutes"]);
    if (minutes == null || minutes < 0 || minutes > 1440) { minutes = 0; }
    if (cmd.equals("prepare") && (!(sport instanceof Lang.String) ||
        (!sport.equals("walk") && !sport.equals("run")))) { return; }
    trCommand(cmd, id, seq, stamp, sport, minutes);
}
