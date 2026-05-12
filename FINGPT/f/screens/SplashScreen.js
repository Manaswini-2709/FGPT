import React, { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import * as Animatable from 'react-native-animatable';

const SplashScreen = ({ navigation }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Home');
    }, 2500); // Navigate after 2.5s
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#0F0F0F" barStyle="light-content" />

      <Animatable.Text
        animation="fadeInDown"
        easing="ease-out"
        duration={1200}
        style={styles.title}
      >
        HELLO THERE !!
      </Animatable.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 30,
    fontWeight: '600',
    color: '#EAEAEA',
    letterSpacing: 1,
  },
});

export default SplashScreen;

