import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';

const fallbackConfig = {
  apiKey: 'AIzaSyCMLyy69MbCxLcz53S55kIeA6ibLSeqtvU',
  authDomain: 'sessionkernel.firebaseapp.com',
  projectId: 'sessionkernel',
  storageBucket: 'sessionkernel.firebasestorage.app',
  messagingSenderId: '832981712371',
  appId: '1:832981712371:web:5bb6dd7c2872509e836686',
};

function initFromDefaults(): FirebaseApp | null {
  try {
    return initializeApp();
  } catch {
    return null;
  }
}

export function getClientApp(): FirebaseApp {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const app = initFromDefaults();
  if (app) {
    return app;
  }

  return initializeApp(fallbackConfig);
}
