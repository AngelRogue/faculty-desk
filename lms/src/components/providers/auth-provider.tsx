'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  getClientAuth,
  getClientDb,
  handleFirestoreError,
  initFirebaseClient,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '@/lib/firebase';
import { syncUserProfile } from '@/lib/firestore-service';
import type { ClientFirebaseConfig } from '@/lib/firebase-config.server';
import type { UserProfile } from '@/types/lms';

interface AuthBannerState {
  message: string;
  standaloneUrl?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authBanner: AuthBannerState | null;
  clearAuthBanner: () => void;
  signIn: () => Promise<User | null>;
  requireSignIn: () => Promise<User | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  authBanner: null,
  clearAuthBanner: () => {},
  signIn: async () => null,
  requireSignIn: async () => null,
  signOut: async () => {},
});

export function AuthProvider({
  initialConfig,
  children,
}: {
  initialConfig: ClientFirebaseConfig;
  children: React.ReactNode;
}) {
  if (typeof window !== 'undefined' && initialConfig.apiKey) {
    initFirebaseClient(initialConfig);
  }

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authBanner, setAuthBanner] = useState<AuthBannerState | null>(null);

  useEffect(() => {
    if (!initialConfig.apiKey) {
      setLoading(false);
      return;
    }

    const { auth, db } = initFirebaseClient(initialConfig);
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      unsubProfile?.();
      unsubProfile = null;
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const synced = await syncUserProfile(nextUser);
        setProfile(synced);
        setAuthBanner(null);

        unsubProfile = onSnapshot(
          doc(db, 'users', nextUser.uid),
          (snap) => {
            if (snap.exists()) {
              setProfile(snap.data() as UserProfile);
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${nextUser.uid}`)
        );
      } catch (err) {
        console.error('Failed to sync user profile:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubProfile?.();
      unsubAuth();
    };
  }, [initialConfig]);

  const signIn = useCallback(async (): Promise<User | null> => {
    setAuthBanner(null);
    const result = await signInWithGoogle();
    if (result.user) {
      return result.user;
    }
    if (result.needsStandaloneTab || result.errorMessage) {
      setAuthBanner({
        message:
          result.errorMessage ||
          'Sign-in requires a standalone browser window.',
        standaloneUrl: result.standaloneUrl,
      });
    }
    return null;
  }, []);

  const requireSignIn = useCallback(async (): Promise<User | null> => {
    const auth = getClientAuth();
    if (auth.currentUser) return auth.currentUser;
    return signIn();
  }, [signIn]);

  const signOut = useCallback(async () => {
    await signOutUser();
    setProfile(null);
  }, []);

  const clearAuthBanner = useCallback(() => setAuthBanner(null), []);

  // Ensure helper import stays referenced for strict lint
  void getClientDb;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        authBanner,
        clearAuthBanner,
        signIn,
        requireSignIn,
        signOut,
      }}
    >
      {authBanner && (
        <div
          role="alert"
          className="border-b border-[var(--border-subtle)] bg-[var(--accent-amber-soft)] px-4 py-3 text-sm text-[var(--ink-primary)]"
        >
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
            <span>{authBanner.message}</span>
            <div className="flex items-center gap-3">
              {authBanner.standaloneUrl && (
                <a
                  href={authBanner.standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors"
                >
                  Open in Browser to Sign In
                </a>
              )}
              <button
                type="button"
                onClick={clearAuthBanner}
                className="text-xs font-medium underline text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
