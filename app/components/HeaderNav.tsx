"use client";
import { useId, useRef, useState, type ReactNode } from 'react';

function NavGroup({ label, children, right = false }: { label: string; children: ReactNode; right?: boolean }) {
  const [open, setOpen] = useState(false), id = useId(), button = useRef<HTMLButtonElement>(null);
  return <div className={`nav-dropdown${right ? ' nav-dropdown-right' : ''}`} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); button.current?.focus(); } }}>
    <button type="button" className="nav-dropdown-trigger" ref={button} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{label}<span aria-hidden="true">∨</span></button>
    <div className="nav-popover" id={id} hidden={!open} onClick={() => setOpen(false)}>{children}</div>
  </div>;
}

type HeaderNavProps = { locationSlug: string; hasReservations?: boolean; isHome?: boolean; onNavigate?: () => void; orderUrl?: string };
export default function HeaderNav({ locationSlug, hasReservations = false, isHome = false, onNavigate, orderUrl }: HeaderNavProps) {
  const location = encodeURIComponent(locationSlug), home = `/?location=${location}`, homeTarget = isHome ? '' : home;
  const page = (slug: string) => `/pages/${slug}?location=${location}`;
  return <>
    <NavGroup label="Menus">
      <a href={`${homeTarget}#full-menu`} onClick={onNavigate}>Food</a>
      <a href={`${homeTarget}#drinks`} onClick={onNavigate}>Drinks</a>
      <a href={`${homeTarget}#happy-hour`} onClick={onNavigate}>Happy Hour</a>
      <a href={page('specials')} onClick={onNavigate}>Specials</a>
    </NavGroup>
    {hasReservations && <a href={`${homeTarget}#reservations`} onClick={onNavigate}>Reserve</a>}
    <NavGroup label="Happenings"><a href={page('happenings')} onClick={onNavigate}>Events</a><a href={page('specials')} onClick={onNavigate}>Specials</a></NavGroup>
    <a href={`${homeTarget}#locations`} onClick={onNavigate}>Locations</a>
    <NavGroup label="Contact Us" right>
      <a href={page('private-dining')} onClick={onNavigate}>Private Dining</a>
      <a href={page('franchise')} onClick={onNavigate}>Franchising</a>
      <a href={page('contact')} onClick={onNavigate}>Contact</a>
      <a href={`/careers/${location}`} onClick={onNavigate}>Careers</a>
    </NavGroup>
    {orderUrl && <a className="mobile-order-link" href={orderUrl} target="_blank" rel="noreferrer" onClick={onNavigate}>Order online ↗</a>}
  </>;
}
