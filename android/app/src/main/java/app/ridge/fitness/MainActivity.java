package app.ridge.fitness;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;

/** Local-only WebView. Every script and pixel belongs to the signed APK. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final int LOCATION = 1;
    private WebView web;
    private WatchLink watch;
    private Habits habits;
    private boolean booted, visible, showPrivacy;
    private JSONObject awaitingLocation;
    private JSONObject delayedLocationResult;

    @SuppressLint("SetJavaScriptEnabled")
    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        showPrivacy = isRationale(getIntent());
        habits = new Habits(this);
        watch = new WatchLink(this);
        FrameLayout surface = new FrameLayout(this);
        surface.setBackgroundColor(Color.rgb(8,20,15));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            surface.setOnApplyWindowInsetsListener((view,insets)-> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(8,20,15));
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setBlockNetworkLoads(true);
        web.setWebChromeClient(new android.webkit.WebChromeClient());
        // Do not inspect launch extras or intents for URLs. Only explicit bundled GETs can return content.
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (!url.startsWith(ORIGIN + "/") || !req.getMethod().equals("GET")) return missing();
                String name = req.getUrl().getPath();
                if (name == null || !name.matches("/[A-Za-z0-9_./-]+") || name.contains("..")) return missing();
                String type = switch (name.substring(name.lastIndexOf('.')+1)) {
                    case "html" -> "text/html";
                    case "js", "mjs" -> "text/javascript";
                    case "css" -> "text/css";
                    case "woff2" -> "font/woff2";
                    case "svg" -> "image/svg+xml";
                    case "png" -> "image/png";
                    case "json" -> "application/json";
                    default -> null;
                };
                if (type==null) return missing();
                HashMap<String,String> headers = new HashMap<>();
                headers.put("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'");
                headers.put("X-Content-Type-Options","nosniff");
                headers.put("Cache-Control","no-store");
                try {
                    return new WebResourceResponse(type, type.startsWith("text/")?"UTF-8":null, 200, "OK", headers, getAssets().open(name.substring(1)));
                } catch (IOException ignored) { return missing(); }
            }
            private WebResourceResponse missing() {
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        web.addJavascriptInterface(new NativePort(),"RidgeNative");
        surface.addView(web);
        setContentView(surface);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
        }
        web.loadUrl(ORIGIN + "/index.html");
    }

    private boolean isRationale(Intent intent) {
        return "android.intent.action.VIEW_PERMISSION_USAGE".equals(intent.getAction())
            || "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE".equals(intent.getAction());
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        showPrivacy = isRationale(intent);
        handleRationale();
    }
    private void handleRationale() {
        if (booted && showPrivacy) {
            showPrivacy = false;
            web.evaluateJavascript("window.R && window.R.go('privacy')",null);
        }
    }
    @Override protected void onResume() {
        super.onResume();
        visible = true;
        web.onResume();
        if (booted) recover();
    }
    private void recover() {
        habits.onResume();
        GpsService.attach(this);
        if (delayedLocationResult!=null) {
            JSONObject result=delayedLocationResult;
            delayedLocationResult=null;
            handleLocationPermission(result);
        }
        Bridge.replay(this);
        watch.ensureConnected();
        handleRationale();
    }
    @Override protected void onPause() {
        visible = false;
        habits.onPause();
        web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        booted = false;
        GpsService.detach(this);
        watch.close();
        web.removeJavascriptInterface("RidgeNative");
        ((FrameLayout)web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }
    private void back() {
        web.evaluateJavascript("!!(window.ridgeBack && window.ridgeBack())", handled->{
            if (!"true".equals(handled) && !isDestroyed()) moveTaskToBack(true);
        });
    }
    public void ask(String[] permissions,int code) {
        runOnUiThread(()->requestPermissions(permissions,code));
    }
    public void emit(JSONObject event) {
        runOnUiThread(()->{
            if (!booted || isDestroyed() || !visible) return;
            // Quoted JSON avoids user or device fields becoming JavaScript source.
            String data = JSONObject.quote(event.toString()).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
            web.evaluateJavascript("window.ridgeEvent && window.ridgeEvent(JSON.parse(" + data + "))",null);
        });
    }
    private final class NativePort {
        @JavascriptInterface public void send(String input) {
            if (input==null || input.length()>32768) return;
            try {
                JSONObject message = new JSONObject(input);
                runOnUiThread(()->{ if (!isDestroyed()) dispatch(message); });
            } catch (JSONException ignored) { /* Reject malformed messages. */ }
        }
    }
    private void dispatch(JSONObject message) {
        String target = message.optString("target"), cmd = message.optString("cmd");
        if ("app".equals(target) && "init".equals(cmd)) {
            booted = true;
            if (visible) recover();
            return;
        }
        if (!booted) return;
        if ("habits".equals(target)) { habits.send(message); return; }
        if (!Bridge.validCommand(message)) return;
        if (cmd.equals("ack")) Bridge.acknowledge(this,message);
        if (target.equals("watch")) { watch.send(message); return; }
        if (!target.equals("phone") || cmd.equals("ack")) return;
        if (cmd.equals("status")) { GpsService.attach(this); return; }
        if (cmd.equals("cancel") && awaitingLocation != null) {
            awaitingLocation = null;
            emit(Bridge.json("target","phone","v",1,"id",message.optString("id"),"status","cancelled","ts",Bridge.now()));
            return;
        }
        if ((cmd.equals("start") || cmd.equals("prepare") || cmd.equals("resume"))
                && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED) {
            if (awaitingLocation != null) return;
            awaitingLocation = message;
            ask(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},LOCATION);
        } else {
            GpsService.submit(this,message);
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code==LOCATION && awaitingLocation!=null) {
            JSONObject message = awaitingLocation;
            awaitingLocation = null;
            if (visible) handleLocationPermission(message);
            else delayedLocationResult=message;
        } else if (code>200) habits.onPermission(code);
    }
    private void handleLocationPermission(JSONObject message) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED) {
            GpsService.submit(this,message);
        } else {
            emit(Bridge.json("target","phone","v",1,"status","error","id",message.optString("id"),
                "ts",Bridge.now(),"detail","Enable precise location for Ridge to record a route."));
        }
    }
}
