'use client';

import { useCallback, useEffect, useState } from 'react';
import type { KernelSnapshotBase } from '@/kernel/types';

export function useSnapshot(appId: string) {
  const [snapshot, setSnapshot] = useState<KernelSnapshotBase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSnapshot = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/${appId}/state`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`STATE_${res.status}`);
      }
      const data = (await res.json()) as KernelSnapshotBase;
      setSnapshot(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [appId]);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      if (!alive) return;
      await fetchSnapshot();
    };
    void run();
    const interval = setInterval(fetchSnapshot, 15000);
    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, [fetchSnapshot]);

  return { snapshot, loading, error, refresh: fetchSnapshot };
}
