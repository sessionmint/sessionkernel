import { createHash } from 'crypto';

import type { ArbitrationKey, KernelSnapshotBase } from './types';

export function hashEventId(eventId: string): string {
  return createHash('sha256').update(eventId).digest('hex');
}

export function compareArbitrationKey(a: ArbitrationKey, b: ArbitrationKey): number {
  if (a.priorityTier !== b.priorityTier) {
    return b.priorityTier - a.priorityTier;
  }
  if (a.weight !== b.weight) {
    return b.weight - a.weight;
  }
  if (a.timestamp !== b.timestamp) {
    return a.timestamp - b.timestamp;
  }
  if (a.eventIdHash === b.eventIdHash) {
    return 0;
  }
  return a.eventIdHash < b.eventIdHash ? -1 : 1;
}

export function buildOrdering(
  snapshot: KernelSnapshotBase,
  eventId: string,
  timestamp: number,
): ArbitrationKey {
  const defaults = snapshot.config.arbitrationDefaults ?? { priorityTier: 0, weight: 0 };
  return {
    priorityTier: defaults.priorityTier,
    weight: defaults.weight,
    timestamp,
    eventIdHash: hashEventId(eventId),
  };
}
