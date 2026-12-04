import { getPublicContent } from '@/lib/publicContent';
import ownerInformation from '@/lib/ownerInformation.json';
import Link from "next/link";
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('Privacy notice | Kitchen Master', 'How Kitchen Master uses website inquiries, job applications, newsletter signups and technical information.', '/privacy');
export default async function PrivacyPage() {
  const content = await getPublicContent();
  const operators = Object.entries(ownerInformation).map(([slug, fallback]) => {
    const published = content?.locations?.find((location: { slug: string }) => location.slug === slug);
    return { slug, ...fallback, ...(published?.legalEntity && published?.privacyEmail ? published : {}) } as typeof fallback & { slug: string };
  });
  return <main className="privacy-page" id="main-content" tabIndex={-1}>
    <Link href="/">← Kitchen Master</Link>
    <h1>Privacy notice</h1>
    <p>Last updated December 4, 2026. This notice covers the Kitchen Master website and its inquiry, application and email signup forms.</p>
    <h2>Restaurant operators</h2>
    <p>The restaurant businesses responsible for inquiries and applications are:</p>
    <ul>{operators.map(location => <li key={location.slug}><strong>{location.name}: {location.legalEntity}</strong> — {location.address}, {location.city}. Privacy contact: <a href={`mailto:${location.privacyEmail}`}>{location.privacyEmail}</a>.</li>)}</ul>
    <p>For privacy questions about any of these restaurants, email <a href="mailto:ian@bionewusa.com">ian@bionewusa.com</a>.</p>
    <h2>Information you share</h2>
    <p>Contact, private dining and franchise forms collect the details you enter, including your name, email, phone number, chosen restaurant and message. Event inquiries also include your preferred date, guest count and occasion. Franchise inquiries include your target market, experience and investment range. We use these details to route your inquiry and respond.</p>
    <p>Job applications collect contact details, restaurant and role preferences, your message and resume so the restaurant team can review your application and contact you. Please do not send government identification numbers, bank or payment details, or other sensitive information through these forms.</p>
    <h2>Kitchen Master Insiders</h2>
    <p>When you join, we record your email address, preferred restaurant and signup consent so we can send restaurant news, events and offers. You can unsubscribe using the link in a marketing email. We keep an unsubscribe record to help prevent further marketing messages. Submitting an inquiry or job application does not sign you up for marketing emails.</p>
    <h2>Website operation and location</h2>
    <p>Our hosting and content services process technical information needed to serve and protect the website, such as network addresses, request information and operational logs. Form protections may use a temporary, hashed network identifier to limit repeated requests. Browser local and session storage remember dismissed announcements and popups.</p>
    <p>If you select “Use my current location,” your browser asks for permission. The website uses that location in your browser to find the nearest restaurant. You can instead choose a restaurant manually and manage location permission in your browser.</p>
    <p>Error monitoring, when enabled, helps diagnose website failures. The website’s error-reporting configuration removes form contents, contact details and sensitive URL parameters from reports; session replay is not enabled.</p>
    <h2>Services involved</h2>
    <p>Website submissions pass through our website hosting, content management and email delivery services to the relevant restaurant or business team. The website uses Vercel hosting and Strapi content services. Messages, applications and attachments may be held in the email delivery queue and receiving mailboxes. Newsletter subscription and unsubscribe records are held in the content system.</p>
    <p>Ordering, reservations, maps and social media may take you to other providers. The Instagram feed connects to Instagram only after you choose to load it. Loading it may allow Instagram to use cookies and process information about your visit. Those providers handle information under their own privacy notices. Please review their notices before sharing information; payment and reservation details entered on those services are handled there.</p>
    <h2>Your choices and requests</h2>
    <p>You can choose which optional information to provide, decline browser location access, and unsubscribe from marketing emails. To ask about information you submitted, request a correction or deletion, or raise a privacy concern, <a href="mailto:ian@bionewusa.com">email our privacy contact</a> and identify the restaurant involved. Please do not include sensitive documents with your initial request. The team may need to verify a request before changing or disclosing a record.</p>
    <p>Records can exist in the content system, delivery logs, mailboxes and backups. Contact the team about retention or deletion of a particular inquiry, application or subscription; applicable recordkeeping requirements may affect how a request is handled.</p>
    <h2>Updates</h2>
    <p>We will update this page when the website’s information practices change. The date above identifies the latest revision.</p>
  </main>;
}
