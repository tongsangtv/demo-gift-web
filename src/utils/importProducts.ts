export type SupabaseProductRow = {
  product_url: string;
  name?: string | null;
  price?: number | null;
  source?: string | null;
  updated_at?: string | null;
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


/**
 * PostgREST requires every object in a bulk insert/upsert array to have the
 * exact same set of keys. Build a strict database payload (and exclude local
 * helper fields such as imageLookupUrl) so optional CSV/Gemini values never
 * produce PGRST102. Missing optional values are represented as null.
 */
export function normalizeSupabaseImportRows(items: SupabaseProductRow[]): Record<string, unknown>[] {
  return items.map((item) => ({
    name: item.name ?? null,
    price: item.price ?? null,
    original_price: item.original_price ?? null,
    image_url: item.image_url ?? null,
    product_url: String(item.product_url || '').trim(),
    affiliate_url: item.affiliate_url ?? null,
    category: item.category ?? null,
    product_description: item.product_description ?? null,
    source: item.source ?? null,
    updated_at: item.updated_at ?? null,
    ai_metadata: item.ai_metadata ?? null,
  }));
}
