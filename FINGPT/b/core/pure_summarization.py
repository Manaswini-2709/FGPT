"""
Pure Summarization Service - Isolated from Q&A
Fixes the summarization length issue by bypassing Q&A components
"""
import asyncio
import time
import logging
from typing import Dict, Any
from .llm_manager import llm_manager  # Access to AI models
from .models import SummarizationRequest, SummarizationResponse  # Data structures

logger = logging.getLogger(__name__)

class PureSummarizationService:
    """Pure summarization service without Q&A interference"""
    
    async def summarize_text(self, request: SummarizationRequest) -> SummarizationResponse:
        """Pure summarization without any Q&A components"""
        start_time = time.time()  # Track processing time
        
        try:
            # Calculate input metrics for optimization
            input_words = len(request.text.split())
            input_chars = len(request.text)
            
            # Debug logging for troubleshooting
            logger.info(f"=== PURE SUMMARIZATION START ===")
            logger.info(f"Request: min_length={request.min_length}, max_length={request.max_length}, model={request.model}")
            logger.info(f"Input: {input_words} words, {input_chars} characters")
            
            # Map length ranges to summary types (matches frontend exactly)
            if request.max_length <= 150:
                summary_type = 'brief'  # 50-150 words
            elif request.max_length <= 300:
                summary_type = 'standard'  # 150-300 words
            elif request.max_length <= 600:
                summary_type = 'comprehensive'  # 300-600 words
            else:
                summary_type = 'detailed'  # 500-1000+ words
            
            logger.info(f"Detected summary type: {summary_type} based on max_length={request.max_length}")
            
            # Force Gemini for complex summaries (prevents FLAN-T5 token limits)
            selected_model = request.model
            if summary_type in ['comprehensive', 'detailed'] or input_words > 1000:
                selected_model = "gemini-2.0-flash"  # High-capacity model
                logger.info(f"Forcing Gemini model for {summary_type} summary or large document")
            
            # Use exact frontend requirements (no dynamic adjustment)
            dynamic_min = request.min_length
            dynamic_max = request.max_length
            
            logger.info(f"Target: {dynamic_min}-{dynamic_max} words")
            
            # Create type-specific prompts with strict word count enforcement
            if summary_type == 'brief':
                prompt = f"""Write a brief summary that is EXACTLY {dynamic_min} to {dynamic_max} words. Count your words carefully.

{request.text}

Write exactly {dynamic_min}-{dynamic_max} words:"""
            
            elif summary_type == 'standard':
                prompt = f"""Write a standard summary that is EXACTLY {dynamic_min} to {dynamic_max} words. Include all key information. Count your words carefully.

{request.text}

Write exactly {dynamic_min}-{dynamic_max} words:"""
            
            elif summary_type == 'comprehensive':
                prompt = f"""Write a comprehensive, detailed summary that is EXACTLY {dynamic_min} to {dynamic_max} words. Cover all major topics, findings, and details. This must be substantial - multiple paragraphs. Count your words carefully.

{request.text}

Write exactly {dynamic_min}-{dynamic_max} words:"""
            
            else:  # detailed
                prompt = f"""Write an extensive, detailed summary that is EXACTLY {dynamic_min} to {dynamic_max} words. Provide thorough analysis covering all topics, methodologies, findings, and implications. This must be very comprehensive - multiple detailed paragraphs. Count your words carefully.

{request.text}

Write exactly {dynamic_min}-{dynamic_max} words:"""
            
            # High token limit for complex summaries
            max_tokens = max(dynamic_max * 5, 3000)
            
            logger.info(f"Generating with model: {selected_model}, max_tokens: {max_tokens}")
            
            # Generate summary with optimized parameters
            result = await llm_manager.generate(
                prompt=prompt,
                capability="summarization",
                model=selected_model,  # Specific model selection
                max_tokens=max_tokens,  # Generous token limit
                temperature=0.3,  # Focused output
                top_p=0.9  # Quality control
            )
            
            if not result["success"]:
                raise ValueError(result["content"])
            
            # Extract and analyze result
            summary = result["content"].strip()
            summary_words = len(summary.split())
            
            logger.info(f"Generated: {summary_words} words")
            logger.info(f"Summary preview: {summary[:100]}...")
            
            # Quality control: retry if significantly off target
            if summary_words < dynamic_min * 0.7:
                logger.warning(f"Summary too short: {summary_words}/{dynamic_min} words, retrying...")
                
                # More aggressive retry prompt
                retry_prompt = f"""The previous summary was too short. You MUST write EXACTLY {dynamic_min} to {dynamic_max} words. Be more detailed and comprehensive.

{request.text}

Write exactly {dynamic_min}-{dynamic_max} words with full detail:"""
                
                # Retry with different parameters
                retry_result = await llm_manager.generate(
                    prompt=retry_prompt,
                    capability="summarization",
                    model=selected_model,
                    max_tokens=max_tokens,
                    temperature=0.4,  # Slightly higher for variety
                    top_p=0.95  # More creative
                )
                
                # Use better result
                if retry_result["success"]:
                    retry_summary = retry_result["content"].strip()
                    retry_words = len(retry_summary.split())
                    if retry_words > summary_words:  # Prefer longer summary
                        summary = retry_summary
                        summary_words = retry_words
                        logger.info(f"Used retry: {retry_words} words")
            
            # Calculate final metrics
            original_length = len(request.text)
            summary_length = len(summary)
            compression_ratio = summary_length / original_length if original_length > 0 else 0
            processing_time = (time.time() - start_time) * 1000
            
            # Final status logging
            logger.info(f"=== PURE SUMMARIZATION COMPLETE ===")
            logger.info(f"Final: {summary_words} words, target: {dynamic_min}-{dynamic_max}")
            
            # Return structured response
            return SummarizationResponse(
                message=f"Text summarized successfully ({summary_type} type)",
                summary=summary,
                original_length=original_length,
                summary_length=summary_length,
                compression_ratio=compression_ratio,
                model_used=result["model"],
                processing_time_ms=processing_time
            )
            
        except Exception as e:
            logger.error(f"Pure summarization failed: {e}")
            raise

# Create singleton instance for API use
pure_summarization = PureSummarizationService()
