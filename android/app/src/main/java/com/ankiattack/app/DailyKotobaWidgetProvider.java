package com.ankiattack.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public class DailyKotobaWidgetProvider extends AppWidgetProvider {

    private static final String PREFS = "anki_daily_widget";
    private static final String KEY_POOL = "pool_json";
    private static final String KEY_TARGET = "daily_target";
    private static final String KEY_DAY = "day_key";
    private static final String KEY_QUEUE = "queue_json";
    private static final String KEY_IDX = "idx";
    private static final String KEY_STAGE = "stage"; // 0=kanji, 1=choices, 2=wrong, 3=done
    private static final String KEY_CHOICES = "choices_json";
    private static final String KEY_CORRECT = "correct_count";
    private static final String KEY_FLASH_OK = "flash_ok";
    private static final String KEY_PENDING = "pending_results_json";

    private static final String ACTION_REVEAL = "com.ankiattack.app.WIDGET_REVEAL";
    private static final String ACTION_PEEK   = "com.ankiattack.app.WIDGET_PEEK";
    private static final String ACTION_ANSWER = "com.ankiattack.app.WIDGET_ANSWER";
    private static final String ACTION_NEXT   = "com.ankiattack.app.WIDGET_NEXT";
    private static final String EXTRA_CHOICE  = "choice_idx";

    private static final Object LOCK = new Object();

    private static String todayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    private static JSONArray safeArray(String raw) {
        if (raw == null || raw.isEmpty()) return new JSONArray();
        try {
            return new JSONArray(raw);
        } catch (Throwable t) {
            return new JSONArray();
        }
    }

    public static void syncFromApp(Context ctx, String poolJson, int dailyTarget) {
        synchronized (LOCK) {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONArray pool = safeArray(poolJson);
            String today = todayKey();
            String savedDay = sp.getString(KEY_DAY, "");

            SharedPreferences.Editor ed = sp.edit();
            ed.putString(KEY_POOL, pool.toString());
            ed.putInt(KEY_TARGET, dailyTarget);

            if (!today.equals(savedDay)) {
                buildFreshDayQueueLocked(ed, pool, dailyTarget, today);
            } else {
                JSONArray queue = safeArray(sp.getString(KEY_QUEUE, "[]"));
                int idx = sp.getInt(KEY_IDX, 0);
                int stage = sp.getInt(KEY_STAGE, 0);

                if (queue.length() == 0 && pool.length() > 0) {
                    buildFreshDayQueueLocked(ed, pool, dailyTarget, today);
                } else if (queue.length() > dailyTarget) {
                    int keep = Math.max(dailyTarget, idx);
                    JSONArray trimmed = new JSONArray();
                    for (int i = 0; i < Math.min(keep, queue.length()); i++) {
                        trimmed.put(queue.opt(i));
                    }
                    ed.putString(KEY_QUEUE, trimmed.toString());
                    if (idx >= trimmed.length() && trimmed.length() > 0) {
                        ed.putInt(KEY_STAGE, 3);
                    }
                } else if (queue.length() < dailyTarget && pool.length() > queue.length()) {
                    Set<String> used = new HashSet<>();
                    for (int i = 0; i < queue.length(); i++) {
                        JSONObject o = queue.optJSONObject(i);
                        if (o != null) used.add(o.optString("k"));
                    }
                    List<JSONObject> extras = new ArrayList<>();
                    for (int i = 0; i < pool.length(); i++) {
                        JSONObject o = pool.optJSONObject(i);
                        if (o != null && !used.contains(o.optString("k"))) extras.add(o);
                    }
                    Collections.shuffle(extras);
                    for (int i = 0; i < extras.size() && queue.length() < dailyTarget; i++) {
                        queue.put(extras.get(i));
                    }
                    ed.putString(KEY_QUEUE, queue.toString());
                    if (stage == 3 && idx < queue.length()) {
                        ed.putInt(KEY_STAGE, 0);
                        ed.putString(KEY_CHOICES, "[]");
                    }
                }
            }
            ed.commit();
        }
        refreshAllWidgets(ctx);
    }

    public static String consumePendingResults(Context ctx) {
        synchronized (LOCK) {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String cur = sp.getString(KEY_PENDING, "[]");
            if (cur == null || cur.isEmpty() || "[]".equals(cur)) return "";
            sp.edit().putString(KEY_PENDING, "[]").commit();
            return cur;
        }
    }

    private static void buildFreshDayQueueLocked(SharedPreferences.Editor ed, JSONArray pool, int target, String today) {
        List<JSONObject> list = new ArrayList<>();
        for (int i = 0; i < pool.length(); i++) {
            JSONObject o = pool.optJSONObject(i);
            if (o != null && !o.optString("k").isEmpty() && !o.optString("h").isEmpty()) {
                list.add(o);
            }
        }
        Collections.shuffle(list);
        JSONArray queue = new JSONArray();
        int cap = Math.min(target, list.size());
        for (int i = 0; i < cap; i++) queue.put(list.get(i));

        ed.putString(KEY_DAY, today);
        ed.putString(KEY_QUEUE, queue.toString());
        ed.putInt(KEY_IDX, 0);
        ed.putInt(KEY_STAGE, 0);
        ed.putString(KEY_CHOICES, "[]");
        ed.putInt(KEY_CORRECT, 0);
        ed.putBoolean(KEY_FLASH_OK, false);
    }

    private static void ensureTodayLocked(SharedPreferences sp) {
        String today = todayKey();
        String savedDay = sp.getString(KEY_DAY, "");
        if (!today.equals(savedDay)) {
            JSONArray pool = safeArray(sp.getString(KEY_POOL, "[]"));
            int target = sp.getInt(KEY_TARGET, 20);
            SharedPreferences.Editor ed = sp.edit();
            buildFreshDayQueueLocked(ed, pool, target, today);
            ed.commit();
        }
    }

    private static JSONArray generateChoicesLocked(JSONArray pool, JSONArray queue, String answerHira) {
        List<String> distractors = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        seen.add(answerHira);

        for (int i = 0; i < pool.length(); i++) {
            JSONObject o = pool.optJSONObject(i);
            if (o == null) continue;
            String h = o.optString("h", "").trim();
            if (!h.isEmpty() && seen.add(h)) distractors.add(h);
        }
        if (distractors.size() < 3) {
            for (int i = 0; i < queue.length(); i++) {
                JSONObject o = queue.optJSONObject(i);
                if (o == null) continue;
                String h = o.optString("h", "").trim();
                if (!h.isEmpty() && seen.add(h)) distractors.add(h);
            }
        }
        Collections.shuffle(distractors);

        List<String> choices = new ArrayList<>();
        choices.add(answerHira);
        for (int i = 0; i < Math.min(3, distractors.size()); i++) {
            choices.add(distractors.get(i));
        }
        while (choices.size() < 4) {
            choices.add("—");
        }
        Collections.shuffle(choices);

        JSONArray arr = new JSONArray();
        for (String c : choices) arr.put(c);
        return arr;
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        synchronized (LOCK) {
            ensureTodayLocked(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE));
        }
        for (int id : appWidgetIds) {
            updateOne(context, appWidgetManager, id);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();

        boolean handled = false;
        synchronized (LOCK) {
            SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            ensureTodayLocked(sp);
            JSONArray pool = safeArray(sp.getString(KEY_POOL, "[]"));
            JSONArray queue = safeArray(sp.getString(KEY_QUEUE, "[]"));
            int idx = sp.getInt(KEY_IDX, 0);
            int stage = sp.getInt(KEY_STAGE, 0);
            int correctCount = sp.getInt(KEY_CORRECT, 0);

            if (Intent.ACTION_DATE_CHANGED.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)) {
                handled = true;
            } else if (queue.length() > 0 && idx < queue.length()) {
                JSONObject cur = queue.optJSONObject(idx);
                String kanji = cur != null ? cur.optString("k", "") : "";
                String hira  = cur != null ? cur.optString("h", "") : "";

                if (ACTION_REVEAL.equals(action)) {
                    JSONArray choices = safeArray(sp.getString(KEY_CHOICES, "[]"));
                    if (choices.length() != 4) {
                        choices = generateChoicesLocked(pool, queue, hira);
                    }
                    sp.edit()
                        .putInt(KEY_STAGE, 1)
                        .putString(KEY_CHOICES, choices.toString())
                        .putBoolean(KEY_FLASH_OK, false)
                        .commit();
                    handled = true;
                } else if (ACTION_PEEK.equals(action) && stage == 1) {
                    sp.edit().putInt(KEY_STAGE, 0).commit();
                    handled = true;
                } else if (ACTION_ANSWER.equals(action) && stage == 1) {
                    int choiceIdx = intent.getIntExtra(EXTRA_CHOICE, -1);
                    JSONArray choices = safeArray(sp.getString(KEY_CHOICES, "[]"));
                    String picked = (choiceIdx >= 0 && choiceIdx < choices.length()) ? choices.optString(choiceIdx, "") : "";
                    if (!picked.isEmpty() && !"—".equals(picked)) {
                        boolean ok = hira.equals(picked);
                        JSONArray pending = safeArray(sp.getString(KEY_PENDING, "[]"));
                        try {
                            JSONObject ev = new JSONObject();
                            ev.put("k", kanji);
                            ev.put("ok", ok);
                            ev.put("ts", System.currentTimeMillis());
                            pending.put(ev);
                        } catch (Throwable ignored) {}

                        SharedPreferences.Editor ed = sp.edit();
                        ed.putString(KEY_PENDING, pending.toString());
                        if (ok) {
                            int nextIdx = idx + 1;
                            ed.putInt(KEY_CORRECT, correctCount + 1);
                            ed.putInt(KEY_IDX, nextIdx);
                            ed.putString(KEY_CHOICES, "[]");
                            ed.putInt(KEY_STAGE, nextIdx >= queue.length() ? 3 : 0);
                            ed.putBoolean(KEY_FLASH_OK, nextIdx < queue.length());
                        } else {
                            ed.putInt(KEY_STAGE, 2);
                            ed.putBoolean(KEY_FLASH_OK, false);
                        }
                        ed.commit();
                        handled = true;
                    }
                } else if (ACTION_NEXT.equals(action) && stage == 2) {
                    int nextIdx = idx + 1;
                    sp.edit()
                        .putInt(KEY_IDX, nextIdx)
                        .putString(KEY_CHOICES, "[]")
                        .putInt(KEY_STAGE, nextIdx >= queue.length() ? 3 : 0)
                        .putBoolean(KEY_FLASH_OK, false)
                        .commit();
                    handled = true;
                }
            }
        }
        if (handled) {
            refreshAllWidgets(context);
        }
    }

    public static void refreshAllWidgets(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null) return;
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, DailyKotobaWidgetProvider.class));
        if (ids != null) {
            for (int id : ids) updateOne(context, mgr, id);
        }
    }

    private static PendingIntent actionPi(Context ctx, String action, int reqCode, int choiceIdx) {
        Intent i = new Intent(ctx, DailyKotobaWidgetProvider.class);
        i.setAction(action);
        if (choiceIdx >= 0) i.putExtra(EXTRA_CHOICE, choiceIdx);
        return PendingIntent.getBroadcast(ctx, reqCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent openAppPi(Context ctx) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(ctx, 300, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void updateOne(Context ctx, AppWidgetManager mgr, int widgetId) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray queue = safeArray(sp.getString(KEY_QUEUE, "[]"));
        int idx = sp.getInt(KEY_IDX, 0);
        int stage = sp.getInt(KEY_STAGE, 0);
        int correctCount = sp.getInt(KEY_CORRECT, 0);
        boolean flashOk = sp.getBoolean(KEY_FLASH_OK, false);
        JSONArray choices = safeArray(sp.getString(KEY_CHOICES, "[]"));

        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_daily_kotoba);

        rv.setViewVisibility(R.id.wd_stage_kanji, View.GONE);
        rv.setViewVisibility(R.id.wd_stage_choices, View.GONE);
        rv.setViewVisibility(R.id.wd_stage_wrong, View.GONE);
        rv.setViewVisibility(R.id.wd_stage_done, View.GONE);
        rv.setViewVisibility(R.id.wd_stage_empty, View.GONE);
        rv.setViewVisibility(R.id.wd_peek_btn, View.GONE);
        rv.setViewVisibility(R.id.wd_flash_ok, View.GONE);

        int total = queue.length();
        if (total == 0) {
            rv.setTextViewText(R.id.wd_counter, "DAILY KOTOBA");
            rv.setViewVisibility(R.id.wd_stage_empty, View.VISIBLE);
            rv.setOnClickPendingIntent(R.id.wd_stage_empty, openAppPi(ctx));
            mgr.updateAppWidget(widgetId, rv);
            return;
        }

        if (idx >= total || stage == 3) {
            rv.setTextViewText(R.id.wd_counter, total + "/" + total);
            rv.setViewVisibility(R.id.wd_stage_done, View.VISIBLE);
            rv.setTextViewText(R.id.wd_done_score, correctCount + " / " + total + " CORRECT");
            rv.setOnClickPendingIntent(R.id.wd_stage_done, openAppPi(ctx));
            mgr.updateAppWidget(widgetId, rv);
            return;
        }

        JSONObject cur = queue.optJSONObject(idx);
        String kanji = cur != null ? cur.optString("k", "") : "";
        String hira  = cur != null ? cur.optString("h", "") : "";
        rv.setTextViewText(R.id.wd_counter, (idx + 1) + " / " + total);

        if (stage == 1) {
            rv.setViewVisibility(R.id.wd_stage_choices, View.VISIBLE);
            rv.setViewVisibility(R.id.wd_peek_btn, View.VISIBLE);
            rv.setOnClickPendingIntent(R.id.wd_peek_btn, actionPi(ctx, ACTION_PEEK, 101, -1));

            int[] btnIds = { R.id.wd_c0, R.id.wd_c1, R.id.wd_c2, R.id.wd_c3 };
            for (int i = 0; i < 4; i++) {
                String label = i < choices.length() ? choices.optString(i, "—") : "—";
                rv.setTextViewText(btnIds[i], label);
                rv.setOnClickPendingIntent(btnIds[i], actionPi(ctx, ACTION_ANSWER, 200 + i, i));
            }
        } else if (stage == 2) {
            rv.setViewVisibility(R.id.wd_stage_wrong, View.VISIBLE);
            rv.setTextViewText(R.id.wd_wrong_kanji, kanji);
            rv.setTextViewText(R.id.wd_wrong_hira, hira);
            rv.setOnClickPendingIntent(R.id.wd_stage_wrong, actionPi(ctx, ACTION_NEXT, 102, -1));
            rv.setOnClickPendingIntent(R.id.wd_next_btn, actionPi(ctx, ACTION_NEXT, 103, -1));
        } else {
            rv.setViewVisibility(R.id.wd_stage_kanji, View.VISIBLE);
            rv.setTextViewText(R.id.wd_kanji, kanji);
            if (flashOk) rv.setViewVisibility(R.id.wd_flash_ok, View.VISIBLE);
            rv.setOnClickPendingIntent(R.id.wd_stage_kanji, actionPi(ctx, ACTION_REVEAL, 100, -1));
        }

        mgr.updateAppWidget(widgetId, rv);
    }
}
