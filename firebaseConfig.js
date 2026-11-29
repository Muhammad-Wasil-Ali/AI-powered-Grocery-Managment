import { Platform } from "react-native";
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBZiWvyla7r8KLYgveGyEaRibA_hdtGtos",
  authDomain: "mycode-33f51.firebaseapp.com",
  databaseURL: "https://mycode-33f51-default-rtdb.firebaseio.com",
  projectId: "mycode-33f51",
  storageBucket: "mycode-33f51.appspot.com",
  messagingSenderId: "978377235689",
  appId: "1:978377235689:web:4411e39cd85e959653a478",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth;
if (Platform.OS === "web") {
  auth = getAuth(app);
} else {
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (e) {
    auth = getAuth(app);
  }
}

const db = getDatabase(app);
const firestore = getFirestore(app);

export { auth, db, firestore };
