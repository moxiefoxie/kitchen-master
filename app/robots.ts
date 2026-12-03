import type { MetadataRoute } from "next";
import { SITE_URL, isPreviewDeployment } from "@/lib/seo";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", ...(isPreviewDeployment ? { disallow: "/" } : { allow: "/", disallow: ["/api/"] }) }, sitemap: `${SITE_URL}/sitemap.xml` };
}
