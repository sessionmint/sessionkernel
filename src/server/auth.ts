import { env } from './env';

export function requireAdminAuth(request: Request): void {
  const auth = request.headers.get('authorization') ?? '';
  const expected = `Bearer ${env.adminApiKey}`;
  if (!env.adminApiKey || auth !== expected) {
    throw new Error('ADMIN_AUTH_REQUIRED');
  }
}

export function requireCronAuth(request: Request): void {
  const auth = request.headers.get('authorization') ?? '';
  const expected = `Bearer ${env.cronSecret}`;
  if (!env.cronSecret || auth !== expected) {
    throw new Error('CRON_AUTH_REQUIRED');
  }
}

export function requireHeliusWebhookAuth(request: Request): void {
  const auth = request.headers.get('authorization') ?? '';
  const expected = `Bearer ${env.heliusWebhookAuthToken}`;
  if (!env.heliusWebhookAuthToken || auth !== expected) {
    throw new Error('HELIUS_WEBHOOK_AUTH_REQUIRED');
  }
}
