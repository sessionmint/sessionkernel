import { requireAdminAuth } from '@/server/auth';
import { jsonError, jsonNoStore } from '@/server/responses';
import { sendAutoblowCommand, isAutoblowEnabled } from '@/server/autoblow';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    requireAdminAuth(request);
    if (!isAutoblowEnabled()) {
      return jsonError('AUTOBLOW_DISABLED', 403);
    }
    const result = await sendAutoblowCommand({ mode: 'START', intensity: 1 });
    return jsonNoStore({ ok: result.ok });
  } catch (error) {
    return jsonError((error as Error).message, 401);
  }
}
