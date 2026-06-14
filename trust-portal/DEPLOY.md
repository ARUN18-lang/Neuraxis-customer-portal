# Deploy checklist for trust.neuraxis.dev

> **Region:** Use **ap-south-1 (Mumbai)** for best performance in India. Existing projects cannot change region — see [MIGRATE_REGION.md](./MIGRATE_REGION.md).

## 1. Supabase

1. Create project at https://supabase.com — region **South Asia (Mumbai)**
2. Link and push migrations from `trust-portal/`:

   ```bash
   cd trust-portal
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   ```

3. Deploy edge functions — **run these one at a time**:

   ```bash
   supabase functions deploy submit-kyc
   supabase functions deploy admin-doc-url
   supabase functions deploy admin-upload-quotation
   supabase functions deploy admin-delete-submission
   ```

## 2. Cloudflare Turnstile (optional)

Disabled for now. To enable later:

1. Create widget at https://dash.cloudflare.com → Turnstile
2. Add site key to Vercel as `VITE_TURNSTILE_SITE_KEY`
3. Add secret to Supabase Edge Function secrets as `TURNSTILE_SECRET_KEY`

## 3. Vercel

1. New project → import repo → set **Root Directory** to `trust-portal`
2. Environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy, then add domain `trust.neuraxis.dev` in Project Settings → Domains
4. Add CNAME in DNS: `trust` → `cname.vercel-dns.com`

## 4. Verify

- Public form: https://trust.neuraxis.dev
- Admin (team only, not linked publicly): https://trust.neuraxis.dev/admin — bookmark this URL; login required every browser session
- Supabase Studio: table + storage browser for Phase 1 access
