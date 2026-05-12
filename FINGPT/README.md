# 🎯 FGPTI - Financial Document Processing AI

Lightweight AI-powered system for financial document processing with multiple models and intelligent routing.

## 🚀 Quick Start

**Single Command:**
```bash
LAUNCH.bat
```

This will start both backend and frontend automatically with full validation and setup.

## 📁 Project Structure

```
fgpti/
├── b/                          # 🔧 Backend (FastAPI + AI Models)
│   ├── main.py                 # FastAPI application
│   ├── services.py             # AI processing services
│   ├── llm_manager.py          # Intelligent model routing
│   ├── simple_qna_service.py   # Basic Q&A service
│   ├── enhanced_qna_service.py # Advanced Q&A with ChromaDB
│   ├── config.py               # Configuration management
│   ├── models.py               # Data models
│   ├── utils.py                # Utility functions
│   ├── requirements.txt        # Python dependencies
│   ├── .env                    # Environment variables
│   └── start_backend.bat       # Backend startup script
│
├── f/                          # 📱 Frontend (React Native + Expo)
│   ├── App.js                  # Main application
│   ├── screens/                # UI screens
│   │   ├── SummarizationScreen.js
│   │   ├── ClassificationScreen.js
│   │   ├── QnAScreen.js
│   │   └── MaskingScreen.js
│   ├── services/
│   │   └── api.js              # Backend API integration
│   ├── config/
│   │   └── models.js           # Model configurations
│   ├── utils/                  # Utility components
│   ├── package.json            # Node.js dependencies
│   └── start_frontend.bat      # Frontend startup script
│
├── samples/                    # � Sample documents
└── start-all.bat              # 🚀 One-click startup
```

## 🤖 Supported AI Models

### Summarization (5 models)
- FLAN-T5 Base (Local)
- FLAN-T5 Large (API)
- Gemini 2.0 Flash
- Gemini 2.0 Flash Lite
- Llama 4 Scout 17B

### Classification (4 models)
- RoBERTa Base (Local)
- Gemini 2.0 Flash
- Gemini 2.0 Flash Lite
- Llama 3.3 70B Versatile

### Question & Answer (4 models)
- FLAN-T5 Base (Local)
- Gemini 2.0 Flash
- Gemini 2.0 Flash Lite
- Llama 3.3 70B Versatile

### PII Masking (2 models)
- Traditional Pipeline (spaCy + Presidio)
- Gemini Enhanced Detection

## 🛠️ Manual Setup

### Backend Setup
```bash
cd b
pip install -r requirements.txt
# Configure API keys in .env file
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Setup
```bash
cd f
npm install
npm start
```

## 📊 API Endpoints

- `GET /health` - System health check
- `GET /models` - Available models
- `POST /summarize` - Text summarization
- `POST /classify` - Document classification
- `POST /qna` - Question answering
- `POST /mask` - PII masking
- `POST /upload/*` - File processing endpoints
- `GET /docs` - Interactive API documentation

## 🔧 Configuration

1. **API Keys**: Configure in `b/.env`
2. **Model Settings**: Modify `b/config.py`
3. **Frontend Config**: Update `f/config/models.js`

## 📱 Features

- 📄 Multi-format document upload (PDF, DOCX, TXT)
- 🤖 Intelligent model selection and load balancing
- 📝 Real-time processing with progress indicators
- 📥 PDF/TXT export functionality
- 🔒 PII detection and masking
- 📊 Usage analytics and monitoring

## 🎯 System Status

✅ **Backend**: Fully functional with all models  
✅ **Frontend**: All screens and buttons working  
✅ **Integration**: Complete API connectivity  

**Ready for production deployment!** 🚀
