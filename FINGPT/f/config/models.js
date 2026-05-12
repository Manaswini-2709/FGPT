// Model configuration for FGPTI Frontend
// Updated to match backend model specifications

export const AVAILABLE_MODELS = {
  summarization: {
    local: [
      {
        id: "flan-t5-base",
        name: "FLAN-T5 Base (Local)",
        provider: "local",
        description: "Fast local summarization model",
        maxTokens: 512,
        cost: "Free"
      }
    ],
    api: [
      {
        id: "flan-t5-large",
        name: "FLAN-T5 Large",
        provider: "groq",
        description: "Large FLAN-T5 model via Groq API",
        maxTokens: 4096,
        cost: "Low"
      },
      {
        id: "gemini-2.0-flash",
        name: "Gemini 2.0 Flash",
        provider: "gemini",
        description: "Fast and high-quality Gemini model",
        maxTokens: 8192,
        cost: "Medium",
        default: true
      },
      {
        id: "gemini-2.0-flash-lite",
        name: "Gemini 2.0 Flash Lite",
        provider: "gemini",
        description: "Lightweight Gemini model",
        maxTokens: 8192,
        cost: "Low"
      },
      {
        id: "meta-llama/llama-4-scout-17b-16e-instruct",
        name: "Llama 4 Scout 17B",
        provider: "groq",
        description: "Advanced Llama model for summarization",
        maxTokens: 4096,
        cost: "High"
      }
    ]
  },
  
  classification: {
    local: [
      {
        id: "roberta-base",
        name: "RoBERTa Base (Local)",
        provider: "local",
        description: "Local classification model",
        maxTokens: 512,
        cost: "Free"
      }
    ],
    api: [
      {
        id: "gemini-2.0-flash",
        name: "Gemini 2.0 Flash",
        provider: "gemini",
        description: "Fast and accurate classification",
        maxTokens: 8192,
        cost: "Medium",
        default: true
      },
      {
        id: "gemini-2.0-flash-lite",
        name: "Gemini 2.0 Flash Lite",
        provider: "gemini",
        description: "Lightweight classification model",
        maxTokens: 8192,
        cost: "Low"
      },
      {
        id: "llama-3.3-70b-versatile",
        name: "Llama 3.3 70B Versatile",
        provider: "groq",
        description: "Powerful classification model",
        maxTokens: 4096,
        cost: "High"
      }
    ]
  },
  
  qna: {
    local: [
      {
        id: "flan-t5-base",
        name: "FLAN-T5 Base (Local)",
        provider: "local",
        description: "Fast local Q&A model",
        maxTokens: 512,
        cost: "Free"
      }
    ],
    api: [
      {
        id: "gemini-2.0-flash",
        name: "Gemini 2.0 Flash",
        provider: "gemini",
        description: "High-quality question answering",
        maxTokens: 8192,
        cost: "Medium",
        default: true
      },
      {
        id: "gemini-2.0-flash-lite",
        name: "Gemini 2.0 Flash Lite",
        provider: "gemini",
        description: "Fast Q&A responses",
        maxTokens: 8192,
        cost: "Low"
      },
      {
        id: "llama-3.3-70b-versatile",
        name: "Llama 3.3 70B Versatile",
        provider: "groq",
        description: "Advanced Q&A capabilities",
        maxTokens: 4096,
        cost: "High"
      }
    ]
  },
  
  masking: {
    local: [
      {
        id: "regex+presidio+spacy",
        name: "🔒 Secured Masking",
        provider: "local",
        description: "Traditional PII detection using regex, Presidio, and spaCy",
        maxTokens: 10000,
        cost: "Free",
        default: true
      }
    ],
    api: [
      {
        id: "gemini-2.0-flash",
        name: "🤖 AI Masking",
        provider: "gemini",
        description: "AI-powered PII detection and masking using Gemini 2.0 Flash",
        maxTokens: 8192,
        cost: "Medium"
      }
    ]
  }
};

// Helper functions
export const getDefaultModel = (taskType) => {
  const models = AVAILABLE_MODELS[taskType];
  if (!models) return null;
  
  // First try to find default in API models
  const apiDefault = models.api?.find(model => model.default);
  if (apiDefault) return apiDefault.id;
  
  // Then try local models
  const localDefault = models.local?.find(model => model.default);
  if (localDefault) return localDefault.id;
  
  // Fall back to first available API model
  if (models.api && models.api.length > 0) {
    return models.api[0].id;
  }
  
  // Fall back to first available local model
  if (models.local && models.local.length > 0) {
    return models.local[0].id;
  }
  
  return null;
};

export const getModelInfo = (taskType, modelId) => {
  const models = AVAILABLE_MODELS[taskType];
  if (!models) return null;
  
  // Search in API models
  const apiModel = models.api?.find(model => model.id === modelId);
  if (apiModel) return apiModel;
  
  // Search in local models
  const localModel = models.local?.find(model => model.id === modelId);
  if (localModel) return localModel;
  
  return null;
};

export const getAllModels = (taskType) => {
  const models = AVAILABLE_MODELS[taskType];
  if (!models) return [];
  
  return [
    ...(models.local || []),
    ...(models.api || [])
  ];
};

export const getModelsByProvider = (taskType, provider) => {
  const models = AVAILABLE_MODELS[taskType];
  if (!models) return [];
  
  if (provider === 'local') {
    return models.local || [];
  } else {
    return (models.api || []).filter(model => model.provider === provider);
  }
};

// Default models for each task (used by API service)
export const DEFAULT_MODELS = {
  summarization: getDefaultModel('summarization'),
  classification: getDefaultModel('classification'),
  qna: getDefaultModel('qna'),
  masking: getDefaultModel('masking')
};
