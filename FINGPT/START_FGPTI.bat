@echo off
title FGPTI Project Launcher
color 0A
echo.
echo ========================================
echo    FGPTI - Financial Document AI
echo ========================================
echo.
echo [1/2] Starting Backend Server...
echo.

cd /d "c:\Users\Aaryan\Desktop\t\b"
start "FGPTI Backend" cmd /k "echo Backend Starting... && python main.py"

echo Waiting for backend to initialize...
timeout /t 3 /nobreak > nul

echo.
echo [2/2] Starting Frontend (Expo)...
echo.

cd /d "c:\Users\Aaryan\Desktop\t\f"
start "FGPTI Frontend" cmd /k "echo Frontend Starting... && npx expo start"

echo.
echo ========================================
echo         FGPTI STARTED SUCCESSFULLY!
echo ========================================
echo.
echo Backend:  http://localhost:8000
echo Frontend: Scan QR code or press 'w' for web
echo.
echo Both services are running in separate windows.
echo Close this window when done.
echo.
pause
