# demo-gift-web

## Gift catalog and recommendations

The catalog is maintained in `src/data/gifts.ts`; additional sample items live in
`src/data/giftCatalogExpansion.ts`. Gift tags are shared from `src/data/giftTags.ts`
so ranking rules can rely on consistent values.

The current catalog contains 34 gift ideas, including 15 priced below 200,000 VND
(about 44%, close to the survey guideline of 40%). The recommendation sort uses
explainable rules: practical gifts receive 2 points, gift-ready packaging receives
1 point, matching personality traits receive 3 points each, and exact tag matches
receive a strong preference. For a selected occasion with a budget up to 150,000 VND,
decor and experience ideas receive an additional boost. Results are paginated at
15 items per page.

These are sample gift ideas with estimated prices, not verified live listings.
Ratings and review counts remain empty until they can be sourced from real reviews;
the catalog also does not claim that a shop is verified or provide purchase links.
The supplied discovery documents recommend waiting for real click and relevance
feedback before training an ML recommender, so the current implementation uses
content-based weighted rules instead.


## Shopee Affiliate CSV import

This project supports importing product data from a CSV file that you are authorized to download/export from Shopee Affiliate or another permitted source. It does **not** scrape Shopee pages or bypass anti-bot controls.

### CSV columns

Required columns (English or Vietnamese aliases are accepted by the importer):

- `product_name` — product title
- `price` — current price in VND (digits only recommended)
- `affiliate_link` — Shopee Affiliate URL (must be an `http://` or `https://` URL)

Optional: `original_price`, `image_url`, `category`. Use the **Tải CSV mẫu** button in the catalog to download a template.

### Server configuration

Set `PRODUCT_IMPORT_TOKEN` to a long random secret in the hosting environment. The import panel asks for this token; it is sent only to the site's own backend in the `x-import-token` header.

### Supabase storage (recommended for Render Free)

Run [`docs/supabase-setup.sql`](docs/supabase-setup.sql) in Supabase SQL Editor. Then set these Render Environment variables:

- `SUPABASE_URL` — Project URL from Supabase.
- `SUPABASE_SECRET_KEY` — Secret key from Supabase. Server-side only; never put it in frontend code or commit it to GitHub.
- `PRODUCT_IMPORT_TOKEN` — A long random secret used by the CSV import form.

The Express server reads and writes the `products` table through Supabase's REST API. Product URLs are unique, so re-importing a URL updates the existing row. A Render Persistent Disk is not required for this database-backed product catalog.

Imported products are merged by Affiliate product URL. Re-importing a product updates its existing record. `GET /api/imported-products` returns the current imported catalog; `POST /api/imported-products` is protected by `PRODUCT_IMPORT_TOKEN`.
