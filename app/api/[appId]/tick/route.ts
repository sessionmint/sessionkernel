import { appIdSchema } from '@/kernel/validation';
import { fetchDexScreenerTokenData } from '@/server/dexscreener';
import { applyTickTransaction, getSnapshot } from '@/server/firestore';
import { requireCronAuth } from '@/server/auth';
import { jsonError, jsonNoStore } from '@/server/responses';

export async function POST(
  request: Request,
  { params }: { params: { appId: string } },
) {
  try {
    requireCronAuth(request);
    const appId = appIdSchema.parse(params.appId);
    const nowMs = Date.now();

    let external: { dexData?: Awaited<ReturnType<typeof fetchDexScreenerTokenData>> } | undefined;

    if (appId === 'machinegobrrr') {
      const snapshot = await getSnapshot(appId);
      const dexData = await fetchDexScreenerTokenData(snapshot.defaultTokenMint);
      external = { dexData };
    }

    const result = await applyTickTransaction({ appId, nowMs, external });
    return jsonNoStore({ snapshot: result.snapshot, effects: result.effects ?? null });
  } catch (error) {
    return jsonError((error as Error).message, 401);
  }
}
