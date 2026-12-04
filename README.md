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

- `product_url` (required) — direct product page in the form
  `https://shopee.vn/product/SHOP_ID/ITEM_ID`. The server uses this page for a
  best-effort image lookup. The server first tries Shopee's undocumented public
  `/api/v4/item/get` product-detail endpoint with a 9-second timeout, validates
  the returned product IDs and image value, then falls back to public HTML
  metadata (Open Graph/Twitter and JSON-LD). The endpoint can change or reject
  requests, so image retrieval is never guaranteed.
- `affiliate_url` (recommended) — the Affiliate link created in Shopee
  Affiliate. The “Mua trên Shopee” button uses this URL. Keep it unchanged.
- `product_name` and `price` (required) — product title and current VND price.
- `image_url` (optional) — if supplied, this image is used instead of attempting
  metadata lookup. Leave it blank to let the server try.
- `original_price` and `category` are optional.

The image lookup first tries Shopee's undocumented public item-detail endpoint,
then falls back to public product-page HTML metadata. Both methods are best-effort:
Shopee may change the endpoint, reject a request, return a challenge, or omit image
metadata; in that case the product is still imported. Each API request has a
9-second timeout. When re-importing a product, an existing image and Affiliate URL
are retained if the CSV leaves those optional columns blank. A supplied
`affiliate_url` remains the purchase-button destination and is stored separately
from `product_url`. The import response reports how many new images were found.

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

The Express server reads and writes the `products` table through Supabase REST.
`product_url` is unique, so re-importing the same product page updates its row.
A Render Persistent Disk is not required for this database-backed catalog.



### Shopee image lookup troubleshooting

The importer first checks the public (undocumented) `/api/v4/item/get` endpoint,
then checks Open Graph/Twitter metadata, nested JSON-LD, and CDN image URLs embedded
in the product page. Render logs distinguish API HTTP errors, timeouts, invalid
product data, missing image values, and HTML fallback results. If both methods fail,
an existing `image_url` is retained and a new blank image remains blank.
