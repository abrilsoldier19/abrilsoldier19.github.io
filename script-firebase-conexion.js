// npm install firebase

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBK7xNVQCzs_8A89iy4mD223jkY4F3iioE",
  authDomain: "simulador-mecanismos-am-its.firebaseapp.com",
  projectId: "simulador-mecanismos-am-its",
  storageBucket: "simulador-mecanismos-am-its.firebasestorage.app",
  messagingSenderId: "1039245732047",
  appId: "1:1039245732047:web:cd977f822b0136cb766fba",
  measurementId: "G-1MCSQNWJ1W"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);