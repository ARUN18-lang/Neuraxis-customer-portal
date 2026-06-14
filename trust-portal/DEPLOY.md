# Deploy checklist for trust.neuraxis.dev

## 1. Supabase

1. Create project at https://supabase.com
2. Run SQL from `supabase/migrations/001_client_kyc_submissions.sql` in SQL Editor  
   If the table already exists, also run:
   - `supabase/migrations/002_optional_pan_or_aadhar.sql`
   - `supabase/migrations/003_aadhar_12_digits.sql`
3. Install Supabase CLI and deploy functions — **run these one at a time** (login is interactive; do not paste the whole block):

   ```bash
   npm i -g supabase
   supabase login
   ```

   Confirm login worked:

   ```bash
   supabase projects list
   ```

   From the **repo root** (`Neuraxis/`), link and deploy:

   ```bash
   cd trust-portal
   supabase link --project-ref mndedndwpwkbnwmdozmu
   supabase functions deploy submit-kyc --no-verify-jwt
   supabase functions deploy admin-doc-url
   ```

   If you are **already inside** `trust-portal/`, skip `cd trust-portal` — running it again causes `cd: no such file or directory` and can break the rest of a pasted command block.
4. Set secret in Dashboard → Edge Functions → Secrets:
   - `TURNSTILE_SECRET_KEY` (from Cloudflare Turnstile)
5. Create admin user in **Authentication → Users → Add user** (email + password, check “Auto confirm user”),  
   or via CLI/API once logged in:
   ```bash
   # From trust-portal/ — creates a confirmed email/password user
   SERVICE_KEY=$(supabase projects api-keys --project-ref YOUR_REF -o json | python3 -c "import sys,json; k=json.load(sys.stdin); print(next(x['api_key'] for x in k if x['id']=='service_role'))")
   curl -X POST "https://YOUR_REF.supabase.co/auth/v1/admin/users" \
     -H "apikey: $SERVICE_KEY" -H "Authorization: Bearer $SERVICE_KEY" \
     -H "Content-Type: application/json" \
     -d '{"email":"your@email.com","password":"your-password","email_confirm":true}'
   ```
   Only users created in Supabase Auth can sign in at `/admin`.

## 2. Cloudflare Turnstile

1. Create widget at https://dash.cloudflare.com → Turnstile
2. Add site key to Vercel env as `VITE_TURNSTILE_SITE_KEY`
3. Add secret key to Supabase as `TURNSTILE_SECRET_KEY`

## 3. Vercel

1. New project → import repo → set **Root Directory** to `trust-portal`
2. Environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_TURNSTILE_SITE_KEY`
3. Deploy, then add domain `trust.neuraxis.dev` in Project Settings → Domains
4. Add CNAME in DNS: `trust` → `cname.vercel-dns.com`

## 4. Verify

- Public form: https://trust.neuraxis.dev
- Admin (team only, not linked publicly): https://trust.neuraxis.dev/admin — bookmark this URL; login required every browser session
- Supabase Studio: table + storage browser for Phase 1 access
