import type { KernelEventBase, KernelSnapshotBase } from '@/kernel/types';
import type { KillStreamEvent } from '@/apps/shared/policy/types';

export interface ChartSyncState {
  lastTickMs: number | null;
  lastPriceUsd: number | null;
  lastMode: string | null;
  lastIntensity: number | null;
}

export interface AppSnapshot extends KernelSnapshotBase {
  chartSync: ChartSyncState;
}

export type ChartSyncTickEvent = KernelEventBase<
  'CHARTSYNC_TICK',
  {
    priceUsd: number;
    mode: string;
    intensity: number;
  }
>;

export type AppEvent = ChartSyncTickEvent | KillStreamEvent;
