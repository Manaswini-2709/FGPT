"""
FGPTI AI Backend - Restructured for simplicity
Uses simplified core modules while maintaining full compatibility
"""

import time
import logging
from typing import Optional
import uvicorn

from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Import from simplified core structure
from core.config import config
from core.models import *
from core.ai_services import ai_services
from core.pure_summarization import pure_summarization  # NEW: Pure summarization service
from core.document_processor import doc_processor
from core.llm_manager import llm_manager

# Legacy compatibility imports
from legacy import FileValidator, TextProcessor, create_response_with_timing

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FastAPI app
app = FastAPI(
    title="FGPTI AI Backend",
    description="Simplified AI backend for document processing",
    version="3.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup time
start_time = time.time()

# Initialize legacy components for compatibility
file_validator = FileValidator(
    max_file_size=config.max_file_size_mb * 1024 * 1024,
    allowed_types=[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 
        'text/plain',
        'image/jpeg',
        'image/png',
        'image/tiff'
    ]
)

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check"""
    uptime = time.time() - start_time
    available_models = llm_manager.get_available_models()
    
    return HealthResponse(
        message="API is healthy",
        status="healthy",
        version="3.0.0",
        uptime_seconds=uptime,
        models_loaded=len(available_models)
    )

@app.get("/models", response_model=ModelsResponse)
async def get_available_models():
    """Get available models"""
    models = llm_manager.get_available_models()
    
    model_infos = [
        ModelInfo(
            name=m["name"],
            provider=m["provider"],
            status=m["status"],
            capabilities=m["capabilities"]
        )
        for m in models
    ]
    
    return ModelsResponse(
        message="Models retrieved successfully",
        models=model_infos,
        total_models=len(model_infos)
    )

# Text Processing Endpoints
@app.post("/summarize", response_model=SummarizationResponse)
async def summarize_text(request: SummarizationRequest):
    """Summarize text using pure service for accurate length control"""
    start_time = time.time()  # Track API response time
    
    try:
        # Clean and validate input text
        cleaned_text = TextProcessor.clean_text(request.text)
        if not cleaned_text:
            raise HTTPException(status_code=400, detail="No valid text provided")
        
        # Update request with cleaned text
        request.text = cleaned_text
        result = await pure_summarization.summarize_text(request)  # Use PURE service
        
        logger.info(f"Summarization completed in {result.processing_time_ms:.2f}ms")
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Summarization failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/qna", response_model=QnAResponse)
async def answer_question(request: QnARequest):
    """Answer questions using context"""
    start_time = time.time()
    
    try:
        # Clean inputs
        cleaned_question = TextProcessor.clean_text(request.question)
        if not cleaned_question:
            raise HTTPException(status_code=400, detail="No valid question provided")
        
        request.question = cleaned_question
        if request.context:
            request.context = TextProcessor.clean_text(request.context)
        
        # Process Q&A
        result = await ai_services.answer_question(request)
        
        logger.info(f"Q&A completed in {result.processing_time_ms:.2f}ms")
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Q&A failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/mask", response_model=MaskingResponse)
async def mask_pii(request: MaskingRequest):
    """Mask PII in text"""
    start_time = time.time()
    
    try:
        # Clean input text
        cleaned_text = TextProcessor.clean_text(request.text)
        if not cleaned_text:
            raise HTTPException(status_code=400, detail="No valid text provided")
        
        request.text = cleaned_text
        result = await ai_services.mask_pii(request)
        
        logger.info(f"PII masking completed in {result.processing_time_ms:.2f}ms")
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"PII masking failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/classify")
async def classify_text(request: ClassificationRequest):
    """Classify text using AI models"""
    start_time = time.time()
    
    try:
        # Clean input text
        cleaned_text = TextProcessor.clean_text(request.text)
        if not cleaned_text:
            raise HTTPException(status_code=400, detail="No valid text provided")
        
        request.text = cleaned_text
        result = await ai_services.classify_document(request)
        
        # Create response with classification field for integration test compatibility
        response_data = {
            "classification": {
                "predicted_label": result.predicted_label,
                "confidence": result.confidence,
                "top_predictions": [pred.dict() for pred in result.top_predictions],
                "analysis": result.analysis
            },
            "model_used": result.model_used,
            "processing_time_ms": result.processing_time_ms
        }
        
        logger.info(f"Classification completed in {result.processing_time_ms:.2f}ms")
        return response_data
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Classification failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# File Processing Endpoints
@app.post("/upload/summarize")
async def upload_and_summarize(
    file: UploadFile = File(...),
    max_length: int = 150,  # Target summary length
    min_length: int = 50,   # Minimum summary length
    model: str = "auto",    # AI model preference
    use_ocr: bool = True    # Enable OCR for image-based PDFs
):
    """Upload document and summarize using pure service (no Q&A interference)"""
    start_time = time.time()  # Track processing time
    
    try:
        # Read and validate uploaded file
        file_content = await file.read()
        validation = file_validator.validate_file(file_content, file.filename)
        if not validation["valid"]:
            raise HTTPException(status_code=400, detail=validation["errors"])
        
        # Extract text from document (PDF, Word, etc.)
        doc_result = await doc_processor.process_document(file_content, file.filename, use_ocr=use_ocr)
        
        # Summarize extracted text using PURE service (no Q&A interference)
        summary_request = SummarizationRequest(
            text=doc_result.text,
            max_length=max_length,
            min_length=min_length,
            model=model
        )
        
        # Use pure summarization service to avoid Q&A component conflicts
        summary_result = await pure_summarization.summarize_text(summary_request)
        
        # Combine results
        return create_response_with_timing(
            True, "Document uploaded and summarized successfully", 
            start_time,
            summary=summary_result.summary,
            model_used=summary_result.model_used,
            document={
                "metadata": doc_result.metadata.dict(),
                "preview": doc_result.preview
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Upload and summarize failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/upload/qna")
async def upload_and_ask(
    file: UploadFile = File(...),
    question: str = Form(""),
    model: str = Form("auto"),
    mode: str = Form("document"),
    use_ocr: bool = Form(True)
):
    """Upload document and ask question"""
    start_time = time.time()
    
    try:
        if not question.strip():
            raise HTTPException(status_code=400, detail="Question is required")
        
        # Read and validate file
        file_content = await file.read()
        validation = file_validator.validate_file(file_content, file.filename)
        if not validation["valid"]:
            raise HTTPException(status_code=400, detail=validation["errors"])
        
        # Process document
        doc_result = await doc_processor.process_document(file_content, file.filename, use_ocr=use_ocr)
        
        # Answer question using document content
        qna_request = QnARequest(
            question=question,
            context=doc_result.text,
            model=model,
            mode="document"
        )
        
        qna_result = await ai_services.answer_question(qna_request)
        
        # Return simplified format for frontend compatibility
        processing_time = (time.time() - start_time) * 1000
        
        return {
            "success": True,
            "message": "Document uploaded and question answered successfully",
            "answer": qna_result.answer,
            "sources": qna_result.sources,
            "confidence": qna_result.confidence,
            "model_used": qna_result.model_used,
            "processing_time_ms": processing_time,
            "timestamp": time.time()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Upload and Q&A failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/upload/classify")
async def upload_and_classify(
    file: UploadFile = File(...),
    model: str = "auto",
    use_ocr: bool = True,
    include_analysis: bool = True
):
    """Upload document and classify"""
    start_time = time.time()
    
    try:
        # Read and validate file
        file_content = await file.read()
        validation = file_validator.validate_file(file_content, file.filename)
        if not validation["valid"]:
            raise HTTPException(status_code=400, detail=validation["errors"])
        
        # Process document
        doc_result = await doc_processor.process_document(file_content, file.filename, use_ocr=use_ocr)
        
        # Classify document
        classification_request = ClassificationRequest(
            text=doc_result.text,
            model=model,
            include_analysis=include_analysis
        )
        
        classification_result = await ai_services.classify_document(classification_request)
        
        # Combine results
        return create_response_with_timing(
            True, "Document uploaded and classified successfully", 
            start_time,
            classification=classification_result.dict(),
            document={
                "metadata": doc_result.metadata.dict(),
                "preview": doc_result.preview
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Upload and classify failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/upload/mask")
async def upload_and_mask(
    file: UploadFile = File(...),
    mask_method: str = "replace",
    confidence_threshold: float = 0.8,
    use_gemini: bool = False,
    model: str = "regex+presidio+spacy"
):
    """Upload document and perform PII masking"""
    start_time = time.time()
    
    try:
        # Read and validate file
        file_content = await file.read()
        validation = file_validator.validate_file(file_content, file.filename)
        if not validation["valid"]:
            raise HTTPException(status_code=400, detail=validation["errors"])
        
        # Process document
        doc_result = await doc_processor.process_document(file_content, file.filename, use_ocr=True)
        
        # Validate model
        valid_models = ["regex+presidio+spacy", "gemini-2.0-flash", "auto"]
        if model not in valid_models:
            raise HTTPException(status_code=400, detail=f"Invalid model '{model}'. Supported models: {valid_models}")
        
        # Mask PII in document
        mask_request = MaskingRequest(
            text=doc_result.text,
            mask_method=mask_method,
            confidence_threshold=confidence_threshold,
            model=model
        )
        
        mask_result = await ai_services.mask_pii(mask_request)
        
        # Combine results
        return create_response_with_timing(
            True, "Document uploaded and PII masked successfully", 
            start_time,
            masking=mask_result.dict(),
            document={
                "metadata": doc_result.metadata.dict(),
                "preview": doc_result.preview
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Upload and mask failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Utility Endpoints
@app.get("/stats")
async def get_usage_stats():
    """Get usage statistics"""
    try:
        service_status = ai_services.get_service_status()
        
        return {
            "success": True,
            "message": "Usage statistics retrieved successfully",
            "service_status": service_status,
            "timestamp": time.time()
        }
        
    except Exception as e:
        logger.error(f"Failed to get stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Error handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler"""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Internal server error",
            "error_type": type(exc).__name__,
            "timestamp": time.time()
        }
    )

if __name__ == "__main__":
    logger.info("Starting FGPTI AI Backend v3.0.0")
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=config.port,
        reload=config.debug,
        log_level="info" if not config.debug else "debug"
    )
