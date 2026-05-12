
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const HomeScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to Finance GPT 💰</Text>
      <Text style={styles.subtitle}>Choose an action below:</Text>

      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Summarization')}>
        <Text style={styles.buttonText}>Summarization</Text>
        <Text style={styles.desc}>Shortens lengthy documents into key points.</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Classification')}>
        <Text style={styles.buttonText}>Classification</Text>
        <Text style={styles.desc}>Detects document type (e.g., invoice, bill, receipt).</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Masking')}>
        <Text style={styles.buttonText}>Masking</Text>
        <Text style={styles.desc}>Hides private details like account numbers or names.</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('QnA')}>
        <Text style={styles.buttonText}>Q&A</Text>
        <Text style={styles.desc}>Ask questions and get answers from your document.</Text>
      </TouchableOpacity>
    </View>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor:'white',
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#123524',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: 'black',
    textAlign: 'center',
    marginBottom: 30,
  },
  button: {
    backgroundColor:'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: 'blue',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#B03052',
    marginBottom: 5,
  },
  desc: {
    fontSize: 14,
    color: '#3D0301',
  },
});

export default HomeScreen;
import ApiService from '../services/api';

// Test function - add this to any screen temporarily
const testConnection = async () => {
  const result = await ApiService.testConnection();
  if (result.success) {
    Alert.alert('Success', 'Connected to backend successfully!');
  } else {
    Alert.alert('Error', `Cannot connect to backend: ${result.error}`);
  }
};