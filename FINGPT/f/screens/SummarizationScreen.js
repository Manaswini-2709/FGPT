import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as DocumentPicker from 'expo-document-picker';
import ApiService from '../services/api';
import PDFGenerator from '../utils/pdfGenerator';

const AVAILABLE_MODELS = [
  'flan-t5-base',
  'flan-t5-large', 
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'meta-llama/llama-4-scout-17b-16e-instruct'
];

const MODEL_DISPLAY_NAMES = {
  'flan-t5-base': 'FLAN-T5 Base (Local)',
  'flan-t5-large': 'FLAN-T5 Large', 
  'gemini-2.0-flash': 'Gemini 2.0 Flash',
  'gemini-2.0-flash-lite': 'Gemini 2.0 Flash Lite',
  'meta-llama/llama-4-scout-17b-16e-instruct': 'Llama 4 Scout 17B'
};

const SUMMARY_TYPES = ['brief', 'concise', 'balanced', 'detailed', 'comprehensive'];

const SummarizationScreen = () => {
  const [tab, setTab] = useState('file');
  const [selectedModel, setSelectedModel] = useState(AVAILABLE_MODELS[0]);
  const [summaryType, setSummaryType] = useState(SUMMARY_TYPES[0]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [manualText, setManualText] = useState('');
  const [summary, setSummary] = useState('');
  
  // Safe summary setter that ensures only clean text is set
  const setSafeSummary = (value) => {
    if (typeof value === 'string') {
      // Clean the string to remove any JSON-like content
      let cleanText = value;
      
      // If it looks like JSON, try to parse and extract summary
      if (cleanText.startsWith('{') && cleanText.includes('"summary"')) {
        try {
          const parsed = JSON.parse(cleanText);
          cleanText = parsed.summary || 'No summary available';
        } catch (e) {
          // If parsing fails, try to extract text after "summary":"
          const match = cleanText.match(/"summary":"([^"]+)"/);
          if (match) {
            cleanText = match[1];
          } else {
            cleanText = 'Error parsing summary';
          }
        }
      }
      
      setSummary(cleanText);
    } else if (value && typeof value === 'object') {
      // If it's an object, extract the summary field
      const summaryText = value.summary || value.text || 'No summary available';
      setSummary(String(summaryText));
    } else {
      setSummary(String(value || 'No summary available'));
    }
  };
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloadLoading, setDownloadLoading] = useState(false);

  // Download summary as PDF
  const handleDownloadPDF = async () => {
    if (!summary || summary.trim() === '') {
      Alert.alert('No Content', 'Please generate a summary first before downloading.');
      return;
    }

    setDownloadLoading(true);
    try {
      const metadata = {
        model: selectedModel,
        summaryType: summaryType,
        originalLength: (selectedFile?.name || manualText || '').length,
        outputLength: summary.length
      };

      const result = await PDFGenerator.generateAndSharePDF(
        summary,
        'Document Summary',
        'summarization',
        metadata
      );

      if (result.success) {
        Alert.alert('Success', 'Summary PDF generated and ready to share!');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Download Error', error.message || 'Failed to generate PDF');
    } finally {
      setDownloadLoading(false);
    }
  };

  const handleFilePick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.length > 0) {
        setSelectedFile(result.assets[0]);
        setManualText('');
        setError('');
      } else {
        setSelectedFile(null);
      }
    } catch (err) {
      setError('Failed to pick file: ' + err.message);
      console.error('File picker error:', err);
    }
  };

  const handleSummarize = async () => {
    if (tab === 'file' && !selectedFile) {
      Alert.alert('Missing File', 'Please select a file.');
      return;
    }

    if (tab === 'text' && !manualText.trim()) {
      Alert.alert('Missing Text', 'Please paste some text.');
      return;
    }

    setLoading(true);
    setError('');
    setSafeSummary('');

    try {
      const response = await ApiService.summarizeDocument(
        tab === 'file' ? selectedFile : null,
        tab === 'text' ? manualText : null,
        selectedModel,
        summaryType
      );

      if (response.success) {
        // Now we get a clean summary field
        const summaryText = response.summary || 'No summary available';
        console.log('Extracted summary text:', summaryText);
        setSafeSummary(summaryText);
      } else {
        throw new Error(response.error);
      }
    } catch (err) {
      console.error('Summarization error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Summarization Assistant</Text>

        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, tab === 'file' && styles.activeTab]}
            onPress={() => setTab('file')}
          >
            <Text style={[styles.tabText, tab === 'file' && styles.activeTabText]}>Upload File</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === 'text' && styles.activeTab]}
            onPress={() => setTab('text')}
          >
            <Text style={[styles.tabText, tab === 'text' && styles.activeTabText]}>Paste Text</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Select Model:</Text>
        <View style={styles.pickerWrapper}>
          <Picker
            selectedValue={selectedModel}
            onValueChange={(value) => setSelectedModel(value)}
            style={styles.picker}
          >
            {AVAILABLE_MODELS.map((model) => (
              <Picker.Item key={model} label={MODEL_DISPLAY_NAMES[model] || model} value={model} />
            ))}
          </Picker>
        </View>

        <Text style={styles.label}>Summary Type:</Text>
        <View style={styles.pickerWrapper}>
          <Picker
            selectedValue={summaryType}
            onValueChange={(value) => setSummaryType(value)}
            style={styles.picker}
          >
            {SUMMARY_TYPES.map((type) => (
              <Picker.Item key={type} label={type} value={type} />
            ))}
          </Picker>
        </View>

        {tab === 'file' ? (
          <>
            <TouchableOpacity style={styles.button} onPress={handleFilePick}>
              <Text style={styles.buttonText}>Select File</Text>
            </TouchableOpacity>
            {selectedFile && (
              <View style={styles.fileInfo}>
                <Text style={styles.fileName}>{selectedFile.name}</Text>
                <Text style={styles.fileSize}>
                  Size: {(selectedFile.size / 1024).toFixed(1)} KB
                </Text>
              </View>
            )}
          </>
        ) : (
          <TextInput
            style={styles.textInput}
            placeholder="Paste your text here..."
            multiline
            value={manualText}
            onChangeText={(text) => setManualText(text)}
          />
        )}

        <TouchableOpacity
          style={[styles.button, styles.summarizeButton, loading && { opacity: 0.6 }]}
          onPress={handleSummarize}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Summarize</Text>}
        </TouchableOpacity>

        {error !== '' && <Text style={styles.error}>{error}</Text>}

        {summary !== '' ? (
          <View>
            <View style={styles.resultBox}>
              <Text style={styles.resultTitle}>Summary:</Text>
              <Text style={styles.resultText}>
                {typeof summary === 'string' ? summary : 'Error: Invalid summary format'}
              </Text>
            </View>
            
            <TouchableOpacity
              style={[styles.button, styles.downloadButton, downloadLoading && { opacity: 0.6 }]}
              onPress={handleDownloadPDF}
              disabled={downloadLoading}
            >
              {downloadLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>📄 Download as PDF</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.placeholder}>Upload or paste content, then summarize it here.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
    flexGrow: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    color: '#111',
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderColor: '#ddd',
  },
  tab: {
    paddingVertical: 10,
    flex: 1,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderColor: '#000',
  },
  activeTabText: {
    color: '#000',
    fontWeight: '600',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
    color: '#333',
    marginTop: 8,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    backgroundColor: '#fafafa',
    marginBottom: 10,
  },
  picker: {
    height: 48,
    width: '100%',
  },
  button: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  summarizeButton: {
    backgroundColor: '#059669',
    marginTop: 8,
  },
  downloadButton: {
    backgroundColor: '#2563eb',
    marginTop: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  fileInfo: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 12,
    color: '#666',
  },
  textInput: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    backgroundColor: '#fdfdfd',
    marginBottom: 12,
  },
  error: {
    color: '#e74c3c',
    textAlign: 'center',
    fontSize: 13,
    marginBottom: 8,
  },
  resultBox: {
    borderWidth: 1,
    borderColor: '#e1e1e1',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fafafa',
    marginTop: 12,
  },
  resultTitle: {
    fontWeight: '600',
    marginBottom: 6,
    fontSize: 14,
    color: '#000',
  },
  resultText: {
    fontSize: 14,
    color: '#222',
    lineHeight: 20,
  },
  placeholder: {
    color: '#999',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 20,
  },
});

export default SummarizationScreen;