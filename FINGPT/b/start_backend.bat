@echo off
echo 🔧 Starting FGPTI Backend...
echo.

echo 📋 Checking environment...
if not exist .env (
    echo ⚠️ Warning: .env file not found
    echo Creating template .env file...
    echo # FGPTI Backend Configuration > .env
    echo GEMINI_API_KEY=your_gemini_api_key_here >> .env
    echo GROQ_API_KEY=your_groq_api_key_here >> .env
    echo DEBUG=true >> .env
    echo HOST=0.0.0.0 >> .env
    echo PORT=8000 >> .env
    echo.
    echo ⚠️ Please add your API keys to .env file before starting!
    pause
    exit /b 1
)

echo 📡 Starting FastAPI server...
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

pause
