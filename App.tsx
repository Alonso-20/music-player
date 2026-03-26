import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import LibraryScreen from './src/screens/LibraryScreen';
import PlayerScreen from './src/screens/PlayerScreen';
import MiniPlayer from './src/components/MiniPlayer';

const Stack = createNativeStackNavigator();

function LibraryWithMiniPlayer({ navigation }: any) {
  return (
    <View style={{ flex: 1 }}>
      <LibraryScreen navigation={navigation} />
      <MiniPlayer onPress={() => navigation.navigate('Player')} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#0D0D0D' },
            animation: 'slide_from_bottom',
          }}>
          <Stack.Screen name="Library" component={LibraryWithMiniPlayer} />
          <Stack.Screen name="Player" component={PlayerScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
