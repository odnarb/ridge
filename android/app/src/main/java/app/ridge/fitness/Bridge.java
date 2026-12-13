package app.ridge.fitness;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.Map;
import java.util.Set;
import java.util.HashSet;
import java.util.Arrays;

/** Shared wire shape. Only the narrow, validated fields below may cross the CIQ boundary. */
final class Bridge {
    private Bridge() {}
    private static final String STORE = "ridge.outbox";
    private static final Set<String> STATUSES = new HashSet<>(Arrays.asList(
        "idle", "seeking", "ready", "recording", "paused", "saved", "cancelled", "error", "notice"));
    private static final Set<String> COMMANDS = new HashSet<>(Arrays.asList(
        "prepare", "status", "start", "pause", "resume", "lap", "finish", "ack", "cancel"));

    static long now() { return System.currentTimeMillis() / 1000L; }

    static JSONObject json(Object... fields) {
        JSONObject object = new JSONObject();
        try {
            for (int i=0; i<fields.length; i+=2) object.put((String)fields[i], fields[i+1]);
        } catch (JSONException invalid) { throw new IllegalArgumentException(invalid); }
        return object;
    }

    static JSONObject notice(String target, String message) {
        return json("target",target, "status","notice", "detail",message, "ts",now(), "v",1);
    }

    static boolean validId(String id) { return id.matches("[A-Za-z0-9_.:-]{1,64}"); }

    static boolean validCommand(JSONObject cmd) {
        String action = cmd.optString("cmd");
        return cmd.optInt("v", 1) == 1 && COMMANDS.contains(action)
            && (action.equals("status") || validId(cmd.optString("id")));
    }

    static JSONObject watchEvent(Map<?,?> map) {
        JSONObject m = new JSONObject(map);
        String id = m.optString("id"), status = m.optString("status");
        if (m.optInt("v") != 1 || !STATUSES.contains(status)) return null;
        if (!validId(id) && !status.equals("idle") && !status.equals("notice") && !status.equals("error")) return null;
        String detail = m.optString("detail");
        if (detail.length()>180 || detail.indexOf('<')>=0 || detail.indexOf('>')>=0) detail = "";
        return json("v",1, "target","watch", "id",validId(id)?id:"", "status",status,
            "sport","walk".equals(m.optString("sport"))?"walk":"run", "seconds",Math.max(0,m.optInt("seconds")),
            "meters",Math.max(0,m.optInt("meters")), "hr",Math.max(0,m.optInt("hr")), "laps",Math.max(0,m.optInt("laps")),
            "minutes",Math.max(0,m.optInt("minutes")), "ts",m.optLong("ts",now()), "detail",detail,
            "seq",m.optInt("seq"), "steps",m.optInt("steps",-1)>=0 ? m.optInt("steps") : null);
    }

    static SharedPreferences store(Context context) { return context.getSharedPreferences(STORE,Context.MODE_PRIVATE); }
    static void stash(Context c, JSONObject event) {
        String key = event.optString("target") + ":" + event.optString("id");
        store(c).edit().putString(key, event.toString()).apply();
    }
    static void acknowledge(Context c, JSONObject message) {
        String key = message.optString("target") + ":" + message.optString("id");
        store(c).edit().remove(key).apply();
    }
    static void replay(MainActivity parent) {
        for (Object stored : store(parent).getAll().values()) {
            try { parent.emit(new JSONObject(String.valueOf(stored))); }
            catch (JSONException ignored) { /* Skip unreadable entries without deleting other sessions. */ }
        }
    }
}
