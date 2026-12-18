import { initializeApp, getApps, getApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

function getAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp({
    credential: applicationDefault(),
    projectId: firebaseConfig.projectId,
  });
}

export function getAdminFirestore() {
  const adminApp = getAdminApp();
  return getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
}

export function getAdminAuth() {
  const adminApp = getAdminApp();
  return getAuth(adminApp);
}
