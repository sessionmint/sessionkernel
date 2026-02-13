import { env } from './env';

export type AutoblowCommand = {
  mode: string;
  intensity: number;
};

export function isAutoblowEnabled(): boolean {
  return env.autoblowEnabled === 'true';
}

export async function sendAutoblowCommand(_command: AutoblowCommand): Promise<{ ok: boolean }>
{
  if (!isAutoblowEnabled()) {
    return { ok: false };
  }

  // Placeholder for Autoblow device API integration.
  return { ok: true };
}
