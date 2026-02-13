import {
  DEFAULT_TOKEN_MINT,
  type AppId,
  type KernelConfig,
  type KernelPricing,
  type KernelSnapshotBase,
} from './types';

export const DEFAULT_SEAT_DURATION_MS = 60 * 60 * 1000;
export const DEFAULT_SESSION_STATE_DURATION_MS = 10 * 60 * 1000;
export const DEFAULT_SESSION_STATE_COOLDOWN_MS = 60 * 1000;
export const DEFAULT_PANEL_LEASE_DURATION_MS = 60 * 60 * 1000;

export const DEFAULT_PRICING: KernelPricing = {
  seatPriceLamports: 100_000_000,
  seatDurationMs: DEFAULT_SEAT_DURATION_MS,
  sessionStatePriceLamports: 200_000_000,
  sessionStateDurationMs: DEFAULT_SESSION_STATE_DURATION_MS,
  sessionStateCooldownMs: DEFAULT_SESSION_STATE_COOLDOWN_MS,
  panelLeasePriceLamports: 500_000_000,
  panelLeaseDurationMs: DEFAULT_PANEL_LEASE_DURATION_MS,
  panelLeaseMinstrAmountRaw: '1000000000',
};

export const DEFAULT_CONFIG: KernelConfig = {
  seatsEnabled: true,
  seatCountAllowed: 1,
  streamerControlsEnabled: true,
  arbitrationDefaults: {
    priorityTier: 0,
    weight: 0,
  },
};

export function buildBaseSnapshot(
  appId: AppId,
  policyVersion: string,
  overrides?: Partial<KernelSnapshotBase> & {
    pricing?: Partial<KernelPricing>;
    config?: Partial<KernelConfig>;
  },
): KernelSnapshotBase {
  return {
    schemaVersion: 1,
    appId,
    policyVersion,
    revision: 0,
    mode: 'DEFAULT',
    layoutMode: 'STREAM_MAIN',
    activePanelId: null,
    custodianWallet: null,
    defaultStreamUrl: null,
    defaultTokenMint: DEFAULT_TOKEN_MINT,
    pricing: {
      ...DEFAULT_PRICING,
      ...(overrides?.pricing ?? {}),
    },
    config: {
      ...DEFAULT_CONFIG,
      ...(overrides?.config ?? {}),
    },
    seats: {
      entries: [],
    },
    activeSessionState: null,
    panelLease: null,
    ...(overrides ?? {}),
  };
}
