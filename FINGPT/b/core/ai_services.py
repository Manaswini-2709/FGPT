"""
Simplified AI Services
"""
import time
import re
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime

# NLP Libraries (load on demand)
from presidio_analyzer import AnalyzerEngine
from presidio_anonymizer import AnonymizerEngine
import chromadb
from sentence_transformers import SentenceTransformer

from .models import *
from .llm_manager import llm_manager

logger = logging.getLogger(__name__)

class SimpleAIServices:
    """Simplified AI services"""
    
    def __init__(self):
        # Lazy loading of heavy models
        self._presidio_analyzer = None
        self._presidio_anonymizer = None
        self._chroma_client = None
        self._collection = None
        self._embeddings = None
        
        # Load essential models
        self._init_essential()
    
    def _init_essential(self):
        """Initialize essential models"""
        try:
            self._presidio_analyzer = AnalyzerEngine()
            self._presidio_anonymizer = AnonymizerEngine()
            logger.info("Loaded PII detection models")
        except Exception as e:
            logger.error(f"Failed to load PII models: {e}")
    
    def _get_embeddings(self):
        """Get embeddings model (lazy loading)"""
        if self._embeddings is None:
            try:
                self._embeddings = SentenceTransformer('all-MiniLM-L6-v2')
                logger.info("Loaded embeddings model")
            except Exception as e:
                logger.error(f"Failed to load embeddings: {e}")
                self._embeddings = False
        return self._embeddings
    
    def _get_chroma(self):
        """Get ChromaDB collection (lazy loading)"""
        if self._chroma_client is None:
            try:
                self._chroma_client = chromadb.Client()
                try:
                    self._collection = self._chroma_client.get_collection("documents")
                except:
                    self._collection = self._chroma_client.create_collection("documents")
                logger.info("Initialized ChromaDB")
            except Exception as e:
                logger.error(f"Failed to initialize ChromaDB: {e}")
                self._chroma_client = False
        return self._collection
    
    async def summarize_text(self, request: SummarizationRequest) -> SummarizationResponse:
        """Summarize text with dynamic length based on input size and type"""
        start_time = time.time()
        
        try:
            # Calculate input size and adjust summary length dynamically
            input_words = len(request.text.split())
            input_chars = len(request.text)
            
            # Dynamic length calculation based on input size and summary type
            base_ratios = {
                'brief': 0.05,        # 5% of input
                'standard': 0.15,     # 15% of input  
                'comprehensive': 0.25, # 25% of input
                'detailed': 0.35      # 35% of input
            }
            
            # Get summary type from length ranges (matching frontend exactly)
            logger.info(f"Request: min_length={request.min_length}, max_length={request.max_length}, model={request.model}")
            
            if request.max_length <= 150:
                summary_type = 'brief'
            elif request.max_length <= 300:
                summary_type = 'standard'
            elif request.max_length <= 600:
                summary_type = 'comprehensive'
            else:
                summary_type = 'detailed'
            
            logger.info(f"Detected summary type: {summary_type} based on max_length={request.max_length}")
            
            # Use the actual min/max from request, enhanced with input-based calculation
            target_min = max(request.min_length, int(input_words * base_ratios[summary_type] * 0.5))
            target_max = min(request.max_length, int(input_words * base_ratios[summary_type] * 2.0))
            
            # Ensure we respect the frontend's requested range
            dynamic_min = max(request.min_length, target_min)
            dynamic_max = min(request.max_length, target_max)
            
            # Final bounds check - ensure min is achievable
            if dynamic_min > input_words * 0.8:  # Can't summarize to more than 80% of input
                dynamic_min = min(request.min_length, int(input_words * 0.5))
            
            logger.info(f"Summarization: {summary_type} type, target {dynamic_min}-{dynamic_max} words from {input_words} input words")
            
            # Force Gemini for comprehensive/detailed summaries or large documents
            selected_model = request.model
            if (summary_type in ['comprehensive', 'detailed'] or input_words > 1000) and request.model == "auto":
                selected_model = "gemini-2.0-flash"
                logger.info(f"Large document detected, forcing Gemini model for better quality")
            elif summary_type in ['comprehensive', 'detailed'] and "flan" in request.model.lower():
                selected_model = "gemini-2.0-flash"
                logger.info(f"Overriding local model with Gemini for {summary_type} summary")
            
            # Token-aware prompt optimization based on input size
            input_tokens = len(request.text.split()) * 1.3  # Approximate token count
            
            # Create BEST-IN-CLASS concise prompts optimized for each summary type and input size
            if summary_type == 'brief':
                if input_tokens > 3000:  # Large documents
                    prompt = f"""Extract the {dynamic_min}-{dynamic_max} most important words from this large document. Focus on key findings, main conclusions, and critical data points.

{request.text}

Brief summary ({dynamic_min}-{dynamic_max} words):"""
                else:  # Standard documents
                    prompt = f"""Summarize in exactly {dynamic_min}-{dynamic_max} words. Extract and present only the most critical information in clear, complete sentences.

{request.text}

Brief summary ({dynamic_min}-{dynamic_max} words):"""

            elif summary_type == 'standard':
                if input_tokens > 3000:  # Large documents
                    prompt = f"""Create a {dynamic_min}-{dynamic_max} word summary covering all major sections of this document. Include key points, findings, and important details from each main topic.

{request.text}

Standard summary ({dynamic_min}-{dynamic_max} words):"""
                else:  # Standard documents
                    prompt = f"""Create a standard summary in exactly {dynamic_min}-{dynamic_max} words. Include all key points, main findings, and important details. Write in well-structured paragraphs with complete coverage.

{request.text}

Standard summary ({dynamic_min}-{dynamic_max} words):"""

            else:  # comprehensive or detailed
                if input_tokens > 3000:  # Large documents
                    prompt = f"""Provide a {dynamic_min}-{dynamic_max} word comprehensive analysis of this extensive document. Cover all major topics, methodologies, findings, conclusions, and implications systematically.

{request.text}

Comprehensive summary ({dynamic_min}-{dynamic_max} words):"""
                else:  # Standard documents
                    prompt = f"""Create a comprehensive summary in exactly {dynamic_min}-{dynamic_max} words. Provide thorough analysis covering all major topics, supporting details, conclusions, and context. Structure in detailed paragraphs with complete information preservation.

{request.text}

Comprehensive summary ({dynamic_min}-{dynamic_max} words):"""
            
            # Generate summary with increased token limits
            max_tokens = max(dynamic_max * 4, 2000)  # Much higher token limit
            
            result = await llm_manager.generate(
                prompt=prompt,
                capability="summarization", 
                model=selected_model,
                max_tokens=max_tokens,
                temperature=0.3,  # Lower temperature for more focused output
                top_p=0.9
            )
            
            if not result["success"]:
                raise ValueError(result["content"])
            
            summary = result["content"].strip()
            
            # Validate and enforce word count with stronger retry logic
            summary_words = len(summary.split())
            
            # If summary is significantly off target, retry with more explicit instructions
            if summary_words < dynamic_min * 0.7 or summary_words > dynamic_max * 1.3:
                logger.warning(f"Summary length mismatch: {summary_words} words (target: {dynamic_min}-{dynamic_max}), regenerating...")
                
                # Determine what went wrong and create targeted retry prompt
                if summary_words < dynamic_min * 0.7:
                    retry_instruction = f"The previous response was too short ({summary_words} words). You MUST write MORE content to reach {dynamic_min}-{dynamic_max} words."
                else:
                    retry_instruction = f"The previous response was too long ({summary_words} words). You MUST be more concise to stay within {dynamic_min}-{dynamic_max} words."
                
                # Create optimized retry prompt based on the issue
                if summary_words < dynamic_min * 0.7:
                    retry_prompt = f"""Previous response too short ({summary_words} words). Expand with more details and context. Target: {dynamic_min}-{dynamic_max} words.

{request.text}

Enhanced {summary_type} summary ({dynamic_min}-{dynamic_max} words):"""
                else:
                    retry_prompt = f"""Previous response too long ({summary_words} words). Be more concise while keeping key information. Target: {dynamic_min}-{dynamic_max} words.

{request.text}

Concise {summary_type} summary ({dynamic_min}-{dynamic_max} words):"""
                
                retry_result = await llm_manager.generate(
                    prompt=retry_prompt,
                    capability="summarization",
                    model=selected_model,  # Use same model for consistency
                    max_tokens=max_tokens,
                    temperature=0.5,  # Higher temperature for different approach
                    top_p=0.95
                )
                
                if retry_result["success"]:
                    retry_summary = retry_result["content"].strip()
                    retry_words = len(retry_summary.split())
                    
                    # Use the retry if it's closer to target
                    if abs(retry_words - (dynamic_min + dynamic_max) / 2) < abs(summary_words - (dynamic_min + dynamic_max) / 2):
                        summary = retry_summary
                        summary_words = retry_words
                        logger.info(f"Used retry summary: {retry_words} words")
            
            # Final validation and user feedback
            if summary_words < dynamic_min:
                logger.warning(f"Summary shorter than requested: {summary_words}/{dynamic_min} words")
            elif summary_words > dynamic_max:
                logger.warning(f"Summary longer than requested: {summary_words}/{dynamic_max} words")
            else:
                logger.info(f"Summary length perfect: {summary_words} words (target: {dynamic_min}-{dynamic_max})")
            
            # Log word count for debugging
            logger.info(f"Final summary: {summary_words} words, type: {summary_type}, target: {dynamic_min}-{dynamic_max}")
            
            # Calculate metrics
            original_length = len(request.text)
            summary_length = len(summary)
            compression_ratio = summary_length / original_length if original_length > 0 else 0
            
            processing_time = (time.time() - start_time) * 1000
            
            return SummarizationResponse(
                message="Text summarized successfully",
                summary=summary,
                original_length=original_length,
                summary_length=summary_length,
                compression_ratio=compression_ratio,
                model_used=result["model"],
                processing_time_ms=processing_time
            )
            
        except Exception as e:
            logger.error(f"Summarization failed: {e}")
            raise
    
    async def answer_question(self, request: QnARequest) -> QnAResponse:
        """Answer question with context"""
        start_time = time.time()
        
        try:
            # Handle different modes with optimized prompts
            if request.mode == "general" or not request.context:
                # General Q&A with optimized FLAN-T5 prompt
                prompt = self._create_general_qna_prompt(request.question)
            else:
                # Document-based Q&A with context
                if request.context:
                    # For short contexts, use directly without vector DB
                    if len(request.context) < 2000:
                        relevant_context = request.context
                    else:
                        # Store context in vector DB for retrieval
                        await self._store_context(request.context)
                        # Retrieve relevant context
                        relevant_context = await self._retrieve_context(request.question)
                        # Fallback to full context if retrieval fails
                        if not relevant_context:
                            relevant_context = request.context[:1500]  # Truncate for FLAN-T5
                else:
                    relevant_context = ""
                
                # Use optimized context-based prompt
                prompt = self._create_context_qna_prompt(request.question, relevant_context)
            
            # Generate answer
            result = await llm_manager.generate(
                prompt=prompt,
                capability="qna",
                model=request.model,
                max_tokens=1000
            )
            
            if not result["success"]:
                raise ValueError(result["content"])
            
            # Post-process answer for better quality
            answer = self._post_process_answer(result["content"], request.question)
            
            processing_time = (time.time() - start_time) * 1000
            
            return QnAResponse(
                message="Question answered successfully",
                question=request.question,
                answer=answer,
                confidence=0.8,  # Default confidence
                sources=None,
                model_used=result["model"],
                context_length=len(request.context) if request.context else 0,
                processing_time_ms=processing_time
            )
            
        except Exception as e:
            logger.error(f"Q&A failed: {e}")
            raise
    
    def _create_general_qna_prompt(self, question: str) -> str:
        """Create best-in-class prompt for general finance Q&A with FLAN-T5"""
        # Detect if this is a finance-related question
        finance_keywords = [
            'bank', 'account', 'balance', 'transaction', 'deposit', 'withdrawal', 'payment',
            'statement', 'loan', 'credit', 'debit', 'interest', 'fee', 'charge', 'investment',
            'portfolio', 'stock', 'bond', 'mutual fund', 'insurance', 'tax', 'income',
            'expense', 'budget', 'financial', 'money', 'dollar', 'currency', 'exchange',
            'profit', 'loss', 'revenue', 'cost', 'asset', 'liability', 'equity', 'debt'
        ]
        
        is_finance = any(keyword in question.lower() for keyword in finance_keywords)
        
        if is_finance:
            prompt = f"""You are a financial expert. Answer this finance question accurately and professionally.

Question: {question}

Provide a clear, factual answer focusing on financial accuracy:"""
        else:
            prompt = f"""Answer this question clearly and accurately.

Question: {question}

Answer:"""
        
        return prompt
    
    def _create_context_qna_prompt(self, question: str, context: str) -> str:
        """Create best-in-class prompt for finance document Q&A with FLAN-T5"""
        # Truncate context if too long for FLAN-T5
        max_context_length = 700
        if len(context) > max_context_length:
            # Preserve key financial information by keeping structured parts
            lines = context.split('\n')
            important_lines = []
            char_count = 0
            
            for line in lines:
                if char_count + len(line) > max_context_length:
                    break
                # Prioritize lines with financial data
                if any(marker in line.lower() for marker in ['$', 'balance', 'amount', 'total', 'account', 'date']):
                    important_lines.append(line)
                    char_count += len(line)
                elif char_count < max_context_length * 0.7:  # Include other lines if space allows
                    important_lines.append(line)
                    char_count += len(line)
            
            context = '\n'.join(important_lines)
        
        # Detect question type for ultra-specialized handling
        question_lower = question.lower()
        
        if 'account number' in question_lower:
            prompt = f"""Find the account number in this text: {context}

The account number is:"""
            
        elif 'account holder' in question_lower or 'holder' in question_lower:
            prompt = f"""Find the account holder name in this text: {context}

The account holder is:"""
            
        elif 'beginning balance' in question_lower or 'starting balance' in question_lower:
            prompt = f"""Find the beginning balance amount in this text: {context}

The beginning balance is:"""
            
        elif 'ending balance' in question_lower or 'final balance' in question_lower:
            prompt = f"""Find the ending balance amount in this text: {context}

The ending balance is:"""
            
        elif any(word in question_lower for word in ['payroll', 'salary', 'deposit']) and 'amount' in question_lower:
            prompt = f"""Find the payroll or salary deposit amount in this text: {context}

Look for 'PAYROLL' or 'Direct Deposit'. The amount is:"""
            
        elif 'rent' in question_lower and ('payment' in question_lower or 'amount' in question_lower):
            prompt = f"""Find the rent payment amount in this text: {context}

Look for 'RENT' payment. The rent amount is:"""
            
        elif 'total deposits' in question_lower:
            prompt = f"""Find the total deposits amount in this text: {context}

Look for 'Total Deposits'. The total deposits amount is:"""
            
        elif 'utility' in question_lower and ('date' in question_lower or 'when' in question_lower):
            prompt = f"""Find when the utility bill was paid in this text: {context}

Look for 'UTILITY' payment. The date is:"""
            
        elif 'atm fee' in question_lower:
            prompt = f"""Find the ATM fee amount in this text: {context}

Look for 'ATM Fee'. The ATM fee is:"""
            
        else:
            # General approach with step-by-step instruction
            prompt = f"""Read this financial document carefully: {context}

Question: {question}

Answer by finding the exact information requested:"""
        
        return prompt
    
    def _post_process_answer(self, raw_answer: str, question: str) -> str:
        """Post-process the generated answer for better quality, especially for finance"""
        answer = raw_answer.strip()
        
        # Remove common FLAN-T5 artifacts
        if answer.startswith("Answer:"):
            answer = answer[7:].strip()
        
        # Clean up formatting
        answer = re.sub(r'\s+', ' ', answer)  # Multiple spaces
        answer = re.sub(r'\.+', '.', answer)  # Multiple periods
        
        # Finance-specific post-processing
        question_lower = question.lower()
        
        if any(word in question_lower for word in ['balance', 'amount', 'total', 'sum', 'cost', 'price']):
            # Extract monetary values more accurately
            dollar_matches = re.findall(r'\$[\d,]+\.?\d*', answer)
            if dollar_matches:
                # Return the first clear monetary value found
                return dollar_matches[0]
            
            # Look for numbers that might be monetary values
            number_matches = re.findall(r'[\d,]+\.?\d*', answer)
            if number_matches:
                # If question asks for amount, format as currency
                for num in number_matches:
                    if len(num.replace(',', '').replace('.', '')) >= 2:  # Reasonable monetary amount
                        if '$' not in answer:
                            return f"${num}"
                        else:
                            return num
        
        elif any(word in question_lower for word in ['account', 'number']):
            # Extract account numbers or identifiers
            account_matches = re.findall(r'[\d-]+', answer)
            if account_matches:
                return account_matches[0]
        
        elif any(word in question_lower for word in ['date', 'when']):
            # Clean up date responses
            date_patterns = [
                r'\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b',
                r'\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}\b',
                r'\b\d{1,2}/\d{1,2}/\d{4}\b',
                r'\b\d{4}-\d{1,2}-\d{1,2}\b'
            ]
            for pattern in date_patterns:
                matches = re.findall(pattern, answer)
                if matches:
                    return matches[0]
        
        # Remove repetitive phrases
        answer = re.sub(r'\b(\w+\s+){3,}\1', r'\1', answer)
        
        # Handle financial abbreviations and terms
        answer = answer.replace('ACH', 'ACH Transfer')
        answer = answer.replace('ATM', 'ATM')
        answer = answer.replace('POS', 'Point of Sale')
        
        # Ensure proper sentence ending
        if answer and not answer.endswith(('.', '!', '?', ':')):
            answer += '.'
        
        # Handle empty or very short answers
        if not answer or len(answer.strip()) < 2:
            return "The requested information is not clearly available in the provided document."
        
        # Remove any trailing punctuation artifacts
        answer = re.sub(r'\.\s*\.\s*$', '.', answer)
        
        return answer
    
    async def _store_context(self, text: str):
        """Store context in vector database"""
        collection = self._get_chroma()
        embeddings_model = self._get_embeddings()
        
        if not collection or not embeddings_model:
            return
        
        try:
            # Clear existing context
            existing = collection.get()
            if existing['ids']:
                collection.delete(ids=existing['ids'])
            
            # Split text into chunks
            chunks = self._split_text(text)
            
            # Generate embeddings
            embeddings = embeddings_model.encode(chunks).tolist()
            
            # Store in ChromaDB
            ids = [f"chunk_{i}" for i in range(len(chunks))]
            collection.add(
                embeddings=embeddings,
                documents=chunks,
                ids=ids
            )
            
        except Exception as e:
            logger.warning(f"Failed to store context: {e}")
    
    async def _retrieve_context(self, question: str) -> str:
        """Retrieve relevant context for question"""
        collection = self._get_chroma()
        embeddings_model = self._get_embeddings()
        
        if not collection or not embeddings_model:
            return ""
        
        try:
            # Generate question embedding
            query_embedding = embeddings_model.encode([question]).tolist()[0]
            
            # Search for relevant chunks
            results = collection.query(
                query_embeddings=[query_embedding],
                n_results=3
            )
            
            if results['documents'][0]:
                return "\n\n".join(results['documents'][0])
            
        except Exception as e:
            logger.warning(f"Failed to retrieve context: {e}")
        
        return ""
    
    def _split_text(self, text: str, chunk_size: int = 1000) -> List[str]:
        """Split text into chunks"""
        if len(text) <= chunk_size:
            return [text]
        
        chunks = []
        start = 0
        
        while start < len(text):
            end = min(start + chunk_size, len(text))
            
            # Try to break at sentence boundary
            if end < len(text):
                last_period = text.rfind('.', start, end)
                if last_period > start + chunk_size * 0.5:
                    end = last_period + 1
            
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            
            start = end - 100  # Small overlap
        
        return chunks
        """Store context in vector database"""
        collection = self._get_chroma()
        embeddings_model = self._get_embeddings()
        
        if not collection or not embeddings_model:
            return
        
        try:
            # Clear existing context
            existing = collection.get()
            if existing['ids']:
                collection.delete(ids=existing['ids'])
            
            # Split text into chunks
            chunks = self._split_text(text)
            
            # Generate embeddings
            embeddings = embeddings_model.encode(chunks).tolist()
            
            # Store in ChromaDB
            ids = [f"chunk_{i}" for i in range(len(chunks))]
            collection.add(
                embeddings=embeddings,
                documents=chunks,
                ids=ids
            )
            
        except Exception as e:
            logger.warning(f"Failed to store context: {e}")
    
    async def _retrieve_context(self, question: str) -> str:
        """Retrieve relevant context for question"""
        collection = self._get_chroma()
        embeddings_model = self._get_embeddings()
        
        if not collection or not embeddings_model:
            return ""
        
        try:
            # Generate question embedding
            query_embedding = embeddings_model.encode([question]).tolist()[0]
            
            # Search for relevant chunks
            results = collection.query(
                query_embeddings=[query_embedding],
                n_results=3
            )
            
            if results['documents'][0]:
                return "\n\n".join(results['documents'][0])
            
        except Exception as e:
            logger.warning(f"Failed to retrieve context: {e}")
        
        return ""
    
    def _split_text(self, text: str, chunk_size: int = 1000) -> List[str]:
        """Split text into chunks"""
        if len(text) <= chunk_size:
            return [text]
        
        chunks = []
        start = 0
        
        while start < len(text):
            end = min(start + chunk_size, len(text))
            
            # Try to break at sentence boundary
            if end < len(text):
                last_period = text.rfind('.', start, end)
                if last_period > start + chunk_size * 0.5:
                    end = last_period + 1
            
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            
            start = end - 100  # Small overlap
        
        return chunks
    
    async def mask_pii(self, request: MaskingRequest) -> MaskingResponse:
        """Mask PII in text"""
        start_time = time.time()
        
        try:
            if request.model == "gemini-2.0-flash":
                return await self._mask_with_gemini(request)
            else:
                return await self._mask_with_presidio(request)
                
        except Exception as e:
            logger.error(f"PII masking failed: {e}")
            # Fallback to Presidio
            if request.model != "regex+presidio+spacy":
                request.model = "regex+presidio+spacy"
                return await self._mask_with_presidio(request)
            raise
    
    async def _mask_with_presidio(self, request: MaskingRequest) -> MaskingResponse:
        """Mask PII using Presidio"""
        start_time = time.time()
        
        if not self._presidio_analyzer:
            raise ValueError("PII detection not available")
        
        try:
            # Split text into chunks to handle large documents
            chunk_size = 8000  # Characters per chunk
            text_chunks = []
            masked_chunks = []
            all_entities = []
            
            if len(request.text) > chunk_size:
                # Split text preserving line breaks and structure
                lines = request.text.split('\n')
                current_chunk = ""
                current_pos = 0
                
                for line in lines:
                    if len(current_chunk) + len(line) + 1 > chunk_size and current_chunk:
                        text_chunks.append((current_chunk, current_pos))
                        current_pos += len(current_chunk)
                        current_chunk = line + '\n'
                    else:
                        current_chunk += line + '\n'
                
                if current_chunk:
                    text_chunks.append((current_chunk, current_pos))
            else:
                text_chunks = [(request.text, 0)]
            
            # Process each chunk preserving structure
            for chunk_text, chunk_offset in text_chunks:
                # Analyze chunk
                results = self._presidio_analyzer.analyze(
                    text=chunk_text,
                    language='en'
                )
                
                # Filter by confidence
                filtered_results = [
                    r for r in results 
                    if r.score >= request.confidence_threshold
                ]
                
                # Anonymize chunk while preserving formatting
                if filtered_results:
                    anonymized = self._presidio_anonymizer.anonymize(
                        text=chunk_text,
                        analyzer_results=filtered_results
                    )
                    masked_chunks.append(anonymized.text)
                else:
                    masked_chunks.append(chunk_text)
                
                # Convert entities with correct global positions
                chunk_entities = [
                    EntityInfo(
                        text=chunk_text[r.start:r.end],
                        entity_type=r.entity_type,
                        start_pos=r.start + chunk_offset,
                        end_pos=r.end + chunk_offset,
                        confidence=r.score
                    )
                    for r in results
                ]
                all_entities.extend(chunk_entities)
            
            # Combine masked chunks preserving original structure
            final_masked_text = ''.join(masked_chunks)
            
            processing_time = (time.time() - start_time) * 1000
            
            return MaskingResponse(
                message="PII masking completed with structure preservation",
                masked_text=final_masked_text,
                entities_found=all_entities,
                total_entities=len(all_entities),
                entities_masked=sum(1 for e in all_entities if e.confidence >= request.confidence_threshold),
                mask_method=request.mask_method,
                processing_time_ms=processing_time
            )
            
        except Exception as e:
            logger.error(f"Presidio masking failed: {e}")
            raise
    
    async def _mask_with_gemini(self, request: MaskingRequest) -> MaskingResponse:
        """Mask PII using Gemini with structure preservation"""
        try:
            # First get baseline from Presidio
            presidio_result = await self._mask_with_presidio(request)
            
            # For large documents, process in chunks to preserve structure
            text = request.text.strip()
            max_chunk_size = 4000  # Conservative size for Gemini
            
            if len(text) <= max_chunk_size:
                # Process as single chunk
                masked_text = await self._process_gemini_chunk(text, presidio_result.entities_found, request.mask_method)
            else:
                # Split into logical chunks preserving structure
                chunks = self._split_text_preserving_structure(text, max_chunk_size)
                masked_chunks = []
                
                for chunk in chunks:
                    # Find entities relevant to this chunk
                    chunk_entities = [e for e in presidio_result.entities_found 
                                    if e.start < len(chunk) and e.end <= len(chunk)]
                    masked_chunk = await self._process_gemini_chunk(chunk, chunk_entities, request.mask_method)
                    masked_chunks.append(masked_chunk)
                
                masked_text = '\n'.join(masked_chunks)
            
            # Update result
            presidio_result.masked_text = masked_text
            presidio_result.mask_method += " + Gemini Enhanced"
            
            return presidio_result
            
        except Exception as e:
            logger.error(f"Gemini masking failed: {e}")
            # Fallback to Presidio result
            return presidio_result
    
    async def _process_gemini_chunk(self, text: str, entities: List, mask_method: str) -> str:
        """Process a single chunk with Gemini"""
        prompt = f"""You are a PII masking expert. Your task is to mask sensitive information while PRESERVING the exact document structure, formatting, spacing, and layout.

CRITICAL REQUIREMENTS:
1. Maintain EXACT line breaks, spacing, indentation, and formatting
2. Keep table structures, bullet points, and numbered lists intact
3. Only replace PII values with appropriate masks using {mask_method} method
4. Do NOT add explanations, headers, or extra text
5. Return ONLY the masked document with identical structure

Document to mask:
{text}

Detected PII entities: {[str(e) for e in entities] if entities else "None detected"}

Return the masked document preserving exact structure:"""
        
        result = await llm_manager.generate(
            prompt=prompt,
            capability="masking",
            model="gemini-2.0-flash",
            max_tokens=len(text) + 1000
        )
        
        if result["success"]:
            return result["content"].strip()
        else:
            logger.warning("Gemini masking failed for chunk, using original")
            return text
    
    def _split_text_preserving_structure(self, text: str, max_size: int) -> List[str]:
        """Split text into chunks while preserving document structure"""
        if len(text) <= max_size:
            return [text]
        
        chunks = []
        current_chunk = ""
        
        # Split by paragraphs first
        paragraphs = text.split('\n\n')
        
        for paragraph in paragraphs:
            # If adding this paragraph would exceed limit, save current chunk
            if len(current_chunk) + len(paragraph) + 2 > max_size and current_chunk:
                chunks.append(current_chunk.strip())
                current_chunk = paragraph
            else:
                if current_chunk:
                    current_chunk += '\n\n' + paragraph
                else:
                    current_chunk = paragraph
        
        # Add the last chunk
        if current_chunk:
            chunks.append(current_chunk.strip())
        
        return chunks
    
    async def classify_document(self, request: ClassificationRequest) -> ClassificationResponse:
        """Classify document"""
        start_time = time.time()
        
        try:
            # Create classification prompt
            categories = [
                "Bank Statement", "Invoice", "Receipt", "Contract", 
                "Legal Document", "Financial Report", "Tax Document", 
                "Insurance", "Investment", "Other"
            ]
            
            prompt = f"""Classify this document into one of these categories: {', '.join(categories)}

Document text:
{request.text[:2000]}

Format your response as:
Category: [CATEGORY]
Confidence: [0-100]
Analysis: [Brief explanation]"""
            
            result = await llm_manager.generate(
                prompt=prompt,
                capability="classification",
                model=request.model,
                max_tokens=500
            )
            
            if not result["success"]:
                raise ValueError(result["content"])
            
            # Parse response
            response_text = result["content"]
            category = "Other"
            confidence = 0.5
            analysis = "Classification completed"
            
            try:
                lines = response_text.split('\n')
                for line in lines:
                    if line.startswith('Category:'):
                        category = line.split(':', 1)[1].strip()
                    elif line.startswith('Confidence:'):
                        conf_str = line.split(':', 1)[1].strip().replace('%', '')
                        confidence = float(conf_str) / 100
                    elif line.startswith('Analysis:'):
                        analysis = line.split(':', 1)[1].strip()
            except:
                pass
            
            processing_time = (time.time() - start_time) * 1000
            
            return ClassificationResponse(
                message="Document classified successfully",
                predicted_label=category,
                confidence=confidence,
                top_predictions=[ClassificationPrediction(label=category, confidence=confidence)],
                model_used=result["model"],
                analysis=analysis,
                processing_time_ms=processing_time
            )
            
        except Exception as e:
            logger.error(f"Classification failed: {e}")
            raise
    
    def get_service_status(self) -> Dict[str, Any]:
        """Get service status"""
        return {
            "models_available": len(llm_manager.get_available_models()),
            "pii_detection": self._presidio_analyzer is not None,
            "vector_db": self._get_chroma() is not None,
            "embeddings": self._get_embeddings() is not None
        }

# Global instance
ai_services = SimpleAIServices()
