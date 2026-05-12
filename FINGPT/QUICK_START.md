# 🚀 FGPTI Project - Quick Start Guide

## ✅ How to Run Your Project

### **Option 1: RUN_PROJECT.bat (Recommended)**
```cmd
RUN_PROJECT.bat
```
- ✅ Works from any location
- ✅ Auto-detects project directory
- ✅ Checks dependencies
- ✅ Most reliable startup

### **Option 2: Manual Startup**
```cmd
# Terminal 1 - Backend
cd b
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 - Frontend  
cd f
npm start
```

## 🔧 Troubleshooting

### Problem: "Filename, directory name, or volume label syntax is incorrect"
**Solution:** Make sure you're in the correct directory
```cmd
cd "C:\Users\Aaryan\Desktop\t\fgpti"
RUN_PROJECT.bat
```

### Problem: "npm error Missing script: start"
**Solution:** Install dependencies first
```cmd
cd f
npm install
npm start
```

### Problem: Backend not starting
**Solution:** Check Python and dependencies
```cmd
cd b
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

## 📱 Mobile App Connection

1. **Start project**: `RUN_PROJECT.bat`
2. **Install Expo Go** on your phone
3. **Scan QR code** from Expo DevTools
4. **App connects automatically** to backend

## 🌐 Service URLs

- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs  
- **Frontend**: Expo DevTools (auto-opens)

## 📁 Project Structure

```
fgpti/
├── RUN_PROJECT.bat     ← Use this to start everything
├── b/                  ← Backend (Python/FastAPI)
├── f/                  ← Frontend (React Native/Expo)
└── samples/            ← Test documents
```

## 🎯 Quick Test

After starting, test these URLs:
- http://localhost:8000/health
- http://localhost:8000/docs

**Everything working? You're ready to go!** 🚀
