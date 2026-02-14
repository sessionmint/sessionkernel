import { buildEvent } from '@/apps/shared/policy/events';
import { verifySolPayment } from '@/kernel/payment';
import { appIdSchema, claimRequestSchema } from '@/kernel/validation';
import { getSnapshot, applyKernelMutationTransaction } from '@/server/firestore';
import { createEventId } from '@/server/ids';
import { env } from '@/server/env';
import { getConfirmedPaymentSummary } from '@/server/payment';
import { jsonError, jsonNoStore } from '@/server/responses';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ appId: string }> },
) {
  try {
    const { appId: rawAppId } = await params;
    const appId = appIdSchema.parse(rawAppId);
    const body = claimRequestSchema.parse(await request.json());
    const nowMs = Date.now();

    if (!env.heliusApiKey) {
      return jsonError('HELIUS_API_KEY_MISSING', 500);
    }

    const snapshot = await getSnapshot(appId);
    const summary = await getConfirmedPaymentSummary(body.txSig, env.heliusApiKey);
    const match = verifySolPayment(
      snapshot,
      summary,
      snapshot.pricing.sessionStatePriceLamports,
    );

    const event = buildEvent('SESSION_STATE_CLAIMED', createEventId(), nowMs, {
      txSig: body.txSig,
      payerWallet: match.payerWallet,
      amountLamports: match.amountLamports ?? snapshot.pricing.sessionStatePriceLamports,
      metadata: body.metadata,
    });

    const result = await applyKernelMutationTransaction({
      appId,
      nowMs,
      event,
      txSig: body.txSig,
      ledger: {
        action: 'SESSION_STATE_CLAIM',
        payerWallet: match.payerWallet,
        currency: 'SOL',
        amountLamports: match.amountLamports ?? snapshot.pricing.sessionStatePriceLamports,
      },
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
