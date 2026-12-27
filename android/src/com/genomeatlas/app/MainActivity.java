package com.genomeatlas.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * GenomeAtlas for Android: a thin full-screen WebView shell around the GenomeAtlas
 * server running on the user's PC (same Wi-Fi / iPhone hotspot).
 *
 * The app itself contains no medical data; every page is loaded live from the PC,
 * exactly like the desktop and iPhone versions. If the PC's network address changes,
 * the built-in connection screen lets the user enter the new address.
 */
public class MainActivity extends Activity {
    private static final String PREFS = "genomeatlas";
    private static final String PREF_SERVER = "server_url";

    private static final int COLOR_BG = Color.rgb(246, 248, 252);
    private static final int COLOR_TEAL = Color.rgb(13, 148, 136);
    private static final int COLOR_INK = Color.rgb(15, 23, 42);
    private static final int COLOR_BODY = Color.rgb(71, 85, 105);
    private static final int COLOR_MUTED = Color.rgb(100, 116, 139);
    private static final int COLOR_FAINT = Color.rgb(148, 163, 184);

    private WebView webView;
    private ProgressBar progress;
    private ScrollView errorView;
    private EditText serverInput;
    private TextView errorDetail;
    private SharedPreferences prefs;
    private String serverBase;
    private boolean errorVisible = false;

    private int dp(float value) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value,
                getResources().getDisplayMetrics()));
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        serverBase = normalizeServer(prefs.getString(PREF_SERVER, getString(R.string.default_server_url)));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(COLOR_BG);

        webView = new WebView(this);
        webView.setBackgroundColor(COLOR_BG);
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        progress = new ProgressBar(this);
        root.addView(progress, new FrameLayout.LayoutParams(dp(40), dp(40), Gravity.CENTER));

        errorView = buildErrorView();
        errorView.setVisibility(View.GONE);
        root.addView(errorView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        configureSystemBars(root);
        configureWebView();
        registerBackCallback();

        boolean restored = savedInstanceState != null && webView.restoreState(savedInstanceState) != null;
        if (!restored) {
            loadHome();
        }
    }

    /**
     * Android 15+ (targetSdk 35+) draws apps edge-to-edge behind the status and navigation
     * bars. This keeps the layout consistent on every supported version: from Android 11 the
     * window goes edge-to-edge with transparent bars and the root container pads itself by the
     * system bar, cutout and keyboard insets; older versions keep the theme's bar colours.
     */
    @SuppressWarnings("deprecation")
    private void configureSystemBars(FrameLayout root) {
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                if (Build.VERSION.SDK_INT >= 30) {
                    Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout()
                            | WindowInsets.Type.ime());
                    v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                    return WindowInsets.CONSUMED;
                }
                return insets;
            }
        });

        if (Build.VERSION.SDK_INT >= 30) {
            Window window = getWindow();
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                int lightBars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(lightBars, lightBars);
            }
        }
    }

    private void registerBackCallback() {
        if (Build.VERSION.SDK_INT >= 33) {
            Api33.registerBackCallback(this);
        }
    }

    /** Isolates API 33+ predictive-back types so older Android versions never load them. */
    private static final class Api33 {
        static void registerBackCallback(final MainActivity activity) {
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    new android.window.OnBackInvokedCallback() {
                        @Override
                        public void onBackInvoked() {
                            activity.handleBack();
                        }
                    });
        }
    }

    /** Back walks the WebView history; on the first page (or the error screen) it exits. */
    private void handleBack() {
        if (!errorVisible && webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            finish();
        }
    }

    @SuppressWarnings("deprecation")
    private void configureWebView() {
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(true);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(Uri.parse(url));
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                errorVisible = false;
                errorView.setVisibility(View.GONE);
                progress.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    String detail = error != null && error.getDescription() != null
                            ? String.valueOf(error.getDescription()) : "";
                    showError(detail);
                }
            }
        });
    }

    private int effectivePort(Uri uri) {
        int port = uri.getPort();
        if (port != -1) return port;
        return "https".equalsIgnoreCase(uri.getScheme()) ? 443 : 80;
    }

    private boolean sameServer(Uri uri) {
        if (uri == null || uri.getHost() == null) return false;
        Uri base = Uri.parse(serverBase);
        if (base.getHost() == null) return false;
        return uri.getHost().equalsIgnoreCase(base.getHost()) && effectivePort(uri) == effectivePort(base);
    }

    /**
     * Internal GenomeAtlas pages stay inside the app; everything else (Ensembl, NCBI,
     * UniProt, ChEMBL, ...) opens in the phone's default browser.
     */
    private boolean handleUrl(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (scheme.equals("http") || scheme.equals("https")) {
            if (sameServer(uri)) return false;
        } else if (scheme.equals("about") || scheme.equals("javascript") || scheme.equals("data")) {
            return false;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No app can open this link", Toast.LENGTH_SHORT).show();
        }
        return true;
    }

    private String normalizeServer(String raw) {
        String s = raw == null ? "" : raw.trim();
        if (s.isEmpty()) s = getString(R.string.default_server_url).trim();
        if (!s.matches("(?i)^https?://.*")) s = "http://" + s;
        while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
        return s;
    }

    private void loadHome() {
        errorVisible = false;
        errorView.setVisibility(View.GONE);
        progress.setVisibility(View.VISIBLE);
        webView.clearHistory();
        webView.loadUrl(serverBase);
    }

    private void showError(String detail) {
        errorVisible = true;
        progress.setVisibility(View.GONE);
        if (detail == null || detail.trim().isEmpty()) detail = "The server did not respond.";
        errorDetail.setText("Technical details: " + detail.trim());
        serverInput.setText(serverBase);
        errorView.setVisibility(View.VISIBLE);
    }

    private void connectToInput() {
        String candidate = normalizeServer(serverInput.getText().toString());
        Uri parsed = Uri.parse(candidate);
        if (parsed.getHost() == null || parsed.getHost().trim().isEmpty()) {
            Toast.makeText(this, "Enter an address like http://172.20.10.6:3000", Toast.LENGTH_LONG).show();
            return;
        }
        serverBase = candidate;
        prefs.edit().putString(PREF_SERVER, candidate).apply();
        InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (imm != null) imm.hideSoftInputFromWindow(serverInput.getWindowToken(), 0);
        serverInput.clearFocus();
        webView.stopLoading();
        loadHome();
    }

    private ScrollView buildErrorView() {
        ScrollView scroller = new ScrollView(this);
        scroller.setFillViewport(true);
        scroller.setBackgroundColor(COLOR_BG);
        scroller.setClickable(true);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(24);
        card.setPadding(pad, dp(36), pad, pad);

        ImageView icon = new ImageView(this);
        icon.setImageResource(R.mipmap.ic_launcher);
        card.addView(icon, new LinearLayout.LayoutParams(dp(64), dp(64)));

        TextView badge = new TextView(this);
        badge.setText("GENOMEATLAS");
        badge.setTextColor(COLOR_TEAL);
        badge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setLetterSpacing(0.14f);
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        badgeLp.topMargin = dp(16);
        card.addView(badge, badgeLp);

        TextView title = new TextView(this);
        title.setText("Can't reach the GenomeAtlas server");
        title.setTextColor(COLOR_INK);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 25);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        titleLp.topMargin = dp(8);
        card.addView(title, titleLp);

        TextView body = new TextView(this);
        body.setText("Make sure the PC is switched on, GenomeAtlas is running on the PC "
                + "(double-click the GenomeAtlas icon), and this phone is connected to the "
                + "same Wi-Fi network or iPhone hotspot.");
        body.setTextColor(COLOR_BODY);
        body.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        body.setLineSpacing(dp(3), 1f);
        LinearLayout.LayoutParams bodyLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bodyLp.topMargin = dp(12);
        card.addView(body, bodyLp);

        TextView label = new TextView(this);
        label.setText("PC address");
        label.setTextColor(COLOR_INK);
        label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        label.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams labelLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        labelLp.topMargin = dp(24);
        card.addView(label, labelLp);

        serverInput = new EditText(this);
        serverInput.setSingleLine(true);
        serverInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        serverInput.setImeOptions(EditorInfo.IME_ACTION_GO);
        serverInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        serverInput.setTextColor(COLOR_INK);
        serverInput.setHint("http://172.20.10.6:3000");
        serverInput.setHintTextColor(COLOR_FAINT);
        serverInput.setSelectAllOnFocus(true);
        serverInput.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            @Override
            public boolean onEditorAction(TextView v, int actionId, android.view.KeyEvent event) {
                if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                    connectToInput();
                    return true;
                }
                return false;
            }
        });
        LinearLayout.LayoutParams inputLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        inputLp.topMargin = dp(4);
        card.addView(serverInput, inputLp);

        TextView hint = new TextView(this);
        hint.setText("The current address is shown on the PC: double-click \"GenomeAtlas on Android\" "
                + "on the Desktop. It usually looks like http://172.20.10.6:3000 or http://192.168.x.x:3000.");
        hint.setTextColor(COLOR_MUTED);
        hint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        hint.setLineSpacing(dp(2), 1f);
        LinearLayout.LayoutParams hintLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hintLp.topMargin = dp(8);
        card.addView(hint, hintLp);

        Button connect = new Button(this);
        connect.setText("Connect");
        connect.setAllCaps(false);
        connect.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        connect.setTypeface(Typeface.DEFAULT_BOLD);
        connect.setTextColor(Color.WHITE);
        connect.setBackgroundTintList(ColorStateList.valueOf(COLOR_TEAL));
        connect.setMinHeight(dp(50));
        connect.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                connectToInput();
            }
        });
        LinearLayout.LayoutParams buttonLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        buttonLp.topMargin = dp(18);
        card.addView(connect, buttonLp);

        errorDetail = new TextView(this);
        errorDetail.setTextColor(COLOR_FAINT);
        errorDetail.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        LinearLayout.LayoutParams detailLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        detailLp.topMargin = dp(14);
        card.addView(errorDetail, detailLp);

        scroller.addView(card, new ScrollView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        return scroller;
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Android 12 and lower; Android 13+ routes the back gesture through the callback above.
        handleBack();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
