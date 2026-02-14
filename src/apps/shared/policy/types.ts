import type { Currency, KernelEventBase, KernelSnapshotBase, LayoutMode } from '@/kernel/types';

export type SessionStateClaimedEvent = KernelEventBase<
  'SESSION_STATE_CLAIMED',
  {
    txSig: string;
    payerWallet: string;
    amountLamports: number;
    metadata?: Record<string, unknown> | null;
  }
>;

export type SeatPurchasedEvent = KernelEventBase<
  'SEAT_PURCHASED',
  {
    txSig: string;
    payerWallet: string;
    amountLamports: number;
  }
>;

export type PanelLeasePurchasedEvent = KernelEventBase<
  'PANEL_LEASE_PURCHASED',
  {
    txSig: string;
    payerWallet: string;
    currency: Currency;
    amountLamports?: number | null;
    tokenAmountRaw?: string | null;
  }
>;

export type StreamUrlSetEvent = KernelEventBase<
  'STREAM_URL_SET',
  {
    streamUrl: string;
  }
>;

export type SeatCountSetEvent = KernelEventBase<
  'SEAT_COUNT_SET',
  {
    seatCount: number;
  }
>;

export type PricingSetEvent = KernelEventBase<
  'PRICING_SET',
  {
    seatPriceLamports: number;
    sessionStatePriceLamports: number;
    panelLeasePriceLamports: number;
    panelLeaseMinstrAmountRaw: string;
  }
>;

export type LayoutModeSetEvent = KernelEventBase<
  'LAYOUT_MODE_SET',
  {
    layoutMode: LayoutMode;
  }
>;

export type KillStreamEvent = KernelEventBase<
  'KILL_STREAM',
  {
    reason?: string | null;
  }
>;

export type SharedEvent =
  | SessionStateClaimedEvent
  | SeatPurchasedEvent
  | PanelLeasePurchasedEvent
  | StreamUrlSetEvent
  | SeatCountSetEvent
  | PricingSetEvent
  | LayoutModeSetEvent
  | KillStreamEvent;

export type SharedSnapshot = KernelSnapshotBase;
