'use client';

import { useCallback, useState } from 'react';
import { connectPhantom, disconnectPhantom, getPhantomProvider, type PhantomProvider } from '@/client/phantom';

export function usePhantomWallet() {
  const [provider, setProvider] = useState<PhantomProvider | null>(null);
  const [wallet, setWallet] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(async () => {
    try {
      const prov = await connectPhantom();
      const address = prov.publicKey?.toString() ?? null;
      setProvider(prov);
      setWallet(address);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  const disconnect = useCallback(async () => {
    if (!provider) {
      return;
    }
    await disconnectPhantom(provider);
    setProvider(null);
    setWallet(null);
  }, [provider]);

  const refresh = useCallback(() => {
    const prov = getPhantomProvider();
    if (prov?.publicKey) {
      setProvider(prov);
      setWallet(prov.publicKey.toString());
    }
  }, []);

  return {
    provider,
    wallet,
    error,
    connect,
    disconnect,
    refresh,
    connected: Boolean(wallet),
  };
}
