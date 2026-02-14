import type { SharedEvent, SharedSnapshot } from '@/apps/shared/policy/types';

export interface OnlyKachingsState {
  missedKachings: number;
  maxMissed: number;
}

export interface AppSnapshot extends SharedSnapshot {
  onlyKachings: OnlyKachingsState;
}

export type AppEvent = SharedEvent;
