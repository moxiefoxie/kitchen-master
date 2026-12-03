import type { MenuCategory } from '../app/menuData';

type Row = Record<string, unknown>;
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.filter((v): v is Row => !!v && typeof v === 'object') : [];
export type MenuCatalog = { food: MenuCategory[]; drink: MenuCategory[]; happyHour: MenuCategory[] };
export function normalizeMenuCatalog(value: unknown, cmsUrl = ''): MenuCatalog {
  const categories = rows(value);
  const normalize = (menuType: string): MenuCategory[] => categories.filter(c => c.menuType === menuType).map(c => ({
    name: String(c.name), note: c.note ? String(c.note) : undefined,
    restaurantScope: c.restaurantScope ? String(c.restaurantScope) : undefined,
    locationSlugs: rows(c.locations).map(l => String(l.slug)),
    items: rows(c.items).map(i => {
      const media = i.image as Row | undefined;
      const url = media?.url ? String(media.url) : '';
      return { name: String(i.name), price: String(i.price), description: i.description ? String(i.description) : undefined,
        tags: Array.isArray(i.tags) ? i.tags.map(String) : [],
        allergensReviewed: i.allergensReviewed === true,
        allergens: rows(i.allergens).map(a => ({ name: String(a.name), slug: String(a.slug) })),
        image: url ? { url: url.startsWith('/') ? `${cmsUrl}${url}` : url, alternativeText: media?.alternativeText ? String(media.alternativeText) : undefined } : undefined,
        restaurantScope: i.restaurantScope ? String(i.restaurantScope) : undefined,
        locationSlugs: rows(i.locations).map(l => String(l.slug)),
      };
    }),
  }));
  return {food: normalize('food'), drink: normalize('drink'), happyHour: normalize('happy-hour')};
}
