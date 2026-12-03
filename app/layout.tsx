import { Suspense } from "react";
import Link from "next/link";
import SiteFooter from "./components/SiteFooter";
import SkipLink from "./components/SkipLink";
import type { Metadata } from "next";
import "./globals.css";
import { SITE_URL, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata("Kitchen Master | Restaurants in Georgia & Texas", "Menus, online ordering and reservations for Kitchen Master in Suwanee, Frisco and Southlake. Midtown Atlanta coming soon.", "/"),
  referrer: "no-referrer",
  metadataBase: new URL(SITE_URL),
  title: { default: "Kitchen Master | Taiwanese & Japanese Dining", template: "%s | Kitchen Master" },
  description: "Handcrafted soup dumplings, fresh sushi, and bold modern plates at Kitchen Master restaurants in Georgia and Texas.",
  keywords: ["Kitchen Master", "soup dumplings", "sushi", "Taiwanese restaurant", "Japanese restaurant"],
  icons: { icon: "/images/logo.jpeg", shortcut: "/images/logo.jpeg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SkipLink />{children}<Suspense fallback={<footer className="site-privacy-footer" aria-label="Website information"><Link href="/">Kitchen Master</Link><Link href="/privacy">Privacy notice</Link><Link href="/pages/contact">Contact us</Link></footer>}><SiteFooter /></Suspense></body></html>;
}
