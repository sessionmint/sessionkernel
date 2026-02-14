'use client';

import { AppExperience } from '../_components/AppExperience';
import { useSnapshot } from '../_components/useSnapshot';
import type { AppSnapshot } from '@/apps/onlykachings/policy/types';

export default function OnlyKachingsPage() {
  const { snapshot } = useSnapshot<AppSnapshot>('onlykachings');

  return (
    <AppExperience
      appId="onlykachings"
      title="OnlyKachings"
      description="Per-user display interaction rules."
      tagline="Exclusive kachings."
      renderCustomStatus={() => (
        <div className="stack">
          <div className="card" style={{ padding: '10px', background: 'rgba(167, 139, 250, 0.1)', borderColor: 'rgba(167, 139, 250, 0.3)' }}>
            <div className="label">Missed Kachings</div>
            <div className="stat-value" style={{ color: '#a78bfa' }}>
              {snapshot?.onlyKachings?.missedKachings ?? 0} / {snapshot?.onlyKachings?.maxMissed ?? 3}
            </div>
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              Miss too many and you lose your seat.
            </div>
          </div>
        </div>
      )}
      renderCustomActions={({ sendSol, loading }) => (
        <div className="stack">
          <div className="notice" style={{ background: 'rgba(139, 92, 246, 0.1)', borderColor: 'rgba(139, 92, 246, 0.3)', color: '#a78bfa' }}>
            Only one seat available. The ultimate flex.
          </div>
          <button
            className="btn btn-primary"
            style={{
              background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
              color: 'white',
              boxShadow: '0 4px 14px 0 rgba(139, 92, 246, 0.5)',
            }}
            onClick={() =>
              sendSol(
                snapshot?.pricing.sessionStatePriceLamports ?? 0,
                `/api/onlykachings/claim`,
              )
            }
            disabled={loading || snapshot?.mode === 'ACTIVE'}
          >
            {snapshot?.mode === 'ACTIVE' ? 'Kaching Active' : 'Buy Exclusive Kaching'}
          </button>
        </div>
      )}
    />
  );
}
