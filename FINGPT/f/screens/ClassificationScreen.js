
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
  'roberta-base',
  'gemini-2.0-flash', 
  'gemini-2.0-flash-lite',
  'llama-3.3-70b-versatile'
];

const MODEL_DISPLAY_NAMES = {
  'roberta-base': 'RoBERTa Base (Local)',
  'gemini-2.0-flash': 'Gemini 2.0 Flash',
  'gemini-2.0-flash-lite': 'Gemini 2.0 Flash Lite',
  'llama-3.3-70b-versatile': 'Llama 3.3 70B Versatile'
};

const ClassificationScreen = () => {
  const [tab, setTab] = useState('file');
  const [selectedFile, setSelectedFile] = useState(null);
  const [manualText, setManualText] = useState('');
  const [selectedModel, setSelectedModel] = useState(AVAILABLE_MODELS[0]);
  const [classificationResult, setClassificationResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloadLoading, setDownloadLoading] = useState(false);

  // Download classification result as PDF
  const handleDownloadPDF = async () => {
    if (!classificationResult || classificationResult.trim() === '') {
      Alert.alert('No Content', 'Please classify a document first before downloading.');
      return;
    }

    setDownloadLoading(true);
    try {
      const metadata = {
        model: selectedModel,
        originalLength: (selectedFile?.name || manualText || '').length,
        outputLength: classificationResult.length
      };

      const result = await PDFGenerator.generateAndSharePDF(
        classificationResult,
        'Document Classification',
        'classification',
        metadata
      );

      if (result.success) {
        Alert.alert('Success', 'Classification PDF generated and ready to share!');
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
        type: ['application/pdf', 'text/plain'],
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

  const handleClassify = async () => {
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
    setClassificationResult('');

    try {
      const response = await ApiService.classifyDocument(
        tab === 'file' ? selectedFile : null,
        tab === 'text' ? manualText : null,
        selectedModel
      );

      if (response.success) {
        // Now predicted_label is directly available in response
        setClassificationResult(response.predicted_label || 'No classification returned');
      } else {
        throw new Error(response.error);
      }
    } catch (err) {
      console.error('Classification error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Classification Assistant</Text>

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
          style={[styles.button, styles.classifyButton, loading && { opacity: 0.6 }]}
          onPress={handleClassify}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Classify</Text>}
        </TouchableOpacity>

        {error !== '' && <Text style={styles.error}>{error}</Text>}

        {classificationResult !== '' ? (
          <View>
            <View style={styles.resultBox}>
              <Text style={styles.resultTitle}>Classification Result:</Text>
              <Text style={styles.resultText}>{classificationResult}</Text>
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
          <Text style={styles.placeholder}>Upload or paste content to classify it.</Text>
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
  classifyButton: {
    backgroundColor: '#089b48ff',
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

export default ClassificationScreen;