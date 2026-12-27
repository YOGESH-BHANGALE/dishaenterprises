# DishaEnterprises — Agricultural Irrigation Components Platform

A production-ready **Product Catalogue, Multi-Product Requirement Selection, and Enquiry Management Platform** built for **DishaEnterprises** using Next.js App Router, TypeScript, Tailwind CSS, Supabase PostgreSQL, Resend, and WhatsApp Business Cloud API.

> **Important Architecture Note:** This platform is strictly a requirement enquiry and quotation workflow — it deliberately avoids shopping carts, payment gateways, and commercial checkout flows.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Radix/shadcn UI primitives, Lucide Icons, Framer Motion, React Hook Form, Zod, Sonner
- **Backend & Architecture:** Next.js Server Components, Route Handlers, strict **MVC + Repository + Service** layering
- **Database, Auth & Storage:** Supabase PostgreSQL (with Row Level Security), Supabase Auth (`@supabase/ssr` cookie sessions + `proxy.ts`), Supabase Storage (`product-images` bucket)
- **Notifications:** Resend (HTML owner & customer emails) + Meta WhatsApp Business Cloud API (with prefilled click-to-chat fallback)
- **Testing:** Vitest, React Testing Library, Playwright E2E

---

## 1. Project Installation

```bash
npm install
```

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

---

## 2. Environment Variables & Credential Sources

Configure `.env.local` using the variables documented in `.env.example`:

| Variable | Visibility | Where to Obtain / Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase Dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase Dashboard → Project Settings → API → `anon` / Publishable Key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Supabase Dashboard → Project Settings → API → `service_role` key |
| `RESEND_API_KEY` | **Server-Only** | [Resend](https://resend.com/api-keys) API Keys |
| `OWNER_EMAIL` | **Server-Only** | Email address that receives every new customer enquiry alert |
| `EMAIL_FROM` | **Server-Only** | Verified sender address in Resend (e.g., `DishaEnterprises <enquiries@yourdomain.com>`) |
| `WHATSAPP_ACCESS_TOKEN` | **Server-Only** | Meta for Developers → WhatsApp → System User Permanent Token |
| `WHATSAPP_PHONE_NUMBER_ID` | **Server-Only** | Meta for Developers → WhatsApp → API Setup → Phone Number ID |
| `OWNER_WHATSAPP_NUMBER` | **Server-Only** | Owner WhatsApp number with country code (e.g., `9198XXXXXXXX`) |
| `WHATSAPP_TEMPLATE_NAME` | **Server-Only** | Approved Meta WhatsApp utility template name (optional; falls back to text/manual link) |
| `WHATSAPP_API_VERSION` | **Server-Only** | Meta Graph API version (default: `v22.0`) |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical URL of the deployment (e.g., `https://dishaenterprises.com`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public (Optional) | Cloudflare Turnstile widget site key |
| `TURNSTILE_SECRET_KEY` | **Server-Only** (Optional) | Cloudflare Turnstile secret key. **Leave both Turnstile keys empty for now:** the enquiry form has no Turnstile widget yet, so setting them makes the server reject every enquiry |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL` | Public (Optional) | Google Maps Embed URL (can also be set in Admin → Website Settings) |

---

## 3. Supabase Project, Database Migrations & Storage Setup

1. Create a new project in [Supabase](https://supabase.com/dashboard).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the migration scripts in order:
   - `supabase/migrations/0001_initial_schema.sql` — creates `categories`, `products`, `inquiries`, `inquiry_items`, `notification_logs`, `admin_profiles`, and `site_settings` with foreign keys, indexes, and `updated_at` triggers.
   - `supabase/migrations/0002_rls_and_storage.sql` — enables Row Level Security across all tables, defines `public.is_admin()`, locks down enquiries/admin settings, and provisions the `product-images` Storage bucket (`5 MB` max, JPEG/PNG/WebP/AVIF) with admin-only write policies.
   - `supabase/migrations/0003_restrict_image_listing.sql` — stops the public key from listing every file in `product-images`. Public image URLs keep working.
3. Run `supabase/seed.sql` in the SQL Editor to populate:
   - Default `site_settings` (update real business info in `/admin/settings`).
   - All **7 initial categories**:
     1. Connectors & Fittings
     2. Grommet
     3. Take-off
     4. End Cap
     5. Punch
     6. Stakes
     7. Black Ghadi Pipe (Black Lay-Flat Agricultural Pipe — strictly Black unless customized in Admin)
   - Starter catalogue products with configurable specifications and sizes.

> **Alternative via Supabase CLI:**
> ```bash
> supabase db push
> ```

---

## 4. Creating an Admin Account

1. Go to **Supabase Dashboard → Authentication → Users → Add User** and create an email/password account for the site owner.
2. Copy the new user's **UUID**.
3. Run the following SQL in Supabase SQL Editor:
   ```sql
   INSERT INTO public.admin_profiles (id, role)
   VALUES ('PASTE-AUTH-USER-UUID-HERE', 'super_admin');
   ```
4. Navigate to `/admin/login` and sign in. Every `/admin/*` route and `/api/admin/*` endpoint verifies both Supabase Auth cookies (`proxy.ts`) and `admin_profiles` membership on the server.

---

## 5. WhatsApp Business Cloud API Setup

1. In [Meta for Developers](https://developers.facebook.com/), create an app with the **WhatsApp** product enabled.
2. Add your business phone number and generate a permanent **System User Access Token** with `whatsapp_business_messaging` permission.
3. Create an approved **Utility Message Template** in WhatsApp Manager (recommended so business-initiated alerts deliver outside the 24-hour customer session window) with 7 body variables:
   - `{{1}}` Reference Number
   - `{{2}}` Customer Name
   - `{{3}}` Mobile Number
   - `{{4}}` Location
   - `{{5}}` Selected Products Summary
   - `{{6}}` Customer Message
   - `{{7}}` Submitted Timestamp (IST)
4. Set `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `OWNER_WHATSAPP_NUMBER`, and `WHATSAPP_TEMPLATE_NAME` in `.env.local`.
5. **Fallback behavior:** If WhatsApp Cloud API credentials are omitted or delivery fails, the enquiry remains safely stored in Supabase, the failure/skip is logged in `notification_logs`, and the customer success page + admin enquiry screen provide a prefilled click-to-chat (`wa.me`) link (explicitly noting that the sender must press Send).

---

## 6. Resend Email Configuration

1. Create an account at [Resend](https://resend.com/) and verify your sending domain.
2. Generate an API key and set `RESEND_API_KEY`, `OWNER_EMAIL`, and `EMAIL_FROM` in `.env.local`.
3. Owner alerts use subject `New Product Enquiry - DishaEnterprises - [Reference ID]`. If a customer provides a valid email, an acknowledgement email is also sent. Failed deliveries never discard the saved enquiry and can be retried from `/admin/enquiries/[id]`.

---

## 7. Running Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 8. Running Checks & Tests

```bash
# TypeScript check
npm run typecheck

# ESLint
npm run lint

# Unit & integration tests (Vitest)
npm test

# Production build
npm run build

# End-to-end tests (Playwright)
npm run test:e2e
```

To run the full live Supabase E2E flow (`browse → select multiple products → submit enquiry → verify saved → admin login → update enquiry status`), configure `.env.local` with seeded Supabase data and run:

```bash
E2E_LIVE_SUPABASE=1 E2E_ADMIN_EMAIL="admin@example.com" E2E_ADMIN_PASSWORD="your-password" npm run test:e2e
```

---

## 9. Production Deployment (Vercel)

1. Push your repository to GitHub/GitLab/Bitbucket.
2. Import the project into **Vercel**.
3. Add all environment variables from `.env.example` under **Project Settings → Environment Variables**.
4. Update `NEXT_PUBLIC_SITE_URL` to your production domain (for canonical links, Open Graph metadata, `sitemap.xml`, and `robots.txt`).
5. Deploy!
