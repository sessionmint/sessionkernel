import type { AppId } from './types';

import * as machinegobrrr from '@/apps/machinegobrrr/policy';
import * as streamseats from '@/apps/streamseats/policy';
import * as kachingornot from '@/apps/kachingornot/policy';
import * as kachingstrike from '@/apps/kachingstrike/policy';
import * as onlykachings from '@/apps/onlykachings/policy';

export const policyRegistry = {
  machinegobrrr,
  streamseats,
  kachingornot,
  kachingstrike,
  onlykachings,
} as const;

export function getPolicy(appId: AppId) {
  return policyRegistry[appId];
}