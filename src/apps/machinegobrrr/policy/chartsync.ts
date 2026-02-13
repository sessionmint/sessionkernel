import { buildEvent } from '@/apps/shared/policy/events';

import type { AppSnapshot, ChartSyncTickEvent } from './types';

export interface DexScreenerPairData {
  priceUsd: number;
  priceChange24h?: number | null;
  volume24hUsd?: number | null;
}

const MODES: Array<{ name: string; threshold: number }> = [
  { name: 'CHILL', threshold: 0 },
  { name: 'GROOVE', threshold: 0.2 },
  { name: 'PULSE', threshold: 0.4 },
  { name: 'RIPPER', threshold: 0.7 },
  { name: 'LUDICROUS', threshold: 0.9 },
];

export function buildChartSyncEvent(
  snapshot: AppSnapshot,
  eventId: string,
  nowMs: number,
  data: DexScreenerPairData,
): ChartSyncTickEvent {
  const priceUsd = Number(data.priceUsd);
  if (!Number.isFinite(priceUsd)) {
    throw new Error('DEXSCREEN_PRICE_MISSING');
  }

  const change = Math.abs(Number(data.priceChange24h ?? 0));
  const intensity = Math.max(0, Math.min(1, change / 10));

  let mode = MODES[0].name;
  for (const candidate of MODES) {
    if (intensity >= candidate.threshold) {
      mode = candidate.name;
    }
  }

  return buildEvent('CHARTSYNC_TICK', eventId, nowMs, {
    priceUsd,
    mode,
    intensity,
  });
}
