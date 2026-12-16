# GOLDEN BOX — Android TV wrapper

The web interface is packaged with Capacitor as an Android application.

- App name: GOLDEN BOX
- Application ID: `com.goldenbox.tv`
- Orientation: landscape
- Android TV launcher category: enabled
- Web source: `dist/`

## Build prerequisites

Install Android Studio or the Android command-line SDK, JDK 21, and Android SDK Platform 36 / Build Tools. Then set `ANDROID_HOME` or create `android/local.properties` with a valid `sdk.dir`.

## Build commands

```bash
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

The debug APK is created at:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Install it on a connected Android TV device with:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

For a production APK, create a private signing keystore and configure Gradle signing. Do not commit the keystore or passwords.
