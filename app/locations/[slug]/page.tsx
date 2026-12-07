import PageBackground from "@/app/components/PageBackground";
import { SITE_URL as siteUrl, pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteHeader from "@/app/components/SiteHeader";
import { STRAPI_URL as cmsUrl } from "@/lib/strapi";

type Location = { name:string;slug:string;address:string;city:string;state:string;phone?:string;hours?:string;latitude?:number;longitude?:number;locationStatus?:string;comingSoonLabel?:string;comingSoonTitle?:string;comingSoonAccent?:string;comingSoonDescription?:string;orderUrl?:string;reservationUrl?:string;heroEyebrow?:string;heroTitle?:string;heroAccent?:string;heroDescription?:string;heroImage?:{url?:string};heroVideo?:{url?:string};seoTitle?:string;seoDescription?:string };


async function getLocation(slug:string):Promise<Location|null>{
  if(!cmsUrl)return null;
  const response=await fetch(`${cmsUrl.replace(/\/$/,"")}/api/kitchen-master-content`,{next:{revalidate:60},signal:AbortSignal.timeout(8000)});
  if(!response.ok)return null;
  const payload=await response.json();
  return payload.locations?.find((location:Location)=>location.slug===slug)??null;
}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params;const location=await getLocation(slug);if(!location)return {};
  const title=location.seoTitle||`Kitchen Master ${location.name}`;
  const description=location.seoDescription||`Menus, hours, reservations, and directions for Kitchen Master in ${location.city}.`;
  return pageMetadata(title,description,`/locations/${slug}`);
}

export default async function LocationPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;const location=await getLocation(slug);if(!location)notFound();
  const cityMatch = location.city.match(/^(.*?),?\s+([A-Z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  const comingSoon = location.locationStatus === "coming-soon";
  // Opening hours remain visible but are not asserted as machine-readable schedules
  // until the owner approves structured hours for every day.
  const structuredData = { "@context":"https://schema.org", "@type":"Restaurant", name:`Kitchen Master ${location.name}`, url:`${siteUrl}/locations/${slug}`,
    ...(!comingSoon ? { telephone:location.phone, address:{"@type":"PostalAddress",streetAddress:location.address,addressLocality:cityMatch?.[1] || location.city,addressRegion:cityMatch?.[2],postalCode:cityMatch?.[3],addressCountry:"US"},
      geo:location.latitude && location.longitude ? {"@type":"GeoCoordinates",latitude:location.latitude,longitude:location.longitude} : undefined,
      hasMenu:`${siteUrl}/?location=${slug}#full-menu`, acceptsReservations:Boolean(location.reservationUrl) } : {}),
    servesCuisine:["Taiwanese","Japanese","Chinese","Sushi"] };

  const heroImage=location.heroImage?.url;const background=heroImage?(heroImage.startsWith("/")?`${cmsUrl}${heroImage}`:heroImage):undefined;
  const heroVideo=location.heroVideo?.url;const video=heroVideo?(heroVideo.startsWith("/")?`${cmsUrl}${heroVideo}`:heroVideo):undefined;
  return <main className="seo-location-page interior-page"><PageBackground src={background || "/images/hero.png"} videoSrc={video} /><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replace(/</g, "\\u003c")}}/><SiteHeader location={location}/><div className="seo-location-copy"><p className="kicker">{location.heroEyebrow||`${location.state} · ${comingSoon?(location.comingSoonLabel?.trim()||"Coming soon"):"Now open"}`}</p><h1>{comingSoon ? location.comingSoonTitle?.trim()||"Coming" : location.heroTitle||"Kitchen Master"}<br/><em>{comingSoon ? location.comingSoonAccent?.trim()||"soon." : location.heroAccent||`${location.name}.`}</em></h1>{comingSoon ? <p>{(location.comingSoonDescription?.trim() || `Coming soon to ${location.name}. Opening details will be announced here.`).replaceAll("{{location}}",location.name)}</p> : location.heroDescription&&<p>{location.heroDescription.replaceAll("{{location}}",location.name)}</p>}<p>{location.address}<br/>{location.city}</p><p>{location.hours}</p><div className="hero-actions"><a className="button button-red" href={`/?location=${slug}`}>Explore this location →</a>{location.reservationUrl&&<a className="text-link" href={location.reservationUrl}>Reserve a table →</a>}{location.orderUrl&&<a className="text-link" href={location.orderUrl}>Order online →</a>}</div></div></main>;
}
