package app.ridge.fitness;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.lang.ref.WeakReference;
import java.util.Locale;

/** Only the user-initiated phone recorder uses Android location. No cloud transport or background-location grant. */
public final class GpsService extends Service implements LocationListener {
    private static final String CHANNEL="ridge.gps", CACHE="ridge.gps.active", SLOT="checkpoint";
    private static final int NOTIFICATION=2401, MAX_POINTS=2000;
    // All entry points and callbacks run on the main looper.
    private static WeakReference<MainActivity> client=new WeakReference<>(null);
    private static GpsService running;
    private String id, sport, status;
    private int minutes, lastStored=-1, lastPoint;
    private long waitSince;
    private Track track;
    private JSONArray route;
    private LocationManager gps;
    private boolean resumed;
    private final Handler timer=new Handler(Looper.getMainLooper());

    static void attach(MainActivity activity) {
        client=new WeakReference<>(activity);
        if (running!=null && running.id!=null) {
            activity.emit(running.snapshot(true));
            return;
        }
        JSONObject recovered=checkpoint(activity);
        if (recovered!=null) {
            activity.emit(recovered);
        } else {
            activity.emit(Bridge.json("v",1,"target","phone","status","idle","ts",Bridge.now()));
        }
    }
    static void detach(MainActivity activity) {
        if (client.get()==activity) client.clear();
    }
    private static void emit(JSONObject event) {
        MainActivity target=client.get();
        if (target!=null) target.emit(event);
    }
    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(CACHE,Context.MODE_PRIVATE);
    }
    private static JSONObject checkpoint(Context context) {
        String raw=prefs(context).getString(SLOT,null);
        if (raw==null) return null;
        try {
            JSONObject data=new JSONObject(raw);
            data.put("status","paused");
            data.put("ts",Bridge.now());
            data.put("detail","Recording interrupted. Resume or save your last checkpoint.");
            return data;
        } catch (JSONException unreadable) { return null; }
    }
    static void submit(MainActivity activity,JSONObject message) {
        String cmd=message.optString("cmd"), id=message.optString("id");
        if (running!=null && running.id!=null) {
            running.command(cmd,id);
            return;
        }
        JSONObject saved=checkpoint(activity);
        if (saved!=null) {
            if (!saved.optString("id").equals(id)) { emit(saved); return; }
            if (cmd.equals("finish")) {
                try {
                    saved.put("status","saved");
                    saved.remove("detail");
                    Bridge.stash(activity,saved);
                    prefs(activity).edit().remove(SLOT).apply();
                    emit(saved);
                } catch (JSONException ignored) {}
                return;
            }
            if (!cmd.equals("resume")) { emit(saved); return; }
        } else if (cmd.equals("cancel")) {
            emit(Bridge.json("target","phone","v",1,"id",id,"status","cancelled","ts",Bridge.now()));
            return;
        } else if (!cmd.equals("start") && !cmd.equals("prepare")) {
            attach(activity);
            return;
        }
        try {
            activity.startForegroundService(new Intent(activity,GpsService.class)
                .putExtra("id",id).putExtra("sport",message.optString("sport"))
                .putExtra("minutes",message.optInt("minutes")));
        } catch (RuntimeException blocked) {
            emit(error(id,"Could not start phone GPS. Keep Ridge open and check precise location access."));
        }
    }

    private static JSONObject error(String id, String detail) {
        return Bridge.json("v",1,"target","phone","id",id,"status","error","detail",detail,"ts",Bridge.now());
    }
    @Override public IBinder onBind(Intent intent) { return null; }
    @Override public void onCreate() {
        super.onCreate();
        gps=getSystemService(LocationManager.class);
        getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel(CHANNEL,"Outdoor recordings",NotificationManager.IMPORTANCE_LOW));
    }

    @Override public int onStartCommand(Intent intent,int flags,int startId) {
        if (intent==null || intent.getStringExtra("id")==null) { stopSelf(); return START_NOT_STICKY; }
        if (id!=null) { emit(snapshot(true)); return START_NOT_STICKY; }
        running=this;
        id=intent.getStringExtra("id");
        JSONObject prior=checkpoint(this);
        boolean recover=prior!=null && prior.optString("id").equals(id);
        minutes=recover?prior.optInt("minutes"):intent.getIntExtra("minutes",0);
        sport=recover?prior.optString("sport"):"walk".equals(intent.getStringExtra("sport"))?"walk":"run";
        status="seeking";
        track = recover?new Track(prior.optLong("seconds")*1000L, prior.optDouble("meters",0),prior.optInt("laps")):new Track(0,0,0);
        route = recover?prior.optJSONArray("route"):null;
        if (route==null) route=new JSONArray();
        lastPoint=track.meters();
        resumed=recover;
        try {
            startForeground(NOTIFICATION,notification());
            begin();
            if (id!=null) timer.postDelayed(tick,1000);
        } catch (RuntimeException unavailable) {
            emit(error(id,"Cannot start a location service. Check Ridge location permissions."));
            close();
        }
        return START_NOT_STICKY;
    }
    private long now() { return SystemClock.elapsedRealtime(); }
    private int seconds() { return (int)(track.elapsed(now())/1000L); }
    private Notification notification() {
        PendingIntent open=PendingIntent.getActivity(this,21,new Intent(this,MainActivity.class),
            PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        String title="Ridge • "+("walk".equals(sport)?"Walk":"Run");
        int elapsed=seconds();
        String text="seeking".equals(status)?"Waiting for an accurate GPS fix":
            String.format(Locale.ROOT,"%s  %d:%02d:%02d",track.active()?"Recording":"Paused",elapsed/3600,elapsed/60%60,elapsed%60);
        return new Notification.Builder(this,CHANNEL).setContentTitle(title).setContentText(text)
            .setSmallIcon(R.drawable.ridge_notification).setOngoing(true).setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open).build();
    }
    @SuppressLint("MissingPermission")
    private void begin() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED ||
            gps==null || !gps.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            interrupted("Turn on precise location and GPS to record.");
            return;
        }
        try {
            status="seeking";
            waitSince=now();
            gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,1000,0,this,Looper.getMainLooper());
            publish(true);
        } catch (RuntimeException denied) { interrupted("Phone GPS is unavailable. Check your location settings."); }
    }
    private void stopGps() {
        if (gps!=null) try { gps.removeUpdates(this); } catch (RuntimeException ignored) {}
    }
    private void interrupted(String detail) {
        if (id==null) return;
        if (resumed || track.active()) {
            pause();
            emit(Bridge.notice("phone",detail));
        } else {
            emit(error(id,detail));
            close();
        }
    }
    private void pause() {
        stopGps();
        track.pause(now());
        resumed=true;
        status="paused";
        publish(true);
    }
    private void command(String cmd,String requested) {
        if (!id.equals(requested)) { emit(snapshot(true)); return; }
        switch (cmd) {
            case "pause" -> { if (track.active()) pause(); }
            case "resume" -> { if (status.equals("paused")) begin(); }
            case "lap" -> { if (track.active()) { track.lap(); publish(true); } }
            case "finish" -> {
                if (!status.equals("paused")) { emit(snapshot(false)); return; }
                status="saved";
                JSONObject event=snapshot(true);
                Bridge.stash(this,event);
                prefs(this).edit().remove(SLOT).apply();
                emit(event);
                close();
            }
            case "cancel" -> {
                if (status.equals("seeking")) {
                    if (resumed) { pause(); return; }
                    status="cancelled";
                    emit(snapshot(false));
                    close();
                }
            }
            default -> emit(snapshot(true));
        }
    }

    @Override public void onLocationChanged(Location point) {
        if (id==null || (!status.equals("seeking") && !track.active())) return;
        long current=now(), at=point.getElapsedRealtimeNanos()/1000000L;
        if (at<waitSince || !point.hasAccuracy() || point.getAccuracy()<=0 || point.getAccuracy()>Track.MAX_ACCURACY ||
            current-at>8000 || at-current>1000) return;
        boolean first=!track.active();
        if (first) {
            track.begin(current);
            status="recording";
        }
        if (track.accept(current,at,point.getLatitude(),point.getLongitude(),point.getAccuracy(),
            point.hasSpeed()?point.getSpeed():-1) && (first || track.meters()-lastPoint>=8)) {
            try {
                if (route.length()>=MAX_POINTS) {
                    JSONArray sparse=new JSONArray();
                    for (int i=0;i<route.length();i+=2) sparse.put(route.get(i));
                    route=sparse;
                }
                route.put(new JSONArray().put(round(point.getLatitude())).put(round(point.getLongitude())));
                lastPoint=track.meters();
            } catch (JSONException ignored) {}
        }
        if (first) publish(true);
    }
    private double round(double coordinate) { return Math.round(coordinate*100000d)/100000d; }
    @Override public void onProviderDisabled(String provider) {
        if (!"paused".equals(status)) interrupted("GPS was turned off. Turn it back on before resuming.");
    }
    @Override public void onProviderEnabled(String provider) {}
    @SuppressWarnings("deprecation") @Override public void onStatusChanged(String provider,int code,Bundle extras) {}

    private JSONObject snapshot(boolean includeRoute) {
        return Bridge.json("v",1,"target","phone","id",id,"status",status,"sport",sport,"minutes",minutes,
            "seconds",seconds(),"meters",track.meters(),"hr",0,"laps",track.laps(),"ts",Bridge.now(),
            "route",includeRoute?route:null);
    }
    private void publish(boolean forced) {
        int elapsed=seconds();
        boolean store=forced || elapsed-lastStored>=10;
        JSONObject event=snapshot(store);
        if (store && !"seeking".equals(status)) {
            prefs(this).edit().putString(SLOT,event.toString()).apply();
            lastStored=elapsed;
        }
        emit(event);
        if (forced || (track.active() && elapsed%15==0))
            getSystemService(NotificationManager.class).notify(NOTIFICATION,notification());
    }
    private final Runnable tick=new Runnable() {
        @Override public void run() {
            if (id==null) return;
            if ("seeking".equals(status) && now()-waitSince>180000) interrupted("Couldn't lock GPS. Move outdoors and retry.");
            else if (track.active()) publish(false);
            if (id!=null) timer.postDelayed(this,1000);
        }
    };
    private void close() {
        id=null;
        if (running==this) running=null;
        timer.removeCallbacksAndMessages(null);
        stopGps();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }
    @Override public void onDestroy() {
        timer.removeCallbacksAndMessages(null);
        stopGps();
        if (running==this) running=null;
        super.onDestroy();
    }
}
