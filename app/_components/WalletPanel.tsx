'use client';

import { useEffect } from 'react';
import { usePhantomWallet } from './usePhantomWallet';

export function WalletPanel({
  onWallet,
}: {
  onWallet?: (wallet: string | null) => void;
}) {
  const { wallet, connect, disconnect, connected, error, refresh } = usePhantomWallet();

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (onWallet) {
      onWallet(wallet);
    }
  }, [wallet, onWallet]);

  return (
    <div className="panel">
      <div className="stack">
        <div className="stat">
          <span className="label">Wallet</span>
          <span className="stat-value mono">
            {wallet ? wallet : 'Not connected'}
          </span>
        </div>
        {error && <div className="badge">{error}</div>}
        <div className="stack">
          {!connected ? (
            <button className="btn btn-primary" onClick={connect}>
              Connect Phantom
            </button>
          ) : (
            <button className="btn btn-secondary" onClick={disconnect}>
              Disconnect
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
