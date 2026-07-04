import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAI4dGmFchpSsxXJwMhZe0adH_VjIcU6ko",
  authDomain: "medi-aid-c2bba.firebaseapp.com",
  projectId: "medi-aid-c2bba",
  storageBucket: "medi-aid-c2bba.firebasestorage.app",
  messagingSenderId: "191410182970",
  appId: "1:191410182970:web:aa078a47ebb9b51e838e03",
  measurementId: "G-WFZHMVSK86"
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();