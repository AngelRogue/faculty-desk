import fs from 'fs';
import path from 'path';

export interface ClientFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
}

function readLocalConfigFallback(): Partial<ClientFirebaseConfig> {
  try {
    const filePath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<ClientFirebaseConfig>;
    }
  } catch {
    // Ignore when running in production with runtime env vars
  }
  return {};
}

export function getRuntimeFirebaseConfig(): ClientFirebaseConfig {
  const local = process.env.FIREBASE_API_KEY ? {} : readLocalConfigFallback();
  return {
    apiKey: process.env.FIREBASE_API_KEY || local.apiKey || '',
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || local.authDomain || '',
    projectId: process.env.FIREBASE_PROJECT_ID || local.projectId || '',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || local.storageBucket || '',
    messagingSenderId:
      process.env.FIREBASE_MESSAGING_SENDER_ID || local.messagingSenderId || '',
    appId: process.env.FIREBASE_APP_ID || local.appId || '',
    firestoreDatabaseId:
      process.env.FIREBASE_DATABASE_ID || local.firestoreDatabaseId || '(default)',
  };
}
