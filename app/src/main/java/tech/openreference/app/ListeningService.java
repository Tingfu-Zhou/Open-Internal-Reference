package tech.openreference.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

public final class ListeningService extends Service {
    static final String PLAY = "play";
    private static final int NOTIFICATION_ID = 21;
    private static final String CHANNEL = "briefs";
    // Activity and service callbacks are confined to the main looper.
    private static ListeningService instance;
    static Runnable listener;
    private static String published = "{\"state\":\"idle\"}";
    private final Handler main = new Handler(Looper.getMainLooper());
    private final AudioAttributes attributes = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    private TextToSpeech voice;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private MediaSession session;
    private boolean ready;
    private boolean voiceFailed;
    // Same-process handoff: a long playlist must not travel in an Intent extra.
    private static JSONArray pendingItems;
    private static boolean pendingPlaylist;
    private static long playRequest;
    private boolean playlist;
    private JSONArray items = new JSONArray();
    private int index, paragraph;
    private long generation;
    private String state = "idle";
    private final BroadcastReceiver unplug = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { pause(); }
    };

    static void play(Context context, String json, boolean fromQueue) {
        try { pendingItems = new JSONArray(json); }
        catch (JSONException e) { pendingItems = new JSONArray(); }
        pendingPlaylist = fromQueue;
        context.startForegroundService(new Intent(context, ListeningService.class)
                .setAction(PLAY).putExtra("request", ++playRequest));
    }

    private static String itemId(JSONArray entries, int position) {
        JSONObject item = entries.optJSONObject(position);
        return item == null ? "" : item.optString("id", "");
    }
    static void queueChanged(String json, String deletedId) {
        JSONArray revised;
        try { revised = new JSONArray(json); } catch (JSONException e) { return; }
        if (pendingItems != null) {
            if (pendingPlaylist) pendingItems = revised;
            else if (!deletedId.isEmpty() && deletedId.equals(itemId(pendingItems, 0))) pendingItems = new JSONArray();
        }
        if (instance == null || "idle".equals(instance.state)) return;
        if (instance.playlist) instance.reviseQueue(revised);
        else if (!deletedId.isEmpty() && deletedId.equals(itemId(instance.items, instance.index))) instance.finish("");
    }

    private void reviseQueue(JSONArray revised) {
        Set<String> completed = new HashSet<>();
        for (int i = 0; i < index; i++) completed.add(itemId(items, i));
        String current = itemId(items, index);
        JSONArray next = new JSONArray();
        JSONObject playing = null;
        for (int i = 0; i < revised.length(); i++) {
            String id = itemId(revised, i);
            if (completed.contains(id)) next.put(revised.optJSONObject(i));
            else if (current.equals(id)) playing = revised.optJSONObject(i);
        }
        index = next.length();
        if (playing != null) next.put(playing);
        for (int i = 0; i < revised.length(); i++) {
            String id = itemId(revised, i);
            if (!id.equals(current) && !completed.contains(id)) next.put(revised.optJSONObject(i));
        }
        items = next;
        if (index >= items.length()) { finish(""); return; }
        if (playing == null) {
            paragraph = 0;
            // Keep the initialization timeout valid while the TTS engine is loading.
            if (ready) invalidateSpeech();
            if ("playing".equals(state)) { speakParagraph(); return; }
        }
        publish("");
    }

    static String snapshot() { return published; }
    static void control(String action) {
        if (instance != null) instance.command(action);
    }

    @Override public void onCreate() {
        super.onCreate();
        instance = this;
        audio = getSystemService(AudioManager.class);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(attributes)
                .setWillPauseWhenDucked(true).setOnAudioFocusChangeListener(change -> {
                    if (change < 0) pause();
                }, main).build();
        IntentFilter filter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(unplug, filter, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(unplug, filter);
        getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel(CHANNEL, "简报朗读", NotificationManager.IMPORTANCE_LOW));
        session = new MediaSession(this, "briefs");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPause() { pause(); }
            @Override public void onPlay() { if ("paused".equals(state)) startSpeech(); }
            @Override public void onSkipToNext() { command("next"); }
            @Override public void onStop() { finish(""); }
        }, main);
        session.setActive(true);
        voice = new TextToSpeech(getApplicationContext(), result -> main.post(() -> initializeVoice(result)));
    }

    private void initializeVoice(int result) {
        if (instance != this) return;
        if (result != TextToSpeech.SUCCESS || voice.setLanguage(Locale.SIMPLIFIED_CHINESE) < 0) {
            voiceFailed = true;
            if ("loading".equals(state)) finishVoiceError();
            return;
        }
        voice.setAudioAttributes(attributes);
        voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) {}
            @Override public void onDone(String id) { main.post(() -> advance(id)); }
            @Override public void onError(String id) { main.post(() -> {
                if (isCurrent(id)) finish("朗读中断，请检查系统中文语音后重试。");
            }); }
        });
        ready = true;
        if ("loading".equals(state)) startSpeech();
    }

    private void finishVoiceError() {
        finish("无法使用中文朗读。请在系统“文字转语音”设置中启用中文语音。");
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) { finish(""); return START_NOT_STICKY; }
        if (PLAY.equals(intent.getAction())) {
            if (intent.getLongExtra("request", -1) != playRequest && pendingItems != null)
                return START_NOT_STICKY;
            invalidateSpeech();
            index = paragraph = 0;
            state = "loading";
            items = pendingItems == null ? new JSONArray() : pendingItems;
            playlist = pendingPlaylist;
            pendingItems = null;
            startForeground(NOTIFICATION_ID, notification());
            if (items.length() == 0) {
                finish("待听单为空，请重新选择。");
                return START_NOT_STICKY;
            }
            publish("");
            if (ready) startSpeech();
            else if (voiceFailed) finishVoiceError();
            else {
                long request = generation;
                main.postDelayed(() -> {
                    if (request == generation && "loading".equals(state)) finishVoiceError();
                }, 15000);
            }
        } else command(intent.getAction());
        return START_NOT_STICKY;
    }

    private void command(String action) {
        if (action == null || "idle".equals(state)) return;
        switch (action) {
            case "toggle":
                if ("paused".equals(state)) startSpeech();
                else pause();
                break;
            case "next":
                if (index + 1 >= items.length()) { finish(""); break; }
                if (ready) invalidateSpeech();
                index++;
                paragraph = 0;
                if ("playing".equals(state)) speakParagraph();
                else publish("");
                break;
            case "stop": finish(""); break;
            default: break;
        }
    }

    private void startSpeech() {
        if (!ready) return;
        if (audio.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            finish("当前无法取得音频焦点，请稍后再试。");
            return;
        }
        state = "playing";
        speakParagraph();
    }

    private void pause() {
        if (!"playing".equals(state)) return;
        state = "paused";
        invalidateSpeech();
        audio.abandonAudioFocusRequest(focus);
        publish("");
    }

    private void invalidateSpeech() {
        generation++;
        if (ready) voice.stop();
    }

    private boolean isCurrent(String id) {
        return instance == this && "playing".equals(state) && Long.toString(generation).equals(id);
    }

    private void advance(String id) {
        if (!isCurrent(id)) return;
        paragraph++;
        JSONArray paragraphs = items.optJSONObject(index).optJSONArray("paragraphs");
        if (paragraph >= paragraphs.length()) {
            index++;
            paragraph = 0;
        }
        if (index >= items.length()) { finish(""); return; }
        speakParagraph();
    }

    private void speakParagraph() {
        JSONObject item = items.optJSONObject(index);
        JSONArray paragraphs = item == null ? null : item.optJSONArray("paragraphs");
        String text = paragraphs == null ? "" : paragraphs.optString(paragraph, "");
        if (text.isEmpty() || voice.speak(text, TextToSpeech.QUEUE_FLUSH, null,
                Long.toString(++generation)) == TextToSpeech.ERROR) {
            finish("这段文字未能朗读，请检查系统中文语音。");
            return;
        }
        publish("");
    }

    private String title() {
        JSONObject item = items.optJSONObject(index);
        return item == null ? "择题内参" : item.optString("title", "择题内参");
    }

    private PendingIntent serviceAction(String action) {
        return PendingIntent.getService(this, 0, new Intent(this, ListeningService.class).setAction(action),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification notification() {
        Intent open = new Intent(this, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        Notification.Builder builder = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_lock_silent_mode_off).setContentTitle(title())
                .setContentText("择题内参 · " + ("paused".equals(state) ? "已暂停" : "简报朗读"))
                .setOnlyAlertOnce(true).setOngoing(true)
                .setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE));
        Notification.MediaStyle style = new Notification.MediaStyle().setMediaSession(session.getSessionToken());
        boolean paused = "paused".equals(state);
        builder.addAction(paused ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause,
                paused ? "继续" : "暂停", serviceAction("toggle"));
        if (index + 1 < items.length()) builder.addAction(android.R.drawable.ic_media_next, "下一篇", serviceAction("next"));
        builder.addAction(android.R.drawable.ic_menu_close_clear_cancel, "停止", serviceAction("stop"));
        style.setShowActionsInCompactView(0, 1);
        return builder.setStyle(style).build();
    }

    private void publish(String message) {
        JSONObject json = new JSONObject();
        try {
            json.put("state", state).put("title", title()).put("position", index + 1)
                    .put("total", items.length()).put("message", message);
        } catch (JSONException impossible) { throw new IllegalStateException(impossible); }
        published = json.toString();
        if (listener != null) listener.run();
        if ("idle".equals(state)) return;
        long actions = PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP
                | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY;
        if (index + 1 < items.length()) actions |= PlaybackState.ACTION_SKIP_TO_NEXT;
        int s = "playing".equals(state) ? PlaybackState.STATE_PLAYING :
                ("paused".equals(state) ? PlaybackState.STATE_PAUSED : PlaybackState.STATE_BUFFERING);
        session.setPlaybackState(new PlaybackState.Builder().setActions(actions)
                .setState(s, PlaybackState.PLAYBACK_POSITION_UNKNOWN, s == PlaybackState.STATE_PLAYING ? 1 : 0).build());
        session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, title())
                .putString(MediaMetadata.METADATA_KEY_ARTIST, "择题内参").build());
        getSystemService(NotificationManager.class).notify(NOTIFICATION_ID, notification());
    }

    private void finish(String message) {
        state = "idle";
        invalidateSpeech();
        audio.abandonAudioFocusRequest(focus);
        publish(message);
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onDestroy() {
        instance = null;
        main.removeCallbacksAndMessages(null);
        unregisterReceiver(unplug);
        audio.abandonAudioFocusRequest(focus);
        if (voice != null) { voice.stop(); voice.shutdown(); }
        session.release();
        if (!"idle".equals(state)) { state = "idle"; publish(""); }
        super.onDestroy();
    }
}
