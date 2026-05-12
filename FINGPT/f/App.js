import 'react-native-polyfill-globals/auto';
import React from 'react';
import 'react-native-get-random-values'; // THIS MUST BE THE VERY FIRST LINE
import 'react-native-polyfill-globals/auto'; // FormData polyfill
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './screens/HomeScreen';
import SummarizationScreen from './screens/SummarizationScreen';
import ClassificationScreen from './screens/ClassificationScreen';
import MaskingScreen from './screens/MaskingScreen';
import QnAScreen from './screens/QnAScreen';
import SplashScreen from './screens/SplashScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Splash">
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Summarization" component={SummarizationScreen} />
        <Stack.Screen name="Classification" component={ClassificationScreen} />
        <Stack.Screen name="Masking" component={MaskingScreen} />
        <Stack.Screen name="QnA" component={QnAScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}