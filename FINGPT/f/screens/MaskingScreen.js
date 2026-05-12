// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   StyleSheet,
//   ActivityIndicator,
//   SafeAreaView,
//   FlatList,
//   KeyboardAvoidingView,
//   Platform,
//   Alert,
// } from 'react-native';
// import * as DocumentPicker from 'expo-document-picker';
// import { Picker } from '@react-native-picker/picker';
// import MultiSelect from 'react-native-multiple-select';
// import ApiService from '../services/api';
// import PDFGenerator from '../utils/pdfGenerator';

// // Entity categories based on mask.py file structure
// const PERSONAL_ENTITIES = [
//   { id: 'PERSON', label: '👤 Person Names' },
//   { id: 'EMAIL_ADDRESS', label: '📧 Email Addresses' },
//   { id: 'EMAIL', label: '📧 Email (Regex)' },
//   { id: 'PHONE_NUMBER', label: '📞 Phone Numbers' },
//   { id: 'PHONE', label: '📞 Phone (Regex)' },
//   { id: 'MOBILE', label: '📱 Mobile Numbers' },
//   { id: 'FAX', label: '📠 Fax Numbers' },
// ];

// const BANKING_ENTITIES = [
//   { id: 'CREDIT_CARD', label: '💳 Credit Cards' },
//   { id: 'CREDIT_CARD_NUMBER', label: '💳 Credit Card Numbers' },
//   { id: 'DEBIT_CARD', label: '💳 Debit Cards' },
//   { id: 'US_BANK_NUMBER', label: '🏦 US Bank Numbers' },
//   { id: 'ACCOUNT_NUMBER', label: '🏦 Account Numbers' },
//   { id: 'PAN', label: '🆔 PAN Numbers' },
//   { id: 'AADHAAR', label: '🆔 Aadhaar Numbers' },
//   { id: 'IFSC', label: '🏦 IFSC Codes' },
//   { id: 'MICR', label: '🏦 MICR Codes' },
//   { id: 'UPI_ID', label: '💸 UPI IDs' },
//   { id: 'IBAN', label: '🏦 IBAN Numbers' },
//   { id: 'SWIFT_CODE', label: '🏦 SWIFT Codes' },
//   { id: 'BIC', label: '🏦 BIC Codes' },
//   { id: 'ROUTING_NUMBER', label: '🏦 Routing Numbers' },
//   { id: 'SORT_CODE', label: '🏦 Sort Codes' },
//   { id: 'LOAN_NUMBER', label: '💰 Loan Numbers' },
//   { id: 'POLICY_NUMBER', label: '📋 Policy Numbers' },
// ];

// const GOVERNMENT_ENTITIES = [
//   { id: 'US_SSN', label: '🆔 US Social Security Numbers' },
//   { id: 'US_PASSPORT', label: '🛂 US Passports' },
//   { id: 'US_DRIVER_LICENSE', label: '🚗 US Driver Licenses' },
//   { id: 'IN_PAN', label: '🆔 Indian PAN Cards' },
//   { id: 'IN_AADHAAR', label: '🆔 Indian Aadhaar' },
//   { id: 'IN_VOTER', label: '🗳️ Indian Voter IDs' },
//   { id: 'IN_PASSPORT', label: '🛂 Indian Passports' },
//   { id: 'UK_NHS', label: '🏥 UK NHS Numbers' },
//   { id: 'AU_TFN', label: '🆔 Australian Tax File Numbers' },
//   { id: 'PASSPORT', label: '🛂 Passport Numbers' },
//   { id: 'NATIONAL_ID', label: '🆔 National ID Numbers' },
//   { id: 'VOTER_ID', label: '🗳️ Voter ID Numbers' },
//   { id: 'DRIVING_LICENSE', label: '🚗 Driving License Numbers' },
//   { id: 'GSTIN', label: '🏢 GSTIN Numbers' },
//   { id: 'CIN', label: '🏢 Corporate ID Numbers' },
// ];

// const BUSINESS_ENTITIES = [
//   { id: 'ORG', label: '🏢 Organizations' },
//   { id: 'ORGANIZATION', label: '🏢 Organization Names' },
//   { id: 'INVOICE_NUMBER', label: '📄 Invoice Numbers' },
//   { id: 'ORDER_NUMBER', label: '📋 Order Numbers' },
//   { id: 'RECEIPT_NUMBER', label: '🧾 Receipt Numbers' },
//   { id: 'TRANSACTION_ID', label: '🔄 Transaction IDs' },
//   { id: 'CONTRACT_NUMBER', label: '📝 Contract Numbers' },
//   { id: 'REFERENCE_NUMBER', label: '📋 Reference Numbers' },
//   { id: 'EMPLOYEE_ID', label: '👔 Employee IDs' },
//   { id: 'CUSTOMER_ID', label: '👥 Customer IDs' },
//   { id: 'VENDOR_ID', label: '🏪 Vendor IDs' },
// ];

// const LOCATION_ENTITIES = [
//   { id: 'GPE', label: '📍 Geopolitical Entities' },
//   { id: 'LOC', label: '📍 Locations' },
//   { id: 'LOCATION', label: '📍 Location Names' },
//   { id: 'PINCODE', label: '📮 PIN Codes' },
//   { id: 'ZIPCODE', label: '📮 ZIP Codes' },
//   { id: 'POSTAL_CODE', label: '📮 Postal Codes' },
//   { id: 'STATE_CODE', label: '🗺️ State Codes' },
//   { id: 'COUNTRY_CODE', label: '🌍 Country Codes' },
// ];

// const DATETIME_ENTITIES = [
//   { id: 'DATE', label: '📅 Dates' },
//   { id: 'DATE_PERIOD', label: '📅 Date Periods' },
//   { id: 'TIME', label: '⏰ Time' },
//   { id: 'DATETIME', label: '📅 Date & Time' },
//   { id: 'DATE_TIME', label: '📅 Date Time' },
// ];

// const FINANCIAL_VALUES_ENTITIES = [
//   { id: 'MONEY', label: '💰 Money Amounts' },
//   { id: 'CURRENCY', label: '💰 Currency Values' },
//   { id: 'AMOUNT', label: '💰 Financial Amounts' },
//   { id: 'PERCENT', label: '📊 Percentages' },
//   { id: 'NUMBER', label: '🔢 Generic Numbers' },
// ];

// const TECHNICAL_ENTITIES = [
//   { id: 'URL', label: '🌐 URLs' },
//   { id: 'WEBSITE', label: '🌐 Websites' },
//   { id: 'DOMAIN_NAME', label: '🌐 Domain Names' },
//   { id: 'IP_ADDRESS', label: '🌐 IP Addresses' },
//   { id: 'CRYPTO', label: '₿ Cryptocurrency Addresses' },
//   { id: 'CARDINAL', label: '🔢 Cardinal Numbers' },
//   { id: 'QUANTITY', label: '📏 Quantities' },
//   { id: 'ORDINAL', label: '🔢 Ordinal Numbers' },
//   { id: 'MEASUREMENT', label: '📏 Measurements' },
// ];

// // All entities combined for "All Entities" option
// const ALL_ENTITIES = [
//   ...PERSONAL_ENTITIES,
//   ...BANKING_ENTITIES,
//   ...GOVERNMENT_ENTITIES,
//   ...BUSINESS_ENTITIES,
//   ...LOCATION_ENTITIES,
//   ...DATETIME_ENTITIES,
//   ...FINANCIAL_VALUES_ENTITIES,
//   ...TECHNICAL_ENTITIES,
// ];

// // Category mapping - All Entities first as default, Custom Selection for advanced users
// const ENTITY_CATEGORIES = [
//   'All Entities',
//   'Custom Selection',
//   'Personal Information',
//   'Banking & Finance',
//   'Government & Legal IDs',
//   'Business & Corporate',
//   'Location & Address',
//   'Date & Time',
//   'Financial Values',
//   'Technical & Digital'
// ];

// const ENTITIES_MAP = {
//   'All Entities': [{ id: 'default', label: '🔍 Generic Masking (All Common PII Types)' }],
//   'Custom Selection': [
//     // Personal Information
//     ...PERSONAL_ENTITIES,
//     // Banking & Finance
//     ...BANKING_ENTITIES,
//     // Government & Legal IDs
//     ...GOVERNMENT_ENTITIES,
//     // Business & Corporate
//     ...BUSINESS_ENTITIES,
//     // Location & Address
//     ...LOCATION_ENTITIES,
//     // Date & Time
//     ...DATETIME_ENTITIES,
//     // Financial Values
//     ...FINANCIAL_VALUES_ENTITIES,
//     // Technical & Digital
//     ...TECHNICAL_ENTITIES
//   ],
//   'Personal Information': PERSONAL_ENTITIES,
//   'Banking & Finance': BANKING_ENTITIES,
//   'Government & Legal IDs': GOVERNMENT_ENTITIES,
//   'Business & Corporate': BUSINESS_ENTITIES,
//   'Location & Address': LOCATION_ENTITIES,
//   'Date & Time': DATETIME_ENTITIES,
//   'Financial Values': FINANCIAL_VALUES_ENTITIES,
//   'Technical & Digital': TECHNICAL_ENTITIES
// };

// // Define the masking models available - only two modes as requested
// const MASKING_MODELS = [
//   'regex+presidio+spacy',
//   'gemini-2.0-flash'
// ];

// const MASKING_MODEL_DISPLAY_NAMES = {
//   'regex+presidio+spacy': '🔒 Secured Masking (Local)',
//   'gemini-2.0-flash': '🤖 AI Masking (Gemini 2.0 Flash)'
// };

// // Utility function to ensure valid model
// const getValidMaskingModel = (model) => {
//   if (MASKING_MODELS.includes(model)) {
//     return model;
//   }
//   return 'regex+presidio+spacy'; // Default fallback
// };

// const MaskingScreen = () => {
//   // State variables for managing UI and data
//   const [tab, setTab] = useState('file'); // 'file' or 'text'
//   const [selectedModel, setSelectedModel] = useState(getValidMaskingModel(MASKING_MODELS[0])); // Currently selected masking model
//   const [selectedCategory, setSelectedCategory] = useState(ENTITY_CATEGORIES[0]); // Currently selected entity category
//   const [selectedEntities, setSelectedEntities] = useState([]); // Entities selected for masking
//   const [availableEntities, setAvailableEntities] = useState(ENTITIES_MAP[ENTITY_CATEGORIES[0]]); // Entities available based on selected category
//   const [selectedFile, setSelectedFile] = useState(null); // Selected file for upload
//   const [manualText, setManualText] = useState(''); // Manually pasted text
//   const [maskedText, setMaskedText] = useState(''); // Resulting masked text
//   const [loading, setLoading] = useState(false); // Loading indicator state
//   const [error, setError] = useState(''); // Error message state
//   const [downloadLoading, setDownloadLoading] = useState(false); // Download loading state

//   // Effect hook to update available entities when the selected category changes
//   useEffect(() => {
//     setAvailableEntities(ENTITIES_MAP[selectedCategory]);
//     setSelectedEntities([]); // Clear selected entities when category changes
//     setError(''); // Clear any previous errors
//   }, [selectedCategory]);

//   // Handler for picking a document from the device
//   const handleFilePick = async () => {
//     try {
//       const result = await DocumentPicker.getDocumentAsync({
//         type: '*/*', // Allows all file types
//         copyToCacheDirectory: true,
//       });

//       if (!result.canceled && result.assets?.length > 0) {
//         setSelectedFile(result.assets[0]);
//         setManualText(''); // Clear manual text if a file is selected
//         setError(''); // Clear any previous errors
//       } else {
//         setSelectedFile(null);
//       }
//     } catch (err) {
//       console.error('File picker error:', err);
//       setError('Failed to pick file: ' + err.message);
//     }
//   };

//   // Handler for initiating the masking process
//   const handleMask = async () => {
//     // Validate input based on the active tab
//     const inputValid = (tab === 'file' && selectedFile) || (tab === 'text' && manualText.trim());

//     if (!inputValid) {
//       setError('Please select a file or paste text to mask.');
//       return;
//     }

//     // No validation for entities - if none selected, apply generic masking
//     setLoading(true); // Set loading state to true
//     setMaskedText(''); // Clear previous masked text
//     setError(''); // Clear previous errors

//     try {
//       // Handle entity selection: null for generic masking, specific entities otherwise
//       let entityTypes = null;
//       if (selectedEntities.length > 0) {
//         // If "default" is selected (All Entities), use null for generic masking
//         if (selectedEntities.some(entity => entity.id === 'default')) {
//           entityTypes = null;
//         } else {
//           entityTypes = selectedEntities.map(entity => entity.id);
//         }
//       }

//       const response = await ApiService.maskPII(
//         tab === 'file' ? selectedFile : null,
//         tab === 'text' ? manualText : null,
//         'replace', // Default mask method
//         entityTypes,
//         getValidMaskingModel(selectedModel) // Ensure valid model
//       );

//       if (response.success) {
//         setMaskedText(response.masked_text || 'No masked text returned');
//       } else {
//         throw new Error(response.error);
//       }
      
//     } catch (err) {
//       console.error('Masking error:', err);
//       setError('Failed to mask content: ' + err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Download masked text as PDF
//   const handleDownloadPDF = async () => {
//     if (!maskedText || maskedText.trim() === '') {
//       Alert.alert('No Content', 'Please mask some content first before downloading.');
//       return;
//     }

//     setDownloadLoading(true);
//     try {
//       const metadata = {
//         model: selectedModel,
//         entitiesSelected: selectedEntities.length,
//         category: selectedCategory,
//         originalLength: (selectedFile?.name || manualText || '').length,
//         outputLength: maskedText.length
//       };

//       const result = await PDFGenerator.generateAndSharePDF(
//         maskedText,
//         'PII Masked Document',
//         'masking',
//         metadata
//       );

//       if (result.success) {
//         Alert.alert('Success', 'Masked document PDF generated and ready to share!');
//       } else {
//         throw new Error(result.error);
//       }
//     } catch (error) {
//       console.error('Download error:', error);
//       Alert.alert('Download Error', error.message || 'Failed to generate PDF');
//     } finally {
//       setDownloadLoading(false);
//     }
//   };

//   // Render function for the main content
//   const renderContent = () => (
//     <View style={styles.contentContainer}>
//       <Text style={styles.label}>Select Model:</Text>
//       <View style={styles.pickerWrapper}>
//         <Picker
//           selectedValue={selectedModel}
//           onValueChange={(value) => setSelectedModel(getValidMaskingModel(value))}
//           style={styles.picker}
//         >
//           {MASKING_MODELS.map((model) => (
//             <Picker.Item key={model} label={MASKING_MODEL_DISPLAY_NAMES[model] || model} value={model} />
//           ))}
//         </Picker>
//       </View>

//       <Text style={styles.label}>Entity Category:</Text>
//       <View style={styles.pickerWrapper}>
//         <Picker
//           selectedValue={selectedCategory}
//           onValueChange={(value) => setSelectedCategory(value)}
//           style={styles.picker}
//         >
//           {ENTITY_CATEGORIES.map((category) => (
//             <Picker.Item key={category} label={category} value={category} />
//           ))}
//         </Picker>
//       </View>

//       <Text style={styles.label}>Entities to Mask ({selectedEntities.length} selected):</Text>
//       <View style={styles.multiSelectContainer}>
//         <MultiSelect
//           items={availableEntities}
//           uniqueKey="id"
//           onSelectedItemsChange={setSelectedEntities}
//           selectedItems={selectedEntities}
//           selectText="-- Select entities --"
//           searchInputPlaceholderText="Search..."
//           tagRemoveIconColor="#000"
//           tagBorderColor="#000"
//           tagTextColor="#000"
//           selectedItemTextColor="#000"
//           selectedItemIconColor="#000"
//           itemTextColor="#000"
//           displayKey="label"
//           submitButtonColor="#000"
//           submitButtonText="Done"
//           styleInputGroup={{ paddingHorizontal: 0, marginHorizontal: 0 }}
//           styleDropdownMenuSubsection={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, backgroundColor: '#fafafa', paddingRight: 10 }}
//           styleTextDropdown={{ paddingLeft: 10 }}
//           styleTextDropdownSelected={{ paddingLeft: 10 }}
//           styleMainWrapper={{ marginBottom: 10 }}
//           styleRowList={{ paddingVertical: 8 }}
//           fixedHeight={false}
//           single={false}
//           canAddItems={false}
//           hideTags={true}
//           hideSubmitButton={false}
//         />
//       </View>

//       {/* Display selected entities */}
//       {selectedEntities.length > 0 && (
//         <View style={styles.selectedEntitiesContainer}>
//           <Text style={styles.selectedEntitiesTitle}>Selected Entities:</Text>
//           <View style={styles.selectedEntitiesGrid}>
//             {selectedEntities.map((entityId) => {
//               const entity = availableEntities.find(e => e.id === entityId);
//               return entity ? (
//                 <View key={entityId} style={styles.selectedEntityChip}>
//                   <Text style={styles.selectedEntityText}>{entity.label}</Text>
//                 </View>
//               ) : null;
//             })}
//           </View>
//         </View>
//       )}

//       {tab === 'file' ? (
//         <>
//           <TouchableOpacity style={styles.button} onPress={handleFilePick}>
//             <Text style={styles.buttonText}>Select File</Text>
//           </TouchableOpacity>
//           {selectedFile && (
//             <View style={styles.fileInfo}>
//               <Text style={styles.fileName}>{selectedFile.name}</Text>
//               <Text style={styles.fileSize}>
//                 Size: {(selectedFile.size / 1024).toFixed(1)} KB
//               </Text>
//             </View>
//           )}
//         </>
//       ) : (
//         <TextInput
//           style={styles.textInput}
//           placeholder="Paste your text here..."
//           multiline
//           value={manualText}
//           onChangeText={(text) => setManualText(text)}
//         />
//       )}

//       <TouchableOpacity
//         style={[styles.button, styles.maskButton, loading && { opacity: 0.6 }]}
//         onPress={handleMask}
//         disabled={loading}
//       >
//         {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Mask</Text>}
//       </TouchableOpacity>

//       {error !== '' && <Text style={styles.error}>{error}</Text>}

//       {maskedText !== '' ? (
//         <View>
//           <View style={styles.resultBox}>
//             <Text style={styles.resultTitle}>Masked Output:</Text>
//             <Text style={styles.resultText}>{maskedText}</Text>
//           </View>
          
//           <TouchableOpacity
//             style={[styles.button, styles.downloadButton, downloadLoading && { opacity: 0.6 }]}
//             onPress={handleDownloadPDF}
//             disabled={downloadLoading}
//           >
//             {downloadLoading ? (
//               <ActivityIndicator color="#fff" />
//             ) : (
//               <Text style={styles.buttonText}>📄 Download as PDF</Text>
//             )}
//           </TouchableOpacity>
//         </View>
//       ) : (
//         <Text style={styles.placeholder}>Upload or paste content, then mask it here.</Text>
//       )}
//     </View>
//   );

//   return (
//     <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
//       <KeyboardAvoidingView 
//         style={{ flex: 1 }} 
//         behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//       >
//         <View style={styles.container}>
//           <Text style={styles.title}>Masking Assistant</Text>

//           <View style={styles.tabs}>
//             <TouchableOpacity
//               style={[styles.tab, tab === 'file' && styles.activeTab]}
//               onPress={() => setTab('file')}
//             >
//               <Text style={[styles.tabText, tab === 'file' && styles.activeTabText]}>Upload File</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={[styles.tab, tab === 'text' && styles.activeTab]}
//               onPress={() => setTab('text')}
//             >
//               <Text style={[styles.tabText, tab === 'text' && styles.activeTabText]}>Paste Text</Text>
//             </TouchableOpacity>
//           </View>

//           <FlatList
//             data={[{ key: 'content' }]}
//             renderItem={renderContent}
//             keyExtractor={(item) => item.key}
//             contentContainerStyle={styles.scrollContent}
//             keyboardShouldPersistTaps="handled"
//             showsVerticalScrollIndicator={false}
//           />
//         </View>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     padding: 16,
//     backgroundColor: '#fff',
//   },
//   contentContainer: {
//     flex: 1,
//   },
//   scrollContent: {
//     flexGrow: 1,
//     paddingBottom: 20,
//   },
//   title: {
//     fontSize: 20,
//     fontWeight: '600',
//     textAlign: 'center',
//     marginBottom: 16,
//     color: '#111',
//   },
//   tabs: {
//     flexDirection: 'row',
//     justifyContent: 'space-around',
//     marginBottom: 16,
//     borderBottomWidth: 1,
//     borderColor: '#ddd',
//   },
//   tab: {
//     paddingVertical: 10,
//     flex: 1,
//     alignItems: 'center',
//   },
//   tabText: {
//     fontSize: 14,
//     color: '#666',
//   },
//   activeTab: {
//     borderBottomWidth: 2,
//     borderColor: '#000',
//   },
//   activeTabText: {
//     color: '#000',
//     fontWeight: '600',
//   },
//   label: {
//     fontSize: 14,
//     fontWeight: '500',
//     marginBottom: 6,
//     color: '#333',
//     marginTop: 8,
//   },
//   pickerWrapper: {
//     borderWidth: 1,
//     borderColor: '#ddd',
//     borderRadius: 6,
//     backgroundColor: '#fafafa',
//     marginBottom: 10,
//   },
//   picker: {
//     height: 48,
//     width: '100%',
//   },
//   multiSelectContainer: {
//     marginBottom: 10,
//   },
//   button: {
//     backgroundColor: '#1a1a1a',
//     paddingVertical: 12,
//     borderRadius: 8,
//     alignItems: 'center',
//     marginBottom: 12,
//   },
//   maskButton: {
//     backgroundColor: '#059669',
//     marginTop: 8,
//   },
//   downloadButton: {
//     backgroundColor: '#2563eb',
//     marginTop: 12,
//   },
//   buttonText: {
//     color: '#fff',
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   helpText: {
//     fontSize: 12,
//     color: '#666',
//     fontStyle: 'italic',
//     marginBottom: 8,
//     paddingHorizontal: 4,
//   },
//   fileInfo: {
//     backgroundColor: '#f8f9fa',
//     padding: 12,
//     borderRadius: 8,
//     marginBottom: 12,
//     borderWidth: 1,
//     borderColor: '#e9ecef',
//   },
//   fileName: {
//     fontSize: 14,
//     fontWeight: '500',
//     color: '#333',
//     marginBottom: 4,
//   },
//   fileSize: {
//     fontSize: 12,
//     color: '#666',
//   },
//   textInput: {
//     borderColor: '#ccc',
//     borderWidth: 1,
//     borderRadius: 6,
//     padding: 10,
//     minHeight: 100,
//     textAlignVertical: 'top',
//     fontSize: 14,
//     backgroundColor: '#fdfdfd',
//     marginBottom: 12,
//   },
//   error: {
//     color: '#e74c3c',
//     textAlign: 'center',
//     fontSize: 13,
//     marginBottom: 8,
//   },
//   resultBox: {
//     borderWidth: 1,
//     borderColor: '#e1e1e1',
//     borderRadius: 8,
//     padding: 12,
//     backgroundColor: '#fafafa',
//     marginTop: 12,
//   },
//   resultTitle: {
//     fontWeight: '600',
//     marginBottom: 6,
//     fontSize: 14,
//     color: '#000',
//   },
//   resultText: {
//     fontSize: 14,
//     color: '#222',
//     lineHeight: 20,
//   },
//   placeholder: {
//     color: '#999',
//     fontSize: 13,
//     textAlign: 'center',
//     marginTop: 20,
//   },
//   selectedEntitiesContainer: {
//     backgroundColor: '#f8f9fa',
//     padding: 12,
//     borderRadius: 8,
//     marginBottom: 12,
//     borderWidth: 1,
//     borderColor: '#e9ecef',
//   },
//   selectedEntitiesTitle: {
//     fontSize: 14,
//     fontWeight: '600',
//     marginBottom: 8,
//     color: '#333',
//   },
//   selectedEntitiesGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 6,
//   },
//   selectedEntityChip: {
//     backgroundColor: '#e3f2fd',
//     borderRadius: 16,
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     marginRight: 6,
//     marginBottom: 6,
//     borderWidth: 1,
//     borderColor: '#bbdefb',
//   },
//   selectedEntityText: {
//     fontSize: 12,
//     color: '#1976d2',
//     fontWeight: '500',
//   },
// });

// export default MaskingScreen;

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Picker } from '@react-native-picker/picker';
import MultiSelect from 'react-native-multiple-select';
import ApiService from '../services/api';
import PDFGenerator from '../utils/pdfGenerator';

// Entity categories based on mask.py file structure
const PERSONAL_ENTITIES = [
  { id: 'PERSON', label: '👤 Person Names' },
  { id: 'EMAIL_ADDRESS', label: '📧 Email Addresses' },
  { id: 'EMAIL', label: '📧 Email (Regex)' },
  { id: 'PHONE_NUMBER', label: '📞 Phone Numbers' },
  { id: 'PHONE', label: '📞 Phone (Regex)' },
  { id: 'MOBILE', label: '📱 Mobile Numbers' },
  { id: 'FAX', label: '📠 Fax Numbers' },
];

const BANKING_ENTITIES = [
  { id: 'CREDIT_CARD', label: '💳 Credit Cards' },
  { id: 'CREDIT_CARD_NUMBER', label: '💳 Credit Card Numbers' },
  { id: 'DEBIT_CARD', label: '💳 Debit Cards' },
  { id: 'US_BANK_NUMBER', label: '🏦 US Bank Numbers' },
  { id: 'ACCOUNT_NUMBER', label: '🏦 Account Numbers' },
  { id: 'PAN', label: '🆔 PAN Numbers' },
  { id: 'AADHAAR', label: '🆔 Aadhaar Numbers' },
  { id: 'IFSC', label: '🏦 IFSC Codes' },
  { id: 'MICR', label: '🏦 MICR Codes' },
  { id: 'UPI_ID', label: '💸 UPI IDs' },
  { id: 'IBAN', label: '🏦 IBAN Numbers' },
  { id: 'SWIFT_CODE', label: '🏦 SWIFT Codes' },
  { id: 'BIC', label: '🏦 BIC Codes' },
  { id: 'ROUTING_NUMBER', label: '🏦 Routing Numbers' },
  { id: 'SORT_CODE', label: '🏦 Sort Codes' },
  { id: 'LOAN_NUMBER', label: '💰 Loan Numbers' },
  { id: 'POLICY_NUMBER', label: '📋 Policy Numbers' },
];

const GOVERNMENT_ENTITIES = [
  { id: 'US_SSN', label: '🆔 US Social Security Numbers' },
  { id: 'US_PASSPORT', label: '🛂 US Passports' },
  { id: 'US_DRIVER_LICENSE', label: '🚗 US Driver Licenses' },
  { id: 'IN_PAN', label: '🆔 Indian PAN Cards' },
  { id: 'IN_AADHAAR', label: '🆔 Indian Aadhaar' },
  { id: 'IN_VOTER', label: '🗳️ Indian Voter IDs' },
  { id: 'IN_PASSPORT', label: '🛂 Indian Passports' },
  { id: 'UK_NHS', label: '🏥 UK NHS Numbers' },
  { id: 'AU_TFN', label: '🆔 Australian Tax File Numbers' },
  { id: 'PASSPORT', label: '🛂 Passport Numbers' },
  { id: 'NATIONAL_ID', label: '🆔 National ID Numbers' },
  { id: 'VOTER_ID', label: '🗳️ Voter ID Numbers' },
  { id: 'DRIVING_LICENSE', label: '🚗 Driving License Numbers' },
  { id: 'GSTIN', label: '🏢 GSTIN Numbers' },
  { id: 'CIN', label: '🏢 Corporate ID Numbers' },
];

const BUSINESS_ENTITIES = [
  { id: 'ORG', label: '🏢 Organizations' },
  { id: 'ORGANIZATION', label: '🏢 Organization Names' },
  { id: 'INVOICE_NUMBER', label: '📄 Invoice Numbers' },
  { id: 'ORDER_NUMBER', label: '📋 Order Numbers' },
  { id: 'RECEIPT_NUMBER', label: '🧾 Receipt Numbers' },
  { id: 'TRANSACTION_ID', label: '🔄 Transaction IDs' },
  { id: 'CONTRACT_NUMBER', label: '📝 Contract Numbers' },
  { id: 'REFERENCE_NUMBER', label: '📋 Reference Numbers' },
  { id: 'EMPLOYEE_ID', label: '👔 Employee IDs' },
  { id: 'CUSTOMER_ID', label: '👥 Customer IDs' },
  { id: 'VENDOR_ID', label: '🏪 Vendor IDs' },
];

const LOCATION_ENTITIES = [
  { id: 'GPE', label: '📍 Geopolitical Entities' },
  { id: 'LOC', label: '📍 Locations' },
  { id: 'LOCATION', label: '📍 Location Names' },
  { id: 'PINCODE', label: '📮 PIN Codes' },
  { id: 'ZIPCODE', label: '📮 ZIP Codes' },
  { id: 'POSTAL_CODE', label: '📮 Postal Codes' },
  { id: 'STATE_CODE', label: '🗺️ State Codes' },
  { id: 'COUNTRY_CODE', label: '🌍 Country Codes' },
];

const DATETIME_ENTITIES = [
  { id: 'DATE', label: '📅 Dates' },
  { id: 'DATE_PERIOD', label: '📅 Date Periods' },
  { id: 'TIME', label: '⏰ Time' },
  { id: 'DATETIME', label: '📅 Date & Time' },
  { id: 'DATE_TIME', label: '📅 Date Time' },
];

const FINANCIAL_VALUES_ENTITIES = [
  { id: 'MONEY', label: '💰 Money Amounts' },
  { id: 'CURRENCY', label: '💰 Currency Values' },
  { id: 'AMOUNT', label: '💰 Financial Amounts' },
  { id: 'PERCENT', label: '📊 Percentages' },
  { id: 'NUMBER', label: '🔢 Generic Numbers' },
];

const TECHNICAL_ENTITIES = [
  { id: 'URL', label: '🌐 URLs' },
  { id: 'WEBSITE', label: '🌐 Websites' },
  { id: 'DOMAIN_NAME', label: '🌐 Domain Names' },
  { id: 'IP_ADDRESS', label: '🌐 IP Addresses' },
  { id: 'CRYPTO', label: '₿ Cryptocurrency Addresses' },
  { id: 'CARDINAL', label: '🔢 Cardinal Numbers' },
  { id: 'QUANTITY', label: '📏 Quantities' },
  { id: 'ORDINAL', label: '🔢 Ordinal Numbers' },
  { id: 'MEASUREMENT', label: '📏 Measurements' },
];
// All entities combined for "All Entities" option
const ALL_ENTITIES = [
  ...PERSONAL_ENTITIES,
  ...BANKING_ENTITIES,
  ...GOVERNMENT_ENTITIES,
  ...BUSINESS_ENTITIES,
  ...LOCATION_ENTITIES,
  ...DATETIME_ENTITIES,
  ...FINANCIAL_VALUES_ENTITIES,
  ...TECHNICAL_ENTITIES,
];

// Categories and mapping
const ENTITY_CATEGORIES = [
  'All Entities',
  'Custom Selection',
  'Personal Information',
  'Banking & Finance',
  'Government & Legal IDs',
  'Business & Corporate',
  'Location & Address',
  'Date & Time',
  'Financial Values',
  'Technical & Digital',
];

const ENTITIES_MAP = {
  'All Entities': [{ id: 'default', label: '🔍 Generic Masking (All Common PII Types)' }],
  'Custom Selection': ALL_ENTITIES,
  'Personal Information': PERSONAL_ENTITIES,
  'Banking & Finance': BANKING_ENTITIES,
  'Government & Legal IDs': GOVERNMENT_ENTITIES,
  'Business & Corporate': BUSINESS_ENTITIES,
  'Location & Address': LOCATION_ENTITIES,
  'Date & Time': DATETIME_ENTITIES,
  'Financial Values': FINANCIAL_VALUES_ENTITIES,
  'Technical & Digital': TECHNICAL_ENTITIES,
};

// Allowed models for masking — ONLY THESE TWO
const MASKING_MODELS = [
  'regex+presidio+spacy',
  'gemini-2.0-flash',
];

const MASKING_MODEL_DISPLAY_NAMES = {
  'regex+presidio+spacy': '🔒 Secured Masking (Local)',
  'gemini-2.0-flash': '🤖 AI Masking (Gemini 2.0 Flash)',
};

// Validation to fallback to default model
const getValidMaskingModel = (model) => {
  if (MASKING_MODELS.includes(model)) return model;
  return 'regex+presidio+spacy';
};

const MaskingScreen = () => {
  const [tab, setTab] = useState('file');
  const [selectedModel, setSelectedModel] = useState(getValidMaskingModel(MASKING_MODELS[0]));
  const [selectedCategory, setSelectedCategory] = useState(ENTITY_CATEGORIES[0]);
  const [selectedEntities, setSelectedEntities] = useState([]);
  const [availableEntities, setAvailableEntities] = useState(ENTITIES_MAP[ENTITY_CATEGORIES[0]]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [manualText, setManualText] = useState('');
  const [maskedText, setMaskedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloadLoading, setDownloadLoading] = useState(false);

  useEffect(() => {
    setAvailableEntities(ENTITIES_MAP[selectedCategory]);
    setSelectedEntities([]);
    setError('');
  }, [selectedCategory]);
  const handleFilePick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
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
      console.error('File picker error:', err);
      setError('Failed to pick file: ' + err.message);
    }
  };

  const handleMask = async () => {
    const inputValid = (tab === 'file' && selectedFile) || (tab === 'text' && manualText.trim());
    if (!inputValid) {
      setError('Please select a file or paste text to mask.');
      return;
    }

    setLoading(true);
    setMaskedText('');
    setError('');

    try {
      let entityTypes = null;
      if (selectedEntities.length > 0) {
        if (selectedEntities.includes('default')) {
          entityTypes = null;
        } else {
          entityTypes = selectedEntities;
        }
      }

      const response = await ApiService.maskPII(
        tab === 'file' ? selectedFile : null,
        tab === 'text' ? manualText : null,
        'replace',
        entityTypes,
        getValidMaskingModel(selectedModel)
      );

      if (response.success) {
        setMaskedText(response.masked_text || 'No masked text returned');
      } else {
        throw new Error(response.error);
      }
    } catch (err) {
      console.error('Masking error:', err);
      setError('Failed to mask content: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!maskedText || maskedText.trim() === '') {
      Alert.alert('No Content', 'Please mask some content first before downloading.');
      return;
    }

    setDownloadLoading(true);
    try {
      const metadata = {
        model: selectedModel,
        entitiesSelected: selectedEntities.length,
        category: selectedCategory,
        originalLength: (selectedFile?.name || manualText || '').length,
        outputLength: maskedText.length,
      };

      const result = await PDFGenerator.generateAndSharePDF(
        maskedText,
        'PII Masked Document',
        'masking',
        metadata
      );

      if (result.success) {
        Alert.alert('Success', 'Masked document PDF generated and ready to share!');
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

  const renderContent = () => (
    <View style={styles.contentContainer}>
      <Text style={styles.label}>Select Model:</Text>
      <View style={styles.pickerWrapper}>
        <Picker
          selectedValue={selectedModel}
          onValueChange={(value) => setSelectedModel(getValidMaskingModel(value))}
          style={styles.picker}
        >
          {MASKING_MODELS.map((model) => (
            <Picker.Item key={model} label={MASKING_MODEL_DISPLAY_NAMES[model] || model} value={model} />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Entity Category:</Text>
      <View style={styles.pickerWrapper}>
        <Picker
          selectedValue={selectedCategory}
          onValueChange={(value) => setSelectedCategory(value)}
          style={styles.picker}
        >
          {ENTITY_CATEGORIES.map((category) => (
            <Picker.Item key={category} label={category} value={category} />
          ))}
        </Picker>
      </View>
      <Text style={styles.label}>Entities to Mask ({selectedEntities.length} selected):</Text>
      <View style={styles.multiSelectContainer}>
        <MultiSelect
          items={availableEntities}
          uniqueKey="id"
          onSelectedItemsChange={setSelectedEntities}
          selectedItems={selectedEntities}
          selectText="-- Select entities --"
          searchInputPlaceholderText="Search..."
          tagRemoveIconColor="#000"
          tagBorderColor="#000"
          tagTextColor="#000"
          selectedItemTextColor="#000"
          selectedItemIconColor="#000"
          itemTextColor="#000"
          displayKey="label"
          submitButtonColor="#000"
          submitButtonText="Done"
          styleInputGroup={{ paddingHorizontal: 0, marginHorizontal: 0 }}
          styleDropdownMenuSubsection={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, backgroundColor: '#fafafa', paddingRight: 10 }}
          styleTextDropdown={{ paddingLeft: 10 }}
          styleTextDropdownSelected={{ paddingLeft: 10 }}
          styleMainWrapper={{ marginBottom: 10 }}
          styleRowList={{ paddingVertical: 8 }}
          fixedHeight={false}
          single={false}
          canAddItems={false}
          hideTags={true}
          hideSubmitButton={false}
        />
      </View>

      {selectedEntities.length > 0 && (
        <View style={styles.selectedEntitiesContainer}>
          <Text style={styles.selectedEntitiesTitle}>Selected Entities:</Text>
          <View style={styles.selectedEntitiesGrid}>
            {selectedEntities.map((entityId) => {
              const entity = availableEntities.find(e => e.id === entityId);
              return entity ? (
                <View key={entityId} style={styles.selectedEntityChip}>
                  <Text style={styles.selectedEntityText}>{entity.label}</Text>
                </View>
              ) : null;
            })}
          </View>
        </View>
      )}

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
        style={[styles.button, styles.maskButton, loading && { opacity: 0.6 }]}
        onPress={handleMask}
        disabled={loading}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Mask</Text>}
      </TouchableOpacity>

      {error !== '' && <Text style={styles.error}>{error}</Text>}

      {maskedText !== '' ? (
        <View>
          <View style={styles.resultBox}>
            <Text style={styles.resultTitle}>Masked Output:</Text>
            <Text style={styles.resultText}>{maskedText}</Text>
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
        <Text style={styles.placeholder}>Upload or paste content, then mask it here.</Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          <Text style={styles.title}>Masking Assistant</Text>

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

          <FlatList
            data={[{ key: 'content' }]}
            renderItem={renderContent}
            keyExtractor={(item) => item.key}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  contentContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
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
  multiSelectContainer: {
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  maskButton: {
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
  helpText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 8,
    paddingHorizontal: 4,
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
  selectedEntitiesContainer: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  selectedEntitiesTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  selectedEntitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectedEntityChip: {
    backgroundColor: '#e3f2fd',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#bbdefb',
  },
  selectedEntityText: {
    fontSize: 12,
    color: '#1976d2',
    fontWeight: '500',
  },
});

export default MaskingScreen;
