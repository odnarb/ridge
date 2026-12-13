package app.ridge.fitness;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.health.connect.*;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.os.*;
import org.json.*;
import java.time.*;
import java.util.Calendar;
import static android.health.connect.datatypes.SleepSessionRecord.StageType.*;

public final class Habits {
    private static final String STEPS = "android.permission.health.READ_STEPS", SLEEP = "android.permission.health.READ_SLEEP";
    private static final String STORE = "ridge.habits", CHANNEL = "day_plan";
    private final MainActivity activity;
    public Habits(MainActivity parent){activity = parent;}
    private boolean granted(String permission){return activity.checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED;}
    private void event(String key,Object value){
        try { activity.emit(new JSONObject().put("target","habits").put(key,value)); } catch (JSONException ignored) {}
    }
    private boolean enabled(){return activity.getSharedPreferences(STORE,0).getBoolean("read",false);}
    public void onResume(){
        event("allowed",activity.getSystemService(NotificationManager.class).areNotificationsEnabled());
        if(enabled()) read(false);
    }
    public void onPause(){}
    public void onPermission(int requestCode){
        if(requestCode==205)read(false);
        if(requestCode==206){
            boolean allowed=activity.getSystemService(NotificationManager.class).areNotificationsEnabled();
            event("allowed",allowed);
            if(!allowed) event("notice","Allow notifications in Android settings to receive reminders.");
        }
    }
    public void send(JSONObject m){
        SharedPreferences prefs = activity.getSharedPreferences(STORE,0);
        switch(m.optString("cmd")){
          case "health":
            boolean on=m.optBoolean("enabled");
            prefs.edit().putBoolean("read",on).apply();
            if(on) read(m.optBoolean("request"));
            break;
          case "schedule":
            JSONArray items=m.optJSONArray("items");
            if(items==null || items.length()>12)return;
            prefs.edit().putString("items",items.toString()).apply();
            if(items.length()>0 && m.optBoolean("request") && Build.VERSION.SDK_INT>=33 && !granted("android.permission.POST_NOTIFICATIONS"))
                activity.ask(new String[]{"android.permission.POST_NOTIFICATIONS"},206);
            Alarm.plan(activity,-1);
            event("allowed",activity.getSystemService(NotificationManager.class).areNotificationsEnabled());
            break;
        }
    }

    private void read(boolean ask){
        if(Build.VERSION.SDK_INT<34){ event("notice","Health Connect import needs Android 14 or later. You can enter your totals here.");return; }
        if(ask && (!granted(STEPS)||!granted(SLEEP))){
            try { activity.ask(new String[]{STEPS,SLEEP},205); } catch(RuntimeException e){ event("notice","Check Ridge permissions in Health Connect."); }
            return;
        }
        if(!granted(STEPS)&&!granted(SLEEP)){ event("notice","Allow sleep or steps in Health Connect to import.");return; }
        try {Health.fetch(this);} catch(RuntimeException e){event("notice","Health Connect unavailable. Manual entries still work.");}
    }

    @android.annotation.TargetApi(34)
    private static final class Health {
        // Some providers are readable before a priority order is configured in Health Connect.
        // Never add overlapping sources together or report an incomplete page as a daily total.
        static void singleSource(Habits h, HealthConnectManager manager, TimeInstantRangeFilter range, Instant midnight){
            ReadRecordsRequestUsingFilters<StepsRecord> request=new ReadRecordsRequestUsingFilters.Builder<>(StepsRecord.class)
                .setTimeRangeFilter(range).setPageSize(1000).build();
            try {
                manager.readRecords(request,h.activity.getMainExecutor(),new OutcomeReceiver<ReadRecordsResponse<StepsRecord>,HealthConnectException>(){
                    public void onResult(ReadRecordsResponse<StepsRecord> response) {
                        if(!h.enabled() || response.getRecords().isEmpty())return;
                        java.util.ArrayList<StepsRecord> rows=new java.util.ArrayList<>(response.getRecords());
                        rows.sort(java.util.Comparator.comparing(StepsRecord::getStartTime));
                        String source=rows.get(0).getMetadata().getDataOrigin().getPackageName();
                        long count=0;
                        Instant end=midnight;
                        for(StepsRecord row:rows){
                            if(response.getNextPageToken()!=-1 || row.getStartTime().isBefore(end)
                                || !source.equals(row.getMetadata().getDataOrigin().getPackageName())){
                                h.event("notice","Check step source priorities in Health Connect or enter your total.");
                                return;
                            }
                            end=row.getEndTime();
                            count+=row.getCount();
                        }
                        h.event("steps",count);
                    }
                    public void onError(HealthConnectException e){if(h.enabled())h.event("notice","Check step access in Health Connect.");}
                });
            }catch(RuntimeException e){h.event("notice","Check step access in Health Connect.");}
        }
        static void fetch(Habits h){
            MainActivity a=h.activity;
            HealthConnectManager manager=a.getSystemService(HealthConnectManager.class);
            ZoneId zone=ZoneId.systemDefault();
            Instant midnight=LocalDate.now(zone).atStartOfDay(zone).toInstant(), now=Instant.now();
            if(h.granted(STEPS)){
                TimeInstantRangeFilter range=new TimeInstantRangeFilter.Builder().setStartTime(midnight).setEndTime(now).build();
                AggregateRecordsRequest<Long> req=new AggregateRecordsRequest.Builder<Long>(range).addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build();
                manager.aggregate(req,a.getMainExecutor(),new OutcomeReceiver<AggregateRecordsResponse<Long>, HealthConnectException>(){
                    public void onResult(AggregateRecordsResponse<Long> response){
                        Long steps=response.get(StepsRecord.STEPS_COUNT_TOTAL);
                        if(!h.enabled())return;
                        if(steps!=null)h.event("steps",steps);
                        else singleSource(h,manager,range,midnight);
                    }
                    public void onError(HealthConnectException e){h.event("notice","Couldn’t read steps. Check permissions in Health Connect.");}
                });
            }
            if(!h.granted(SLEEP))return;
            TimeInstantRangeFilter nights=new TimeInstantRangeFilter.Builder().setStartTime(midnight.minus(Duration.ofHours(24))).setEndTime(now).build();
            ReadRecordsRequestUsingFilters<SleepSessionRecord> req=new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class).setTimeRangeFilter(nights).build();
            manager.readRecords(req,a.getMainExecutor(),new OutcomeReceiver<ReadRecordsResponse<SleepSessionRecord>, HealthConnectException>(){
                public void onResult(ReadRecordsResponse<SleepSessionRecord> result){
                    // One source per night. Use the longest session that ended today, excluding any recorded awake intervals.
                    long best=0;
                    JSONObject sleep=null;
                    for(SleepSessionRecord r:result.getRecords()){
                        if(r.getEndTime().isBefore(midnight)||r.getEndTime().isAfter(now))continue;
                        long seconds=Duration.between(r.getStartTime(),r.getEndTime()).getSeconds();
                        for(SleepSessionRecord.Stage stage:r.getStages()){
                            int t=stage.getType();
                            if(t==STAGE_TYPE_AWAKE||t==STAGE_TYPE_AWAKE_IN_BED||t==STAGE_TYPE_AWAKE_OUT_OF_BED)
                                seconds-=Duration.between(stage.getStartTime(),stage.getEndTime()).getSeconds();
                        }
                        if(seconds<=best)continue;
                        best=seconds;
                        try {sleep=new JSONObject().put("minutes",seconds/60).put("bed",r.getStartTime().atZone(zone).toLocalTime().toString().substring(0,5))
                            .put("wake",r.getEndTime().atZone(zone).toLocalTime().toString().substring(0,5));}catch(JSONException ignored){}
                    }
                    if(h.enabled()&&sleep!=null) h.event("sleep",sleep);
                }
                public void onError(HealthConnectException e){h.event("notice","Couldn’t read sleep. Check permissions in Health Connect.");}
            });
        }
    }

    public static final class Alarm extends BroadcastReceiver {
        private static final String FIRE="app.ridge.fitness.REMIND";
        static void plan(Context c,int fired){
            try {
                JSONArray rows=new JSONArray(c.getSharedPreferences(STORE,0).getString("items","[]"));
                AlarmManager alarms=c.getSystemService(AlarmManager.class);
                long now=System.currentTimeMillis();
                for(int i=0;i<12;i++){
                    if(fired>=0&&i!=fired)continue;
                    Intent intent=new Intent(c,Alarm.class).setAction(FIRE).putExtra("slot",i);
                    PendingIntent pi=PendingIntent.getBroadcast(c,i,intent,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
                    alarms.cancel(pi);
                    JSONObject item=rows.optJSONObject(i);
                    if(item==null)continue;
                    Calendar at=Calendar.getInstance();
                    int minute=item.getInt("minute"), weekday=item.optInt("weekday",0);
                    at.set(Calendar.HOUR_OF_DAY,minute/60);at.set(Calendar.MINUTE,minute%60);
                    at.set(Calendar.SECOND,0);at.set(Calendar.MILLISECOND,0);
                    if(at.getTimeInMillis()<=now||i==fired)at.add(Calendar.DAY_OF_YEAR,1);
                    if(weekday>0 && weekday<=7)while(at.get(Calendar.DAY_OF_WEEK)!=weekday)at.add(Calendar.DAY_OF_YEAR,1);
                    int days=item.optInt("days",127)&127;
                    if(days==0)continue;
                    while((days & (1 << (at.get(Calendar.DAY_OF_WEEK)-1)))==0)at.add(Calendar.DAY_OF_YEAR,1);
                    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at.getTimeInMillis(),pi);
                }
            } catch(JSONException | RuntimeException ignored) {}
        }
        @Override public void onReceive(Context c,Intent i){
            if(!FIRE.equals(i.getAction())){plan(c,-1);return;}
            int slot=i.getIntExtra("slot",-1);
            try {
                JSONObject item=new JSONArray(c.getSharedPreferences(STORE,0).getString("items","[]")).getJSONObject(slot);
                NotificationManager manager=c.getSystemService(NotificationManager.class);
                manager.createNotificationChannel(new NotificationChannel(CHANNEL,"Daily plan",NotificationManager.IMPORTANCE_DEFAULT));
                PendingIntent tap=PendingIntent.getActivity(c,101,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
                Calendar now=Calendar.getInstance();
                int delay=now.get(Calendar.HOUR_OF_DAY)*60+now.get(Calendar.MINUTE)-item.getInt("minute");
                if(delay>=0 && delay<90 && manager.areNotificationsEnabled()){
                    manager.notify(4100+slot,new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_popup_reminder)
                        .setContentTitle("Ridge").setContentText(item.getString("title")).setVisibility(Notification.VISIBILITY_PRIVATE)
                        .setContentIntent(tap).setAutoCancel(true).build());
                }
            } catch(JSONException | RuntimeException ignored) {}
            plan(c,slot);
        }
    }
}
