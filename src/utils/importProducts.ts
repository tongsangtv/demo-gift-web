export type SupabaseProductRow = {
  product_url: string;
  image_url?: string | null;
  affiliate_url?: string | null;
  original_price?: number | null;
  product_description?: string | null;
  ai_metadata?: unknown;
  category?: string | null;
  [key: string]: unknown;
};

/**
 * Supabase/Postgres cannot UPSERT two input rows that target the same unique
 * key in a single statement (SQLSTATE 21000). Collapse duplicate Shopee URLs
 * before sending the batch, while retaining optional data from any duplicate.
 */
export function dedupeImportedProducts<T extends SupabaseProductRow>(items: T[]): {
  products: T[];
  duplicatesRemoved: number;
} {
  const byUrl = new Map<string, T>();

  for (const item of items) {
    const rawUrl = String(item.product_url || '').trim();
    if (!rawUrl) continue;
    const key = rawUrl.replace(/\/+$/, '').toLowerCase();
    const existing = byUrl.get(key);
    if (!existing) {
      byUrl.set(key, { ...item });
      continue;
    }

    // Prefer useful optional values over null/empty values from the first row.
    if (!existing.image_url && item.image_url) existing.image_url = item.image_url;
    if (!existing.affiliate_url && item.affiliate_url) existing.affiliate_url = item.affiliate_url;
    if (existing.original_price == null && item.original_price != null) {
      existing.original_price = item.original_price;
    }
    if (!existing.product_description && item.product_description) {
      existing.product_description = item.product_description;
    }
    if (!existing.ai_metadata && item.ai_metadata) existing.ai_metadata = item.ai_metadata;
    if ((!existing.category || existing.category === 'Quà tặng khác') && item.category) {
      existing.category = item.category;
    }
  }

  const products = [...byUrl.values()];
  return { products, duplicatesRemoved: items.length - products.length };
}
