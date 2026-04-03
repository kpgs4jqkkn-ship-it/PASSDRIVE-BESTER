import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../lib/firebase';

type AchievementItem = {
  id: string;
  title: string;
  text: string;
  points: string;
  done: boolean;
};

export default function CAchievScreen() {
  const router = useRouter();
  const [achievements, setAchievements] = useState<AchievementItem[]>([
    {
      id: 'first_trip',
      title: 'Неопоздалкин',
      text: 'Не выйти за таймер "водитель ожидает вас" 20 раз.',
      points: '250 carcoin',
      done: false,
    },
    {
      id: 'safe_5',
      title: 'Аккуратный пассажир',
      text: 'Сыграть в SafeDrivee 5 раз во время поездок.',
      points: '250 carcoin',
      done: false,
    },
    {
      id: 'city_10',
      title: 'Ранняя пташка',
      text: 'Совершить 50 утренник поездок.',
      points: '250 carcoin',
      done: false,
    },
    {
      id: 'first_frame',
      title: 'Коллекционер наград',
      text: 'Купить первую рамку за carcoin в магазине.',
      points: '250 carcoin',
      done: false,
    },
    {
      id: 'week_15',
      title: 'Любитель маршрутов',
      text: 'Совершить 100 поездок по городу.',
      points: '250 carcoin',
      done: false,
    },
  ]);

  useEffect(() => {
    const loadAchievements = async () => {
      try {
        const uid = auth.currentUser?.uid;

        if (!uid) {
          console.log('Пользователь не авторизован');
          return;
        }

        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          await setDoc(
            userRef,
            {
              uid,
              carcoin: 0,
              gamesPlayed: 0,
              bestScore: 0,
              achievements: [],
            },
            { merge: true }
          );
          return;
        }

        const userData = userSnap.data();
        const userAchievements = Array.isArray(userData.achievements)
          ? userData.achievements
          : [];

        setAchievements((prev) =>
          prev.map((item) => ({
            ...item,
            done: userAchievements.includes(item.id),
          }))
        );
      } catch (error) {
        console.log('Ошибка загрузки достижений:', error);
      }
    };

    loadAchievements();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" translucent backgroundColor="transparent" />

      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </Pressable>

        <Text style={styles.headerTitle}>Достижения пассажира</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {achievements.map((item, index) => (
          <View
            key={item.id}
            style={[
              styles.card,
              item.done ? styles.cardDone : styles.cardLocked,
            ]}
          >
            <Text style={styles.cardTop}>
              ACHIEVEMENT № {String(index + 1).padStart(2, '0')}
            </Text>

            <Text style={styles.cardTitle}>{item.title}</Text>

            <Text style={styles.cardText}>{item.text}</Text>

            <Text style={styles.cardPoints}>{item.points}</Text>

            {item.done && <Text style={styles.doneText}>Собрано</Text>}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#424758',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#58627a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  backText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    flexShrink: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  card: {
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 18,
    marginBottom: 16,
    borderWidth: 2,
  },
  cardDone: {
    backgroundColor: '#213b69',
    borderColor: '#27d7ff',
  },
  cardLocked: {
    backgroundColor: '#2b3650',
    borderColor: '#0e90b3',
    opacity: 0.88,
  },
  cardTop: {
    color: '#b8ef52',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  cardText: {
    color: '#d7e7f5',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
  },
  cardPoints: {
    color: '#ff5e6c',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  doneText: {
    color: '#96eb1d',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 10,
  },
});