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
  // Placeholder implementation: defer to policy reducer.
  return policy.reduce(snapshot, input.event);
}