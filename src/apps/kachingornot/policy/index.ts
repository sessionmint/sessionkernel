import { POLICY_VERSION, buildDefaultSnapshot } from './defaults';
import { reduce } from './reducer';

export const policyVersion = POLICY_VERSION;
export const initialSnapshot = buildDefaultSnapshot;
export { reduce };