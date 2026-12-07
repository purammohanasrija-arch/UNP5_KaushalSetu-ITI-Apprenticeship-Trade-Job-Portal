import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.js';
import { apiFetch } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [portalUser, setPortalUser] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [employerProfile, setEmployerProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadAccount = useCallback(async (fbUser) => {
    if (!fbUser) {
      setPortalUser(null);
      setStudentProfile(null);
      setEmployerProfile(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    try {
      setAuthError(null);
      const data = await apiFetch('/api/auth/me', {}, true);
      setPortalUser(data.user);
      setStudentProfile(data.studentProfile);
      setEmployerProfile(data.employerProfile);
      setIsAdmin(data.isAdmin);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify your session.';
      setAuthError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setLoading(true);
      void loadAccount(fbUser);
    });
    return () => unsub();
  }, [loadAccount]);

  const signInWithGoogle = useCallback(async () => {
    try {
      setAuthError(null);
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? err.code : '';
      let msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        msg = 'Sign-in window was closed before completion. Please try again.';
      } else if (code === 'auth/popup-blocked') {
        msg = 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
      } else if (code === 'auth/network-request-failed') {
        msg = 'Network error while connecting to Google Sign-In. Please try again.';
      }
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setPortalUser(null);
    setStudentProfile(null);
    setEmployerProfile(null);
    setIsAdmin(false);
  }, []);

  const refreshAccount = useCallback(async () => {
    await loadAccount(auth.currentUser);
  }, [loadAccount]);

  const switchRole = useCallback(
    async (role) => {
      const data = await apiFetch(
        '/api/auth/role',
        {
          method: 'PUT',
          body: JSON.stringify({ role }),
        },
        true
      );
      setPortalUser(data.user);
      await loadAccount(auth.currentUser);
    },
    [loadAccount]
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        portalUser,
        studentProfile,
        employerProfile,
        isAdmin,
        loading,
        authError,
        signInWithGoogle,
        signOut,
        refreshAccount,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
