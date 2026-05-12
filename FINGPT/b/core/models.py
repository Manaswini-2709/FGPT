"""
Simplified Request/Response Models
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

# Base Response
class BaseResponse(BaseModel):
    success: bool = True
    message: str
    processing_time_ms: Optional[float] = None

# Request Models
class TextRequest(BaseModel):
    text: str = Field(..., min_length=1)
    model: str = Field(default="auto")

class SummarizationRequest(TextRequest):
    max_length: int = Field(default=150, ge=50, le=1000)
    min_length: int = Field(default=50, ge=10, le=500)

class QnARequest(BaseModel):
    question: str = Field(..., min_length=1)
    context: Optional[str] = Field(default="")
    model: str = Field(default="auto")
    mode: str = Field(default="document")

class MaskingRequest(TextRequest):
    mask_method: str = Field(default="replace")
    confidence_threshold: float = Field(default=0.8, ge=0.0, le=1.0)
    model: str = Field(default="regex+presidio+spacy")

class ClassificationRequest(TextRequest):
    include_analysis: bool = Field(default=True)

# Response Models
class SummarizationResponse(BaseResponse):
    summary: str
    original_length: int
    summary_length: int
    compression_ratio: float
    model_used: str

class QnAResponse(BaseResponse):
    question: str
    answer: str
    confidence: Optional[float] = None
    sources: Optional[List[str]] = None
    model_used: str
    context_length: int

class EntityInfo(BaseModel):
    text: str
    entity_type: str
    start_pos: int
    end_pos: int
    confidence: float

class MaskingResponse(BaseResponse):
    masked_text: str
    entities_found: List[EntityInfo]
    total_entities: int
    entities_masked: int
    mask_method: str

class ClassificationPrediction(BaseModel):
    label: str
    confidence: float

class ClassificationResponse(BaseResponse):
    predicted_label: str
    confidence: float
    top_predictions: List[ClassificationPrediction]
    model_used: str
    analysis: Optional[str] = None

# Health and System
class HealthResponse(BaseResponse):
    status: str
    version: str
    uptime_seconds: float
    models_loaded: int

class ModelInfo(BaseModel):
    name: str
    provider: str
    status: str
    capabilities: List[str]

class ModelsResponse(BaseResponse):
    models: List[ModelInfo]
    total_models: int

# Document Processing
class DocumentMetadata(BaseModel):
    filename: str
    file_type: str
    file_size_bytes: int
    character_count: int
    word_count: int
    extraction_method: str

class DocumentResponse(BaseResponse):
    text: str
    metadata: DocumentMetadata
    preview: str
