import { appIdSchema } from '@/kernel/validation';
import { applyExpiryTransaction, ensureSnapshot } from '@/server/firestore';
import { jsonError, jsonNoStore } from '@/server/responses';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ appId: string }> },
) {
  try {
    const { appId: rawAppId } = await params;
    const appId = appIdSchema.parse(rawAppId);
    const nowMs = Date.now();
    await ensureSnapshot(appId);
    const snapshot = await applyExpiryTransaction(appId, nowMs);
    return jsonNoStore(snapshot);
  } catch (error) {
    return jsonError((error as Error).message);
  }
}
