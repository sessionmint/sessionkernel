import type {
  KernelEventBase,
  KernelMutationInput,
  KernelPolicy,
  KernelSnapshotBase,
} from './types';

export function applyKernelMutation<
  S extends KernelSnapshotBase,
  E extends KernelEventBase,
>(
  policy: KernelPolicy<S, E>,
  snapshot: S,
  input: KernelMutationInput<E>,
): S {
  if (policy.validateEvent) {
    policy.validateEvent(snapshot, input.event);
  }
  return policy.reduce(snapshot, input.event);
}
