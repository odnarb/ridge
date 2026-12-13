// Generated from the native menu and tools/menu-demo.js by tools/menu-preview.mjs
// The watch and browser use the same state transitions. Pages are home (0),
// workouts (1), courses (2), today (3), stopwatch (4), choose (5), move (6).
var hubPage = 0;
var hubOrder = [1,2,3,4];
var hubNames = ["Edit order","Workouts","Courses","Today","Stopwatch"];
var hubHome = 0;
var hubIndex = 0;
var hubList = [];
var hubDraft = [];
var hubOrigin = 0;
var hubError = null;
var hubStarted = null;
var hubElapsed = 0;

function hubValidOrder(order) {
    if (order.length != 4) { return false; }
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

function hubAction(key) {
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
        var total = hubList.length;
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


function hubFit(dc, text, y, font, width, ink) {
    if (dc.getTextWidthInPixels(text,font) > width) { font = Graphics.FONT_TINY; }
    if (dc.getTextWidthInPixels(text,font) > width) {
        var last = text.length;
        if (last > 28) { last = 28; }
        while (last > 1 && dc.getTextWidthInPixels(text.substring(0,last)+"...",font) > width) {
            last--;
        }
        text = text.substring(0,last)+"...";
    }
    ridgeText(dc,120,y,font,text,ink);
}

function hubMessage(dc,title,body,hint) {
    ridgeInk(dc,0xffffff);
    dc.clear();
    hubFit(dc,title,65,Graphics.FONT_SMALL,176,0xaaff00);
    hubFit(dc,body,116,Graphics.FONT_MEDIUM,219,0xffffff);
    hubFit(dc,hint,171,Graphics.FONT_TINY,186,0xaaaaaa);
}

function hubDrawTimer(dc) {
    var duration = Math.floor(hubDuration()/1000.0);
    var hours = Math.floor(duration/3600.0);
    var mins = Math.floor(duration/60.0)%60;
    var status = hubStarted != null ? "Running" : (hubElapsed > 0 ? "Paused" : "Ready");
    ridgeText(dc,120,32,Graphics.FONT_SMALL,status,0xffffff);
    ridgeText(dc,120,59,Graphics.FONT_TINY,hours.toString()+" h",0xaaaaaa);
    ridgePair(dc,mins,duration%60,81,0xaaff00);
    var action = hubStarted != null ? "Pause" : (hubElapsed > 0 ? "Resume" : "Start");
    ridgeText(dc,120,173,Graphics.FONT_TINY,"START   "+action,0xffffff);
    if (hubStarted == null && hubElapsed > 0) {
        ridgeText(dc,120,201,Graphics.FONT_XTINY,"DOWN   Reset",0xaaaaaa);
    }
}

function hubLabel(row) {
    if (hubPage == 1 || hubPage == 2) { return hubList[row]; }
    if (row == 4) { return hubNames[0]; }
    return hubNames[hubPage == 6 ? hubDraft[row] : hubOrder[row]];
}

function hubRender(dc) {
    ridgeInk(dc,0xffffff);
    dc.clear();
    if (hubError != null) { hubMessage(dc,"RIDGE HUB",hubError,"BACK   Return"); return; }
    if (hubPage == 3) { hubToday(dc); return; }
    if (hubPage == 4) { hubDrawTimer(dc); return; }
    var home = hubPage == 0;
    var content = hubPage == 1 || hubPage == 2;
    var total = home ? 5 : (content ? hubList.length : 4);
    var pos = home ? hubHome : hubIndex;
    var header = home ? "RIDGE HUB" : (content ? hubNames[hubPage] : (hubPage == 5 ? "Choose item" : "Move item"));
    if (total == 0) {
        hubMessage(dc,header,"No saved items","Sync with Connect");
        return;
    }
    var accent = hubPage == 6 ? 0x55ffff : 0xaaff00;
    ridgeText(dc,120,31,Graphics.FONT_TINY,header,accent);
    if (total > 2 && (hubPage != 6 || pos > 0)) {
        hubFit(dc,hubLabel((pos+total-1)%total),67,Graphics.FONT_SMALL,177,0xaaaaaa);
    }
    ridgeInk(dc,accent);
    ridgePoly(dc,0,0,[8,93, 232,93, 232,134, 220,146, 8,146]);
    ridgeInk(dc,0x000000);
    if (hubPage == 6) {
        ridgePoly(dc,0,0,[19,116, 26,109, 33,116]);
        ridgePoly(dc,0,0,[19,123, 26,130, 33,123]);
    } else if (home && pos != 4 && hubOrder[pos] == 1) {
        // Training intervals.
        dc.fillRectangle(17,116,4,10);
        dc.fillRectangle(24,109,4,17);
        dc.fillRectangle(31,112,4,14);
    } else if (home && pos != 4 && hubOrder[pos] == 2) {
        ridgePoly(dc,0,0,[15,129, 22,114, 26,119, 32,108, 40,129]);
    } else if (home && pos != 4 && hubOrder[pos] == 3) {
        dc.fillRectangle(17,111,19,18);
        dc.fillRectangle(20,108,3,5);
        dc.fillRectangle(30,108,3,5);
        ridgeInk(dc,accent);
        dc.fillRectangle(20,117,13,9);
    } else if (home && pos != 4 && hubOrder[pos] == 4) {
        dc.fillCircle(26,121,9);
        dc.fillRectangle(22,108,9,3);
        ridgeInk(dc,accent);
        dc.fillCircle(26,121,6);
        ridgeInk(dc,0x000000);
        dc.fillRectangle(25,116,3,6);
    } else {
        for (var row = 0; row < 3; row++) {
            dc.fillRectangle(20,110+row*7,4,4);
            dc.fillRectangle(28,110+row*7,4,4);
        }
    }
    ridgeInk(dc,0x000000);
    ridgePoly(dc,0,0,[205,110, 211,110, 220,119, 211,128, 205,128, 214,119]);
    hubFit(dc,hubLabel(pos),120,Graphics.FONT_MEDIUM,161,0x000000);
    if (total > 1 && (hubPage != 6 || pos+1 < total)) {
        hubFit(dc,hubLabel((pos+1)%total),172,Graphics.FONT_SMALL,177,0xaaaaaa);
    }
    if (hubPage == 6) {
        ridgeText(dc,120,206,Graphics.FONT_XTINY,"START   Save",accent);
    } else if (home) {
        for (var i = 0; i < 5; i++) {
            ridgeInk(dc,i == pos ? accent : 0x555555);
            dc.fillRectangle(82+16*i,205,11,5);
        }
    } else {
        ridgeText(dc,120,206,Graphics.FONT_XTINY,(pos+1).toString()+" / "+total.toString(),accent);
    }
}

// Preview-only adapters for the watch clock, storage and OS confirmation.
let hubEmpty = false;
let hubOverlay = "";
function hubRead(kind) {
  if (hubEmpty) return [];
  return kind === 1
    ? ["Tempo 5K","6 x 400 m","Hill repeats","Easy recovery","Endurance long run"]
    : ["Lake loop","Forest trail","Ridgeline out and back"];
}
function hubToday(dc) {
  const d = new Date();
  ridgeFace(dc,watchTime(d),true,84,8240,10000,"68",0);
}
function hubSave() { return true; }
function hubClear() {}
function hubMillis() { return Math.floor(performance.now()); }
function hubQuit() { hubOverlay = "exit"; }
function hubOpen() { hubOverlay = "confirm"; return true; }
function hubReset(empty) {
  hubEmpty = empty; hubOverlay = ""; hubError = null;
  hubPage = hubHome = hubIndex = hubOrigin = hubElapsed = 0;
  hubOrder = [1,2,3,4]; hubList = []; hubDraft = []; hubStarted = null;
}
function hubPress(key) {
  if (!hubOverlay) { hubAction(key); return; }
  if (key === 3 && hubOverlay !== "exit") hubOverlay = "";
  else if (key === 2 && hubOverlay === "confirm") hubOverlay = "done";
  else if (key === 2) {
    const order = hubOrder;
    hubReset(hubEmpty);
    hubOrder = order;
  }
}
function hubHint() {
  if (hubOverlay === "exit") return "Back at the top exits Ridge Hub. Press Start to reopen the demo with your chosen order.";
  if (hubOverlay === "confirm") return "Simulated handoff. The real watch asks for confirmation before opening the saved item. Back cancels.";
  if (hubOverlay === "done") return "Garmin takes over here. This preview does not start an activity. Press Start to reopen Ridge Hub.";
  if (hubError) return hubError + ". Press Back to return.";
  if (hubPage === 0) return "Use Up and Down to browse. Start opens a choice. Press Up from the first item to change the order.";
  if (hubPage === 3) return "Today shows your watch face stats. The demo uses local time and sample readings. Back returns to the menu.";
  if (hubPage === 4) return hubStarted !== null ? "Start or Back pauses the stopwatch. No activity is recorded." :
    "Start runs the stopwatch. Down resets a paused time. Back returns to the menu.";
  if (hubPage === 5) return "Highlight the item to move and press Start. Back keeps your existing order.";
  if (hubPage === 6) return "Move this item with Up and Down. Start saves the new order. Back cancels the move.";
  if (hubList.length === 0) return "The list is empty. Back returns to the main menu. On a watch, sync saved items from Garmin Connect.";
  return "Press Start on a sample item to preview the Garmin handoff. Back returns to the same menu row.";
}
function hubDraw(dc) {
  let label;
  if (hubOverlay === "confirm") {
    label = "Open " + hubList[hubIndex] + " in Garmin?";
    hubMessage(dc,"OPEN IN GARMIN?",hubList[hubIndex],"START   Yes    BACK   No");
  } else if (hubOverlay === "done") {
    label = "Demo. Garmin takes over";
    hubMessage(dc,"DEMO","Over to Garmin","START   Reopen");
  } else if (hubOverlay === "exit") {
    label = "Ridge Hub closed";
    hubMessage(dc,"DEMO","Hub closed","START   Reopen");
  } else {
    hubRender(dc);
    if (hubError) label = hubError;
    else if (hubPage === 3) label = "Today, 8,240 steps, 68 bpm, battery 84%";
    else if (hubPage === 4) label = "Stopwatch, " + Math.floor(hubDuration()/1000)+" seconds, "+(hubStarted===null ? "stopped" : "running");
    else label = ["Ridge Hub","Workouts","Courses","","","Choose item","Move item"][hubPage] + ", " +
      (hubLabel(hubPage === 0 ? hubHome : hubIndex) || "No saved items");
  }
  screenCanvas.setAttribute("aria-label",label);
}
