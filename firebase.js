import { initializeApp } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore"; 

const firebaseConfig = {
  apiKey: "AIzaSyCGWrziGX4HW1_FKVgtHpIKwtkycbz8qJg",
  authDomain: "cryptobasefordiplom.firebaseapp.com",
  projectId: "cryptobasefordiplom",
  storageBucket: "cryptobasefordiplom.firebasestorage.app",
  messagingSenderId: "967954709699",
  appId: "1:967954709699:web:e0aacacb76710b3f767676"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Зберігаємо сеанс користувача
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error("Помилка при налаштуванні persisence:", error);
});

export const db = getFirestore(app);