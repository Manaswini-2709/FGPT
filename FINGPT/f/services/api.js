// app/services/api.js
import axios from 'axios';
import { DEFAULT_MODELS } from '../config/models.js';
import { NETWORK_CONFIG, getBackendURL } from '../config/network.js';

// Dynamic Backend URL Configuration
// Generate possible URLs from network config + smart IP range detection
const generatePossibleURLs = () => {
  const urls = [];
  
  // Add current network
  urls.push(getBackendURL(NETWORK_CONFIG.current.ip));
  
  // Add all known networks
  NETWORK_CONFIG.knownNetworks.forEach(network => {
    const url = getBackendURL(network.ip, network.port);
    if (!urls.includes(url)) {
      urls.push(url);
    }
  });
  
  // Add comprehensive IP ranges for common network patterns
  const networkRanges = [
    // Home networks - 192.168.0.x
    ...Array.from({length: 20}, (_, i) => `192.168.0.${100 + i}`),
    // Home networks - 192.168.1.x  
    ...Array.from({length: 20}, (_, i) => `192.168.1.${100 + i}`),
    // Home networks - 192.168.2.x
    ...Array.from({length: 10}, (_, i) => `192.168.2.${100 + i}`),
    // Office/Corporate - 10.0.0.x
    ...Array.from({length: 20}, (_, i) => `10.0.0.${100 + i}`),
    // Office/Corporate - 172.16.0.x
    ...Array.from({length: 10}, (_, i) => `172.16.0.${100 + i}`),
    // Mobile hotspot - 192.168.43.x
    ...Array.from({length: 10}, (_, i) => `192.168.43.${1 + i}`),
    // Mobile hotspot - 192.168.137.x (Windows hotspot)
    ...Array.from({length: 5}, (_, i) => `192.168.137.${1 + i}`),
    // Other common ranges
    '192.168.100.1', '192.168.254.1', '10.0.1.1', '172.20.10.1',
    'localhost'
  ];
  
  networkRanges.forEach(ip => {
    const url = getBackendURL(ip);
    if (!urls.includes(url)) {
      urls.push(url);
    }
  });
  
  return urls;
};

const POSSIBLE_BACKEND_URLS = generatePossibleURLs();
let ACTIVE_API_BASE_URL = POSSIBLE_BACKEND_URLS[0]; // Default to current

console.log(`🔍 Generated ${POSSIBLE_BACKEND_URLS.length} possible backend URLs to try`);

// Function to detect working backend URL with smart network discovery
const detectBackendURL = async () => {
  console.log('🔍 Detecting backend URL...');
  console.log(`📡 Testing ${POSSIBLE_BACKEND_URLS.length} possible URLs...`);
  
  // First, try known URLs quickly
  for (const url of POSSIBLE_BACKEND_URLS) {
    try {
      console.log(`📡 Testing: ${url}`);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // 3s timeout
      
      const response = await fetch(`${url}/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          console.log(`✅ Backend found at: ${url}`);
          ACTIVE_API_BASE_URL = url;
          
          // Save this working IP to network config for future use
          const ip = url.replace('http://', '').replace(':8000', '');
          updateKnownNetwork(ip, 'Auto-discovered');
          
          return url;
        }
      }
    } catch (error) {
      // Silently continue to next URL
    }
  }
  
  console.log('⚠️ No backend found in predefined list');
  console.log('🔄 Attempting network discovery...');
  
  // If no predefined URL works, try to discover via common network patterns
  const discoveredURL = await discoverBackendOnNetwork();
  if (discoveredURL) {
    return discoveredURL;
  }
  
  console.log('❌ Backend discovery failed, using default URL');
  return POSSIBLE_BACKEND_URLS[0];
};

// Network discovery function for completely new networks
const discoverBackendOnNetwork = async () => {
  console.log('🌐 Attempting network discovery...');
  
  // Try to detect current device's network and scan common IPs in that range
  const commonNetworkBases = [
    '192.168.0.', '192.168.1.', '192.168.2.', 
    '10.0.0.', '10.0.1.', '172.16.0.', 
    '192.168.43.', '192.168.137.'
  ];
  
  for (const base of commonNetworkBases) {
    // Try common host IPs in each network range
    const hostIPs = [1, 100, 101, 102, 103, 104, 105, 110, 150, 200, 254];
    
    for (const host of hostIPs) {
      const ip = `${base}${host}`;
      const url = `http://${ip}:8000`;
      
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout for discovery
        
        const response = await fetch(`${url}/health`, {
          method: 'GET', 
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.message && data.message.includes('healthy')) {
            console.log(`🎉 Backend discovered at: ${url}`);
            ACTIVE_API_BASE_URL = url;
            
            // Save this discovered IP
            updateKnownNetwork(ip, 'Network Discovery');
            
            return url;
          }
        }
      } catch (error) {
        // Continue scanning
      }
    }
  }
  
  return null;
};

// Helper function to save discovered networks
const updateKnownNetwork = (ip, source = 'Manual') => {
  try {
    console.log(`💾 Saving discovered network: ${ip} (${source})`);
    // In a real app, you might want to persist this to AsyncStorage
    // For now, just log it
    NETWORK_CONFIG.knownNetworks.push({
      name: `${source} - ${new Date().toLocaleDateString()}`,
      ip: ip,
      port: "8000"
    });
  } catch (error) {
    console.log('⚠️ Could not save network configuration');
  }
};

// Initialize backend detection
detectBackendURL().then(url => {
  console.log(`🚀 Using backend: ${url}`);
}).catch(err => {
  console.log('❌ Backend detection failed:', err);
});

const api = axios.create({
  timeout: 30000, // 30 seconds timeout for file uploads
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to use dynamic URL
api.interceptors.request.use(async (config) => {
  // Ensure we have the latest working URL
  if (!config.baseURL) {
    config.baseURL = ACTIVE_API_BASE_URL;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Interceptor to handle network errors and retry with different URLs
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.code === 'NETWORK_ERROR' || error.code === 'ECONNREFUSED') {
      console.log('🔄 Network error detected, trying to find new backend URL...');
      const newUrl = await detectBackendURL();
      if (newUrl !== ACTIVE_API_BASE_URL) {
        console.log(`🔄 Retrying with new URL: ${newUrl}`);
        // Retry the request with new URL
        error.config.baseURL = newUrl;
        return api.request(error.config);
      }
    }
    return Promise.reject(error);
  }
);

// API service class
export class ApiService {
  
  // Get current backend URL
  static getCurrentBackendURL() {
    return ACTIVE_API_BASE_URL;
  }
  
  // Manually set backend URL (useful for troubleshooting)
  static setBackendURL(url) {
    console.log(`🔧 Manually setting backend URL to: ${url}`);
    ACTIVE_API_BASE_URL = url;
  }
  
  // Force re-detection of backend URL
  static async detectBackend() {
    return await detectBackendURL();
  }
  
  // Test connection to backend
  static async testConnection() {
    try {
      const response = await api.get('/health');
      return { 
        success: true, 
        message: response.data.message,
        url: ACTIVE_API_BASE_URL 
      };
    } catch (error) {
      // Try to detect new backend URL on connection failure
      console.log('🔄 Connection test failed, trying to detect new backend...');
      const newUrl = await detectBackendURL();
      if (newUrl) {
        try {
          const retryResponse = await api.get('/health');
          return { 
            success: true, 
            message: retryResponse.data.message,
            url: ACTIVE_API_BASE_URL 
          };
        } catch (retryError) {
          return { 
            success: false, 
            error: retryError.message,
            url: ACTIVE_API_BASE_URL 
          };
        }
      }
      return { 
        success: false, 
        error: error.message,
        url: ACTIVE_API_BASE_URL 
      };
    }
  }

  // Summarization API - Updated for new backend with summary type support
  static async summarizeDocument(file, textInput, model = 'gemini-2.0-flash', summaryType = 'comprehensive') {
    try {
      // Define summary lengths based on type (matches backend exactly)
      const summaryLengths = {
        'brief': { min: 50, max: 150 },        // Quick overview
        'standard': { min: 150, max: 300 },    // Balanced detail
        'comprehensive': { min: 300, max: 600 }, // Detailed analysis
        'detailed': { min: 500, max: 1000 }    // Full breakdown
      };
      
      // Get length requirements for selected type
      const lengths = summaryLengths[summaryType] || summaryLengths['comprehensive'];
      
      if (file) {
        // Handle file upload summarization
        const formData = new FormData();
        formData.append('file', {
          uri: file.uri,
          type: file.type || 'application/pdf',
          name: file.name || 'document.pdf',
        });
        formData.append('max_length', lengths.max);  // Set target length
        formData.append('min_length', lengths.min);  // Set minimum length
        formData.append('model', model);              // Specify AI model

        const response = await api.post('/upload/summarize', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        // Extract only the summary field from backend response
        console.log('Upload summarize backend response:', response.data);
        const backendData = response.data;
        return { 
          success: true, 
          summary: backendData.summary,
          message: backendData.message,
          processing_time_ms: backendData.processing_time_ms,
          model_used: backendData.model_used
        };
      } else if (textInput) {
        // Use text endpoint
        const response = await api.post('/summarize', {
          text: textInput,
          max_length: lengths.max,
          min_length: lengths.min,
          model: model
        });
        // Extract only the summary field from backend response
        console.log('Summarize backend response:', response.data);
        const backendData = response.data;
        const result = { 
          success: true, 
          summary: backendData.summary,
          message: backendData.message,
          processing_time_ms: backendData.processing_time_ms,
          model_used: backendData.model_used
        };
        console.log('Final API result:', result);
        return result;
      }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || error.message 
      };
    }
  }

  // PII Masking API - Updated for new backend
  static async maskPII(file, textInput, maskMethod = "replace", entityTypes = null, model = "regex+presidio+spacy") {
    try {
      if (file) {
        const formData = new FormData();
        formData.append('file', {
          uri: file.uri,
          type: file.type || 'application/pdf',
          name: file.name || 'document.pdf',
        });
        formData.append('mask_method', maskMethod);
        formData.append('confidence_threshold', '0.8');
        formData.append('use_gemini', model === 'gemini-2.0-flash' ? 'true' : 'false');
        formData.append('model', model);

        const response = await api.post('/upload/mask', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        // Extract only the masking fields from backend response
        console.log('Upload mask backend response:', response.data);
        const backendData = response.data;
        const maskingData = backendData.masking || backendData;
        return { 
          success: true, 
          masked_text: maskingData.masked_text,
          entities_found: maskingData.entities_found,
          total_entities: maskingData.total_entities,
          message: backendData.message || maskingData.message,
          processing_time_ms: backendData.processing_time_ms || maskingData.processing_time_ms,
          model_used: backendData.model_used || maskingData.model_used
        };
      } else if (textInput) {
        const response = await api.post('/mask', {
          text: textInput,
          entity_types: entityTypes,
          mask_method: maskMethod,
          confidence_threshold: 0.8,
          use_gemini: model === 'gemini-2.0-flash',
          model: model
        });
        // Extract only the masking fields from backend response
        console.log('Mask backend response:', response.data);
        const backendData = response.data;
        const maskingData = backendData.masking || backendData;
        return { 
          success: true, 
          masked_text: maskingData.masked_text,
          entities_found: maskingData.entities_found,
          total_entities: maskingData.total_entities,
          message: backendData.message || maskingData.message,
          processing_time_ms: backendData.processing_time_ms || maskingData.processing_time_ms,
          model_used: backendData.model_used || maskingData.model_used
        };
      }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || error.message 
      };
    }
  }

  // Document Classification API - Updated for new backend
  static async classifyDocument(file, textInput) {
    try {
      if (file) {
        const formData = new FormData();
        formData.append('file', {
          uri: file.uri,
          type: file.type || 'application/pdf',
          name: file.name || 'document.pdf',
        });
        formData.append('model', 'gemini-2.0-flash');
        formData.append('include_analysis', 'true');

        const response = await api.post('/upload/classify', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        // Extract only the classification fields from backend response
        console.log('Upload classify backend response:', response.data);
        const backendData = response.data;
        const classificationData = backendData.classification || backendData;
        return { 
          success: true, 
          predicted_label: classificationData.predicted_label,
          confidence: classificationData.confidence,
          analysis: classificationData.analysis,
          message: backendData.message || classificationData.message,
          processing_time_ms: backendData.processing_time_ms || classificationData.processing_time_ms,
          model_used: backendData.model_used || classificationData.model_used
        };
      } else if (textInput) {
        const response = await api.post('/classify', {
          text: textInput,
          model: 'gemini-2.0-flash',
          include_analysis: true
        });
        // Extract only the classification fields from backend response
        console.log('Classify backend response:', response.data);
        const backendData = response.data;
        const classificationData = backendData.classification || backendData;
        return { 
          success: true, 
          predicted_label: classificationData.predicted_label,
          confidence: classificationData.confidence,
          analysis: classificationData.analysis,
          message: backendData.message || classificationData.message,
          processing_time_ms: backendData.processing_time_ms || classificationData.processing_time_ms,
          model_used: backendData.model_used || classificationData.model_used
        };
      }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || error.message 
      };
    }
  }

  // Q&A API - Updated for new backend with mode support
  static async askQuestion(file, question, textInput, model = 'gemini-2.0-flash', mode = 'document') {
    try {
      // Validate required question parameter
      if (!question || !question.trim()) {
        return { 
          success: false, 
          error: 'Question is required' 
        };
      }

      // For general mode, use simple Q&A endpoint without context
      if (mode === 'general') {
        const response = await api.post('/qna', {
          question: question.trim(),
          context: '', // Empty context for general mode
          model: model,
          mode: 'general',
          include_sources: true
        });
        
        console.log('General Q&A backend response:', response.data);
        const backendData = response.data;
        return { 
          success: true, 
          answer: backendData.answer,
          sources: backendData.sources,
          confidence: backendData.confidence,
          message: backendData.message,
          processing_time_ms: backendData.processing_time_ms,
          model_used: backendData.model_used
        };
      }

      // Document mode - requires file or text input
      if (file) {
        const formData = new FormData();
        
        formData.append('file', {
          uri: file.uri,
          type: file.mimeType || file.type || 'application/pdf',
          name: file.name || 'document.pdf',
        });
        
        formData.append('question', String(question.trim()));
        formData.append('model', model);
        formData.append('mode', 'document');
        formData.append('use_ocr', 'true');

        const response = await api.post('/upload/qna', formData, {
          headers: { 
            'Content-Type': 'multipart/form-data',
          },
        });
        // Extract only the Q&A fields from backend response
        console.log('Upload Q&A backend response:', response.data);
        const backendData = response.data;
        return { 
          success: true, 
          answer: backendData.answer,
          sources: backendData.sources,
          confidence: backendData.confidence,
          message: backendData.message,
          processing_time_ms: backendData.processing_time_ms,
          model_used: backendData.model_used
        };
      } else if (textInput && textInput.trim()) {
        const response = await api.post('/qna', {
          question: question.trim(),
          context: textInput.trim(),
          model: model,
          mode: 'document',
          include_sources: true
        });
        // Extract only the Q&A fields from backend response
        console.log('Q&A backend response:', response.data);
        const backendData = response.data;
        return { 
          success: true, 
          answer: backendData.answer,
          sources: backendData.sources,
          confidence: backendData.confidence,
          message: backendData.message,
          processing_time_ms: backendData.processing_time_ms,
          model_used: backendData.model_used
        };
      } else {
        return { 
          success: false, 
          error: 'Document mode requires either file or text input' 
        };
      }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || error.message 
      };
    }
  }

  // Get backend statistics
  static async getStats() {
    try {
      const response = await api.get('/stats');
      return { success: true, data: response.data };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || error.message 
      };
    }
  }

  // Get available models
  static async getAvailableModels() {
    try {
      const response = await api.get('/models');
      return { success: true, data: response.data };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || error.message 
      };
    }
  }

  // Download processed content as PDF
  static async downloadAsPDF(content, filename, taskType, title = null) {
    try {
      const response = await api.post('/download', {
        content: content,
        format: 'pdf',
        filename: filename,
        title: title || `${taskType} Result`,
        task_type: taskType
      });
      
      return { 
        success: true, 
        data: response.data 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || error.message 
      };
    }
  }

  // New functions for updated frontend screens
  static async summarizeText(data) {
    try {
      const response = await api.post('/summarize', data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }

  static async uploadAndSummarize(formData, model = 'gemini-2.0-flash') {
    try {
      const response = await api.post(`/upload/summarize?model=${model}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }

  static async classifyText(data) {
    try {
      const response = await api.post('/classify', data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }

  static async uploadAndClassify(formData, model = 'gemini-2.0-flash') {
    try {
      const response = await api.post(`/upload/classify?model=${model}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }

  static async answerQuestion(data) {
    try {
      const response = await api.post('/qna', data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }

  static async uploadAndAsk(formData, question, model = 'gemini-2.0-flash') {
    try {
      const response = await api.post(`/upload/qna?question=${encodeURIComponent(question)}&model=${model}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }

  static async maskText(data) {
    try {
      const response = await api.post('/mask', data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }

  static async uploadAndMask(formData, options = {}) {
    try {
      const params = new URLSearchParams(options).toString();
      const response = await api.post(`/upload/mask?${params}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || error.message);
    }
  }
}

export default ApiService;