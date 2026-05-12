// app/utils/documentPicker.js
import * as DocumentPicker from 'expo-document-picker';

export class DocumentPickerUtil {
  
  // Pick a document file
  static async pickDocument() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (result.type === 'success') {
        return {
          success: true,
          file: {
            uri: result.uri,
            name: result.name,
            type: result.mimeType,
            size: result.size,
          }
        };
      } else {
        return { success: false, cancelled: true };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Validate file size (max 10MB)
  static validateFileSize(file, maxSizeMB = 10) {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return {
        valid: false,
        error: `File size (${(file.size / (1024 * 1024)).toFixed(2)}MB) exceeds maximum allowed size of ${maxSizeMB}MB`
      };
    }
    return { valid: true };
  }

  // Validate file type
  static validateFileType(file) {
    const allowedTypes = [
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'Unsupported file type. Please select a PDF, TXT, or Word document.'
      };
    }
    return { valid: true };
  }

  // Complete file validation
  static validateFile(file) {
    const typeValidation = this.validateFileType(file);
    if (!typeValidation.valid) {
      return typeValidation;
    }

    const sizeValidation = this.validateFileSize(file);
    if (!sizeValidation.valid) {
      return sizeValidation;
    }

    return { valid: true };
  }
}

export default DocumentPickerUtil;