package app.ridge.fitness;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.HashMap;
import java.util.Calendar;
import java.util.Arrays;
import org.json.JSONObject;

/** Run with am instrument on a fresh, disposable Android emulator only. Does not ship in Ridge.apk. */
public final class RidgeSmoke extends Instrumentation {
    private WebView browser;
    private Bundle args;

    @Override public void onCreate(Bundle arguments) { args=arguments; start(); }
    private static void require(boolean condition,String message) {
        if (!condition) throw new AssertionError(message);
    }
    private WebView find(View v) {
        if (v instanceof WebView w) return w;
        if (v instanceof ViewGroup group) for (int i=0;i<group.getChildCount();i++) {
            WebView w=find(group.getChildAt(i));
            if (w!=null) return w;
        }
        return null;
    }
    private String js(String expression) throws Exception {
        AtomicReference<String> output=new AtomicReference<>();
        CountDownLatch signal=new CountDownLatch(1);
        runOnMainSync(()->browser.evaluateJavascript(expression, s->{output.set(s); signal.countDown();}));
        require(signal.await(6,TimeUnit.SECONDS),"WebView callback timed out");
        return output.get();
    }
    private void waitFor(String expression,int seconds) throws Exception {
        long deadline=SystemClock.elapsedRealtime()+seconds*1000L;
        do {
            if ("true".equals(js("!!("+expression+")"))) return;
            SystemClock.sleep(250);
        } while (SystemClock.elapsedRealtime()<deadline);
        throw new AssertionError("Failed "+expression+"; screen "+js("document.body?.innerText?.slice(0,260)"));
    }
    private void trackMath() {
        Track t=new Track(0,0,0);
        t.begin(10);
        require(!t.accept(20,20,40,1,101,-1),"Poor GPS fix accepted");
        require(t.accept(2000,2000,40,1,4,0),"First location missing");
        require(!t.accept(3000,3000,40.2,1,4,3),"Teleport accepted");
        require(t.accept(4000,4000,40.00005,1,4,3),"Movement rejected");
        t.lap();
        t.pause(4510);
        require(t.elapsed(8010)==4500 && t.laps()==1 && t.meters()==6,"Paused clock / distance");
        t.begin(9010);
        require(t.accept(9200,9200,41,1,4,4) && t.meters()==6,"Distance counted while paused");
        require(t.elapsed(10010)==5500,"Resumed timer");
        HashMap<String,Object> wire=new HashMap<>();
        wire.put("v",1);
        wire.put("status","saved");
        wire.put("steps",555);
        wire.put("sport","walk");
        require(Bridge.watchEvent(wire)==null,"Missing ID accepted");
        wire.put("id","g123");
        JSONObject message=Bridge.watchEvent(wire);
        require(message!=null && message.optInt("steps")==555 && message.optString("target").equals("watch"),
            "Incoming Garmin dictionary");
        require(!Bridge.validCommand(Bridge.json("cmd","start","id","<tag>")),"Invalid ID accepted");
    }
    private void healthAndReminders(MainActivity activity,Bundle result) throws Exception {
        // Optional test for a disposable emulator preloaded with a synthetic fixture.
        Intent rationale=new Intent("android.intent.action.VIEW_PERMISSION_USAGE")
            .addCategory("android.intent.category.HEALTH_PERMISSIONS").setPackage(activity.getPackageName());
        require(rationale.resolveActivity(activity.getPackageManager())!=null,"No Health Connect rationale activity");
        runOnMainSync(()->activity.onNewIntent(rationale));
        waitFor("R.screen==='privacy' && document.body.innerText.includes('Health Connect')",4);
        js("window.testEvents=[];window.listener=window.ridgeEvent;window.ridgeEvent=m=>{if(m.target==='habits')testEvents.push(m);listener(m)}");
        js("R.state.health=true;R.send({target:'habits',cmd:'health',enabled:true,request:false})");
        SystemClock.sleep(2500);
        result.putString("callbacks",js("JSON.stringify(testEvents)"));
        waitFor("testEvents.some(m=>m.steps===738) && testEvents.some(m=>m.sleep?.minutes===470)",2);
        result.putString("health","PASS: rationale, 738 steps, 7h50m after excluding 10m awake");
        js("window.testEvents=[]");
        runOnMainSync(()->new Habits(activity).onResume());
        waitFor("testEvents.some(m=>m.allowed===true) && testEvents.some(m=>m.sleep?.minutes===470)",10);
        Calendar now=Calendar.getInstance();
        int minute=now.get(Calendar.HOUR_OF_DAY)*60+now.get(Calendar.MINUTE);
        js("R.send({target:'habits',cmd:'schedule',items:[{minute:"+minute+",title:'Ridge notification test'}]})");
        SystemClock.sleep(300);
        require(activity.getSharedPreferences("ridge.habits",Context.MODE_PRIVATE).getString("items","").contains("notification test"),"Schedule not persisted");
        runOnMainSync(()->new Habits.Alarm().onReceive(activity,new Intent("app.ridge.fitness.REMIND").putExtra("slot",0)));
        SystemClock.sleep(800);
        NotificationManager manager=activity.getSystemService(NotificationManager.class);
        boolean active=Arrays.stream(manager.getActiveNotifications()).anyMatch(n->n.getId()==4100);
        require(active,"Reminder notification not delivered");
        manager.cancel(4100);
        js("R.send({target:'habits',cmd:'schedule',items:[]});R.state.health=false;R.send({target:'habits',cmd:'health',enabled:false})");
        result.putString("notification","PASS: permissions, schedule storage, receiver and active notification");
    }
    @Override public void onStart() {
        Bundle result=new Bundle();
        try {
            require("ranchu".equals(Build.HARDWARE),"This test requires a disposable emulator");
            trackMath();
            Activity activity=startActivitySync(new Intent(getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            runOnMainSync(()->browser=find(activity.getWindow().getDecorView()));
            waitFor("window.R && R.native() && document.querySelector('#app') && document.fonts.status==='loaded'",15);
            require("true".equals(js("location.origin==='https://appassets.androidplatform.net'")),"Unexpected origin");
            require("true".equals(js("document.styleSheets.length>0 && !window.frames.length")),"Stylesheet failed");
            if ("yes".equals(args.getString("healthFixture"))) {
                waitFor("window.Track && window.Day && window.ridgeEvent && R.go",8);
                healthAndReminders((MainActivity)activity,result);
            } else if (!"yes".equals(args.getString("assetsOnly"))) {
                waitFor("window.Track && window.Day && window.ridgeEvent && R.go && document.body.innerText.length>30",8);
                result.putString("first",js("R.screen"));
                js("R.go('run')");
                waitFor("R.screen==='run' && document.body.innerText.includes('Start on phone')",4);
                js("Track.action('gps:phone')");
                waitFor("Track.active?.status==='recording'",30);
                waitFor("Track.active?.meters>1 && Track.active?.seconds>=2",18);
                js("Track.action('gps:lap')");
                waitFor("Track.active?.laps===1",5);
                js("Track.action('gps:pause')");
                waitFor("Track.active?.status==='paused'",5);
                js("Track.action('gps:resume')");
                waitFor("Track.active?.status==='recording'",14);
                js("Track.action('gps:pause')");
                waitFor("Track.active?.status==='paused'",5);
                js("R.send({...Track.active,cmd:'finish',target:'phone'})");
                waitFor("!Track.active && R.state.activities.some(a=>a.source==='phone' && a.hasRoute)",6);
                waitFor("localStorage.length>=2",4);
                SystemClock.sleep(250);
                require(Bridge.store(activity).getAll().isEmpty(),"Unacknowledged phone session");
                require(activity.getSharedPreferences("ridge.gps.active",0).getAll().isEmpty(),"Stale GPS checkpoint");
                result.putString("record","fix, distance, lap, pause, resume, pause, save, local route");
            }
            result.putString("ridge","PASS");
            finish(Activity.RESULT_OK,result);
        } catch (Throwable failure) {
            result.putString("failure",failure.toString());
            finish(Activity.RESULT_CANCELED,result);
        }
    }
}
