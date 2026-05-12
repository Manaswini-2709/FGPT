@echo off
title FGPTI Project Launcher
cls
echo.
echo FGPTI - Financial Document Processing AI
echo ==========================================
echo.

REM Set project path (current directory)
set "PROJECT_PATH=%CD%"
echo Project Location: %PROJECT_PATH%
echo.

REM Validate project structure
if not exist "b\main.py" (
    echo ERROR: Backend not found!
    echo Expected: %PROJECT_PATH%\b\main.py
    echo.
    echo Make sure you're running this from the correct project directory.
    pause
    exit /b 1
)

if not exist "f\package.json" (
    echo ERROR: Frontend not found!
    echo Expected: %PROJECT_PATH%\f\package.json
    echo.
    echo Make sure you're running this from the correct project directory.
    pause
    exit /b 1
)

echo Project structure validated!
echo.

REM Check and install frontend dependencies
echo Checking frontend dependencies...
if not exist "f\node_modules" (
    echo Installing frontend dependencies (this may take a few minutes)
    cd f
    call npm install
    if errorlevel 1 (
        echo Failed to install frontend dependencies!
        echo Please check your Node.js installation and internet connection.
        pause
        exit /b 1
    )
    cd ..
    echo Frontend dependencies installed successfully!
) else (
    echo Frontend dependencies already installed
)

echo.
echo Starting FGPTI Backend Server...
start "FGPTI Backend" cmd /k "cd /d \"%PROJECT_PATH%\b\" && echo. && echo FGPTI Backend Server && echo URL: http://localhost:8000 && echo Docs: http://localhost:8000/docs && echo. && python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

echo Waiting for backend to initialize...
timeout /t 8 /nobreak >nul

echo.
echo Starting FGPTI Frontend (Expo)...
start "FGPTI Frontend" cmd /k "cd /d \"%PROJECT_PATH%\f\" && echo. && echo FGPTI Frontend (React Native) && echo Expo DevTools will open automatically && echo Install Expo Go app on your phone to test && echo. && npm start"

echo Waiting for frontend to initialize...
timeout /t 6 /nobreak >nul

echo.
echo Opening API Documentation...
start http://localhost:8000/docs

echo.
echo FGPTI PROJECT IS NOW RUNNING!
echo.
echo Service Information:
echo    Backend API: http://localhost:8000
echo    API Documentation: http://localhost:8000/docs
echo    Frontend: Expo DevTools (opens automatically)
echo.
echo Quick Health Check:
echo    http://localhost:8000/health
echo    http://localhost:8000/models
echo.
echo Mobile App Instructions:
echo    1. Install "Expo Go" app on your phone/tablet
echo    2. Scan the QR code from Expo DevTools
echo    3. The mobile app will connect to the backend automatically
echo.
echo Available Features:
echo    Document Summarization (PDF, DOCX, Images)
echo    Document Classification 
echo    Question and Answer (Document-based or General)
echo    PII Masking and Privacy Protection
echo.
echo To Stop Services:
echo    Close the "FGPTI Backend" and "FGPTI Frontend" terminal windows
echo.
echo Press any key to exit this launcher...
pause >nul
