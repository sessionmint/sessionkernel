import type { AppId } from '@/kernel/types';
import { buildBaseSnapshot } from '@/kernel/defaults';

import type { AppSnapshot } from './types';

export const POLICY_VERSION = 'kachingstrike-v0';

export function buildDefaultSnapshot(appId: AppId): AppSnapshot {
  return buildBaseSnapshot(appId, POLICY_VERSION, {
    config: {
      seatsEnabled: true,
      seatCountAllowed: 4,
      streamerControlsEnabled: true,
      arbitrationDefaults: {
        priorityTier: 0,
        weight: 0,
      },
    },
    // @ts-expect-error - extending base snapshot
    kachingStrike: {
      roundId: 1,
      strikes: 0,
      lastStrikeMs: null,
    },
  }) as unknown as AppSnapshot;
}
