# FloraPro — SEO release candidate

This release keeps the existing React CRM, Supabase tables, public design and native build command. Public pages use Vite SSR on Vercel; `npm run build` remains the native/static build, `npm run build:web` builds both web bundles. No database migration is required by these changes. The server reads only the existing public_properties table using the publishable key, never a service-role key.

## Before production
1. Create a separate Git branch and Vercel preview. Use Node 22 and `npm ci`, `npm run seo:check`, `npm run build:web`. Verify Vercel packages server-dist and dist/index.html in api/seo.js. Do not replace production until preview passes.
2. Test public home, all categories, guides, property detail and pagination with JavaScript disabled and enabled. Test CRM login, share links, OAuth callback, native app, property publish/unpublish, visit requests and filters (filters now apply to current page only). Verify hydration console and mobile layout.
3. Test `curl -i https://PREVIEW/sitemap.xml`, `/properties/nonexistent-test`, `/guide/nonexistent-test`, `/site`, `/properties?page=2`. Expect XML 200, missing pages 404, CRM noindex, valid page 200. Check canonical, title, H1, JSON-LD in raw HTML. Test database failure gives 503 rather than a false empty sitemap. Check root rewrite and query forwarding in Vercel logs. Ensure public RLS allows anonymous reads only of published rows.
4. Verify DNS, HTTPS, www/non-www redirect to https://www.florapro.ir in Vercel Domains; set production canonical host. Verify Search Console ownership and submit sitemap. Use URL Inspection live test and request indexing for representative pages. No access to DNS or Search Console was provided.
5. Run mobile Lighthouse and PageSpeed on production after deployment; measure LCP, INP, CLS and SEO. Check font loading and use licensed local WOFF2 assets if available; none were supplied. Confirm all existing office and experience claims and review new guide text before publication. No fabricated reviews, market prices or backlinks were added.
6. Track indexed URLs, impressions, clicks and actual calls/visit requests. Build genuine local citations and links, and publish verified market reports. These external actions are not accomplished by code.

## Limitations
Dependencies could not be installed in the editing environment (DNS EAI_AGAIN); full build, SSR runtime, Vercel preview and CRM regression tests remain mandatory. This is an unverified release candidate, not a measured 90+ SEO score. Roll back by reverting the branch or redeploying the previous Vercel deployment. The public site now relies on SSR for indexable initial HTML; do not deploy using the native/static build command alone.

## Hardening revision
Run `npm run seo:live -- https://YOUR-PREVIEW` after deployment. A GitHub Actions build gate is included. SSR metadata is authoritative; public HTML hides the CRM splash even without JS. SSR build no longer forces client vendor chunks. Public data is not stored in the service worker static cache. Robots allows crawlers to see CRM noindex; this is not access control. Verify Supabase RLS separately. Original Vazirmatn typography retained; local licensed matching assets were not available. Filters still operate on the current page; full server-side filtering is not implemented. No measured score or production deployment is claimed.

Deployment: upload all root files and directories, including api/seo.js, using git. Vercel Root Directory must be repository root (or the single directory containing package.json, vercel.json and api). Do not upload only dist or src.
