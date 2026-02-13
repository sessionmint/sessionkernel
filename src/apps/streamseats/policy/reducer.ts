import { reduceSharedSnapshot } from '@/apps/shared/policy/reducer';

import type { AppEvent, AppSnapshot } from './types';

export function reduce(snapshot: AppSnapshot, event: AppEvent): AppSnapshot {
  return reduceSharedSnapshot(snapshot, event) as AppSnapshot;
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
    case 'STREAM_URL_SET': {
      if (!snapshot.config.streamerControlsEnabled) {
        throw new Error('STREAMER_CONTROLS_DISABLED');
      }
      return;
    }
    case 'SEAT_COUNT_SET': {
      if (!snapshot.config.streamerControlsEnabled) {
        throw new Error('STREAMER_CONTROLS_DISABLED');
      }
      return;
    }
    case 'PRICING_SET': {
      if (!snapshot.config.streamerControlsEnabled) {
        throw new Error('STREAMER_CONTROLS_DISABLED');
      }
      return;
    }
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
