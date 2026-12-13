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
