import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';

export default function GameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const sessionId = String(params.sessionId ?? '');

  const [speed, setSpeed] = useState(40);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [timeInZone, setTimeInZone] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [isGameOver, setIsGameOver] = useState(false);

  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);

  const [cityOffset, setCityOffset] = useState(0);
  const [roadOffset, setRoadOffset] = useState(0);
  const [cloudOffset, setCloudOffset] = useState(0);
  const [signOffset, setSignOffset] = useState(-140);

  const [driverArrived, setDriverArrived] = useState(false);
  const [arrivalHandled, setArrivalHandled] = useState(false);

  const speedIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gameTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cityIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const roadIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cloudIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const signIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const arrivalTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const redZoneTimerRef = useRef(0);

  const targetMin = 35;
  const targetMax = 45;
  const maxSpeed = 100;

  const inGreenZone = speed >= targetMin && speed <= targetMax;
  const inRedZone = speed < 20 || speed > 70;

  useEffect(() => {
    let cityStep = 3;
    let roadStep = 14;
    let cloudStep = 1;
    let signStep = 8;

    if (gasPressed) {
      cityStep = 5;
      roadStep = 22;
      cloudStep = 1.5;
      signStep = 12;
    }

    if (brakePressed) {
      cityStep = 1.2;
      roadStep = 6;
      cloudStep = 0.5;
      signStep = 3;
    }

    cityIntervalRef.current = setInterval(() => {
      setCityOffset((prev) => {
        const next = prev - cityStep;
        return next <= -960 ? 0 : next;
      });
    }, 40);

    roadIntervalRef.current = setInterval(() => {
      setRoadOffset((prev) => {
        const next = prev - roadStep;
        return next <= -120 ? 0 : next;
      });
    }, 60);

    cloudIntervalRef.current = setInterval(() => {
      setCloudOffset((prev) => {
        const next = prev - cloudStep;
        return next <= -420 ? 0 : next;
      });
    }, 80);

    signIntervalRef.current = setInterval(() => {
      setSignOffset((prev) => {
        const next = prev - signStep;
        return next <= -140 ? 420 : next;
      });
    }, 90);

    return () => {
      if (cityIntervalRef.current) clearInterval(cityIntervalRef.current);
      if (roadIntervalRef.current) clearInterval(roadIntervalRef.current);
      if (cloudIntervalRef.current) clearInterval(cloudIntervalRef.current);
      if (signIntervalRef.current) clearInterval(signIntervalRef.current);

      cityIntervalRef.current = null;
      roadIntervalRef.current = null;
      cloudIntervalRef.current = null;
      signIntervalRef.current = null;
    };
  }, [gasPressed, brakePressed]);

  useEffect(() => {
    if (driverArrived || isGameOver) return;

    speedIntervalRef.current = setInterval(() => {
      setSpeed((prev) => {
        let next = prev;

        if (gasPressed) next += 3.8;
        if (brakePressed) next -= 4.8;
        if (!gasPressed && !brakePressed) next -= 0.8;

        if (next < 0) next = 0;
        if (next > maxSpeed) next = maxSpeed;

        return Math.round(next * 10) / 10;
      });
    }, 150);

    return () => {
      if (speedIntervalRef.current) {
        clearInterval(speedIntervalRef.current);
        speedIntervalRef.current = null;
      }
    };
  }, [gasPressed, brakePressed, driverArrived, isGameOver]);

  useEffect(() => {
    if (isGameOver || driverArrived) return;

    gameTimerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;

        if (next === 5 && !arrivalHandled) {
          setArrivalHandled(true);
          setDriverArrived(true);
          return next;
        }

        if (prev <= 1) {
          clearAllTimers();
          setIsGameOver(true);
          return 0;
        }

        return next;
      });

      if (inGreenZone) {
        setScore((prev) => prev + 5);
        setTimeInZone((prev) => prev + 1);

        setCombo((prev) => {
          const newCombo = prev + 1;
          setMaxCombo((old) => Math.max(old, newCombo));
          return newCombo;
        });

        redZoneTimerRef.current = 0;
      } else {
        setCombo(0);

        if (inRedZone) {
          redZoneTimerRef.current += 1;

          if (redZoneTimerRef.current >= 2) {
            redZoneTimerRef.current = 0;

            setLives((prev) => {
              const nextLives = prev - 1;

              if (nextLives <= 0) {
                clearAllTimers();
                setIsGameOver(true);
                return 0;
              }

              return nextLives;
            });
          }
        } else {
          redZoneTimerRef.current = 0;
        }
      }
    }, 1000);

    return () => {
      if (gameTimerRef.current) {
        clearInterval(gameTimerRef.current);
        gameTimerRef.current = null;
      }
    };
  }, [inGreenZone, inRedZone, isGameOver, driverArrived, arrivalHandled]);

  useEffect(() => {
    if (!driverArrived) return;

    if (speedIntervalRef.current) {
      clearInterval(speedIntervalRef.current);
      speedIntervalRef.current = null;
    }

    if (gameTimerRef.current) {
      clearInterval(gameTimerRef.current);
      gameTimerRef.current = null;
    }

    arrivalTimeoutRef.current = setTimeout(() => {
      clearAllTimers();
      setIsGameOver(true);
    }, 3000);

    return () => {
      if (arrivalTimeoutRef.current) {
        clearTimeout(arrivalTimeoutRef.current);
        arrivalTimeoutRef.current = null;
      }
    };
  }, [driverArrived]);

  useEffect(() => {
    if (!isGameOver) return;

    router.replace({
      pathname: '/result',
      params: {
        score: String(score),
        timeInZone: String(timeInZone),
        combo: String(maxCombo),
        sessionId,
      },
    });
  }, [isGameOver, score, timeInZone, maxCombo, sessionId, router]);

  const clearAllTimers = () => {
    if (speedIntervalRef.current) clearInterval(speedIntervalRef.current);
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    if (cityIntervalRef.current) clearInterval(cityIntervalRef.current);
    if (roadIntervalRef.current) clearInterval(roadIntervalRef.current);
    if (cloudIntervalRef.current) clearInterval(cloudIntervalRef.current);
    if (signIntervalRef.current) clearInterval(signIntervalRef.current);
    if (arrivalTimeoutRef.current) clearTimeout(arrivalTimeoutRef.current);

    speedIntervalRef.current = null;
    gameTimerRef.current = null;
    cityIntervalRef.current = null;
    roadIntervalRef.current = null;
    cloudIntervalRef.current = null;
    signIntervalRef.current = null;
    arrivalTimeoutRef.current = null;
  };

  const endGame = () => {
    if (isGameOver) return;
    clearAllTimers();
    setIsGameOver(true);
  };

  const speedToAngle = (value: number) => {
    const minAngle = -60;
    const maxAngle = 60;
    return minAngle + (value / maxSpeed) * (maxAngle - minAngle);
  };

  const angleDeg = speedToAngle(speed);
  const angleRad = (angleDeg * Math.PI) / 180;

  const needleCx = 120;
  const needleCy = 120;
  const needleLength = 82;

  const needleX = needleCx + needleLength * Math.sin(angleRad);
  const needleY = needleCy - needleLength * Math.cos(angleRad);

  const carTranslateX = gasPressed ? 12 : brakePressed ? -4 : 0;
  const carTranslateY = gasPressed ? -3 : 0;

  const hearts = [1, 2, 3];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topHud}>
        <View style={styles.livesRow}>
          {hearts.map((item) => (
            <Text
              key={item}
              style={[
                styles.heart,
                item <= lives ? styles.heartActive : styles.heartInactive,
              ]}
            >
              💚
            </Text>
          ))}
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreText}>Очки: {score}</Text>
        </View>
      </View>

      <View style={styles.cloudViewport}>
        <View style={[styles.cloudRow, { transform: [{ translateX: cloudOffset }] }]}>
          <Image
            source={require('../assets/images/cloud.png')}
            style={styles.cloudImage}
          />
          <Image
            source={require('../assets/images/cloud.png')}
            style={styles.cloudImage}
          />
        </View>
      </View>

      <View style={styles.gaugeArea}>
        <View style={styles.gaugeImageWrap}>
          <Image
            source={require('../assets/images/gauge.png')}
            style={styles.gaugeImage}
          />

          <Svg style={styles.needleSvg} width={240} height={140}>
            <Line
              x1={needleCx}
              y1={needleCy}
              x2={needleX}
              y2={needleY}
              stroke="#111827"
              strokeWidth={5}
              strokeLinecap="round"
            />
            <Circle cx={needleCx} cy={needleCy} r={10} fill="#111827" />
          </Svg>
        </View>

        <Text style={styles.comboText}>Комбо: {combo}×</Text>
        <Text style={styles.speedText}>{speed.toFixed(0)} км/ч</Text>
        <Text style={styles.timerText}>Время: {timeLeft} сек</Text>
      </View>

      <View style={styles.scene}>
        <View style={[styles.signWrap, { transform: [{ translateX: signOffset }] }]}>
          <Image
            source={require('../assets/images/speed-sign-40.png')}
            style={styles.signImage}
          />
        </View>

        <View style={styles.cityViewport}>
          <View style={[styles.cityRow, { transform: [{ translateX: cityOffset }] }]}>
            <Image
              source={require('../assets/images/city-line.png')}
              style={styles.cityImage}
            />
            <Image
              source={require('../assets/images/city-line.png')}
              style={styles.cityImage}
            />
          </View>
        </View>

        <View style={styles.road}>
          <View style={[styles.roadStripeRow, { transform: [{ translateX: roadOffset }] }]}>
            {Array.from({ length: 12 }).map((_, i) => (
              <View key={i} style={styles.roadStripe} />
            ))}
          </View>
        </View>

        <View
          style={[
            styles.carWrap,
            { transform: [{ translateX: carTranslateX }, { translateY: carTranslateY }] },
          ]}
        >
          <Image
            source={require('../assets/images/driveecar.png')}
            style={styles.carImage}
          />
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable
          style={[
            styles.controlButton,
            styles.brakeButton,
            brakePressed && styles.controlButtonPressed,
          ]}
          onPressIn={() => setBrakePressed(true)}
          onPressOut={() => setBrakePressed(false)}
          disabled={driverArrived}
        >
          <Text style={styles.controlText}>Тормоз</Text>
        </Pressable>

        <Pressable
          style={[
            styles.controlButton,
            styles.gasButton,
            gasPressed && styles.controlButtonPressed,
          ]}
          onPressIn={() => setGasPressed(true)}
          onPressOut={() => setGasPressed(false)}
          disabled={driverArrived}
        >
          <Text style={styles.controlText}>Газ</Text>
        </Pressable>
      </View>

      <Pressable style={styles.finishButton} onPress={endGame}>
        <Text style={styles.finishButtonText}>Завершить</Text>
      </Pressable>

      {driverArrived ? (
        <View style={styles.arrivalOverlay}>
          <View style={styles.arrivalCard}>
            <Text style={styles.arrivalTitle}>Водитель подъехал</Text>
            <Text style={styles.arrivalTimer}>03:00</Text>
            <Text style={styles.arrivalText}>
              Игра завершится автоматически
            </Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#77b8e6',
  },

  topHud: {
    paddingTop: 8,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  livesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  heart: {
    fontSize: 26,
    marginRight: 6,
  },

  heartActive: {
    opacity: 1,
  },

  heartInactive: {
    opacity: 0.22,
  },

  scoreBox: {
    backgroundColor: 'rgba(51,84,117,0.35)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
  },

  scoreText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
  },

  cloudViewport: {
    height: 70,
    overflow: 'hidden',
    marginTop: 6,
  },

  cloudRow: {
    flexDirection: 'row',
  },

  cloudImage: {
    width: 420,
    height: 70,
    resizeMode: 'stretch',
  },

  gaugeArea: {
    alignItems: 'center',
    marginTop: 4,
  },

  gaugeImageWrap: {
    width: 240,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },

  gaugeImage: {
    width: 240,
    height: 140,
    resizeMode: 'contain',
  },

  needleSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },

  comboText: {
    marginTop: -4,
    fontSize: 24,
    fontWeight: '900',
    color: '#111827',
  },

  speedText: {
    marginTop: 4,
    fontSize: 28,
    fontWeight: '900',
    color: '#111827',
  },

  timerText: {
    marginTop: 2,
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },

  scene: {
    flex: 1,
    justifyContent: 'flex-end',
  },

  signWrap: {
    position: 'absolute',
    bottom: 88,
    left: 0,
    zIndex: 4,
  },

  signImage: {
    width: 74,
    height: 74,
    resizeMode: 'contain',
  },

  cityViewport: {
    height: 210,
    overflow: 'hidden',
  },

  cityRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    flexDirection: 'row',
  },

  cityImage: {
    width: 960,
    height: 200,
    resizeMode: 'stretch',
  },

  road: {
    height: 90,
    backgroundColor: '#3f3434',
    overflow: 'hidden',
    justifyContent: 'center',
  },

  roadStripeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  roadStripe: {
    width: 72,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
    marginRight: 48,
    marginLeft: 8,
  },

  carWrap: {
    position: 'absolute',
    bottom: 56,
    left: '50%',
    marginLeft: -59,
    zIndex: 5,
  },

  carImage: {
    width: 118,
    height: 58,
    resizeMode: 'contain',
    transform: [{ scaleX: -1 }],
  },

  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: '#77b8e6',
  },

  controlButton: {
    width: '42%',
    height: 70,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

  brakeButton: {
    backgroundColor: '#e75858',
  },

  gasButton: {
    backgroundColor: '#35ce60',
  },

  controlButtonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },

  controlText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
  },

  finishButton: {
    alignSelf: 'center',
    marginTop: 14,
    marginBottom: 18,
    backgroundColor: '#27304a',
    paddingHorizontal: 34,
    paddingVertical: 14,
    borderRadius: 18,
  },

  finishButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },

  arrivalOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  arrivalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#ffffff',
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },

  arrivalTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1f2530',
    textAlign: 'center',
    marginBottom: 12,
  },

  arrivalTimer: {
    fontSize: 40,
    fontWeight: '900',
    color: '#35ce60',
    marginBottom: 10,
  },

  arrivalText: {
    fontSize: 16,
    color: '#5b6475',
    textAlign: 'center',
  },
});