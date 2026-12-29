# Forest Ukraine export catalogue

English-first private draft in Astro, TypeScript and Tailwind, deployed on Vercel. Run npm ci and npm run build. Static catalogue pages and a single on-demand API route are built using the Astro Vercel adapter. The site remains noindex during private review.

## Export prices

Set the sensitive, **server-only** Vercel Production environment variable `FOREST_ERP_PRICE_TOKEN` to the authorized read-only ERP token. Never commit it or prefix it with PUBLIC_. The endpoint `GET /api/prices/` requests the fixed ERP snapshot endpoint and returns only the five export EUR per-bag prices (integer cents, null if unavailable) and the time of the successful retrieval. It does not access or modify any other ERP data. The browser fetches it on every page load and checks again when an open page passes midnight in Kyiv. Both the catalogue and calculator use the same snapshot. Failed refreshes hide unavailable prices and prevent quoting selected unavailable grades. No demo prices are used.

The calculator uses EUR only; local currency conversions need verified official rates before they are enabled. Freight is excluded. The draft inquiry form stores and sends nothing. Before enabling email, revalidate quote totals and mix on the server. Confirm any photograph whose specific grade is not evidenced before adding it. Future localized variants should use separate URL paths and language metadata.
