import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/types';
import {
  auth,
  isFirebaseConfigured,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
  type FirebaseUser,
} from '@/lib/firebase';
import { ensureUserProfile, updateUserDisplayName } from '@/services/firestoreService';

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, name: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  updateDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to construct domain User from FirebaseUser
function mapFirebaseUserToUser(fbUser: FirebaseUser): User {
  return {
    id: fbUser.uid,
    name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Creator',
    email: fbUser.email || '',
    avatarUrl: fbUser.photoURL || undefined,
    plan: 'free',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Listen to Firebase auth state changes
  useEffect(() => {
    if (!auth || !isFirebaseConfigured) {
      setIsLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setUser(mapFirebaseUserToUser(fbUser));
        // Ensure user profile documents exist in Firestore
        try {
          await ensureUserProfile(fbUser);
        } catch (err) {
          console.warn('[ClipForge Firestore] ensureUserProfile error:', err);
        }
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, password: string): Promise<void> => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Please add your VITE_FIREBASE_API_KEY and credentials to frontend/.env.'
      );
    }

    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    setFirebaseUser(credential.user);
    setUser(mapFirebaseUserToUser(credential.user));
    await ensureUserProfile(credential.user);
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    name: string
  ): Promise<void> => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Please add your VITE_FIREBASE_API_KEY and credentials to frontend/.env.'
      );
    }

    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    
    // Set display name on Firebase user profile
    if (name.trim()) {
      await updateProfile(credential.user, {
        displayName: name.trim(),
      });
    }

    setFirebaseUser(credential.user);
    const domainUser = mapFirebaseUserToUser(credential.user);
    domainUser.name = name.trim() || domainUser.name;
    setUser(domainUser);

    // Initialize documents in Firestore
    await ensureUserProfile(credential.user);
  };

  const loginWithGoogle = async (): Promise<void> => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Please add your VITE_FIREBASE_API_KEY and credentials to frontend/.env.'
      );
    }

    const credential = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(credential.user);
    setUser(mapFirebaseUserToUser(credential.user));
    await ensureUserProfile(credential.user);
  };

  const resetPassword = async (email: string): Promise<void> => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Please add your VITE_FIREBASE_API_KEY and credentials to frontend/.env.'
      );
    }
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async (): Promise<void> => {
    if (auth && isFirebaseConfigured) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setUser(null);
  };

  const updateDisplayName = async (name: string): Promise<void> => {
    if (!auth || !isFirebaseConfigured || !firebaseUser) {
      throw new Error('You must be signed in to update your profile.');
    }
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Please enter your name.');
    await updateProfile(firebaseUser, { displayName: trimmed });
    await updateUserDisplayName(firebaseUser.uid, trimmed);
    setUser((prev) => (prev ? { ...prev, name: trimmed } : prev));
  };

  const updateUser = (data: Partial<User>) => {
    if (!user) return;
    setUser({ ...user, ...data });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        isAuthenticated: !!user,
        isLoading,
        isConfigured: isFirebaseConfigured,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        updateUser,
        updateDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
