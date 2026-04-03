import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { auth, db } from '../lib/firebase';

export default function ResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const savedRef = useRef(false);

  const score = Number(params.score ?? 0);
  const timeInZone = Number(params.timeInZone ?? 0);
  const combo = Number(params.combo ?? 0);
  const sessionId = String(params.sessionId ?? '');

  const getRank = () => {
    if (score >= 120) return 'Легенда дороги';
    if (score >= 80) return 'Профи';
    if (score >= 40) return 'Аккуратный пассажир';
    return 'Новичок';
  };

  const earnedCarcoin =
    Math.max(0, Math.floor(score / 10)) +
    Math.max(0, Math.floor(timeInZone / 2)) +
    Math.max(0, combo);

  useEffect(() => {
    const saveResult = async () => {
      if (savedRef.current) return;
      savedRef.current = true;

      try {
        const uid = auth.currentUser?.uid;

        if (!uid) {
          console.log('Пользователь не авторизован, результат не сохранен');
          return;
        }

        await addDoc(collection(db, 'gameResults'), {
          uid,
          sessionId,
          score,
          timeInZone,
          combo,
          rank: getRank(),
          earnedCarcoin,
          createdAt: serverTimestamp(),
        });

        const userRef = doc(db, 'users', uid);

        await runTransaction(db, async (transaction) => {
          const userSnap = await transaction.get(userRef);

          if (!userSnap.exists()) {
            transaction.set(userRef, {
              uid,
              carcoin: earnedCarcoin,
              gamesPlayed: 1,
              bestScore: score,
              achievements: ['first_trip'],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          const userData = userSnap.data();

          const previousCarcoin = Number(userData.carcoin ?? 0);
          const previousGamesPlayed = Number(userData.gamesPlayed ?? 0);
          const previousBest = Number(userData.bestScore ?? 0);
          const currentAchievements = Array.isArray(userData.achievements)
            ? userData.achievements
            : [];

          const newCarcoin = previousCarcoin + earnedCarcoin;
          const newGamesPlayed = previousGamesPlayed + 1;
          const newBestScore = Math.max(previousBest, score);
          const newAchievements = [...currentAchievements];

          if (newGamesPlayed >= 1 && !newAchievements.includes('first_trip')) {
            newAchievements.push('first_trip');
          }

          if (newGamesPlayed >= 5 && !newAchievements.includes('safe_5')) {
            newAchievements.push('safe_5');
          }

          if (newGamesPlayed >= 10 && !newAchievements.includes('city_10')) {
            newAchievements.push('city_10');
          }

          transaction.update(userRef, {
            carcoin: newCarcoin,
            gamesPlayed: newGamesPlayed,
            bestScore: newBestScore,
            achievements: newAchievements,
            updatedAt: serverTimestamp(),
          });
        });

        if (sessionId) {
          const sessionRef = doc(db, 'gameSessions', sessionId);
          await updateDoc(sessionRef, {
            status: 'finished',
            finishedAt: serverTimestamp(),
            score,
            timeInZone,
            combo,
            rank: getRank(),
            earnedCarcoin,
          });
        }

        console.log('Результат сохранен в Firebase');
      } catch (error) {
        console.log('Ошибка сохранения результата:', error);
      }
    };

    saveResult();
  }, [score, timeInZone, combo, sessionId, earnedCarcoin]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Результат поездки</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Очки</Text>
        <Text style={styles.value}>{score}</Text>

        <Text style={styles.label}>Время в зелёной зоне</Text>
        <Text style={styles.value}>{timeInZone} сек</Text>

        <Text style={styles.label}>Макс. комбо</Text>
        <Text style={styles.value}>{combo}</Text>

        <Text style={styles.label}>Статус</Text>
        <Text style={styles.rank}>{getRank()}</Text>
      </View>

      <Pressable style={styles.primaryButton} onPress={() => router.replace('/')}>
        <Text style={styles.primaryButtonText}>На главный экран</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 24,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#1f2937',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    color: '#94a3b8',
    marginTop: 10,
  },
  value: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 4,
  },
  rank: {
    fontSize: 24,
    fontWeight: '800',
    color: '#84cc16',
    marginTop: 6,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: '#84cc16',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
});