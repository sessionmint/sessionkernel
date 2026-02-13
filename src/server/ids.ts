import { randomUUID } from 'crypto';

export function createEventId(): string {
  return randomUUID();
}
