// firebase.js
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyC2BGCgzza-9q8VFpMJpqfW4lTZ7Niv_JU",
  authDomain: "saludocupacional-eb044.firebaseapp.com",
  projectId: "saludocupacional-eb044",
  storageBucket: "saludocupacional-eb044.appspot.com",
  messagingSenderId: "777165683737",
  appId: "1:777165683737:android:bd0acd97811d7358cefe88"
};

// Inicializar la app
const app = initializeApp(firebaseConfig);

// Inicializar Auth con persistencia usando AsyncStorage
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Inicializar Firestore
const db = getFirestore(app);

// Exportar instancias
export { auth, db };
