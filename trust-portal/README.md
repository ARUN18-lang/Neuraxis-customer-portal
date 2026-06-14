# Neuraxis Trust Portal

Secure client verification portal for collecting KYC data (PAN, Aadhaar, address, contact details). Visually aligned with the main Neuraxis site.

## Stack

- **Frontend:** Vite + React + Tailwind CSS v4 + Motion
- **Backend:** Supabase (PostgreSQL + private Storage + Edge Functions)
- **Bot protection:** Cloudflare Turnstile

## Run locally

```bash
cd trust-portal
npm install
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Run the migration in **SQL Editor** (paste contents of `supabase/migrations/001_client_kyc_submissions.sql`) or use Supabase CLI:
   ```bash
   supabase link --project-ref YOUR_REF
   supabase db push
   ```
3. Deploy edge functions:
   ```bash
   supabase functions deploy submit-kyc
   supabase functions deploy admin-doc-url
   ```
4. Set edge function secrets in Supabase Dashboard:
   - `TURNSTILE_SECRET_KEY` (optional in dev; required in production)
5. Create admin users in **Authentication → Users** (email + password).

## Deploy to Vercel (trust.neuraxis.dev)

1. Create a new Vercel project pointing to the `trust-portal/` directory.
2. Set environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_TURNSTILE_SITE_KEY`
3. Add custom domain `trust.neuraxis.dev` in Vercel project settings.

## Accessing submissions

### Phase 1 — Supabase Studio

- **Table Editor** → `client_kyc_submissions` — browse, filter, export CSV
- **Storage** → `kyc-documents` — view uploaded ID images

### Phase 2 — Admin dashboard

Visit `/admin` on the portal. Sign in with a Supabase Auth user to search submissions, update payment status, and view documents via signed URLs.

## Security notes

- Submissions go through the `submit-kyc` edge function (service role); anon key cannot read data directly.
- ID documents are in a private storage bucket; only admins get signed URLs.
- Rate limiting: 5 submissions per IP per hour.
- Consult legal counsel before collecting Aadhaar/PAN data in production.
