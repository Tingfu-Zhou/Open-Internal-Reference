package tech.openreference.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;


public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static String assetType(String name) {
        switch (name) {
            case "index.html": return "text/html";
            case "style.css": return "text/css";
            case "catalog.js": case "selection.js": case "library.js": case "research.js": case "research-ui.js": case "app.js": return "text/javascript";
            default: return null;
        }
    }
    private final ResearchHttp research = new ResearchHttp();
    private ApiSettings apiSettings;
    private WebView web;
    private final Runnable onPlayback = () -> {
        if (web != null) web.evaluateJavascript(
                "window.onPlayback && window.onPlayback(" + ListeningService.snapshot() + ")", null);
    };

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        int paper = Color.rgb(248, 246, 239);
        getWindow().setStatusBarColor(paper);
        getWindow().setNavigationBarColor(paper);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(paper);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        apiSettings = new ApiSettings(this);
        web = new WebView(this);
        web.setBackgroundColor(paper);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new ReaderBridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(ORIGIN)) {
                    String file = url.substring(ORIGIN.length());
                    String mime = assetType(file);
                    if (mime != null) {
                        try {
                            return new WebResourceResponse(mime, "UTF-8", getAssets().open(file));
                        } catch (IOException ignored) { /* Missing packaged asset. */ }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found",
                        java.util.Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (request.isForMainFrame() && "GET".equals(request.getMethod())
                        && (ORIGIN + "index.html").equals(uri.toString())) return false;
                if (request.isForMainFrame() && request.hasGesture()
                        && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))
                        && !"appassets.androidplatform.net".equals(uri.getHost())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (ActivityNotFoundException ignored) { toast("没有可打开原文的浏览器"); }
                }
                return true;
            }
        });
        frame.addView(web);
        setContentView(frame);
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(ORIGIN + "index.html");
    }

    private void toast(String message) { Toast.makeText(this, message, Toast.LENGTH_LONG).show(); }
    private final class ReaderBridge {
        @JavascriptInterface public String readApiSettings() {
            try { return apiSettings.load(); }
            catch (Exception ignored) { return null; }
        }
        @JavascriptInterface public boolean writeApiSettings(String json) {
            try { return apiSettings.save(json); }
            catch (Exception ignored) { return false; }
        }
        @JavascriptInterface public boolean clearApiSettings() { return apiSettings.clear(); }

        @JavascriptInterface public void researchPost(int id, String endpoint, String key, String body) {
            research.post(id, endpoint, key, body, (requestId, payload, error) -> runOnUiThread(() -> {
                if (web == null || isFinishing() || isDestroyed()) return;
                String value = org.json.JSONObject.quote(error != null ? error : payload)
                        .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
                web.evaluateJavascript("window.researchReply(" + requestId + ","
                        + (error != null) + "," + value + ")", null);
            }));
        }
        @JavascriptInterface public void play(String items) { startListening(items, false); }
        @JavascriptInterface public void playQueue(String items) { startListening(items, true); }
        private void startListening(String items, boolean playlist) {
            runOnUiThread(() -> {
                if (!isFinishing() && !isDestroyed()) ListeningService.play(MainActivity.this, items, playlist);
            });
        }
        @JavascriptInterface public void queueChanged(String items, String deletedId) {
            runOnUiThread(() -> ListeningService.queueChanged(items, deletedId));
        }
        @JavascriptInterface public void control(String action) {
            runOnUiThread(() -> ListeningService.control(action));
        }
        @JavascriptInterface public void refresh() { runOnUiThread(onPlayback); }
    }

    @Override protected void onStart() {
        super.onStart();
        ListeningService.listener = onPlayback;
        onPlayback.run();
    }
    @Override protected void onStop() {
        ListeningService.listener = null;
        super.onStop();
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.appBack && window.appBack())", result -> {
            if (!"true".equals(result)) finish();
        });
    }
    @Override protected void onDestroy() {
        research.close();
        ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        web = null;
        super.onDestroy();
    }
}
