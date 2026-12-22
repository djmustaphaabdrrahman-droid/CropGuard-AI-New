# CropGuard AI public website deployment

The public website is a separate static multilingual site in `website/`. The React application still builds to `dist/` for the existing browser application and Capacitor Android project. Firebase Hosting serves only `dist/website`; it does not use a SPA fallback, so the Arabic root page and English `/en/` page remain crawlable static documents.

## What is configured

- `firebase.json` targets `dist/website`, serves over Firebase Hosting HTTPS, uses a trailing slash for the `/en/` locale route, applies short-lived static asset caching, and disables camera, microphone, and geolocation permissions.
- `npm run public-site:build` builds the existing app and stages the separate public website without changing Capacitor's `webDir`.
- `website/robots.txt` allows crawling. No sitemap or canonical host is published until a verified production origin is supplied.
- `scripts/build-public-site.mjs` accepts `VERIFIED_PUBLIC_SITE_ORIGIN` only when supplied for a verified HTTPS production origin. It then generates canonical URLs, reciprocal `ar`/`en`/`x-default` alternates, absolute Open Graph image URLs, `robots.txt` sitemap reference, and `sitemap.xml`.
- No Firebase project, public domain, service account, or privileged credential is configured in this repository.

## Build and deploy

1. Create or select the Firebase project and set up Firebase Hosting. Add and verify the custom domain through Firebase Hosting; Firebase provisions HTTPS after the required DNS records propagate.
2. Verify control of the production domain using the DNS TXT record presented by Google Search Console. Do not use a preview URL as the production canonical origin.
3. From PowerShell, build with that verified origin and deploy only after deployment approval:

   ```powershell
   $env:VERIFIED_PUBLIC_SITE_ORIGIN = Read-Host "Verified HTTPS production origin"
   npm run public-site:build
   firebase deploy --only hosting --project (Read-Host "Firebase project ID")
   ```

   `firebase` is the Firebase CLI executable and must be available in the environment. The build intentionally fails if the provided origin is not HTTPS or includes a path, query, fragment, or known sample/local hostname.

4. Confirm the deployed root and `/en/` routes, then inspect `/robots.txt`, `/sitemap.xml`, canonical tags, and language alternates on the deployed domain.

Do not add Firebase service-account keys or deploy tokens to the repository. This static Hosting configuration needs no privileged client-side credential.

## Google Search Console

1. In Search Console, create a **Domain** property for the verified domain and publish the TXT verification value at the DNS provider. Wait for verification.
2. Open **Sitemaps**, submit `https://<verified-domain>/sitemap.xml`, and confirm Google can fetch it.
3. Use **URL inspection** for `https://<verified-domain>/` and `https://<verified-domain>/en/`. After deployment, request indexing for each page if appropriate.
4. Review indexing and enhancement reports over time. Google controls crawling and indexing; submission and URL inspection do not guarantee immediate or eventual inclusion.

## Required before launch

- A production domain controlled by the project owner.
- The Firebase project ID and approval to publish to that project.
- Domain DNS access for Firebase Hosting and Search Console verification.
- An official public contact channel, if one should be shown. The current website explicitly says none has been supplied.
