import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";
import { getFirestore, collection, doc, setDoc, getDocs, deleteDoc } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyA-VkHXkigq3mEHAnPzbRXOhgQ8bZJAeTo",
  authDomain: "brouwer-app.firebaseapp.com",
  projectId: "brouwer-app",
  storageBucket: "brouwer-app.firebasestorage.app",
  messagingSenderId: "906235013396",
  appId: "1:906235013396:web:1427f69b5246b81a67fa01"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();
