package app.ridge.fitness;

import android.os.Handler;
import android.os.Looper;
import com.garmin.android.connectiq.ConnectIQ;
import com.garmin.android.connectiq.IQApp;
import com.garmin.android.connectiq.IQDevice;
import org.json.JSONObject;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import static com.garmin.android.connectiq.ConnectIQ.IQMessageStatus.SUCCESS;
import static com.garmin.android.connectiq.IQDevice.IQDeviceStatus.CONNECTED;

/** A transport receipt is never reported to JavaScript as a recording state. */
final class WatchLink implements ConnectIQ.ConnectIQListener {
    private static final String APP_ID = "879e9135-32fa-45e4-927d-daf561345403";
    private static final String OFFLINE = "Pair your Forerunner 245 Music in Garmin Connect and keep it nearby.";
    private final MainActivity parent;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final IQApp app = new IQApp(APP_ID);
    private final Set<Long> known = new HashSet<>();
    private ConnectIQ iq;
    private IQDevice device;
    private boolean ready, initializing, closed;
    private JSONObject pending;

    WatchLink(MainActivity parent) { this.parent = parent; }

    void ensureConnected() {
        if (closed || initializing) return;
        if (ready) { findWatch(); return; }
        initializing = true;
        try {
            iq = ConnectIQ.getInstance(parent, ConnectIQ.IQConnectType.WIRELESS);
            iq.initialize(parent, false, this);
            main.postDelayed(()->{
                if (initializing && !closed) failed("No response from Garmin Connect. Open it and retry.");
            },12000);
        } catch (RuntimeException unavailable) {
            failed("Open Garmin Connect and pair your watch, then try again.");
        }
    }

    private void connection(boolean connected, String detail) {
        if (!closed) parent.emit(Bridge.json("target","watch","v",1,"status","connection",
            "connected",connected,"detail",detail,"ts",Bridge.now()));
    }
    private void note(String detail) {
        if (!closed) parent.emit(Bridge.notice("watch",detail));
    }
    private void failed(String problem) {
        ready = initializing = false;
        device = null;
        pending = null;
        known.clear();
        connection(false,problem);
    }

    @Override public void onSdkReady() {
        main.post(()->{
            if (closed) return;
            initializing = false;
            ready = true;
            findWatch();
            JSONObject next = pending;
            pending = null;
            if (next != null && device != null) send(next);
        });
    }
    @Override public void onInitializeError(ConnectIQ.IQSdkErrorStatus error) {
        main.post(()->failed(switch (error) {
            case GCM_NOT_INSTALLED -> "Install Garmin Connect to pair your watch. Phone GPS works independently.";
            case GCM_UPGRADE_NEEDED -> "Update Garmin Connect to link your watch.";
            default -> "Garmin Connect is unavailable. Open it and retry.";
        }));
    }
    @Override public void onSdkShutDown() {
        main.post(()->failed("Garmin Connect disconnected. Open it and retry."));
    }

    private boolean compatible(IQDevice item) {
        String name = item.getFriendlyName();
        if (name!=null && name.matches("(?i).*245\\s*(music|m).*")) return true;
        try {
            String part = iq.getDevicePartNumber(item);
            return part != null && part.contains("3913");
        } catch (Exception unavailable) { return false; }
    }
    private void findWatch() {
        if (closed || !ready) return;
        try {
            IQDevice found = null;
            List<IQDevice> devices = iq.getKnownDevices();
            if (devices!=null) for (IQDevice d : devices) {
                if (!compatible(d)) continue;
                if (known.add(d.getDeviceIdentifier())) {
                    iq.registerForDeviceEvents(d,(ignored,status)->main.post(this::findWatch));
                }
                if (iq.getDeviceStatus(d) == CONNECTED) {
                    if (found!=null) {
                        device=null;
                        connection(false,"Multiple Forerunner 245 Music watches connected. Leave only yours connected.");
                        return;
                    }
                    found=d;
                }
            }
            if (found==null) {
                device=null;
                connection(false,OFFLINE);
                return;
            }
            if (device==null || found.getDeviceIdentifier()!=device.getDeviceIdentifier()) {
                iq.registerForAppEvents(found,app,(source,sourceApp,messages,status)->
                    main.post(()->received(source,sourceApp,messages,status)));
                device=found;
            }
            connection(true,"Forerunner 245 Music connected through Garmin Connect.");
        } catch (Exception unavailable) {
            failed("Cannot reach Garmin Connect. Reopen it and retry.");
        }
    }

    private void received(IQDevice source, IQApp sourceApp, List<Object> messages, ConnectIQ.IQMessageStatus status) {
        if (closed || device==null || source==null || source.getDeviceIdentifier()!=device.getDeviceIdentifier()) return;
        if (sourceApp==null || sourceApp.getApplicationId()==null ||
            !APP_ID.replace("-","").equalsIgnoreCase(sourceApp.getApplicationId().replace("-",""))) return;
        if (status!=SUCCESS || messages==null) {
            note("Watch update missed. Check the watch or request its status again.");
            return;
        }
        for (Object message: messages) {
            if (message instanceof List<?> batch && batch.size()==1) message=batch.get(0);
            if (!(message instanceof Map<?,?> map)) continue;
            JSONObject event = Bridge.watchEvent(map);
            if (event==null) continue;
            if ("saved".equals(event.optString("status"))) Bridge.stash(parent,event);
            parent.emit(event);
        }
    }

    void send(JSONObject command) {
        if (closed) return;
        String action=command.optString("cmd");
        if (!ready) {
            if (action.equals("prepare") || (action.equals("status") && pending==null)) pending=command;
            else if (action.equals("cancel")) pending=null;
            else if (!action.equals("ack") && !action.equals("status")) note("Watch link unavailable. Use the controls on your watch.");
            ensureConnected();
            return;
        }
        if (device==null) findWatch();
        if (device==null) {
            if (!action.equals("status") && !action.equals("ack")) note(OFFLINE);
            return;
        }
        long timestamp=command.optLong("ts",Bridge.now());
        if (Math.abs(Bridge.now()-timestamp)>20 && !action.equals("ack") && !action.equals("status")) {
            note("This request expired. Check your watch and try again.");
            return;
        }
        HashMap<String,Object> packet = new HashMap<>();
        packet.put("v",1);
        packet.put("cmd",action);
        packet.put("id",command.optString("id"));
        packet.put("sport","walk".equals(command.optString("sport"))?"walk":"run");
        packet.put("seq",command.optInt("seq"));
        packet.put("ts",(int)timestamp);
        packet.put("minutes",command.optInt("minutes"));
        IQDevice chosen=device;
        try {
            iq.sendMessage(chosen,app,packet,(d,a,status)->main.post(()->{
                if (closed) return;
                if (status!=SUCCESS) {
                    if (!action.equals("ack")) note("Watch did not receive the request. Open Ridge GPS on the watch and retry.");
                }
            }));
            if (action.equals("prepare")) prompt(chosen);
        } catch (Exception disconnected) {
            failed("Watch unreachable. Use its controls to check your activity.");
        }
    }

    private void prompt(IQDevice chosen) {
        if (closed || chosen!=device) return;
        try {
            iq.openApplication(chosen,app,(d,a,result)->main.post(()->{
                switch (result) {
                    case APP_IS_ALREADY_RUNNING -> { }
                    case PROMPT_SHOWN_ON_DEVICE -> note("Accept the Ridge GPS prompt on your watch.");
                    case APP_IS_NOT_INSTALLED -> note("Install Ridge GPS on your Forerunner, then retry.");
                    default -> note("Open Ridge GPS from your watch’s activity list.");
                }
            }));
        } catch (Exception ignored) { note("Open Ridge GPS on your watch."); }
    }
    void close() {
        closed=true;
        pending=null;
        main.removeCallbacksAndMessages(null);
        if (iq!=null) {
            try { iq.unregisterAllForEvents(); } catch (Exception ignored) {}
            try { iq.shutdown(parent); } catch (Exception ignored) {}
        }
    }
}
