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
 * Detect an actual human-verification/block page using its visible content.
 * Do not scan raw scripts for the word "captcha": Shopee's normal product SPA
 * bundles can contain captcha-related code even when the product is accessible.
 */
export function isShopeeVerificationPage(html) {
  if (typeof html !== "string" || !html) return false;

  const title = getShopeePageTitle(html).toLocaleLowerCase("vi-VN");
  const blockedTitle = /(?:access denied|request blocked|security verification|verification required|security check|captcha challenge|truy c\u1eadp b\u1ecb t\u1eeb ch\u1ed1i|x\u00e1c minh b\u1ea3o m\u1eadt)/i;
  if (blockedTitle.test(title)) return true;

  // Script/style text is deliberately excluded to avoid false positives from
  // bundled libraries that mention captcha or anti-bot functionality.
  const visibleText = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .slice(0, 30000)
    .toLocaleLowerCase("vi-VN");

  const blockedText = /(?:verify you are human|verify that you are human|are you a robot|complete the security check|security verification required|unusual traffic detected|your request has been blocked|please solve the captcha|x\u00e1c minh b\u1ea1n kh\u00f4ng ph\u1ea3i robot|vui l\u00f2ng x\u00e1c minh|truy c\u1eadp b\u1ecb t\u1eeb ch\u1ed1i)/i;
  return blockedText.test(visibleText);
}

/** Convert a Shopee image hash to the public Vietnam CDN URL. */
export function toShopeeCdnImageUrl(value) {
  const candidate = String(value ?? "").trim();
  if (!candidate) return null;

  const isAllowedImageHost = (hostname) => {
    const host = hostname.toLowerCase();
    return host === "susercontent.com" || host.endsWith(".susercontent.com") ||
      host === "shopee.vn" || host.endsWith(".shopee.vn");
  };

  if (/^https:\/\//i.test(candidate) || candidate.startsWith("//")) {
    try {
      const url = new URL(candidate.startsWith("//") ? `https:${candidate}` : candidate);
      if (url.protocol !== "https:" || !isAllowedImageHost(url.hostname)) return null;
      return url.toString();
    } catch {
      return null;
    }
  }

  const relativeFile = candidate.match(/^\/file\/([a-z0-9_-]{8,160})$/i);
  if (relativeFile) return `https://down-vn.img.susercontent.com/file/${relativeFile[1]}`;
  if (!/^[a-z0-9_-]{8,160}$/i.test(candidate)) return null;
  return `https://down-vn.img.susercontent.com/file/${candidate}`;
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
