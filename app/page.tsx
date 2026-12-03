import HomeClient from './HomeClient';
import { getPublicContent } from '@/lib/publicContent';
import { normalizeMenuCatalog } from '@/lib/menuCatalog';
import { STRAPI_URL } from '@/lib/strapi';
import { pageMetadata } from '@/lib/seo';

type Query = { location?: string; preview?: string };
export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const content = await getPublicContent();
  const location = content?.locations?.find((l: { slug: string }) => l.slug === query.location);
  const title = location ? `Kitchen Master ${location.name} | Menu, Hours & Reservations` : 'Kitchen Master | Restaurants in Georgia & Texas';
  const description = location?.locationStatus === 'coming-soon' ? `Kitchen Master is coming to ${location.name}. Follow opening news and restaurant updates.` : location ? `Explore the Kitchen Master ${location.name} food and drink menus, hours, directions, online ordering and reservations.` : 'Discover Kitchen Master in Suwanee, Frisco and Southlake, with Midtown Atlanta coming soon. Browse menus, order online and reserve a table.';
  return pageMetadata(title, description, location ? `/?location=${location.slug}` : '/', query.preview === '1');
}
export default async function HomePage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const initialLocation = ['suwanee','frisco','southlake','midtown'].includes(query.location || '') ? query.location : undefined;
  const content = await getPublicContent();
  const menus = Array.isArray(content?.menuCategories) ? normalizeMenuCatalog(content.menuCategories, STRAPI_URL) : undefined;
  return <HomeClient key={initialLocation || 'gateway'} initialLocation={initialLocation} initialMenus={menus} playIntro={!initialLocation} />;
}
