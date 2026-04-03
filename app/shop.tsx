import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../lib/firebase';

type ShopTab = 'frames' | 'merch';

type ShopItem = {
  id: number;
  title: string;
  image: any;
  price: number;
};

export default function ShopScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ShopTab>('frames');
  const [carcoinBalance, setCarcoinBalance] = useState(0);
  const [ownedItems, setOwnedItems] = useState<number[]>([]);
  const [equippedFrameId, setEquippedFrameId] = useState<number | null>(null);
  const [loadingItemId, setLoadingItemId] = useState<number | null>(null);

  const frameItems: ShopItem[] = [
    {
      id: 1,
      title: 'Рамка Neon',
      image: require('../assets/images/neon.png'),
      price: 1000,
    },
    {
      id: 2,
      title: 'Рамка Glitch',
      image: require('../assets/images/darkred.png'),
      price: 900,
    },
    {
      id: 3,
      title: 'Рамка King',
      image: require('../assets/images/picme.png'),
      price: 1500,
    },
  ];

  const merchItems: ShopItem[] = [
    {
      id: 4,
      title: 'Футболка Drivee',
      image: require('../assets/images/merch-1.png'),
      price: 10000,
    },
    {
      id: 5,
      title: 'Кружка Drivee',
      image: require('../assets/images/merch-2.png'),
      price: 3000,
    },
  ];

  const items = useMemo(
    () => (activeTab === 'frames' ? frameItems : merchItems),
    [activeTab]
  );

  useEffect(() => {
    const uid = auth.currentUser?.uid;

    if (!uid) {
      console.log('Пользователь не авторизован');
      return;
    }

    const userRef = doc(db, 'users', uid);

    const unsubscribe = onSnapshot(
      userRef,
      async (userSnap) => {
        if (userSnap.exists()) {
          const data = userSnap.data();
          setCarcoinBalance(Number(data.carcoin ?? 0));
          setOwnedItems(Array.isArray(data.ownedItems) ? data.ownedItems : []);
          setEquippedFrameId(
            typeof data.equippedFrameId === 'number' ? data.equippedFrameId : null
          );
        } else {
          await setDoc(userRef, {
            uid,
            carcoin: 0,
            gamesPlayed: 0,
            bestScore: 0,
            achievements: [],
            ownedItems: [],
            equippedFrameId: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      },
      (error) => {
        console.log('Ошибка загрузки магазина:', error);
      }
    );

    return () => unsubscribe();
  }, []);

  const formatPrice = (value: number) => value.toLocaleString('ru-RU');

  const handleBuy = async (item: ShopItem) => {
    if (loadingItemId !== null) return;

    try {
      setLoadingItemId(item.id);

      const uid = auth.currentUser?.uid;

      if (!uid) {
        Alert.alert('Ошибка', 'Пользователь не авторизован');
        return;
      }

      const userRef = doc(db, 'users', uid);

      await runTransaction(db, async (transaction) => {
        const userSnap = await transaction.get(userRef);

        if (!userSnap.exists()) {
          throw new Error('PROFILE_NOT_FOUND');
        }

        const userData = userSnap.data();
        const currentCarcoin = Number(userData.carcoin ?? 0);
        const currentOwnedItems = Array.isArray(userData.ownedItems)
          ? userData.ownedItems
          : [];

        if (currentOwnedItems.includes(item.id)) {
          throw new Error('ITEM_ALREADY_OWNED');
        }

        if (currentCarcoin < item.price) {
          throw new Error('NOT_ENOUGH_CARCOIN');
        }

        transaction.update(userRef, {
          carcoin: currentCarcoin - item.price,
          ownedItems: [...currentOwnedItems, item.id],
          updatedAt: serverTimestamp(),
        });
      });

      Alert.alert('Успешно', `Покупка "${item.title}" выполнена`);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'NOT_ENOUGH_CARCOIN') {
          Alert.alert('Недостаточно carcoin', 'Сначала накопи или пополни баланс.');
        } else if (error.message === 'ITEM_ALREADY_OWNED') {
          Alert.alert('Уже куплено', 'Этот предмет уже есть у тебя.');
        } else {
          console.log('Ошибка покупки:', error);
          Alert.alert('Ошибка', 'Не удалось купить предмет');
        }
      }
    } finally {
      setLoadingItemId(null);
    }
  };

  const handleEquipFrame = async (item: ShopItem) => {
    if (loadingItemId !== null) return;

    try {
      setLoadingItemId(item.id);

      const uid = auth.currentUser?.uid;

      if (!uid) {
        Alert.alert('Ошибка', 'Пользователь не авторизован');
        return;
      }

      const userRef = doc(db, 'users', uid);

      await runTransaction(db, async (transaction) => {
        const userSnap = await transaction.get(userRef);

        if (!userSnap.exists()) {
          throw new Error('PROFILE_NOT_FOUND');
        }

        const userData = userSnap.data();
        const currentOwnedItems = Array.isArray(userData.ownedItems)
          ? userData.ownedItems
          : [];

        if (!currentOwnedItems.includes(item.id)) {
          throw new Error('ITEM_NOT_OWNED');
        }

        transaction.update(userRef, {
          equippedFrameId: item.id,
          updatedAt: serverTimestamp(),
        });
      });

      Alert.alert('Готово', `Рамка "${item.title}" надета`);
    } catch (error) {
      if (error instanceof Error && error.message === 'ITEM_NOT_OWNED') {
        Alert.alert('Сначала купи', 'Эту рамку нужно сначала купить.');
      } else {
        console.log('Ошибка надевания рамки:', error);
        Alert.alert('Ошибка', 'Не удалось надеть рамку');
      }
    } finally {
      setLoadingItemId(null);
    }
  };

  const renderButton = (item: ShopItem) => {
    const isOwned = ownedItems.includes(item.id);
    const isEquipped = equippedFrameId === item.id;
    const isLoading = loadingItemId === item.id;

    if (activeTab === 'frames') {
      return (
        <Pressable
          style={[
            styles.buyButton,
            isEquipped && styles.buyButtonOwned,
            isLoading && styles.buyButtonDisabled,
          ]}
          onPress={() => {
            if (!isOwned) {
              handleBuy(item);
              return;
            }
            if (!isEquipped) {
              handleEquipFrame(item);
            }
          }}
          disabled={isEquipped || isLoading}
        >
          <Text
            style={[
              styles.buyButtonText,
              isEquipped && styles.buyButtonTextOwned,
            ]}
          >
            {!isOwned
              ? isLoading
                ? 'Покупка...'
                : 'Купить'
              : isEquipped
              ? 'Надето'
              : isLoading
              ? 'Сохранение...'
              : 'Надеть'}
          </Text>
        </Pressable>
      );
    }

    const isOwnedMerch = ownedItems.includes(item.id);
    return (
      <Pressable
        style={[
          styles.buyButton,
          isOwnedMerch && styles.buyButtonOwned,
          isLoading && styles.buyButtonDisabled,
        ]}
        onPress={() => handleBuy(item)}
        disabled={isOwnedMerch || isLoading}
      >
        <Text
          style={[
            styles.buyButtonText,
            isOwnedMerch && styles.buyButtonTextOwned,
          ]}
        >
          {isOwnedMerch ? 'Куплено' : isLoading ? 'Покупка...' : 'Купить'}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" translucent backgroundColor="transparent" />

      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </Pressable>

        <Text style={styles.headerTitle}>Магазин</Text>

        <View style={styles.balanceBox}>
          <Text style={styles.balanceText}>{formatPrice(carcoinBalance)}</Text>
          <Image
            source={require('../assets/images/coin.png')}
            style={styles.coinIcon}
          />
        </View>
      </View>

      <View style={styles.tabsRow}>
        <Pressable
          style={[
            styles.tabButton,
            activeTab === 'frames' && styles.tabButtonActive,
          ]}
          onPress={() => setActiveTab('frames')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'frames' && styles.tabTextActive,
            ]}
          >
            Рамки
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.tabButton,
            activeTab === 'merch' && styles.tabButtonActive,
          ]}
          onPress={() => setActiveTab('merch')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'merch' && styles.tabTextActive,
            ]}
          >
            Мерч
          </Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {items.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.itemTitle}>{item.title}</Text>

            <View style={styles.imageWrap}>
              <Image source={item.image} style={styles.itemImage} />
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.priceText}>{formatPrice(item.price)}</Text>
              <Image
                source={require('../assets/images/coin.png')}
                style={styles.priceCoin}
              />
            </View>

            {renderButton(item)}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#414655',
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#58627a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  backText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
  },
  headerTitle: {
    flex: 1,
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '800',
  },
  balanceBox: {
    minWidth: 96,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#58627a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  balanceText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    marginRight: 6,
  },
  coinIcon: {
    width: 18,
    height: 18,
    resizeMode: 'contain',
  },
  tabsRow: {
    flexDirection: 'row',
    marginBottom: 18,
  },
  tabButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#5a6480',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  tabButtonActive: {
    backgroundColor: '#96eb1d',
  },
  tabText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#2f3442',
    fontWeight: '800',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 26,
  },
  card: {
    backgroundColor: '#4b546d',
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
  },
  itemTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  imageWrap: {
    height: 210,
    borderRadius: 18,
    backgroundColor: '#555f78',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    overflow: 'hidden',
  },
  itemImage: {
    width: '92%',
    height: '92%',
    resizeMode: 'contain',
  },
  priceRow: {
    height: 42,
    borderRadius: 12,
    backgroundColor: '#3e4659',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  priceText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 6,
  },
  priceCoin: {
    width: 18,
    height: 18,
    resizeMode: 'contain',
  },
  buyButton: {
    alignSelf: 'center',
    minWidth: 140,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#96eb1d',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  buyButtonOwned: {
    backgroundColor: '#7a8399',
  },
  buyButtonDisabled: {
    opacity: 0.75,
  },
  buyButtonText: {
    color: '#2f3442',
    fontSize: 18,
    fontWeight: '800',
  },
  buyButtonTextOwned: {
    color: '#ffffff',
  },
});