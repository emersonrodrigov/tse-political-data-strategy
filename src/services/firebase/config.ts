import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getAnalytics } from 'firebase/analytics';

export const firebaseConfig = {
    apiKey: "AIzaSyA3bB2l7zb1MZAdCkEtBqKrFXV8mmDgcPk",
    authDomain: "n8n-gabinete-7ec91.firebaseapp.com",
    projectId: "n8n-gabinete-7ec91",
    storageBucket: "n8n-gabinete-7ec91.firebasestorage.app",
    messagingSenderId: "207864853067",
    appId: "1:207864853067:web:b7cca6ad8a1f42ff56d3ce",
    measurementId: "G-J1R1BLW26E"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const functions = getFunctions(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export default app;
