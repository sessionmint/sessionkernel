import type { AppId } from '@/kernel/types';
import { buildBaseSnapshot } from '@/kernel/defaults';

import type { AppSnapshot } from './types';

export const POLICY_VERSION = 'kachingornot-v0';

export function buildDefaultSnapshot(appId: AppId): AppSnapshot {
  return buildBaseSnapshot(appId, POLICY_VERSION, {
    config: {
      seatsEnabled: true,
      seatCountAllowed: 2,
      streamerControlsEnabled: true,
      arbitrationDefaults: {
        priorityTier: 0,
        weight: 0,
      },
    },
  }) as AppSnapshot;
}
