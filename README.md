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


## Shopee product CSV import

The importer stores the canonical Shopee product page separately from the
Affiliate tracking link:

- `product_url` (optional when `affiliate_url` is provided) — direct product page
  in the form `https://shopee.vn/product/SHOP_ID/ITEM_ID`. If it is blank, the
  server tries to resolve the Affiliate redirect and derive the canonical URL
  used as the database key.
- `affiliate_url` (required when `product_url` is blank; otherwise recommended)
  — the Affiliate link created in Shopee Affiliate. The “Mua trên Shopee” button
  uses this exact URL. Keep it unchanged so its tracking parameters are retained.
- `product_name` and `price` (required) — product title and current VND price. Shopee shorthand values such as `10,0k`, `100k+`, and `1,5tr` are converted to VND (10,000; 100,000; and 1,500,000). For a displayed range, the first/starting price is used. Full values such as `1.500.000đ` remain unchanged.
- `image_url` (optional) — if supplied, this image is used instead of attempting
  metadata lookup. Leave it blank to let the server try.
- `original_price` and `category` are optional.

The image lookup uses three best-effort steps: Shopee's undocumented item-detail
endpoint, direct public product-page HTML, then (when configured) ZenRows Fetch
with Adaptive Stealth Mode and a Vietnam proxy preference. The external provider is only called
when the first two methods do not find an image. Shopee may still block a request,
return a challenge, or omit image metadata; in that case the product is imported
and an existing saved image is retained. When re-importing a product, an existing
image and Affiliate URL are retained if the CSV leaves those optional columns
blank. Image lookup is skipped completely when the CSV already supplies `image_url`
or Supabase already has a non-empty `image_url` for that `product_url`; in these
cases neither the Shopee image endpoint nor ZenRows is called. Duplicate product
URLs in the same import request share one image lookup. The import response reports
how many products skipped image lookup, how many new lookups were attempted, and
how many images were found. The `affiliate_url` remains the purchase-button
destination and is stored separately from `product_url`.

### Server configuration

Set `PRODUCT_IMPORT_TOKEN` to a long random secret in the hosting environment.
The import panel asks for this token; it is sent only to the site's own backend
in the `x-import-token` header.

### Supabase storage

Run [`docs/supabase-setup.sql`](docs/supabase-setup.sql) in Supabase SQL Editor.
For an existing `products` table, the script adds `affiliate_url` if it is not
already present. Then set these Render Environment variables:

- `SUPABASE_URL` — Project URL from Supabase.
- `SUPABASE_SECRET_KEY` — Secret key from Supabase. Server-side only; never put
  it in frontend code or commit it to GitHub.
- `PRODUCT_IMPORT_TOKEN` — A long random secret used by the CSV import form.
- `ZENROWS_API_KEY` — Optional API key from ZenRows; the server uses it only on
  the backend. Keep it in Render Environment Variables, never in frontend code or GitHub.
- `ZENROWS_PROXY_COUNTRY` — Optional two-letter country preference for Adaptive
  Stealth Mode; defaults to `vn`. ZenRows chooses whether premium proxy/rendering
  is needed for the request.

The Express server reads and writes the `products` table through Supabase REST.
`product_url` is unique, so re-importing the same product page updates its row.
A Render Persistent Disk is not required for this database-backed catalog.



### Shopee image lookup troubleshooting

The importer tries the direct `/api/v4/item/get` endpoint first, then checks the
direct product-page HTML, and finally requests the rendered product page through
ZenRows. The HTML parser checks Open Graph metadata, JSON-LD, serialized application
state, raw JavaScript/escaped page-state fields (`image_id` and `image_hash`), legacy
`images` arrays, and Shopee CDN URLs. ZenRows is called using `mode=auto`,
`original_status=true`, and a Shopee homepage Referer. Generic Shopee storefront
pages and visible verification interstitials are rejected before image parsing. The verification check ignores script-only mentions of captcha: a normal product page can load anti-bot libraries while still containing valid product data. This avoids a false-negative present in earlier builds, where a broad `captcha` keyword search stopped parsing even when the page contained product image IDs. It does not send the Shopee JSON API request
through ZenRows because that route returned HTTP 400 in the observed deployment. Render logs identify which stage
failed and include safe response diagnostics, not the ZenRows API key. If all methods
fail, an existing `image_url` is retained and a new blank image remains blank.
Adaptive Stealth automatically selects the required scraping configuration. Check
ZenRows' current credit usage before importing large CSV files.
