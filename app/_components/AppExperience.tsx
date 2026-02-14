'use client';

import { useEffect, useMemo, useState } from 'react';
import { Nav } from './Nav';
import { WalletPanel } from './WalletPanel';
import { useSnapshot } from './useSnapshot';
import { buildSolTransferTransaction } from '@/client/solana';
import {
  getPhantomProvider,
  signAndSendTransaction,
  signMessage,
} from '@/client/phantom';
import type { KernelSnapshotBase, LayoutMode } from '@/kernel/types';

function formatMs(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(interval);
  }, [intervalMs]);
  return now;
}

async function hashPayload(payload: unknown) {
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify(payload));
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = Array.from(new Uint8Array(digest));
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function parseNumber(value: string, fallback: number) {
  if (value.trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return parsed;
}

export function AppExperience({
  appId,
  title,
  description,
  tagline,
  renderCustomActions,
  renderCustomStatus,
}: {
  appId: string;
  title: string;
  description: string;
  tagline?: string;
  renderCustomActions?: (props: {
    snapshot: KernelSnapshotBase | null;
    sendSol: (amount: number, endpoint: string, metadata?: Record<string, unknown>) => Promise<void>;
    loading: boolean;
  }) => React.ReactNode;
  renderCustomStatus?: (props: {
    snapshot: KernelSnapshotBase | null;
  }) => React.ReactNode;
}) {
  const { snapshot, loading, error, refresh } =
    useSnapshot<KernelSnapshotBase>(appId);
  const [wallet, setWallet] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [seatCount, setSeatCount] = useState('');
  const [seatPrice, setSeatPrice] = useState('');
  const [sessionPrice, setSessionPrice] = useState('');
  const [panelPrice, setPanelPrice] = useState('');
  const [panelMinstr, setPanelMinstr] = useState('');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('STREAM_MAIN');
  const now = useNow();

  useEffect(() => {
    if (!snapshot) {
      return;
    }
    if (!streamUrl && snapshot.defaultStreamUrl) {
      setStreamUrl(snapshot.defaultStreamUrl);
    }
    if (!seatCount && snapshot.config?.seatCountAllowed !== undefined) {
      setSeatCount(String(snapshot.config.seatCountAllowed));
    }
    if (!seatPrice && snapshot.pricing?.seatPriceLamports !== undefined) {
      setSeatPrice(String(snapshot.pricing.seatPriceLamports));
    }
    if (!sessionPrice && snapshot.pricing?.sessionStatePriceLamports !== undefined) {
      setSessionPrice(String(snapshot.pricing.sessionStatePriceLamports));
    }
    if (!panelPrice && snapshot.pricing?.panelLeasePriceLamports !== undefined) {
      setPanelPrice(String(snapshot.pricing.panelLeasePriceLamports));
    }
    if (!panelMinstr && snapshot.pricing?.panelLeaseMinstrAmountRaw) {
      setPanelMinstr(snapshot.pricing.panelLeaseMinstrAmountRaw);
    }
    setLayoutMode(snapshot.layoutMode ?? 'STREAM_MAIN');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot]);

  const sessionRemaining = useMemo(() => {
    if (!snapshot?.activeSessionState) {
      return null;
    }
    return snapshot.activeSessionState.endsAtMs - now;
  }, [snapshot, now]);

  const panelRemaining = useMemo(() => {
    if (!snapshot?.panelLease) {
      return null;
    }
    return snapshot.panelLease.endsAtMs - now;
  }, [snapshot, now]);

  const activeSeats = snapshot?.seats.entries.length ?? 0;
  const seatLimit = snapshot?.config.seatCountAllowed ?? 0;
  const seatsEnabled = snapshot?.config.seatsEnabled ?? false;
  const streamerControlsEnabled = snapshot?.config.streamerControlsEnabled ?? false;
  const custodianWallet = snapshot?.custodianWallet ?? null;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sendSol = async (amountLamports: number, endpoint: string, metadata?: Record<string, unknown>) => {
    try {
      if (!wallet) {
        setStatus('Connect wallet first.');
        return;
      }
      if (!custodianWallet) {
        setStatus('Custodian wallet not configured.');
        return;
      }
      if (!Number.isFinite(amountLamports) || amountLamports <= 0) {
        setStatus('Pricing not configured for this action.');
        return;
      }
      const provider = getPhantomProvider();
      if (!provider) {
        setStatus('Phantom not available.');
        return;
      }
      const { transaction } = await buildSolTransferTransaction({
        from: wallet,
        to: custodianWallet,
        lamports: amountLamports,
      });
      const signature = await signAndSendTransaction(provider, transaction);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txSig: signature, currency: 'SOL', metadata }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data?.error ?? 'Payment failed');
        return;
      }
      setStatus(`Confirmed: ${signature}`);
      await refresh();
    } catch (err) {
      setStatus((err as Error).message);
    }
  };

  const handlePanelUpdate = async (action: string, payload: unknown) => {
    try {
      if (!wallet) {
        setStatus('Connect wallet first.');
        return;
      }
      const provider = getPhantomProvider();
      if (!provider) {
        setStatus('Phantom not available.');
        return;
      }
      const payloadHash = await hashPayload({ action, payload });
      const nonceRes = await fetch(`/api/${appId}/auth/nonce`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payloadHash }),
      });
      const nonceData = await nonceRes.json();
      if (!nonceRes.ok) {
        setStatus(nonceData?.error ?? 'Nonce failed');
        return;
      }
      const signature = await signMessage(provider, nonceData.message);

      const updateRes = await fetch(`/api/${appId}/panel/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet,
          signature,
          message: nonceData.message,
          request: { action, payload },
        }),
      });
      const updateData = await updateRes.json();
      if (!updateRes.ok) {
        setStatus(updateData?.error ?? 'Panel update failed');
        return;
      }
      setStatus('Panel update applied.');
      await refresh();
    } catch (err) {
      setStatus((err as Error).message);
    }
  };

  return (
    <div className="dashboard">
      <main className="main-column">
        {snapshot?.defaultStreamUrl ? (
          <iframe
            className="stream-full"
            src={snapshot.defaultStreamUrl}
            allow="autoplay; fullscreen"
            allowFullScreen
            title={`${title} stream`}
          />
        ) : (
          <div className="notice" style={{ margin: 'auto' }}>
            No stream URL configured yet. Use the panel to set a YouTube or Kick URL.
          </div>
        )}
        
        {/* Session State Overlay (Smaller Square) */}
        {snapshot?.activeSessionState && (
          <div style={{
            position: 'absolute',
            bottom: '20px',
            left: '20px',
            background: 'rgba(0,0,0,0.8)',
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid var(--accent)',
            zIndex: 20,
            minWidth: '200px'
          }}>
            <div className="label">Active Session</div>
            <div className="stat-value">{formatMs(sessionRemaining ?? 0)}</div>
            <div className="mono muted" style={{ fontSize: '0.8rem' }}>
              {snapshot.activeSessionState.currency} • {snapshot.activeSessionState.amountLamports ? (snapshot.activeSessionState.amountLamports / 1e9).toFixed(2) : '0'}
            </div>
          </div>
        )}
      </main>

      <aside className="sidebar">
        <Nav />
        
        <div className="card">
          <div className="stack">
            {tagline && <div className="badge">{tagline}</div>}
            <h3>{title}</h3>
            <p style={{ fontSize: '0.9rem' }}>{description}</p>
          </div>
        </div>

        <div className="panel">
          <h3>Wallet</h3>
          <WalletPanel onWallet={setWallet} />
        </div>

        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="card">
            <div className="label">Seats</div>
            <div className="stat-value">
              {activeSeats} / {seatLimit}
            </div>
          </div>
          <div className="card">
            <div className="label">Kernel Mode</div>
            <div className="stat-value" style={{ fontSize: '1rem' }}>{snapshot?.mode ?? '...'}</div>
          </div>
        </div>

        {renderCustomStatus && (
          <div className="panel">
            <h3>App Status</h3>
            {renderCustomStatus({ snapshot })}
          </div>
        )}

        <div className="panel">
          <h3>Actions</h3>
          <div className="stack">
            {renderCustomActions ? (
              renderCustomActions({ snapshot, sendSol, loading: !snapshot })
            ) : (
              <button
                className="btn btn-primary"
                onClick={() =>
                  sendSol(
                    snapshot?.pricing.sessionStatePriceLamports ?? 0,
                    `/api/${appId}/claim`,
                  )
                }
                disabled={!snapshot || (snapshot?.mode === 'ACTIVE' && sessionRemaining !== null && sessionRemaining > 0)}
              >
                {snapshot?.mode === 'ACTIVE' ? 'Session Active' : (appId === 'machinegobrrr' ? 'Sync your Token' : 'Buy Session State (SOL)')}
              </button>
            )}
            
            {seatsEnabled && (
              <div className="stack">
                <button
                  className="btn btn-secondary"
                  onClick={() =>
                    sendSol(
                      snapshot?.pricing.seatPriceLamports ?? 0,
                      `/api/${appId}/buy-seat`,
                    )
                  }
                  disabled={!snapshot || activeSeats >= seatLimit}
                >
                  Buy Seat (SOL)
                </button>
                <div className="muted" style={{ fontSize: '0.8rem' }}>
                  {activeSeats >= seatLimit ? 'All seats taken' : `${seatLimit - activeSeats} seats available`}
                </div>
              </div>
            )}

            <button
              className="btn btn-secondary"
              onClick={() =>
                sendSol(
                  snapshot?.pricing.panelLeasePriceLamports ?? 0,
                  `/api/${appId}/streamer-panel/buy`,
                )
              }
              disabled={!snapshot}
            >
              Buy Panel Lease (SOL)
            </button>
          </div>
        </div>

        <div className="panel">
          <h3>Streamer Controls</h3>
          {!streamerControlsEnabled && (
            <div className="notice">Disabled by config.</div>
          )}
          <div className="stack">
            <div className="field">
              <label className="label">Stream URL (YouTube or Kick)</label>
              <input
                className="input"
                value={streamUrl}
                onChange={(event) => setStreamUrl(event.target.value)}
                placeholder="https://kick.com/..."
              />
              <button
                className="btn btn-secondary"
                onClick={() =>
                  handlePanelUpdate('SET_STREAM_URL', { streamUrl })
                }
              >
                Update Stream
              </button>
            </div>
            
            <div className="field">
                <label className="label">Seat Count (1-4)</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={4}
                  value={seatCount}
                  onChange={(event) => setSeatCount(event.target.value)}
                />
                <button
                  className="btn btn-secondary"
                  onClick={() =>
                    handlePanelUpdate('SET_SEAT_COUNT', {
                      seatCount: parseNumber(seatCount, seatLimit || 1),
                    })
                  }
                >
                  Set Seats
                </button>
            </div>
          </div>
        </div>

        <div className="mono muted" style={{ fontSize: '0.75rem', marginTop: 'auto' }}>
          Rev {snapshot?.revision ?? '--'} · Custodian: {custodianWallet ? 'Set' : 'Unset'}
        </div>
      </aside>
    </div>
  );
}
