import Link from 'next/link';

export const dynamic = 'force-static';

export const metadata = {
  title: 'SessionMint.fun',
  description: 'Deterministic Session State Kernel',
};

function ChannelCard({ href, title, description, badge }: { href: string; title: string; description: string; badge?: string }) {
  return (
    <Link href={href} className="card" style={{ textDecoration: 'none', transition: 'transform 0.2s', display: 'block' }}>
      <div className="stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>{title}</h3>
          {badge && <div className="badge">{badge}</div>}
        </div>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{description}</p>
      </div>
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="shell" style={{ maxWidth: '800px', marginTop: '60px' }}>
      <header className="hero" style={{ textAlign: 'center', marginBottom: '60px' }}>
        <h1>SessionMint.fun</h1>
        <p style={{ margin: '0 auto' }}>
          Deterministic Multi-App Kernel · Solana Mainnet Only · Phantom Required
        </p>
      </header>

      <div className="section">
        <h2 className="section-title">Live Channels</h2>
        <div className="grid">
          <ChannelCard
            href="/machinegobrrr"
            title="MachineGoBrrr"
            description="The flagship SessionMint stream. Admin-driven, ChartSync enabled. Watch the machine go brrr."
            badge="Default Stream"
          />
          <ChannelCard
            href="/streamseats"
            title="StreamSeats"
            description="Open seat leasing. Buy the panel lease to control the stream URL and seat pricing."
          />
          <ChannelCard
            href="/kachingornot"
            title="KachingOrNot"
            description="Decision markets. Propose a token, streamer decides KACHING or NOT."
          />
          <ChannelCard
            href="/kachingstrike"
            title="KachingStrike"
            description="Group coordination. 4 seats, one strike team."
          />
          <ChannelCard
            href="/onlykachings"
            title="OnlyKachings"
            description="High stakes single-seat focus. The ultimate flex."
          />
        </div>
      </div>

      <div className="section" style={{ marginTop: '60px' }}>
        <h2 className="section-title">System Status</h2>
        <div className="panel">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <div className="stat">
              <div className="label">Kernel</div>
              <div className="stat-value" style={{ color: 'var(--accent)' }}>Active</div>
            </div>
            <div className="stat">
              <div className="label">Arbitration</div>
              <div className="stat-value">Deterministic</div>
            </div>
            <div className="stat">
              <div className="label">Settlement</div>
              <div className="stat-value">Helius Verified</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
