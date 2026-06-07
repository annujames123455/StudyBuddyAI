'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  isFirebaseConfigured, 
  auth, 
  mockAuth,
} from '@/lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut,
  updateProfile
} from 'firebase/auth';

interface UserType {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface AuthContextType {
  user: UserType | null;
  loading: boolean;
  loginWithEmail: (email: string, pass: string) => Promise<any>;
  signupWithEmail: (email: string, pass: string) => Promise<any>;
  loginWithGoogle: () => Promise<any>;
  logout: () => Promise<void>;
  updateUserDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Determine which auth provider to use
    const authService = isFirebaseConfigured ? auth : mockAuth;

    if (!authService) {
      setLoading(false);
      return;
    }

    const unsubscribe = authService.onAuthStateChanged((currentUser: any) => {
      if (currentUser) {
        setUser({
          uid: currentUser.uid,
          email: currentUser.email,
          displayName: currentUser.displayName,
          photoURL: currentUser.photoURL,
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        const credential = await signInWithEmailAndPassword(auth, email, pass);
        return credential.user;
      } else {
        return await mockAuth.signInWithEmailAndPassword(email, pass);
      }
    } finally {
      setLoading(false);
    }
  };

  const signupWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        const credential = await createUserWithEmailAndPassword(auth, email, pass);
        // Set a default display name
        const name = email.split('@')[0];
        await updateProfile(credential.user, {
          displayName: name.charAt(0).toUpperCase() + name.slice(1),
          photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
        });
        return credential.user;
      } else {
        return await mockAuth.createUserWithEmailAndPassword(email, pass);
      }
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        const provider = new GoogleAuthProvider();
        const credential = await signInWithPopup(auth, provider);
        return credential.user;
      } else {
        return await mockAuth.signInWithGoogle();
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      if (isFirebaseConfigured) {
        await signOut(auth);
      } else {
        await mockAuth.signOut();
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const updateUserDisplayName = async (name: string) => {
    if (isFirebaseConfigured && auth.currentUser) {
      await updateProfile(auth.currentUser, {
        displayName: name,
        photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
      });
      setUser(prev => prev ? { ...prev, displayName: name, photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}` } : null);
    } else {
      await mockAuth.updateProfile({ 
        displayName: name,
        photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
      });
      setUser(prev => prev ? { ...prev, displayName: name, photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}` } : null);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      loginWithEmail, 
      signupWithEmail, 
      loginWithGoogle, 
      logout,
      updateUserDisplayName
    }}>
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
