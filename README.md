# demo-gift-web

## Gift catalog and recommendations

The website does not include preloaded gift products or sample product cards. The catalog is populated only from products imported through the Shopee CSV importer and stored in Supabase. When the database is empty, the catalog remains empty and asks the administrator to import products.

Relationship, personality, occasion, category, and budget options remain as filters; they are not product listings. AI gift recommendations also read only the products already imported into Supabase and do not use a hard-coded sample catalog.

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
- `original_price`, `category`, and `description` (or `product_description`) are optional. Providing the Shopee product description helps Gemini write more accurate and distinctive gift guidance.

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
For an existing `products` table, the script adds `affiliate_url`, `ai_metadata`,
and `product_description` if they are not already present. `ai_metadata` stores Gemini-generated content
for each individual product. Run the updated SQL script before deploying this
version. Then set these Render Environment variables:

- `SUPABASE_URL` — Project URL from Supabase.
- `SUPABASE_SECRET_KEY` — Secret key from Supabase. Server-side only; never put
  it in frontend code or commit it to GitHub.
- `PRODUCT_IMPORT_TOKEN` — A long random secret used by the CSV import form and AI metadata backfill action.
- `GEMINI_API_KEY` — Gemini API key used server-side to generate unique product descriptions, recipient/personality fit, presentation advice, and shopping checks. Never expose it in frontend code or GitHub.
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

### Gemini product-specific content

After CSV import, the importer asks the server to process products in small
batches with Gemini, using each product's name, optional source description,
category, and price. The JSON result is saved in
`products.ai_metadata` and then used for the personality/relationship filters
and the product detail modal. Re-importing does not overwrite existing Gemini
content. Existing products without AI content can be processed from the importer
with the button **Dùng Gemini tạo nội dung cho sản phẩm chưa được phân tích**.
The action processes six products per request and requires the admin import token,
`GEMINI_API_KEY`, and the `ai_metadata` column. Products are only marked as analyzed
after their metadata has been saved successfully. If Gemini remains unavailable,
unfinished products remain in the catalog and can be resumed later.


### Gemini overload handling

The server retries temporary Gemini 503/429/5xx errors with exponential backoff, uses a smaller six-product batch, and preserves already saved AI metadata. The default primary model is `gemini-3.6-flash`; fallback models are `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`. Configure `GEMINI_PRODUCT_MODEL` and/or the comma-separated `GEMINI_PRODUCT_FALLBACK_MODELS` in Render when needed. If all models return 503, the browser automatically waits and retries the batch up to three more times (30, 60, and 120 seconds); if the service remains unavailable, rerun the button later. A 503 is returned by Gemini's service when temporarily overloaded and cannot be corrected by application code alone.

## Troubleshooting Supabase CSV import HTTP 400

The importer now removes duplicate `product_url` rows in each upload batch before the UPSERT. If Supabase still rejects an import, the server response includes the PostgREST error code, message, details, and hint instead of replacing them with a generic HTTP 400 message.

If the response reports a missing column/schema-cache error (`PGRST204`), or a missing `product_url` conflict constraint (`42P10`), run `docs/supabase-import-fix.sql` in Supabase Dashboard → SQL Editor, then retry the import. The SQL only adds missing nullable columns/indexes and refreshes the PostgREST schema cache; it does not delete product rows.
