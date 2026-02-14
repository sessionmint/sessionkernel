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
export type Currency = 'SOL' | 'MINSTR';

export interface ArbitrationKey {
  priorityTier: number;
  weight: number;
  timestamp: number;
  eventIdHash: string;
}

export interface KernelEventBase<T extends string = string, P = unknown> {
  eventId: string;
  type: T;
  timestampMs: number;
  ordering?: ArbitrationKey;
  payload: P;
  actorWallet?: string | null;
}

export interface SeatEntry {
  seatId: string;
  ownerWallet: string;
  purchasedAtMs: number;
  expiresAtMs: number;
  txSig?: string | null;
}

export interface SessionState {
  startedAtMs: number;
  endsAtMs: number;
  cooldownEndsAtMs?: number;
  txSig?: string | null;
  payerWallet?: string | null;
  currency?: Currency | null;
  amountLamports?: number | null;
  metadata?: Record<string, unknown> | null;
}

export interface PanelLease {
  holderWallet: string;
  startedAtMs: number;
  endsAtMs: number;
  txSig?: string | null;
  currency: Currency;
  amount: string;
}

export interface KernelPricing {
  seatPriceLamports: number;
  seatDurationMs: number;
  sessionStatePriceLamports: number;
  sessionStateDurationMs: number;
  sessionStateCooldownMs: number;
  panelLeasePriceLamports: number;
  panelLeaseDurationMs: number;
  panelLeaseMinstrAmountRaw: string;
}

export interface KernelConfig {
  seatsEnabled: boolean;
  seatCountAllowed: number;
  streamerControlsEnabled: boolean;
  arbitrationDefaults: {
    priorityTier: number;
    weight: number;
  };
}

export interface KernelSnapshotBase<
  Pricing extends KernelPricing = KernelPricing,
  Config extends KernelConfig = KernelConfig,
> {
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
  pricing: Pricing;
  config: Config;
  seats: {
    entries: SeatEntry[];
  };
  activeSessionState: SessionState | null;
  panelLease: PanelLease | null;
}

export interface KernelPolicy<
  S extends KernelSnapshotBase,
  E extends KernelEventBase,
> {
  policyVersion: string;
  initialSnapshot(appId: AppId): S;
  reduce(snapshot: S, event: E): S;
  validateEvent?: (snapshot: S, event: E) => void;
  applyExpiry?: (snapshot: S, nowMs: number) => { snapshot: S; changed: boolean };
  onTick?: (
    snapshot: S,
    nowMs: number,
    external?: unknown,
  ) => { snapshot: S; changed: boolean; effects?: unknown[] };
}

export interface KernelMutationInput<E extends KernelEventBase = KernelEventBase> {
  appId: AppId;
  nowMs: number;
  event: E;
  txSig?: string | null;
  ledger?: KernelTransactionLedgerInput | null;
  writeEvent?: boolean;
}

export interface KernelTransactionLedgerInput {
  action: string;
  payerWallet?: string | null;
  currency?: Currency | null;
  amountLamports?: number | null;
  tokenAmountRaw?: string | null;
  metadata?: Record<string, unknown>;
}

export interface KernelTransactionLedgerRecord extends KernelTransactionLedgerInput {
  txSig: string;
  appId: AppId;
  eventId: string;
  createdAtMs: number;
  status: 'APPLIED' | 'REJECTED';
}
