"use client";
import { ALLERGEN_LEGEND } from "./AllergenIcons";

export default function AllergenFilter({ selected, onChange }: { selected: string[]; onChange: (value: string[]) => void }) {
  return <fieldset className="allergen-filter">
    <legend>Filter by allergens</legend>
    <p>Select allergens to avoid across food, drinks, and happy hour. Items containing your selections are hidden based on their menu allergen tags. Please discuss allergies and cross-contact with your server.</p>
    <div className="allergen-filter-options">{ALLERGEN_LEGEND.map(({ slug, name }) => <label key={slug}>
      <input type="checkbox" checked={selected.includes(slug)} onChange={() => onChange(selected.includes(slug) ? selected.filter((value) => value !== slug) : [...selected, slug])} />
      {name}
    </label>)}</div>
    {selected.length > 0 && <button type="button" onClick={() => onChange([])}>Clear allergen filters</button>}
  </fieldset>;
}
