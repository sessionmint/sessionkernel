import type {
  KernelEventBase,
  KernelSnapshotBase,
  KernelTransactionLedgerInput,
  KernelTransactionLedgerRecord,
} from '@/kernel/types';
import { applyKernelMutation } from '@/kernel/engine';
import { applyExpiryWithPolicy } from '@/kernel/expiry';
import { applyTickWithPolicy } from '@/kernel/tick';
import { buildOrdering } from '@/kernel/arbitration';
import { getPolicy } from '@/kernel/policyRegistry';
import { getAdminFirestore } from './firebaseAdmin';

export interface KernelMutationResult<S extends KernelSnapshotBase> {
  snapshot: S;
  applied: boolean;
  duplicate: boolean;
}

export async function ensureSnapshot<S extends KernelSnapshotBase>(
  appId: S['appId'],
): Promise<S> {
  const policy = getPolicy(appId) as unknown as {
    initialSnapshot: (id: S['appId']) => S;
  };
  const db = getAdminFirestore();
  const ref = db.doc(`apps/${appId}/state/snapshot`);

  return db.runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (doc.exists) {
      return doc.data() as S;
    }
    const initial = policy.initialSnapshot(appId);
    tx.set(ref, initial);
    return initial;
  });
}

export async function getSnapshot<S extends KernelSnapshotBase>(
  appId: S['appId'],
): Promise<S> {
  const policy = getPolicy(appId) as unknown as {
    initialSnapshot: (id: S['appId']) => S;
  };
  const db = getAdminFirestore();
  const ref = db.doc(`apps/${appId}/state/snapshot`);
  const doc = await ref.get();
  if (doc.exists) {
    return doc.data() as S;
  }
  return policy.initialSnapshot(appId);
}

export async function applyKernelMutationTransaction<
  S extends KernelSnapshotBase,
  E extends KernelEventBase,
>(params: {
  appId: S['appId'];
  nowMs: number;
  event: E;
  txSig?: string | null;
  ledger?: KernelTransactionLedgerInput | null;
  writeEvent?: boolean;
}): Promise<KernelMutationResult<S>> {
  const { appId, nowMs, event, txSig, ledger, writeEvent } = params;
  const policy = getPolicy(appId) as unknown as {
    policyVersion: string;
    initialSnapshot: (id: S['appId']) => S;
    reduce: (snapshot: S, evt: E) => S;
    validateEvent?: (snapshot: S, evt: E) => void;
  };
  const db = getAdminFirestore();
  const snapshotRef = db.doc(`apps/${appId}/state/snapshot`);
  const ledgerRef = txSig
    ? db.doc(`apps/${appId}/transactions/${txSig}`)
    : null;
  const eventRef = writeEvent
    ? db.doc(`apps/${appId}/events/${event.eventId}`)
    : null;

  return db.runTransaction(async (tx) => {
    const snapshotDoc = await tx.get(snapshotRef);
    const current = snapshotDoc.exists
      ? (snapshotDoc.data() as S)
      : policy.initialSnapshot(appId);

    if (ledgerRef) {
      const ledgerDoc = await tx.get(ledgerRef);
      if (ledgerDoc.exists) {
        return {
          snapshot: current,
          applied: false,
          duplicate: true,
        };
      }
    }

    const ordering = event.ordering ?? buildOrdering(current, event.eventId, event.timestampMs);
    const preparedEvent = { ...event, ordering } as E;

    const next = applyKernelMutation(policy, current, {
      appId,
      nowMs,
      event: preparedEvent,
      txSig: txSig ?? null,
      ledger: ledger ?? null,
      writeEvent,
    }) as S;

    const bumped: S = {
      ...next,
      policyVersion: policy.policyVersion,
      revision: current.revision + 1,
    };

    tx.set(snapshotRef, bumped, { merge: false });

    if (ledgerRef && txSig && ledger) {
      const record: KernelTransactionLedgerRecord = {
        ...ledger,
        txSig,
        appId,
        eventId: preparedEvent.eventId,
        createdAtMs: nowMs,
        status: 'APPLIED',
      };
      tx.set(ledgerRef, record, { merge: false });
    }

    if (eventRef) {
      tx.set(eventRef, preparedEvent, { merge: false });
    }

    return {
      snapshot: bumped,
      applied: true,
      duplicate: false,
    };
  });
}

export async function applyExpiryTransaction<S extends KernelSnapshotBase>(
  appId: S['appId'],
  nowMs: number,
): Promise<S> {
  const policy = getPolicy(appId) as unknown as {
    policyVersion: string;
    initialSnapshot: (id: S['appId']) => S;
    applyExpiry?: (snapshot: S, nowMs: number) => { snapshot: S; changed: boolean };
  };
  const db = getAdminFirestore();
  const snapshotRef = db.doc(`apps/${appId}/state/snapshot`);

  return db.runTransaction(async (tx) => {
    const snapshotDoc = await tx.get(snapshotRef);
    const current = snapshotDoc.exists
      ? (snapshotDoc.data() as S)
      : policy.initialSnapshot(appId);

    const { snapshot: next, changed } = applyExpiryWithPolicy(
      policy as any,
      current,
      nowMs,
    );

    if (!changed) {
      return current;
    }

    const bumped: S = {
      ...next,
      policyVersion: policy.policyVersion,
      revision: current.revision + 1,
    };
    tx.set(snapshotRef, bumped, { merge: false });
    return bumped;
  });
}

export async function applyTickTransaction<S extends KernelSnapshotBase>(params: {
  appId: S['appId'];
  nowMs: number;
  external?: unknown;
}): Promise<{ snapshot: S; effects?: unknown[] }> {
  const { appId, nowMs, external } = params;
  const policy = getPolicy(appId) as unknown as {
    policyVersion: string;
    initialSnapshot: (id: S['appId']) => S;
    onTick?: (snapshot: S, nowMs: number, external?: unknown) => {
      snapshot: S;
      changed: boolean;
      effects?: unknown[];
    };
  };
  const db = getAdminFirestore();
  const snapshotRef = db.doc(`apps/${appId}/state/snapshot`);

  return db.runTransaction(async (tx) => {
    const snapshotDoc = await tx.get(snapshotRef);
    const current = snapshotDoc.exists
      ? (snapshotDoc.data() as S)
      : policy.initialSnapshot(appId);

    const { snapshot: next, changed, effects } = applyTickWithPolicy(
      policy as any,
      current,
      nowMs,
      external,
    );

    if (!changed) {
      return { snapshot: current, effects };
    }

    const bumped: S = {
      ...next,
      policyVersion: policy.policyVersion,
      revision: current.revision + 1,
    };

    tx.set(snapshotRef, bumped, { merge: false });
    return { snapshot: bumped, effects };
  });
}
