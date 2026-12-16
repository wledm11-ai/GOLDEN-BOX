# GOLDEN BOX — Android TV wrapper

The web interface is packaged with Capacitor as an Android application.

- App name: GOLDEN BOX
- Application ID: `com.goldenbox.tv`
- Orientation: landscape
- Android TV launcher category: enabled
- Web source: `dist/`

## Build prerequisites

Install Node.js 22, Android Studio, JDK 21, and Android SDK Platform 36 / Build Tools. Then set `ANDROID_HOME` or create `android/local.properties` with a valid `sdk.dir`.

Important: do not open the `android` folder in Android Studio before installing the Node dependencies. Capacitor's `:capacitor-android` module is generated from `node_modules/@capacitor/android`; without it Gradle reports `No matching variant of project :capacitor-android was found`.

From the project root, run the included setup script first:

```bash
./setup-android.sh
```

On Windows, double-click `setup-android.bat` or run it from Command Prompt. After it finishes, open the `android/` folder in Android Studio and sync Gradle.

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
