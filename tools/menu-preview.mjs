// Preserve the native navigation logic and geometry. Only the OS hooks are mocked.
import {readFileSync,writeFileSync} from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const read = name => readFileSync(new URL(name,import.meta.url),"utf8").replaceAll("\r","");
const src = ["Navigation","HubScreen"].map(name => read("../menu/source/"+name+".mc")).join("\n")
  .replace(/^using Toybox\.\w+;\n/gm,"")
  .replaceAll(" as Toybox.Lang.Array","")
  .replaceAll(".toNumber()","")
  .replaceAll(".length()",".length")
  .replaceAll(".size()",".length")
  .replace("function hubDraw(dc)","function hubRender(dc)")
  .replace("function hubPress(key)","function hubAction(key)");
const js = "// Generated from the native menu and tools/menu-demo.js by tools/menu-preview.mjs\n" + src + "\n" + read("menu-demo.js");
let now = 0;
const m = vm.createContext({performance:{now:()=>now}});
vm.runInContext(js,m);
const press = (...keys) => keys.forEach(k=>m.hubPress(k));
const check = (page,cursor) => {
  assert.equal(m.hubPage,page);
  assert.equal(page===0?m.hubHome:m.hubIndex,cursor);
};
assert.ok(!m.hubValidOrder([1,2,2,4]) && !m.hubValidOrder([4,2,3]));
press(0); check(0,4);
press(2,1,2,0,3); check(5,1);
assert.deepEqual([...m.hubOrder],[1,2,3,4]);
press(2,0,2); check(0,0);
assert.deepEqual([...m.hubOrder],[2,1,3,4]);
press(2,0); check(2,2);
press(2); assert.match(m.hubHint(),/Simulated/);
press(3); check(2,2);
press(3,3,2); check(0,0);
assert.equal(m.hubLabel(0),"Courses");
press(1,2,2,2); assert.match(m.hubHint(),/takes over/);
press(2,1,1,2); check(3,0);
press(3,1,2,2); now = 2350; press(2);
assert.equal(m.hubDuration(),2350);
now = 7300; press(2); now += 800; press(3);
assert.equal(m.hubDuration(),3150);
press(1); assert.equal(m.hubDuration(),0);
press(3); check(0,3);
m.hubReset(true); press(2,1,0); check(1,0);
assert.match(m.hubHint(),/empty/); press(3); check(0,0);
m.hubRead = () => null;
press(2); assert.equal(m.hubError,"Cannot read list");
press(3); assert.equal(m.hubError,null);
m.hubRead = () => ["Only"]; m.hubOpen = () => false;
press(2,1,2); assert.equal(m.hubError,"Cannot open");
press(3,3,0,2,2,1); m.hubSave = () => false; press(2);
assert.equal(m.hubError,"Cannot save");
assert.deepEqual([...m.hubOrder],[1,2,3,4]);
if (process.argv.includes("--check")) {
  assert.equal(read("../preview/menu.js"),js,"Run node tools/menu-preview.mjs");
} else {
  writeFileSync(new URL("../preview/menu.js",import.meta.url),js);
}
console.log("Menu navigation, editing, persistence hooks, stopwatch, handoff, empty and error states passed.");
