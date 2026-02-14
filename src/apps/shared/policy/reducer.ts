import type { KernelSnapshotBase, SeatEntry } from '@/kernel/types';
import type { SharedEvent, SharedSnapshot } from './types';

export function reduceSharedSnapshot(
  snapshot: SharedSnapshot,
  event: SharedEvent,
): SharedSnapshot {
  switch (event.type) {
    case 'SESSION_STATE_CLAIMED': {
      const startsAt = event.timestampMs;
      const endsAt = startsAt + snapshot.pricing.sessionStateDurationMs;
      const cooldownEndsAt = endsAt + snapshot.pricing.sessionStateCooldownMs;
      return {
        ...snapshot,
        mode: 'ACTIVE',
        activeSessionState: {
          startedAtMs: startsAt,
          endsAtMs: endsAt,
          cooldownEndsAtMs: cooldownEndsAt,
          txSig: event.payload.txSig,
          payerWallet: event.payload.payerWallet,
          currency: 'SOL',
          amountLamports: event.payload.amountLamports,
          metadata: event.payload.metadata,
        },
      };
    }
    case 'SEAT_PURCHASED': {
      const seat: SeatEntry = {
        seatId: event.eventId,
        ownerWallet: event.payload.payerWallet,
        purchasedAtMs: event.timestampMs,
        expiresAtMs: event.timestampMs + snapshot.pricing.seatDurationMs,
        txSig: event.payload.txSig,
      };
      return {
        ...snapshot,
        seats: {
          entries: [...snapshot.seats.entries, seat],
        },
      };
    }
    case 'PANEL_LEASE_PURCHASED': {
      return {
        ...snapshot,
        panelLease: {
          holderWallet: event.payload.payerWallet,
          startedAtMs: event.timestampMs,
          endsAtMs: event.timestampMs + snapshot.pricing.panelLeaseDurationMs,
          txSig: event.payload.txSig,
          currency: event.payload.currency,
          amount:
            event.payload.currency === 'SOL'
              ? String(event.payload.amountLamports ?? 0)
              : String(event.payload.tokenAmountRaw ?? ''),
        },
        activePanelId: event.payload.payerWallet,
      };
    }
    case 'STREAM_URL_SET': {
      return {
        ...snapshot,
        defaultStreamUrl: event.payload.streamUrl,
      };
    }
    case 'SEAT_COUNT_SET': {
      return {
        ...snapshot,
        config: {
          ...snapshot.config,
          seatCountAllowed: event.payload.seatCount,
        },
      };
    }
    case 'PRICING_SET': {
      return {
        ...snapshot,
        pricing: {
          ...snapshot.pricing,
          seatPriceLamports: event.payload.seatPriceLamports,
          sessionStatePriceLamports: event.payload.sessionStatePriceLamports,
          panelLeasePriceLamports: event.payload.panelLeasePriceLamports,
          panelLeaseMinstrAmountRaw: event.payload.panelLeaseMinstrAmountRaw,
        },
      };
    }
    case 'LAYOUT_MODE_SET': {
      return {
        ...snapshot,
        layoutMode: event.payload.layoutMode,
      };
    }
    case 'KILL_STREAM': {
      return {
        ...snapshot,
        mode: 'DEFAULT',
        activeSessionState: null,
      };
    }
    default:
      return snapshot as KernelSnapshotBase;
  }
}
