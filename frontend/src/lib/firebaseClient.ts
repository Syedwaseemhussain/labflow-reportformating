// src/lib/firebaseClient.ts
import { initializeApp } from "firebase/app";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDKDRNVVCIqO9p0opuWuXRsomXAwifQdRw",
  authDomain: "labflow-1da79.firebaseapp.com",
  projectId: "labflow-1da79",
  storageBucket: "labflow-1da79.firebasestorage.app",
  //storageBucket: "labflow-1da79.appspot.com",
  messagingSenderId: "96549628829",
  appId: "1:96549628829:web:bb250e7560106299881d74",
};

const app = initializeApp(firebaseConfig);
export const storage = getStorage(app);
