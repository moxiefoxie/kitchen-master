"use client";
export default function SkipLink() {
  return <a className="skip-link" href="#main-content" onClick={event => {
    const target = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('main');
    if (target) { event.preventDefault(); target.tabIndex = -1; target.focus(); target.scrollIntoView({ block: 'center' }); }
  }}>Skip to content</a>;
}
