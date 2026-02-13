import type { KernelEventBase } from '@/kernel/types';

export function buildEvent<T extends string, P>(
  type: T,
  eventId: string,
  timestampMs: number,
  payload: P,
  actorWallet?: string | null,
): KernelEventBase<T, P> {
  return {
    eventId,
    type,
    timestampMs,
    payload,
    actorWallet: actorWallet ?? null,
  };
}
