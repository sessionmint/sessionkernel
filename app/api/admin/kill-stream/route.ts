import { buildEvent } from '@/apps/shared/policy/events';
import { appIdSchema } from '@/kernel/validation';
import { requireAdminAuth } from '@/server/auth';
import { applyKernelMutationTransaction } from '@/server/firestore';
import { createEventId } from '@/server/ids';
import { jsonError, jsonNoStore } from '@/server/responses';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    requireAdminAuth(request);
    const body = await request.json();
    const appId = appIdSchema.parse(body?.appId);
    const nowMs = Date.now();

    const event = buildEvent('KILL_STREAM', createEventId(), nowMs, {
      reason: body?.reason ?? null,
    });

    const result = await applyKernelMutationTransaction({
      appId,
      nowMs,
      event,
      writeEvent: true,
    });

    return jsonNoStore({ snapshot: result.snapshot });
  } catch (error) {
    return jsonError((error as Error).message, 401);
  }
}
