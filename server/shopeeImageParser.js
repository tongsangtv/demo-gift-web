const IMAGE_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{7,159}$/i;

/** Read the document title without needing a DOM parser. */
export function getShopeePageTitle(html) {
  if (typeof html !== "string" || !html) return "";
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return String(match?.[1] || "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Shopee sometimes serves its generic storefront/landing page for a product URL.
 * Those pages contain many unrelated image IDs, so never treat them as PDP data.
 */
export function isShopeeGenericLandingPage(html) {
  const title = getShopeePageTitle(html).toLocaleLowerCase("vi-VN");
  if (!title) return false;
  return (
    /^shopee\s+việt\s+nam\s*\|\s*mua\s+và\s+bán\s+trên\s+ứng\s+dụng\s+di\s+động\s+hoặc\s+website$/i.test(title) ||
    /^shopee\s+việt\s+nam\s*\|\s*mua\s+và\s+bán\b/i.test(title) ||
    /^shopee\s*[-|]\s*(?:mua sắm|mua và bán)\b/i.test(title)
  );
}

/**
 * Extract Shopee image hashes from raw HTML/script text without evaluating page JS.
 * Shopee's embedded page state can be valid JSON, JS object literals, or JSON
 * escaped inside another string, so the structured JSON walker alone is not enough.
 */
export function extractShopeeImageIdsFromMarkup(html) {
  if (typeof html !== "string" || !html) return [];

  const normalized = html
    .replace(/\\u002[fF]/g, "/")
    .replace(/\\u0022/gi, '"')
    .replace(/\\x22/gi, '"')
    .replace(/\\(["'])/g, "$1")
    .replace(/\\\//g, "/")
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;|&#39;/gi, "'")
    .replace(/&amp;/gi, "&");

  const matches = [];
  const seen = new Set();
  const patterns = [
    // Prefer the current PDP fan-out shape before generic image fields.
    /product_images[\s\S]{0,50000}?image_(?:id|hash)\s*["']?\s*[:=]\s*["']([a-z0-9_-]{8,160})/gi,
    /(?:["']?image_(?:id|hash)["']?)\s*[:=]\s*["']?([a-z0-9_-]{8,160})/gi,
    /(?<![a-z0-9_])(?:["']?image["']?)\s*[:=]\s*["']?([a-z0-9_-]{8,160})/gi,
  ];

  for (let priority = 0; priority < patterns.length; priority += 1) {
    for (const match of normalized.matchAll(patterns[priority])) {
      const imageId = String(match[1] || "").trim();
      if (!IMAGE_ID_PATTERN.test(imageId)) continue;
      const key = imageId.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push({ imageId, priority, index: match.index ?? 0 });
    }
  }

  // Older item payloads carry `images: ["hash", ...]` instead of image_id objects.
  // Limit this fallback to arrays whose key is literally `images` and only accept
  // opaque ID tokens; generic image URLs are handled by the URL parser separately.
  const legacyImages = /(?:["']images["']|\bimages)\s*:\s*\[([\s\S]{0,12000}?)\]/gi;
  for (const match of normalized.matchAll(legacyImages)) {
    const arrayText = match[1] || "";
    for (const value of arrayText.matchAll(/["']([a-z0-9_-]{8,160})["']\s*(?=,|$)/gi)) {
      const imageId = value[1];
      if (!IMAGE_ID_PATTERN.test(imageId)) continue;
      const key = imageId.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push({ imageId, priority: 2, index: (match.index ?? 0) + (value.index ?? 0) });
    }
  }

  // Stable order: product_images first, then image_id/image_hash, bare `image`, and legacy arrays.
  // Preserve document order within each source type.
  matches.sort((a, b) => a.priority - b.priority || a.index - b.index);
  return matches.map((item) => item.imageId);
}
