import Link from 'next/link';

export function Nav() {
  return (
    <nav className="nav">
      <div className="nav-title">SessionMint.fun</div>
      <div className="nav-links">
        <Link href="/">Home</Link>
        <Link href="/machinegobrrr">MachineGoBrrr</Link>
        <Link href="/streamseats">StreamSeats</Link>
        <Link href="/kachingornot">KachingOrNot</Link>
        <Link href="/kachingstrike">KachingStrike</Link>
        <Link href="/onlykachings">OnlyKachings</Link>
      </div>
    </nav>
  );
}
