import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";

import { auth, db, googleProvider } from "../firebase";

export function friendlyAuthError(code) {
  const messages = {
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
  };
  return messages[code] || "Something went wrong. Please try again.";
}

async function saveUser(firebaseUser, loginMethod, extraData = {}) {
  await setDoc(
    doc(db, "users", firebaseUser.uid),
    {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      name: firebaseUser.displayName || extraData.name || "",
      photoURL: firebaseUser.photoURL || "",
      loginMethod,
      lastLogin: serverTimestamp(),
      ...extraData,
    },
    { merge: true },
  );
}

export async function loginWithEmail(email, password) {
  const result = await signInWithEmailAndPassword(auth, email, password);
  await saveUser(result.user, "email");
}

export async function registerWithEmail(name, email, password) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName: name });
  await saveUser(result.user, "email", {
    name,
    createdAt: serverTimestamp(),
  });
}

export async function continueWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  await saveUser(result.user, "google", {
    createdAt: serverTimestamp(),
  });
}
