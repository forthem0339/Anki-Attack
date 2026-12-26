package com.ankiattack.app;

import android.content.pm.ActivityInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridgePlugin.class);
        super.onCreate(savedInstanceState);

        try {
            int swDp = getResources().getConfiguration().smallestScreenWidthDp;
            if (swDp >= 600) {
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            } else if (swDp > 0) {
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            }
        } catch (Throwable ignored) {}

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            try {
                getWindow().setSustainedPerformanceMode(true);
            } catch (Throwable ignored) {}
        }

        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null) {
                    webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
                    }
                    WebSettings ws = webView.getSettings();
                    if (ws != null) {
                        ws.setCacheMode(WebSettings.LOAD_DEFAULT);
                    }
                }
            }
        } catch (Throwable ignored) {}
    }
}
