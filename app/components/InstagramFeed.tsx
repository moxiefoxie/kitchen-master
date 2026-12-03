'use client';
import { useState } from 'react';
export default function InstagramFeed({ account, handle }: { account: string; handle: string }) {
  const [loaded,setLoaded]=useState(false);
  return loaded ? <iframe title={`${handle} Instagram feed`} src={`https://www.instagram.com/${encodeURIComponent(account)}/embed`} loading="lazy" /> : <div className="social-placeholder"><p>See the latest from {handle}.</p><p>Loading the feed connects to Instagram, which may use cookies and process information about your visit.</p><button type="button" className="button button-light" onClick={()=>setLoaded(true)}>Load Instagram feed</button><a href={`https://www.instagram.com/${encodeURIComponent(account)}/`} target="_blank" rel="noreferrer">Open on Instagram ↗</a></div>;
}
