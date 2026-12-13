"use strict";
// The device uses Garmin fonts. Match their approximate cap heights in the preview.
const Graphics = {
  COLOR_TRANSPARENT: -1, TEXT_JUSTIFY_CENTER: 1, TEXT_JUSTIFY_VCENTER: 2,
  FONT_XTINY: 13, FONT_TINY: 17, FONT_SMALL: 19, FONT_MEDIUM: 22
};
const $ = id => document.getElementById(id);
const screenCanvas = $("screen");
const ctx = screenCanvas.getContext("2d");
const controls = document.forms[0];
const color = n => "#" + n.toString(16).padStart(6,"0");
const dc = {
  setColor(n) { ctx.fillStyle = ctx.strokeStyle = color(n); },
  clear() { ctx.save(); ctx.fillStyle = "black"; ctx.fillRect(0,0,240,240); ctx.restore(); },
  fillCircle(x,y,r) { ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill(); },
  fillRectangle(x,y,w,h) { ctx.fillRect(x,y,w,h); },
  fillPolygon(points) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x+.5,y+.5);
    ctx.closePath(); ctx.fill();
  },
  setPenWidth(w) { ctx.lineWidth = w; },
  drawLine(x,y,u,v) { ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke(); },
  getTextWidthInPixels(label,font) {
    ctx.font = 'bold '+font+'px "Arial",sans-serif';
    return ctx.measureText(label).width * .85;
  },
  drawText(x,y,font,label) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(.85,1);
    ctx.textBaseline = "middle"; ctx.textAlign = "center";
    ctx.font = 'bold '+font+'px "Arial",sans-serif';
    ctx.fillText(label,0,1); ctx.restore();
  }
};
const samples = {
  trail:[8,42,84,"68",8240], goal:[18,56,52,"84",11580],
  low:[21,19,9,"72",5320], off:[7,5,100,"--",0], now:[0,0,84,"68",8240]
};
const runs = {
  steady:[308,5170,"26:45","151"], fast:[232,6430,"32:08","172"],
  stop:[null,12020,"1:02:38","129"], start:[null,null,"00:00","--"]
};
const pad = n => String(n).padStart(2,"0");
function watchTime(d) {
  return {hour:d.getHours(), min:d.getMinutes(), day_of_week:d.getDay()+1, day:d.getDate(), month:d.getMonth()+1};
}
const values = controls.elements;
const pushers = document.querySelectorAll("button.pusher");
const menuButtons = document.querySelectorAll("button[data-key]");
const menuScope = $("scope").textContent;
function explain(text) {
  if ($("explanation").textContent !== text) $("explanation").textContent = text;
}
let displayedMode;
function draw() {
  const mode = values.mode.value;
  if (mode !== displayedMode) {
    for (const id of ["menu","face","run"]) $(id).hidden = mode !== id;
    for (const button of pushers) button.disabled = mode !== "menu";
    $("scope").textContent = mode === "menu" ? menuScope : "Offline preview with sample data. Changes stay here.";
    displayedMode = mode;
  }
  if (mode === "menu") {
    hubDraw(dc);
    explain(hubHint());
    return;
  }
  if (mode === "run") {
    const metric = values.units.value === "km";
    const [current,meters,elapsed,heart] = runs[values.session.value];
    const pace = current === null ? null : Math.round(+$("speed").value*(metric ? 1 : 1.609344));
    const distance = meters === null ? "--" : (meters/(metric ? 1000 : 1609.344)).toFixed(2);
    const unit = metric ? "km" : "mi";
    const paceLabel = pace === null ? "--:--" : Math.floor(pace/60)+":"+pad(pace%60);
    $("speed").disabled = current === null;
    $("pace").textContent = paceLabel+" / "+unit;
    ridgeRun(dc,pace,metric,distance,elapsed,heart,metric);
    screenCanvas.setAttribute("aria-label","Elapsed "+elapsed+", pace "+paceLabel+" per "+unit+", heart rate "+heart+", distance "+distance+" "+unit);
    explain("Timer above, pace in the middle, heart rate and distance below. Use a single full-screen field to see all four.");
  } else {
    const scene = values.scene.value;
    const [hour,minute,battery,hr] = samples[scene];
    const date = scene === "now" ? new Date() : new Date(2026,11,12,hour,minute);
    const steps = +$("steps").value;
    const is24 = values.format.value === "24";
    $("amount").textContent = steps.toLocaleString("en-US");
    ridgeFace(dc,watchTime(date),is24,battery,steps,10000,hr,+values.theme.value);
    screenCanvas.setAttribute("aria-label",date.toLocaleTimeString([], {hour:"numeric",minute:"2-digit",hour12:!is24})+
      ", battery "+battery+"%, "+steps+" steps, heart rate "+hr);
    explain("The lower arc tracks a 10,000-step goal. The heart shows the latest reading from the past 10 minutes.");
  }
}
function resetDemo() {
  hubReset(values.library.value === "empty");
  draw();
}
let release;
function pressMenu(code) {
  hubPress(code);
  draw();
  clearTimeout(release);
  for (const button of menuButtons) button.classList.toggle("pressed", +button.dataset.key === code);
  release = setTimeout(() => {
    for (const button of menuButtons) button.classList.remove("pressed");
  }, 130);
}
// After a pointer click, return shortcuts to the watch. Tab and Enter retain native button behavior.
function focusWatch(event) {
  if (event.detail > 0) screenCanvas.focus({preventScroll:true});
}
for (const button of menuButtons) {
  button.addEventListener("click", event => {
    pressMenu(+button.dataset.key);
    focusWatch(event);
  });
}
$("reset").addEventListener("click", event => {
  resetDemo();
  focusWatch(event);
});
document.querySelector('input[value="menu"]').addEventListener("click",focusWatch);
const shortcuts = {ArrowUp:0, ArrowDown:1, Enter:2, Escape:3};
document.addEventListener("keydown", event => {
  if (values.mode.value !== "menu" || event.defaultPrevented || event.isComposing ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (event.target.matches("input,select,textarea") ||
      (event.key === "Enter" && event.target.matches("button"))) return;
  const code = shortcuts[event.key];
  if (typeof code !== "number") return;
  event.preventDefault();
  if (!event.repeat || code < 2) pressMenu(code);
});
controls.addEventListener("input",event => {
  if (event.target.id === "library") return resetDemo();
  if (event.target.id === "scene") $("steps").value = samples[event.target.value][4];
  if (event.target.id === "session") $("speed").value = runs[event.target.value][0] ?? 308;
  draw();
});
draw();
setInterval(() => {
  if (values.mode.value === "menu" || (values.mode.value === "face" && values.scene.value === "now")) draw();
},1000);
