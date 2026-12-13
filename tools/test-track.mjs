// Logic harness for the watch sources. The functional state machine runs as-is.
// Garmin runtime APIs below are deterministic fakes, not an emulator or FIT writer.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const source = name => read("track/source/" + name + ".mc");
const device = source("GpsApp").slice(source("GpsApp").indexOf("var trFit;"))
    .replace(/:(sport|name) =>/g, "$1:");
const sync = source("Sync").replace(/^using .+;$/gm, "")
    .replace(/ as Lang.Array[^=\n]*/g, " ").replaceAll(" => ", " : ")
    .replace(/class RidgeGpsTx[^]*?\n}/, "function RidgeGpsTx(ticket) { this.ticket = ticket; }")
    .replace(/(\w+|result\[.+?\]) instanceof Lang\.(\w+)/g, "is$2($1)")
    .replaceAll("id.length()", "id.length").replaceAll("data.size()", "data.length");
const view = source("Screen").replace(/^using .+;$/gm, "");
const art = read("shared/source/Ridge.mc").replace(/^using .+;$/gm, "")
    .replace(" as Toybox.Lang.Array", "");

function watch(values = {}) {
    const ctx = { values, calls: [], sent: [], now: 1800000000, connected:true, store:true,
        gps:true, hr:127, meters:552.6, steps:1090, active:false, fail:"", ms:10000 };
    const make = `
        Number.prototype.toNumber = function() { return Math.trunc(this); };
        Number.prototype.format = function(fmt) {return fmt === "%02d" ? this.toString().padStart(2,"0") : this.toFixed(2);};
        String.prototype.equals = function(rhs) { return this.toString() === rhs; };
        Array.prototype.size = function() { return this.length; };
        Array.prototype.add = function(it) { this.push(it); };
        Array.prototype.remove = function(it) { this.splice(this.indexOf(it),1); };
        const isArray = Array.isArray, isString = x => typeof x === "string";
        const isDictionary = x => x && typeof x === "object" && !isArray(x);
        const isLong = x => false, isNumber = Number.isInteger;
        const trNow = () => now, trBuzz = () => calls.push("buzz"), trExit = () => calls.push("exit");
        const trGps = on => {calls.push(on ? "gps" : "off"); return !on || gps;};
        const Application = { Storage:{
            setValue(key, val) {if(!store) throw Error("no space");values[key]=JSON.stringify(val);},
            getValue(key) {return values[key]?JSON.parse(values[key]):null;}
        }};
        const System = {UNIT_METRIC:0,getTimer:()=>now*1000,getDeviceSettings:()=>({phoneConnected:connected,distanceUnits:1})};
        const Activity = {SPORT_RUNNING:1,SPORT_WALKING:2,getActivityInfo:()=>({timerTime:ms,elapsedDistance:meters,currentHeartRate:hr,currentSpeed:3.2})};
        const ActivityMonitor = {getInfo:()=>({steps})};
        const ActivityRecording = {createSession(opts){
            calls.push(opts.sport);
            return {
                start(){calls.push("start"); return active=fail!=="start";},
                isRecording(){return active;},
                stop(){calls.push("stop"); if(fail==="stop")return false; active=false;return true;},
                save(){calls.push("save"); return fail!=="save";},
                discard(){calls.push("discard"); return fail!=="discard";},
                addLap(){calls.push("lap"); return fail!=="lap";}
            }
        }};
        const Communications = {transmit(msg, opt, cb){sent.push(msg);if(fail!=="timeout")trSent(cb.ticket,fail!=="tx");}};
        const Graphics = {COLOR_TRANSPARENT:-1,FONT_XTINY:13,FONT_TINY:17,FONT_SMALL:19,FONT_MEDIUM:22,
            FONT_LARGE:24,FONT_NUMBER_MEDIUM:34,FONT_NUMBER_MILD:28,TEXT_JUSTIFY_CENTER:1,TEXT_JUSTIFY_VCENTER:4};
        ${device}
        ${sync}
        ${source("Session")}
        ${art}
        ${view}
        trRestore();
    `;
    runInNewContext(make, ctx);
    let seq = 0;
    ctx.send = (cmd, extra = {}) => ctx.trReceive({v:1, id:"s1", cmd, ts:ctx.now, seq:++seq, sport:"walk", minutes:10,...extra});
    ctx.tick = (advance=1) => {ctx.now+=advance;ctx.trRefreshFix();ctx.trSample();ctx.trPump();};
    ctx.ready = () => {ctx.send("prepare");ctx.trFixChanged(true);};
    return ctx;
}

test("GPS gating, stale commands, unknown ids and duplicate laps", () => {
    const w = watch();
    w.send("prepare", {ts:w.now-121});
    w.send("prepare", {sport:"swim"});
    w.send("start");
    assert.equal(w.trPhase,"idle");
    w.send("prepare");
    w.send("start");
    w.tick(4);
    w.trFixChanged(true);
    w.send("start",{ts:w.now-3});
    w.send("start",{id:"another"});
    assert.equal(w.trPhase,"ready");
    w.tick(9);
    w.send("start");
    assert.equal(w.trPhase,"seeking");
    assert.ok(!w.calls.includes("start"));
    w.trFixChanged(true);
    w.send("start");
    assert.equal(w.trPhase,"recording");
    w.send("lap");
    w.send("lap",{seq:w.trSeq});
    w.send("lap",{id:"different"});
    w.send("pause",{ts:w.now-31});
    w.send("prepare",{id:"s2"});
    w.send("finish");
    w.send("cancel");
    assert.equal(w.trPhase,"recording");
    assert.equal(w.trLaps,1);
    assert.equal(w.trId,"s1");
    assert.ok(w.calls.includes(2));
});

test("manual disconnected recording, saved result survives app close until acknowledged", () => {
    const w = watch();
    w.connected=false;
    w.trKey(2);
    w.trFixChanged(true);
    w.trKey(2);
    w.tick();
    w.trKey(3);
    w.trKey(2);
    w.trKey(3);
    w.trKey(2);
    w.tick();
    assert.equal(w.trPhase,"saved");
    assert.equal(w.sent.length,0);
    assert.ok(w.calls.includes(1));
    const b = watch(w.values);
    b.send("status");
    b.tick();
    assert.equal(b.sent[0].steps,1090);
    b.tick();
    const result=b.sent[1];
    assert.equal(result.status,"saved");
    assert.equal(result.sport,"run");
    assert.equal(result.id,"g1800000000");
    assert.equal(result.meters,553);
    assert.equal(result.hr,127);
    assert.equal(result.seconds,10);
    assert.equal(result.laps,1);
    assert.equal(result.steps,undefined);
    b.send("ack",{id:"wrong"});
    assert.equal(b.trOutbox.length,1);
    b.send("ack",{id:result.id});
    const c=watch(b.values);
    assert.equal(c.trOutbox.length,0);
    c.send("prepare",{id:result.id});
    assert.equal(c.trPhase,"idle");
});

test("pause, resume, loss of GPS, final save failure and retry", () => {
    const w=watch();
    w.ready();
    w.send("start");
    w.tick();
    w.send("pause");
    w.send("cancel");
    w.tick(9);
    w.send("resume");
    assert.equal(w.trPhase,"paused");
    w.trFixChanged(true);
    w.send("resume");
    w.hr=null;
    w.ms=600000;
    w.tick();
    assert.equal(w.trHr,0);
    assert.equal(w.trGoalReached,true);
    assert.equal(w.trPhase,"recording");
    w.send("pause");
    w.fail="save";
    w.send("finish");
    assert.equal(w.trPhase,"paused");
    assert.equal(w.trOutbox.length,0);
    w.fail="";
    w.send("finish");
    assert.equal(w.trPhase,"saved");
    w.send("finish");
    assert.equal(w.trOutbox.length,1);
    assert.equal(w.calls.filter(x=>x==="save").length,2);
});

test("phone cannot discard, local destructive confirmation can be cancelled", () => {
    const w=watch();
    w.ready();
    w.trKey(2);
    w.trKey(2);
    w.trKey(1);
    w.send("finish");
    w.send("discard");
    assert.ok(!w.calls.includes("discard"));
    w.trKey(3);
    assert.equal(w.trChoice,"");
    w.trKey(1);
    w.trKey(2);
    assert.equal(w.trPhase,"cancelled");
    assert.equal(w.trOutbox.length,0);
    assert.ok(w.calls.includes("discard"));
});

test("failed hardware operations never announce unconfirmed transitions", () => {
    const w=watch();
    w.gps=false;
    w.send("prepare");
    assert.equal(w.trPhase,"error");
    w.gps=true;
    w.trKey(2);
    w.trFixChanged(true);
    w.fail="start";
    w.send("start");
    assert.equal(w.trPhase,"ready");
    w.send("cancel");
    assert.equal(w.trPhase,"cancelled");
    w.send("prepare",{id:"s2",sport:"run"});
    w.trFixChanged(true);
    w.fail="stop";
    w.trKey(2);
    w.trKey(2);
    assert.equal(w.trPhase,"recording");
    w.fail="lap";
    w.trKey(3);
    assert.equal(w.trLaps,0);
    w.active=false;
    w.tick();
    assert.equal(w.trPhase,"paused");
    w.store=false;
    w.trShutdown();
    assert.equal(w.trOutbox.length,1);
    assert.equal(w.trDurable,false);
    assert.equal(w.trPhase,"saved");
});

test("malformed input, hanging Bluetooth listener and a missing step reading", () => {
    const w=watch();
    for(const input of [null,42,true,{},[],{v:1,cmd:"prepare"}, {v:1,cmd:44}, {v:"1",cmd:"status"}]) w.trReceive(input);
    w.steps=null;
    w.fail="timeout";
    w.tick();
    assert.equal(w.sent[0].steps,undefined);
    w.ready();
    w.tick(2);
    assert.equal(w.sent.length,1);
    w.fail="";
    w.tick(15);
    assert.equal(w.sent.length,2);
    assert.equal(w.sent[1].status,"seeking");
    w.trSent(1,false);
    assert.equal(w.trRetryAfter,0);
    w.trFixChanged(true);
    w.send("start");
    w.trShutdown();
    assert.equal(w.trPhase,"saved");
    assert.equal(w.trOutbox.length,1);
});

test("all 240px screens draw within a round panel using estimated FR245M font metrics",()=>{
    const w=watch();
    let count=0;
    // Conservative upper bounds for the built-in Roboto face. This catches
    // gross clipping and overlapping rows, not pixel-for-pixel font differences.
    const dc = {
        setColor(){}, clear(){}, fillRoundedRectangle(){}, fillPolygon(){}, fillCircle(){}, fillRectangle(){},
        getTextWidthInPixels(label,font) {
            return [...label].reduce((a,c)=>a+font*(" i.lI:".includes(c)?0.30:"WM".includes(c)?0.90:0.59),0);
        },
        drawText(x,y,f,label){
            const left = Math.abs(x-120) + this.getTextWidthInPixels(label,f)/2;
            const top = Math.abs(y-120) + f/2;
            assert.ok(Math.hypot(left,top)<=120,label+" clips at "+x+","+y);
            count++;
        }
    };
    const show=()=>w.trDraw(dc);
    show();w.trKey(1);show();w.trKey(2);show();w.trFixChanged(true);show();w.trKey(2);
    w.tick();show();w.trKey(0);show();assert.equal(w.trShowPace,true);
    assert.equal(w.trSpeed,3.2);w.trSpeed=0;show();w.trKey(1);w.ms=9000000;w.meters=99500;w.tick();show();w.trKey(2);show();
    w.trKey(1);show();w.trKey(3);w.trKey(3);show();w.trKey(2);show();
    assert.ok(count>32);
});

// Exercise both production endpoints. Only the browser and the Java/BLE transport
// are stand-ins. Queue commands so no reply can arrive in the middle of post().
function pair(w=watch(), disk=new Map()) {
    const queue=[], log=[];
    const phone={
        Date:class extends Date {static now(){return w.now*1000;}},
        RidgeNative:{send(json){const msg=JSON.parse(json);log.push(msg);queue.push(msg);}},
        localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)},
        document:{querySelector:()=>null,getElementById:()=>({})},
        confirm:()=>true,setTimeout(){},clearTimeout(){}
    };
    const asset=name=>read("android/app/src/main/assets/"+name+".js");
    runInNewContext("window=globalThis;\n"+asset("core")+"\n"+asset("track"),phone);
    const {R,Track}=phone;
    R.draw=()=>{};
    R.go=R.show;
    R.recap=id=>{phone.recap=id;R.go("recap");};
    const connect=connected=>{
        w.connected=connected;
        Track.receive({target:"watch",status:"connection",connected});
    };
    function flush(){
        for(const msg of queue.splice(0)){
            assert.equal(msg.target,"watch");
            if(msg.cmd==="ack"){
                const saved=JSON.parse(disk.get("ridge.local.v1"));
                assert.ok(saved.activities.some(a=>a.id===msg.id),"persist before ACK");
            }
            w.trReceive(msg);
        }
    }
    function tick(seconds=1){
        flush();w.tick(seconds);
        for(const msg of w.sent.splice(0))Track.receive({...msg,target:"watch"});
        Track.tick();
    }
    connect(true);tick();
    return {w,R,Track,disk,phone,log,connect,flush,tick};
}

test("Android → watch GPS → Android recap, saved before ACK and deduplicated",()=>{
    const {w,R,Track,phone,log,tick,flush}=pair();
    R.show("run");
    Track.action("gps:target","30");Track.action("gps:watch");
    assert.equal(Track.active.status,"waiting");
    tick();
    assert.equal(Track.active.status,"seeking");
    assert.equal(w.trMinutes,30);
    assert.equal(R.day().steps,w.steps);
    w.trFixChanged(true);tick();
    assert.match(Track.render("live"),/gps:start/);
    Track.action("gps:start");
    assert.equal(Track.active.status,"ready");
    tick();
    assert.equal(Track.active.status,"recording");
    assert.equal(Track.active.hr,w.hr);
    for(const action of ["lap","pause","resume","pause","finish"]){
        assert.match(Track.render("live"),new RegExp("gps:"+action));
        Track.action("gps:"+action);tick();
    }
    const saved=w.trOutbox[0];
    assert.equal(Track.active,null);
    assert.equal(phone.recap,saved.id);
    assert.equal(R.activities()[0].laps,1);
    assert.equal(R.activities()[0].meters,saved.meters);
    assert.equal(log.at(-1).cmd,"ack");
    flush();
    assert.equal(w.trOutbox.length,0);
    Track.receive({...saved,target:"watch"});
    assert.equal(R.activities().length,1);
    assert.equal(log.at(-1).id,saved.id);
});

test("offline watch save survives both restarts, replays on connection and waits for storage",()=>{
    const a=pair();
    a.R.show("walk");a.Track.action("gps:watch");a.tick();
    a.w.trFixChanged(true);a.w.trKey(2);a.tick();
    a.connect(false);a.tick(20);
    assert.match(a.Track.render("live"),/Updates paused/);
    a.w.trKey(2);a.w.trKey(3);a.w.trKey(2);a.tick();
    assert.equal(a.R.activities().length,0);
    const b=pair(watch(a.w.values),a.disk);
    const store=b.phone.localStorage;
    const write=store.setItem;
    store.setItem=()=>{throw Error("full");};
    b.tick();
    assert.equal(b.w.trOutbox.length,1);
    assert.ok(!b.log.some(m=>m.cmd==="ack"));
    store.setItem=write;
    b.Track.action("gps:sync");b.tick();b.tick();b.flush();
    assert.equal(b.w.trOutbox.length,0);
    assert.equal(b.R.activities().length,1);
    assert.equal(b.R.activities()[0].sport,"walk");
    assert.equal(b.Track.active,null);
});
