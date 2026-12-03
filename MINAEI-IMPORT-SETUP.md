# Minaei listing import

This update adds a separate **لینک مینایی** import path to the property form. The existing Divar import remains unchanged.

## What it does

- Accepts only HTTPS property pages on `minaei.com` / `www.minaei.com` under `/properties/`.
- Fetches and parses the listing on the server (Supabase Edge Function), not from the browser.
- Imports the first four gallery photos in gallery order through Minaei's first-party Next.js image proxy.
- Extracts title, address, total price, price per square metre, area, bedrooms, floor, total floors, construction year, bathrooms, direction, parking, elevator, deed status, sale conditions, and available amenity details.
- Does not extract, save, or use Minaei's listing code as a source ID.
- Saves the source URL for duplicate detection and provenance.
- Migrates imported photos into the existing private Supabase Storage bucket when the user is signed in. A failed photo migration stops saving rather than silently keeping broken cloud references.

## Deploy the Edge Function

From the project root, after linking the Supabase project:

```bash
supabase login
supabase link --project-ref YOUR_SUPABASE_PROJECT_REF
supabase functions deploy import-minaei
```

No new database table, environment secret, or npm dependency is required. The frontend calls the function by the name `import-minaei`.

## Verify after deployment

1. Deploy the Vite app to Vercel as usual.
2. Open Flora and choose **ثبت فایل ملک → لینک مینایی**.
3. Paste a public `https://www.minaei.com/properties/...` listing URL.
4. Check the preview, confirm the first four photos and property details, then save.
5. Verify the saved property on another device if cloud sync is enabled.

The parser includes fixture coverage for the known Minaei page structure and a local parser smoke test was run during this update. The Edge Function itself still needs deployment to the user's Supabase project for an end-to-end live test.
