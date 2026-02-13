import type { DexScreenerPairData } from './chartsync';
import { buildChartSyncEvent } from './chartsync';
import { reduce } from './reducer';
import type { AppSnapshot } from './types';

export function onTick(
  snapshot: AppSnapshot,
  nowMs: number,
  external?: { dexData?: DexScreenerPairData | null },
): { snapshot: AppSnapshot; changed: boolean } {
  if (!external?.dexData) {
    return { snapshot, changed: false };
  }

  const event = buildChartSyncEvent(snapshot, `tick-${nowMs}`, nowMs, external.dexData);
  return { snapshot: reduce(snapshot, event), changed: true };
}
