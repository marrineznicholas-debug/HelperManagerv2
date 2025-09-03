// Для совместимости с вашим кодом используем compat-версию Firebase
// Импортируем необходимые функции из SDK
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

// Конфигурация вашего Firebase проекта
const firebaseConfig = {
  apiKey: "AIzaSyDZqFPUz8zGRh-c2CK8B23EIIAdQpRLMPU",
  authDomain: "projectm-2b339.firebaseapp.com",
  projectId: "projectm-2b339",
  storageBucket: "projectm-2b339.firebasestorage.app",
  messagingSenderId: "614291025865",
  appId: "1:614291025865:web:f090cb45b8724dc4b38218",
  measurementId: "G-DPZGSZML24"
};

// Инициализация Firebase
let app;
let db;
let analytics;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  analytics = getAnalytics(app);
  console.log("Firebase initialized successfully");
} catch (error) {
  console.error("Firebase initialization error:", error);
}

// Экспортируем для использования в других модулях
export { app, db, analytics };