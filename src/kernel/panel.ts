import type { KernelSnapshotBase } from './types';

export function isPanelLeaseActive(
  snapshot: KernelSnapshotBase,
  wallet: string,
  nowMs: number,
): boolean {
  if (!snapshot.panelLease) {
    return false;
  }
  if (snapshot.panelLease.holderWallet !== wallet) {
    return false;
  }
  return nowMs < snapshot.panelLease.endsAtMs;
}

export function requirePanelLease(
  snapshot: KernelSnapshotBase,
  wallet: string,
  nowMs: number,
): void {
  if (!isPanelLeaseActive(snapshot, wallet, nowMs)) {
    throw new Error('PANEL_LEASE_REQUIRED');
  }
}
