import Link from 'next/link';
export default function Loading() {
  return <main className="status-page" aria-busy="true"><Link className="status-brand" href="/">KITCHEN MASTER</Link><div role="status" aria-live="polite"><p className="kicker">One moment</p><h1>Setting the table.</h1><p>Loading your restaurant…</p></div></main>;
}
