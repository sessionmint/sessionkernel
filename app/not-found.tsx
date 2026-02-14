import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="shell" style={{ textAlign: 'center', marginTop: '100px' }}>
      <h1>404 - Page Not Found</h1>
      <p>The requested resource could not be found.</p>
      <Link href="/" className="btn btn-primary" style={{ marginTop: '20px' }}>
        Return Home
      </Link>
    </div>
  );
}
