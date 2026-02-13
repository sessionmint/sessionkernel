import { POLICY_VERSION, buildDefaultSnapshot } from './defaults';
import { reduce, validateEvent } from './reducer';

export const policyVersion = POLICY_VERSION;
export const initialSnapshot = buildDefaultSnapshot;
export { reduce, validateEvent };
