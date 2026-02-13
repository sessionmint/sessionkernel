import type { AppEvent, AppSnapshot } from './types';

export function reduce(snapshot: AppSnapshot, _event: AppEvent): AppSnapshot {
  return snapshot;
}