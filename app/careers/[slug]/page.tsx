import SubmissionForm from "@/app/components/SubmissionForm";
import { pageMetadata } from "@/lib/seo";
import { notFound, redirect } from "next/navigation";
import SiteHeader from "@/app/components/SiteHeader";
import { getCareersLocation } from "@/lib/careers";

export async function generateMetadata({ params, searchParams }: { params: Promise<{slug:string}>; searchParams: Promise<{preview?:string;submitted?:string}> }) {
  const { slug } = await params; const query = await searchParams;
  const location = await getCareersLocation(slug);
  if (!location) return {};
  return pageMetadata(`Careers at Kitchen Master ${location.name}`, `Apply for restaurant and hospitality roles with Kitchen Master in ${location.name}. View opportunities and send your application.`, `/careers/${slug}`, query.preview === "1" || query.submitted === "1");
}

export default async function CareersPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ submitted?: string; preview?: string; previewToken?: string }> }) {
  const { slug } = await params;
  const query = await searchParams;
  const location = await getCareersLocation(slug, false, query.preview === "1", query.previewToken);
  if (!location) notFound();
  if (location.availableLocations.find((item) => item.slug === slug)?.comingSoon) redirect(`/?location=${encodeURIComponent(slug)}`);

  return <main className="careers-page interior-page">
    <SiteHeader location={location} />
    <section className="form-page-layout careers-layout">
      <div className="form-page-copy careers-hero">
        <p className="kicker">{location.careerPage?.heroEyebrow || `Careers · ${location.state}`}</p>
        <h1 id="main-content" tabIndex={-1}>{location.careerPage?.heroTitle || "Bring your craft"}<br /><em>{location.careerPage?.heroAccent || `to ${location.name}.`}</em></h1>
        <p className="form-page-description">{location.careerPage?.heroDescription || "We’re always interested in thoughtful, hardworking people who care about hospitality. Tell us where you shine and attach your resume."}</p>
        {location.careerPage?.blurb && <div className="careers-blurb"><small>{location.careerPage.blurb.eyebrow}</small>{location.careerPage.blurb.heading && <h2>{location.careerPage.blurb.heading}</h2>}<p>{location.careerPage.blurb.body}</p></div>}
      </div>
      <div className="inquiry-panel">
      {query.submitted === "1" ? <section className="application-success"><h2>Application received.</h2><p>Thank you. The {location.name} team will be in touch if your experience matches an opening.</p></section> : <>
      <div className="inquiry-form-intro"><small>{location.careerPage?.formEyebrow || "JOIN THE TEAM"}</small><h2>{(location.careerPage?.formTitle || "Apply to {{location}}.").replaceAll("{{location}}", location.name)}</h2><p>{location.careerPage?.formDescription || "Choose your restaurant and tell us where you shine."}</p></div>
      <SubmissionForm className="application-form" action="/api/apply" successMessage="Application received. Thank you. The team will contact you if your experience matches an opening.">
        <label>Full name<input name="name" maxLength={200} autoComplete="name" required /></label>
        <label>Email<input name="email" maxLength={320} type="email" autoComplete="email" required /></label>
        <label>Phone<input name="phone" maxLength={100} type="tel" autoComplete="tel" required /></label>
        <label>Restaurant<input value={location.name} readOnly /><input type="hidden" name="location" value={slug} /></label>
        <p className="form-note form-wide">Applying elsewhere? {location.availableLocations.filter(item => !item.comingSoon && item.slug !== slug).map(item => <a key={item.slug} href={`/careers/${item.slug}`}>{item.name} ↗ </a>)}</p>
        <label className="form-wide">Role you’re interested in<select name="role" required defaultValue=""><option value="" disabled>Select a role</option>{location.hiringRoles.map((role) => <option key={role}>{role}</option>)}</select></label>
        <label className="form-wide">Tell us about yourself<textarea name="message" maxLength={5000} rows={4} required /></label>
        <label className="form-wide file-field">Resume (PDF, DOC, or DOCX; 3 MB max)<input name="resume" type="file" accept=".pdf,.doc,.docx" required /></label>
        <button className="button button-red" type="submit">{location.careerPage?.submitLabel || "Submit application"} →</button>
        <p className="form-note">Applications go to the selected restaurant team.{location.hiringEmail && <> Prefer email? <a href={`mailto:${location.hiringEmail}`}>{location.hiringEmail}</a></>}</p>
      </SubmissionForm></>}
      </div>
    </section>
  </main>;
}
