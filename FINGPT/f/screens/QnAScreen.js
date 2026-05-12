
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator,
  Modal, Pressable, FlatList, KeyboardAvoidingView, Platform, SafeAreaView
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import ApiService from '../services/api';

const AVAILABLE_QA_MODELS = [
  'flan-t5-base',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite', 
  'llama-3.3-70b-versatile'
];

const MODEL_DISPLAY_NAMES = {
  'flan-t5-base': 'FLAN-T5 Base (Local)',
  'gemini-2.0-flash': 'Gemini 2.0 Flash',
  'gemini-2.0-flash-lite': 'Gemini 2.0 Flash Lite',
  'llama-3.3-70b-versatile': 'Llama 3.3 70B Versatile'
};

const QnAScreen = () => {
  const [sessionId, setSessionId] = useState('');
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [qaModel, setQaModel] = useState(AVAILABLE_QA_MODELS[0]);
  const [modelModalVisible, setModelModalVisible] = useState(false);
  const [inputMode, setInputMode] = useState('upload');
  const [textDoc, setTextDoc] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [qnaMode, setQnaMode] = useState('document'); // 'document' or 'general'
  const [isInputFocused, setIsInputFocused] = useState(false);

  const chatScrollViewRef = useRef();

  useEffect(() => setSessionId(uuidv4()), []);
  useEffect(() => {
    if (chatScrollViewRef.current) {
      chatScrollViewRef.current.scrollToEnd({ animated: true });
    }
  }, [chatHistory]);

  const handleFilePick = async () => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'text/plain'],
      copyToCacheDirectory: true,
    });

    if (!result.canceled && result.assets?.length > 0) {
      const file = result.assets[0];
      setUploadedFileName(file.name);
      setChatHistory([
        { role: 'assistant', content: `Document '${file.name}' uploaded. You can now ask questions.` },
      ]);
      // Store the file for later use
      setSelectedFile(file);
    }
  } catch (e) {
    console.error('Upload error:', e);
    setError('Failed to upload file.');
  }
};


  const handleUploadText = async () => {
    if (!textDoc.trim()) return;
    try {
      setUploadedFileName('Custom Text');
      setChatHistory([
        { role: 'assistant', content: 'Text ready. You can now ask questions about it.' },
      ]);
    } catch (e) {
      console.error('Text upload error:', e);
      setError('Failed to prepare text.');
    }
  };

  const handleSendQuestion = async () => {
    if (!question.trim()) {
      setError('Question is required');
      return;
    }
    
    // Check content based on Q&A mode and input mode
    if (qnaMode === 'document') {
      if (inputMode === 'upload') {
        if (!selectedFile) {
          setError('Please select a file first for document-based Q&A');
          return;
        }
      } else if (inputMode === 'text') {
        if (!textDoc.trim()) {
          setError('Please enter text content first for document-based Q&A');
          return;
        }
      }
    }
    // For general mode, no content requirements
    
    const q = question.trim();
    setChatHistory(prev => [...prev, { role: 'user', content: q }]);
    setQuestion('');
    setLoading(true);
    setError('');
    
    try {
      const response = await ApiService.askQuestion(
        qnaMode === 'document' ? selectedFile : null,
        q,
        qnaMode === 'document' && inputMode === 'text' ? textDoc : null,
        qaModel,
        qnaMode // Pass the Q&A mode
      );

      if (response.success) {
        setChatHistory(prev => [
          ...prev,
          { role: 'assistant', content: response.answer || 'No answer returned' },
        ]);
      } else {
        throw new Error(response.error);
      }
    } catch (e) {
      console.error('Answer fetch error:', e);
      setError('Failed to get answer: ' + e.message);
      setChatHistory(prev => [
        ...prev,
        { role: 'assistant', content: 'Error getting answer.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportChat = async () => {
    const content = chatHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');
    const fileUri = FileSystem.documentDirectory + `chat_${Date.now()}.txt`;
    await FileSystem.writeAsStringAsync(fileUri, content);
    Sharing.shareAsync(fileUri);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={styles.header}>
          <Text style={styles.headerText}>Q&A Assistant</Text>
        </View>

        <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
          {/* Q&A Mode Toggle Bubble */}
          <View style={styles.qnaModeContainer}>
            <Text style={styles.qnaModeLabel}>Q&A Mode:</Text>
            <View style={styles.qnaModeBubbleContainer}>
              <TouchableOpacity 
                onPress={() => setQnaMode('document')} 
                style={[
                  styles.qnaModeBubble, 
                  qnaMode === 'document' && styles.activeQnaModeBubble
                ]}
              >
                <Text style={[
                  styles.qnaModeBubbleText, 
                  qnaMode === 'document' && styles.activeQnaModeBubbleText
                ]}>
                  Document
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => setQnaMode('general')} 
                style={[
                  styles.qnaModeBubble, 
                  qnaMode === 'general' && styles.activeQnaModeBubble
                ]}
              >
                <Text style={[
                  styles.qnaModeBubbleText, 
                  qnaMode === 'general' && styles.activeQnaModeBubbleText
                ]}>
                  General
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {qnaMode === 'document' && (
            <View style={styles.toggleRow}>
              <TouchableOpacity onPress={() => setInputMode('upload')} style={[styles.toggleButton, inputMode === 'upload' && styles.activeToggle]}>
                <Text style={styles.toggleText}>Upload File</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setInputMode('text')} style={[styles.toggleButton, inputMode === 'text' && styles.activeToggle]}>
                <Text style={styles.toggleText}>Paste Text</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.modelPickerContainer}>
            <Text style={styles.modelLabel}>Select Model:</Text>
            <Pressable onPress={() => setModelModalVisible(true)} style={styles.dropdownBox}>
              <Text numberOfLines={1} style={styles.dropdownText}>
                {MODEL_DISPLAY_NAMES[qaModel] || qaModel}
              </Text>
              <Ionicons name="chevron-down" size={22} color="#222" />
            </Pressable>

            <Modal visible={modelModalVisible} animationType="slide" transparent>
              <View style={styles.modalBackground}>
                <View style={styles.modalContent}>
                  <FlatList
                    data={AVAILABLE_QA_MODELS}
                    keyExtractor={item => item}
                    renderItem={({ item }) => (
                      <TouchableOpacity onPress={() => { setQaModel(item); setModelModalVisible(false); }} style={styles.modalItem}>
                        <Text style={styles.modalItemText}>{MODEL_DISPLAY_NAMES[item] || item}</Text>
                      </TouchableOpacity>
                    )}
                  />
                  <TouchableOpacity onPress={() => setModelModalVisible(false)} style={styles.closeButton}>
                    <Text style={{ color: 'white' }}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
          </View>

          {qnaMode === 'document' && (
            inputMode === 'upload' ? (
              <TouchableOpacity onPress={handleFilePick} style={styles.fullWidthButton} disabled={loading}>
                <Text style={styles.buttonText}>{loading ? 'Uploading...' : 'Select File'}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.textPasteArea}>
                <TextInput
                  multiline
                  placeholder="Paste your content here..."
                  style={styles.textInputBox}
                  value={textDoc}
                  onChangeText={setTextDoc}
                  editable={!loading}
                />
                <TouchableOpacity onPress={handleUploadText} style={styles.fullWidthButton} disabled={loading}>
                  <Text style={styles.buttonText}>Upload</Text>
                </TouchableOpacity>
              </View>
            )
          )}

          <View style={styles.chatContainer}>
            <ScrollView ref={chatScrollViewRef} style={styles.chatBox} contentContainerStyle={styles.chatContentContainer}>
              {chatHistory.length === 0 ? (
                <Text style={styles.empty}>
                  {qnaMode === 'document' 
                    ? 'Upload or paste content, then ask your questions here.' 
                    : 'Ask any general question.'
                  }
                </Text>
              ) : (
                chatHistory.map((msg, idx) => (
                  <View key={idx} style={[styles.bubble, msg.role === 'user' ? styles.user : styles.assistant]}>
                    <Text style={styles.chatText}>{msg.content}</Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </ScrollView>

        {/* Fixed Input Bar at Bottom - Always Visible */}
        <View style={styles.bottomContainer}>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, isInputFocused && styles.inputFocused]}
              placeholder="Ask a question..."
              value={question}
              onChangeText={setQuestion}
              editable={!loading}
              multiline={false}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
            />
            <TouchableOpacity 
              onPress={handleSendQuestion} 
              disabled={!question.trim()} 
              style={[styles.iconButton, !question.trim() && styles.iconButtonDisabled]}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="send" size={20} color="#fff" />}
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity onPress={handleExportChat} style={styles.exportButton}>
            <Text style={styles.exportText}>Export TXT</Text>
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff'
  },
  container: { 
    flex: 1, 
    backgroundColor: '#fff'
  },
  contentContainer: {
    flex: 1
  },
  header: { 
    paddingTop: 20, 
    paddingBottom: 6, 
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  headerText: { 
    fontSize: 18, 
    fontWeight: '600', 
    textAlign: 'center', 
    color: '#111' 
  },
  
  // Q&A Mode Toggle Bubble Styles
  qnaModeContainer: { 
    paddingHorizontal: 16, 
    paddingVertical: 8,
    marginBottom: 6, 
    alignItems: 'center',
    backgroundColor: '#fff'
  },
  qnaModeLabel: { 
    fontSize: 13, 
    marginBottom: 6, 
    color: '#333', 
    fontWeight: '500' 
  },
  qnaModeBubbleContainer: { 
    flexDirection: 'row', 
    backgroundColor: '#f0f0f0', 
    borderRadius: 25, 
    padding: 4 
  },
  qnaModeBubble: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 2,
    backgroundColor: 'transparent'
  },
  activeQnaModeBubble: {
    backgroundColor: '#1a1a1a',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2
  },
  qnaModeBubbleText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500'
  },
  activeQnaModeBubbleText: {
    color: '#fff'
  },
  
  toggleRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 8, paddingVertical: 8 },
  toggleButton: { padding: 10, marginHorizontal: 8, borderBottomWidth: 2, borderColor: 'transparent' },
  activeToggle: { borderColor: '#000' },
  toggleText: { fontSize: 14, color: '#666' },
  modelPickerContainer: { paddingHorizontal: 16, marginBottom: 6 },
  modelLabel: { fontSize: 14, marginBottom: 6, color: '#333' },
  dropdownBox: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, borderWidth: 1, borderRadius: 6, borderColor: '#ddd', backgroundColor: '#fafafa'
  },
  dropdownText: { flex: 1, fontSize: 15, color: '#222' },
  modalBackground: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 40 },
  modalContent: { backgroundColor: '#fff', borderRadius: 10, padding: 16, maxHeight: '60%' },
  modalItem: { paddingVertical: 12 },
  modalItemText: { fontSize: 15 },
  closeButton: { backgroundColor: '#1a1a1a', padding: 12, borderRadius: 6, alignItems: 'center', marginTop: 12 },
  actionButton: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  fullWidthButton: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 8,
    marginHorizontal: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    maxWidth: 320,
    alignSelf: 'center',
    width: '90%',
  },
  // removed selectFileButton style
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  // removed selectFileButton and selectFileButtonText styles
  textPasteArea: { paddingHorizontal: 16, marginBottom: 8 },
  textInputBox: {
    borderColor: '#ccc', borderWidth: 1, borderRadius: 6,
    padding: 10, height: 80, textAlignVertical: 'top', fontSize: 14,
    backgroundColor: '#fdfdfd', marginBottom: 8,
  },
  chatContainer: {
    flex: 1,
    minHeight: 200
  },
  chatBox: { 
    flex: 1, 
    paddingHorizontal: 16, 
    marginBottom: 8
  },
  chatContentContainer: {
    paddingBottom: 20,
    flexGrow: 1
  },
  bottomContainer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingBottom: Platform.OS === 'ios' ? 40 : 30,
    paddingTop: 16
  },
  bubble: { padding: 12, borderRadius: 8, marginVertical: 8, maxWidth: '85%' },
  user: { backgroundColor: '#d0e8ff', alignSelf: 'flex-end' },
  assistant: { backgroundColor: '#eeeeee', alignSelf: 'flex-start' },
  chatText: { fontSize: 14, color: '#111' },
  inputContainer: {
    flexDirection: 'row', 
    paddingHorizontal: 16,
    paddingVertical: 16, 
    backgroundColor: '#ffffff',
    minHeight: 80,
    alignItems: 'center'
  },
  input: {
    flex: 1, 
    borderColor: '#ccc', 
    borderWidth: 1.5, 
    borderRadius: 25,
    paddingHorizontal: 18, 
    paddingVertical: 14, 
    marginRight: 10, 
    fontSize: 16,
    height: 48,
    backgroundColor: '#ffffff',
    textAlignVertical: 'center',
    color: '#333'
  },
  inputFocused: {
    borderColor: '#059669',
    borderWidth: 2,
    backgroundColor: '#ffffff',
    shadowColor: '#059669',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6
  },
  iconButton: {
    backgroundColor: '#059669', 
    padding: 12, 
    borderRadius: 25,
    justifyContent: 'center', 
    alignItems: 'center',
    alignSelf: 'center',
    minWidth: 48,
    minHeight: 48
  },
  iconButtonDisabled: {
    backgroundColor: '#ccc'
  },
  exportButton: {
    backgroundColor: '#444', 
    alignSelf: 'center', 
    marginVertical: 8,
    borderRadius: 6, 
    paddingVertical: 8, 
    paddingHorizontal: 28
  },
  exportText: { color: '#fff', fontSize: 14 },
  error: { color: '#e74c3c', textAlign: 'center', padding: 8, fontSize: 13, marginHorizontal: 16 },
  empty: { textAlign: 'center', color: '#999', fontStyle: 'italic', fontSize: 13, padding: 16 },
});

export default QnAScreen;