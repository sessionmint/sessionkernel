'use client';

import { AppExperience } from '../_components/AppExperience';
import { useSnapshot } from '../_components/useSnapshot';
import type { AppSnapshot } from '@/apps/kachingstrike/policy/types';

export default function KachingStrikePage() {
  const { snapshot } = useSnapshot<AppSnapshot>('kachingstrike');

  return (
    <AppExperience
      appId="kachingstrike"
      title="KachingStrike"
      description="Group wallet mechanics. 4 seats allowed."
      tagline="Strike together."
      renderCustomStatus={() => (
        <div className="stack">
          <div className="card" style={{ padding: '10px', background: 'rgba(255, 0, 255, 0.1)', borderColor: 'rgba(255, 0, 255, 0.3)' }}>
            <div className="label">Current Round</div>
            <div className="stat-value" style={{ color: '#ff00ff' }}>
              #{snapshot?.kachingStrike?.currentRound?.id ?? 0}
            </div>
            <div className="label" style={{ marginTop: '8px' }}>Pool Size</div>
            <div className="mono" style={{ fontSize: '1rem', color: 'var(--accent-2)' }}>
              {(snapshot?.kachingStrike?.currentRound?.poolLamports ?? 0) / 1e9} SOL
            </div>
          </div>
          <div className="label">Strike Team (4 Seats)</div>
          <div className="stack" style={{ gap: '8px' }}>
            {Array.from({ length: 4 }).map((_, i) => {
              const seat = snapshot?.seats.entries[i];
              return (
                <div
                  key={i}
                  className="card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px',
                  }}
                >
                  <div className="label" style={{ margin: 0 }}>
                    Slot #{i + 1}
                  </div>
                  <div className="mono" style={{ fontSize: '0.8rem' }}>
                    {seat
                      ? `${seat.ownerWallet.slice(0, 4)}...${seat.ownerWallet.slice(-4)}`
                      : 'Empty'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      renderCustomActions={({ sendSol, loading }) => (
        <div className="stack">
          <div className="payment-row">
            <div className="payment-row-label">Place your Bet (0.05 SOL)</div>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  className="btn"
                  style={{ background: '#10b981' }}
                  onClick={() =>
                    sendSol(50_000_000, `/api/kachingstrike/claim`, { action: 'bet', vote: 'kaching' })
                  }
                  disabled={loading || snapshot?.mode !== 'ACTIVE'}
                >
                  Bet KACHING
                </button>
                <button
                  className="btn"
                  style={{ background: '#ef4444' }}
                  onClick={() =>
                    sendSol(50_000_000, `/api/kachingstrike/claim`, { action: 'bet', vote: 'not' })
                  }
                  disabled={loading || snapshot?.mode !== 'ACTIVE'}
                >
                  Bet NOT
                </button>
            </div>
          </div>
           <div className="payment-row">
            <div className="payment-row-label">Start Round / Buy Decision Seat</div>
            <button
              className="btn btn-primary"
              onClick={() =>
                sendSol(
                  snapshot?.pricing.sessionStatePriceLamports ?? 0,
                  `/api/kachingstrike/claim`,
                )
              }
              disabled={loading || snapshot?.mode === 'ACTIVE'}
            >
              {snapshot?.mode === 'ACTIVE'
                ? 'Round in Progress'
                : 'Start Next Round'}
            </button>
          </div>
        </div>
      )}
    />
  );
}
