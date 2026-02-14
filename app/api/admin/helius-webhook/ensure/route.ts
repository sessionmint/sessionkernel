import { webhookEnsureRequestSchema } from '@/kernel/validation';
import { requireAdminAuth } from '@/server/auth';
import { env } from '@/server/env';
import { createWebhook, updateWebhook } from '@/server/helius';
import { jsonError, jsonNoStore } from '@/server/responses';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    requireAdminAuth(request);
    if (!env.heliusApiKey) {
      return jsonError('HELIUS_API_KEY_MISSING', 500);
    }
    if (!env.heliusWebhookAuthToken) {
      return jsonError('HELIUS_WEBHOOK_AUTH_MISSING', 500);
    }

    const body = webhookEnsureRequestSchema.parse(await request.json());
    const params = {
      webhookURL: body.callbackUrl,
      transactionTypes: ['ANY'],
      accountAddresses: body.accountAddresses,
      webhookType: 'enhanced',
      authHeader: `Bearer ${env.heliusWebhookAuthToken}`,
      encoding: 'json',
      txnStatus: 'confirmed',
    };

    const webhook = body.webhookId
      ? await updateWebhook(env.heliusApiKey, body.webhookId, params)
      : await createWebhook(env.heliusApiKey, params);

    return jsonNoStore({ webhook });
  } catch (error) {
    return jsonError((error as Error).message, 401);
  }
}
