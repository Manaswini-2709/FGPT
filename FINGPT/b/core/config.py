"""
Simplified Configuration Management
"""
import os
from typing import List, Dict, Any
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()

@dataclass
class Config:
    """Simplified configuration"""
    # Server
    port: int = int(os.getenv("PORT", 8000))
    debug: bool = os.getenv("DEBUG", "true").lower() == "true"
    
    # File handling
    max_file_size_mb: int = int(os.getenv("MAX_FILE_SIZE_MB", 50))
    
    # API Keys
    gemini_keys: List[str] = None
    groq_keys: List[str] = None
    
    def __post_init__(self):
        self.gemini_keys = self._get_keys("GEMINI_API_KEY")
        self.groq_keys = self._get_keys("GROQ_API_KEY")
    
    def _get_keys(self, prefix: str) -> List[str]:
        """Get API keys from environment"""
        keys = []
        # Single key
        if key := os.getenv(prefix):
            keys.append(key)
        # Multiple keys
        i = 1
        while key := os.getenv(f"{prefix}_{i}"):
            keys.append(key)
            i += 1
        return keys
    
    def has_provider(self, provider: str) -> bool:
        """Check if provider is available"""
        return bool(getattr(self, f"{provider.lower()}_keys", []))

# Global config instance
config = Config()
