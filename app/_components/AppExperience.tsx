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
}: {
  appId: string;
  title: string;
  description: string;
  tagline?: string;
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
  }, [
    snapshot,
    streamUrl,
    seatCount,
    seatPrice,
    sessionPrice,
    panelPrice,
    panelMinstr,
  ]);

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

  const sendSol = async (amountLamports: number, endpoint: string) => {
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
        body: JSON.stringify({ txSig: signature, currency: 'SOL' }),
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
    <div className="shell">
      <Nav />

      <section className="hero">
        <div className="stack">
          {tagline && <div className="badge">{tagline}</div>}
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </section>

      <div className="grid">
        <div className="card">
          <div className="label">Kernel Mode</div>
          <div className="stat-value">{snapshot?.mode ?? 'Loading...'}</div>
          <div className="mono muted">Revision {snapshot?.revision ?? '--'}</div>
        </div>
        <div className="card">
          <div className="label">Seats</div>
          <div className="stat-value">
            {activeSeats} / {seatLimit}
          </div>
          <div className="muted">
            {seatsEnabled ? 'Seats enabled' : 'Seats disabled'}
          </div>
        </div>
        <div className="card">
          <div className="label">Session State</div>
          <div className="stat-value">
            {sessionRemaining === null
              ? 'Idle'
              : `Ends in ${formatMs(sessionRemaining)}`}
          </div>
          <div className="muted">
            {snapshot?.activeSessionState ? 'Active' : 'Inactive'}
          </div>
        </div>
        <div className="card">
          <div className="label">Panel Lease</div>
          <div className="stat-value">
            {panelRemaining === null
              ? 'No lease'
              : `Ends in ${formatMs(panelRemaining)}`}
          </div>
          <div className="muted">
            {snapshot?.panelLease?.holderWallet
              ? `Holder ${snapshot.panelLease.holderWallet}`
              : 'Lease required for updates'}
          </div>
        </div>
      </div>

      <section className="section split">
        <div className="panel">
          <h3>Stream</h3>
          {snapshot?.defaultStreamUrl ? (
            <iframe
              className="stream-frame"
              src={snapshot.defaultStreamUrl}
              allow="autoplay; fullscreen"
              allowFullScreen
              title={`${title} stream`}
            />
          ) : (
            <div className="notice">No stream URL configured yet.</div>
          )}
        </div>
        <div className="panel">
          <h3>Wallet</h3>
          <WalletPanel onWallet={setWallet} />
          <div className="divider" />
          <div className="stack">
            <div className="label">Custodian Wallet</div>
            <div className="mono">{custodianWallet ?? 'Unset'}</div>
            <div className="muted">
              Panel controls are gated by an active lease.
            </div>
          </div>
        </div>
      </section>

      <section className="section split">
        <div className="panel">
          <h3>Buy Actions</h3>
          <div className="stack">
            <button
              className="btn btn-primary"
              onClick={() =>
                sendSol(
                  snapshot?.pricing.sessionStatePriceLamports ?? 0,
                  `/api/${appId}/claim`,
                )
              }
              disabled={!snapshot}
            >
              Buy Session State (SOL)
            </button>
            {seatsEnabled && (
              <button
                className="btn btn-secondary"
                onClick={() =>
                  sendSol(
                    snapshot?.pricing.seatPriceLamports ?? 0,
                    `/api/${appId}/buy-seat`,
                  )
                }
                disabled={!snapshot}
              >
                Buy Seat (SOL)
              </button>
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
            <div className="badge">
              Panel leases also accept MINSTR via API.
            </div>
          </div>
        </div>

        <div className="panel">
          <h3>Panel Controls</h3>
          {!streamerControlsEnabled && (
            <div className="notice">Streamer controls disabled by config.</div>
          )}
          <div className="stack">
            <div className="field">
              <label className="label">Stream URL</label>
              <input
                className="input"
                value={streamUrl}
                onChange={(event) => setStreamUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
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
            {seatsEnabled && (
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
                  Update Seat Count
                </button>
              </div>
            )}
            <div className="field">
              <label className="label">Seat Price (lamports)</label>
              <input
                className="input"
                value={seatPrice}
                onChange={(event) => setSeatPrice(event.target.value)}
              />
              <label className="label">Session Price (lamports)</label>
              <input
                className="input"
                value={sessionPrice}
                onChange={(event) => setSessionPrice(event.target.value)}
              />
              <label className="label">Panel Lease (lamports)</label>
              <input
                className="input"
                value={panelPrice}
                onChange={(event) => setPanelPrice(event.target.value)}
              />
              <label className="label">Panel Lease MINSTR (raw)</label>
              <input
                className="input"
                value={panelMinstr}
                onChange={(event) => setPanelMinstr(event.target.value)}
              />
              <button
                className="btn btn-secondary"
                onClick={() =>
                  handlePanelUpdate('SET_PRICING', {
                    seatPriceLamports: parseNumber(
                      seatPrice,
                      snapshot?.pricing.seatPriceLamports ?? 0,
                    ),
                    sessionStatePriceLamports: parseNumber(
                      sessionPrice,
                      snapshot?.pricing.sessionStatePriceLamports ?? 0,
                    ),
                    panelLeasePriceLamports: parseNumber(
                      panelPrice,
                      snapshot?.pricing.panelLeasePriceLamports ?? 0,
                    ),
                    panelLeaseMinstrAmountRaw:
                      panelMinstr || snapshot?.pricing.panelLeaseMinstrAmountRaw || '',
                  })
                }
              >
                Update Pricing
              </button>
            </div>
            <div className="field">
              <label className="label">Layout Mode</label>
              <select
                className="select"
                value={layoutMode}
                onChange={(event) => setLayoutMode(event.target.value as LayoutMode)}
              >
                <option value="STREAM_MAIN">Stream Main</option>
                <option value="STATE_MAIN">State Main</option>
              </select>
              <button
                className="btn btn-ghost"
                onClick={() =>
                  handlePanelUpdate('SET_LAYOUT_MODE', { layoutMode })
                }
              >
                Update Layout
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="section panel">
        <h3>Status</h3>
        {loading && <div className="badge">Loading snapshot...</div>}
        {error && <div className="badge">{error}</div>}
        {status && <div className="notice">{status}</div>}
      </section>
    </div>
  );
}
