import { buildEvent } from '@/apps/shared/policy/events';
import { verifyMinstrPayment, verifySolPayment } from '@/kernel/payment';
import { appIdSchema, panelBuyRequestSchema } from '@/kernel/validation';
import { applyKernelMutationTransaction, getSnapshot } from '@/server/firestore';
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
    const body = panelBuyRequestSchema.parse(await request.json());
    const nowMs = Date.now();

    if (!env.heliusApiKey) {
      return jsonError('HELIUS_API_KEY_MISSING', 500);
    }

    const snapshot = await getSnapshot(appId);
    const summary = await getConfirmedPaymentSummary(body.txSig, env.heliusApiKey);

    const match =
      body.currency === 'MINSTR'
        ? verifyMinstrPayment(
            snapshot,
            summary,
            snapshot.pricing.panelLeaseMinstrAmountRaw,
          )
        : verifySolPayment(
            snapshot,
            summary,
            snapshot.pricing.panelLeasePriceLamports,
          );

    const event = buildEvent('PANEL_LEASE_PURCHASED', createEventId(), nowMs, {
      txSig: body.txSig,
      payerWallet: match.payerWallet,
      currency: body.currency,
      amountLamports: match.amountLamports ?? null,
      tokenAmountRaw: match.tokenAmountRaw ?? null,
    });

    const result = await applyKernelMutationTransaction({
      appId,
      nowMs,
      event,
      txSig: body.txSig,
      ledger: {
        action: 'PANEL_LEASE_PURCHASED',
        payerWallet: match.payerWallet,
        currency: body.currency,
        amountLamports: match.amountLamports ?? null,
        tokenAmountRaw: match.tokenAmountRaw ?? null,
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
