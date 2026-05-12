"""
Simplified LLM Manager
"""
import asyncio
import time
import logging
from typing import Dict, List, Optional, Any
from dataclasses import dataclass
from datetime import datetime, timedelta

import google.generativeai as genai
from groq import AsyncGroq

from .config import config

logger = logging.getLogger(__name__)

@dataclass
class ModelSpec:
    provider: str
    name: str
    max_tokens: int
    cost_per_1k: float
    capabilities: List[str]

@dataclass
class APIKey:
    key: str
    provider: str
    active: bool = True
    requests: int = 0
    last_used: datetime = None

class SimpleLLMManager:
    """Simplified LLM Manager with intelligent routing"""
    
    def __init__(self):
        self.models = self._init_models()
        self.keys = self._init_keys()
        self.clients = self._init_clients()
    
    def _init_models(self) -> Dict[str, ModelSpec]:
        """Initialize model specifications"""
        return {
            # Local models
            "flan-t5-base": ModelSpec(
                provider="local", name="flan-t5-base", max_tokens=512, 
                cost_per_1k=0.0, capabilities=["summarization", "qna"]
            ),
            
            # Gemini models
            "gemini-2.0-flash": ModelSpec(
                provider="gemini", name="gemini-2.0-flash", max_tokens=85000,
                cost_per_1k=0.15, capabilities=["summarization", "qna", "classification", "masking"]
            ),
            "gemini-2.0-flash-lite": ModelSpec(
                provider="gemini", name="gemini-2.0-flash-lite", max_tokens=85000,
                cost_per_1k=0.10, capabilities=["summarization", "qna", "classification"]
            ),
            
            # Groq models
            "llama-3.3-70b-versatile": ModelSpec(
                provider="groq", name="llama-3.3-70b-versatile", max_tokens=11500,
                cost_per_1k=0.59, capabilities=["qna", "classification"]
            ),
            
            # Specialized models
            "regex+presidio+spacy": ModelSpec(
                provider="local", name="regex+presidio+spacy", max_tokens=10000,
                cost_per_1k=0.0, capabilities=["masking"]
            )
        }
    
    def _init_keys(self) -> Dict[str, List[APIKey]]:
        """Initialize API keys"""
        keys = {}
        
        # Gemini keys
        if config.gemini_keys:
            keys["gemini"] = [APIKey(key, "gemini") for key in config.gemini_keys]
        
        # Groq keys
        if config.groq_keys:
            keys["groq"] = [APIKey(key, "groq") for key in config.groq_keys]
        
        return keys
    
    def _init_clients(self) -> Dict[str, Any]:
        """Initialize API clients"""
        clients = {}
        
        # Setup Gemini clients
        if "gemini" in self.keys:
            clients["gemini"] = []
            for key_info in self.keys["gemini"]:
                genai.configure(api_key=key_info.key)
                clients["gemini"].append((genai, key_info))
        
        # Setup Groq clients  
        if "groq" in self.keys:
            clients["groq"] = []
            for key_info in self.keys["groq"]:
                client = AsyncGroq(api_key=key_info.key)
                clients["groq"].append((client, key_info))
        
        return clients
    
    def select_model(self, capability: str, model_preference: str = "auto") -> Optional[ModelSpec]:
        """Select best model for capability with smart API prioritization"""
        # Filter models by capability first
        available = [
            model for model in self.models.values()
            if capability in model.capabilities
        ]
        
        if not available:
            return None
        
        # If specific model requested, use it (don't fall back to local)
        if model_preference != "auto" and model_preference in self.models:
            model = self.models[model_preference]
            if capability in model.capabilities:
                # For API models, verify we have working keys
                if model.provider != "local":
                    if self.get_active_key(model.provider):
                        return model  # Return requested API model
                    else:
                        logger.warning(f"No API key for {model.provider}, falling back to auto selection")
                else:
                    return model  # Return requested local model
        
        # Auto selection: prefer API models for large documents, then local
        api_models = [m for m in available if m.provider != "local"]
        local_models = [m for m in available if m.provider == "local"]
        
        # For summarization of large documents, prefer API models (avoid token limits)
        if capability == "summarization" and api_models:
            # Check if we have working API keys
            for model in sorted(api_models, key=lambda m: m.cost_per_1k):
                if self.get_active_key(model.provider):
                    return model  # Return cheapest available API model
        
        # Fall back to local models for simple tasks
        if local_models:
            return local_models[0]
        
        # Last resort: any available model
        return available[0]
    
    def get_active_key(self, provider: str) -> Optional[APIKey]:
        """Get active API key for provider"""
        if provider not in self.keys:
            return None
        
        # Find least recently used active key
        active_keys = [k for k in self.keys[provider] if k.active]
        if not active_keys:
            return None
        
        return min(active_keys, key=lambda k: k.last_used or datetime.min)
    
    async def generate(self, prompt: str, capability: str, model: str = "auto", max_tokens: int = 1000, **kwargs) -> Dict[str, Any]:
        """Generate content using selected model"""
        start_time = time.time()
        
        try:
            # Select model
            model_spec = self.select_model(capability, model)
            if not model_spec:
                raise ValueError(f"No model available for {capability}")
            
            # Route to appropriate provider
            if model_spec.provider == "local":
                content = await self._call_local(model_spec, prompt, max_tokens, **kwargs)
            elif model_spec.provider == "gemini":
                content = await self._call_gemini(model_spec, prompt, max_tokens, **kwargs)
            elif model_spec.provider == "groq":
                content = await self._call_groq(model_spec, prompt, max_tokens, **kwargs)
            else:
                raise ValueError(f"Unknown provider: {model_spec.provider}")
            
            latency = (time.time() - start_time) * 1000
            
            return {
                "content": content,
                "model": f"{model_spec.provider}:{model_spec.name}",
                "latency_ms": latency,
                "success": True
            }
            
        except Exception as e:
            logger.error(f"Generation failed: {e}")
            # Try fallback to local model
            try:
                local_models = [m for m in self.models.values() 
                              if m.provider == "local" and capability in m.capabilities]
                if local_models:
                    content = await self._call_local(local_models[0], prompt, max_tokens)
                    latency = (time.time() - start_time) * 1000
                    return {
                        "content": content,
                        "model": f"local:{local_models[0].name}",
                        "latency_ms": latency,
                        "success": True
                    }
            except:
                pass
            
            return {
                "content": f"Error: {str(e)}",
                "model": "error",
                "latency_ms": (time.time() - start_time) * 1000,
                "success": False
            }
    
    async def _call_local(self, model_spec: ModelSpec, prompt: str, max_tokens: int, **kwargs) -> str:
        """Call local model with optimized parameters"""
        if model_spec.name.startswith("flan-t5"):
            try:
                from transformers import pipeline, AutoTokenizer
                
                # Use optimized parameters for FLAN-T5
                model_name = f"google/{model_spec.name}"
                
                # Initialize tokenizer to check prompt length
                tokenizer = AutoTokenizer.from_pretrained(model_name)
                
                # Truncate prompt if too long (FLAN-T5-base has 512 token limit)
                max_input_tokens = 400  # Leave room for output
                tokens = tokenizer.encode(prompt)
                if len(tokens) > max_input_tokens:
                    # Keep the last part of the prompt (usually contains the question)
                    truncated_tokens = tokens[-max_input_tokens:]
                    prompt = tokenizer.decode(truncated_tokens, skip_special_tokens=True)
                
                # Create pipeline with optimized settings
                try:
                    import torch
                    device_map = "auto"
                except ImportError:
                    device_map = None
                
                generator = pipeline(
                    "text2text-generation", 
                    model=model_name,
                    tokenizer=tokenizer,
                    device_map=device_map
                )
                
                # Generate with optimized parameters for financial Q&A
                result = generator(
                    prompt,
                    max_length=min(max_tokens, 200),  # Shorter for more focused financial answers
                    min_length=3,
                    do_sample=True,
                    temperature=0.1,  # Very low temperature for precise financial information
                    top_p=0.7,
                    top_k=30,  # Focused sampling for accuracy
                    num_return_sequences=1,
                    repetition_penalty=1.3,  # Strong repetition penalty
                    pad_token_id=tokenizer.eos_token_id,
                    no_repeat_ngram_size=2,  # Prevent repetition
                    length_penalty=1.0  # Neutral length preference
                )
                
                generated_text = result[0]['generated_text']
                
                # Clean up the output
                generated_text = generated_text.strip()
                
                # Remove the input prompt if it's repeated in output
                if prompt in generated_text:
                    generated_text = generated_text.replace(prompt, "").strip()
                
                return generated_text if generated_text else "I cannot provide a suitable answer."
                
            except Exception as e:
                logger.warning(f"FLAN-T5 error: {e}")
                return f"Unable to process with local model. Error: {str(e)}"
        
        elif model_spec.name == "regex+presidio+spacy":
            # This is handled separately in masking service
            return "PII masking completed"
        
        return f"Unknown local model: {model_spec.name}"
    
    async def _call_gemini(self, model_spec: ModelSpec, prompt: str, max_tokens: int, **kwargs) -> str:
        """Call Gemini API"""
        key_info = self.get_active_key("gemini")
        if not key_info:
            raise ValueError("No active Gemini API key")
        
        try:
            genai.configure(api_key=key_info.key)
            model = genai.GenerativeModel(model_spec.name)
            
            # Build generation config with supported parameters
            generation_config = {"max_output_tokens": max_tokens}
            if "temperature" in kwargs:
                generation_config["temperature"] = kwargs["temperature"]
            if "top_p" in kwargs:
                generation_config["top_p"] = kwargs["top_p"]
            
            response = await model.generate_content_async(
                prompt,
                generation_config=generation_config
            )
            
            # Update key usage
            key_info.last_used = datetime.now()
            key_info.requests += 1
            
            return response.text
            
        except Exception as e:
            # Deactivate key on quota/rate limit errors
            if "quota" in str(e).lower() or "rate" in str(e).lower():
                key_info.active = False
                asyncio.create_task(self._reactivate_key(key_info, 60))
            raise
    
    async def _call_groq(self, model_spec: ModelSpec, prompt: str, max_tokens: int, **kwargs) -> str:
        """Call Groq API"""
        key_info = self.get_active_key("groq")
        if not key_info:
            raise ValueError("No active Groq API key")
        
        # Find client for this key
        client = None
        for c, k in self.clients.get("groq", []):
            if k.key == key_info.key:
                client = c
                break
        
        if not client:
            raise ValueError("No Groq client found")
        
        try:
            # Build parameters with supported options
            params = {
                "model": model_spec.name,
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": max_tokens
            }
            if "temperature" in kwargs:
                params["temperature"] = kwargs["temperature"]
            if "top_p" in kwargs:
                params["top_p"] = kwargs["top_p"]
            
            response = await client.chat.completions.create(**params)
            
            # Update key usage
            key_info.last_used = datetime.now()
            key_info.requests += 1
            
            return response.choices[0].message.content
            
        except Exception as e:
            if "rate_limit" in str(e).lower():
                key_info.active = False
                asyncio.create_task(self._reactivate_key(key_info, 60))
            raise
    
    async def _reactivate_key(self, key_info: APIKey, delay: int):
        """Reactivate API key after delay"""
        await asyncio.sleep(delay)
        key_info.active = True
        logger.info(f"Reactivated {key_info.provider} key")
    
    def get_available_models(self) -> List[Dict[str, Any]]:
        """Get list of available models"""
        models = []
        for model in self.models.values():
            available_keys = len(self.keys.get(model.provider, [])) if model.provider != "local" else 1
            models.append({
                "name": model.name,
                "provider": model.provider,
                "status": "active" if available_keys > 0 else "inactive",
                "capabilities": model.capabilities,
                "max_tokens": model.max_tokens
            })
        return models

# Global instance
llm_manager = SimpleLLMManager()
