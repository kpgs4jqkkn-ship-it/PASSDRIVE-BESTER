import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAuxT8BCBRLD_Ou1bQeZ2BaaLcbBtRZdLA",
  authDomain: "drivee-3a300.firebaseapp.com",
  projectId: "drivee-3a300",
  storageBucket: "drivee-3a300.firebasestorage.app",
  messagingSenderId: "340902879760",
  appId: "1:340902879760:web:b59f380811bc26da466095",
  measurementId: "G-XKJYF6VTER"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth =
  getApps().length === 1
    ? initializeAuth(app, {
        persistence: getReactNativePersistence(ReactNativeAsyncStorage),
      })
    : getAuth(app);

export const db = getFirestore(app);

export default app;