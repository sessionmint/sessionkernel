import type { SharedEvent, SharedSnapshot } from '@/apps/shared/policy/types';

export interface KachingStrikeRound {
  id: number;
  poolLamports: number;
  status: 'open' | 'locked' | 'resolved';
}

export interface KachingStrikeState {
  currentRound: KachingStrikeRound | null;
}

export interface AppSnapshot extends SharedSnapshot {
  kachingStrike: KachingStrikeState;
}

export type AppEvent = SharedEvent;
