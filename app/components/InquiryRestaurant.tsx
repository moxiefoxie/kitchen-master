"use client";

import { createContext, useContext, useState, type ReactNode } from 'react';

type Restaurant = {
  slug: string; name: string; address: string; city: string;
  privateDiningCapacity?: string; phone?: string; hours?: string; orderUrl?: string; reservationUrl?: string; locationStatus?: string;
};
const RestaurantContext = createContext<{
  selected: Restaurant; locations: Restaurant[]; select: (slug: string) => void;
} | null>(null);

export function useInquiryRestaurant() { return useContext(RestaurantContext); }

export function InquiryRestaurantProvider({ locations, initialSlug, children }: { locations: Restaurant[]; initialSlug: string; children: ReactNode }) {
  const [slug, setSlug] = useState(initialSlug);
  const selected = locations.find(location => location.slug === slug) ?? locations[0];
  function select(nextSlug: string) {
    if (!locations.some(location => location.slug === nextSlug)) return;
    setSlug(nextSlug);
    const url = new URL(window.location.href);
    url.searchParams.set('location', nextSlug);
    // Keep entered form values and scroll position while updating reload/share links.
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }
  return <RestaurantContext.Provider value={{ selected, locations, select }}>{children}</RestaurantContext.Provider>;
}

export function InquiryRestaurantText({ template = '{{location}}' }: { template?: string }) {
  const restaurant = useInquiryRestaurant();
  return template.replaceAll('{{location}}', restaurant?.selected.name ?? 'Kitchen Master');
}

export function InquiryRestaurantSelect({ label = 'Restaurant' }: { label?: string }) {
  const restaurant = useInquiryRestaurant()!;
  return <label>{label}<select name="location" required value={restaurant.selected.slug} onChange={event => restaurant.select(event.target.value)}>
    {restaurant.locations.map(location => <option value={location.slug} key={location.slug}>{location.name}{location.locationStatus === 'coming-soon' ? ' — Coming soon' : ''}</option>)}
  </select></label>;
}

export function InquiryRestaurantCard({ showCapacity = false }: { showCapacity?: boolean }) {
  const { selected } = useInquiryRestaurant()!;
  const phone = selected.phone?.replace(/[^\d+]/g, '');
  return <aside className="page-location-card"><small>YOUR SELECTED RESTAURANT</small><h3>{selected.name}</h3><p>{selected.address}<br/>{selected.city}</p>
    {phone ? <a href={`tel:${phone}`}>{selected.phone}</a> : selected.phone && <p>{selected.phone}</p>}
    {selected.hours && <p>{selected.hours}</p>}
    {showCapacity && selected.privateDiningCapacity && <p><strong>Private dining</strong><br/>{selected.privateDiningCapacity}</p>}
  </aside>;
}
