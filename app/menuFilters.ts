import type { MenuItem } from "./menuData";

export function matchesAllergenFilter(item: MenuItem, excluded: string[]) {
  if (!excluded.length) return true;
  return !(item.allergens ?? []).some((allergen) => excluded.includes(allergen.slug));
}
