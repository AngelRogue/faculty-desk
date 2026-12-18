'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import type { ClientFirebaseConfig } from '@/lib/firebase-config.server';

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function initFirebaseClient(config: ClientFirebaseConfig): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
} {
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp, config.firestoreDatabaseId);
  }
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

export function getClientAuth(): Auth {
  if (!cachedAuth) {
    throw new Error('Firebase Auth has not been initialized yet.');
  }
  return cachedAuth;
}

export function getClientDb(): Firestore {
  if (!cachedDb) {
    throw new Error('Firestore has not been initialized yet.');
  }
  return cachedDb;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = cachedAuth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface SignInResult {
  user: User | null;
  needsStandaloneTab: boolean;
  standaloneUrl?: string;
  errorMessage?: string;
}

export async function signInWithGoogle(): Promise<SignInResult> {
  if (typeof window === 'undefined') {
    return { user: null, needsStandaloneTab: false };
  }

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { user: null, needsStandaloneTab: false };
  }

  const isEmbedded = window.self !== window.top;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const credential = await signInWithPopup(getClientAuth(), provider);
    return { user: credential.user, needsStandaloneTab: false };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    const popupFallbackCodes = new Set([
      'auth/popup-blocked',
      'auth/popup-closed-by-user',
      'auth/cancelled-popup-request',
      'auth/unauthorized-domain',
    ]);

    if (isEmbedded || popupFallbackCodes.has(code)) {
      return {
        user: null,
        needsStandaloneTab: true,
        standaloneUrl: standaloneUrl.toString(),
        errorMessage:
          code === 'auth/unauthorized-domain'
            ? 'This domain is still propagating for Google Sign-In. Open in a standalone browser tab or retry in a moment.'
            : 'Pop-up sign-in was blocked or closed. Open the app in a standalone browser tab to sign in with Google.',
      };
    }

    return {
      user: null,
      needsStandaloneTab: false,
      errorMessage:
        err instanceof Error ? err.message : 'Unable to complete Google Sign-In.',
    };
  }
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(getClientAuth());
}
