import { getApps, initializeApp } from 'firebase/app';

export function getClientApp() {
  if (getApps().length === 0) {
    return initializeApp();
  }

  return getApps()[0];
}