import { appIdSchema, nonceRequestSchema } from '@/kernel/validation';
import { createEventId } from '@/server/ids';
import { jsonError, jsonNoStore } from '@/server/responses';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ appId: string }> },
) {
  try {
    const { appId: rawAppId } = await params;
    const appId = appIdSchema.parse(rawAppId);
    const body = nonceRequestSchema.parse(await request.json());
    const nonce = createEventId();
    const expiresAtMs = Date.now() + 5 * 60 * 1000;
    const message = `SessionMint ${appId} ${body.action} ${body.payloadHash} nonce ${nonce} exp ${expiresAtMs}`;
    return jsonNoStore({ nonce, message, expiresAtMs });
  } catch (error) {
    return jsonError((error as Error).message);
  }
}
