'use client';

import { useMemo, useState } from 'react';
import { Nav } from '../_components/Nav';
import { WalletPanel } from '../_components/WalletPanel';
import { useSnapshot } from '../_components/useSnapshot';
import { buildSolTransferTransaction } from '@/client/solana';
import {
  getPhantomProvider,
  signAndSendTransaction,
  signMessage,
} from '@/client/phantom';
import type { KernelSnapshotBase } from '@/kernel/types';

function formatMs(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

async function hashPayload(payload: unknown) {
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify(payload));
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = Array.from(new Uint8Array(digest));
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default function StreamSeatsPage() {
  const { snapshot, loading, error, refresh } = useSnapshot('streamseats');
  const [wallet, setWallet] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [streamUrl, setStreamUrl] = useState('');
  const [seatCount, setSeatCount] = useState(1);
  const [seatPrice, setSeatPrice] = useState(0);
  const [sessionPrice, setSessionPrice] = useState(0);
  const [panelPrice, setPanelPrice] = useState(0);
  const [panelMinstr, setPanelMinstr] = useState('');

  const sessionRemaining = useMemo(() => {
    if (!snapshot?.activeSessionState) {
      return null;
    }
    return snapshot.activeSessionState.endsAtMs - Date.now();
  }, [snapshot]);

  const activeSeats = snapshot?.seats.entries.length ?? 0;
  const seatLimit = snapshot?.config.seatCountAllowed ?? 0;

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
      const nonceRes = await fetch('/api/streamseats/auth/nonce', {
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

      const updateRes = await fetch('/api/streamseats/panel/update', {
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

  const priceDefaults = useMemo(() => {
    if (!snapshot) {
      return null;
    }
    return snapshot.pricing;
  }, [snapshot]);

  return (
    <div className="shell">
      <Nav />

      <section className="hero">
        <h1>StreamSeats</h1>
        <p>
          Embed-only streaming with deterministic seats and session state. Buy a
          seat, claim session state, or manage your panel lease.
        </p>
      </section>

      <div className="grid">
        <div className="card">
          <h3>Kernel Mode</h3>
          <p>{snapshot?.mode ?? 'Loading...'}</p>
        </div>
        <div className="card">
          <h3>Seats</h3>
          <p>
            {activeSeats} / {seatLimit}
          </p>
        </div>
        <div className="card">
          <h3>Session State</h3>
          <p>
            {sessionRemaining === null
              ? 'Idle'
              : `Ends in ${formatMs(sessionRemaining)}`}
          </p>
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
              title="Stream"
            />
          ) : (
            <div className="notice">No stream URL configured yet.</div>
          )}
        </div>
        <div className="panel">
          <h3>Wallet</h3>
          <WalletPanel onWallet={setWallet} />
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
                  '/api/streamseats/claim',
                )
              }
              disabled={!snapshot}
            >
              Buy Session State (SOL)
            </button>
            <button
              className="btn btn-secondary"
              onClick={() =>
                sendSol(
                  snapshot?.pricing.seatPriceLamports ?? 0,
                  '/api/streamseats/buy-seat',
                )
              }
              disabled={!snapshot}
            >
              Buy Seat (SOL)
            </button>
            <button
              className="btn btn-secondary"
              onClick={() =>
                sendSol(
                  snapshot?.pricing.panelLeasePriceLamports ?? 0,
                  '/api/streamseats/streamer-panel/buy',
                )
              }
              disabled={!snapshot}
            >
              Buy Panel Lease (SOL)
            </button>
            <div className="badge">MINSTR panel purchases supported via API.</div>
          </div>
        </div>

        <div className="panel">
          <h3>Panel Controls</h3>
          <div className="stack">
            <label className="label">Stream URL</label>
            <input
              className="input"
              value={streamUrl}
              onChange={(event) => setStreamUrl(event.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
            />
            <button
              className="btn btn-secondary"
              onClick={() => handlePanelUpdate('SET_STREAM_URL', { streamUrl })}
            >
              Update Stream
            </button>
          </div>
          <div className="stack">
            <label className="label">Seat Count (1-4)</label>
            <input
              className="input"
              type="number"
              min={1}
              max={4}
              value={seatCount}
              onChange={(event) => setSeatCount(Number(event.target.value))}
            />
            <button
              className="btn btn-secondary"
              onClick={() => handlePanelUpdate('SET_SEAT_COUNT', { seatCount })}
            >
              Update Seat Count
            </button>
          </div>
          <div className="stack">
            <label className="label">Seat Price (lamports)</label>
            <input
              className="input"
              value={seatPrice}
              onChange={(event) => setSeatPrice(Number(event.target.value))}
              placeholder={String(priceDefaults?.seatPriceLamports ?? 0)}
            />
            <label className="label">Session Price (lamports)</label>
            <input
              className="input"
              value={sessionPrice}
              onChange={(event) => setSessionPrice(Number(event.target.value))}
              placeholder={String(priceDefaults?.sessionStatePriceLamports ?? 0)}
            />
            <label className="label">Panel Lease (lamports)</label>
            <input
              className="input"
              value={panelPrice}
              onChange={(event) => setPanelPrice(Number(event.target.value))}
              placeholder={String(priceDefaults?.panelLeasePriceLamports ?? 0)}
            />
            <label className="label">Panel Lease MINSTR (raw)</label>
            <input
              className="input"
              value={panelMinstr}
              onChange={(event) => setPanelMinstr(event.target.value)}
              placeholder={priceDefaults?.panelLeaseMinstrAmountRaw ?? ''}
            />
            <button
              className="btn btn-secondary"
              onClick={() =>
                handlePanelUpdate('SET_PRICING', {
                  seatPriceLamports: seatPrice || priceDefaults?.seatPriceLamports || 0,
                  sessionStatePriceLamports:
                    sessionPrice || priceDefaults?.sessionStatePriceLamports || 0,
                  panelLeasePriceLamports:
                    panelPrice || priceDefaults?.panelLeasePriceLamports || 0,
                  panelLeaseMinstrAmountRaw:
                    panelMinstr || priceDefaults?.panelLeaseMinstrAmountRaw || '',
                })
              }
            >
              Update Pricing
            </button>
          </div>
        </div>
      </section>

      <section className="section panel">
        <h3>Status</h3>
        {loading && <div className="badge">Loading snapshot...</div>}
        {error && <div className="badge">{error}</div>}
        {status && <div className="notice">{status}</div>}
        {snapshot && (
          <div className="mono">
            Revision: {snapshot.revision} · Custodian:{' '}
            {custodianWallet ?? 'unset'}
          </div>
        )}
      </section>
    </div>
  );
}
