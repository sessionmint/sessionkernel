import type { AppId } from '@/kernel/types';
import { DEFAULT_TOKEN_MINT } from '@/kernel/types';

import type { AppSnapshot } from './types';

export const POLICY_VERSION = 'kachingstrike-v0';

export function buildDefaultSnapshot(appId: AppId): AppSnapshot {
  return {
    schemaVersion: 1,
    appId,
    policyVersion: POLICY_VERSION,
    revision: 0,
    mode: 'DEFAULT',
    layoutMode: 'STREAM_MAIN',
    activePanelId: null,
    custodianWallet: null,
    defaultStreamUrl: null,
    defaultTokenMint: DEFAULT_TOKEN_MINT,
    pricing: {},
    config: {},
    seats: {
      entries: [],
    },
    activeSessionState: null,
  };
}