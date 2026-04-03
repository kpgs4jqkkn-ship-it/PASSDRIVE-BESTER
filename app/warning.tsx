import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function WarningScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();

  const handleStart = () => {
    router.replace({
      pathname: '/game',
      params: {
        sessionId: String(sessionId ?? ''),
      },
    });
  };

  return (
    <View style={styles.container}>
      {/* Заголовок */}
      <Text style={styles.title}>
        ПРИСТЕГНИТЕ{"\n"}РЕМЕНЬ
      </Text>

      {/* Картинка */}
      <Image
        source={require('../assets/images/seatbelt.png')}
        style={styles.image}
        resizeMode="contain"
      />

      {/* Кнопка */}
      <Pressable style={styles.button} onPress={handleStart}>
        <Text style={styles.buttonText}>хорошо</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#bcd3e0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 30,
    color: '#000',
  },

  image: {
    width: 180,
    height: 180,
    marginBottom: 40,
  },

  button: {
    backgroundColor: '#4ade80',
    paddingVertical: 14,
    paddingHorizontal: 50,
    borderRadius: 30,
  },

  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
});