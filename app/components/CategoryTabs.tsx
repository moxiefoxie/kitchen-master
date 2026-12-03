"use client";
import { useRef } from 'react';
export default function CategoryTabs({ id, label, categories, active, onChange }: { id: string; label: string; categories: { name: string }[]; active?: string; onChange: (name: string) => void }) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  return <div className="menu-tabs" role="tablist" aria-label={label}>
    {categories.map((category, index) => <button key={category.name} ref={element => { buttons.current[index] = element; }} type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel`} aria-selected={active === category.name} tabIndex={active === category.name ? 0 : -1} className={active === category.name ? 'active' : ''} onClick={() => onChange(category.name)} onKeyDown={event => {
      const next = event.key === 'ArrowRight' ? (index + 1) % categories.length : event.key === 'ArrowLeft' ? (index - 1 + categories.length) % categories.length : event.key === 'Home' ? 0 : event.key === 'End' ? categories.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault(); onChange(categories[next].name); buttons.current[next]?.focus();
    }}>{category.name}</button>)}
  </div>;
}
