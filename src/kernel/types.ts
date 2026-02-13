export const APP_IDS = [
  'machinegobrrr',
  'streamseats',
  'kachingornot',
  'kachingstrike',
  'onlykachings',
] as const;

export type AppId = (typeof APP_IDS)[number];

export const DEFAULT_TOKEN_MINT =
  'pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn';
export const MINSTR_MINT = '2gWujYmBCd77Sf9gg6yMSexdPrudKpvss1yV8E71pump';

export type KernelMode = 'DEFAULT' | 'ACTIVE' | 'COOLDOWN';
export type LayoutMode = 'STREAM_MAIN' | 'STATE_MAIN';

export interface ArbitrationKey {
  priorityTier: number;
  weight: number;
  timestamp: number;
  eventIdHash: string;
}

export interface KernelEventBase {
  eventId: string;
  type: string;
  timestampMs: number;
  ordering?: ArbitrationKey;
  payload?: Record<string, unknown>;
}

export interface KernelSnapshotBase {
  schemaVersion: 1;
  appId: AppId;
  policyVersion: string;
  revision: number;
  mode: KernelMode;
  layoutMode: LayoutMode;
  activePanelId: string | null;
  custodianWallet: string | null;
  defaultStreamUrl: string | null;
  defaultTokenMint: string;
  pricing: Record<string, unknown>;
  config: Record<string, unknown>;
  seats: {
    entries: unknown[];
  };
  activeSessionState: null | {
    startedAtMs: number;
    endsAtMs: number;
    cooldownEndsAtMs?: number;
    txSig?: string | null;
  };
}

export interface KernelPolicy<S extends KernelSnapshotBase, E extends KernelEventBase> {
  policyVersion: string;
  initialSnapshot(appId: AppId): S;
  reduce(snapshot: S, event: E): S;
}

export interface KernelMutationInput<E extends KernelEventBase = KernelEventBase> {
  appId: AppId;
  nowMs: number;
  event: E;
  txSig?: string | null;
}