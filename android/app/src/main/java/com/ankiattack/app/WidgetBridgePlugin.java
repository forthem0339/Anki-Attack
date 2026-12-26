package com.ankiattack.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void syncData(PluginCall call) {
        String poolJson = call.getString("pool", "[]");
        Integer targetObj = call.getInt("dailyTarget", 20);
        int target = targetObj != null ? Math.max(5, Math.min(50, targetObj)) : 20;

        Context ctx = getContext();
        DailyKotobaWidgetProvider.syncFromApp(ctx, poolJson, target);

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePending(PluginCall call) {
        Context ctx = getContext();
        String pendingJson = DailyKotobaWidgetProvider.consumePendingResults(ctx);

        JSObject ret = new JSObject();
        ret.put("results", pendingJson);
        call.resolve(ret);
    }
}
