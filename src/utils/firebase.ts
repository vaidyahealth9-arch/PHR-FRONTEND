import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Firebase configuration retrieved from environment variables.
// These variables must be prefixed with VITE_ for Vite to load them.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
};

// Initialize Firebase safely only if the VITE_FIREBASE_API_KEY is present and not a template placeholder.
const isFirebaseConfigured =
  !!firebaseConfig.apiKey &&
  !firebaseConfig.apiKey.includes("your_firebase_") &&
  firebaseConfig.apiKey !== "";

let app: any = undefined;
let authInstance: any = undefined;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    authInstance = getAuth(app);
  } catch (error) {
    console.error("Failed to initialize Firebase app:", error);
  }
}

export const auth = authInstance;
