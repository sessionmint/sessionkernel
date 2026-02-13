import { appIdSchema } from '@/kernel/validation';
import { applyExpiryTransaction, ensureSnapshot } from '@/server/firestore';
import { jsonError, jsonNoStore } from '@/server/responses';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { appId: string } },
) {
  try {
    const appId = appIdSchema.parse(params.appId);
    const nowMs = Date.now();
    await ensureSnapshot(appId);
    const snapshot = await applyExpiryTransaction(appId, nowMs);
    return jsonNoStore(snapshot);
  } catch (error) {
    return jsonError((error as Error).message);
  }
}
