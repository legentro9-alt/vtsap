import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyA6KaSMvf-uU5z3jf3todnZfduxs2lsFVc',
  authDomain: 'vtsap-19b20.firebaseapp.com',
  projectId: 'vtsap-19b20',
  storageBucket: 'vtsap-19b20.firebasestorage.app',
  messagingSenderId: '124076822013',
  appId: '1:124076822013:web:62674bf9ed9f47d42add94',
  measurementId: 'G-0FJEJDPMHJ',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export let analytics: Analytics | null = null;
isSupported()
  .then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  })
  .catch(() => {
    // Analytics not supported in this environment
  });
