export const env = {
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? '',
  adminApiKey: process.env.ADMIN_API_KEY ?? '',
  cronSecret: process.env.CRON_SECRET ?? '',
  adminWallet: process.env.ADMIN_WALLET ?? '',
  heliusApiKey: process.env.HELIUS_API_KEY ?? '',
  heliusWebhookAuthToken: process.env.HELIUS_WEBHOOK_AUTH_TOKEN ?? '',
  nextPublicAppUrl: process.env.NEXT_PUBLIC_APP_URL ?? '',
  nextPublicPhantomAppId: process.env.NEXT_PUBLIC_PHANTOM_APP_ID ?? '',
  nextPublicDefaultTokenMint: process.env.NEXT_PUBLIC_DEFAULT_TOKEN_MINT ?? '',
  nextPublicMinstrMint: process.env.NEXT_PUBLIC_MINSTR_MINT ?? '',
  autoblowEnabled: process.env.AUTOBLOW_ENABLED ?? 'false',
  autoblowDeviceToken: process.env.AUTOBLOW_DEVICE_TOKEN ?? '',
};