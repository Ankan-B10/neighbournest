"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  auth,
  googleProvider,
  isFirebaseConfigured
} from "@/lib/firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User as FirebaseUser
} from "firebase/auth";
import { AuthUser } from "@/types";

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  isFirebaseConfigured: boolean;
  login: (email: string, password: string) => Promise<any>;
  signup: (email: string, password: string, username: string) => Promise<any>;
  loginWithGoogle: () => Promise<any>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isFirebaseConfigured: false,
  login: async () => {},
  signup: async () => {},
  loginWithGoogle: async () => {},
  logout: async () => {}
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split("@")[0] : "User"),
            photoURL: firebaseUser.photoURL || null
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return () => unsubscribe();
    } else {
      try {
        const stored = localStorage.getItem("neighbournest_demo_user");
        if (stored) {
          setUser(JSON.parse(stored));
        } else {
          const defaultUser: AuthUser = {
            uid: "demo-owner-1",
            email: "host@neighbournest.com",
            displayName: "demo_host",
            photoURL: null
          };
          setUser(defaultUser);
          localStorage.setItem("neighbournest_demo_user", JSON.stringify(defaultUser));
        }
      } catch (e) {
        setUser(null);
      }
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      return cred.user;
    } else {
      const demoUser: AuthUser = {
        uid: "demo-owner-1",
        email: email || "demo@neighbournest.com",
        displayName: email ? email.split("@")[0] : "NeighbourNest User",
        photoURL: null
      };
      setUser(demoUser);
      localStorage.setItem("neighbournest_demo_user", JSON.stringify(demoUser));
      return demoUser;
    }
  };

  const signup = async (email: string, password: string, username: string) => {
    if (isFirebaseConfigured && auth) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (username && cred.user) {
        await updateProfile(cred.user, { displayName: username });
      }
      return cred.user;
    } else {
      const newUser: AuthUser = {
        uid: `user-${Date.now()}`,
        email,
        displayName: username || (email ? email.split("@")[0] : "Traveler"),
        photoURL: null
      };
      setUser(newUser);
      localStorage.setItem("neighbournest_demo_user", JSON.stringify(newUser));
      return newUser;
    }
  };

  const loginWithGoogle = async () => {
    if (isFirebaseConfigured && auth && googleProvider) {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } else {
      const googleUser: AuthUser = {
        uid: `google-${Date.now()}`,
        email: "googleuser@neighbournest.com",
        displayName: "Google Traveler",
        photoURL: null
      };
      setUser(googleUser);
      localStorage.setItem("neighbournest_demo_user", JSON.stringify(googleUser));
      return googleUser;
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      setUser(null);
      localStorage.removeItem("neighbournest_demo_user");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseConfigured,
        login,
        signup,
        loginWithGoogle,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
