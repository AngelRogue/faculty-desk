import { initializeApp, getApps, getApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getRuntimeFirebaseConfig } from '@/lib/firebase-config.server';

function getAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }
  const { projectId } = getRuntimeFirebaseConfig();
  return initializeApp({
    credential: applicationDefault(),
    projectId,
  });
}

export function getAdminFirestore() {
  const adminApp = getAdminApp();
  const { firestoreDatabaseId } = getRuntimeFirebaseConfig();
  return getFirestore(adminApp, firestoreDatabaseId);
}

export function getAdminAuth() {
  const adminApp = getAdminApp();
  return getAuth(adminApp);
}
