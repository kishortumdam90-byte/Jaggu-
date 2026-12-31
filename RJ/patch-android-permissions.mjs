#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

/**
 * Automatically injects Android Microphone (RECORD_AUDIO), Contacts, Phone Dial/Call,
 * App Queries, and WebView + Native AndroidBridge into the Capacitor-generated `android/` project.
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

  if (changed) {
    fs.writeFileSync(manifestPath, xml, 'utf8');
    console.log('[Android Patch] Injected permissions and app queries into AndroidManifest.xml');
  } else {
    console.log('[Android Patch] AndroidManifest.xml already contains required permissions.');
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
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final int REQ_RECORD_AUDIO = 1001;
    private static final int REQ_CONTACTS = 1002;
    private PermissionRequest pendingWebPermissionRequest = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{Manifest.permission.RECORD_AUDIO},
                REQ_RECORD_AUDIO
            );
        }

        if (this.bridge != null && this.bridge.getWebView() != null) {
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
  console.log('[Android Patch] Patched MainActivity.java with runtime RECORD_AUDIO + native AndroidBridge.');
} else if (mainActPath) {
  console.log('[Android Patch] Found Kotlin MainActivity at', mainActPath);
}
