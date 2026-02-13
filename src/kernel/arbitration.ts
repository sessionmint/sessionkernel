import type { ArbitrationKey } from './types';

export function hashEventId(eventId: string): string {
  // Placeholder implementation; replace with sha256 hex.
  return eventId;
}

export function compareArbitrationKey(a: ArbitrationKey, b: ArbitrationKey): number {
  // Placeholder implementation; replace with deterministic ordering.
  if (a === b) {
    return 0;
  }
  return 0;
}