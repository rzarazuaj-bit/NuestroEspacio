import { initializeApp } from "firebase/app";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  collection,
  addDoc,
  query,
  orderBy
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBM8mtKntpHHYOnXvI8S7L5suDS6_MyryM",
  authDomain: "nuestro-espacio-d341b.firebaseapp.com",
  projectId: "nuestro-espacio-d341b",
  storageBucket: "nuestro-espacio-d341b.firebasestorage.app",
  messagingSenderId: "891511057433",
  appId: "1:891511057433:web:72fc96837f613ee4c94e88"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// 💬 CHAT
export function listenMessages(callback) {
  const q = query(collection(db, "chat"), orderBy("time"));
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => d.data()));
  });
}

export async function sendMessage(msg) {
  await addDoc(collection(db, "chat"), {
    ...msg,
    time: Date.now()
  });
}

// 💾 DATOS GENERALES
export async function saveData(key, value) {
  await setDoc(doc(db, "data", key), { value });
}

export async function getData(key) {
  const snap = await getDoc(doc(db, "data", key));
  return snap.exists() ? snap.data().value : null;
}