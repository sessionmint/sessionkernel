import type { KernelPolicy, KernelSnapshotBase } from './types';

export function applyKernelExpiry<S extends KernelSnapshotBase>(
  snapshot: S,
  nowMs: number,
): { snapshot: S; changed: boolean } {
  let next = snapshot;
  let changed = false;

  const activeSession = next.activeSessionState;
  if (activeSession) {
    const cooldownEndsAtMs =
      activeSession.cooldownEndsAtMs ?? activeSession.endsAtMs;

    if (nowMs >= activeSession.endsAtMs) {
      const nextMode = nowMs >= cooldownEndsAtMs ? 'DEFAULT' : 'COOLDOWN';
      if (next.mode !== nextMode) {
        next = { ...next, mode: nextMode };
        changed = true;
      }
      if (nextMode === 'DEFAULT') {
        next = { ...next, activeSessionState: null };
        changed = true;
      }
    } else if (next.mode !== 'ACTIVE') {
      next = { ...next, mode: 'ACTIVE' };
      changed = true;
    }
  } else if (next.mode === 'ACTIVE' || next.mode === 'COOLDOWN') {
    next = { ...next, mode: 'DEFAULT' };
    changed = true;
  }

  if (next.panelLease && nowMs >= next.panelLease.endsAtMs) {
    next = { ...next, panelLease: null, activePanelId: null };
    changed = true;
  }

  if (next.seats.entries.length > 0) {
    const filtered = next.seats.entries.filter((seat) => seat.expiresAtMs > nowMs);
    if (filtered.length !== next.seats.entries.length) {
      next = { ...next, seats: { entries: filtered } };
      changed = true;
    }
  }

  return { snapshot: next, changed };
}

export function applyExpiryWithPolicy<
  S extends KernelSnapshotBase,
>(
  policy: KernelPolicy<S, any>,
  snapshot: S,
  nowMs: number,
): { snapshot: S; changed: boolean } {
  let { snapshot: next, changed } = applyKernelExpiry(snapshot, nowMs);

  if (policy.applyExpiry) {
    const res = policy.applyExpiry(next, nowMs);
    if (res.changed) {
      next = res.snapshot;
      changed = true;
    }
  }

  return { snapshot: next, changed };
}
