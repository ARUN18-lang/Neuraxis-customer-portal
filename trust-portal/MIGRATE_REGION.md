# Migrate Supabase to Mumbai (ap-south-1)

Supabase **cannot change the region** of an existing project. To reduce latency for India-based users, create a **new project in Mumbai** and point the portal at it.

| | Current | Target |
|---|---------|--------|
| Project | Neuraxis (`mndedndwpwkbnwmdozmu`) | New project in **ap-south-1** |
| Region | ap-southeast-1 (Singapore) | ap-south-1 (Mumbai) |

---

## 1. Create the Mumbai project

**Dashboard:** https://supabase.com/dashboard → **New project**

- **Name:** `Neuraxis` (or `Neuraxis-Trust`)
- **Region:** South Asia (Mumbai) — `ap-south-1`
- **Database password:** save this somewhere safe

**Or CLI** (replace `YOUR_DB_PASSWORD`):

```bash
supabase projects create "Neuraxis" \
  --org-id hlcnuekbfohrxovdgslh \
  --region ap-south-1 \
  --db-password "YOUR_DB_PASSWORD"
```

Note the new **project ref** from the dashboard URL: `https://supabase.com/dashboard/project/<PROJECT_REF>`.

---

## 2. Link CLI and apply schema

```bash
cd trust-portal

# Unlink old project (optional)
supabase unlink

# Link Mumbai project
supabase link --project-ref <NEW_PROJECT_REF>

# Apply all migrations (001–006)
supabase db push
```

---

## 3. Deploy edge functions

Run **one at a time** from `trust-portal/`:

```bash
supabase functions deploy submit-kyc
supabase functions deploy admin-doc-url
supabase functions deploy admin-upload-quotation
supabase functions deploy admin-delete-submission
```

Turnstile is optional — only set `TURNSTILE_SECRET_KEY` if you enable it later.

---

## 4. Create admin user

Dashboard → **Authentication** → **Users** → **Add user**

- Email + password
- Check **Auto confirm user**

---

## 5. Update environment variables

**Local** — edit `trust-portal/.env`:

```env
VITE_SUPABASE_URL=https://<NEW_PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<new anon key from Dashboard → Settings → API>
```

**Vercel** — Project → Settings → Environment Variables:

- Update `VITE_SUPABASE_URL`
- Update `VITE_SUPABASE_ANON_KEY`
- Redeploy

Keys: Dashboard → **Project Settings** → **API** (Project URL + anon/public key).

---

## 6. Migrate existing data (if you have live KYC records)

Skip this if the Singapore project has no data you need.

### Database rows

Dashboard → old project → **SQL Editor** → export, or use `pg_dump` if you have DB access.

Simplest for small datasets: re-enter manually in admin, or run a one-off SQL export/import via Studio.

### Storage files (PAN, Aadhaar, signatures, quotations)

Files live in the private `kyc-documents` bucket. Options:

1. **Supabase Dashboard** — download from old project Storage, upload to new project (tedious for many files).
2. **Script** — copy objects between buckets using service role keys from both projects (ask if you want this scripted).

After copying storage, ensure `pan_image_path`, `aadhar_image_path`, etc. in `client_kyc_submissions` still match paths in the new bucket.

---

## 7. Verify

```bash
npm run dev
```

- Public form: submit a test KYC
- Admin: https://localhost:5174/admin — sign in, list submissions, view documents
- Check latency feels faster from India

---

## 8. Decommission old project (optional)

After Mumbai is live and verified:

1. Remove old env vars from Vercel
2. **Pause or delete** old project `mndedndwpwkbnwmdozmu` in Supabase dashboard to avoid double billing

---

## Quick checklist

- [ ] New project in **ap-south-1**
- [ ] `supabase link` to new ref
- [ ] `supabase db push`
- [ ] All 4 edge functions deployed
- [ ] Admin user created
- [ ] `.env` + Vercel updated
- [ ] Test submit + admin
- [ ] Data/storage migrated (if needed)
- [ ] Old project paused/deleted
