package org.bb2.docs;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;

/** Offline documentation host. No network permission and no broad file access. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int PICK_FILE = 100;
    private static final int MAX_BYTES = 16 * 1024 * 1024;
    private static final int MAX_BASE64 = ((MAX_BYTES + 2) / 3) * 4;
    private WebView web;
    private InsetLayout root;
    private ValueCallback<Uri[]> callback;
    private Object backHandler;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        root = new InsetLayout(this);
        root.setBackgroundColor(Color.rgb(19,22,28));
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(19,22,28));
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        root.requestApplyInsets();
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(true); // SAF chooser URI only; no storage permission.
        settings.setAllowFileAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSafeBrowsingEnabled(true);
        WebView.setWebContentsDebuggingEnabled(false);
        web.setWebViewClient(new LocalClient());
        web.setWebChromeClient(new FileChrome());
        web.addJavascriptInterface(this, "BB2Android");
        if (Build.VERSION.SDK_INT >= 33) backHandler = ModernBack.register(this);
        applyAppTheme("dark");
        web.loadUrl(ORIGIN + "docs/");
    }

    @JavascriptInterface public void setAppTheme(String mode) {
        runOnUiThread(() -> applyAppTheme(mode));
    }

    public void applyAppTheme(String mode) {
        boolean light = "light".equals(mode);
        int color = light ? 0xfff4f6fa : 0xff15171c;
        if (root != null) root.setBackgroundColor(color);
        if (web != null) web.setBackgroundColor(color);
        android.view.Window window = getWindow();
        View decor = window.getDecorView();
        decor.setBackgroundColor(color);
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        window.setStatusBarContrastEnforced(false);
        window.setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30 && window.getInsetsController() != null) {
            window.getInsetsController().setSystemBarsAppearance(light ? 24 : 0, 24);
        } else {
            decor.setSystemUiVisibility(light ? 8208 : 0);
        }
    }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PICK_FILE && callback != null) {
            ValueCallback<Uri[]> pending = callback;
            callback = null;
            pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
        }
    }

    @Override protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backHandler != null) ModernBack.unregister(this, backHandler);
        if (callback != null) { callback.onReceiveValue(null); callback = null; }
        if (web != null) {
            web.removeJavascriptInterface("BB2Android");
            web.stopLoading();
            if (web.getParent() instanceof FrameLayout) ((FrameLayout)web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private static final class ModernBack {
        static Object register(MainActivity activity) {
            OnBackInvokedCallback back = activity::onBackPressed;
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, back);
            return back;
        }
        static void unregister(MainActivity activity, Object handler) {
            activity.getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback((OnBackInvokedCallback) handler);
        }
    }

    private static final class InsetLayout extends FrameLayout {
        InsetLayout(Context context) { super(context); }
        @Override public WindowInsets onApplyWindowInsets(WindowInsets insets) {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets space = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                setPadding(space.left, space.top, space.right, space.bottom);
                return WindowInsets.CONSUMED;
            }
            return super.onApplyWindowInsets(insets);
        }
    }

    private final class LocalClient extends WebViewClient {
        private boolean local(String url) {
            return url != null && url.startsWith(ORIGIN);
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !local(url); }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) { return !local(request.getUrl().toString()); }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, String url) {
            try {
                if (!local(url)) return blocked();
                String path = Uri.parse(url).getPath();
                if (path == null || !path.startsWith("/") || path.contains("..") || path.contains("\\") || path.indexOf('\0') >= 0) return blocked();
                path = path.substring(1);
                if (path.isEmpty() || path.endsWith("/")) path += "index.html";
                InputStream stream = getAssets().open("site/" + path);
                return new WebResourceResponse(mime(path), "UTF-8", stream);
            } catch (Exception ex) { return blocked(); }
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
            if (!"GET".equals(request.getMethod())) return blocked();
            return shouldInterceptRequest(v, request.getUrl().toString());
        }
        private WebResourceResponse blocked() {
            return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
        }
        private String mime(String file) {
            String s = file.toLowerCase(Locale.ROOT);
            if (s.endsWith(".html")) return "text/html";
            if (s.endsWith(".js") || s.endsWith(".mjs")) return "application/javascript";
            if (s.endsWith(".css")) return "text/css";
            if (s.endsWith(".json")) return "application/json";
            if (s.endsWith(".png")) return "image/png";
            if (s.endsWith(".webp")) return "image/webp";
            if (s.endsWith(".svg")) return "image/svg+xml";
            if (s.endsWith(".jpg") || s.endsWith(".jpeg")) return "image/jpeg";
            if (s.endsWith(".gif")) return "image/gif";
            if (s.endsWith(".woff2")) return "font/woff2";
            if (s.endsWith(".zip")) return "application/zip";
            if (s.endsWith(".csv")) return "text/csv";
            if (s.endsWith(".txt") || s.endsWith(".md")) return "text/plain";
            return "application/octet-stream";
        }
    }

    private final class FileChrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> pending, FileChooserParams params) {
            if (callback != null) callback.onReceiveValue(null);
            callback = pending;
            try {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*"); // SAV, DSV and SRM may have no registered MIME type.
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(intent, PICK_FILE);
            } catch (Exception ex) { callback = null; pending.onReceiveValue(null); }
            return true;
        }
    }

    /** Scoped storage: write only a new file under Downloads/BB2, never overwrite a save. */
    @JavascriptInterface public boolean saveFile(String name, String encoded) {
        if (name == null || encoded == null || name.isEmpty() || name.length() > 180 || encoded.length() > MAX_BASE64) return false;
        String safe = name.replaceAll("[^A-Za-z0-9._ -]", "_");
        if (safe.equals(".") || safe.equals("..")) return false;
        Uri uri = null;
        ContentResolver resolver = getContentResolver();
        try {
            byte[] data = Base64.decode(encoded, Base64.DEFAULT);
            if (data.length > MAX_BYTES) return false;
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, safe);
            values.put(MediaStore.Downloads.MIME_TYPE, "application/octet-stream");
            values.put(MediaStore.Downloads.RELATIVE_PATH, "Download/BB2");
            values.put(MediaStore.Downloads.IS_PENDING, 1);
            uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) return false;
            try (OutputStream out = resolver.openOutputStream(uri)) {
                if (out == null) throw new IllegalStateException("No output stream");
                out.write(data);
            }
            values.clear();
            values.put(MediaStore.Downloads.IS_PENDING, 0);
            if (resolver.update(uri, values, null, null) != 1) throw new IllegalStateException("File not finalized");
            return true;
        } catch (Exception ex) {
            if (uri != null) try { resolver.delete(uri, null, null); } catch (Exception ignored) { }
            return false;
        }
    }
}
