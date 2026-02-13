import type { AppEvent, AppSnapshot } from './types';

export function reduce(snapshot: AppSnapshot, event: AppEvent): AppSnapshot {
  switch (event.type) {
    case 'CHARTSYNC_TICK':
      return {
        ...snapshot,
        chartSync: {
          lastTickMs: event.timestampMs,
          lastPriceUsd: event.payload.priceUsd,
          lastMode: event.payload.mode,
          lastIntensity: event.payload.intensity,
        },
      };
    case 'KILL_STREAM':
      return {
        ...snapshot,
        mode: 'DEFAULT',
        activeSessionState: null,
      };
    default:
      return snapshot;
  }
}

export function validateEvent(snapshot: AppSnapshot, event: AppEvent): void {
  switch (event.type) {
    case 'CHARTSYNC_TICK':
    case 'KILL_STREAM':
      return;
    default:
      if (snapshot.config.seatsEnabled) {
        throw new Error('SEATS_NOT_ALLOWED');
      }
  }
}
