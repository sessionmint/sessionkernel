import type { KernelSnapshotBase } from './types';
import type { PaymentSummary, PaymentMatch } from './payment';
import { findMinstrTransfer, findNativeTransfer } from './payment';

export type InferredPaymentAction =
  | { type: 'SESSION_STATE_CLAIM'; match: PaymentMatch }
  | { type: 'SEAT_PURCHASED'; match: PaymentMatch }
  | { type: 'PANEL_LEASE_PURCHASED'; match: PaymentMatch };

export function inferPaymentAction(
  snapshot: KernelSnapshotBase,
  summary: PaymentSummary,
): InferredPaymentAction | null {
  if (!snapshot.custodianWallet) {
    return null;
  }

  const minstrMatch = findMinstrTransfer(
    summary,
    snapshot.custodianWallet,
    snapshot.pricing.panelLeaseMinstrAmountRaw,
  );
  if (minstrMatch) {
    return { type: 'PANEL_LEASE_PURCHASED', match: minstrMatch };
  }

  const solSession = findNativeTransfer(
    summary,
    snapshot.custodianWallet,
    snapshot.pricing.sessionStatePriceLamports,
  );
  if (solSession && snapshot.mode !== 'ACTIVE') {
    return { type: 'SESSION_STATE_CLAIM', match: solSession };
  }

  const solSeat = findNativeTransfer(
    summary,
    snapshot.custodianWallet,
    snapshot.pricing.seatPriceLamports,
  );
  if (solSeat && snapshot.config.seatsEnabled) {
    return { type: 'SEAT_PURCHASED', match: solSeat };
  }

  const solPanel = findNativeTransfer(
    summary,
    snapshot.custodianWallet,
    snapshot.pricing.panelLeasePriceLamports,
  );
  if (solPanel) {
    return { type: 'PANEL_LEASE_PURCHASED', match: solPanel };
  }

  return null;
}
