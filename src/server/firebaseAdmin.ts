import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

export function getAdminApp() {
  if (getApps().length === 0) {
    return initializeApp();
  }

  return getApps()[0];
}

export function getAdminFirestore() {
  const app = getAdminApp();
  return getFirestore(app);
}
