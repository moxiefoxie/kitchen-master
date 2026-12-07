# Kitchen Master website

## Current release operations (December 2026)

The website is deployed at https://kitchen-master-two.vercel.app with Strapi at
https://devoted-angel-d525a2a640.strapiapp.com. The planned canonical URL is
https://www.kitchenmasterusa.com. DNS cutover and owner handover are pending.
The live testing sender/recipients must be replaced with owner-approved accounts
before launch. Specials remain unchanged. This section supersedes historical setup
notes below; [the launch checklist](docs/launch-checklist-review.html) tracks evidence
and outstanding decisions.

Use Node 24 LTS (CI) and `npm ci` in each repository. Both repositories have pinned
GitHub Actions workflows for clean install, production build, focused tests,
dependency regression checks, isolated smoke tests, and full-history secret scanning.
`npm run build` automatically runs `prebuild` checks. New dependency advisories or
severity increases fail; the CMS's five documented upstream advisories remain visible
in the raw audit (20 affected dependency paths). Read `cms/docs/security-backports.md`
before changing the baseline or patch files. Never refresh it merely to make CI green.

```sh
npm run build
npm run test:smoke
node scripts/check-live.mjs https://kitchen-master-two.vercel.app
# In the separately cloned CMS repository:
npm run build
npm run test:smoke
```

Unit tests run with a minimal environment so hosting credentials, mail settings and proxy flags cannot affect mock requests. Website smoke tests boot a real Next server with a loopback CMS/mail sink, test all
five form paths, failure cases and real 60-second cache expiry, and send no mail.
CMS smoke tests boot an empty temporary SQLite database with generated secrets,
inactive mail, public/preview/authorization checks, concurrent rate-limit checks,
and a local SQLite backup integrity rehearsal. This is **not** evidence of a restored
Strapi Cloud production backup. Tests clean up their processes and databases.
`CMS_SMOKE_TEST=1` permits loopback CMS URLs only outside Vercel; never configure it
in hosting. Keep staging mail disconnected and do not import active sender accounts.

Published CMS responses use explicit public fields and compact JSON. Relation scopes
contain slugs rather than repeated restaurant objects. Next revalidates content every
60 seconds; the proxy advertises 60 seconds of browser caching, so allow roughly two
minutes plus background refresh for already-open tabs. Draft previews and form routing
always use uncached reads. CMS requests have bounded timeouts. The approved menu
snapshot remains the homepage fallback; sync it deliberately with `npm run menu:sync`.
Images use responsive Next optimization for local assets and our exact Strapi media
hostname; other editor-provided sources retain browser delivery. Replace media with a
new URL when changing an asset because optimized images cache for at least a day.

Forms cap resumes at 3 MiB, validate signatures/fields and reject cross-site requests.
A cheap memory limiter plus a shared SQL counter allow ten attempts per ten-minute
window per hashed network identifier. The existing server-only `WEBSITE_MAIL_TOKEN`
secures that counter and the mail bridge. No raw IP is stored in the counter. Expired
buckets are removed during the next request; platform edge protections remain useful
for volumetric attacks. Vercel's trusted `x-vercel-forwarded-for` header is used in
production; self-hosted proxies must sanitize forwarded headers themselves.

`GET /api/health` checks live CMS content and returns 200/503 without secrets. Point an
owner-controlled uptime service at it and the homepage after account setup. It does
not test email delivery. Server failures include an opaque request ID, route and
status; form bodies/resumes are never logged by application code. Sentry is wired but
requires owner DSN/project settings and a verified test event. Tracing/replay remain
disabled. Instagram connects only after a visitor chooses to load the feed; no analytics
has been enabled. Hosting log retention and alert recipients still require handover.

See [operations runbook](docs/operations-runbook.html) for deployment, rollback,
production backup/restore, access boundaries and incident steps.


This repository contains the Next.js website. The Strapi CMS is maintained in a
separate repository and is commonly cloned into `cms/` for a two-terminal local
workflow. The two directories have separate Git histories; commits made in one
repository do not include changes from the other.

The project consists of:

* **Frontend:** Next.js 16 / React 19
* **CMS:** Strapi 5 in [`moxiefoxie/kitchen-master-cms`](https://github.com/moxiefoxie/kitchen-master-cms)
* **Local CMS database:** SQLite
* **Frontend port:** `3000`
* **CMS port:** `1337`

The frontend requires Node.js `>=22.13.0`, while the CMS supports Node.js 20–26. **Node 22.x is therefore a good choice for the whole project.**

## Project and service links

| Service | Purpose | URL |
| --- | --- | --- |
| Production website | Public site | <https://kitchen-master-two.vercel.app> |
| Vercel project | Deployments, logs, domains, and website environment variables | <https://vercel.com/nasa-capstone/kitchen-master> |
| Production CMS admin | Edit and publish live content | <https://devoted-angel-d525a2a640.strapiapp.com/admin> |
| Production CMS API | Verify the public content feed | <https://devoted-angel-d525a2a640.strapiapp.com/api/kitchen-master-content> |
| Strapi Cloud | CMS deployments, runtime logs, and cloud environment variables | <https://cloud.strapi.io> |

Access is account-based. Ask an owner to invite you to the **NASA Capstone**
Vercel team, the Strapi Cloud project, and the Strapi production admin. Strapi
Cloud access and Strapi admin access are separate permissions.

## Fastest local start: website with the cloud CMS

This is the quickest way to work on the website without running Strapi locally.
The public content route does not currently require an API token.

```bash
git clone https://github.com/moxiefoxie/kitchen-master.git
cd kitchen-master
npm ci
```

Create `.env.local` in the repository root:

```env
STRAPI_URL=https://devoted-angel-d525a2a640.strapiapp.com
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Then run `npm run dev` and open <http://localhost:3000>. This reads published
content from the production CMS, so do not use draft-preview URLs unless you
have been given the matching preview secret. CMS-driven pages work with this
minimal file; local form and campaign delivery additionally requires the
Strapi mail bridge variables and a connected MagicMail account.

## Connect this checkout to Vercel

The project is owned by the **NASA Capstone** team and is named
`kitchen-master`. From the website repository:

```bash
npx vercel login
npx vercel link --project kitchen-master
```

Choose the NASA Capstone team and the existing `kitchen-master` project when
prompted. Linking creates a local `.vercel/` directory, which is ignored by Git.

Useful commands after linking:

```bash
# Open the linked project in the Vercel dashboard
npx vercel open

# List variable names without downloading their values
npx vercel env ls

# Run Next.js with Vercel Development variables without writing them to disk
npx vercel env run -- npm run dev

# Alternatively, write Development variables to the ignored .env.local file
npx vercel env pull .env.local

# Create a preview deployment
npx vercel deploy

# Deploy to production; use intentionally
npx vercel deploy --prod
```

Normal GitHub workflow is preferred: branches and pull requests create Preview
deployments, while the configured production branch (`main`) deploys to
Production. Use the Vercel dashboard for deployment status, runtime logs, and
environment-variable changes. A changed Production variable requires a new
deployment before the running site receives it.

Never commit `.env.local`, `.vercel/`, API keys, or values copied from Vercel.
The website mail token belongs in Vercel and Strapi environment settings, never in the repository.
See Vercel's official [`vercel link`](https://vercel.com/docs/cli/link) and
[`vercel env`](https://vercel.com/docs/cli/env) references for current CLI
options.

## Current production integration notes

* `STRAPI_URL` points Vercel to the Strapi Cloud application above.
* `STRAPI_MAIL_URL` and `WEBSITE_MAIL_TOKEN` are website/Vercel variables because the
  Next.js form routes submit mail to Strapi.
* The local implementation now uses MagicMail with Savannah’s Google Workspace
  address. Production still requires deploying both repositories, configuring
  the bridge secrets, and connecting its sending account in the deployed CMS.
* Contact, private-dining, careers, and franchise recipients are managed in
  Strapi. Location-specific recipients live on each **Location** record, and
  the franchise fallback lives in **Site Settings**.
* `STRAPI_PREVIEW_SECRET` in Vercel must match `PREVIEW_SECRET` in Strapi Cloud
  for draft previews to work.

---

## 1. Install the prerequisites

You will need:

* Git
* Node.js **22.13 or newer**
* npm

Check your installed versions:

```bash
node --version
npm --version
git --version
```

Your Node version should be at least:

```text
v22.13.0
```

If you use `nvm`, you can switch to Node 22 with:

```bash
nvm install 22
nvm use 22
```

---

# 2. Clone both repositories

Open Terminal, PowerShell, or the integrated terminal in VS Code.

```bash
git clone https://github.com/moxiefoxie/kitchen-master.git
cd kitchen-master
git clone https://github.com/moxiefoxie/kitchen-master-cms.git cms
```

The nested `cms/` checkout is ignored by the website repository on purpose. Run
Git commands from the appropriate directory:

```bash
# Website status
git status

# CMS status
git -C cms status
```

The important project structure is approximately:

```text
kitchen-master/
│
├── app/                 # Next.js website
├── public/              # Website images/static files
├── cms/                 # Separate kitchen-master-cms Git checkout
│   ├── config/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── package.json         # Frontend dependencies
├── package-lock.json
└── .env.example
```

---

# 3. Install the frontend dependencies

From the root `kitchen-master` directory:

```bash
npm ci
```

You can also use:

```bash
npm install
```

The root package contains Next.js 16.5.0, React 19.2.6, TypeScript, Tailwind, and the project's other frontend tooling.

---

# 4. Install the CMS dependencies

The CMS has its **own `package.json` and `node_modules`**, so its packages need to be installed separately.

From the project root:

```bash
cd cms
npm ci
```

Then return to the root:

```bash
cd ..
```

At this point you should have:

```text
kitchen-master/node_modules/
kitchen-master/cms/node_modules/
```

---

# 5. Configure the local Strapi CMS

Strapi needs its own environment file.

From the project root, on macOS/Linux:

```bash
cp cms/.env.example cms/.env
```

In PowerShell:

```powershell
Copy-Item cms/.env.example cms/.env
```

The supplied example looks roughly like this:

```env
HOST=0.0.0.0
PORT=1337

APP_KEYS=replace-me-1,replace-me-2,replace-me-3,replace-me-4
API_TOKEN_SALT=replace-me
ADMIN_JWT_SECRET=replace-me
TRANSFER_TOKEN_SALT=replace-me
JWT_SECRET=replace-me
ENCRYPTION_KEY=replace-me

PREVIEW_SECRET=replace-with-a-long-random-secret

FRONTEND_URL=http://localhost:3000

DATABASE_CLIENT=sqlite
DATABASE_FILENAME=.tmp/data.db
```

Replace the `replace-me` values with random secrets.

For local development, you can generate random values from the terminal with:

```bash
openssl rand -base64 32
```

Run that several times and use different values for:

```text
APP_KEYS
API_TOKEN_SALT
ADMIN_JWT_SECRET
TRANSFER_TOKEN_SALT
JWT_SECRET
ENCRYPTION_KEY
PREVIEW_SECRET
```

`APP_KEYS` needs four comma-separated values, for example:

```env
APP_KEYS=key1,key2,key3,key4
```

Keep whichever value you use for:

```env
PREVIEW_SECRET=
```

because we will reuse it in the frontend configuration.

---

# 6. You do NOT need to install a database

Local Strapi development is already configured to use SQLite:

```env
DATABASE_CLIENT=sqlite
DATABASE_FILENAME=.tmp/data.db
```

The database will live at:

```text
cms/.tmp/data.db
```

The repository's database configuration explicitly defaults to SQLite for local development, so PostgreSQL, MySQL, Docker, etc. are not required.

The `.tmp` database is intentionally ignored by Git.

---

# 7. Start Strapi

Open your **first terminal**.

From the project root:

```bash
cd cms
npm run develop
```

The CMS's `develop` command runs:

```text
strapi develop
```

and uses port `1337` by default.

Once Strapi has started, open:

```text
http://localhost:1337/admin
```

On the first run, Strapi should prompt you to create your local administrator account.

This account is only for your local CMS.

---

# 8. The local database seeds itself

You should **not have to manually recreate all of the restaurant content**.

When Strapi starts against an empty database, the project's bootstrap code automatically creates the initial:

* Restaurant locations
* Site settings
* Website pages
* Homepage sections
* Food menu categories
* Food menu items
* Drink categories
* Drink items

It also uploads the bundled website images from the root `public/images` folder into Strapi.

That means a fresh local SQLite database should populate itself the first time the CMS starts.

---

# 9. Verify that Strapi is working

With Strapi still running, visit:

```text
http://localhost:1337/api/kitchen-master-content
```

You should receive JSON containing things such as:

```json
{
  "locations": [],
  "settings": {},
  "menuCategories": [],
  "pages": [],
  "homepageSections": []
}
```

The actual arrays should contain the seeded content.

This endpoint is intentionally configured as a public endpoint, so you do **not** need a Strapi API token for normal local development.

---

# 10. Configure the frontend to use your local CMS

Now create this file in the **root of the repository**:

```text
.env.local
```

So the files look like:

```text
kitchen-master/
├── .env.local
├── package.json
├── app/
└── cms/
```

Add:

```env
STRAPI_URL=http://localhost:1337
STRAPI_PREVIEW_SECRET=YOUR_PREVIEW_SECRET
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Add only when testing email delivery locally:
# STRAPI_MAIL_URL=http://localhost:1337
# WEBSITE_MAIL_TOKEN=match_the_cms_value
```

Replace:

```text
YOUR_PREVIEW_SECRET
```

with the same value you placed in:

```text
cms/.env
```

under:

```env
PREVIEW_SECRET=
```

Email is managed in Strapi through **MagicMail** and **Insiders**. Resend is no
longer used by the website. Configure `STRAPI_MAIL_URL` and `WEBSITE_MAIL_TOKEN`
in the website environment, with the same token in Strapi. Strapi also needs a
stable `MAGIC_MAIL_ENCRYPTION_KEY`, `INSIDERS_UNSUBSCRIBE_SECRET`, and the public
website origin as `FRONTEND_URL`. Never expose these secrets in browser variables.

In Strapi → MagicMail, connect the prepared Google Workspace account for
`savannah@andrewandsavannahconsulting.com`, then activate it. Its SMTP defaults
are `smtp.gmail.com`, port 587, STARTTLS. Google requires an app password (when
available) or a Gmail OAuth connection configured with a Google Cloud client.
Do not enter the normal Google account password. Credentials are encrypted by
the plugin. The current account is deliberately inactive until authenticated.

Contact, private-dining, franchise and career forms send through the MagicMail
outbox to their CMS recipients. The visitor is the reply-to address; career
applications retain résumé attachments. Forms fail visibly if no sender is
active. Website signups are saved even before a sender is connected. A new
subscriber receives the editable welcome template (#1001) when sending is
available. Existing opt-outs are never silently resubscribed.

Use **Insiders** to view/search subscribers, opt someone out, select multiple
restaurants, preview a marketing template, queue a test to Savannah, and queue
a reviewed campaign. **MagicMail** manages templates, account credentials and
delivery logs/outbox. The example campaign (#1002) must have its demo copy
replaced before use. Each campaign freezes its preview and audience; new
signups are not added after preview. Unsubscribes are checked again before
queueing and cancel pending mail. Delivery can already be in progress when a
recipient unsubscribes. Campaign retries use stable per-recipient keys.

Every newsletter receives an unsubscribe link and the Suwanee mailing address.
GET displays confirmation; POST opts out, including RFC 8058 one-click POSTs.
Subscriber and campaign endpoints require a Strapi administrator permission;
website endpoints require the private integration token. No public generic
mail-send permission should be granted. Give the owner Insiders manage and the
appropriate MagicMail account/template/outbox permissions in their admin role.

The webhook integrations remain optional fallbacks only when the Strapi bridge
is not configured. Old Resend HTML and draft-script files are historical assets;
they are not used by the active signup or form flow.

To configure a restaurant, open **Content Manager → Location** in Strapi and
set **Hiring Email**. You can also set **Hiring Roles** to a JSON array such as
`["Server", "Bartender", "Kitchen"]`; those values become that location's role
options on `/careers/{location-slug}`. Publish the location after editing it.

Contact and private-dining forms are also location-aware. Configure each
restaurant's **Contact Email** and **Private Dining Email** under **Content
Manager → Location**. Configure the global **Franchise Email** under **Site
Settings**. `INQUIRY_WEBHOOK_URL` receives the validated form with a trusted
`recipientEmail` field and must use that value as the message destination.

The seeded testing recipient is `savannah@andrewandsavannahconsulting.com` for contact, private
dining, careers, and franchise inquiries. Those fields remain editable in
Strapi. The initial email setup migrates existing form recipients to Savannah
once. Later owner edits are preserved.

## Global content and location overrides

### Location hero videos

In **Content Manager → Location**, select any restaurant and upload an optional
**Hero Video**. Keep **Hero Image** set as the fallback, then save and publish.
This applies to both open and coming-soon locations, on the homepage after
selecting a restaurant and on its `/locations/{slug}` page.

Use a short, compressed MP4 encoded with H.264 for broad browser compatibility.
The video plays muted and loops without visible playback controls. The image stays visible
while loading, if playback is unavailable, or when the visitor prefers reduced
motion. Remove the video and publish to return to an image-only hero.


### Editing Midtown's coming-soon screen

Open **Content Manager → Location → Midtown Atlanta**. Keep **Location Status**
set to `coming-soon`, then edit these fields and publish the location:

- **Hero Image** changes the background photo.
- **Coming Soon Title** changes the first heading line (blank uses “Coming”).
- **Coming Soon Accent** changes the emphasized second line (blank uses “soon.”).
- **Coming Soon Description** adds a message below the heading. `{{location}}`
  inserts the restaurant name; blank hides the message on the homepage.
- **Coming Soon Label** changes the short label below Midtown in the location
  chooser, restaurant cards, and homepage footer (blank uses “Coming soon”).

These fields also apply to other locations with `coming-soon` status. The
regular Hero Title/Accent/Description remain available for when a restaurant
opens. **Homepage Section → Location Gateway** controls the chooser's shared
introduction, not Midtown's coming-soon copy.

Deploy the CMS schema and frontend changes for these controls to take effect.
Published edits can take about 60 seconds to appear; use Strapi Preview to
review saved drafts.

### Shared content and restaurant overrides

The site uses an inheritance model so editors do not have to duplicate every
page for every restaurant:

- In **Homepage Section**, leave **Location** empty to edit the global default.
  To customize one section for one restaurant, create another entry with the
  same **Section Key** and assign its **Location**.
- In **Site Page**, leave **Location** empty for the global Contact, Private
  Dining, Franchise, or Careers page. Create a second page with the same
  **Page Type** and assign a location to override that page for that restaurant.
  The slug can be unique; the website resolves these pages by Page Type and
  Location. The page's **Form Config** JSON controls form headings, submit
  labels, and select options, and can also be overridden by location.
- In **Location**, edit restaurant details, location hero copy and image,
  reservation/order links, social links, SEO, reviews, form recipients, and
  hiring roles.
- **Menu Category** and **Campaign** entries can be assigned to one or more
  locations. An entry with no locations is shared by every restaurant.
- **Site Settings** contains true site-wide fallbacks such as the default hero,
  social links, and franchise recipient.

After any edit, publish the entry. Location-specific content is preferred;
when it is absent, the frontend automatically falls back to the published
global entry.

For example:

**`cms/.env`**

```env
PREVIEW_SECRET=abc123-really-long-random-value
```

**root `.env.local`**

```env
STRAPI_URL=http://localhost:1337
STRAPI_PREVIEW_SECRET=abc123-really-long-random-value
HIRING_WEBHOOK_URL=https://example.com/your-hiring-workflow
INQUIRY_WEBHOOK_URL=https://example.com/your-inquiry-workflow
```

The frontend reads `STRAPI_URL` and proxies CMS requests through its own `/api/cms` endpoint.

### What about `STRAPI_API_TOKEN`?

The repository's root `.env.example` includes:

```env
STRAPI_API_TOKEN=
```

for its deployed Strapi setup.

For the current local setup, you can leave this out because `/api/kitchen-master-content` is explicitly configured with:

```ts
auth: false
```

in the CMS.

So your local `.env.local` can simply be:

```env
STRAPI_URL=http://localhost:1337
STRAPI_PREVIEW_SECRET=your-secret
```

---

# 11. Start the Next.js frontend

Leave Strapi running.

Open a **second terminal** and make sure it is in the root:

```text
kitchen-master/
```

Run:

```bash
npm run dev
```

The project's root `dev` script runs:

```text
next dev
```

Open:

```text
http://localhost:3000
```

You should now see the Kitchen Master site.

---

# 12. Verify the frontend can talk to Strapi

There are three useful URLs for troubleshooting.

### Website

```text
http://localhost:3000
```

This is the actual Kitchen Master website.

### Next.js CMS proxy

```text
http://localhost:3000/api/cms
```

A successful response should include:

```json
{
  "configured": true,
  "locations": [...],
  "settings": {...},
  "menuCategories": [...],
  "pages": [...],
  "homepageSections": [...]
}
```

The Next.js route takes the data from Strapi and transforms it into the format used by the frontend.

### Strapi directly

```text
http://localhost:1337/api/kitchen-master-content
```

This bypasses Next.js and lets you confirm whether the CMS itself is working.

---

# 13. Your normal development workflow

Once everything has been installed and configured, you do **not** need to repeat the installation steps every time.

You normally need two terminals.

## Terminal 1 — CMS

```bash
cd kitchen-master/cms
npm run develop
```

## Terminal 2 — Frontend

```bash
cd kitchen-master
npm run dev
```

Then use:

```text
Frontend:
http://localhost:3000

Strapi Admin:
http://localhost:1337/admin
```

---

# 14. Editing website content through Strapi

Go to:

```text
http://localhost:1337/admin
```

Your local Strapi project contains content types for:

* Locations
* Menu Categories
* Menu Items
* Site Pages
* Site Settings
* Homepage Sections

The frontend requests all of these through the custom Kitchen Master CMS endpoint.

After making changes, make sure the Strapi entry is **published** if you expect it to appear on the normal website.

The public-content controller normally requests the `published` version of the content.

---

# 15. Previewing draft content

The project also has support for draft previews.

Use the **Preview** button on the saved entry in Strapi. It opens the right
page and restaurant through `/api/preview`, validates the shared secret, and
issues a short-lived signed preview ticket. Draft requests bypass caches.
Opening `/?preview=1` directly does not authorize draft access.

---

# 16. If you only want to work on the frontend

Interestingly, **Strapi is optional if you only need to work on the basic frontend design**.

You can simply run:

```bash
git clone https://github.com/moxiefoxie/kitchen-master.git
cd kitchen-master
npm ci
npm run dev
```

and visit:

```text
http://localhost:3000
```

If `STRAPI_URL` isn't configured, the frontend API returns:

```json
{
  "configured": false
}
```

and the homepage retains its hard-coded default locations, text, menus, and other fallback content.

So:

### Frontend-only development

```text
Next.js → built-in fallback content
```

### Full local development

```text
Next.js → /api/cms → local Strapi → local SQLite
```

For most development on this project, I would use the **full local setup** so that what you're seeing matches the CMS-driven production architecture.

---

# 17. Useful commands

## Frontend

Run development server:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Start a previously built production version:

```bash
npm run start
```

Run linting:

```bash
npm run lint
```

Run tests:

```bash
npm test
```

These commands are defined in the root `package.json`.

## CMS

From `cms/`:

```bash
npm run develop
```

Development mode with automatic reload.

```bash
npm run build
```

Build the Strapi admin application.

```bash
npm run start
```

Run Strapi without development auto-reloading.

These commands are defined separately in `cms/package.json`.

---

# 18. Resetting your local CMS

Because local development uses SQLite, your CMS database is:

```text
cms/.tmp/data.db
```

If you ever want to completely reset your local Strapi content:

1. Stop Strapi
2. Delete the `cms/.tmp` directory
3. Run:

```bash
cd cms
npm run develop
```

The database will be created again and the Kitchen Master bootstrap code will seed a fresh set of initial data.

**Warning:** this deletes any CMS changes you made locally.

---

# 19. Common problems

## `node` is an unsupported version

Check:

```bash
node --version
```

Use Node 22.13+.

If you have `nvm`:

```bash
nvm use 22
```

---

## `next: command not found`

You probably haven't installed the root dependencies.

From:

```text
kitchen-master/
```

run:

```bash
npm ci
```

---

## `strapi: command not found`

The CMS dependencies haven't been installed.

Run:

```bash
cd cms
npm ci
npm run develop
```

---

## Website runs but CMS content isn't appearing

First check:

```text
http://localhost:1337/api/kitchen-master-content
```

If that doesn't work, the issue is on the Strapi side.

If it does work, check:

```text
http://localhost:3000/api/cms
```

If that says:

```json
{
  "configured": false
}
```

make sure the root `.env.local` contains:

```env
STRAPI_URL=http://localhost:1337
```

Then restart the Next.js development server.

---

## `/api/cms` returns `502`

The Next.js route returns a `502` when it is configured for Strapi but cannot successfully retrieve the Strapi content.

Check that:

```text
http://localhost:1337
```

is running and that:

```text
http://localhost:1337/api/kitchen-master-content
```

returns JSON.

---

## I changed something in Strapi and don't immediately see it

The Next.js CMS fetch is configured with a **60-second revalidation period**, so CMS responses may be cached briefly.

Also verify that the entry is published rather than only saved as a draft.

---

# 20. Quick-start cheat sheet

For a brand-new machine:

```bash
# Clone
git clone https://github.com/moxiefoxie/kitchen-master.git
cd kitchen-master

# Frontend dependencies
npm ci

# CMS dependencies
cd cms
npm ci

# Create CMS environment
cp .env.example .env

# Edit cms/.env and replace the secret values

# Return to root
cd ..

# Create .env.local containing:
# STRAPI_URL=http://localhost:1337
# STRAPI_PREVIEW_SECRET=<same value as cms PREVIEW_SECRET>
```

Then run these simultaneously:

**Terminal 1**

```bash
cd kitchen-master/cms
npm run develop
```

**Terminal 2**

```bash
cd kitchen-master
npm run dev
```

Open:

```text
Website
http://localhost:3000

CMS
http://localhost:1337/admin
```

That's the complete local development environment.

## Menu filters, photos, restaurant selection, and previews

- **Menu Item → Image** uses the Strapi Media Library. The one-time startup
  migration attaches existing food photography to Berkshire Pork, Chimichurri
  Lamb Chops, and Szechuan Wontons where an image is missing. It updates draft
  and published rows independently and does not publish other pending edits.
  A second one-time demo migration fills every empty image in **Appetizers**
  and **Zero Proof** with existing food/drink photography. Owners can replace
  each image through **Menu Item → Image**; replacements are never overwritten.
- **Allergen filters** use the allergens already assigned to each menu item.
  Items are hidden when any tag matches a guest's exclusions. The optional
  **Allergens Reviewed** field is internal and does not gate the menu filter.
- **Locations** accepts multiple restaurants on menu categories, menu items,
  homepage sections, pages, happenings, and campaigns. Selected locations take
  precedence over the older Restaurant scope dropdown. Leave Locations empty
  and scope `all` for global content; existing single-location entries continue
  to work. A menu item must also belong to a category available at that location.
- Use **Preview** in Strapi after saving the entry. The preview resolves the page
  slug, restaurant, and menu category. Draft requests bypass caches and require
  the shared `PREVIEW_SECRET` / `STRAPI_PREVIEW_SECRET`. The website issues a
  signed 30-minute preview ticket so embedded previews also work when Safari
  blocks third-party cookies. Reopen Preview after expiration. A bare
  `?preview=1` URL no longer grants draft access.
- The startup migration replaces only the old Frisco reservation landing page,
  Southlake phone reservation link, shared Texas Instagram handle for Southlake,
  and missing Southlake Google link. Custom editor-provided destinations remain
  intact. Both Texas restaurants now link to their verified Resy venue pages.

Deploy the CMS repository first, then the frontend repository. The local CMS
schema/content changes do not update Strapi Cloud until that repository deploys.
The preview secrets must match on both services and `FRONTEND_URL` must name the
website where the new `/api/preview` route is deployed.

Focused regression checks (Node 22.18+):

```bash
node --test tests/menu-behavior.test.mjs
node --test cms/tests/preview.test.mjs
```

## Launch preparation (December 2026)

See [owner setup and domain/billing plan](docs/owner-launch-plan.html). The intended canonical host is `https://www.kitchenmasterusa.com`. DNS/account transfer is a separate owner-coordinated cutover.

The homepage server-renders published CMS menus, with a checked-in approved snapshot when the CMS is unavailable. After publishing menu edits, run `npm run menu:sync`, review the diff and commit the new snapshot. Run `npm run build`, `npm test` and `npm run lint` before release.

Sentry error monitoring is prepared but inactive until the owner’s project DSN is configured; see `.env.example`. Source-map uploads require a server-only build token. Tracing and session replay are off.

The old Vinext/Cloudflare/D1 starter tooling has been removed; this project builds and serves through Next.js and Vercel. The CMS remains a separate Git repository.
