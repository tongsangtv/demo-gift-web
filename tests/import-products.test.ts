import test from 'node:test';
import assert from 'node:assert/strict';
import { dedupeImportedProducts, normalizeSupabaseImportRows } from '../src/utils/importProducts.ts';
import { explainSupabaseImportError, parseSupabaseErrorBody } from '../src/utils/supabaseError.ts';

test('removes duplicate product_url rows before a Supabase upsert', () => {
  const { products, duplicatesRemoved } = dedupeImportedProducts([
    { product_url: 'https://shopee.vn/product/1/2', category: 'Quà tặng khác', image_url: null, affiliate_url: null },
    { product_url: 'https://shopee.vn/product/1/2/', category: 'Đồ công nghệ', image_url: 'https://img.test/a.jpg', affiliate_url: 'https://s.shopee.vn/a' },
    { product_url: 'https://shopee.vn/product/1/3', category: 'Thời trang' },
  ]);

  assert.equal(products.length, 2);
  assert.equal(duplicatesRemoved, 1);
  assert.equal(products[0].image_url, 'https://img.test/a.jpg');
  assert.equal(products[0].affiliate_url, 'https://s.shopee.vn/a');
  assert.equal(products[0].category, 'Đồ công nghệ');
});


test('normalizes every bulk upsert row to the same database keys', () => {
  const rows = normalizeSupabaseImportRows([
    {
      name: 'Sản phẩm A',
      price: 100000,
      product_url: 'https://shopee.vn/product/1/1',
      source: 'shopee',
      updated_at: '2026-12-08T00:00:00.000Z',
      imageLookupUrl: 'https://shopee.vn/product/1/1',
    },
    {
      name: 'Sản phẩm B',
      price: 200000,
      original_price: 250000,
      image_url: 'https://img.test/b.jpg',
      product_url: 'https://shopee.vn/product/1/2',
      affiliate_url: 'https://s.shopee.vn/example',
      category: 'Đồ công nghệ',
      product_description: 'Mô tả B',
      source: 'shopee',
      ai_metadata: { provider: 'gemini', version: 1 },
    },
  ]);

  assert.deepEqual(Object.keys(rows[0]), Object.keys(rows[1]));
  assert.equal(rows[0].ai_metadata, null);
  assert.equal(rows[0].image_url, null);
  assert.equal(rows[0].original_price, null);
  assert.equal(rows[1].ai_metadata && (rows[1].ai_metadata as any).provider, 'gemini');
  assert.equal('imageLookupUrl' in rows[0], false);
});

test('parses structured Supabase/PostgREST error details', () => {
  const parsed = parseSupabaseErrorBody(JSON.stringify({
    code: 'PGRST204',
    message: "Could not find the 'product_description' column of 'products' in the schema cache",
    details: 'The schema cache is stale.',
    hint: 'Reload schema.',
  }));
  assert.equal(parsed.code, 'PGRST204');
  assert.match(explainSupabaseImportError(400, parsed), /supabase-import-fix\.sql/);
});

test('explains missing product_url unique constraint separately', () => {
  const message = explainSupabaseImportError(400, {
    code: '42P10',
    message: 'there is no unique or exclusion constraint matching the ON CONFLICT specification',
  });
  assert.match(message, /unique index cho product_url/);
});
