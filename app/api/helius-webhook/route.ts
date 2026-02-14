import { buildEvent } from '@/apps/shared/policy/events';
import { inferPaymentAction } from '@/kernel/infer';
import { appIdSchema } from '@/kernel/validation';
import { requireHeliusWebhookAuth } from '@/server/auth';
import { env } from '@/server/env';
import { applyKernelMutationTransaction, getSnapshot } from '@/server/firestore';
import { createEventId } from '@/server/ids';
import { jsonError, jsonNoStore } from '@/server/responses';
import { fetchSignatureStatus } from '@/server/helius';
import { mapEnhancedTransaction } from '@/server/payment';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    requireHeliusWebhookAuth(request);

    if (!env.heliusApiKey) {
      return jsonError('HELIUS_API_KEY_MISSING', 500);
    }

    const url = new URL(request.url);
    const appIdParam = url.searchParams.get('appId');
    const appId = appIdSchema.parse(appIdParam);

    const payload = await request.json();
    const transactions = Array.isArray(payload) ? payload : payload?.transactions ?? [];

    if (!Array.isArray(transactions) || transactions.length === 0) {
      return jsonNoStore({ ok: true, applied: 0 });
    }

    let applied = 0;

    for (const tx of transactions) {
      if (!tx?.signature) {
        continue;
      }
      const status = await fetchSignatureStatus(tx.signature, env.heliusApiKey);
      if (!status) {
        continue;
      }

      const summary = mapEnhancedTransaction(tx);
      const snapshot = await getSnapshot(appId);
      const inferred = inferPaymentAction(snapshot, summary);
      if (!inferred) {
        continue;
      }

      const nowMs = Date.now();
      let event;
      let ledger;

      if (inferred.type === 'SESSION_STATE_CLAIM') {
        event = buildEvent('SESSION_STATE_CLAIMED', createEventId(), nowMs, {
          txSig: summary.signature,
          payerWallet: inferred.match.payerWallet,
          amountLamports:
            inferred.match.amountLamports ?? snapshot.pricing.sessionStatePriceLamports,
          metadata: null,
        });
        ledger = {
          action: 'SESSION_STATE_CLAIM',
          payerWallet: inferred.match.payerWallet,
          currency: 'SOL' as const,
          amountLamports: inferred.match.amountLamports ?? snapshot.pricing.sessionStatePriceLamports,
        };
      } else if (inferred.type === 'SEAT_PURCHASED') {
        event = buildEvent('SEAT_PURCHASED', createEventId(), nowMs, {
          txSig: summary.signature,
          payerWallet: inferred.match.payerWallet,
          amountLamports: inferred.match.amountLamports ?? snapshot.pricing.seatPriceLamports,
        });
        ledger = {
          action: 'SEAT_PURCHASED',
          payerWallet: inferred.match.payerWallet,
          currency: 'SOL' as const,
          amountLamports: inferred.match.amountLamports ?? snapshot.pricing.seatPriceLamports,
        };
      } else {
        event = buildEvent('PANEL_LEASE_PURCHASED', createEventId(), nowMs, {
          txSig: summary.signature,
          payerWallet: inferred.match.payerWallet,
          currency: inferred.match.currency,
          amountLamports: inferred.match.amountLamports ?? null,
          tokenAmountRaw: inferred.match.tokenAmountRaw ?? null,
        });
        ledger = {
          action: 'PANEL_LEASE_PURCHASED',
          payerWallet: inferred.match.payerWallet,
          currency: inferred.match.currency,
          amountLamports: inferred.match.amountLamports ?? null,
          tokenAmountRaw: inferred.match.tokenAmountRaw ?? null,
        };
      }

      const result = await applyKernelMutationTransaction({
        appId,
        nowMs,
        event,
        txSig: summary.signature,
        ledger,
        writeEvent: true,
      });

      if (result.applied) {
        applied += 1;
      }
    }

    return jsonNoStore({ ok: true, applied });
  } catch (error) {
    return jsonError((error as Error).message, 401);
  }
}
