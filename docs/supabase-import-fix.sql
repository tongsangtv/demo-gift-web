-- Run in Supabase Dashboard > SQL Editor if product imports return HTTP 400.
-- Safe to re-run: it only adds missing nullable columns/indexes and refreshes PostgREST.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS original_price NUMERIC(12, 0),
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS affiliate_url TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'shopee',
  ADD COLUMN IF NOT EXISTS product_description TEXT,
  ADD COLUMN IF NOT EXISTS ai_metadata JSONB,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS products_product_url_uidx
  ON public.products (product_url);

CREATE INDEX IF NOT EXISTS products_category_idx
  ON public.products (category);

NOTIFY pgrst, 'reload schema';
