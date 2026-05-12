# FGPTI - Financial Document Processing AI

## Project Overview
Advanced AI-powered financial document processing system with React Native frontend and FastAPI backend.

## Architecture

### Backend (b/)
- **FastAPI Server**: RESTful API with auto-documentation
- **Core Modules**: Modular AI services architecture
- **Pure Summarization**: Isolated service fixing length issues
- **Multi-Model Support**: Gemini, Groq, FLAN-T5, Presidio

### Frontend (f/)
- **React Native**: Cross-platform mobile app
- **Expo Framework**: Rapid development and deployment
- **Smart API Discovery**: Auto-detects backend endpoints
- **Offline Support**: Caches results and handles network issues

## Key Features

### 📄 Document Processing
- **PDF/Word Support**: Extract text from various formats
- **OCR Integration**: Handle image-based documents
- **Metadata Extraction**: File info, creation dates, authors

### 🤖 AI Summarization
- **Length-Based Types**: Brief (50-150), Standard (150-300), Comprehensive (300-600), Detailed (500-1000+)
- **Pure Service**: Isolated from Q&A to prevent interference
- **Model Selection**: Auto-routes to best AI model based on complexity
- **Quality Control**: Retry logic ensures proper length

### 🔐 PII Masking
- **Presidio Integration**: Advanced entity recognition
- **Gemini Enhancement**: AI-powered context-aware masking
- **Structure Preservation**: Maintains document formatting
- **Chunking Support**: Handles large documents efficiently

### ❓ Question & Answer
- **Vector Database**: ChromaDB for document context
- **Semantic Search**: Find relevant information quickly
- **Multi-Model**: FLAN-T5 for speed, Gemini for quality

### 📊 Classification
- **Document Types**: Bank statements, invoices, contracts, reports
- **Confidence Scoring**: AI confidence in classification
- **Metadata Enhancement**: Adds classification to document info

## Recent Fixes

### ✅ Summarization Length Issue
**Problem**: All summary types producing single sentences instead of requested length
**Root Cause**: Q&A components forcing FLAN-T5 usage (512 token limit)
**Solution**: Created pure summarization service isolated from Q&A

### ✅ Model Selection Logic
**Problem**: System preferring local models over requested API models
**Solution**: Enhanced model selection to respect explicit model requests

### ✅ Token Limit Errors
**Problem**: Large documents hitting FLAN-T5 token limits
**Solution**: Force Gemini usage for comprehensive summaries and large documents

## File Structure

```
b/                          # Backend
├── main.py                 # FastAPI server with endpoints
├── core/
│   ├── ai_services.py      # Original AI service (Q&A integrated)
│   ├── pure_summarization.py  # NEW: Isolated summarization service
│   ├── llm_manager.py      # Multi-model management and routing
│   ├── models.py           # Pydantic data models
│   ├── config.py           # Configuration and API keys
│   └── document_processor.py  # PDF/Word text extraction
└── legacy.py               # Backward compatibility utilities

f/                          # Frontend
├── App.js                  # Main React Native app
├── services/
│   └── api.js              # Backend communication with auto-discovery
├── screens/
│   ├── SummarizationScreen.js  # Document upload and summarization
│   ├── QnAScreen.js        # Question answering interface
│   ├── MaskingScreen.js    # PII masking interface
│   └── ClassificationScreen.js # Document classification
└── config/
    ├── models.js           # AI model configurations
    └── network.js          # Network discovery settings
```

## API Endpoints

### Summarization
- `POST /summarize` - Text summarization
- `POST /upload/summarize` - File upload and summarization

### Q&A
- `POST /answer` - Answer questions about documents
- `POST /upload/answer` - Upload file and ask questions

### PII Masking
- `POST /mask` - Mask PII in text
- `POST /upload/mask` - Upload file and mask PII

### Classification
- `POST /classify` - Classify document type
- `POST /upload/classify` - Upload file and classify

## Configuration

### Backend (.env)
```
GEMINI_API_KEYS=your_gemini_key_1,your_gemini_key_2
GROQ_API_KEYS=your_groq_key_1,your_groq_key_2
LOG_LEVEL=INFO
```

### Frontend (config/models.js)
```javascript
export const modelConfig = {
  defaultSummarizationModel: 'gemini-2.0-flash',
  defaultQnAModel: 'auto',
  summaryTypes: ['brief', 'standard', 'comprehensive', 'detailed']
};
```

## Testing

### Backend Testing
```bash
cd b
python -c "from core.pure_summarization import pure_summarization; print('✓ Pure service loaded')"
```

### API Testing
```bash
# Test summarization endpoint
curl -X POST "http://localhost:8000/summarize" \
  -H "Content-Type: application/json" \
  -d '{"text":"Your text here","min_length":300,"max_length":600,"model":"gemini-2.0-flash"}'
```

### Frontend Testing
```bash
cd f
npx expo start
# Scan QR code or press 'w' for web
```

## Deployment

### Development
1. Start backend: `cd b && python main.py`
2. Start frontend: `cd f && npx expo start`
3. Scan QR code with Expo Go app

### Production
- Backend: Deploy FastAPI to cloud service (AWS, GCP, Azure)
- Frontend: Build APK/IPA with `expo build`

## Performance Metrics

### Summarization
- **Brief**: ~2-5 seconds, 50-150 words
- **Standard**: ~3-8 seconds, 150-300 words
- **Comprehensive**: ~5-15 seconds, 300-600 words
- **Detailed**: ~10-30 seconds, 500-1000+ words

### Document Processing
- **Small PDFs** (<1MB): ~1-3 seconds
- **Large PDFs** (>5MB): ~10-30 seconds
- **OCR Processing**: +50-200% processing time

## Troubleshooting

### Common Issues

1. **"No backend found"**
   - Check if backend is running on port 8000
   - Verify network connectivity
   - Check firewall settings

2. **"Token limit exceeded"**
   - Use pure summarization service
   - Enable Gemini for large documents
   - Check model selection logic

3. **"Summary too short"**
   - Verify pure_summarization.py is being used
   - Check frontend length parameters
   - Review retry logic in logs

## Contributing

1. **Code Style**: Follow existing patterns and add concise comments
2. **Testing**: Test all changes with different document types and sizes
3. **Logging**: Add appropriate debug logging for troubleshooting
4. **Documentation**: Update this README when adding features

## License
Private project - All rights reserved
