import Link from 'next/link';
export const metadata = { title: { absolute: 'Unsubscribe | Kitchen Master' }, robots: { index: false, follow: false } };
export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ token?: string; done?: string; error?: string }> }) {
  const { token, done, error } = await searchParams;
  return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f7f3eb', color: '#27221f' }}>
    <section style={{ maxWidth: 500, padding: 36, background: '#fff', borderRadius: 12 }}>
      <p>Kitchen Master Insiders</p>
      <h1>{done ? 'You’re unsubscribed.' : 'Leave the Insiders list'}</h1>
      {done ? <p>You won’t receive any more Insiders emails.</p> : token ? <>
        <p>Confirm below to stop receiving restaurant news and specials.</p>
        {error && <p role="alert">We couldn’t complete that request. Please try again.</p>}
        <form method="post" action="/api/insiders/unsubscribe"><input type="hidden" name="token" value={token} /><button type="submit" style={{ padding: '12px 20px', background: '#6c211c', color: '#fff', border: 0, cursor: 'pointer' }}>Unsubscribe</button></form>
      </> : <p>Use the unsubscribe link at the bottom of your Insiders email.</p>}
      <p><Link href="/">Back to Kitchen Master</Link></p>
    </section>
  </main>;
}
