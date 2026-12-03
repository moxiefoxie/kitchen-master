import snapshot from "./menuSnapshot.json";
export type MenuAllergen = { name: string; slug: string; shortLabel?: string };
export type MenuItem = {
  name: string;
  price: string;
  description?: string;
  tags?: string[];
  allergens?: MenuAllergen[];
  allergensReviewed?: boolean;
  image?: { url: string; alternativeText?: string };
  restaurantScope?: string;
  locationSlugs?: string[];
};
export type MenuCategory = { name: string; note?: string; items: MenuItem[]; restaurantScope?: string; locationSlugs?: string[] };

export const MENU_CATEGORIES: MenuCategory[] = snapshot.food;
export const DRINK_CATEGORIES: MenuCategory[] = snapshot.drink;
export const HAPPY_HOUR_CATEGORIES: MenuCategory[] = snapshot.happyHour;
