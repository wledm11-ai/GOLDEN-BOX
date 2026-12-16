@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js 22 and npm are required. Install them, then run this file again.& exit /b 1)
call npm install
if errorlevel 1 exit /b 1
call npm run android:sync
if errorlevel 1 exit /b 1
echo.
echo Setup complete. Open the android folder in Android Studio.
echo Then choose Build ^> Build Bundle(s) / APK(s) ^> Build APK(s).
pause
