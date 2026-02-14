import { buildEvent } from '@/apps/shared/policy/events';
import { normalizeStreamUrl } from '@/apps/shared/policy/stream';
import { requirePanelLease } from '@/kernel/panel';
import { appIdSchema, panelSignedRequestSchema } from '@/kernel/validation';
import { env } from '@/server/env';
import { applyKernelMutationTransaction, getSnapshot } from '@/server/firestore';
import { createEventId } from '@/server/ids';
import { jsonError, jsonNoStore } from '@/server/responses';
import { sha256Hex } from '@/server/crypto';
import { verifyMessageSignature } from '@/server/signature';

function parseExpiry(message: string): number | null {
  const match = message.match(/exp (\d+)/);
  if (!match) {
    return null;
  }
  return Number(match[1]);
}

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ appId: string }> },
) {
  try {
    const { appId: rawAppId } = await params;
    const appId = appIdSchema.parse(rawAppId);
    const body = panelSignedRequestSchema.parse(await request.json());
    const nowMs = Date.now();

    const payloadHash = sha256Hex(JSON.stringify(body.request));
    if (!body.message.includes(payloadHash)) {
      return jsonError('PAYLOAD_HASH_MISMATCH', 401);
    }

    const exp = parseExpiry(body.message);
    if (exp && nowMs > exp) {
      return jsonError('SIGNED_MESSAGE_EXPIRED', 401);
    }

    if (!verifyMessageSignature(body.message, body.signature, body.wallet)) {
      return jsonError('SIGNATURE_INVALID', 401);
    }

    const snapshot = await getSnapshot(appId);
    requirePanelLease(snapshot, body.wallet, nowMs);

    let event;
    switch (body.request.action) {
      case 'SET_STREAM_URL': {
        if (!env.nextPublicAppUrl) {
          return jsonError('NEXT_PUBLIC_APP_URL_MISSING', 500);
        }
        const normalized = normalizeStreamUrl(
          body.request.payload.streamUrl,
          env.nextPublicAppUrl,
        );
        event = buildEvent('STREAM_URL_SET', createEventId(), nowMs, {
          streamUrl: normalized,
        }, body.wallet);
        break;
      }
      case 'SET_SEAT_COUNT': {
        event = buildEvent('SEAT_COUNT_SET', createEventId(), nowMs, {
          seatCount: body.request.payload.seatCount,
        }, body.wallet);
        break;
      }
      case 'SET_PRICING': {
        event = buildEvent('PRICING_SET', createEventId(), nowMs, {
          seatPriceLamports: body.request.payload.seatPriceLamports,
          sessionStatePriceLamports: body.request.payload.sessionStatePriceLamports,
          panelLeasePriceLamports: body.request.payload.panelLeasePriceLamports,
          panelLeaseMinstrAmountRaw: body.request.payload.panelLeaseMinstrAmountRaw,
        }, body.wallet);
        break;
      }
      case 'SET_LAYOUT_MODE': {
        event = buildEvent('LAYOUT_MODE_SET', createEventId(), nowMs, {
          layoutMode: body.request.payload.layoutMode,
        }, body.wallet);
        break;
      }
      default:
        return jsonError('PANEL_ACTION_UNSUPPORTED', 400);
    }

    const result = await applyKernelMutationTransaction({
      appId,
      nowMs,
      event,
      writeEvent: true,
    });

    return jsonNoStore({
      snapshot: result.snapshot,
      applied: result.applied,
      duplicate: result.duplicate,
    });
  } catch (error) {
    return jsonError((error as Error).message);
  }
}
