import { STRAPI_URL } from '@/lib/strapi';
export const dynamic = 'force-dynamic';
export async function GET() {
  let cms = false;
  try {
    const response = await fetch(`${STRAPI_URL}/api/kitchen-master-content`, { cache:'no-store',signal:AbortSignal.timeout(5000) });
    const data = response.ok ? await response.json() : null;
    cms = Array.isArray(data?.locations) && data.locations.length > 0 && Array.isArray(data?.menuCategories);
  } catch { /* Return dependency state without exposing hosts, credentials or exception data. */ }
  return Response.json({ ok:cms, website:'ok', cms:cms?'ok':'unavailable' }, { status:cms?200:503,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'} });
}
