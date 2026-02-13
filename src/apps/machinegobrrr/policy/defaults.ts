import type { AppId } from '@/kernel/types';
import { buildBaseSnapshot } from '@/kernel/defaults';

import type { AppSnapshot } from './types';

export const POLICY_VERSION = 'machinegobrrr-v0';

export function buildDefaultSnapshot(appId: AppId): AppSnapshot {
  return buildBaseSnapshot(appId, POLICY_VERSION, {
    config: {
      seatsEnabled: false,
      seatCountAllowed: 0,
      streamerControlsEnabled: true,
    },
    chartSync: {
      lastTickMs: null,
      lastPriceUsd: null,
      lastMode: null,
      lastIntensity: null,
    },
  }) as AppSnapshot;
}
