import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import type { UserProfile } from '../types/chat';
import { getAvatarColor } from '../utils/formatters';

interface AuthContextValue {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  firestoreError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    displayName: string;
    about?: string;
    photoURL?: string;
  }) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (partial: Partial<Pick<UserProfile, 'displayName' | 'about' | 'photoURL'>>) => Promise<void>;
  setFirestoreError: (err: string | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const fallbackProfile: UserProfile = {
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'User',
          phoneNumber: user.phoneNumber || '',
          email: user.email || '',
          photoURL: user.photoURL || '',
          about: 'Available',
          isOnline: true,
          lastSeen: Date.now(),
          createdAt: Date.now(),
          avatarColor: getAvatarColor(user.uid),
        };

        // Set profile immediately so sign-in is instant, then sync with Firestore
        setUserProfile(fallbackProfile);
        setLoading(false);

        try {
          const userRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setUserProfile({ ...data, isOnline: true, lastSeen: Date.now() });
            await updateDoc(userRef, {
              isOnline: true,
              lastSeen: Date.now(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(userRef, {
              ...fallbackProfile,
              updatedAt: serverTimestamp(),
            });
          }
          setFirestoreError(null);
        } catch (err) {
          console.warn('Firestore profile sync warning:', err);
          setFirestoreError(
            'Firestore Database is not accessible. Check your Firestore rules in Firebase Console.'
          );
        }
      } else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Real-time presence updates
  useEffect(() => {
    if (!firebaseUser) return;

    const setPresence = async (online: boolean) => {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          isOnline: online,
          lastSeen: Date.now(),
        });
      } catch {
        // ignore
      }
    };

    const onVisibilityChange = () => setPresence(document.visibilityState === 'visible');
    const onBeforeUnload = () => setPresence(false);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [firebaseUser]);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async ({
    email,
    password,
    displayName,
    about,
    photoURL,
  }: {
    email: string;
    password: string;
    displayName: string;
    about?: string;
    photoURL?: string;
  }) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, {
      displayName,
      photoURL: photoURL && photoURL.startsWith('http') ? photoURL : undefined,
    });

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      displayName,
      phoneNumber: '',
      email: email.trim().toLowerCase(),
      photoURL: photoURL || '',
      about: about?.trim() || 'Available',
      isOnline: true,
      lastSeen: Date.now(),
      createdAt: Date.now(),
      avatarColor: getAvatarColor(cred.user.uid),
    };

    setUserProfile(newProfile);
    setDoc(doc(db, 'users', cred.user.uid), newProfile).catch(() => {});
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          isOnline: false,
          lastSeen: Date.now(),
        });
      } catch {
        // ignore
      }
    }
    await signOut(auth);
  };

  const updateUserProfile = async (
    partial: Partial<Pick<UserProfile, 'displayName' | 'about' | 'photoURL'>>
  ) => {
    if (!userProfile) return;
    setUserProfile({ ...userProfile, ...partial });

    if (firebaseUser) {
      if (partial.displayName) {
        await updateProfile(firebaseUser, { displayName: partial.displayName }).catch(() => {});
      }
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          ...partial,
          lastSeen: Date.now(),
        });
      } catch (err) {
        console.warn('Could not update Firestore profile:', err);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        loading,
        firestoreError,
        signIn,
        signUp,
        signInWithGoogle,
        resetPassword,
        logout,
        updateUserProfile,
        setFirestoreError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
