import { reduceSharedSnapshot } from '@/apps/shared/policy/reducer';
import type { AppEvent, AppSnapshot } from './types';

export function reduce(snapshot: AppSnapshot, event: AppEvent): AppSnapshot {
  const shared = reduceSharedSnapshot(snapshot, event);
  let next = { ...shared, kachingStrike: snapshot.kachingStrike } as AppSnapshot;

  if (event.type === 'SESSION_STATE_CLAIMED') {
    const metadata = event.payload.metadata;
    if (metadata && typeof metadata === 'object' && 'action' in metadata && metadata.action === 'bet') {
      if (next.kachingStrike.currentRound && next.kachingStrike.currentRound.status === 'open') {
        next = {
          ...next,
          kachingStrike: {
            ...next.kachingStrike,
            currentRound: {
              ...next.kachingStrike.currentRound,
              poolLamports: (next.kachingStrike.currentRound.poolLamports || 0) + event.payload.amountLamports,
            }
          }
        };
      }
    } else {
      const newRoundId = (next.kachingStrike.currentRound?.id ?? 0) + 1;
      next = {
        ...next,
        kachingStrike: {
          ...next.kachingStrike,
          currentRound: {
              id: newRoundId,
              poolLamports: 0,
              status: 'open',
          }
        },
      };
    }
  }

  return next;
}

export function validateEvent(snapshot: AppSnapshot, event: AppEvent): void {
  switch (event.type) {
    case 'SEAT_PURCHASED': {
      if (!snapshot.config.seatsEnabled) {
        throw new Error('SEATS_DISABLED');
      }
      if (snapshot.seats.entries.length >= snapshot.config.seatCountAllowed) {
        throw new Error('SEAT_LIMIT_REACHED');
      }
      return;
    }
    case 'SESSION_STATE_CLAIMED': {
      const cooldownEndsAtMs = snapshot.activeSessionState?.cooldownEndsAtMs;
      if (cooldownEndsAtMs && event.timestampMs < cooldownEndsAtMs) {
        throw new Error('SESSION_STATE_COOLDOWN');
      }
      return;
    }
    case 'STREAM_URL_SET':
    case 'SEAT_COUNT_SET':
    case 'PRICING_SET':
    case 'LAYOUT_MODE_SET': {
      if (!snapshot.config.streamerControlsEnabled) {
        throw new Error('STREAMER_CONTROLS_DISABLED');
      }
      return;
    }
    case 'PANEL_LEASE_PURCHASED':
    case 'KILL_STREAM':
      return;
    default:
      return;
  }
}
