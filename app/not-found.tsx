import Link from 'next/link';
export default function NotFound() {
  return <main className="status-page"><Link className="status-brand" href="/">KITCHEN MASTER</Link><p className="kicker">404 · Page not found</p><h1>Let’s get you<br/><em>to the table.</em></h1><p>This page may have moved or is no longer available.</p><Link className="button button-red" href="/">Choose your restaurant →</Link><p><Link href="/pages/contact">Contact our team</Link></p></main>;
}
