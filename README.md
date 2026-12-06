# Ereto Namunyak CBO - Official Web Platform & Administrative Management System

A modern, database-driven website and administration platform developed for **Ereto Namunyak Community-Based Organization (CBO)**, based in Kajiado and Narok, Kenya.

---

## 1. Visual Identity & Brand Palette

- **Primary Color:** Forest Green (`#176B45`) – Stewardship, climate action, agriculture, life.
- **Secondary Color:** Golden Yellow (`#F4B942`) – Warmth, community dawn, prosperity.
- **Background:** Pure White (`#FFFFFF`) & Subtle Tint (`#F8FAF9`).
- **Accent:** Light Green (`#E8F5E9`).
- **Typography:** `Plus Jakarta Sans` & `Outfit`.
- **Visuals:** Three.js interactive 3D hero visualization, GSAP scroll-triggered entrance animations, and authentic field photography.

---

## 2. Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (Strictly separated files; no React, Vue, or Angular).
- **Backend:** Node.js, Express.js.
- **Database:** Supabase PostgreSQL (with automatic zero-config local SQLite fallback for seamless out-of-the-box local runs).
- **Libraries & Integrations:**
  - **Three.js:** Interactive 3D community globe & particle visualization (`/js/three-hero.js`).
  - **GSAP & ScrollTrigger:** Staggered card animations, scroll reveal, animated numerical counters (`/js/gsap-animations.js`).
  - **Font Awesome 6:** Modern vector iconography.
  - **Paystack API:** Hosted checkout, signed webhooks, live transaction verification, and automated receipts (`/config/paystack.js`).
  - **Nodemailer:** Transaction receipts, volunteer/member confirmations, admin password resets (`/config/mailer.js`).
  - **Bcrypt.js:** Secure password hashing.
  - **Express Session:** HttpOnly server-side cookie sessions.

---

## 3. Public Website Pages

1. **Homepage (`/index.html`):**
   - Interactive Three.js 3D hero visualization & GSAP title reveal.
   - Animated statistics banner (`35,000+` Trees planted, `480+` Students sponsored, `350+` Women empowered, `180+` PWSN assisted).
   - About & Philosophy section explaining the cultural meaning of *Ereto Namunyak* (mutual upliftment and community fortune).
   - Dynamic strategic focus areas.
   - Featured projects with live funding meter.
   - Leadership preview with authentic photos.
   - Quick Paystack donation callout.
   - Field stories & photo gallery preview.
2. **Mission & Values (`/mission.html`):** Vision, mission, core values, and deep-dive into all 6 pillars.
3. **Projects Catalog (`/projects.html`):** Filterable projects catalog with category buttons and real-time search.
4. **Project Details (`/project-detail.html?slug=...`):** Full narrative, impact objectives, target and raised amounts, and direct donation checkout trigger.
5. **Our Team (`/team.html`):** Complete leadership team profiles, biographies, and departmental roles.
6. **Join Us (`/join.html`):** Dual-tab interactive forms to register as a Member or apply as a Volunteer Champion.
7. **Donate (`/donate.html`):** Secure Paystack checkout with preset amounts (KES 100, 500, 1,000, 5,000) and custom amounts.
8. **Payment Callback (`/payment-callback.html`):** Direct server-to-server Paystack verification and official receipt generator.
9. **Photo Gallery (`/gallery.html`):** Categorized gallery with high-resolution lightbox modal.
10. **News & Events (`/news.html`):** Field dispatches and upcoming community calendar.
11. **Contact (`/contact.html`):** Official inquiry form, physical address, WhatsApp helpline, and interactive FAQs.
12. **Dynamic XML Sitemap (`/sitemap.xml`):** Automatically indexes all pages and newly published project slugs.

---

## 4. Administrative Management System

- **Admin Access URL:** `/admin` (Redirects to `/admin/login` if unauthenticated).
- **Admin Login:** `/admin/login`.
- **Admin Dashboard:** `/admin/dashboard`.

### Role-Based Access Control (RBAC):
- **Super Administrator:** Universal access, user management, audit logs, financial reports, settings.
- **Content Administrator:** Manage projects, news, events, team members, mission, and gallery.
- **Finance Administrator:** Audit donations, verify Paystack transactions, financial logs.
- **Editor:** Draft articles, project updates, and review inquiries.

### Dashboard Modules:
- **Overview & Analytics:** Real-time aggregated stats (total KES raised, active projects, members, volunteers, recent donation records, audit feed).
- **Projects Management:** Add, edit, publish, archive, and delete projects with image uploads. Newly published projects automatically appear on the public site without code modification.
- **Mission Pillars:** Add and edit organizational strategic areas.
- **Team Management:** Add, edit, and reorder leadership members with photo upload.
- **News & Articles:** Publish field stories and press releases with cover images.
- **Events Management:** Schedule community marathons, tree planting days, and workshops.
- **Photo Gallery:** Upload field photographs with category tags and captions.
- **Donations & Paystack Audits:** Real-time transaction history with one-click live status verification against the Paystack API.
- **Membership & Volunteers:** Review applications, approve/decline, add notes.
- **Inquiries & Messages:** Read contact form submissions and reply directly via email.
- **Media Library:** Browse uploaded files and copy URLs.
- **Website Settings:** Update site name, tagline, email, phone, address, registration number, and hero texts.
- **Users & Roles (Super Admin):** Add administrators, assign roles, and toggle account status.
- **Activity Logs:** Complete audit trail tracking user email, IP address, action, and timestamp.

---

## 5. Quick Start & Installation

### Prerequisites
- Node.js (v24; tested on v24.22.3)
- npm (v9 or higher)

### Installation Steps

1. **Clone or navigate to the project directory:**
   ```bash
   cd Ereto
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Copy `.env.example` to `.env` and set the required values:
   ```env
   PORT=5000
   NODE_ENV=development
   APP_URL=http://localhost:5000
   SESSION_SECRET=replace-with-a-random-secret-at-least-32-characters

   # Supabase PostgreSQL (Optional - local SQLite fallback active if left empty)
   DATABASE_URL=postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
   SUPABASE_URL=https://[project-ref].supabase.co
   SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   PUBLIC_MEDIA_BUCKET=media

   # Paystack
   PAYSTACK_SECRET_KEY=your_test_secret_key
   PAYSTACK_CURRENCY=KES
   PAYSTACK_CALLBACK_URL=http://localhost:5000/payment-callback.html
   ```

4. **Seed Database & Initial Administrator:**
   ```bash
   npm run seed:admin
   ```
   Set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in `.env` before running the seeder. Use a unique, strong password; do not use example credentials on a public deployment.

5. **Start the Express Server:**
   ```bash
   npm start
   ```
   Or for auto-reload during development:
   ```bash
   npm run dev
   ```

6. **Open in Browser:**
   - Public Website: [http://localhost:5000](http://localhost:5000)
   - Admin Login: [http://localhost:5000/admin/login](http://localhost:5000/admin/login)
   - Admin Dashboard: [http://localhost:5000/admin/dashboard](http://localhost:5000/admin/dashboard)

---

## 6. Supabase PostgreSQL Configuration

To connect directly to your remote Supabase cloud database:

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor** in your Supabase dashboard.
3. Open `database/schema.sql` from this repository and run the query to create all tables, indexes, and constraints.
4. (Optional) Run `database/seed.sql` to populate the initial categories, projects, team members, and settings.
5. In Supabase, go to **Project Settings** > **Database** > **Connection string** > **URI** (Session Pooler or Direct).
6. Paste the connection string into `.env`:
   ```env
   DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
   SUPABASE_URL=https://[ref].supabase.co
   SUPABASE_ANON_KEY=eyJhbGciOi...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
   ```
7. Restart the server. The database abstraction layer will automatically connect to Supabase PostgreSQL!

---

## 7. Paystack Payment Configuration

New donations use Paystack's hosted checkout. Set a test or live secret key on the server:

```env
PAYSTACK_SECRET_KEY=your_paystack_secret_key
PAYSTACK_CURRENCY=KES
PAYSTACK_CALLBACK_URL=https://yourdomain.org/payment-callback.html
```

In the Paystack Dashboard, configure the webhook URL as
`https://yourdomain.org/api/donations/paystack-webhook`. The server validates
the `x-paystack-signature` against the raw request body before accepting events,
and verifies transaction status, amount, reference, and currency through the
Paystack API before marking donations complete. Keep the secret key server-side
and never commit it.

Previous-provider transaction references are retained as legacy records and
cannot be re-verified through Paystack; all new checkout sessions use Paystack.

---

## 8. Automated Testing

Run the included end-to-end integration test suite:
```bash
node tests/test-flow.js
```
Start the app first with a seeded test administrator and `PAYSTACK_SECRET_KEY`
set to a Paystack test key; the payment checks create a real test-mode checkout.
The test verifies:
- Public Projects & Team API.
- Admin Login & session cookie authentication.
- Role-based protected analytics endpoint.
- Paystack donation initialization and server-side transaction verification.
- Dynamic project addition via REST API.
- Instant public website visibility without source file edits.
- Dynamic XML sitemap generation.

---

## 9. Production Deployment on Vercel

The site and Express API deploy together to Vercel: public files are served as static assets, while `api/index.js` runs the Express app as a Vercel Function. PostgreSQL, sessions, and uploaded media use Supabase so data persists across function invocations.

1. Push the repository to GitHub and import it into Vercel. Keep `.env`, cookies, and the local SQLite database out of Git; never commit secrets.
2. Create a Supabase project. In its SQL Editor, run `database/schema.sql`, then run `database/seed.sql` if you want the sample content. Use the Supabase **session pooler** connection string as `DATABASE_URL`.
3. In Supabase Storage, create a **public** bucket named `media` (or choose another name and set `PUBLIC_MEDIA_BUCKET` to match).
4. Add these Vercel Environment Variables for Production and Preview as appropriate:
   - `NODE_ENV=production`
   - `DATABASE_URL` — Supabase PostgreSQL **transaction-pooler** URI (port `6543`). Serverless functions open many short-lived connections, and the session pooler (port `5432`) runs out of clients under load. If the password contains special characters such as `@`, URL-encode them (`@` becomes `%40`). The app pool is capped at 3 connections per instance on Vercel (override with `PG_POOL_MAX`).
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` — the service-role key is server-only; never add it to frontend code.
   - `PUBLIC_MEDIA_BUCKET=media`
   - `SESSION_SECRET` — a random secret with at least 32 characters.
   - `APP_URL` — the deployed HTTPS domain, for example `https://your-project.vercel.app`.
   - `PAYSTACK_SECRET_KEY`, `PAYSTACK_CURRENCY=KES`, and `PAYSTACK_CALLBACK_URL`. In the Paystack Dashboard, set the webhook URL to `https://yourdomain.org/api/donations/paystack-webhook`; the server independently verifies each webhook transaction before marking it complete.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` for outgoing email. Set `SMTP_FROM` to the organization's verified official mailbox. SMTP is required for automatic donor receipts as well as replies from the admin Messages tab; failed receipt delivery is retried by Paystack webhooks and the donor return page.
   - To send donors only the organization's receipt, disable Paystack's automatic customer transaction-receipt emails in the Paystack Dashboard. This notification is controlled by the Paystack account, not by the transaction-initialization API.
5. In Vercel, use the repository root as the project root, leave the Framework Preset as **Other**, and deploy. If a required variable is missing, the function now returns a JSON message naming it instead of crashing. No custom build or start command is needed; `vercel.json` routes requests to the Express function and includes the app's static/data files.
6. Create the first administrator once by running `npm run seed:admin` in a trusted local environment configured with the same production `DATABASE_URL`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, and optional `INITIAL_ADMIN_NAME`. Do not put these credentials in frontend code or commit them.
7. Verify the homepage, `/admin/login`, public APIs, admin login/session, Paystack callback, and Paystack webhook after deployment.

Vercel's request body limit means admin image uploads are limited to 4 MB and are sent to Supabase Storage. Existing files in `public/uploads` are part of the deployment; new uploads are stored in the configured public Supabase bucket. Vercel function storage is not persistent, so do not use the local SQLite fallback for deployment.

---

## 10. License & Support

Developed for **Ereto Namunyak ICT Team**.
All rights reserved &copy; 2026.
Registration Number: `CBO/KJD/2022/0488`.
Inquiries: `eretonamunyak@gmail.com` | Tel: `0719584657`.
