import type { AppId } from '@/kernel/types';
import { buildBaseSnapshot } from '@/kernel/defaults';

import type { AppSnapshot } from './types';

export const POLICY_VERSION = 'onlykachings-v0';

export function buildDefaultSnapshot(appId: AppId): AppSnapshot {
  return buildBaseSnapshot(appId, POLICY_VERSION, {
    config: {
      seatsEnabled: true,
      seatCountAllowed: 1,
      streamerControlsEnabled: true,
      arbitrationDefaults: {
        priorityTier: 0,
        weight: 0,
      },
    },
    // @ts-expect-error - extending base snapshot
    onlyKachings: {
      missedKachings: 0,
      maxMissed: 3,
    },
  }) as unknown as AppSnapshot;
}
