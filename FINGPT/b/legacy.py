"""
Legacy compatibility layer
Maps old imports to new simplified structure
"""

# Import simplified classes and map to old names
from core.config import config as Settings, config
from core.models import *
from core.ai_services import ai_services as AIServices
from core.document_processor import doc_processor as DocumentProcessor
from core.llm_manager import llm_manager as LLMManager

# For backward compatibility with existing imports
def get_settings():
    return config

# Legacy class wrappers
class FileValidator:
    def __init__(self, max_file_size=50*1024*1024, allowed_types=None):
        self.max_file_size = max_file_size
        self.allowed_types = allowed_types or []
    
    def validate_file(self, content, filename):
        return {
            "valid": len(content) <= self.max_file_size,
            "errors": [] if len(content) <= self.max_file_size else ["File too large"],
            "file_info": {"filename": filename, "size_bytes": len(content)}
        }

class TextProcessor:
    @staticmethod
    def clean_text(text):
        if not text:
            return ""
        return ' '.join(text.split()).strip()

def create_response_with_timing(success, message, start_time, **kwargs):
    import time
    processing_time = (time.time() - start_time) * 1000
    response = {
        "success": success,
        "message": message,
        "processing_time_ms": processing_time,
        "timestamp": time.time()
    }
    response.update(kwargs)
    return response

# For simple_qna_service compatibility
class SimpleQnAService:
    async def process_document(self, content, filename):
        # Store context in AI services for Q&A
        from core.ai_services import ai_services
        await ai_services._store_context(content)
        return {"success": True, "chunks_processed": 1}
    
    async def answer_question(self, question, mode="document", model="gemini"):
        from core.models import QnARequest
        from core.ai_services import ai_services
        
        request = QnARequest(question=question, model=model, mode=mode)
        result = await ai_services.answer_question(request)
        
        return {
            "answer": result.answer,
            "mode": mode,
            "model": model,
            "success": True
        }

simple_qna_service = SimpleQnAService()

# For enhanced_qna_service compatibility  
enhanced_qna_service = simple_qna_service
