# Motka & Motki — Real Living 3D World 3.0 APK Guide (RJ Folder)

Is cloud workspace me **Java / Gradle / Android SDK** install nahi hai, isliye direct `.apk` binary file yahan compile nahi ki ja sakti.  
Is **RJ** folder me v3.0 Android APK banane ke liye sabhi build scripts aur Capacitor config ready rakhi gayi hain.

## Lightweight Base App (~54.2 MB Target) + 10 Modular HD Packs
- Core Android WebView bundle lightweight rakha gaya hai taaki APK install tez ho.
- Baaki 10 HD World Expansion Packs (`pack_1_city` se `pack_10_objects`) app ke **Download Center** se live SHA-256 verified HTTP streams (`/api/packs/:packId`) ke zariye download aur Cache Storage me store hote hain.

## Option 1: Apne PC par 1-Command APK (Capacitor + Android Studio)
1. Is project ko GitHub ya ZIP me download karein.
2. PC par **Node.js 18+**, **Java 17+**, aur **Android Studio (Android SDK)** install karein.
3. Terminal me run karein:
   ```bash
   bash RJ/build-apk.sh
   ```
4. Build complete hone ke baad `RJ/MotkaMotki.apk` taiyaar mil jayega!

> **Voice, Audio & Storage Permissions (Auto-Patched):** `RJ/build-apk.sh` automatically runs `RJ/patch-android-permissions.mjs` to inject `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK` into `android/app/src/main/AndroidManifest.xml` AND configures `MainActivity.java` with `WebChromeClient.onPermissionRequest` + runtime `ActivityCompat.requestPermissions(RECORD_AUDIO)` so Android Phone Settings always shows Microphone permission and prompts the user cleanly!

> **Important Backend Note:** Motka & Motki ke Gemini AI conversation, Dual Hindi Voice (`gemini-3.8-flash-tts`), aur 10 Modular HD Pack streams (`/api/chat/*`, `/api/tts`, `/api/transcribe`, `/api/packs/*`) aapke deployed HTTPS server par chalte hain. APK ke `RJ/capacitor.config.json` me `"server": { "url": "https://YOUR_DEPLOYED_URL" }` set karke build karein taaki AI chat, voices aur pack downloads APK ke andar live kaam karein.

## Option 2: Bina Android Studio ke APK (PWABuilder)
1. App ko AI Studio se **Publish** karein (public HTTPS URL milega).
2. [PWABuilder](https://www.pwabuilder.com/) par woh URL paste karein.
3. **Package for Stores → Android** choose karke direct signed `.apk` / `.aab` download karein.
