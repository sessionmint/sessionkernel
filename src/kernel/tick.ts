import type { KernelEventBase, KernelPolicy, KernelSnapshotBase } from './types';
import { applyExpiryWithPolicy } from './expiry';

export function applyTickWithPolicy<
  S extends KernelSnapshotBase,
  E extends KernelEventBase,
>(
  policy: KernelPolicy<S, E>,
  snapshot: S,
  nowMs: number,
  external?: unknown,
): { snapshot: S; changed: boolean; effects?: unknown[] } {
  let { snapshot: next, changed } = applyExpiryWithPolicy(policy, snapshot, nowMs);

  if (policy.onTick) {
    const res = policy.onTick(next, nowMs, external);
    if (res.changed) {
      next = res.snapshot;
      changed = true;
    }
    if (res.effects) {
      return { snapshot: next, changed, effects: res.effects };
    }
  }

  return { snapshot: next, changed };
}
