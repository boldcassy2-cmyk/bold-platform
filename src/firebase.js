// src/firebase.js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getDatabase } from "firebase/database";
import { getFunctions } from "firebase/functions"; // <-- Added Functions import

const firebaseConfig = {
  apiKey: "AIzaSyCZTJ9K0c9CKshUoOXYRDAupR2w9yb8Lq4",
  authDomain: "bold-ng-platform-e77d1.firebaseapp.com",
  databaseURL: "https://bold-ng-platform-e77d1-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "bold-ng-platform-e77d1",
  storageBucket: "bold-ng-platform-e77d1.firebasestorage.app",
  messagingSenderId: "308013797746",
  appId: "1:308013797746:web:b0f88e394e047030eb0deb"
};

// Prevent duplicate initialization error during Vite hot-reloads
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const rtdb = getDatabase(app);
export const functions = getFunctions(app); // <-- Added Functions export

export default app;
