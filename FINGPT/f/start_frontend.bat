@echo off
echo 📱 Starting FGPTI Frontend...
echo.

echo 📋 Checking dependencies...
if not exist node_modules (
    echo 📦 Installing dependencies...
    npm install
    if errorlevel 1 (
        echo ❌ Failed to install dependencies
        pause
        exit /b 1
    )
)

echo 🚀 Starting Expo development server...
npm start

pause
