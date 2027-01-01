#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

/**
 * Automatically injects:
 * 1. AndroidManifest permissions (RECORD_AUDIO, CALL_PHONE, READ_CONTACTS) & <queries>
 * 2. Automatic Fullscreen Landscape orientation (`android:screenOrientation="sensorLandscape"`)
 * 3. Native AndroidBridge (TextToSpeech for audible Hindi/English bot voices, SpeechRecognizer,
 *    App Launcher, WhatsApp, Calling & Contacts) + Immersive Fullscreen into MainActivity.java.
 */

const rootDir = process.cwd();
const manifestPath = path.join(rootDir, 'android/app/src/main/AndroidManifest.xml');

const REQUIRED_PERMISSIONS = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.WAKE_LOCK',
  'android.permission.READ_CONTACTS',
  'android.permission.CALL_PHONE',
];

const QUERIES_BLOCK = `    <queries>
        <package android:name="com.whatsapp" />
        <package android:name="com.whatsapp.w4b" />
        <package android:name="com.google.android.youtube" />
        <package android:name="com.instagram.android" />
        <package android:name="com.android.chrome" />
        <package android:name="com.google.android.apps.maps" />
        <package android:name="com.spotify.music" />
        <package android:name="com.google.android.gm" />
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>
        <intent>
            <action android:name="android.intent.action.DIAL" />
        </intent>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
    </queries>`;

if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  let changed = false;

  const missingPerms = REQUIRED_PERMISSIONS.filter((p) => !xml.includes(p));
  if (missingPerms.length > 0 && xml.includes('<application')) {
    const insertBlock = missingPerms
      .map((p) => `    <uses-permission android:name="${p}" />`)
      .join('\n');
    xml = xml.replace('<application', `${insertBlock}\n\n    <application`);
    changed = true;
  }

  if (!xml.includes('android.hardware.microphone') && xml.includes('<application')) {
    xml = xml.replace(
      '<application',
      '    <uses-feature android:name="android.hardware.microphone" android:required="false" />\n    <uses-feature android:name="android.hardware.telephony" android:required="false" />\n\n    <application',
    );
    changed = true;
  }

  if (!xml.includes('<queries>') && xml.includes('<application')) {
    xml = xml.replace('<application', `${QUERIES_BLOCK}\n\n    <application`);
    changed = true;
  }

  // Force MainActivity to launch automatically in Landscape orientation
  if (!xml.includes('android:screenOrientation=')) {
    xml = xml.replace(
      /<activity([^>]*MainActivity[^>]*)>/,
      '<activity$1 android:screenOrientation="sensorLandscape">',
    );
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(manifestPath, xml, 'utf8');
    console.log('[Android Patch] Configured landscape orientation, permissions, and app queries in AndroidManifest.xml');
  } else {
    console.log('[Android Patch] AndroidManifest.xml already patched.');
  }
} else {
  console.warn('[Android Patch] AndroidManifest.xml not found at:', manifestPath);
}

const javaRoot = path.join(rootDir, 'android/app/src/main/java');
function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findMainActivity(full);
      if (hit) return hit;
    } else if (entry.name === 'MainActivity.java' || entry.name === 'MainActivity.kt') {
      return full;
    }
  }
  return null;
}

const mainActPath = findMainActivity(javaRoot);
if (mainActPath && mainActPath.endsWith('.java')) {
  const existing = fs.readFileSync(mainActPath, 'utf8');
  const pkgMatch = existing.match(/package\s+([^;]+);/);
  const pkgName = pkgMatch ? pkgMatch[1] : 'com.motkamotki.livingworld';

  const patchedJava = `package ${pkgName};

import android.Manifest;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final int REQ_RECORD_AUDIO = 1001;
    private static final int REQ_CONTACTS = 1002;
    private static final int REQ_VOICE_INPUT = 1003;
    private PermissionRequest pendingWebPermissionRequest = null;
    private TextToSpeech nativeTts = null;
    private volatile boolean ttsReady = false;

    @SuppressWarnings("deprecation")
    private void applyImmersiveLandscape() {
        try {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            View decor = getWindow().getDecorView();
            decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        } catch (Exception ignored) {
        }
    }

    private void initNativeTts() {
        try {
            nativeTts = new TextToSpeech(this, status -> {
                if (status == TextToSpeech.SUCCESS && nativeTts != null) {
                    int res = nativeTts.setLanguage(new Locale("hi", "IN"));
                    if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                        nativeTts.setLanguage(new Locale("en", "IN"));
                    }
                    ttsReady = true;
                    nativeTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override
                        public void onStart(String utteranceId) {}

                        @Override
                        public void onDone(String utteranceId) {
                            notifyTtsFinished();
                        }

                        @Override
                        public void onError(String utteranceId) {
                            notifyTtsFinished();
                        }
                    });
                }
            });
        } catch (Exception ignored) {
        }
    }

    private void notifyTtsFinished() {
        runOnUiThread(() -> {
            try {
                if (this.bridge != null && this.bridge.getWebView() != null) {
                    this.bridge.getWebView().evaluateJavascript(
                        "window.__motkaNativeTtsDone && window.__motkaNativeTtsDone();",
                        null
                    );
                }
            } catch (Exception ignored) {
            }
        });
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyImmersiveLandscape();
        initNativeTts();

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{Manifest.permission.RECORD_AUDIO},
                REQ_RECORD_AUDIO
            );
        }

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
            this.bridge.getWebView().addJavascriptInterface(new ChocoNativeBridge(), "AndroidBridge");
            this.bridge.getWebView().setWebChromeClient(new WebChromeClient() {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> {
                        boolean wantsAudio = false;
                        for (String res : request.getResources()) {
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                                wantsAudio = true;
                                break;
                            }
                        }
                        if (!wantsAudio) {
                            request.grant(request.getResources());
                            return;
                        }
                        if (ContextCompat.checkSelfPermission(
                                MainActivity.this, Manifest.permission.RECORD_AUDIO)
                                == PackageManager.PERMISSION_GRANTED) {
                            request.grant(request.getResources());
                        } else {
                            pendingWebPermissionRequest = request;
                            ActivityCompat.requestPermissions(
                                MainActivity.this,
                                new String[]{Manifest.permission.RECORD_AUDIO},
                                REQ_RECORD_AUDIO
                            );
                        }
                    });
                }
            });
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveLandscape();
        }
    }

    @Override
    public void onDestroy() {
        try {
            if (nativeTts != null) {
                nativeTts.stop();
                nativeTts.shutdown();
                nativeTts = null;
            }
        } catch (Exception ignored) {
        }
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_VOICE_INPUT && resultCode == RESULT_OK && data != null) {
            ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (matches != null && !matches.isEmpty()) {
                final String spoken = matches.get(0);
                runOnUiThread(() -> {
                    try {
                        if (this.bridge != null && this.bridge.getWebView() != null) {
                            this.bridge.getWebView().evaluateJavascript(
                                "window.__motkaNativeVoiceResult && window.__motkaNativeVoiceResult(" + JSONObject.quote(spoken) + ");",
                                null
                            );
                        }
                    } catch (Exception ignored) {
                    }
                });
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_RECORD_AUDIO && pendingWebPermissionRequest != null) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                pendingWebPermissionRequest.grant(pendingWebPermissionRequest.getResources());
            } else {
                pendingWebPermissionRequest.deny();
            }
            pendingWebPermissionRequest = null;
        }
    }

    private class ChocoNativeBridge {
        @JavascriptInterface
        public boolean speakText(String text, String speaker, float rate, float pitch) {
            if (text == null || text.trim().isEmpty() || nativeTts == null || !ttsReady) {
                return false;
            }
            runOnUiThread(() -> {
                try {
                    if (nativeTts == null) return;
                    boolean hasDevanagari = text.matches(".*[\\\\u0900-\\\\u097F].*");
                    Locale targetLocale = hasDevanagari ? new Locale("hi", "IN") : new Locale("en", "IN");
                    int langAvail = nativeTts.isLanguageAvailable(targetLocale);
                    if (langAvail >= TextToSpeech.LANG_AVAILABLE) {
                        nativeTts.setLanguage(targetLocale);
                    }
                    nativeTts.setSpeechRate(Math.max(0.6f, Math.min(1.4f, rate)));
                    nativeTts.setPitch(Math.max(0.65f, Math.min(1.45f, pitch)));
                    String utteranceId = "motka_" + System.currentTimeMillis();
                    nativeTts.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
                } catch (Exception ignored) {
                    notifyTtsFinished();
                }
            });
            return true;
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(() -> {
                try {
                    if (nativeTts != null) {
                        nativeTts.stop();
                    }
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public boolean startVoiceInput(String lang) {
            try {
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, (lang != null && !lang.isEmpty()) ? lang : "hi-IN");
                intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Motka & Motki se baat karein...");
                startActivityForResult(intent, REQ_VOICE_INPUT);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        private boolean launchPackage(String pkg) {
            try {
                Intent intent = getPackageManager().getLaunchIntentForPackage(pkg);
                if (intent != null) {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                    return true;
                }
            } catch (Exception ignored) {
            }
            return false;
        }

        @JavascriptInterface
        public boolean openWhatsApp() {
            if (launchPackage("com.whatsapp")) return true;
            if (launchPackage("com.whatsapp.w4b")) return true;
            return openUrl("https://wa.me/");
        }

        @JavascriptInterface
        public boolean openUrl(String rawUrl) {
            try {
                if (rawUrl == null) return false;
                String trimmed = rawUrl.trim();
                if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
                    return false;
                }
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(trimmed));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean openApp(String appName) {
            if (appName == null) return false;
            String key = appName.trim().toLowerCase();
            if (key.contains("whatsapp")) return openWhatsApp();
            if (key.contains("youtube")) return launchPackage("com.google.android.youtube") || openUrl("https://www.youtube.com/");
            if (key.contains("instagram")) return launchPackage("com.instagram.android") || openUrl("https://www.instagram.com/");
            if (key.contains("chrome")) return launchPackage("com.android.chrome") || openUrl("https://www.google.com/");
            if (key.contains("map")) return launchPackage("com.google.android.apps.maps") || openUrl("https://maps.google.com/");
            if (key.contains("spotify")) return launchPackage("com.spotify.music") || openUrl("https://open.spotify.com/");
            if (key.contains("gmail") || key.contains("mail")) return launchPackage("com.google.android.gm") || openUrl("https://mail.google.com/");
            if (key.contains("setting")) {
                try {
                    Intent i = new Intent(Settings.ACTION_SETTINGS);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }
            if (key.contains("phone") || key.contains("dial")) {
                try {
                    Intent i = new Intent(Intent.ACTION_DIAL);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }
            if (key.contains("contact")) {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, ContactsContract.Contacts.CONTENT_URI);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }
            return false;
        }

        @JavascriptInterface
        public boolean makeCall(String phoneNumber) {
            try {
                if (phoneNumber == null || phoneNumber.trim().isEmpty()) return false;
                Uri telUri = Uri.parse("tel:" + Uri.encode(phoneNumber.trim()));
                boolean canCallDirectly = ContextCompat.checkSelfPermission(
                    MainActivity.this, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;
                Intent intent = new Intent(canCallDirectly ? Intent.ACTION_CALL : Intent.ACTION_DIAL, telUri);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String callContact(String contactName) {
            JSONObject out = new JSONObject();
            try {
                if (contactName == null || contactName.trim().isEmpty()) {
                    out.put("status", "not_found");
                    out.put("message", "Contact name is empty.");
                    return out.toString();
                }
                if (ContextCompat.checkSelfPermission(
                        MainActivity.this, Manifest.permission.READ_CONTACTS)
                        != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[]{Manifest.permission.READ_CONTACTS},
                        REQ_CONTACTS
                    );
                    out.put("status", "denied");
                    out.put("message", "Please allow Contacts permission on your phone and ask me again.");
                    return out.toString();
                }

                String query = contactName.trim().toLowerCase();
                Map<String, String> found = new LinkedHashMap<>();
                Cursor cursor = getContentResolver().query(
                    ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    new String[]{
                        ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                        ContactsContract.CommonDataKinds.Phone.NUMBER
                    },
                    null,
                    null,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC"
                );
                if (cursor != null) {
                    try {
                        int nameIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME);
                        int numIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER);
                        while (cursor.moveToNext()) {
                            String name = nameIdx >= 0 ? cursor.getString(nameIdx) : null;
                            String num = numIdx >= 0 ? cursor.getString(numIdx) : null;
                            if (name != null && num != null && name.toLowerCase().contains(query)) {
                                if (!found.containsKey(name)) {
                                    found.put(name, num);
                                }
                            }
                        }
                    } finally {
                        cursor.close();
                    }
                }

                if (found.isEmpty()) {
                    out.put("status", "not_found");
                    out.put("message", "No contact found matching " + contactName + ".");
                    return out.toString();
                }
                if (found.size() > 1) {
                    JSONArray arr = new JSONArray();
                    for (Map.Entry<String, String> entry : found.entrySet()) {
                        JSONObject item = new JSONObject();
                        item.put("name", entry.getKey());
                        item.put("phone", entry.getValue());
                        arr.put(item);
                    }
                    out.put("status", "ambiguous");
                    out.put("matches", arr);
                    out.put("message", "Found " + found.size() + " matching contacts. Which one should I call?");
                    return out.toString();
                }
                Map.Entry<String, String> single = found.entrySet().iterator().next();
                makeCall(single.getValue());
                out.put("status", "ok");
                out.put("message", "Calling " + single.getKey() + ".");
                return out.toString();
            } catch (Exception e) {
                try {
                    out.put("status", "not_found");
                    out.put("message", "Could not search device contacts.");
                } catch (Exception ignored) {}
                return out.toString();
            }
        }
    }
}
`;
  fs.writeFileSync(mainActPath, patchedJava, 'utf8');
  console.log('[Android Patch] Patched MainActivity.java with auto-landscape, immersive fullscreen, native TextToSpeech, Voice Recognizer & AndroidBridge.');
} else if (mainActPath) {
  console.log('[Android Patch] Found Kotlin MainActivity at', mainActPath);
}
