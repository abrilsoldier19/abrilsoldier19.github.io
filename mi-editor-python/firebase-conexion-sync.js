// firebase-sync.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBK7xNVQCzs_8A89iy4mD223jkY4F3iioE",
  authDomain: "simulador-mecanismos-am-its.firebaseapp.com",
  projectId: "simulador-mecanismos-am-its",
  storageBucket: "simulador-mecanismos-am-its.firebasestorage.app",
  messagingSenderId: "1039245732047",
  appId: "1:1039245732047:web:cd977f822b0136cb766fba",
  measurementId: "G-1MCSQNWJ1W"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export async function cargarEjercicioFirestore({ exerciseId, snippetId, storageKey, defaultFiles, forzarNube }) {
  try {
    if (snippetId) {
      const snap = await getDoc(doc(db, "snippets", snippetId));
      if (snap.exists() && snap.data().archivos) {
        return { files: snap.data().archivos, indicator: "☁ Copia cargada de Firestore" };
      }
      return { files: { ...defaultFiles }, indicator: "⚠ Copia no encontrada" };
    }

    const docRef = doc(db, "ejercicios_base", exerciseId);
    const docSnap = await getDoc(docRef);
    const localGuardados = !forzarNube ? JSON.parse(localStorage.getItem(storageKey)) : null;

    if (docSnap.exists() && docSnap.data().archivos) {
      if (localGuardados) {
        return { files: localGuardados, indicator: "✓ Edición local cargada" };
      }
      return { files: docSnap.data().archivos, indicator: "☁ Código oficial (Firestore)" };
    }

    return {
      files: localGuardados || { ...defaultFiles },
      indicator: "Nuevo ejercicio (sin guardar en nube)"
    };
  } catch (err) {
    console.error("Error leyendo Firestore:", err);
    const localGuardados = JSON.parse(localStorage.getItem(storageKey));
    return {
      files: localGuardados || { ...defaultFiles },
      indicator: "⚠ Modo sin conexión (local)"
    };
  }
}

export async function guardarOficialFirestore(exerciseId, files, storageKey) {
  await setDoc(doc(db, "ejercicios_base", exerciseId), {
    archivos: files,
    actualizado: serverTimestamp()
  });
  localStorage.removeItem(storageKey);
}

export async function crearSnippetCompartible(exerciseId, files) {
  const docRef = await addDoc(collection(db, "snippets"), {
    ejercicioOrigen: exerciseId,
    archivos: files,
    creado: serverTimestamp()
  });
  return docRef.id;
}