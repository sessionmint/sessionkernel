import { reduceSharedSnapshot } from '@/apps/shared/policy/reducer';

import type { AppEvent, AppSnapshot } from './types';

export function reduce(snapshot: AppSnapshot, event: AppEvent): AppSnapshot {
  const shared = reduceSharedSnapshot(snapshot, event);
  let next = { ...shared, onlyKachings: snapshot.onlyKachings } as AppSnapshot;

  if (event.type === 'SESSION_STATE_CLAIMED') {
    // Reset missed counter on successful claim (Activity)
    next = {
      ...next,
      onlyKachings: {
        ...next.onlyKachings,
        missedKachings: 0,
      },
    };
  }

  // Logic for increasing missed kachings would typically be in a tick or timeout
  // For MVP, we'll leave it as is, or maybe increment on KILL_STREAM if we want to penalize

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
